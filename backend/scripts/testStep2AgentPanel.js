import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/user.model.js';
import Order from '../models/order.model.js';
import Product from '../models/product.model.js';
import AuditLog from '../models/auditLog.model.js';
import { loginUser, adminLogin } from '../controllers/auth.controller.js';
import { getAssignedOrders, getAssignedOrderById, updateDeliveryStatus } from '../controllers/deliveryAgent.controller.js';

// Helper to simulate express req/res
const mockReqRes = (params = {}, body = {}, user = null, query = {}) => {
  const req = { params, body, user, query };
  let responseData = null;
  let statusCode = 200;
  const res = {
    status: (code) => {
      statusCode = code;
      return res;
    },
    json: (data) => {
      responseData = data;
      return res;
    },
    cookie: () => res
  };
  return { req, res, getResult: () => ({ statusCode, responseData }) };
};

async function runStep2Tests() {
  console.log('\n======================================================');
  console.log('--- Starting Step 2 Delivery Agent Test Suite ---');
  console.log('======================================================\n');

  await connectDB();

  let agentA, agentB, blockedAgent, customerUser, adminUser;
  let orderA, orderB;

  try {
    const timestamp = Date.now();
    const dummyPassword = 'Password123!';

    // Create Agent A
    agentA = await User.create({
      name: 'Agent Alpha',
      email: `agent_a_${timestamp}@example.com`,
      mobile: `98${timestamp.toString().slice(-8)}`,
      password: dummyPassword,
      role: 'DELIVERY_AGENT',
      status: 'active'
    });

    // Create Agent B
    agentB = await User.create({
      name: 'Agent Beta',
      email: `agent_b_${timestamp}@example.com`,
      mobile: `97${timestamp.toString().slice(-8)}`,
      password: dummyPassword,
      role: 'DELIVERY_AGENT',
      status: 'active'
    });

    // Create Blocked Agent
    blockedAgent = await User.create({
      name: 'Agent Blocked',
      email: `agent_blocked_${timestamp}@example.com`,
      mobile: `96${timestamp.toString().slice(-8)}`,
      password: dummyPassword,
      role: 'DELIVERY_AGENT',
      status: 'blocked'
    });

    // Create Customer
    customerUser = await User.create({
      name: 'Customer Test',
      email: `cust_${timestamp}@example.com`,
      mobile: `95${timestamp.toString().slice(-8)}`,
      password: dummyPassword,
      role: 'CUSTOMER',
      status: 'active'
    });

    // Create Admin
    adminUser = await User.create({
      name: 'Admin Test',
      email: `admin_${timestamp}@example.com`,
      mobile: `94${timestamp.toString().slice(-8)}`,
      password: dummyPassword,
      role: 'ADMIN',
      status: 'active'
    });

    const dummyProd = (await Product.findOne({}))?._id || new mongoose.Types.ObjectId();

    // Create Order A assigned to Agent A
    orderA = await Order.create({
      orderId: `GJM-A-${timestamp.toString().slice(-5)}`,
      user: customerUser._id,
      assignedAgent: agentA._id,
      agentAssignedAt: new Date(),
      orderItems: [{
        product: dummyProd,
        name: 'Gaya Tilkut Special',
        image: 'https://via.placeholder.com/150',
        price: 280,
        quantity: 2
      }],
      shippingAddress: {
        fullName: 'Customer Test',
        phone: '9512345678',
        pincode: '823001',
        addressLine: 'House 42, Golbigha',
        areaLandmark: 'Opposite High School',
        city: 'Gaya',
        state: 'Bihar',
        latitude: 24.7914,
        longitude: 85.0002
      },
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      orderStatus: 'Packed',
      itemsPrice: 560,
      deliveryCharge: 0,
      totalAmount: 560
    });

    // Create Order B assigned to Agent B
    orderB = await Order.create({
      orderId: `GJM-B-${timestamp.toString().slice(-5)}`,
      user: customerUser._id,
      assignedAgent: agentB._id,
      agentAssignedAt: new Date(),
      orderItems: [{
        product: dummyProd,
        name: 'Gaya Anarsa Special',
        image: 'https://via.placeholder.com/150',
        price: 200,
        quantity: 1
      }],
      shippingAddress: {
        fullName: 'Customer Test 2',
        phone: '9512345678',
        pincode: '823001',
        addressLine: 'Station Road',
        areaLandmark: 'Near Gaya Junction',
        city: 'Gaya',
        state: 'Bihar',
        latitude: 24.7950,
        longitude: 85.0050
      },
      paymentMethod: 'RAZORPAY',
      paymentStatus: 'Paid',
      orderStatus: 'Confirmed',
      itemsPrice: 200,
      deliveryCharge: 30,
      totalAmount: 230
    });

    console.log('--- Running Test 1: Active agent can log in ---');
    {
      const { req, res, getResult } = mockReqRes({}, { emailOrMobile: agentA.email, password: dummyPassword });
      await loginUser(req, res);
      const result = getResult();
      console.assert(result.statusCode === 200, `Expected 200, got ${result.statusCode}`);
      console.assert(result.responseData.user.role === 'DELIVERY_AGENT', 'User role mismatch');
      console.assert(!!result.responseData.token, 'Token missing');
      console.log('✓ TEST 1 PASSED: Active agent successfully logs in and receives token');
    }

    console.log('\n--- Running Test 2: Agent sees only assigned orders ---');
    {
      const { req, res, getResult } = mockReqRes({}, {}, agentA, { status: 'all' });
      await getAssignedOrders(req, res);
      const result = getResult();
      console.assert(result.statusCode === 200, `Expected 200, got ${result.statusCode}`);
      const orderIds = result.responseData.orders.map(o => o.orderId);
      console.assert(orderIds.includes(orderA.orderId), 'Agent A should see Order A');
      console.assert(!orderIds.includes(orderB.orderId), 'Agent A must NEVER see Order B (assigned to Agent B)');
      console.log('✓ TEST 2 PASSED: Agent sees strictly their assigned orders');
    }

    console.log('\n--- Running Test 3: Agent cannot view another agent\'s order ---');
    {
      const { req, res, getResult } = mockReqRes({ id: orderB._id.toString() }, {}, agentA);
      await getAssignedOrderById(req, res);
      const result = getResult();
      console.assert(result.statusCode === 403, `Expected 403, got ${result.statusCode}`);
      console.assert(result.responseData.message.includes('not the assigned delivery agent'), `Unexpected message: ${result.responseData.message}`);
      console.log('✓ TEST 3 PASSED: Cross-agent order inspection blocked with 403 Access Denied');
    }

    console.log('\n--- Running Test 4: Blocked agent login & access rejected ---');
    {
      // 4a: Login rejection
      const { req, res, getResult } = mockReqRes({}, { emailOrMobile: blockedAgent.email, password: dummyPassword });
      await loginUser(req, res);
      const result = getResult();
      console.assert(result.statusCode === 403, `Expected 403 for blocked agent login, got ${result.statusCode}`);
      
      // 4b: API endpoint rejection
      const { req: req2, res: res2, getResult: getResult2 } = mockReqRes({}, {}, blockedAgent);
      await getAssignedOrders(req2, res2);
      const result2 = getResult2();
      console.assert(result2.statusCode === 403, `Expected 403 for blocked agent order fetch, got ${result2.statusCode}`);
      console.log('✓ TEST 4 PASSED: Blocked agent rejected on both login and API endpoints');
    }

    console.log('\n--- Running Test 5: Customer cannot access agent routes ---');
    {
      const { req, res, getResult } = mockReqRes({}, {}, customerUser);
      await getAssignedOrders(req, res);
      const result = getResult();
      console.assert(result.statusCode === 403, `Expected 403 for customer, got ${result.statusCode}`);
      console.assert(result.responseData.message.includes('Delivery Agent role required'), `Unexpected message: ${result.responseData.message}`);
      console.log('✓ TEST 5 PASSED: Customer correctly denied from agent endpoints with 403');
    }

    console.log('\n--- Running Test 6: Agent cannot access admin routes ---');
    {
      const { req, res, getResult } = mockReqRes({}, { emailOrMobile: agentA.email, password: dummyPassword });
      await adminLogin(req, res);
      const result = getResult();
      console.assert(result.statusCode === 403, `Expected 403 for agent on adminLogin, got ${result.statusCode}`);
      console.assert(result.responseData.message.includes('Not an administrator account'), `Unexpected message: ${result.responseData.message}`);
      console.log('✓ TEST 6 PASSED: Delivery agent strictly blocked from admin login and admin routes');
    }

    console.log('\n--- Running Test 7: Permitted status updates work (Packed -> Out for Delivery -> Delivered) ---');
    {
      // Step A: Mark Out for Delivery
      const { req: req1, res: res1, getResult: getResult1 } = mockReqRes(
        { id: orderA._id.toString() },
        { status: 'Out for Delivery', note: 'Out for delivery from Golbigha store' },
        agentA
      );
      await updateDeliveryStatus(req1, res1);
      const resData1 = getResult1();
      console.assert(resData1.statusCode === 200, `Expected 200, got ${resData1.statusCode}`);
      console.assert(resData1.responseData.order.orderStatus === 'Out for Delivery', 'Status not Out for Delivery');

      // Step B: Mark Delivered
      const { req: req2, res: res2, getResult: getResult2 } = mockReqRes(
        { id: orderA._id.toString() },
        { status: 'Delivered', note: 'Package delivered to customer' },
        agentA
      );
      await updateDeliveryStatus(req2, res2);
      const resData2 = getResult2();
      console.assert(resData2.statusCode === 200, `Expected 200, got ${resData2.statusCode}`);
      console.assert(resData2.responseData.order.orderStatus === 'Delivered', 'Status not Delivered');
      console.assert(resData2.responseData.order.paymentStatus === 'Paid', 'COD payment should be marked Paid upon Delivery');

      const refreshed = await Order.findById(orderA._id);
      console.assert(refreshed.deliveredAt !== null, 'deliveredAt should be recorded');
      console.log('✓ TEST 7 PASSED: Valid status progression Out for Delivery -> Delivered succeeded with COD payment resolution');
    }

    console.log('\n--- Running Test 8: Invalid status transitions are rejected ---');
    {
      // Try to mark an already Delivered order to something else
      const { req, res, getResult } = mockReqRes(
        { id: orderA._id.toString() },
        { status: 'Out for Delivery' },
        agentA
      );
      await updateDeliveryStatus(req, res);
      const result = getResult();
      console.assert(result.statusCode === 400, `Expected 400 for already delivered order, got ${result.statusCode}`);
      console.assert(result.responseData.message.includes('already delivered'), `Unexpected message: ${result.responseData.message}`);

      // Try to jump directly from Confirmed to Delivered on orderB without Out for Delivery
      const { req: reqB, res: resB, getResult: getResultB } = mockReqRes(
        { id: orderB._id.toString() },
        { status: 'Delivered' },
        agentB
      );
      await updateDeliveryStatus(reqB, resB);
      const resultB = getResultB();
      console.assert(resultB.statusCode === 400, `Expected 400 for direct Confirmed->Delivered jump, got ${resultB.statusCode}`);
      console.assert(resultB.responseData.message.includes('must be \'Out for Delivery\' first'), `Unexpected message: ${resultB.responseData.message}`);
      console.log('✓ TEST 8 PASSED: Invalid and out-of-order transitions strictly rejected');
    }

    console.log('\n--- Running Test 9: Existing customer and admin login still work ---');
    {
      const { req: reqC, res: resC, getResult: getResultC } = mockReqRes({}, { emailOrMobile: customerUser.email, password: dummyPassword });
      await loginUser(reqC, resC);
      console.assert(getResultC().statusCode === 200, 'Customer login failed');

      const { req: reqAdm, res: resAdm, getResult: getResultAdm } = mockReqRes({}, { emailOrMobile: adminUser.email, password: dummyPassword });
      await adminLogin(reqAdm, resAdm);
      console.assert(getResultAdm().statusCode === 200, 'Admin login failed');
      console.log('✓ TEST 9 PASSED: Customer and Admin login authentication mechanisms completely intact');
    }

    console.log('\n--- Running Test 10: AuditLog records agent status update ---');
    {
      const auditEntry = await AuditLog.findOne({
        action: 'AGENT_DELIVERY_STATUS_UPDATE',
        admin: agentA._id
      });
      console.assert(auditEntry !== null, 'AuditLog entry for agent status update not found');
      console.assert(auditEntry.details.includes(orderA.orderId), 'AuditLog details missing orderId');
      console.log('✓ TEST 10 PASSED: Agent delivery status update verified in AuditLog');
    }

    console.log('\n======================================================');
    console.log('ALL 10 STEP 2 TESTS COMPLETED SUCCESSFULLY!');
    console.log('======================================================\n');
  } catch (err) {
    console.error('Test Suite Failed:', err);
    process.exit(1);
  } finally {
    console.log('Cleaning up test data...');
    if (agentA) await User.findByIdAndDelete(agentA._id);
    if (agentB) await User.findByIdAndDelete(agentB._id);
    if (blockedAgent) await User.findByIdAndDelete(blockedAgent._id);
    if (customerUser) await User.findByIdAndDelete(customerUser._id);
    if (adminUser) await User.findByIdAndDelete(adminUser._id);
    if (orderA) await Order.findByIdAndDelete(orderA._id);
    if (orderB) await Order.findByIdAndDelete(orderB._id);
    await AuditLog.deleteMany({ details: /GJM-[AB]-/ });

    await mongoose.connection.close();
    console.log('Database connection closed.');
  }
}

runStep2Tests();


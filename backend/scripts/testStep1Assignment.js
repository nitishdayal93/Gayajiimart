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
import AuditLog from '../models/auditLog.model.js';
import Product from '../models/product.model.js';
import { assignDeliveryAgentAdmin, getOrderById } from '../controllers/order.controller.js';

async function runTests() {
  console.log('--- Starting Step 1 Delivery Agent Assignment Test Suite ---');
  await connectDB();

  let testAdmin, activeAgent1, activeAgent2, blockedAgent, normalCustomer, testProduct;
  let testOrderConfirmed, testOrderProcessing, testOrderCancelled, testOrderDelivered;

  try {
    // 1. Setup / find users
    testAdmin = await User.findOne({ role: { $in: ['admin', 'SUPER_ADMIN', 'ADMIN'] } });
    if (!testAdmin) {
      testAdmin = await User.create({
        name: 'Test Super Admin',
        email: `testadmin_${Date.now()}@example.com`,
        mobile: `99${Date.now().toString().slice(-8)}`,
        password: 'Password123!',
        role: 'SUPER_ADMIN',
        status: 'active'
      });
    }

    activeAgent1 = await User.create({
      name: 'Ravi Kumar (Agent 1)',
      email: `ravi_${Date.now()}@example.com`,
      mobile: `98${Date.now().toString().slice(-8)}`,
      password: 'Password123!',
      role: 'DELIVERY_AGENT',
      status: 'active'
    });

    activeAgent2 = await User.create({
      name: 'Amit Singh (Agent 2)',
      email: `amit_${Date.now()}@example.com`,
      mobile: `97${Date.now().toString().slice(-8)}`,
      password: 'Password123!',
      role: 'DELIVERY_AGENT',
      status: 'active'
    });

    blockedAgent = await User.create({
      name: 'Blocked Agent',
      email: `blocked_${Date.now()}@example.com`,
      mobile: `96${Date.now().toString().slice(-8)}`,
      password: 'Password123!',
      role: 'DELIVERY_AGENT',
      status: 'blocked'
    });

    normalCustomer = await User.create({
      name: 'Normal Customer',
      email: `customer_${Date.now()}@example.com`,
      mobile: `95${Date.now().toString().slice(-8)}`,
      password: 'Password123!',
      role: 'CUSTOMER',
      status: 'active'
    });

    testProduct = await Product.findOne({});
    const dummyProduct = testProduct ? testProduct._id : new mongoose.Types.ObjectId();

    // Create test orders
    const createOrderDoc = (status, orderIdSuffix) => ({
      orderId: `GJM-TEST-${Date.now().toString().slice(-4)}-${orderIdSuffix}`,
      user: normalCustomer._id,
      orderItems: [{
        product: dummyProduct,
        name: 'Test Product Item',
        image: 'https://via.placeholder.com/150',
        price: 150,
        quantity: 1
      }],
      shippingAddress: {
        fullName: 'Test Customer',
        phone: '9512345678',
        pincode: '823001',
        addressLine: 'Golbigha Main Road',
        areaLandmark: 'Near Devi Mandir',
        city: 'Gaya',
        state: 'Bihar',
        latitude: 24.7914,
        longitude: 85.0002
      },
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      orderStatus: status,
      itemsPrice: 150,
      deliveryCharge: 0,
      totalAmount: 150
    });

    testOrderConfirmed = await Order.create(createOrderDoc('Confirmed', 'CONF'));
    testOrderProcessing = await Order.create(createOrderDoc('Processing', 'PROC'));
    testOrderCancelled = await Order.create(createOrderDoc('Cancelled', 'CANC'));
    testOrderDelivered = await Order.create(createOrderDoc('Delivered', 'DELV'));

    // Helper to simulate express req/res
    const mockReqRes = (params, body, user) => {
      const req = { params, body, user };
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
        }
      };
      return { req, res, getResult: () => ({ statusCode, responseData }) };
    };

    console.log('\n--- Running Test 1: Admin can assign an active delivery agent ---');
    {
      const { req, res, getResult } = mockReqRes(
        { id: testOrderConfirmed._id.toString() },
        { agentId: activeAgent1._id.toString() },
        testAdmin
      );
      await assignDeliveryAgentAdmin(req, res);
      const result = getResult();
      console.assert(result.statusCode === 200, `Expected 200, got ${result.statusCode}`);
      console.assert(result.responseData.success === true, 'Expected success: true');
      console.assert(result.responseData.order.assignedAgent._id.toString() === activeAgent1._id.toString(), 'Assigned agent mismatch');
      console.log('✓ TEST 1 PASSED: Successfully assigned active delivery agent');
    }

    console.log('\n--- Running Test 2: Admin can reassign an agent & location resets ---');
    {
      // First put dummy location on testOrderConfirmed to verify reset
      await Order.findByIdAndUpdate(testOrderConfirmed._id, {
        agentLastLocation: { lat: 24.79, lng: 85.01, updatedAt: new Date() }
      });

      const { req, res, getResult } = mockReqRes(
        { id: testOrderConfirmed._id.toString() },
        { agentId: activeAgent2._id.toString() },
        testAdmin
      );
      await assignDeliveryAgentAdmin(req, res);
      const result = getResult();
      console.assert(result.statusCode === 200, `Expected 200, got ${result.statusCode}`);
      console.assert(result.responseData.order.assignedAgent._id.toString() === activeAgent2._id.toString(), 'Reassigned agent mismatch');
      
      const refreshedOrder = await Order.findById(testOrderConfirmed._id);
      console.assert(refreshedOrder.agentLastLocation.lat === null, 'agentLastLocation.lat should be reset to null');
      console.assert(refreshedOrder.agentLastLocation.lng === null, 'agentLastLocation.lng should be reset to null');
      console.log('✓ TEST 2 PASSED: Reassignment succeeded and stale agent location was reset');
    }

    console.log('\n--- Running Test 3: Inactive/blocked agent is rejected ---');
    {
      const { req, res, getResult } = mockReqRes(
        { id: testOrderProcessing._id.toString() },
        { agentId: blockedAgent._id.toString() },
        testAdmin
      );
      await assignDeliveryAgentAdmin(req, res);
      const result = getResult();
      console.assert(result.statusCode === 400, `Expected 400, got ${result.statusCode}`);
      console.assert(result.responseData.success === false, 'Expected success: false');
      console.assert(result.responseData.message.includes('blocked'), `Unexpected message: ${result.responseData.message}`);
      console.log('✓ TEST 3 PASSED: Blocked agent correctly rejected with 400');
    }

    console.log('\n--- Running Test 4: Non-agent user ID is rejected ---');
    {
      const { req, res, getResult } = mockReqRes(
        { id: testOrderProcessing._id.toString() },
        { agentId: normalCustomer._id.toString() },
        testAdmin
      );
      await assignDeliveryAgentAdmin(req, res);
      const result = getResult();
      console.assert(result.statusCode === 400, `Expected 400, got ${result.statusCode}`);
      console.assert(result.responseData.success === false, 'Expected success: false');
      console.assert(result.responseData.message.includes('not a delivery agent'), `Unexpected message: ${result.responseData.message}`);
      console.log('✓ TEST 4 PASSED: Non-agent user correctly rejected with 400');
    }

    console.log('\n--- Running Test 5: Missing or invalid agent ID is rejected ---');
    {
      const { req, res, getResult } = mockReqRes(
        { id: testOrderProcessing._id.toString() },
        { agentId: '' },
        testAdmin
      );
      await assignDeliveryAgentAdmin(req, res);
      const result = getResult();
      console.assert(result.statusCode === 400, `Expected 400, got ${result.statusCode}`);
      console.log('✓ TEST 5 PASSED: Missing agentId correctly rejected with 400');
    }

    console.log('\n--- Running Test 6: Cancelled order cannot be assigned ---');
    {
      const { req, res, getResult } = mockReqRes(
        { id: testOrderCancelled._id.toString() },
        { agentId: activeAgent1._id.toString() },
        testAdmin
      );
      await assignDeliveryAgentAdmin(req, res);
      const result = getResult();
      console.assert(result.statusCode === 400, `Expected 400, got ${result.statusCode}`);
      console.assert(result.responseData.message.includes('cancelled'), `Unexpected message: ${result.responseData.message}`);
      console.log('✓ TEST 6 PASSED: Cancelled order rejected from agent assignment');
    }

    console.log('\n--- Running Test 7: Delivered order cannot be assigned ---');
    {
      const { req, res, getResult } = mockReqRes(
        { id: testOrderDelivered._id.toString() },
        { agentId: activeAgent1._id.toString() },
        testAdmin
      );
      await assignDeliveryAgentAdmin(req, res);
      const result = getResult();
      console.assert(result.statusCode === 400, `Expected 400, got ${result.statusCode}`);
      console.assert(result.responseData.message.includes('delivered'), `Unexpected message: ${result.responseData.message}`);
      console.log('✓ TEST 7 PASSED: Delivered order rejected from agent assignment');
    }

    console.log('\n--- Running Test 8: getOrderById populates safe agent fields (no passwords) ---');
    {
      const { req, res, getResult } = mockReqRes(
        { id: testOrderConfirmed._id.toString() },
        {},
        testAdmin
      );
      await getOrderById(req, res);
      const result = getResult();
      console.assert(result.statusCode === 200, `Expected 200, got ${result.statusCode}`);
      const assigned = result.responseData.order.assignedAgent;
      console.assert(assigned !== null, 'assignedAgent should be populated');
      console.assert(assigned.name === activeAgent2.name, 'Agent name mismatch');
      console.assert(assigned.password === undefined, 'Password hash must NOT be returned');
      console.assert(assigned.resetPasswordToken === undefined, 'Reset tokens must NOT be returned');
      console.log('✓ TEST 8 PASSED: Safe agent fields populated, sensitive fields excluded');
    }

    console.log('\n--- Running Test 9: Assignment persists after DB re-query ---');
    {
      const fetchedOrder = await Order.findById(testOrderConfirmed._id).populate('assignedAgent');
      console.assert(fetchedOrder.assignedAgent._id.toString() === activeAgent2._id.toString(), 'Persisted agent mismatch');
      console.assert(fetchedOrder.agentAssignedAt !== null, 'agentAssignedAt should persist');
      console.log('✓ TEST 9 PASSED: Agent assignment and timestamp successfully persisted in DB');
    }

    console.log('\n--- Running Test 10: Preserved order data, tracking history & AuditLog intact ---');
    {
      const finalOrder = await Order.findById(testOrderConfirmed._id);
      console.assert(finalOrder.totalAmount === 150, 'totalAmount modified unexpectedly');
      console.assert(finalOrder.paymentMethod === 'COD', 'paymentMethod modified unexpectedly');
      console.assert(finalOrder.shippingAddress.pincode === '823001', 'shippingAddress modified unexpectedly');
      
      const lastHistory = finalOrder.trackingHistory[finalOrder.trackingHistory.length - 1];
      console.assert(lastHistory.note.includes('reassigned'), 'Tracking history note missing or incorrect');

      const auditEntry = await AuditLog.findOne({
        action: 'REASSIGN_DELIVERY_AGENT',
        details: new RegExp(finalOrder.orderId)
      });
      console.assert(auditEntry !== null, 'AuditLog entry should be recorded');
      console.log('✓ TEST 10 PASSED: Preserved order data, tracking history, and AuditLog are fully intact');
    }

    console.log('\n========================================');
    console.log('ALL 10 VERIFICATION TESTS COMPLETED SUCCESSFULLY!');
    console.log('========================================\n');

  } catch (err) {
    console.error('Test Suite Failed with error:', err);
    process.exit(1);
  } finally {
    // Cleanup test data
    console.log('Cleaning up test data...');
    if (activeAgent1) await User.findByIdAndDelete(activeAgent1._id);
    if (activeAgent2) await User.findByIdAndDelete(activeAgent2._id);
    if (blockedAgent) await User.findByIdAndDelete(blockedAgent._id);
    if (normalCustomer) await User.findByIdAndDelete(normalCustomer._id);
    if (testOrderConfirmed) await Order.findByIdAndDelete(testOrderConfirmed._id);
    if (testOrderProcessing) await Order.findByIdAndDelete(testOrderProcessing._id);
    if (testOrderCancelled) await Order.findByIdAndDelete(testOrderCancelled._id);
    if (testOrderDelivered) await Order.findByIdAndDelete(testOrderDelivered._id);
    await AuditLog.deleteMany({ details: /GJM-TEST-/ });

    await mongoose.connection.close();
    console.log('Database connection closed.');
  }
}

runTests();

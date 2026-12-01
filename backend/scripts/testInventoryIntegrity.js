import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/user.model.js';
import Product from '../models/product.model.js';
import Category from '../models/category.model.js';
import Address from '../models/address.model.js';
import Cart from '../models/cart.model.js';
import Order from '../models/order.model.js';
import StockMovement from '../models/stockMovement.model.js';
import StoreSettings from '../models/setting.model.js';
import { createOrder, cancelOrder, updateOrderStatusAdmin, restoreOrderStock } from '../controllers/order.controller.js';

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    passedTests++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
  }
}

// Helper to simulate Express req/res
const mockReqRes = (user = null, params = {}, body = {}, query = {}) => {
  const req = { user, params, body, query, headers: {}, cookies: {} };
  let statusCode = 200;
  let responseData = null;
  let resolvePromise;
  const promise = new Promise((resolve) => {
    resolvePromise = resolve;
  });

  const res = {
    status: (code) => {
      statusCode = code;
      return res;
    },
    json: (data) => {
      responseData = data;
      resolvePromise({ statusCode, responseData });
      return res;
    }
  };

  return { req, res, promise, getResult: () => ({ statusCode, responseData }) };
};

async function runInventoryTests() {
  console.log('\n======================================================');
  console.log('--- STEP 2: INVENTORY & PRODUCT VARIANT INTEGRITY TEST SUITE ---');
  console.log('======================================================\n');

  await connectDB();

  // Ensure store is open in settings
  const settings = await StoreSettings.getSingletonSettings();
  settings.store.storeStatus = 'OPEN';
  settings.store.minimumOrderAmount = 0;
  await settings.save();

  // Test User
  const testUser = await User.findOne({ role: { $in: ['CUSTOMER', 'user'] } });
  const testAdmin = await User.findOne({ role: { $in: ['admin', 'SUPER_ADMIN', 'ADMIN'] } });
  let testCat = await Category.findOne({});
  if (!testCat) {
    testCat = await Category.create({ name: 'Integrity Test Category', slug: 'integrity-test-category' });
  }

  // Ensure test address exists
  let testAddress = await Address.findOne({ user: testUser._id });
  if (!testAddress) {
    testAddress = await Address.create({
      user: testUser._id,
      fullName: 'Integrity Tester',
      phone: '9876543210',
      pincode: '823001',
      addressLine: 'Golbigha Road',
      areaLandmark: 'Near Station',
      city: 'Gaya',
      district: 'Gaya',
      state: 'Bihar',
      latitude: 24.7955,
      longitude: 85.0002
    });
  }

  const timestamp = Date.now();

  console.log('\n[TEST 1] Single Variant Stock Deduction & Snapshotting');
  // Create product with variant
  const product1 = await Product.create({
    name: `Integrity Apple ${timestamp}`,
    sku: `TEST-APPLE-${timestamp}`,
    category: testCat._id,
    description: 'Test apple with variants',
    price: 150,
    discountPrice: 140,
    stockQuantity: 20,
    status: 'active',
    variants: [
      {
        unit: '1 kg Box',
        label: '1 kg Premium Box',
        price: 150,
        discountPrice: 140,
        discountPercent: 7,
        stockQuantity: 20,
        sku: `TEST-APPLE-1KG-${timestamp}`,
        status: 'active',
        isActive: true
      }
    ]
  });

  const var1 = product1.variants[0];

  // Populate cart with variant
  await Cart.findOneAndUpdate(
    { user: testUser._id },
    {
      items: [
        {
          product: product1._id,
          variant: var1._id,
          price: 140,
          quantity: 3
        }
      ],
      discountAmount: 0,
      totalAmount: 420
    },
    { upsert: true }
  );

  // Place order
  const { req: o1Req, res: o1Res, promise: o1Promise } = mockReqRes(testUser, {}, {
    addressId: testAddress._id.toString(),
    paymentMethod: 'COD'
  });
  createOrder(o1Req, o1Res);
  const o1Result = await o1Promise;
  assert(o1Result.statusCode === 201, 'Order with variant placed successfully (201)');

  const createdOrder1 = o1Result.responseData.order;
  assert(createdOrder1.orderItems.length === 1, 'Order has 1 item');
  assert(createdOrder1.orderItems[0].variant.toString() === var1._id.toString(), 'orderItem preserved exact variant ID');
  assert(createdOrder1.orderItems[0].price === 140, 'orderItem preserved snapshot price');
  assert(createdOrder1.orderItems[0].sku === var1.sku, 'orderItem preserved variant SKU snapshot');

  // Verify stock in DB
  const refreshedProd1 = await Product.findById(product1._id);
  const refreshedVar1 = refreshedProd1.variants.id(var1._id);
  assert(refreshedVar1.stockQuantity === 17, `Variant stock correctly decremented from 20 to 17 (actual: ${refreshedVar1.stockQuantity})`);
  assert(refreshedProd1.stockQuantity === 17, `Product-level stock synchronized to 17 (actual: ${refreshedProd1.stockQuantity})`);

  // Verify StockMovement
  const sm1 = await StockMovement.findOne({ orderId: createdOrder1.orderId, variant: var1._id });
  assert(sm1 !== null, 'StockMovement record created with orderId and variant');
  assert(sm1.previousStock === 20 && sm1.newStock === 17 && sm1.quantity === 3, 'StockMovement accurately captured stock transition');

  console.log('\n[TEST 2] Variant Stock Restoration on Customer Cancellation');
  const { req: c1Req, res: c1Res, promise: c1Promise } = mockReqRes(testUser, { id: createdOrder1._id.toString() }, {
    reason: 'Customer cancelled test item'
  });
  cancelOrder(c1Req, c1Res);
  const c1Result = await c1Promise;
  assert(c1Result.statusCode === 200, 'Order cancelled by customer successfully (200)');

  const restoredProd1 = await Product.findById(product1._id);
  const restoredVar1 = restoredProd1.variants.id(var1._id);
  assert(restoredVar1.stockQuantity === 20, `Variant stock correctly restored from 17 back to 20 (actual: ${restoredVar1.stockQuantity})`);
  assert(restoredProd1.stockQuantity === 20, `Product total stock correctly restored back to 20 (actual: ${restoredProd1.stockQuantity})`);

  const smRestore1 = await StockMovement.findOne({ orderId: createdOrder1.orderId, type: 'stock_in' });
  assert(smRestore1 !== null && smRestore1.variant.toString() === var1._id.toString(), 'Stock-in movement recorded for variant restoration');

  console.log('\n[TEST 3] Two Variants of the Same Product in Single Order');
  const productMulti = await Product.create({
    name: `Integrity Mango ${timestamp}`,
    sku: `TEST-MANGO-${timestamp}`,
    category: testCat._id,
    description: 'Multi-variant mango',
    price: 100,
    discountPrice: 90,
    stockQuantity: 40,
    status: 'active',
    variants: [
      {
        unit: '1 kg',
        price: 100,
        discountPrice: 90,
        stockQuantity: 15,
        sku: `MANGO-1KG-${timestamp}`,
        status: 'active',
        isActive: true
      },
      {
        unit: '2 kg',
        price: 190,
        discountPrice: 170,
        stockQuantity: 25,
        sku: `MANGO-2KG-${timestamp}`,
        status: 'active',
        isActive: true
      }
    ]
  });

  const mVarA = productMulti.variants[0];
  const mVarB = productMulti.variants[1];

  await Cart.findOneAndUpdate(
    { user: testUser._id },
    {
      items: [
        { product: productMulti._id, variant: mVarA._id, price: 90, quantity: 2 },
        { product: productMulti._id, variant: mVarB._id, price: 170, quantity: 5 }
      ],
      discountAmount: 0,
      totalAmount: 90 * 2 + 170 * 5
    },
    { upsert: true }
  );

  const { req: oMultiReq, res: oMultiRes, promise: oMultiPromise } = mockReqRes(testUser, {}, {
    addressId: testAddress._id.toString(),
    paymentMethod: 'COD'
  });
  createOrder(oMultiReq, oMultiRes);
  const oMultiResult = await oMultiPromise;
  assert(oMultiResult.statusCode === 201, 'Order with multiple variants of same product placed');

  const refreshedMulti = await Product.findById(productMulti._id);
  const refA = refreshedMulti.variants.id(mVarA._id);
  const refB = refreshedMulti.variants.id(mVarB._id);
  assert(refA.stockQuantity === 13, `Variant A stock decremented from 15 to 13 (actual: ${refA.stockQuantity})`);
  assert(refB.stockQuantity === 20, `Variant B stock decremented from 25 to 20 (actual: ${refB.stockQuantity})`);
  assert(refreshedMulti.stockQuantity === 33, `Product stock matches sum of variants: 33 (actual: ${refreshedMulti.stockQuantity})`);

  // Admin cancellation
  const multiOrderId = oMultiResult.responseData.order._id;
  const { req: adminCancReq, res: adminCancRes, promise: adminCancPromise } = mockReqRes(testAdmin, { id: multiOrderId.toString() }, {
    orderStatus: 'Cancelled',
    reason: 'Admin cancelled order'
  });
  updateOrderStatusAdmin(adminCancReq, adminCancRes);
  await adminCancPromise;

  const adminRestoredMulti = await Product.findById(productMulti._id);
  assert(adminRestoredMulti.variants.id(mVarA._id).stockQuantity === 15, 'Variant A restored to 15 by Admin cancellation');
  assert(adminRestoredMulti.variants.id(mVarB._id).stockQuantity === 25, 'Variant B restored to 25 by Admin cancellation');
  assert(adminRestoredMulti.stockQuantity === 40, 'Product total stock restored to 40');

  console.log('\n[TEST 4] Mixed Variant and Base Product Multi-Item Order');
  const productBase = await Product.create({
    name: `Integrity Salt ${timestamp}`,
    sku: `TEST-SALT-${timestamp}`,
    category: testCat._id,
    description: 'Base product without variants',
    price: 30,
    discountPrice: 25,
    stockQuantity: 50,
    status: 'active',
    variants: []
  });

  await Cart.findOneAndUpdate(
    { user: testUser._id },
    {
      items: [
        { product: productMulti._id, variant: mVarA._id, price: 90, quantity: 3 },
        { product: productBase._id, price: 25, quantity: 4 }
      ],
      discountAmount: 0,
      totalAmount: 90 * 3 + 25 * 4
    },
    { upsert: true }
  );

  const { req: oMixReq, res: oMixRes, promise: oMixPromise } = mockReqRes(testUser, {}, {
    addressId: testAddress._id.toString(),
    paymentMethod: 'COD'
  });
  createOrder(oMixReq, oMixRes);
  const oMixResult = await oMixPromise;
  assert(oMixResult.statusCode === 201, 'Mixed variant and base order placed successfully');

  const postMixMulti = await Product.findById(productMulti._id);
  const postMixBase = await Product.findById(productBase._id);
  assert(postMixMulti.variants.id(mVarA._id).stockQuantity === 12, 'Mixed order variant stock decremented to 12');
  assert(postMixBase.stockQuantity === 46, 'Mixed order base stock decremented to 46');

  // Cancel mixed order
  const { req: cMixReq, res: cMixRes, promise: cMixPromise } = mockReqRes(testUser, { id: oMixResult.responseData.order._id.toString() }, {});
  cancelOrder(cMixReq, cMixRes);
  await cMixPromise;

  const restoredMixMulti = await Product.findById(productMulti._id);
  const restoredMixBase = await Product.findById(productBase._id);
  assert(restoredMixMulti.variants.id(mVarA._id).stockQuantity === 15, 'Mixed order variant restored to 15');
  assert(restoredMixBase.stockQuantity === 50, 'Mixed order base restored to 50');

  console.log('\n[TEST 5] Concurrent Orders: Atomic Stock & Overselling Protection');
  const limitedProduct = await Product.create({
    name: `Integrity Limited Item ${timestamp}`,
    sku: `TEST-LIMITED-${timestamp}`,
    category: testCat._id,
    description: 'Item with exactly 2 units',
    price: 50,
    discountPrice: 50,
    stockQuantity: 2,
    status: 'active',
    variants: [
      {
        unit: '1 Pack',
        price: 50,
        discountPrice: 50,
        stockQuantity: 2,
        sku: `LIMITED-VAR-${timestamp}`,
        status: 'active',
        isActive: true
      }
    ]
  });
  const limitedVar = limitedProduct.variants[0];

  // Try placing 3 concurrent orders of 1 unit each when stock is only 2
  // Simulate 3 users carting 1 unit
  const placeOneOrder = async (idx) => {
    // Set cart for user
    await Cart.findOneAndUpdate(
      { user: testUser._id },
      {
        items: [{ product: limitedProduct._id, variant: limitedVar._id, price: 50, quantity: 1 }],
        discountAmount: 0,
        totalAmount: 50
      },
      { upsert: true }
    );
    const { req, res, promise } = mockReqRes(testUser, {}, {
      addressId: testAddress._id.toString(),
      paymentMethod: 'COD'
    });
    createOrder(req, res);
    return promise;
  };

  const results = await Promise.all([
    placeOneOrder(1),
    placeOneOrder(2),
    placeOneOrder(3)
  ]);

  const successes = results.filter(r => r.statusCode === 201);
  const failures = results.filter(r => r.statusCode === 400 || r.statusCode === 500);

  assert(successes.length === 2, `Exactly 2 concurrent orders succeeded (got: ${successes.length})`);
  assert(failures.length === 1, `Exactly 1 concurrent order was rejected due to stock limit (got: ${failures.length})`);

  const finalLimited = await Product.findById(limitedProduct._id);
  assert(finalLimited.variants[0].stockQuantity === 0, 'Final variant stock is exactly 0 (no overselling)');
  assert(finalLimited.stockQuantity === 0, 'Final product stock is exactly 0 (never negative)');

  console.log('\n[TEST 6] Insufficient Stock Request Rejection');
  await Cart.findOneAndUpdate(
    { user: testUser._id },
    {
      items: [{ product: limitedProduct._id, variant: limitedVar._id, price: 50, quantity: 5 }],
      discountAmount: 0,
      totalAmount: 250
    },
    { upsert: true }
  );
  const { req: oInsReq, res: oInsRes, promise: oInsPromise } = mockReqRes(testUser, {}, {
    addressId: testAddress._id.toString(),
    paymentMethod: 'COD'
  });
  createOrder(oInsReq, oInsRes);
  const insResult = await oInsPromise;
  assert(insResult.statusCode >= 400, 'Order with quantity exceeding available stock was rejected');

  console.log('\n[TEST 7] Inactive Variant Cannot Be Ordered');
  const inactiveVarProduct = await Product.create({
    name: `Integrity Inactive Var ${timestamp}`,
    sku: `TEST-INACT-${timestamp}`,
    category: testCat._id,
    description: 'Has inactive variant',
    price: 80,
    discountPrice: 80,
    stockQuantity: 10,
    status: 'active',
    variants: [
      {
        unit: 'Inactive Unit',
        price: 80,
        discountPrice: 80,
        stockQuantity: 10,
        sku: `INACT-VAR-${timestamp}`,
        status: 'inactive',
        isActive: false
      }
    ]
  });
  const inactVar = inactiveVarProduct.variants[0];

  await Cart.findOneAndUpdate(
    { user: testUser._id },
    {
      items: [{ product: inactiveVarProduct._id, variant: inactVar._id, price: 80, quantity: 1 }],
      discountAmount: 0,
      totalAmount: 80
    },
    { upsert: true }
  );

  const { req: oInactReq, res: oInactRes, promise: oInactPromise } = mockReqRes(testUser, {}, {
    addressId: testAddress._id.toString(),
    paymentMethod: 'COD'
  });
  createOrder(oInactReq, oInactRes);
  const inactResult = await oInactPromise;
  assert(inactResult.statusCode >= 400, 'Order containing inactive variant was strictly rejected');
  const unchangeInact = await Product.findById(inactiveVarProduct._id);
  assert(unchangeInact.variants[0].stockQuantity === 10, 'Stock of inactive variant remained untouched');

  console.log('\n[TEST 8] Duplicate Cancellation Prevention (Idempotency)');
  // We cancel the order from Test 5 (one of the successful ones)
  const orderToDoubleCancel = successes[0].responseData.order;
  const { req: dup1Req, res: dup1Res, promise: dup1Promise } = mockReqRes(testUser, { id: orderToDoubleCancel._id.toString() }, {});
  cancelOrder(dup1Req, dup1Res);
  const dup1ResObj = await dup1Promise;
  assert(dup1ResObj.statusCode === 200, 'First cancellation succeeded and restored 1 stock');

  const stockAfterFirstCancel = (await Product.findById(limitedProduct._id)).variants[0].stockQuantity;
  assert(stockAfterFirstCancel === 1, 'Stock restored to 1');

  // Attempt second cancellation
  const { req: dup2Req, res: dup2Res, promise: dup2Promise } = mockReqRes(testUser, { id: orderToDoubleCancel._id.toString() }, {});
  cancelOrder(dup2Req, dup2Res);
  const dup2ResObj = await dup2Promise;
  assert(dup2ResObj.statusCode === 400, 'Second cancellation was rejected with 400 (Already cancelled)');

  const stockAfterSecondCancel = (await Product.findById(limitedProduct._id)).variants[0].stockQuantity;
  assert(stockAfterSecondCancel === 1, 'Stock was NOT restored twice (idempotency preserved)');

  console.log('\n[TEST 9] Delivered Orders Do Not Restore Stock');
  // Create an order, mark it Delivered, then attempt to restore stock
  const delvProduct = await Product.create({
    name: `Integrity Delivered Item ${timestamp}`,
    sku: `TEST-DELV-${timestamp}`,
    category: testCat._id,
    description: 'Delivered item test',
    price: 40,
    discountPrice: 40,
    stockQuantity: 10,
    status: 'active',
    variants: [{ unit: '1 pc', price: 40, stockQuantity: 10, sku: `DELV-VAR-${timestamp}` }]
  });
  const delvVar = delvProduct.variants[0];

  await Cart.findOneAndUpdate(
    { user: testUser._id },
    {
      items: [{ product: delvProduct._id, variant: delvVar._id, price: 40, quantity: 2 }],
      totalAmount: 80
    },
    { upsert: true }
  );
  const { req: oDelvReq, res: oDelvRes, promise: oDelvPromise } = mockReqRes(testUser, {}, {
    addressId: testAddress._id.toString(),
    paymentMethod: 'COD'
  });
  createOrder(oDelvReq, oDelvRes);
  const oDelvResult = await oDelvPromise;
  const delvOrder = oDelvResult.responseData.order;

  // Mark delivered directly
  await Order.updateOne({ _id: delvOrder._id }, { orderStatus: 'Delivered' });
  const fetchedDelvOrder = await Order.findById(delvOrder._id);

  // Attempt restoreOrderStock
  const delvRestoreResult = await restoreOrderStock(fetchedDelvOrder, testAdmin, 'Admin', 'Attempted delivered restore');
  assert(delvRestoreResult.success === false, 'Stock restoration rejected for delivered order');

  const stockAfterDelvAttempt = (await Product.findById(delvProduct._id)).variants[0].stockQuantity;
  assert(stockAfterDelvAttempt === 8, 'Delivered order stock was NOT restored (remains 8)');

  console.log('\n[TEST 10] Historical Order Compatibility (No Variant ID)');
  // Create historical order record without variant field
  const histProduct = await Product.create({
    name: `Historical Product ${timestamp}`,
    sku: `TEST-HIST-${timestamp}`,
    category: testCat._id,
    description: 'Legacy product',
    price: 60,
    stockQuantity: 15,
    status: 'active'
  });

  const histOrder = await Order.create({
    orderId: `GJM-HIST-${timestamp}`,
    user: testUser._id,
    orderItems: [
      {
        product: histProduct._id,
        name: histProduct.name,
        image: 'https://via.placeholder.com/150',
        price: 60,
        quantity: 3
        // Notice: NO variant field
      }
    ],
    shippingAddress: {
      fullName: testAddress.fullName,
      phone: testAddress.phone,
      pincode: testAddress.pincode,
      addressLine: testAddress.addressLine,
      areaLandmark: testAddress.areaLandmark,
      city: testAddress.city,
      state: testAddress.state
    },
    paymentMethod: 'COD',
    paymentStatus: 'Pending',
    orderStatus: 'Confirmed',
    totalAmount: 180
  });

  // Deduct manually to simulate historical placement
  await Product.updateOne({ _id: histProduct._id }, { $inc: { stockQuantity: -3 } });
  assert((await Product.findById(histProduct._id)).stockQuantity === 12, 'Historical stock was 12 before cancellation');

  // Cancel historical order as Admin
  const { req: histCancReq, res: histCancRes, promise: histCancPromise } = mockReqRes(testAdmin, { id: histOrder._id.toString() }, {
    orderStatus: 'Cancelled'
  });
  updateOrderStatusAdmin(histCancReq, histCancRes);
  await histCancPromise;

  const restoredHistProd = await Product.findById(histProduct._id);
  assert(restoredHistProd.stockQuantity === 15, 'Historical order stock safely restored to 15 without errors');

  const histMovement = await StockMovement.findOne({ orderId: histOrder.orderId });
  assert(histMovement !== null && histMovement.variant === null, 'Historical stock movement logged with variant: null');

  console.log('\n[TEST 11] Failed Payment Behavior');
  // Order placed with RAZORPAY
  const rzpProduct = await Product.create({
    name: `Integrity Rzp Item ${timestamp}`,
    sku: `TEST-RZP-${timestamp}`,
    category: testCat._id,
    description: 'Online payment test item',
    price: 110,
    stockQuantity: 10,
    status: 'active',
    variants: [{ unit: '1 pc', price: 110, stockQuantity: 10, sku: `RZP-VAR-${timestamp}` }]
  });

  await Cart.findOneAndUpdate(
    { user: testUser._id },
    {
      items: [{ product: rzpProduct._id, variant: rzpProduct.variants[0]._id, price: 110, quantity: 2 }],
      totalAmount: 220
    },
    { upsert: true }
  );

  const { req: oRzpReq, res: oRzpRes, promise: oRzpPromise } = mockReqRes(testUser, {}, {
    addressId: testAddress._id.toString(),
    paymentMethod: 'RAZORPAY'
  });
  createOrder(oRzpReq, oRzpRes);
  const oRzpResult = await oRzpPromise;
  const rzpOrder = oRzpResult.responseData.order;

  assert(rzpOrder.paymentMethod === 'RAZORPAY', 'Order created with RAZORPAY');
  assert((await Product.findById(rzpProduct._id)).variants[0].stockQuantity === 8, 'Stock temporarily held (decremented to 8)');

  // Simulate payment failure and customer cancellation
  await Order.updateOne({ _id: rzpOrder._id }, { paymentStatus: 'Failed' });
  const { req: cRzpReq, res: cRzpRes, promise: cRzpPromise } = mockReqRes(testUser, { id: rzpOrder._id.toString() }, {
    reason: 'Payment failed at gateway'
  });
  cancelOrder(cRzpReq, cRzpRes);
  await cRzpPromise;

  const finalRzpStock = (await Product.findById(rzpProduct._id)).variants[0].stockQuantity;
  assert(finalRzpStock === 10, 'Failed payment order cancellation safely restored stock back to 10 (no permanent consumption)');

  // Cleanup test products created during test
  await Product.deleteMany({ sku: { $regex: timestamp.toString() } });
  await Order.deleteMany({ orderId: { $regex: timestamp.toString() } });
  await StockMovement.deleteMany({ orderId: { $regex: timestamp.toString() } });

  await mongoose.disconnect();

  console.log(`\n======================================================`);
  console.log(`INVENTORY INTEGRITY TEST RESULTS: ${passedTests} / ${totalTests} PASSED`);
  console.log(`======================================================\n`);

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runInventoryTests().catch((err) => {
  console.error('Inventory integrity test run failed with error:', err);
  process.exit(1);
});


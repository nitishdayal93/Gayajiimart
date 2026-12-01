import dns from 'node:dns';
try {
  dns.setDefaultResultOrder('ipv4first');
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch {}

import dotenv from 'dotenv';
dotenv.config({ path: 'backend/.env' });

process.env.NODE_ENV = 'test';
process.env.ADMIN_EMAIL = 'admin@gayajiimart.com';
process.env.GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';

import http from 'http';
import mongoose from 'mongoose';
import { app } from '../server.js';
import User from '../models/user.model.js';
import Order from '../models/order.model.js';
import Cart from '../models/cart.model.js';
import Address from '../models/address.model.js';
import AuditLog from '../models/auditLog.model.js';
import { setTestTokenVerifier } from '../services/googleAuth.service.js';
import jwt from 'jsonwebtoken';

let server;
let baseUrl;

const results = [];
function report(num, title, passed, detail = '') {
  results.push({ num, title, passed, detail });
  const mark = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${mark} [Test ${num}] ${title}${detail ? ' — ' + detail : ''}`);
}

async function api(path, options = {}) {
  const url = `${baseUrl}${path}`;
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  let data;
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  return { status: res.status, data };
}

async function runTests() {
  console.log('\n========================================================================');
  console.log('🚀 Gaya Jii Mart — Google Sign-In Security & Architecture Test Suite');
  console.log('========================================================================\n');

  try {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI);
    }

    server = http.createServer(app);
    await new Promise(resolve => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    console.log(`Test server running at ${baseUrl}`);

    // Set up test token verifier hook
    const mockTokens = new Map();
    setTestTokenVerifier(async (token) => {
      const entry = mockTokens.get(token);
      if (!entry) {
        const err = new Error('Google token verification failed: Invalid signature or malformed token.');
        err.status = 401;
        throw err;
      }
      if (entry.expired) {
        const err = new Error('Google ID token has expired. Please sign in again.');
        err.status = 401;
        throw err;
      }
      if (entry.wrongAudience) {
        const err = new Error('Google token audience mismatch.');
        err.status = 401;
        throw err;
      }
      if (!entry.emailVerified) {
        const err = new Error('Your Google email address is not verified. A verified email is required for login.');
        err.status = 400;
        throw err;
      }
      return {
        sub: entry.sub,
        email: entry.email.trim().toLowerCase(),
        name: entry.name || 'Google User',
        picture: entry.picture || '',
        emailVerified: true,
      };
    });

    // TEST 1: New customer registration via Google Sign-In
    const newCustEmail = `google_cust_${Date.now()}@example.com`;
    const newCustSub = `sub_google_${Date.now()}`;
    mockTokens.set('token_new_customer', {
      sub: newCustSub,
      email: newCustEmail,
      name: 'Google Customer One',
      emailVerified: true,
    });

    const t1 = await api('/api/auth/google/customer', {
      method: 'POST',
      body: { idToken: 'token_new_customer' },
    });
    const t1User = await User.findOne({ googleSub: newCustSub });
    const passed1 = t1.status === 200 && Boolean(t1.data.token) && t1User?.role === 'CUSTOMER';
    report(1, 'New customer registration via verified Google token (role forced to CUSTOMER)', passed1, `Role: ${t1User?.role}`);

    // TEST 2: Existing customer account linking via Email
    const existingCustEmail = `existing_cust_${Date.now()}@example.com`;
    const existingCustSub = `sub_linked_${Date.now()}`;
    const originalCustomer = await User.create({
      name: 'Old Customer',
      email: existingCustEmail,
      role: 'CUSTOMER',
      status: 'active',
      isEmailVerified: false,
    });

    // Create dummy order and cart for existing customer
    const dummyOrder = await Order.create({
      orderId: `ORD-TEST-${Date.now()}`,
      user: originalCustomer._id,
      orderItems: [],
      shippingAddress: {
        fullName: 'Old Customer',
        phone: '+919876543210',
        pincode: '823001',
        addressLine: 'House 12, Station Road',
        areaLandmark: 'Near Tower',
        city: 'Gaya',
        state: 'Bihar',
      },
      paymentMethod: 'COD',
      itemsPrice: 500,
      totalAmount: 500,
    });

    mockTokens.set('token_existing_customer', {
      sub: existingCustSub,
      email: existingCustEmail,
      name: 'Old Customer Google',
      emailVerified: true,
    });

    const t2 = await api('/api/auth/google/customer', {
      method: 'POST',
      body: { idToken: 'token_existing_customer' },
    });
    const linkedUser = await User.findById(originalCustomer._id);
    const orderCount = await Order.countDocuments({ user: originalCustomer._id });
    const passed2 = t2.status === 200 &&
      linkedUser.googleSub === existingCustSub &&
      linkedUser._id.toString() === originalCustomer._id.toString() &&
      orderCount === 1;
    report(2, 'Existing customer links Google identity preserving _id and order history', passed2, `Linked sub: ${linkedUser?.googleSub}, Orders intact: ${orderCount}`);

    // TEST 3: Invalid token signature rejected
    const t3 = await api('/api/auth/google/customer', {
      method: 'POST',
      body: { idToken: 'invalid_garbage_token_123' },
    });
    report(3, 'Invalid / unsigned token rejected with 401', t3.status === 401, `Status: ${t3.status}`);

    // TEST 4: Expired Google ID token rejected
    mockTokens.set('token_expired', {
      sub: 'sub_expired',
      email: 'expired@example.com',
      expired: true,
      emailVerified: true,
    });
    const t4 = await api('/api/auth/google/customer', {
      method: 'POST',
      body: { idToken: 'token_expired' },
    });
    report(4, 'Expired Google ID token rejected with 401', t4.status === 401, `Message: ${t4.data.message}`);

    // TEST 5: Wrong audience token rejected
    mockTokens.set('token_wrong_audience', {
      sub: 'sub_wrong_aud',
      email: 'wrongaud@example.com',
      wrongAudience: true,
      emailVerified: true,
    });
    const t5 = await api('/api/auth/google/customer', {
      method: 'POST',
      body: { idToken: 'token_wrong_audience' },
    });
    report(5, 'Wrong audience ID token rejected with 401', t5.status === 401, `Message: ${t5.data.message}`);

    // TEST 6: Unverified email rejected
    mockTokens.set('token_unverified_email', {
      sub: 'sub_unverified',
      email: 'unverified@example.com',
      emailVerified: false,
    });
    const t6 = await api('/api/auth/google/customer', {
      method: 'POST',
      body: { idToken: 'token_unverified_email' },
    });
    report(6, 'Unverified Google email rejected with 400', t6.status === 400, `Message: ${t6.data.message}`);

    // TEST 7: Staff account attempting Customer Google login is rejected
    const staffEmail = `staff_${Date.now()}@gayajiimart.com`;
    const staffUser = await User.create({
      name: 'Store Manager',
      email: staffEmail,
      role: 'ORDER_MANAGER',
      status: 'active',
      isEmailVerified: true,
    });
    mockTokens.set('token_staff_customer_attempt', {
      sub: `sub_staff_${Date.now()}`,
      email: staffEmail,
      emailVerified: true,
    });
    const t7 = await api('/api/auth/google/customer', {
      method: 'POST',
      body: { idToken: 'token_staff_customer_attempt' },
    });
    report(7, 'Staff account attempting customer Google login rejected with 403', t7.status === 403, `Message: ${t7.data.message}`);

    // TEST 8: Delivery Agent attempting Customer Google login is rejected
    const agentEmail = `agent_${Date.now()}@gayajiimart.com`;
    const agentUser = await User.create({
      name: 'Agent Tester',
      email: agentEmail,
      agentId: 'AGENT999',
      role: 'DELIVERY_AGENT',
      status: 'active',
      agentApprovalStatus: 'APPROVED',
      isEmailVerified: true,
    });
    mockTokens.set('token_agent_customer_attempt', {
      sub: `sub_agent_${Date.now()}`,
      email: agentEmail,
      emailVerified: true,
    });
    const t8 = await api('/api/auth/google/customer', {
      method: 'POST',
      body: { idToken: 'token_agent_customer_attempt' },
    });
    report(8, 'Delivery Agent attempting customer Google login rejected with 403', t8.status === 403, `Message: ${t8.data.message}`);

    // TEST 9: Authorized Admin Google Sign-In
    let adminRecord = await User.findOne({ email: 'admin@gayajiimart.com' });
    if (!adminRecord) {
      adminRecord = await User.create({
        name: 'Gaya Jii Admin',
        email: 'admin@gayajiimart.com',
        role: 'admin',
        status: 'active',
        isEmailVerified: true,
      });
    }
    const adminSub = `sub_admin_${Date.now()}`;
    mockTokens.set('token_authorized_admin', {
      sub: adminSub,
      email: 'admin@gayajiimart.com',
      name: 'Admin Google',
      emailVerified: true,
    });
    const t9 = await api('/api/auth/google/admin', {
      method: 'POST',
      body: { idToken: 'token_authorized_admin' },
    });
    const updatedAdmin = await User.findById(adminRecord._id);
    const passed9 = t9.status === 200 && updatedAdmin.googleSub === adminSub;
    report(9, 'Authorized Admin successfully authenticates via Google Sign-In', passed9, `Admin ID: ${t9.data.user?._id}`);

    // TEST 10: Unauthorized Admin Google identity rejected
    mockTokens.set('token_unauthorized_admin', {
      sub: `sub_unauth_admin_${Date.now()}`,
      email: 'hacker_admin@example.com',
      emailVerified: true,
    });
    const t10 = await api('/api/auth/google/admin', {
      method: 'POST',
      body: { idToken: 'token_unauthorized_admin' },
    });
    report(10, 'Non-configured email attempting Admin Google login rejected with 403', t10.status === 403, `Message: ${t10.data.message}`);

    // TEST 11: Customer email attempting Admin Google login rejected
    mockTokens.set('token_cust_admin_attempt', {
      sub: newCustSub,
      email: newCustEmail,
      emailVerified: true,
    });
    const t11 = await api('/api/auth/google/admin', {
      method: 'POST',
      body: { idToken: 'token_cust_admin_attempt' },
    });
    report(11, 'Customer identity attempting Admin Google login rejected with 403', t11.status === 403, `Status: ${t11.status}`);

    // TEST 12: Delivery Agent attempting Admin Google login rejected
    mockTokens.set('token_agent_admin_attempt', {
      sub: `sub_agent_admin_${Date.now()}`,
      email: agentEmail,
      emailVerified: true,
    });
    const t12 = await api('/api/auth/google/admin', {
      method: 'POST',
      body: { idToken: 'token_agent_admin_attempt' },
    });
    report(12, 'Delivery Agent attempting Admin Google login rejected with 403', t12.status === 403, `Status: ${t12.status}`);

    // TEST 13: Deactivated / blocked account is rejected on Google login
    const blockedCustEmail = `blocked_cust_${Date.now()}@example.com`;
    const blockedCustSub = `sub_blocked_${Date.now()}`;
    await User.create({
      name: 'Blocked Person',
      email: blockedCustEmail,
      googleSub: blockedCustSub,
      role: 'CUSTOMER',
      status: 'blocked',
      isEmailVerified: true,
    });
    mockTokens.set('token_blocked_cust', {
      sub: blockedCustSub,
      email: blockedCustEmail,
      emailVerified: true,
    });
    const t13 = await api('/api/auth/google/customer', {
      method: 'POST',
      body: { idToken: 'token_blocked_cust' },
    });
    report(13, 'Blocked account denied Google authentication with 403', t13.status === 403, `Message: ${t13.data.message}`);

    // TEST 14: Issued JWT passes protected route authentication
    const customerJwt = t1.data.token;
    const t14 = await api('/api/auth/me', {
      headers: { Authorization: `Bearer ${customerJwt}` },
    });
    report(14, 'Google-issued JWT passes auth middleware (/api/auth/me)', t14.status === 200 && t14.data.user?._id === t1User._id.toString(), `User ID: ${t14.data.user?._id}`);

    // Clean up test records
    await User.deleteMany({
      _id: { $in: [t1User._id, originalCustomer._id, staffUser._id, agentUser._id] },
    });
    await Order.deleteMany({ _id: dummyOrder._id });

  } catch (err) {
    console.error('Google Auth Test Exception:', err);
  } finally {
    if (server) {
      await new Promise(resolve => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }

  const passed = results.filter(r => r.passed).length;
  console.log('\n============================================================');
  console.log(`📊 FINAL TEST RESULTS: ${passed} / ${results.length} PASSED`);
  console.log('============================================================\n');

  if (passed === results.length) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests();

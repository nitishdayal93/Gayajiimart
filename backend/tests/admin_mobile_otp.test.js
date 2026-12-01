import dns from 'node:dns';
try {
  dns.setDefaultResultOrder('ipv4first');
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch {}

import dotenv from 'dotenv';
dotenv.config({ path: 'backend/.env' });

process.env.NODE_ENV = 'test';
process.env.OTP_TEST_MODE = 'true';
process.env.SMS_PROVIDER = 'mock';
process.env.ADMIN_PHONE = '+919999999999';
process.env.ADMIN_EMAIL = 'admin@gayajiimart.com';

import http from 'http';
import mongoose from 'mongoose';
import { app } from '../server.js';
import User from '../models/user.model.js';
import OtpChallenge from '../models/otpChallenge.model.js';
import { testDeliveryStore } from '../services/otpProvider.service.js';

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
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTests() {
  console.log('\n========================================================================');
  console.log('🚀 Gaya Jii Mart — Step 2: Single Admin Mobile Number + OTP Test Suite');
  console.log('========================================================================\n');

  try {
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    console.log(`Test server active at ${baseUrl}\n`);

    const adminPhone = process.env.ADMIN_PHONE; // '+919999999999'

    // Verify admin exists in DB
    const adminUser = await User.findOne({ mobile: adminPhone });
    if (!adminUser) {
      throw new Error(`Admin account with phone ${adminPhone} not found in database!`);
    }

    // Create a dummy customer and dummy delivery agent for role rejection tests
    const dummyCustPhone = '+919811009988';
    await User.findOneAndUpdate(
      { mobile: dummyCustPhone },
      { name: 'Dummy Cust', mobile: dummyCustPhone, role: 'CUSTOMER', status: 'active' },
      { upsert: true, new: true }
    );

    const dummyAgentPhone = '+919811009977';
    await User.findOneAndUpdate(
      { mobile: dummyAgentPhone },
      { name: 'Dummy Agent', mobile: dummyAgentPhone, role: 'DELIVERY_AGENT', agentApprovalStatus: 'APPROVED', status: 'active' },
      { upsert: true, new: true }
    );

    // -------------------------------------------------------------------------
    // TEST 1: Authorized Admin can request OTP
    // -------------------------------------------------------------------------
    testDeliveryStore.lastDispatched = null;
    const req1 = await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: adminPhone, channel: 'sms' },
    });
    const pass1 = req1.status === 200 && req1.data?.success === true && req1.data?.cooldownSeconds === 60;
    report(1, 'Authorized Admin can request OTP using ADMIN_PHONE', pass1, `Status: ${req1.status}`);

    // -------------------------------------------------------------------------
    // TEST 2: Authorized Admin can verify OTP and receive JWT
    // -------------------------------------------------------------------------
    const otp1 = testDeliveryStore.lastDispatched?.otp;
    const ver2 = await api('/api/auth/admin/verify-otp', {
      method: 'POST',
      body: { phone: adminPhone, otp: otp1 },
    });
    const adminToken = ver2.data?.token;
    const pass2 =
      ver2.status === 200 &&
      ver2.data?.success === true &&
      !!adminToken &&
      ['admin', 'ADMIN', 'SUPER_ADMIN'].includes(ver2.data?.user?.role);
    report(2, 'Authorized Admin verifies OTP & receives Admin JWT session', pass2, `Role: ${ver2.data?.user?.role}`);

    // -------------------------------------------------------------------------
    // TEST 3: Unauthorized mobile number rejected with 403 on Request OTP
    // -------------------------------------------------------------------------
    const unauthorizedPhone = '+919877777777';
    const req3 = await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: unauthorizedPhone, channel: 'sms' },
    });
    const pass3 = req3.status === 403 && req3.data?.message?.includes('not authorized for administrator access');
    report(3, 'Unauthorized mobile number rejected on request with HTTP 403', pass3, req3.data?.message);

    // -------------------------------------------------------------------------
    // TEST 4: Unauthorized mobile number rejected with 403 on Verify OTP
    // -------------------------------------------------------------------------
    const ver4 = await api('/api/auth/admin/verify-otp', {
      method: 'POST',
      body: { phone: unauthorizedPhone, otp: '123456' },
    });
    const pass4 = ver4.status === 403 && ver4.data?.message?.includes('Identity mismatch');
    report(4, 'Unauthorized mobile number rejected on verify with HTTP 403', pass4, ver4.data?.message);

    // -------------------------------------------------------------------------
    // TEST 5: Customer cannot request or verify Admin OTP
    // -------------------------------------------------------------------------
    const req5 = await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: dummyCustPhone, channel: 'sms' },
    });
    const pass5 = req5.status === 403;
    report(5, 'Customer mobile number blocked from Admin portal (HTTP 403)', pass5, `Status: ${req5.status}`);

    // -------------------------------------------------------------------------
    // TEST 6: Delivery Agent cannot request or verify Admin OTP
    // -------------------------------------------------------------------------
    const req6 = await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: dummyAgentPhone, channel: 'sms' },
    });
    const pass6 = req6.status === 403;
    report(6, 'Delivery Agent mobile number blocked from Admin portal (HTTP 403)', pass6, `Status: ${req6.status}`);

    // -------------------------------------------------------------------------
    // TEST 7: Incorrect OTP rejected with attempt countdown (max 5)
    // -------------------------------------------------------------------------
    // Clear cooldown for test isolation
    await OtpChallenge.updateMany({ phone: adminPhone, panel: 'ADMIN' }, { isUsed: true });
    testDeliveryStore.lastDispatched = null;

    await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: adminPhone, channel: 'sms' },
    });

    const wrong1 = await api('/api/auth/admin/verify-otp', {
      method: 'POST',
      body: { phone: adminPhone, otp: '000000' },
    });

    // Exhaust 4 remaining attempts
    await api('/api/auth/admin/verify-otp', { method: 'POST', body: { phone: adminPhone, otp: '111111' } });
    await api('/api/auth/admin/verify-otp', { method: 'POST', body: { phone: adminPhone, otp: '222222' } });
    await api('/api/auth/admin/verify-otp', { method: 'POST', body: { phone: adminPhone, otp: '333333' } });
    const wrong5 = await api('/api/auth/admin/verify-otp', {
      method: 'POST',
      body: { phone: adminPhone, otp: '444444' },
    });

    const wrong6 = await api('/api/auth/admin/verify-otp', {
      method: 'POST',
      body: { phone: adminPhone, otp: '555555' },
    });

    const pass7 =
      wrong1.status === 400 &&
      wrong1.data?.message?.includes('4 attempt(s) remaining') &&
      wrong5.status === 400 &&
      wrong5.data?.message?.includes('Maximum attempts reached') &&
      wrong6.status === 400;
    report(7, 'Incorrect Admin OTP rejected with attempt countdown (max 5)', pass7, `5th: ${wrong5.data?.message}`);

    // -------------------------------------------------------------------------
    // TEST 8: Expired Admin OTP rejected (> 5 minutes)
    // -------------------------------------------------------------------------
    await OtpChallenge.updateMany({ phone: adminPhone, panel: 'ADMIN' }, { isUsed: true });
    testDeliveryStore.lastDispatched = null;

    await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: adminPhone, channel: 'sms' },
    });
    const otp8 = testDeliveryStore.lastDispatched?.otp;

    // Simulate OTP expiration
    await OtpChallenge.findOneAndUpdate(
      { phone: adminPhone, panel: 'ADMIN', isUsed: false },
      { expiresAt: new Date(Date.now() - 1000) }
    );

    const ver8 = await api('/api/auth/admin/verify-otp', {
      method: 'POST',
      body: { phone: adminPhone, otp: otp8 },
    });
    const pass8 = ver8.status === 400 && ver8.data?.message?.toLowerCase().includes('expired');
    report(8, 'Expired Admin OTP rejected after 5 minutes', pass8, ver8.data?.message);

    // -------------------------------------------------------------------------
    // TEST 9: Single-Use Admin OTP (Reuse strictly rejected)
    // -------------------------------------------------------------------------
    await OtpChallenge.updateMany({ phone: adminPhone, panel: 'ADMIN' }, { isUsed: true });
    testDeliveryStore.lastDispatched = null;

    await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: adminPhone, channel: 'sms' },
    });
    const otp9 = testDeliveryStore.lastDispatched?.otp;

    const firstUse = await api('/api/auth/admin/verify-otp', {
      method: 'POST',
      body: { phone: adminPhone, otp: otp9 },
    });

    const secondUse = await api('/api/auth/admin/verify-otp', {
      method: 'POST',
      body: { phone: adminPhone, otp: otp9 },
    });

    const pass9 =
      firstUse.status === 200 &&
      secondUse.status === 400 &&
      secondUse.data?.message?.includes('No active OTP request found');
    report(9, 'Single-use Admin OTP: Replay/reuse strictly rejected', pass9, secondUse.data?.message);

    // -------------------------------------------------------------------------
    // TEST 10: Resend Cooldown (60s) Enforced
    // -------------------------------------------------------------------------
    await OtpChallenge.updateMany({ phone: adminPhone, panel: 'ADMIN' }, { isUsed: true });
    const req10a = await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: adminPhone, channel: 'sms' },
    });
    const req10b = await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: adminPhone, channel: 'sms' },
    });
    const pass10 = req10a.status === 200 && req10b.status === 429 && req10b.data?.cooldownRemaining > 0;
    report(10, 'Resend cooldown enforced (HTTP 429 within 60s)', pass10, `Remaining: ${req10b.data?.cooldownRemaining}s`);

    // -------------------------------------------------------------------------
    // TEST 11: SMS Provider Failure Returns Explicit HTTP 502 (Zero Fake Success)
    // -------------------------------------------------------------------------
    await OtpChallenge.updateMany({ phone: adminPhone, panel: 'ADMIN' }, { isUsed: true });
    process.env.SMS_PROVIDER = 'msg91';
    delete process.env.SMS_AUTH_KEY;

    const failReq = await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: adminPhone, channel: 'sms' },
    });
    const pass11 = failReq.status === 502 && failReq.data?.success === false;
    report(11, 'SMS Provider failure returns explicit 502 (zero fake success)', pass11, `Status: ${failReq.status}`);

    process.env.SMS_PROVIDER = 'mock';

    // -------------------------------------------------------------------------
    // TEST 12: Panel Isolation (Customer OTP cannot authenticate Admin & vice versa)
    // -------------------------------------------------------------------------
    // 1. Create a Customer OTP challenge
    await OtpChallenge.updateMany({ phone: dummyCustPhone, panel: 'CUSTOMER' }, { isUsed: true });
    testDeliveryStore.lastDispatched = null;

    await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: dummyCustPhone, channel: 'sms' },
    });
    const custOtp = testDeliveryStore.lastDispatched?.otp;

    // Try to verify customer OTP against Admin endpoint using Admin phone
    const crossPanelAdmin = await api('/api/auth/admin/verify-otp', {
      method: 'POST',
      body: { phone: adminPhone, otp: custOtp },
    });

    // 2. Create an Admin OTP challenge
    await OtpChallenge.updateMany({ phone: adminPhone, panel: 'ADMIN' }, { isUsed: true });
    testDeliveryStore.lastDispatched = null;
    await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: adminPhone, channel: 'sms' },
    });
    const admOtp = testDeliveryStore.lastDispatched?.otp;

    // Try to verify admin OTP against Customer endpoint
    const crossPanelCust = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: adminPhone, otp: admOtp },
    });

    const pass12 = crossPanelAdmin.status === 400 && crossPanelCust.status === 400;
    report(12, 'Panel isolation: Customer OTP cannot authenticate Admin and vice versa', pass12, `Admin reject: ${crossPanelAdmin.status}, Cust reject: ${crossPanelCust.status}`);

    // -------------------------------------------------------------------------
    // TEST 13: Admin JWT Session can access Admin APIs & Customer Token is Denied
    // -------------------------------------------------------------------------
    // Admin request to admin-only API
    const adminApiReq = await api('/api/auth/admin/users', {
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    // Customer request to admin-only API
    const custLoginRes = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: dummyCustPhone, otp: custOtp },
    });
    const custToken = custLoginRes.data?.token;

    const custOnAdminApi = await api('/api/auth/admin/users', {
      method: 'GET',
      headers: { Authorization: `Bearer ${custToken}` },
    });

    // SingleAdminOnly API test (/api/admin/agents)
    const fleetSummaryReq = await api('/api/admin/agents', {
      method: 'GET',
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    const pass13 =
      adminApiReq.status === 200 &&
      custOnAdminApi.status === 403 &&
      fleetSummaryReq.status === 200;
    report(13, 'Admin JWT grants access to /admin/users & /admin/agents; Customer denied (403)', pass13, `Admin API: ${adminApiReq.status}, Fleet: ${fleetSummaryReq.status}`);

    // -------------------------------------------------------------------------
    // TEST 14: Historical Admin Database Identity & Records Preserved
    // -------------------------------------------------------------------------
    const finalAdmin = await User.findOne({ mobile: adminPhone });
    const pass14 =
      finalAdmin &&
      String(finalAdmin._id) === String(adminUser._id) &&
      finalAdmin.email === 'admin@gayajiimart.com' &&
      finalAdmin.role === 'admin';
    report(14, 'Admin MongoDB account identity preserved (_id, role, email)', pass14, `ID: ${finalAdmin?._id}`);

    // -------------------------------------------------------------------------
    // SUMMARY
    // -------------------------------------------------------------------------
    console.log('\n========================================================================');
    const passedCount = results.filter((r) => r.passed).length;
    const totalCount = results.length;
    console.log(`Results: ${passedCount}/${totalCount} Tests Passed (${Math.round((passedCount / totalCount) * 100)}%)`);
    console.log('========================================================================\n');

    if (passedCount !== totalCount) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  } finally {
    if (server) {
      server.close();
    }
    await mongoose.disconnect();
  }
}

runTests();


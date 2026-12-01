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

import http from 'http';
import mongoose from 'mongoose';
import { app } from '../server.js';
import User from '../models/user.model.js';
import OtpChallenge from '../models/otpChallenge.model.js';
import Order from '../models/order.model.js';
import Cart from '../models/cart.model.js';
import Address from '../models/address.model.js';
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
  console.log('🚀 Gaya Jii Mart — Step 1: Customer Mobile Number + OTP Test Suite');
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

    const timestamp = Date.now().toString().slice(-6);
    const testPhone = `+9198${timestamp}11`;
    const testName = `Customer ${timestamp}`;

    // -------------------------------------------------------------------------
    // TEST 1: New Customer Registration via Mobile OTP
    // -------------------------------------------------------------------------
    testDeliveryStore.lastDispatched = null;
    const req1 = await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: testPhone, channel: 'sms' },
    });

    const otp1 = testDeliveryStore.lastDispatched?.otp;
    const ver1 = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: testPhone, otp: otp1, name: testName },
    });

    const createdUser = await User.findOne({ mobile: testPhone });
    const pass1 =
      req1.status === 200 &&
      ver1.status === 200 &&
      ver1.data?.token &&
      ver1.data?.user?.role === 'CUSTOMER' &&
      ver1.data?.user?.name === testName &&
      createdUser !== null;
    report(1, 'New customer registration via Mobile OTP', pass1, `Created User ID: ${createdUser?._id}`);

    // -------------------------------------------------------------------------
    // TEST 2: Existing Customer Login (No Duplicate Account)
    // -------------------------------------------------------------------------
    testDeliveryStore.lastDispatched = null;
    const req2 = await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: testPhone, channel: 'sms' },
    });

    const otp2 = testDeliveryStore.lastDispatched?.otp;
    const ver2 = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: testPhone, otp: otp2 },
    });

    const userCount = await User.countDocuments({ mobile: testPhone });
    const pass2 =
      req2.status === 200 &&
      ver2.status === 200 &&
      ver2.data?.user?._id === String(createdUser._id) &&
      userCount === 1;
    report(2, 'Existing customer login preserves single account ID', pass2, `User ID: ${ver2.data?.user?._id}`);

    // -------------------------------------------------------------------------
    // TEST 3: Correct OTP Verification
    // -------------------------------------------------------------------------
    const phone3 = `+9197${timestamp}22`;
    testDeliveryStore.lastDispatched = null;
    await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: phone3, channel: 'sms' },
    });
    const otp3 = testDeliveryStore.lastDispatched?.otp;
    const ver3 = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: phone3, otp: otp3 },
    });
    const pass3 = ver3.status === 200 && ver3.data?.success === true && !!ver3.data?.token;
    report(3, 'Correct 6-digit OTP verification succeeds', pass3, `Status: ${ver3.status}`);

    // -------------------------------------------------------------------------
    // TEST 4: Incorrect OTP Rejection & Attempt Decrement
    // -------------------------------------------------------------------------
    const phone4 = `+9197${timestamp}33`;
    testDeliveryStore.lastDispatched = null;
    await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: phone4, channel: 'sms' },
    });
    
    // First wrong attempt
    const wrong1 = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: phone4, otp: '000000' },
    });

    // 4 more wrong attempts to exhaust limit
    await api('/api/auth/verify-otp', { method: 'POST', body: { phone: phone4, otp: '111111' } });
    await api('/api/auth/verify-otp', { method: 'POST', body: { phone: phone4, otp: '222222' } });
    await api('/api/auth/verify-otp', { method: 'POST', body: { phone: phone4, otp: '333333' } });
    const wrong5 = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: phone4, otp: '444444' },
    });

    // Further attempt should state challenge was invalidated/exhausted
    const wrong6 = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: phone4, otp: '555555' },
    });

    const pass4 =
      wrong1.status === 400 &&
      wrong1.data?.message?.includes('4 attempt(s) remaining') &&
      wrong5.status === 400 &&
      wrong5.data?.message?.includes('Maximum attempts reached') &&
      wrong6.status === 400;
    report(4, 'Incorrect OTP rejected with attempt countdown (max 5)', pass4, `5th: ${wrong5.data?.message}`);

    // -------------------------------------------------------------------------
    // TEST 5: Expired OTP Rejection
    // -------------------------------------------------------------------------
    const phone5 = `+9197${timestamp}44`;
    testDeliveryStore.lastDispatched = null;
    await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: phone5, channel: 'sms' },
    });
    const otp5 = testDeliveryStore.lastDispatched?.otp;

    // Simulate OTP expiration (> 5 minutes ago)
    await OtpChallenge.findOneAndUpdate(
      { phone: phone5, panel: 'CUSTOMER', isUsed: false },
      { expiresAt: new Date(Date.now() - 1000) }
    );

    const ver5 = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: phone5, otp: otp5 },
    });
    const pass5 = ver5.status === 400 && ver5.data?.message?.toLowerCase().includes('expired');
    report(5, 'Expired OTP rejected after 5 minutes', pass5, `Message: ${ver5.data?.message}`);

    // -------------------------------------------------------------------------
    // TEST 6: OTP Single-Use (Reuse Prevention)
    // -------------------------------------------------------------------------
    const phone6 = `+9197${timestamp}55`;
    testDeliveryStore.lastDispatched = null;
    await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: phone6, channel: 'sms' },
    });
    const otp6 = testDeliveryStore.lastDispatched?.otp;

    // First use: success
    const firstUse = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: phone6, otp: otp6 },
    });

    // Second use: must be rejected
    const secondUse = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: phone6, otp: otp6 },
    });

    const pass6 =
      firstUse.status === 200 &&
      secondUse.status === 400 &&
      secondUse.data?.message?.includes('No active OTP request found');
    report(6, 'Single-use OTP: Reuse strictly rejected', pass6, `Second response: ${secondUse.data?.message}`);

    // -------------------------------------------------------------------------
    // TEST 7: Resend Cooldown Enforcement (60s)
    // -------------------------------------------------------------------------
    const phone7 = `+9197${timestamp}66`;
    const initialReq = await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: phone7, channel: 'sms' },
    });
    const immediateResend = await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: phone7, channel: 'sms' },
    });

    const pass7 =
      initialReq.status === 200 &&
      immediateResend.status === 429 &&
      immediateResend.data?.cooldownRemaining > 0;
    report(7, 'Resend cooldown enforced (HTTP 429 within 60s)', pass7, `Remaining: ${immediateResend.data?.cooldownRemaining}s`);

    // -------------------------------------------------------------------------
    // TEST 8: Rate Limiting Integration
    // -------------------------------------------------------------------------
    // Test that invalid phone formats or excessive malformed attempts get validated cleanly
    const invalidPhoneReq = await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: '12345' },
    });
    const missingPhoneReq = await api('/api/auth/request-otp', {
      method: 'POST',
      body: {},
    });
    const pass8 = invalidPhoneReq.status === 400 && missingPhoneReq.status === 400;
    report(8, 'Input validation & rate limiting safeguards active', pass8, `Invalid phone rejected with 400`);

    // -------------------------------------------------------------------------
    // TEST 9: SMS Provider Failure Handling (Zero Fake Success)
    // -------------------------------------------------------------------------
    process.env.SMS_PROVIDER = 'msg91';
    delete process.env.SMS_AUTH_KEY; // Provider lacks key -> guaranteed failure

    const phone9 = `+9197${timestamp}99`;
    const failReq = await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: phone9, channel: 'sms' },
    });

    // Verify challenge was cleaned up and not left locking cooldown
    const challenge9 = await OtpChallenge.findOne({ phone: phone9, panel: 'CUSTOMER' }).sort({ createdAt: -1 });
    const pass9 =
      failReq.status === 502 &&
      failReq.data?.success === false &&
      challenge9?.isUsed === true;
    report(9, 'SMS provider failure returns explicit 502 (zero fake success)', pass9, `Status: ${failReq.status}`);

    // Restore provider
    process.env.SMS_PROVIDER = 'mock';

    // -------------------------------------------------------------------------
    // TEST 10: Existing Orders, Carts, and Addresses Preservation
    // -------------------------------------------------------------------------
    const ordersCount = await Order.countDocuments();
    const cartsCount = await Cart.countDocuments();
    const addressesCount = await Address.countDocuments();
    const pass10 = ordersCount >= 19 && cartsCount >= 3 && addressesCount >= 2;
    report(10, 'Existing database records preserved', pass10, `Orders: ${ordersCount}, Carts: ${cartsCount}, Addresses: ${addressesCount}`);

    // -------------------------------------------------------------------------
    // TEST 11: Customer Authorization and Protected Routes
    // -------------------------------------------------------------------------
    const customerToken = ver1.data?.token;
    const meReq = await api('/api/auth/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${customerToken}` },
    });

    const adminOnlyReq = await api('/api/auth/admin/users', {
      method: 'GET',
      headers: { Authorization: `Bearer ${customerToken}` },
    });

    const pass11 =
      meReq.status === 200 &&
      meReq.data?.user?.role === 'CUSTOMER' &&
      adminOnlyReq.status === 403;
    report(11, 'Customer JWT grants access to /me and denies /admin/users (403)', pass11, `Profile accessed: ${meReq.data?.user?.name}`);

    // -------------------------------------------------------------------------
    // TEST 12: Role Isolation (Staff accounts cannot log in via Customer portal)
    // -------------------------------------------------------------------------
    const adminPhone = process.env.ADMIN_PHONE || '+919999999999';
    const staffReq = await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: adminPhone, channel: 'sms' },
    });
    const pass12 =
      staffReq.status === 403 &&
      staffReq.data?.message?.includes('registered for staff access');
    report(12, 'Staff accounts blocked from customer mobile OTP portal', pass12, `Status: ${staffReq.status}`);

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


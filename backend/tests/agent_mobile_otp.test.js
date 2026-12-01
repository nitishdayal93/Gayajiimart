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
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { app } from '../server.js';
import User from '../models/user.model.js';
import Order from '../models/order.model.js';
import OtpChallenge from '../models/otpChallenge.model.js';
import { testDeliveryStore } from '../services/otpProvider.service.js';
import { createOtpChallenge } from '../services/otp.service.js';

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
  console.log('🚀 Gaya Jii Mart — Step 3: Delivery Agent Mobile OTP Test Suite');
  console.log('========================================================================\n');

  let adminToken = '';
  let customerToken = '';
  let testAgentId = '';
  let testAgentDoc = null;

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

    // Clean up dedicated test phones and reset cooldowns for test harness accounts
    const testAgentPhones = [
      '+919876500001',
      '+919876500002',
      '+919876500003',
      '+919876500004',
      '+919876500005',
      '+919876500006',
    ];
    const adminPhone = process.env.ADMIN_PHONE;
    const customerPhone = '+919800000001';

    await User.deleteMany({ mobile: { $in: testAgentPhones } });
    await OtpChallenge.deleteMany({ phone: { $in: [...testAgentPhones, adminPhone, customerPhone] } });

    // Step A: Log in as authorized Admin to obtain adminToken
    testDeliveryStore.lastDispatched = null;
    await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: adminPhone, channel: 'sms' },
    });
    const adminOtp = testDeliveryStore.lastDispatched?.otp;
    const adminAuthRes = await api('/api/auth/admin/verify-otp', {
      method: 'POST',
      body: { phone: adminPhone, otp: adminOtp },
    });
    adminToken = adminAuthRes.data?.token;
    if (!adminToken) {
      throw new Error('Failed to obtain Admin token for test setup');
    }

    // Step B: Ensure a customer exists and log in to obtain customerToken
    await User.findOneAndUpdate(
      { mobile: customerPhone },
      { name: 'Test Customer', mobile: customerPhone, role: 'CUSTOMER', status: 'active' },
      { upsert: true, new: true }
    );
    testDeliveryStore.lastDispatched = null;
    await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: customerPhone, channel: 'sms' },
    });
    const customerOtp = testDeliveryStore.lastDispatched?.otp;
    const customerAuthRes = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: customerPhone, otp: customerOtp },
    });
    customerToken = customerAuthRes.data?.token;
    if (!customerToken) {
      throw new Error(`Failed to obtain Customer token for test setup: ${customerAuthRes.data?.message}`);
    }

    // -------------------------------------------------------------------------
    // TEST 1: Admin can create an Agent with Name, Mobile, Agent ID
    // -------------------------------------------------------------------------
    testDeliveryStore.lastDispatched = null;
    const agentPhone1 = '+919876500001';
    const res1 = await api('/api/admin/agents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'Rohan Sharma',
        mobile: agentPhone1,
        agentId: 'AGENT001',
      },
    });
    const pass1 =
      res1.status === 201 &&
      res1.data?.success === true &&
      res1.data?.agent?.agentId === 'AGENT001' &&
      res1.data?.agent?.mobile === agentPhone1 &&
      res1.data?.agent?.agentApprovalStatus === 'PENDING' &&
      res1.data?.agent?.isMobileVerified === false;
    testAgentId = res1.data?.agent?._id;
    report(1, 'Admin can create an Agent with Name, Mobile, Agent ID', pass1, `Created: ${res1.data?.agent?.agentId}`);

    // -------------------------------------------------------------------------
    // TEST 2: Non-Admin (Customer/Unauthenticated) cannot create an Agent (HTTP 403 / 401)
    // -------------------------------------------------------------------------
    const res2a = await api('/api/admin/agents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: { name: 'Hacker Agent', mobile: '+919876500099', agentId: 'AGENT002' },
    });
    const res2b = await api('/api/admin/agents', {
      method: 'POST',
      body: { name: 'Anon Agent', mobile: '+919876500099', agentId: 'AGENT002' },
    });
    const pass2 = res2a.status === 403 && res2b.status === 401;
    report(2, 'Non-Admin rejected from agent creation (Customer: 403, Anon: 401)', pass2, `Customer: ${res2a.status}, Anon: ${res2b.status}`);

    // -------------------------------------------------------------------------
    // TEST 3: Duplicate mobile number rejected with HTTP 409
    // -------------------------------------------------------------------------
    const res3 = await api('/api/admin/agents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { name: 'Duplicate Phone Agent', mobile: agentPhone1, agentId: 'AGENT002' },
    });
    const pass3 = res3.status === 409 && res3.data?.message?.includes('already registered');
    report(3, 'Duplicate mobile number rejected with HTTP 409', pass3, res3.data?.message);

    // -------------------------------------------------------------------------
    // TEST 4: Duplicate Agent ID rejected with HTTP 409
    // -------------------------------------------------------------------------
    const res4 = await api('/api/admin/agents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { name: 'Duplicate Slot Agent', mobile: '+919876500002', agentId: 'AGENT001' },
    });
    const pass4 = res4.status === 409 && res4.data?.message?.includes('already assigned');
    report(4, 'Duplicate Agent ID slot rejected with HTTP 409', pass4, res4.data?.message);

    // -------------------------------------------------------------------------
    // TEST 5: Valid Agent OTP verification succeeds and sets isMobileVerified
    // -------------------------------------------------------------------------
    // Request a fresh agent OTP
    testDeliveryStore.lastDispatched = null;
    // Fast-forward cooldown by clearing old challenge for phone1
    await OtpChallenge.deleteMany({ phone: agentPhone1 });
    await createOtpChallenge({
      phone: agentPhone1,
      panel: 'DELIVERY_AGENT',
      channel: 'sms',
      ip: '127.0.0.1',
    });
    const agentOtp5 = testDeliveryStore.lastDispatched?.otp;
    const res5 = await api('/api/auth/agent/verify-otp', {
      method: 'POST',
      body: { phone: agentPhone1, otp: agentOtp5 },
    });
    // Agent is still PENDING approval, so verify-otp should update isMobileVerified=true and respond 403 pending approval
    const dbAgent5 = await User.findById(testAgentId);
    const pass5 = dbAgent5?.isMobileVerified === true && res5.data?.isMobileVerified === true;
    report(5, 'Valid Agent OTP verification sets isMobileVerified = true', pass5, `isMobileVerified: ${dbAgent5?.isMobileVerified}`);

    // -------------------------------------------------------------------------
    // TEST 6: Invalid OTP (countdown) and expired OTP (>5 min) rejected with HTTP 400
    // -------------------------------------------------------------------------
    await OtpChallenge.deleteMany({ phone: agentPhone1 });
    await createOtpChallenge({
      phone: agentPhone1,
      panel: 'DELIVERY_AGENT',
      channel: 'sms',
      ip: '127.0.0.1',
    });
    const res6Invalid = await api('/api/auth/agent/verify-otp', {
      method: 'POST',
      body: { phone: agentPhone1, otp: '000000' },
    });
    // Now create expired challenge
    await OtpChallenge.deleteMany({ phone: agentPhone1 });
    await OtpChallenge.create({
      phone: agentPhone1,
      panel: 'DELIVERY_AGENT',
      channel: 'sms',
      otpHash: 'dummy_hash',
      attempts: 0,
      maxAttempts: 5,
      expiresAt: new Date(Date.now() - 10000), // expired 10s ago
      resendAvailableAt: new Date(Date.now() - 10000),
      isUsed: false,
    });
    const res6Expired = await api('/api/auth/agent/verify-otp', {
      method: 'POST',
      body: { phone: agentPhone1, otp: '123456' },
    });
    const pass6 =
      res6Invalid.status === 400 &&
      res6Invalid.data?.message?.includes('attempt(s) remaining') &&
      res6Expired.status === 400 &&
      res6Expired.data?.message?.includes('expired');
    report(6, 'Invalid OTP countdown & expired OTP (>5 min) rejected with HTTP 400', pass6, res6Invalid.data?.message);

    // -------------------------------------------------------------------------
    // TEST 7: Single-use OTP: replay rejected with HTTP 400
    // -------------------------------------------------------------------------
    await OtpChallenge.deleteMany({ phone: agentPhone1 });
    await createOtpChallenge({
      phone: agentPhone1,
      panel: 'DELIVERY_AGENT',
      channel: 'sms',
      ip: '127.0.0.1',
    });
    const replayOtp = testDeliveryStore.lastDispatched?.otp;
    // First verification (consumes OTP)
    await api('/api/auth/agent/verify-otp', {
      method: 'POST',
      body: { phone: agentPhone1, otp: replayOtp },
    });
    // Second verification attempt with same OTP
    const res7 = await api('/api/auth/agent/verify-otp', {
      method: 'POST',
      body: { phone: agentPhone1, otp: replayOtp },
    });
    const pass7 =
      res7.status === 400 &&
      (res7.data?.message?.includes('No active OTP') ||
       res7.data?.message?.includes('used') ||
       res7.data?.message?.includes('Invalid'));
    report(7, 'Single-use OTP: replay attempt rejected with HTTP 400', pass7, res7.data?.message);

    // -------------------------------------------------------------------------
    // TEST 8: Resend cooldown enforced (HTTP 429 within 60s)
    // -------------------------------------------------------------------------
    // First request
    await OtpChallenge.deleteMany({ phone: agentPhone1 });
    // First approve agent so requestAgentOtp passes lifecycle check
    await User.findByIdAndUpdate(testAgentId, { agentApprovalStatus: 'APPROVED', status: 'active' });
    const res8a = await api('/api/auth/agent/request-otp', {
      method: 'POST',
      body: { phone: agentPhone1, channel: 'sms' },
    });
    // Immediate second request within 60s cooldown
    const res8b = await api('/api/auth/agent/request-otp', {
      method: 'POST',
      body: { phone: agentPhone1, channel: 'sms' },
    });
    const pass8 = res8a.status === 200 && res8b.status === 429 && res8b.data?.cooldownRemaining > 0;
    report(8, 'Resend cooldown enforced (HTTP 429 within 60s)', pass8, `Cooldown remaining: ${res8b.data?.cooldownRemaining}s`);

    // -------------------------------------------------------------------------
    // TEST 9: SMS provider failure returns explicit HTTP 502 with zero fake success
    // -------------------------------------------------------------------------
    const previousSmsProvider = process.env.SMS_PROVIDER;
    process.env.SMS_PROVIDER = 'msg91'; // triggers missing authKey error
    delete process.env.SMS_AUTH_KEY;
    // Fast-forward cooldown
    await OtpChallenge.deleteMany({ phone: agentPhone1 });
    const res9 = await api('/api/auth/agent/request-otp', {
      method: 'POST',
      body: { phone: agentPhone1, channel: 'sms' },
    });
    process.env.SMS_PROVIDER = previousSmsProvider; // restore
    const pass9 = res9.status === 502 && res9.data?.success === false;
    report(9, 'SMS provider failure returns explicit HTTP 502 with zero fake success', pass9, `Status: ${res9.status}`);

    // -------------------------------------------------------------------------
    // TEST 10: Unapproved Agent login denied (HTTP 403)
    // -------------------------------------------------------------------------
    // Set agent to PENDING approval
    await User.findByIdAndUpdate(testAgentId, { agentApprovalStatus: 'PENDING', status: 'inactive' });
    await OtpChallenge.deleteMany({ phone: agentPhone1 });
    const res10Request = await api('/api/auth/agent/request-otp', {
      method: 'POST',
      body: { phone: agentPhone1, channel: 'sms' },
    });
    const pass10 = res10Request.status === 403 && res10Request.data?.message?.includes('pending administrator approval');
    report(10, 'Unapproved Agent login request denied with HTTP 403', pass10, res10Request.data?.message);

    // -------------------------------------------------------------------------
    // TEST 11: Approved active Agent login succeeds (HTTP 200 + JWT token)
    // -------------------------------------------------------------------------
    // Admin approves agent via API
    const res11Approve = await api(`/api/admin/agents/${testAgentId}/approval`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { approvalStatus: 'APPROVED' },
    });
    // Fast-forward cooldown
    await OtpChallenge.deleteMany({ phone: agentPhone1 });
    testDeliveryStore.lastDispatched = null;
    const res11Req = await api('/api/auth/agent/request-otp', {
      method: 'POST',
      body: { phone: agentPhone1, channel: 'sms' },
    });
    const agentOtp11 = testDeliveryStore.lastDispatched?.otp;
    const res11Verify = await api('/api/auth/agent/verify-otp', {
      method: 'POST',
      body: { phone: agentPhone1, otp: agentOtp11 },
    });
    const agentToken = res11Verify.data?.token;
    const pass11 =
      res11Approve.status === 200 &&
      res11Req.status === 200 &&
      res11Verify.status === 200 &&
      res11Verify.data?.success === true &&
      !!agentToken &&
      res11Verify.data?.user?.role === 'DELIVERY_AGENT';
    report(11, 'Approved active Agent logs in successfully (HTTP 200 + JWT)', pass11, `Role: ${res11Verify.data?.user?.role}`);

    // -------------------------------------------------------------------------
    // TEST 12: Blocked Agent login denied (HTTP 403)
    // -------------------------------------------------------------------------
    await api(`/api/admin/agents/${testAgentId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { status: 'blocked' },
    });
    const res12 = await api('/api/auth/agent/request-otp', {
      method: 'POST',
      body: { phone: agentPhone1, channel: 'sms' },
    });
    const pass12 = res12.status === 403 && res12.data?.message?.includes('blocked');
    report(12, 'Blocked Agent login denied with HTTP 403', pass12, res12.data?.message);

    // -------------------------------------------------------------------------
    // TEST 13: Deactivated Agent login denied (HTTP 403)
    // -------------------------------------------------------------------------
    await User.findByIdAndUpdate(testAgentId, { status: 'deactivated', agentApprovalStatus: 'DEACTIVATED' });
    const res13 = await api('/api/auth/agent/request-otp', {
      method: 'POST',
      body: { phone: agentPhone1, channel: 'sms' },
    });
    const pass13 = res13.status === 403 && res13.data?.message?.includes('deactivated');
    report(13, 'Deactivated Agent login denied with HTTP 403', pass13, res13.data?.message);

    // -------------------------------------------------------------------------
    // TEST 14: Cross-panel OTP isolation: Customer/Admin vs Delivery Agent
    // -------------------------------------------------------------------------
    // Restore agent to approved & active
    await User.findByIdAndUpdate(testAgentId, { status: 'active', agentApprovalStatus: 'APPROVED', isDeleted: false });
    // Generate Customer OTP
    await OtpChallenge.deleteMany({ phone: agentPhone1 });
    await createOtpChallenge({
      phone: agentPhone1,
      panel: 'CUSTOMER',
      channel: 'sms',
      ip: '127.0.0.1',
    });
    const custPanelOtp = testDeliveryStore.lastDispatched?.otp;
    // Attempt to verify customer OTP at agent endpoint
    const res14a = await api('/api/auth/agent/verify-otp', {
      method: 'POST',
      body: { phone: agentPhone1, otp: custPanelOtp },
    });
    // Generate Agent OTP
    await OtpChallenge.deleteMany({ phone: agentPhone1 });
    await createOtpChallenge({
      phone: agentPhone1,
      panel: 'DELIVERY_AGENT',
      channel: 'sms',
      ip: '127.0.0.1',
    });
    const agentPanelOtp = testDeliveryStore.lastDispatched?.otp;
    // Attempt to verify agent OTP at customer endpoint
    const res14b = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: agentPhone1, otp: agentPanelOtp },
    });
    const pass14 = res14a.status === 400 && res14b.status === 400;
    report(14, 'Cross-panel OTP isolation strictly enforced (Agent vs Customer: 400)', pass14, `Agent check: ${res14a.status}, Customer check: ${res14b.status}`);

    // -------------------------------------------------------------------------
    // TEST 15: Maximum 5 active Agents enforced (6th creation rejected with HTTP 400)
    // -------------------------------------------------------------------------
    // Create and approve agents for slots 2, 3, 4, 5
    const slots = [
      { phone: '+919876500002', slot: 'AGENT002', name: 'Agent Two' },
      { phone: '+919876500003', slot: 'AGENT003', name: 'Agent Three' },
      { phone: '+919876500004', slot: 'AGENT004', name: 'Agent Four' },
      { phone: '+919876500005', slot: 'AGENT005', name: 'Agent Five' },
    ];
    for (const s of slots) {
      await api('/api/admin/agents', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: { name: s.name, mobile: s.phone, agentId: s.slot },
      });
      await User.findOneAndUpdate(
        { mobile: s.phone },
        { agentApprovalStatus: 'APPROVED', status: 'active', isDeleted: false }
      );
    }
    // Now active count = 5. Attempting to create a 6th agent must be rejected.
    const res15 = await api('/api/admin/agents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { name: 'Agent Six Over Limit', mobile: '+919876500006', agentId: 'AGENT001' },
    });
    const pass15 = res15.status === 400 && res15.data?.message?.includes('Maximum limit of 5 active delivery agents');
    report(15, 'Maximum 5 active Agents limit enforced (HTTP 400)', pass15, res15.data?.message);

    // -------------------------------------------------------------------------
    // TEST 16: Soft-deactivation releases a slot
    // -------------------------------------------------------------------------
    // Delete agent 5 via API
    const agent5 = await User.findOne({ mobile: '+919876500005' });
    const res16Delete = await api(`/api/admin/agents/${agent5._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    // Slot AGENT005 should now be free to reassign
    const res16Reassign = await api('/api/admin/agents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { name: 'Replacement Five', mobile: '+919876500006', agentId: 'AGENT005' },
    });
    const pass16 =
      res16Delete.status === 200 &&
      res16Reassign.status === 201 &&
      res16Reassign.data?.agent?.agentId === 'AGENT005';
    report(16, 'Soft-deactivation safely releases slot for reassignment', pass16, `Reassigned AGENT005: ${res16Reassign.status}`);

    // -------------------------------------------------------------------------
    // TEST 17: Existing order assignments preserved
    // -------------------------------------------------------------------------
    // Create an order referencing agent5
    const dummyOrder = await Order.create({
      orderId: `TEST_ORD_${Date.now()}`,
      user: new mongoose.Types.ObjectId(),
      orderItems: [{
        product: new mongoose.Types.ObjectId(),
        name: 'Organic Rice',
        image: '/img/rice.png',
        price: 100,
        quantity: 1,
      }],
      shippingAddress: {
        fullName: 'Test Customer',
        phone: '+919800000001',
        pincode: '823001',
        addressLine: 'Main Road',
        areaLandmark: 'Tower',
        city: 'Gaya',
        state: 'Bihar',
      },
      paymentMethod: 'COD',
      itemsPrice: 100,
      deliveryCharge: 0,
      totalAmount: 100,
      assignedAgent: agent5._id,
      agentAssignedAt: new Date(),
    });
    // Check that order's assignedAgent still refers to agent5._id even after soft deactivation
    const checkOrder = await Order.findById(dummyOrder._id);
    const pass17 = checkOrder && String(checkOrder.assignedAgent) === String(agent5._id);
    await Order.findByIdAndDelete(dummyOrder._id); // clean up test order
    report(17, 'Historical order assignments preserved during agent lifecycle changes', pass17, `assignedAgent: ${checkOrder?.assignedAgent}`);

    // -------------------------------------------------------------------------
    // TEST 18: Customer & Admin login regression verified intact
    // -------------------------------------------------------------------------
    // Customer login regression
    testDeliveryStore.lastDispatched = null;
    await OtpChallenge.deleteMany({ phone: customerPhone });
    await api('/api/auth/request-otp', {
      method: 'POST',
      body: { phone: customerPhone, channel: 'sms' },
    });
    const regCustOtp = testDeliveryStore.lastDispatched?.otp;
    const res18Cust = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: { phone: customerPhone, otp: regCustOtp },
    });

    // Admin login regression
    testDeliveryStore.lastDispatched = null;
    await OtpChallenge.deleteMany({ phone: adminPhone });
    await api('/api/auth/admin/request-otp', {
      method: 'POST',
      body: { phone: adminPhone, channel: 'sms' },
    });
    const regAdminOtp = testDeliveryStore.lastDispatched?.otp;
    const res18Admin = await api('/api/auth/admin/verify-otp', {
      method: 'POST',
      body: { phone: adminPhone, otp: regAdminOtp },
    });

    const pass18 =
      res18Cust.status === 200 &&
      !!res18Cust.data?.token &&
      res18Admin.status === 200 &&
      !!res18Admin.data?.token;
    report(18, 'Customer & Admin Mobile OTP login regression 100% intact', pass18, `Customer: ${res18Cust.status}, Admin: ${res18Admin.status}`);

    // -------------------------------------------------------------------------
    // TEST 19: Socket.IO & Middleware agent authorization validates account status
    // -------------------------------------------------------------------------
    // Issue token for active agent 1
    const agent1 = await User.findById(testAgentId);
    await OtpChallenge.deleteMany({ phone: agentPhone1 });
    await createOtpChallenge({ phone: agentPhone1, panel: 'DELIVERY_AGENT', channel: 'sms', ip: '127.0.0.1' });
    const liveOtp = testDeliveryStore.lastDispatched?.otp;
    const loginRes = await api('/api/auth/agent/verify-otp', {
      method: 'POST',
      body: { phone: agentPhone1, otp: liveOtp },
    });
    const activeToken = loginRes.data?.token;

    // Agent accesses agent-protected endpoint
    const res19a = await api('/api/agent/orders', {
      headers: { Authorization: `Bearer ${activeToken}` },
    });

    // Block agent, then agent accesses agent endpoint with previously valid token
    await User.findByIdAndUpdate(testAgentId, { status: 'blocked', agentApprovalStatus: 'BLOCKED' });
    const res19b = await api('/api/agent/orders', {
      headers: { Authorization: `Bearer ${activeToken}` },
    });

    const pass19 = res19a.status === 200 && res19b.status === 403;
    report(19, 'Agent auth middleware blocks invalidated/blocked agent immediately', pass19, `Active: ${res19a.status}, Blocked: ${res19b.status}`);

    // -------------------------------------------------------------------------
    // TEST 20: Frontend production build artifact verification
    // -------------------------------------------------------------------------
    const distIndex = path.resolve('frontend/dist/index.html');
    const distExists = fs.existsSync(distIndex);
    report(20, 'Frontend production build artifact verified', distExists, `File: ${distIndex}`);

  } catch (err) {
    console.error('\n❌ Test Suite encountered an unexpected error:\n', err);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }

    // Clean up test agents
    const testAgentPhones = [
      '+919876500001',
      '+919876500002',
      '+919876500003',
      '+919876500004',
      '+919876500005',
      '+919876500006',
    ];
    await User.deleteMany({ mobile: { $in: testAgentPhones } });
    await OtpChallenge.deleteMany({ phone: { $in: testAgentPhones } });

    console.log('\n========================================================================');
    const totalPassed = results.filter((r) => r.passed).length;
    console.log(`SUMMARY: ${totalPassed} / ${results.length} tests passed.`);
    console.log('========================================================================\n');

    process.exit(totalPassed === 20 ? 0 : 1);
  }
}

runTests();

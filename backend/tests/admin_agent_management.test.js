import dns from 'node:dns';
try {
  dns.setDefaultResultOrder('ipv4first');
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch {}

import dotenv from 'dotenv';
dotenv.config({ path: 'backend/.env' });

process.env.NODE_ENV = 'test';
process.env.ADMIN_EMAIL = 'admin@gayajiimart.com';

import http from 'http';
import mongoose from 'mongoose';
import { app } from '../server.js';
import User from '../models/user.model.js';
import Order from '../models/order.model.js';
import AuditLog from '../models/auditLog.model.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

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

function makeToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), role: user.role },
    process.env.JWT_SECRET || 'secret',
    { expiresIn: '1d' }
  );
}

async function runTests() {
  console.log('\n========================================================================');
  console.log('🚀 Gaya Jii Mart — Strict Admin-Only Delivery Agent Management Test Suite');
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

    // Ensure authorized admin exists
    let authorizedAdmin = await User.findOne({ email: 'admin@gayajiimart.com' });
    if (!authorizedAdmin) {
      authorizedAdmin = await User.create({
        name: 'Gaya Jii Admin',
        email: 'admin@gayajiimart.com',
        role: 'admin',
        status: 'active',
        isEmailVerified: true,
      });
    }
    const adminToken = makeToken(authorizedAdmin);

    // Create unauthorized admin (different email)
    const unauthorizedAdmin = await User.create({
      name: 'Rogue Admin',
      email: `fake_admin_${Date.now()}@example.com`,
      role: 'ADMIN',
      status: 'active',
      isEmailVerified: true,
    });
    const unauthAdminToken = makeToken(unauthorizedAdmin);

    // Create a customer user
    const customer = await User.create({
      name: 'Regular Customer',
      email: `customer_${Date.now()}@example.com`,
      role: 'CUSTOMER',
      status: 'active',
      isEmailVerified: true,
    });
    const customerToken = makeToken(customer);

    // TEST 1: Customer cannot access Admin Agent API
    const t1 = await api('/api/admin/agents', {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    report(1, 'Customer access to Agent Management is denied', t1.status === 403, `Status: ${t1.status}`);

    // TEST 2: Non-configured Admin email is denied
    const t2 = await api('/api/admin/agents', {
      headers: { Authorization: `Bearer ${unauthAdminToken}` },
    });
    report(2, 'Non-configured Admin account rejected with 403', t2.status === 403, `Message: ${t2.data.message}`);

    // TEST 3: Authorized Admin can list agents and slot summary
    const t3 = await api('/api/admin/agents', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const hasSlots = t3.data.summary?.slots?.length === 5;
    report(3, 'Authorized Admin fetches agents and 5-slot fleet summary', t3.status === 200 && hasSlots, `Slots: ${t3.data.summary?.slots?.length}`);

    // Clean up test agents before provisioning
    await User.deleteMany({ agentId: { $in: ['AGENT001', 'AGENT002', 'AGENT003', 'AGENT004', 'AGENT005', 'AGENT006'] } });

    // TEST 4: Authorized Admin creates Agent AGENT001
    const testEmail1 = `agent1_${Date.now()}@test.com`;
    const t4 = await api('/api/admin/agents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'Ramesh Agent 1',
        email: testEmail1,
        agentId: 'AGENT001',
        password: 'Password@1234',
        mobile: '9876543211',
      },
    });
    const agentCreated = t4.status === 201 && t4.data.agent?.agentId === 'AGENT001';
    report(4, 'Admin successfully provisions AGENT001 with initial password', agentCreated, `Agent ID: ${t4.data.agent?.agentId}`);

    // TEST 5: Password is never stored in plaintext and is bcrypt hashed
    const dbAgent1 = await User.findOne({ agentId: 'AGENT001' }).select('+password');
    const isBcrypt = dbAgent1.password && dbAgent1.password.startsWith('$2') && dbAgent1.password !== 'Password@1234';
    report(5, 'Password is cryptographically hashed with bcrypt (never plaintext)', isBcrypt, `Prefix: ${dbAgent1.password.substring(0, 4)}`);

    // TEST 6: Duplicate Agent ID is rejected
    const t6 = await api('/api/admin/agents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'Duplicate Slot Agent',
        email: `dup_${Date.now()}@test.com`,
        agentId: 'AGENT001',
        password: 'Password@1234',
      },
    });
    report(6, 'Duplicate Agent ID (AGENT001) is rejected with 409', t6.status === 409, `Response: ${t6.data.message}`);

    // TEST 7: Duplicate Email is rejected
    const t7 = await api('/api/admin/agents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'Duplicate Email Agent',
        email: testEmail1,
        agentId: 'AGENT002',
        password: 'Password@1234',
      },
    });
    report(7, 'Duplicate Email is rejected with 409', t7.status === 409, `Response: ${t7.data.message}`);

    // TEST 8: Agent logs in using Agent ID (AGENT001) + Password
    const t8 = await api('/api/auth/agent/login', {
      method: 'POST',
      body: {
        identifier: 'AGENT001',
        password: 'Password@1234',
      },
    });
    const agentToken = t8.data.token;
    report(8, 'Agent successfully authenticates using Agent ID (AGENT001)', t8.status === 200 && Boolean(agentToken), `Token received: ${Boolean(agentToken)}`);

    // TEST 9: Agent logs in using Email + Password
    const t9 = await api('/api/auth/agent/login', {
      method: 'POST',
      body: {
        identifier: testEmail1,
        password: 'Password@1234',
      },
    });
    report(9, 'Agent successfully authenticates using registered Email', t9.status === 200, `Status: ${t9.status}`);

    // TEST 10: Wrong password is rejected
    const t10 = await api('/api/auth/agent/login', {
      method: 'POST',
      body: {
        identifier: 'AGENT001',
        password: 'WrongPassword999',
      },
    });
    report(10, 'Invalid password rejected with 401', t10.status === 401, `Message: ${t10.data.message}`);

    // TEST 11: Agent cannot access Admin Agent API
    const t11 = await api('/api/admin/agents', {
      headers: { Authorization: `Bearer ${agentToken}` },
    });
    report(11, 'Delivery Agent attempting Admin API access is rejected with 403', t11.status === 403, `Status: ${t11.status}`);

    // TEST 12: Admin resets agent password
    const t12 = await api(`/api/admin/agents/${dbAgent1._id}/reset-password`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { newPassword: 'BrandNewPassword@999' },
    });
    report(12, 'Admin resets agent password directly without knowing old password', t12.status === 200, `Response: ${t12.data.message}`);

    // TEST 13: Old password fails, new password succeeds
    const t13Old = await api('/api/auth/agent/login', {
      method: 'POST',
      body: { identifier: 'AGENT001', password: 'Password@1234' },
    });
    const t13New = await api('/api/auth/agent/login', {
      method: 'POST',
      body: { identifier: 'AGENT001', password: 'BrandNewPassword@999' },
    });
    report(13, 'Password reset enforced: old password rejected (401), new password accepted (200)', t13Old.status === 401 && t13New.status === 200, `Old: ${t13Old.status}, New: ${t13New.status}`);

    // TEST 14: Admin updates agent profile (Name/Mobile)
    const t14 = await api(`/api/admin/agents/${dbAgent1._id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { name: 'Ramesh Kumar Updated' },
    });
    report(14, 'Admin updates agent profile information', t14.status === 200 && t14.data.agent?.name === 'Ramesh Kumar Updated', `Name: ${t14.data.agent?.name}`);

    // TEST 15: Admin blocks agent; blocked agent cannot log in
    await api(`/api/admin/agents/${dbAgent1._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { status: 'blocked' },
    });
    const t15 = await api('/api/auth/agent/login', {
      method: 'POST',
      body: { identifier: 'AGENT001', password: 'BrandNewPassword@999' },
    });
    report(15, 'Blocked agent login is denied with 403', t15.status === 403, `Message: ${t15.data.message}`);

    // Re-activate agent
    await api(`/api/admin/agents/${dbAgent1._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { status: 'active' },
    });

    // TEST 16: Safe soft-deactivation (removal from active duty) preserves historical integrity
    const t16 = await api(`/api/admin/agents/${dbAgent1._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const agentInDb = await User.findById(dbAgent1._id);
    const softDeleted = agentInDb && agentInDb.isDeleted === true && agentInDb.status === 'deactivated';
    report(16, 'Safe soft-deactivation frees slot while preserving user document and historical records', t16.status === 200 && softDeleted, `isDeleted: ${agentInDb?.isDeleted}`);

    // TEST 17: Audit logs exist for Admin operations
    const auditCount = await AuditLog.countDocuments({
      module: 'AGENT_MANAGEMENT',
      adminEmail: 'admin@gayajiimart.com',
    });
    report(17, 'Admin agent operations are logged to AuditLog collection', auditCount >= 3, `Total audit records: ${auditCount}`);

    // TEST 18: Atomic 5-Agent active limit prevents creating a 6th active agent
    const testAgentIds = [];
    for (let i = 1; i <= 5; i++) {
      const slot = `AGENT00${i}`;
      const res = await api('/api/admin/agents', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: {
          name: `Fleet Agent ${i}`,
          email: `fleet_${i}_${Date.now()}@test.com`,
          agentId: slot,
          password: 'Password@1234',
        },
      });
      if (res.data.agent?._id) testAgentIds.push(res.data.agent._id);
    }

    // Attempting to create 6th active agent must be rejected atomically
    const t18 = await api('/api/admin/agents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'Extra 6th Agent',
        email: `extra_6th_${Date.now()}@test.com`,
        agentId: 'AGENT006',
        password: 'Password@1234',
      },
    });
    report(18, '5-agent active limit enforced: 6th agent creation rejected with 400', t18.status === 400, `Message: ${t18.data.message}`);

    // Clean up test records
    await User.deleteMany({
      _id: { $in: [unauthorizedAdmin._id, customer._id, dbAgent1._id, ...testAgentIds] },
    });

  } catch (err) {
    console.error('Test Suite Exception:', err);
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

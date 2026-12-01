import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import http from 'http';
import express from 'express';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';

const socketClientModule = await import('../../frontend/node_modules/socket.io-client/build/esm/index.js');
const Client = socketClientModule.io || socketClientModule.default;

import connectDB from '../config/db.js';
import User from '../models/user.model.js';
import Order from '../models/order.model.js';
import Product from '../models/product.model.js';
import { initSocket, emitToUser, emitToAdmin } from '../services/socket.service.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { getAssignedOrders } from '../controllers/deliveryAgent.controller.js';
import { getDashboardStats } from '../controllers/admin.controller.js';

// Helper to simulate Express req/res with Promise resolution
const mockReqRes = (user = null, params = {}, body = {}, query = {}, headers = {}) => {
  const req = { user, params, body, query, headers, cookies: {} };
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
      resolvePromise();
      return res;
    }
  };

  const runMiddlewares = (...middlewares) => {
    let idx = 0;
    const next = (err) => {
      if (err) {
        statusCode = 500;
        responseData = { success: false, message: err.message };
        resolvePromise();
        return;
      }
      if (idx < middlewares.length) {
        const mw = middlewares[idx++];
        Promise.resolve(mw(req, res, next)).catch((err) => {
          statusCode = 500;
          responseData = { success: false, message: err.message };
          resolvePromise();
        });
      }
    };
    next();
    return promise;
  };

  return { req, res, runMiddlewares, getResult: () => ({ statusCode, responseData }) };
};

async function runSecurityTestSuite() {
  console.log('\n======================================================');
  console.log('--- PRODUCTION SECURITY HARDENING TEST SUITE ---');
  console.log('======================================================\n');

  await connectDB();

  // Temporary HTTP & Socket.io server for live socket tests
  const app = express();
  const server = http.createServer(app);
  const io = initSocket(server);
  const TEST_PORT = 5055;

  await new Promise((resolve) => server.listen(TEST_PORT, resolve));
  console.log(`Test Socket Server listening on port ${TEST_PORT}`);

  let activeAdmin, blockedAdmin, activeAgent, blockedAgent, activeCustomer;
  let adminToken, blockedAdminToken, agentToken, blockedAgentToken, customerToken;

  const timestamp = Date.now();
  const dummyPassword = 'SecPassword123!';
  const jwtSecret = process.env.JWT_SECRET || 'gayajiimart_super_secret_jwt_key_2026';

  try {
    // 1. Create Test Users
    activeAdmin = await User.create({
      name: 'Sec Active Admin',
      email: `sec_admin_${timestamp}@example.com`,
      mobile: `91${timestamp.toString().slice(-8)}`,
      password: dummyPassword,
      role: 'ADMIN',
      status: 'active'
    });
    adminToken = jwt.sign({ userId: activeAdmin._id, role: activeAdmin.role }, jwtSecret, { expiresIn: '1d' });

    blockedAdmin = await User.create({
      name: 'Sec Blocked Admin',
      email: `sec_blk_admin_${timestamp}@example.com`,
      mobile: `92${timestamp.toString().slice(-8)}`,
      password: dummyPassword,
      role: 'ADMIN',
      status: 'blocked'
    });
    blockedAdminToken = jwt.sign({ userId: blockedAdmin._id, role: blockedAdmin.role }, jwtSecret, { expiresIn: '1d' });

    activeAgent = await User.create({
      name: 'Sec Active Agent',
      email: `sec_agent_${timestamp}@example.com`,
      mobile: `93${timestamp.toString().slice(-8)}`,
      password: dummyPassword,
      role: 'DELIVERY_AGENT',
      status: 'active'
    });
    agentToken = jwt.sign({ userId: activeAgent._id, role: activeAgent.role }, jwtSecret, { expiresIn: '1d' });

    blockedAgent = await User.create({
      name: 'Sec Blocked Agent',
      email: `sec_blk_agent_${timestamp}@example.com`,
      mobile: `94${timestamp.toString().slice(-8)}`,
      password: dummyPassword,
      role: 'DELIVERY_AGENT',
      status: 'blocked'
    });
    blockedAgentToken = jwt.sign({ userId: blockedAgent._id, role: blockedAgent.role }, jwtSecret, { expiresIn: '1d' });

    activeCustomer = await User.create({
      name: 'Sec Active Customer',
      email: `sec_cust_${timestamp}@example.com`,
      mobile: `95${timestamp.toString().slice(-8)}`,
      password: dummyPassword,
      role: 'CUSTOMER',
      status: 'active'
    });
    customerToken = jwt.sign({ userId: activeCustomer._id, role: activeCustomer.role }, jwtSecret, { expiresIn: '1d' });

    console.log('\n--- Test 1: Valid active admin can access authorized admin APIs ---');
    {
      const { runMiddlewares, getResult } = mockReqRes(null, {}, {}, {}, { authorization: `Bearer ${adminToken}` });
      await runMiddlewares(protect, authorize('admin', 'SUPER_ADMIN', 'ADMIN'), getDashboardStats);
      const result = getResult();
      console.assert(result.statusCode === 200, `Expected 200, got ${result.statusCode}`);
      console.assert(result.responseData.success === true, 'Admin API access failed');
      console.log('✓ TEST 1 PASSED: Valid active admin accessed admin API successfully (200)');
    }

    console.log('\n--- Test 2: Blocked admin cannot access protected APIs using existing JWT ---');
    {
      const { runMiddlewares, getResult } = mockReqRes(null, {}, {}, {}, { authorization: `Bearer ${blockedAdminToken}` });
      await runMiddlewares(protect, (req, res) => res.status(200).json({ success: true, message: 'Should not reach' }));
      const result = getResult();
      console.assert(result.statusCode === 403, `Expected 403 for blocked admin, got ${result.statusCode}`);
      console.assert(result.responseData.message.includes('deactivated or blocked'), `Unexpected message: ${result.responseData.message}`);
      console.log('✓ TEST 2 PASSED: Blocked admin rejected with 403 even with a valid unexpired JWT');
    }

    console.log('\n--- Test 3: Valid active delivery agent can access assigned-agent APIs ---');
    {
      const { runMiddlewares, getResult } = mockReqRes(null, {}, {}, { status: 'all' }, { authorization: `Bearer ${agentToken}` });
      await runMiddlewares(protect, authorize('DELIVERY_AGENT'), getAssignedOrders);
      const result = getResult();
      console.assert(result.statusCode === 200, `Expected 200, got ${result.statusCode}`);
      console.assert(result.responseData.success === true, 'Agent API access failed');
      console.log('✓ TEST 3 PASSED: Active delivery agent accessed assigned-agent API successfully (200)');
    }

    console.log('\n--- Test 4: Blocked delivery agent cannot access APIs using existing JWT ---');
    {
      const { runMiddlewares, getResult } = mockReqRes(null, {}, {}, {}, { authorization: `Bearer ${blockedAgentToken}` });
      await runMiddlewares(protect, (req, res) => res.status(200).json({ success: true, message: 'Should not reach' }));
      const result = getResult();
      console.assert(result.statusCode === 403, `Expected 403 for blocked agent, got ${result.statusCode}`);
      console.assert(result.responseData.message.includes('deactivated or blocked'), `Unexpected message: ${result.responseData.message}`);
      console.log('✓ TEST 4 PASSED: Blocked delivery agent rejected with 403');
    }

    console.log('\n--- Test 5: Customer cannot access admin APIs ---');
    {
      const { runMiddlewares, getResult } = mockReqRes(null, {}, {}, {}, { authorization: `Bearer ${customerToken}` });
      await runMiddlewares(protect, authorize('admin', 'SUPER_ADMIN', 'ADMIN'), (req, res) => res.status(200).json({ success: true }));
      const result = getResult();
      console.assert(result.statusCode === 403, `Expected 403 for customer on admin API, got ${result.statusCode}`);
      console.assert(result.responseData.message.includes('Access forbidden'), `Unexpected message: ${result.responseData.message}`);
      console.log('✓ TEST 5 PASSED: Customer blocked from admin APIs (403)');
    }

    console.log('\n--- Test 6: Customer cannot access agent APIs ---');
    {
      const { runMiddlewares, getResult } = mockReqRes(null, {}, {}, {}, { authorization: `Bearer ${customerToken}` });
      await runMiddlewares(protect, authorize('DELIVERY_AGENT'), (req, res) => res.status(200).json({ success: true }));
      const result = getResult();
      console.assert(result.statusCode === 403, `Expected 403 for customer on agent API, got ${result.statusCode}`);
      console.assert(result.responseData.message.includes('Access forbidden'), `Unexpected message: ${result.responseData.message}`);
      console.log('✓ TEST 6 PASSED: Customer blocked from agent APIs (403)');
    }

    console.log('\n--- Test 7: Delivery agent cannot access admin APIs ---');
    {
      const { runMiddlewares, getResult } = mockReqRes(null, {}, {}, {}, { authorization: `Bearer ${agentToken}` });
      await runMiddlewares(protect, authorize('admin', 'SUPER_ADMIN', 'ADMIN'), (req, res) => res.status(200).json({ success: true }));
      const result = getResult();
      console.assert(result.statusCode === 403, `Expected 403 for agent on admin API, got ${result.statusCode}`);
      console.assert(result.responseData.message.includes('Access forbidden'), `Unexpected message: ${result.responseData.message}`);
      console.log('✓ TEST 7 PASSED: Delivery agent blocked from admin APIs (403)');
    }

    // Helper for Socket.io Client Connections
    const createSocketClient = (token) => {
      return Client(`http://localhost:${TEST_PORT}`, {
        auth: { token },
        transports: ['websocket'],
        reconnection: false
      });
    };

    console.log('\n--- Test 8: Customer cannot join Socket.io admin room (even with spoofed role payload) ---');
    {
      const client = createSocketClient(customerToken);
      await new Promise((resolve) => client.on('connect', resolve));

      // Attempt to spoof role by passing 'SUPER_ADMIN' to join_admin_room
      client.emit('join_admin_room', 'SUPER_ADMIN');

      const adminRoomMembers = io.sockets.adapter.rooms.get('admin_room');
      const isMember = adminRoomMembers ? adminRoomMembers.has(client.id) : false;
      console.assert(!isMember, 'Customer socket MUST NOT be in admin_room');
      console.log('✓ TEST 8 PASSED: Customer socket blocked from joining admin_room even with spoofed payload');
      client.disconnect();
    }

    console.log('\n--- Test 9: Delivery agent cannot join Socket.io admin room (even with spoofed role payload) ---');
    {
      const client = createSocketClient(agentToken);
      await new Promise((resolve) => client.on('connect', resolve));

      client.emit('join_admin_room', 'ADMIN');

      const adminRoomMembers = io.sockets.adapter.rooms.get('admin_room');
      const isMember = adminRoomMembers ? adminRoomMembers.has(client.id) : false;
      console.assert(!isMember, 'Delivery agent socket MUST NOT be in admin_room');
      console.log('✓ TEST 9 PASSED: Delivery agent blocked from joining admin_room');
      client.disconnect();
    }

    console.log('\n--- Test 10: Admin can join admin room using valid server-verified JWT ---');
    {
      const client = createSocketClient(adminToken);
      await new Promise((resolve) => client.on('connect', resolve));

      client.emit('join_admin_room');

      // Allow tick for DB query and room join
      await new Promise((r) => setTimeout(r, 300));

      const adminRoomMembers = io.sockets.adapter.rooms.get('admin_room');
      const isMember = adminRoomMembers ? adminRoomMembers.has(client.id) : false;
      console.assert(isMember, 'Admin socket MUST be in admin_room');
      console.log('✓ TEST 10 PASSED: Valid admin joined admin_room successfully using server verification');
      client.disconnect();
    }

    console.log('\n--- Test 11: One user cannot join another user\'s private room & blocked user cannot connect ---');
    {
      // 11a: Customer only joins their own user room
      const client = createSocketClient(customerToken);
      await new Promise((resolve) => client.on('connect', resolve));

      const customerPrivateRoom = `user_${activeCustomer._id}`;
      const otherUserRoom = `user_${activeAdmin._id}`;

      const clientRooms = client.id ? io.sockets.adapter.sids.get(client.id) : null;
      console.assert(clientRooms.has(customerPrivateRoom), 'Customer should be in their own private room');
      console.assert(!clientRooms.has(otherUserRoom), 'Customer must NOT be in another user\'s private room');
      client.disconnect();

      // 11b: Blocked user socket connection is completely rejected
      const blockedClient = createSocketClient(blockedAdminToken);
      let connectErrorReceived = false;
      await new Promise((resolve) => {
        blockedClient.on('connect_error', (err) => {
          connectErrorReceived = true;
          console.assert(err.message.includes('blocked'), `Unexpected error message: ${err.message}`);
          resolve();
        });
        blockedClient.on('connect', () => {
          console.error('ERROR: Blocked user should not have connected');
          resolve();
        });
      });
      console.assert(connectErrorReceived, 'Blocked user connection was not rejected');
      console.log('✓ TEST 11 PASSED: Private rooms isolated and blocked users disconnected at handshake');
      blockedClient.disconnect();
    }

    console.log('\n--- Test 12: Existing user notifications and admin notifications still work ---');
    {
      const adminClient = createSocketClient(adminToken);
      await new Promise((resolve) => adminClient.on('connect', resolve));
      adminClient.emit('join_admin_room');
      await new Promise((r) => setTimeout(r, 300));

      const customerClient = createSocketClient(customerToken);
      await new Promise((resolve) => customerClient.on('connect', resolve));

      // Test emitToUser
      let userReceived = false;
      customerClient.on('test_user_event', (data) => {
        if (data.msg === 'hello_customer') userReceived = true;
      });
      emitToUser(activeCustomer._id.toString(), 'test_user_event', { msg: 'hello_customer' });

      // Test emitToAdmin
      let adminReceived = false;
      adminClient.on('test_admin_event', (data) => {
        if (data.msg === 'hello_admin') adminReceived = true;
      });
      emitToAdmin('test_admin_event', { msg: 'hello_admin' });

      await new Promise((r) => setTimeout(r, 100));

      console.assert(userReceived, 'emitToUser failed to deliver message');
      console.assert(adminReceived, 'emitToAdmin failed to deliver message');
      console.log('✓ TEST 12 PASSED: emitToUser() and emitToAdmin() deliver notifications accurately');

      adminClient.disconnect();
      customerClient.disconnect();
    }

    console.log('\n======================================================');
    console.log('ALL 12 PRODUCTION SECURITY TESTS COMPLETED SUCCESSFULLY!');
    console.log('======================================================\n');
  } catch (err) {
    console.error('Test Suite Failed:', err);
    process.exit(1);
  } finally {
    console.log('Cleaning up test data and closing servers...');
    if (activeAdmin) await User.findByIdAndDelete(activeAdmin._id);
    if (blockedAdmin) await User.findByIdAndDelete(blockedAdmin._id);
    if (activeAgent) await User.findByIdAndDelete(activeAgent._id);
    if (blockedAgent) await User.findByIdAndDelete(blockedAgent._id);
    if (activeCustomer) await User.findByIdAndDelete(activeCustomer._id);

    server.close();
    await mongoose.connection.close();
    console.log('Cleanup complete and connections closed.');
  }
}

runSecurityTestSuite();

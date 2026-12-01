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
import { initSocket, disconnectUserSockets } from '../services/socket.service.js';
import { toggleCustomerStatusAdmin } from '../controllers/admin.controller.js';
import { toggleAgentStatus } from '../controllers/agent.controller.js';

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

const mockReqRes = (user = null, params = {}, body = {}) => {
  const req = { user, params, body, headers: {}, query: {} };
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

  return { req, res, promise };
};

const waitForConnect = (socket, timeoutMs = 5000) => {
  return new Promise((resolve, reject) => {
    if (socket.connected) return resolve();
    const timer = setTimeout(() => reject(new Error('Connection timed out')), timeoutMs);
    socket.once('connect', () => {
      clearTimeout(timer);
      resolve();
    });
    socket.once('connect_error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
};

const waitForDisconnect = (socket, timeoutMs = 5000) => {
  return new Promise((resolve, reject) => {
    if (!socket.connected) return resolve('already disconnected');
    const timer = setTimeout(() => reject(new Error('Disconnect timed out')), timeoutMs);
    socket.once('disconnect', (reason) => {
      clearTimeout(timer);
      resolve(reason);
    });
  });
};

async function runLiveSocketTests() {
  console.log('--- STARTING LIVE SOCKET DISCONNECTION VERIFICATION ---');

  await connectDB();

  const app = express();
  app.use(express.json());
  const server = http.createServer(app);
  const io = initSocket(server);

  const PORT = 5057;
  await new Promise((resolve) => server.listen(PORT, resolve));
  const serverUrl = `http://localhost:${PORT}`;

  // 1. Fetch test users
  let adminUser = await User.findOne({ role: { $in: ['admin', 'SUPER_ADMIN', 'ADMIN'] } });
  let customerUser = await User.findOne({ role: { $in: ['CUSTOMER', 'user'] } });
  let agentUser = await User.findOne({ role: 'DELIVERY_AGENT' });
  let unrelatedUser = await User.findOne({
    role: { $in: ['CUSTOMER', 'user'] },
    _id: { $ne: customerUser ? customerUser._id : null }
  });

  if (!adminUser || !customerUser || !agentUser || !unrelatedUser) {
    throw new Error('Required test users not found in database');
  }

  // Ensure all are initially active
  const initialAdminStatus = adminUser.status;
  const initialCustomerStatus = customerUser.status;
  const initialAgentStatus = agentUser.status;
  const initialUnrelatedStatus = unrelatedUser.status;

  await User.updateOne({ _id: adminUser._id }, { status: 'active' });
  await User.updateOne({ _id: customerUser._id }, { status: 'active' });
  await User.updateOne({ _id: agentUser._id }, { status: 'active' });
  await User.updateOne({ _id: unrelatedUser._id }, { status: 'active' });

  // Generate tokens
  const adminToken = jwt.sign({ userId: adminUser._id, role: adminUser.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const customerToken = jwt.sign({ userId: customerUser._id, role: customerUser.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const agentToken = jwt.sign({ userId: agentUser._id, role: agentUser.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const unrelatedToken = jwt.sign({ userId: unrelatedUser._id, role: unrelatedUser.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

  console.log('\n[TEST GROUP 1] Concurrent Active Socket Connections');
  const adminSocket = Client(serverUrl, { auth: { token: adminToken }, reconnection: false, forceNew: true });
  const customerSocket = Client(serverUrl, { auth: { token: customerToken }, reconnection: false, forceNew: true });
  const agentSocket = Client(serverUrl, { auth: { token: agentToken }, reconnection: false, forceNew: true });
  const unrelatedSocket = Client(serverUrl, { auth: { token: unrelatedToken }, reconnection: false, forceNew: true });

  await Promise.all([
    waitForConnect(adminSocket),
    waitForConnect(customerSocket),
    waitForConnect(agentSocket),
    waitForConnect(unrelatedSocket)
  ]);

  assert(adminSocket.connected, 'Admin socket connected successfully');
  assert(customerSocket.connected, 'Customer socket connected successfully');
  assert(agentSocket.connected, 'Delivery Agent socket connected successfully');
  assert(unrelatedSocket.connected, 'Unrelated customer socket connected successfully');

  // Verify Admin Room join for active admin
  adminSocket.on('error', (err) => console.log('adminSocket error event:', err));
  adminSocket.emit('join_admin_room');
  await new Promise((r) => setTimeout(r, 500));
  const socketsInAdmin = await io.in('admin_room').fetchSockets();
  console.log('socketsInAdmin count:', socketsInAdmin.length, 'adminSocket.id:', adminSocket.id, 'adminUser role:', adminUser.role);
  assert(socketsInAdmin.some(s => s.id === adminSocket.id || s.data?.userId === adminUser._id.toString()), 'Admin socket successfully authorized and joined admin_room');

  console.log('\n[TEST GROUP 2] Blocking Customer Account Disconnects Only Customer Socket');
  // Trigger toggleCustomerStatusAdmin to set customer to blocked
  const mockAdminExec = { _id: adminUser._id, email: adminUser.email, role: adminUser.role };
  const { req: blockCustReq, res: blockCustRes, promise: blockCustPromise } = mockReqRes(
    mockAdminExec,
    { userId: customerUser._id.toString() },
    { status: 'blocked', reason: 'Security test block' }
  );
  toggleCustomerStatusAdmin(blockCustReq, blockCustRes);
  await blockCustPromise;

  const custDisconnectReason = await waitForDisconnect(customerSocket);
  assert(customerSocket.disconnected, `Customer socket immediately disconnected (reason: ${custDisconnectReason})`);
  assert(adminSocket.connected, 'Admin socket remains connected after customer is blocked');
  assert(agentSocket.connected, 'Agent socket remains connected after customer is blocked');
  assert(unrelatedSocket.connected, 'Unrelated user socket remains connected after customer is blocked');

  console.log('\n[TEST GROUP 3] Blocking Delivery Agent Account Disconnects Only Agent Socket');
  // Trigger toggleAgentStatus to set agent to blocked
  const { req: blockAgentReq, res: blockAgentRes, promise: blockAgentPromise } = mockReqRes(
    mockAdminExec,
    { agentId: agentUser._id.toString() },
    { status: 'blocked' }
  );
  toggleAgentStatus(blockAgentReq, blockAgentRes);
  await blockAgentPromise;

  const agentDisconnectReason = await waitForDisconnect(agentSocket);
  assert(agentSocket.disconnected, `Delivery Agent socket immediately disconnected (reason: ${agentDisconnectReason})`);
  assert(adminSocket.connected, 'Admin socket remains connected after agent is blocked');
  assert(unrelatedSocket.connected, 'Unrelated user socket remains connected after agent is blocked');

  console.log('\n[TEST GROUP 4] Blocking Admin Account Disconnects Only Admin Socket');
  // Block admin in DB and trigger disconnectUserSockets
  await User.updateOne({ _id: adminUser._id }, { status: 'blocked' });
  await disconnectUserSockets(adminUser._id);

  const adminDisconnectReason = await waitForDisconnect(adminSocket);
  assert(adminSocket.disconnected, `Admin socket immediately disconnected (reason: ${adminDisconnectReason})`);
  assert(unrelatedSocket.connected, 'Unrelated user socket remains connected after admin is blocked');

  console.log('\n[TEST GROUP 5] Continuous Revalidation via Packet Middleware (socket.use)');
  // Re-activate customer in DB, connect a fresh socket, then block them in DB without calling disconnectUserSockets
  await User.updateOne({ _id: customerUser._id }, { status: 'active' });
  const testRevalSocket = Client(serverUrl, { auth: { token: customerToken }, reconnection: false, forceNew: true });
  await waitForConnect(testRevalSocket);
  assert(testRevalSocket.connected, 'Test user connected while active in database');

  // Change user status to blocked directly in DB
  await User.updateOne({ _id: customerUser._id }, { status: 'blocked' });

  // Test user attempts to emit a packet
  testRevalSocket.emit('join_admin_room');
  const revalDisconnectReason = await waitForDisconnect(testRevalSocket);
  assert(testRevalSocket.disconnected, `Packet middleware detected blocked status and disconnected socket immediately (reason: ${revalDisconnectReason})`);

  console.log('\n[TEST GROUP 6] Reconnecting Blocked Accounts Rejection');
  let rejected = false;
  try {
    const blockedSocket = Client(serverUrl, { auth: { token: customerToken }, reconnection: false, forceNew: true });
    await waitForConnect(blockedSocket, 2000);
  } catch (err) {
    rejected = true;
    assert(err.message.includes('Account is deactivated or blocked'), 'New connection for blocked user was correctly rejected by handshake');
  }
  if (!rejected) {
    assert(false, 'Expected blocked user connection to be rejected');
  }

  // Cleanup: Restore original user statuses
  await User.updateOne({ _id: adminUser._id }, { status: initialAdminStatus });
  await User.updateOne({ _id: customerUser._id }, { status: initialCustomerStatus });
  await User.updateOne({ _id: agentUser._id }, { status: initialAgentStatus });
  await User.updateOne({ _id: unrelatedUser._id }, { status: initialUnrelatedStatus });

  unrelatedSocket.disconnect();

  server.close();
  await mongoose.disconnect();

  console.log(`\n========================================`);
  console.log(`TEST RESULTS: ${passedTests} / ${totalTests} PASSED`);
  console.log(`========================================\n`);

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runLiveSocketTests().catch((err) => {
  console.error('Test run failed with error:', err);
  process.exit(1);
});

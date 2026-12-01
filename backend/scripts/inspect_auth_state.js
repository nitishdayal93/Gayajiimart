import dns from 'node:dns';
try {
  dns.setDefaultResultOrder('ipv4first');
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch {}

import dotenv from 'dotenv';
dotenv.config({ path: 'backend/.env' });
import mongoose from 'mongoose';
import User from '../models/user.model.js';
import Order from '../models/order.model.js';

async function check() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('=== ADMIN ACCOUNTS ===');
  const admins = await User.find({ role: { $regex: /^admin$/i } }).select('_id name email mobile role status isEmailVerified authProvider createdAt');
  console.log(JSON.stringify(admins, null, 2));

  console.log('\n=== DELIVERY AGENTS ===');
  const agents = await User.find({ role: { $regex: /delivery_agent|agent/i } }).select('_id name email mobile role status agentApprovalStatus isAvailable createdAt');
  console.log('Total agents:', agents.length);
  for (const a of agents) {
    const assignedOrdersCount = await Order.countDocuments({ assignedAgent: a._id });
    const pendingOrdersCount = await Order.countDocuments({ assignedAgent: a._id, orderStatus: { $in: ['processing', 'shipped', 'out_for_delivery'] } });
    console.log(JSON.stringify({ id: a._id, name: a.name, email: a.email, mobile: a.mobile, status: a.status, approval: a.agentApprovalStatus, assignedOrdersCount, pendingOrdersCount }));
  }

  await mongoose.disconnect();
}
check();

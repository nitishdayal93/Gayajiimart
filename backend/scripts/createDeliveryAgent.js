import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/user.model.js';

async function setupDeliveryAgent() {
  await connectDB();

  const agentEmail = 'delivery@gayajiimart.com';
  const agentMobile = '9876543210';
  const agentPassword = 'Agent@123456';
  const agentName = 'Ravi Kumar (Delivery Agent)';

  let agent = await User.findOne({
    $or: [{ email: agentEmail }, { mobile: agentMobile }]
  });

  if (agent) {
    agent.name = agentName;
    agent.email = agentEmail;
    agent.mobile = agentMobile;
    agent.password = agentPassword; // pre-save hook will hash it
    agent.role = 'DELIVERY_AGENT';
    agent.status = 'active';
    await agent.save();
    console.log('✓ Existing agent updated with new password and active status successfully!');
  } else {
    agent = await User.create({
      name: agentName,
      email: agentEmail,
      mobile: agentMobile,
      password: agentPassword,
      role: 'DELIVERY_AGENT',
      status: 'active'
    });
    console.log('✓ New delivery agent created successfully!');
  }

  console.log('\n--- DELIVERY AGENT CREDENTIALS ---');
  console.log('Name:', agent.name);
  console.log('Email:', agent.email);
  console.log('Mobile:', agent.mobile);
  console.log('Password:', agentPassword);
  console.log('Role:', agent.role);
  console.log('Status:', agent.status);
  console.log('----------------------------------\n');

  await mongoose.connection.close();
}

setupDeliveryAgent();


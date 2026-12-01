import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/user.model.js';
import connectDB from '../config/db.js';

dotenv.config();

const createAdminUser = async () => {
  try {
    const adminPassword = process.env.ADMIN_INITIAL_PASSWORD;
    if (!adminPassword || adminPassword.trim() === '') {
      console.error('FATAL ERROR: ADMIN_INITIAL_PASSWORD environment variable is missing or empty.');
      console.error('Please set a strong initial password in your .env file before running this script.');
      process.exit(1);
    }

    await connectDB();

    const adminEmail = 'admin@gayajiimart.com';
    const adminMobile = '9999999999';

    const existingAdmin = await User.findOne({
      $or: [{ email: adminEmail }, { mobile: adminMobile }],
    });

    if (existingAdmin) {
      console.log('Admin user already exists:', existingAdmin.email);
      process.exit(0);
    }

    const admin = await User.create({
      name: 'Gaya Jii Admin',
      email: adminEmail,
      mobile: adminMobile,
      password: adminPassword,
      role: 'admin',
    });

    console.log('Admin user created successfully:');
    console.log('Email:', admin.email);
    console.log('Password: [HIDDEN]');
    process.exit(0);
  } catch (error) {
    console.error('Error creating admin user:', error);
    process.exit(1);
  }
};

createAdminUser();

import 'dotenv/config';
import connectDB from '../src/config/db.js';
import User from '../src/models/user.js';
import mongoose from 'mongoose';

const createAdmin = async () => {
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error('Admin details are missing from .env');
    }

    await connectDB();

    const email = ADMIN_EMAIL.trim().toLowerCase();

    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      if (existingAdmin.role === 'admin') {
        console.log('Admin account already exists.');
        return;
      }

      throw new Error('This email already belongs to a customer account.');
    }

    await User.create({
      name: ADMIN_NAME,
      email,
      password: ADMIN_PASSWORD,
      role: 'admin',
      isEmailVerified: true,
      isBlocked: false,
    });

    console.log('Admin account created successfully.');
  } catch (error) {
    console.error('Admin creation failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
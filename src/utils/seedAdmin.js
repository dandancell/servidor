import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { hashPassword } from './hash.js';
import User from '../models/User.js';

dotenv.config();

const { MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if(!MONGODB_URI) {
  console.error('Set MONGODB_URI');
  process.exit(1);
}

(async () => {
  await mongoose.connect(MONGODB_URI);
  const exists = await User.findOne({ email: ADMIN_EMAIL });
  if(exists) {
    console.log('Admin already exists:', ADMIN_EMAIL);
  } else {
    const passwordHash = await hashPassword(ADMIN_PASSWORD || 'admin123');
    await User.create({ email: ADMIN_EMAIL || 'admin@local', passwordHash });
    console.log('Admin created:', ADMIN_EMAIL);
  }
  await mongoose.disconnect();
  process.exit(0);
})();

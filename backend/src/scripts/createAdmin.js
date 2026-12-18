import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12)
  throw new Error(
    'Set ADMIN_NAME, ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in your shell before running this script.',
  );
await connectDatabase(process.env.MONGODB_URI);
const email = ADMIN_EMAIL.toLowerCase().trim();
const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
await User.findOneAndUpdate(
  { email },
  {
    $set: { name: ADMIN_NAME.trim(), passwordHash, role: 'admin', isActive: true },
    $setOnInsert: { email },
  },
  { upsert: true, new: true, runValidators: true },
);
console.info(`Admin account provisioned for ${email}`);
process.exit(0);

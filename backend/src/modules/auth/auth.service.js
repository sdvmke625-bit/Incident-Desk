import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../../models/User.js';
import { conflict, AppError } from '../../utils/errors.js';

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });
function issueToken(user) {
  return jwt.sign({}, process.env.JWT_SECRET, {
    subject: user._id.toString(),
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}
export async function register(input) {
  const email = input.email.toLowerCase().trim();
  if (await User.exists({ email }))
    throw conflict('An account with this email already exists', 'EMAIL_IN_USE');
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    name: input.name.trim(),
    email,
    passwordHash,
    role: 'responder',
  });
  return { user: publicUser(user), token: issueToken(user) };
}
export async function login(input) {
  const user = await User.findOne({ email: input.email.toLowerCase().trim() }).select(
    '+passwordHash',
  );
  if (!user || !user.isActive || !(await bcrypt.compare(input.password, user.passwordHash)))
    throw new AppError('Email or password is incorrect', 401, 'INVALID_CREDENTIALS');
  return { user: publicUser(user), token: issueToken(user) };
}

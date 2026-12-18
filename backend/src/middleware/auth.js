import jwt from 'jsonwebtoken';
import { AppError } from '../utils/errors.js';
import { User } from '../models/User.js';

export async function authenticate(req, res, next) {
  try {
    const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select('_id name email role isActive');
    if (!user || !user.isActive) throw new AppError('Account is unavailable', 401, 'UNAUTHORIZED');
    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')
      return next(new AppError('Invalid or expired token', 401, 'UNAUTHORIZED'));
    next(err);
  }
}
export const allowRoles =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : next(new AppError('You do not have permission to perform this action', 403, 'FORBIDDEN'));

import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { JWT_ALGORITHM } from '../config/constants.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { findAuthUserById } from '../models/userModel.js';

const unauth = () => new AppError('UNAUTHENTICATED', 401, 'Missing, invalid or expired token.');

export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw unauth();
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, { algorithms: [JWT_ALGORITHM] });
  } catch {
    throw unauth();
  }
  const user = await findAuthUserById(payload.sub);
  if (!user) throw unauth();
  req.user = { id: user.id, role: user.role, fullName: user.full_name };
  next();
});
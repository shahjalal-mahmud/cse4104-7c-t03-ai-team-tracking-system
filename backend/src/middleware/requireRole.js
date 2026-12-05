import { AppError } from '../utils/AppError.js';

export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role)
    ? next()
    : next(new AppError('FORBIDDEN', 403, 'Your role is not allowed to do this.'));
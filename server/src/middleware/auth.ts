import { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/ApiError';
import { Role, verifyAccessToken } from '../utils/jwt';
import { User } from '../models/User';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: { id: string; role: Role };
    }
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw ApiError.unauthorized('Missing access token');
    const payload = verifyAccessToken(header.slice(7));
    const user = await User.findById(payload.sub).select('role isActive');
    if (!user || !user.isActive) throw ApiError.unauthorized('Account unavailable');
    req.user = { id: user.id, role: user.role };
    next();
  } catch (err) {
    next(err instanceof ApiError ? err : ApiError.unauthorized('Invalid or expired token'));
  }
}

export const authorize =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden('Insufficient permissions'));
    next();
  };

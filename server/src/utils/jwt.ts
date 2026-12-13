import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export type Role = 'candidate' | 'recruiter' | 'admin';
export interface AccessPayload { sub: string; role: Role }

export const signAccessToken = (payload: AccessPayload) =>
  jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions['expiresIn'] });

export const verifyAccessToken = (token: string) => jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessPayload & jwt.JwtPayload;

export const signRefreshToken = (sub: string, jti: string) =>
  jwt.sign({ sub, jti }, env.JWT_REFRESH_SECRET, { expiresIn: `${env.REFRESH_TOKEN_TTL_DAYS}d` });

export const verifyRefreshToken = (token: string) =>
  jwt.verify(token, env.JWT_REFRESH_SECRET) as jwt.JwtPayload & { sub: string; jti: string };

export const randomToken = () => crypto.randomBytes(32).toString('hex');
export const sha256 = (v: string) => crypto.createHash('sha256').update(v).digest('hex');

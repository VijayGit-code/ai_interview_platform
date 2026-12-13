import { Request, Response } from 'express';
import { env, isProd } from '../config/env';
import { User } from '../models/User';
import { Candidate } from '../models/Candidate';
import { Recruiter } from '../models/Recruiter';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { randomToken, sha256, signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { sendMail } from '../utils/email';

const COOKIE = 'refreshToken';
const cookieOpts = {
  httpOnly: true,
  secure: isProd,
  sameSite: (isProd ? 'strict' : 'lax') as 'strict' | 'lax',
  path: '/api/auth',
  maxAge: env.REFRESH_TOKEN_TTL_DAYS * 86400 * 1000,
};

async function issueTokens(res: Response, user: InstanceType<typeof User>) {
  const jti = randomToken();
  const refresh = signRefreshToken(user.id, jti);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86400 * 1000);
  // Keep only live tokens, cap at 5 devices.
  const live = (user.refreshTokens ?? []).filter((t) => t.expiresAt > new Date()).slice(-4);
  user.refreshTokens = [...live, { jti: sha256(jti), expiresAt }];
  await user.save();
  res.cookie(COOKIE, refresh, cookieOpts);
  return signAccessToken({ sub: user.id, role: user.role });
}

const publicUser = (u: InstanceType<typeof User>) => ({ id: u.id, name: u.name, email: u.email, role: u.role, isVerified: u.isVerified });

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, companyName, industry, companySize } = req.body;
  if (await User.exists({ email })) throw ApiError.conflict('Email already registered');

  const token = randomToken();
  const user = await User.create({ name, email, password, role, verifyTokenHash: sha256(token) });
  if (role === 'recruiter') await Recruiter.create({ userId: user._id, companyName, industry, companySize });
  else await Candidate.create({ userId: user._id });

  const link = `${env.CLIENT_URL}/verify-email?token=${token}`;
  await sendMail(email, 'Verify your TalentAI email', `<p>Hi ${name},</p><p><a href="${link}">Verify your email</a></p>`);
  res.status(201).json({ success: true, message: 'Registered. Please verify your email.', data: { user: publicUser(user) } });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await User.findOne({ verifyTokenHash: sha256(req.body.token) }).select('+verifyTokenHash');
  if (!user) throw ApiError.badRequest('Invalid or expired verification token');
  user.isVerified = true;
  user.verifyTokenHash = undefined;
  await user.save();
  res.json({ success: true, message: 'Email verified' });
});

export const resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user && !user.isVerified) {
    const token = randomToken();
    user.verifyTokenHash = sha256(token);
    await user.save();
    await sendMail(user.email, 'Verify your TalentAI email', `<a href="${env.CLIENT_URL}/verify-email?token=${token}">Verify</a>`);
  }
  res.json({ success: true, message: 'If the account exists, a verification email was sent' });
});

export const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password +refreshTokens');
  if (!user || !(await user.comparePassword(req.body.password))) throw ApiError.unauthorized('Invalid credentials');
  if (!user.isActive) throw ApiError.forbidden('Account disabled');
  if (!user.isVerified && isProd) throw ApiError.forbidden('Please verify your email first');
  const accessToken = await issueTokens(res, user);
  res.json({ success: true, data: { accessToken, user: publicUser(user) } });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.[COOKIE];
  if (!token) throw ApiError.unauthorized('No refresh token');
  let payload;
  try { payload = verifyRefreshToken(token); } catch { throw ApiError.unauthorized('Invalid refresh token'); }
  const user = await User.findById(payload.sub).select('+refreshTokens');
  const hashed = sha256(payload.jti);
  if (!user || !user.isActive || !user.refreshTokens.some((t) => t.jti === hashed)) {
    // Reuse of a rotated token => revoke everything for this user.
    if (user) { user.refreshTokens = []; await user.save(); }
    res.clearCookie(COOKIE, { path: cookieOpts.path });
    throw ApiError.unauthorized('Refresh token revoked');
  }
  user.refreshTokens = user.refreshTokens.filter((t) => t.jti !== hashed); // rotation
  const accessToken = await issueTokens(res, user);
  res.json({ success: true, data: { accessToken, user: publicUser(user) } });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (token) {
    try {
      const p = verifyRefreshToken(token);
      await User.updateOne({ _id: p.sub }, { $pull: { refreshTokens: { jti: sha256(p.jti) } } });
    } catch { /* ignore */ }
  }
  res.clearCookie(COOKIE, { path: cookieOpts.path });
  res.json({ success: true, message: 'Logged out' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user) {
    const token = randomToken();
    user.resetTokenHash = sha256(token);
    user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();
    await sendMail(user.email, 'Reset your TalentAI password', `<a href="${env.CLIENT_URL}/reset-password?token=${token}">Reset password</a> (valid 30 min)`);
  }
  res.json({ success: true, message: 'If the account exists, a reset email was sent' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ resetTokenHash: sha256(req.body.token), resetTokenExpires: { $gt: new Date() } }).select('+resetTokenHash +resetTokenExpires +refreshTokens');
  if (!user) throw ApiError.badRequest('Invalid or expired reset token');
  user.password = req.body.password;
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  user.refreshTokens = [];
  await user.save();
  res.json({ success: true, message: 'Password updated' });
});

export const me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user!.id);
  if (!user) throw ApiError.notFound('User not found');
  res.json({ success: true, data: { user: publicUser(user) } });
});

import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { env } from '../config/env.js';
import { ROLES } from '../config/roles.js';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  refreshCookieOptions,
} from '../utils/token.js';

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  title: user.title,
  avatarColor: user.avatarColor,
  createdAt: user.createdAt,
});

function issueTokens(res, user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  res.cookie(env.refreshCookieName, refreshToken, refreshCookieOptions());
  return accessToken;
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const exists = await User.findOne({ email });
  if (exists) throw ApiError.conflict('An account with that email already exists');

  // first user to sign up becomes the admin
  const isFirstUser = (await User.estimatedDocumentCount()) === 0;
  const role = isFirstUser ? ROLES.ADMIN : ROLES.DEVELOPER;

  const user = await User.create({ name, email, password, role });

  const accessToken = issueTokens(res, user);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful',
    data: { user: publicUser(user), accessToken },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  if (!user.isActive) throw ApiError.forbidden('Your account has been deactivated');

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = issueTokens(res, user);
  return sendSuccess(res, {
    message: 'Login successful',
    data: { user: publicUser(user), accessToken },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[env.refreshCookieName];
  if (!token) throw ApiError.unauthorized('No refresh token provided');

  const payload = verifyRefreshToken(token);
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw ApiError.unauthorized('User no longer exists');
  if (user.tokenVersion !== payload.tokenVersion) {
    throw ApiError.unauthorized('Refresh token has been revoked');
  }

  const accessToken = issueTokens(res, user);
  return sendSuccess(res, {
    message: 'Token refreshed',
    data: { user: publicUser(user), accessToken },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[env.refreshCookieName];
  if (token) {
    try {
      // bumping tokenVersion kills any other refresh tokens out there
      const payload = verifyRefreshToken(token);
      await User.findByIdAndUpdate(payload.sub, { $inc: { tokenVersion: 1 } });
    } catch {
      // token already invalid, nothing to revoke
    }
  }
  res.clearCookie(env.refreshCookieName, { ...refreshCookieOptions(), maxAge: undefined });
  return sendSuccess(res, { message: 'Logged out' });
});

export const me = asyncHandler(async (req, res) => {
  return sendSuccess(res, { data: { user: publicUser(req.user) } });
});

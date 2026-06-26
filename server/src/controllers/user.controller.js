import { User } from '../models/User.js';
import { Task } from '../models/Task.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, buildPaginationMeta } from '../utils/ApiResponse.js';
import { getPagination } from '../utils/pagination.js';

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = getPagination(req.query);
  const filter = {};

  if (req.query.role) filter.role = req.query.role;
  if (req.query.active === 'true') filter.isActive = true;
  if (req.query.search) {
    const rx = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).select('-password').sort(sort).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    data: users,
    meta: buildPaginationMeta({ total, page, limit }),
  });
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) throw ApiError.notFound('User not found');

  const workload = await Task.aggregate([
    { $match: { assignee: user._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  return sendSuccess(res, { data: { user, workload } });
});

export const updateMe = asyncHandler(async (req, res) => {
  const allowed = ['name', 'title', 'avatarColor'];
  const updates = {};
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) updates[k] = req.body[k];
  });

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  }).select('-password');

  return sendSuccess(res, { message: 'Profile updated', data: { user } });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (String(req.params.id) === String(req.user._id)) {
    throw ApiError.badRequest('You cannot change your own role');
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  ).select('-password');
  if (!user) throw ApiError.notFound('User not found');

  return sendSuccess(res, { message: 'Role updated', data: { user } });
});

export const setUserActive = asyncHandler(async (req, res) => {
  const isActive = Boolean(req.body.isActive);
  if (String(req.params.id) === String(req.user._id)) {
    throw ApiError.badRequest('You cannot deactivate your own account');
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive, $inc: { tokenVersion: 1 } }, // log them out when deactivated
    { new: true }
  ).select('-password');
  if (!user) throw ApiError.notFound('User not found');

  return sendSuccess(res, { message: 'User status updated', data: { user } });
});

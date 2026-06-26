import { ActivityLog } from '../models/ActivityLog.js';
import { Project } from '../models/Project.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, buildPaginationMeta } from '../utils/ApiResponse.js';
import { getPagination } from '../utils/pagination.js';
import { ROLES } from '../config/roles.js';

export const listActivity = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = getPagination(req.query, { defaultLimit: 20 });

  const filter = {};
  if (req.query.project) filter.project = req.query.project;

  // non-admins only see activity on their projects + their own actions
  if (req.user.role !== ROLES.ADMIN) {
    const projects = await Project.find({
      $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
    }).select('_id');
    const ids = projects.map((p) => p._id);
    filter.$or = [{ project: { $in: ids } }, { actor: req.user._id }];
  }

  const [items, total] = await Promise.all([
    ActivityLog.find(filter)
      .populate('actor', 'name avatarColor')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    ActivityLog.countDocuments(filter),
  ]);

  return sendSuccess(res, { data: items, meta: buildPaginationMeta({ total, page, limit }) });
});

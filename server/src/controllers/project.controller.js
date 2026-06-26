import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, buildPaginationMeta } from '../utils/ApiResponse.js';
import { getPagination } from '../utils/pagination.js';
import { ROLES } from '../config/roles.js';
import { assertCanViewProject, assertCanManageProject } from '../services/access.service.js';
import { logActivity } from '../services/activity.service.js';
import { createNotification } from '../services/notification.service.js';
import { NOTIFICATION_TYPE } from '../models/Notification.js';

const POPULATE = [
  { path: 'owner', select: 'name email avatarColor role' },
  { path: 'members.user', select: 'name email avatarColor role title' },
  { path: 'client', select: 'name company status' },
];

// admins see all projects, everyone else only the ones they belong to
function visibilityFilter(user) {
  if (user.role === ROLES.ADMIN) return {};
  return { $or: [{ owner: user._id }, { 'members.user': user._id }] };
}

export const listProjects = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = getPagination(req.query);
  const filter = { ...visibilityFilter(req.user) };

  if (req.query.status) filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.archived !== undefined) filter.archived = req.query.archived === 'true';
  if (req.query.search) filter.$text = { $search: req.query.search };

  const [projects, total] = await Promise.all([
    Project.find(filter).populate(POPULATE).sort(sort).skip(skip).limit(limit).lean(),
    Project.countDocuments(filter),
  ]);

  // task counts per project for the list cards
  const ids = projects.map((p) => p._id);
  const counts = await Task.aggregate([
    { $match: { project: { $in: ids } } },
    { $group: { _id: { project: '$project', status: '$status' }, count: { $sum: 1 } } },
  ]);
  const byProject = {};
  counts.forEach((c) => {
    const pid = String(c._id.project);
    byProject[pid] = byProject[pid] || { total: 0 };
    byProject[pid][c._id.status] = c.count;
    byProject[pid].total += c.count;
  });
  projects.forEach((p) => {
    p.taskStats = byProject[String(p._id)] || { total: 0 };
  });

  return sendSuccess(res, { data: projects, meta: buildPaginationMeta({ total, page, limit }) });
});

export const createProject = asyncHandler(async (req, res) => {
  const { name, description, key, status, priority, client, startDate, dueDate, members } = req.body;

  const memberDocs = Array.isArray(members)
    ? [...new Set(members.map(String))].map((id) => ({ user: id, role: 'member' }))
    : [];
  // owner is always a member (as lead)
  if (!memberDocs.some((m) => String(m.user) === String(req.user._id))) {
    memberDocs.unshift({ user: req.user._id, role: 'lead' });
  }

  const project = await Project.create({
    name,
    description,
    key,
    status,
    priority,
    client: client || null,
    startDate,
    dueDate,
    owner: req.user._id,
    members: memberDocs,
  });

  await logActivity({
    actor: req.user._id,
    action: 'project.created',
    entity: { kind: 'project', id: project._id, label: project.name },
    project: project._id,
  });

  const populated = await project.populate(POPULATE);
  return sendSuccess(res, { statusCode: 201, message: 'Project created', data: populated });
});

export const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id).populate(POPULATE);
  if (!project) throw ApiError.notFound('Project not found');
  assertCanViewProject(project, req.user);

  const taskStats = await Task.aggregate([
    { $match: { project: project._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  return sendSuccess(res, { data: { project, taskStats } });
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw ApiError.notFound('Project not found');
  assertCanManageProject(project, req.user);

  const fields = ['name', 'description', 'key', 'status', 'priority', 'client', 'startDate', 'dueDate', 'archived'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) project[f] = req.body[f];
  });
  await project.save();

  await logActivity({
    actor: req.user._id,
    action: 'project.updated',
    entity: { kind: 'project', id: project._id, label: project.name },
    project: project._id,
  });

  const populated = await project.populate(POPULATE);
  return sendSuccess(res, { message: 'Project updated', data: populated });
});

export const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw ApiError.notFound('Project not found');
  assertCanManageProject(project, req.user);

  // remove the project's tasks too
  await Task.deleteMany({ project: project._id });
  await project.deleteOne();

  await logActivity({
    actor: req.user._id,
    action: 'project.deleted',
    entity: { kind: 'project', id: project._id, label: project.name },
  });

  return sendSuccess(res, { message: 'Project and its tasks deleted' });
});

export const addMember = asyncHandler(async (req, res) => {
  const { userId, role = 'member' } = req.body;
  const project = await Project.findById(req.params.id);
  if (!project) throw ApiError.notFound('Project not found');
  assertCanManageProject(project, req.user);

  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  if (project.members.some((m) => String(m.user) === String(userId))) {
    throw ApiError.conflict('User is already a member of this project');
  }

  project.members.push({ user: userId, role });
  await project.save();

  await createNotification({
    user: userId,
    actor: req.user._id,
    type: NOTIFICATION_TYPE.PROJECT_MEMBER_ADDED,
    title: `You were added to "${project.name}"`,
    message: `${req.user.name} added you to the project.`,
    entity: { kind: 'project', id: project._id },
  });

  await logActivity({
    actor: req.user._id,
    action: 'project.member_added',
    entity: { kind: 'project', id: project._id, label: project.name },
    project: project._id,
    meta: { userId },
  });

  const populated = await project.populate(POPULATE);
  return sendSuccess(res, { message: 'Member added', data: populated });
});

export const removeMember = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw ApiError.notFound('Project not found');
  assertCanManageProject(project, req.user);

  const { userId } = req.params;
  if (String(project.owner) === String(userId)) {
    throw ApiError.badRequest('The project owner cannot be removed');
  }

  project.members = project.members.filter((m) => String(m.user) !== String(userId));
  await project.save();

  // drop their task assignments in this project
  await Task.updateMany(
    { project: project._id, assignee: userId },
    { $set: { assignee: null } }
  );

  const populated = await project.populate(POPULATE);
  return sendSuccess(res, { message: 'Member removed', data: populated });
});

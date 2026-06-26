import { Task, TASK_STATUS_TRANSITIONS } from '../models/Task.js';
import { Project } from '../models/Project.js';
import { Comment } from '../models/Comment.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess, buildPaginationMeta } from '../utils/ApiResponse.js';
import { getPagination } from '../utils/pagination.js';
import { ROLES } from '../config/roles.js';
import { assertCanViewProject } from '../services/access.service.js';
import { logActivity } from '../services/activity.service.js';
import { createNotification } from '../services/notification.service.js';
import { NOTIFICATION_TYPE } from '../models/Notification.js';
import { emitToProject } from '../socket/index.js';

const POPULATE = [
  { path: 'assignee', select: 'name email avatarColor' },
  { path: 'createdBy', select: 'name email avatarColor' },
  { path: 'project', select: 'name key' },
];

async function loadProjectOrThrow(projectId) {
  const project = await Project.findById(projectId);
  if (!project) throw ApiError.notFound('Project not found');
  return project;
}

// works for both /projects/:projectId/tasks and the global /tasks
export const listTasks = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = getPagination(req.query);
  const filter = {};

  if (req.params.projectId) {
    const project = await loadProjectOrThrow(req.params.projectId);
    assertCanViewProject(project, req.user);
    filter.project = project._id;
  } else {
    // global view -> limit to projects the user can see
    if (req.user.role !== ROLES.ADMIN) {
      const projects = await Project.find({
        $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
      }).select('_id');
      filter.project = { $in: projects.map((p) => p._id) };
    }
    if (req.query.project) filter.project = req.query.project;
  }

  if (req.query.status) filter.status = req.query.status;
  if (req.query.priority) filter.priority = req.query.priority;
  if (req.query.assignee) {
    filter.assignee = req.query.assignee === 'me' ? req.user._id : req.query.assignee;
  }
  if (req.query.tags) {
    const tags = String(req.query.tags).split(',').map((t) => t.trim()).filter(Boolean);
    if (tags.length) filter.tags = { $in: tags };
  }
  if (req.query.dueBefore) filter.dueDate = { $lte: new Date(req.query.dueBefore) };
  if (req.query.search) filter.$text = { $search: req.query.search };

  const [tasks, total] = await Promise.all([
    Task.find(filter).populate(POPULATE).sort(sort).skip(skip).limit(limit).lean(),
    Task.countDocuments(filter),
  ]);

  return sendSuccess(res, { data: tasks, meta: buildPaginationMeta({ total, page, limit }) });
});

export const createTask = asyncHandler(async (req, res) => {
  const projectId = req.params.projectId || req.body.project;
  if (!projectId) throw ApiError.badRequest('A project is required to create a task');

  const project = await loadProjectOrThrow(projectId);
  assertCanViewProject(project, req.user);

  const { title, description, status, priority, assignee, dueDate, tags } = req.body;

  // assignee has to be on the project (admins can bend this)
  if (assignee && req.user.role !== ROLES.ADMIN) {
    const assigneeIsMember = project.members.some((m) => String(m.user) === String(assignee));
    if (!assigneeIsMember) throw ApiError.badRequest('Assignee must be a member of the project');
  }

  const task = await Task.create({
    title,
    description,
    status,
    priority,
    assignee: assignee || null,
    dueDate,
    tags,
    project: project._id,
    createdBy: req.user._id,
  });

  if (task.assignee) {
    await createNotification({
      user: task.assignee,
      actor: req.user._id,
      type: NOTIFICATION_TYPE.TASK_ASSIGNED,
      title: `New task assigned: ${task.title}`,
      message: `${req.user.name} assigned you a task in "${project.name}".`,
      entity: { kind: 'task', id: task._id },
    });
  }

  await logActivity({
    actor: req.user._id,
    action: 'task.created',
    entity: { kind: 'task', id: task._id, label: task.title },
    project: project._id,
  });

  const populated = await task.populate(POPULATE);
  emitToProject(project._id, 'task:created', populated.toObject());
  return sendSuccess(res, { statusCode: 201, message: 'Task created', data: populated });
});

export const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate(POPULATE);
  if (!task) throw ApiError.notFound('Task not found');

  const project = await loadProjectOrThrow(task.project._id || task.project);
  assertCanViewProject(project, req.user);

  const comments = await Comment.find({ task: task._id })
    .populate('author', 'name email avatarColor')
    .sort('createdAt');

  return sendSuccess(res, { data: { task, comments } });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw ApiError.notFound('Task not found');

  const project = await loadProjectOrThrow(task.project);
  assertCanViewProject(project, req.user);

  const previousAssignee = task.assignee ? String(task.assignee) : null;
  const fields = ['title', 'description', 'priority', 'dueDate', 'tags'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) task[f] = req.body[f];
  });

  if (req.body.assignee !== undefined) {
    const next = req.body.assignee || null;
    if (next && req.user.role !== ROLES.ADMIN) {
      const assigneeIsMember = project.members.some((m) => String(m.user) === String(next));
      if (!assigneeIsMember) throw ApiError.badRequest('Assignee must be a member of the project');
    }
    task.assignee = next;
  }

  await task.save();

  // notify only if assigned to a new person
  if (task.assignee && String(task.assignee) !== previousAssignee) {
    await createNotification({
      user: task.assignee,
      actor: req.user._id,
      type: NOTIFICATION_TYPE.TASK_ASSIGNED,
      title: `Task assigned to you: ${task.title}`,
      message: `${req.user.name} assigned you a task in "${project.name}".`,
      entity: { kind: 'task', id: task._id },
    });
  }

  await logActivity({
    actor: req.user._id,
    action: 'task.updated',
    entity: { kind: 'task', id: task._id, label: task.title },
    project: project._id,
  });

  const populated = await task.populate(POPULATE);
  emitToProject(project._id, 'task:updated', populated.toObject());
  return sendSuccess(res, { message: 'Task updated', data: populated });
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const task = await Task.findById(req.params.id);
  if (!task) throw ApiError.notFound('Task not found');

  const project = await loadProjectOrThrow(task.project);
  assertCanViewProject(project, req.user);

  if (task.status === status) {
    const populatedSame = await task.populate(POPULATE);
    return sendSuccess(res, { message: 'No status change', data: populatedSame });
  }

  const allowed = TASK_STATUS_TRANSITIONS[task.status] || [];
  if (!allowed.includes(status)) {
    throw ApiError.badRequest(
      `Invalid status transition: ${task.status} -> ${status}`,
      { from: task.status, to: status, allowed }
    );
  }

  const from = task.status;
  task.status = status;
  await task.save();

  if (task.assignee) {
    await createNotification({
      user: task.assignee,
      actor: req.user._id,
      type: NOTIFICATION_TYPE.TASK_STATUS_UPDATED,
      title: `Task status updated: ${task.title}`,
      message: `${req.user.name} moved "${task.title}" from ${from} to ${status}.`,
      entity: { kind: 'task', id: task._id },
    });
  }

  await logActivity({
    actor: req.user._id,
    action: 'task.status_changed',
    entity: { kind: 'task', id: task._id, label: task.title },
    project: project._id,
    meta: { from, to: status },
  });

  const populated = await task.populate(POPULATE);
  emitToProject(project._id, 'task:updated', populated.toObject());
  return sendSuccess(res, { message: 'Task status updated', data: populated });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw ApiError.notFound('Task not found');

  const project = await loadProjectOrThrow(task.project);
  const canDelete =
    req.user.role === ROLES.ADMIN ||
    String(task.createdBy) === String(req.user._id) ||
    String(project.owner) === String(req.user._id) ||
    project.members.some((m) => String(m.user) === String(req.user._id) && m.role === 'lead');
  if (!canDelete) throw ApiError.forbidden('You cannot delete this task');

  await Comment.deleteMany({ task: task._id });
  await task.deleteOne();

  await logActivity({
    actor: req.user._id,
    action: 'task.deleted',
    entity: { kind: 'task', id: task._id, label: task.title },
    project: project._id,
  });

  emitToProject(project._id, 'task:deleted', { id: String(task._id), project: String(project._id) });
  return sendSuccess(res, { message: 'Task deleted' });
});

export const listComments = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).select('project');
  if (!task) throw ApiError.notFound('Task not found');
  const project = await loadProjectOrThrow(task.project);
  assertCanViewProject(project, req.user);

  const comments = await Comment.find({ task: task._id })
    .populate('author', 'name email avatarColor')
    .sort('createdAt');
  return sendSuccess(res, { data: comments });
});

export const addComment = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw ApiError.notFound('Task not found');
  const project = await loadProjectOrThrow(task.project);
  assertCanViewProject(project, req.user);

  const comment = await Comment.create({
    task: task._id,
    author: req.user._id,
    body: req.body.body,
  });

  if (task.assignee) {
    await createNotification({
      user: task.assignee,
      actor: req.user._id,
      type: NOTIFICATION_TYPE.TASK_COMMENT,
      title: `New comment on: ${task.title}`,
      message: `${req.user.name} commented on a task assigned to you.`,
      entity: { kind: 'task', id: task._id },
    });
  }

  const populated = await comment.populate('author', 'name email avatarColor');
  emitToProject(project._id, 'task:comment', { task: String(task._id), comment: populated.toObject() });
  return sendSuccess(res, { statusCode: 201, message: 'Comment added', data: populated });
});

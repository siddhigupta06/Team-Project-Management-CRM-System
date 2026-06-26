import { Project } from '../models/Project.js';
import { Task, TASK_STATUS } from '../models/Task.js';
import { Client, CLIENT_STATUS } from '../models/Client.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import { ROLES } from '../config/roles.js';

// null = no restriction (admin sees everything)
async function scopedProjectIds(user) {
  if (user.role === ROLES.ADMIN) return null;
  const projects = await Project.find({
    $or: [{ owner: user._id }, { 'members.user': user._id }],
  }).select('_id');
  return projects.map((p) => p._id);
}

// one call returns all the numbers the dashboard needs
export const getSummary = asyncHandler(async (req, res) => {
  const projectIds = await scopedProjectIds(req.user);
  const taskMatch = projectIds ? { project: { $in: projectIds } } : {};
  const projectMatch = projectIds ? { _id: { $in: projectIds } } : {};

  const canSeeCrm = req.user.role === ROLES.ADMIN || req.user.role === ROLES.MANAGER;
  const clientMatch = req.user.role === ROLES.ADMIN ? {} : { owner: req.user._id };

  const [
    projectCount,
    taskStatusAgg,
    overdueCount,
    workloadAgg,
    clientPipelineAgg,
    pipelineValueAgg,
    recentTasks,
  ] = await Promise.all([
    Project.countDocuments(projectMatch),
    Task.aggregate([{ $match: taskMatch }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Task.countDocuments({
      ...taskMatch,
      dueDate: { $lt: new Date() },
      status: { $ne: TASK_STATUS.COMPLETED },
    }),
    Task.aggregate([
      { $match: { ...taskMatch, assignee: { $ne: null }, status: { $ne: TASK_STATUS.COMPLETED } } },
      { $group: { _id: '$assignee', open: { $sum: 1 } } },
      { $sort: { open: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          open: 1,
          name: '$user.name',
          avatarColor: '$user.avatarColor',
          role: '$user.role',
        },
      },
    ]),
    canSeeCrm
      ? Client.aggregate([{ $match: clientMatch }, { $group: { _id: '$status', count: { $sum: 1 } } }])
      : Promise.resolve([]),
    canSeeCrm
      ? Client.aggregate([
          { $match: clientMatch },
          { $group: { _id: null, total: { $sum: '$dealValue' }, customers: { $sum: { $cond: [{ $eq: ['$status', CLIENT_STATUS.CUSTOMER] }, '$dealValue', 0] } } } },
        ])
      : Promise.resolve([]),
    Task.find(taskMatch)
      .sort('-updatedAt')
      .limit(6)
      .populate('assignee', 'name avatarColor')
      .populate('project', 'name')
      .lean(),
  ]);

  const tasksByStatus = {
    [TASK_STATUS.BACKLOG]: 0,
    [TASK_STATUS.IN_PROGRESS]: 0,
    [TASK_STATUS.COMPLETED]: 0,
  };
  taskStatusAgg.forEach((row) => {
    tasksByStatus[row._id] = row.count;
  });
  const totalTasks = Object.values(tasksByStatus).reduce((a, b) => a + b, 0);
  const completionRate = totalTasks ? Math.round((tasksByStatus.completed / totalTasks) * 100) : 0;

  const clientPipeline = {
    [CLIENT_STATUS.LEAD]: 0,
    [CLIENT_STATUS.PROSPECT]: 0,
    [CLIENT_STATUS.CUSTOMER]: 0,
  };
  clientPipelineAgg.forEach((row) => {
    clientPipeline[row._id] = row.count;
  });
  const totalClients = Object.values(clientPipeline).reduce((a, b) => a + b, 0);

  return sendSuccess(res, {
    data: {
      kpis: {
        projects: projectCount,
        tasks: totalTasks,
        completedTasks: tasksByStatus.completed,
        inProgressTasks: tasksByStatus.in_progress,
        overdueTasks: overdueCount,
        completionRate,
        clients: totalClients,
        pipelineValue: pipelineValueAgg[0]?.total || 0,
        wonValue: pipelineValueAgg[0]?.customers || 0,
      },
      tasksByStatus,
      teamWorkload: workloadAgg,
      clientPipeline,
      recentTasks,
    },
  });
});

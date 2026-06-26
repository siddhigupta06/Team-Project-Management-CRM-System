import { body, param } from 'express-validator';
import { TASK_STATUS, TASK_PRIORITY } from '../models/Task.js';

export const createTaskRules = [
  body('title').trim().notEmpty().withMessage('Task title is required').isLength({ max: 160 }),
  body('description').optional().trim().isLength({ max: 10000 }),
  body('project').optional().isMongoId().withMessage('Invalid project id'),
  body('status').optional().isIn(Object.values(TASK_STATUS)),
  body('priority').optional().isIn(Object.values(TASK_PRIORITY)),
  body('assignee').optional({ nullable: true }).isMongoId().withMessage('Invalid assignee id'),
  body('dueDate').optional({ nullable: true }).isISO8601().toDate(),
  body('tags').optional().isArray(),
];

export const updateTaskRules = [
  param('id').isMongoId(),
  body('title').optional().trim().notEmpty().isLength({ max: 160 }),
  body('description').optional().trim().isLength({ max: 10000 }),
  body('priority').optional().isIn(Object.values(TASK_PRIORITY)),
  body('assignee').optional({ nullable: true }).isMongoId(),
  body('dueDate').optional({ nullable: true }).isISO8601().toDate(),
  body('tags').optional().isArray(),
];

export const updateStatusRules = [
  param('id').isMongoId(),
  body('status').isIn(Object.values(TASK_STATUS)).withMessage('Invalid task status'),
];

export const commentRules = [
  param('id').isMongoId(),
  body('body').trim().notEmpty().withMessage('Comment cannot be empty').isLength({ max: 2000 }),
];

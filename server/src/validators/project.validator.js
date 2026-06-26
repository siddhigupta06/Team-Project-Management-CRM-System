import { body, param } from 'express-validator';
import { PROJECT_STATUS, PROJECT_PRIORITY } from '../models/Project.js';

const isMongoId = (field, location = param) =>
  location(field).isMongoId().withMessage(`Invalid ${field}`);

export const createProjectRules = [
  body('name').trim().notEmpty().withMessage('Project name is required').isLength({ max: 120 }),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('key').optional().trim().isLength({ max: 10 }),
  body('status').optional().isIn(Object.values(PROJECT_STATUS)),
  body('priority').optional().isIn(Object.values(PROJECT_PRIORITY)),
  body('client').optional({ nullable: true }).isMongoId().withMessage('Invalid client id'),
  body('startDate').optional({ nullable: true }).isISO8601().toDate(),
  body('dueDate').optional({ nullable: true }).isISO8601().toDate(),
  body('members').optional().isArray(),
  body('members.*').optional().isMongoId().withMessage('Invalid member id'),
];

export const updateProjectRules = [
  isMongoId('id'),
  body('name').optional().trim().notEmpty().isLength({ max: 120 }),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('status').optional().isIn(Object.values(PROJECT_STATUS)),
  body('priority').optional().isIn(Object.values(PROJECT_PRIORITY)),
  body('client').optional({ nullable: true }).isMongoId(),
  body('startDate').optional({ nullable: true }).isISO8601().toDate(),
  body('dueDate').optional({ nullable: true }).isISO8601().toDate(),
  body('archived').optional().isBoolean(),
];

export const memberRules = [
  isMongoId('id'),
  body('userId').isMongoId().withMessage('A valid userId is required'),
  body('role').optional().isIn(['lead', 'member']),
];

export const projectIdRule = [isMongoId('id')];

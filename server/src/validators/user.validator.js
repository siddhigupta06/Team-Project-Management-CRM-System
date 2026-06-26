import { body } from 'express-validator';
import { ROLE_VALUES } from '../config/roles.js';

export const updateProfileRules = [
  body('name').optional().trim().notEmpty().isLength({ max: 80 }),
  body('title').optional().trim().isLength({ max: 120 }),
  body('avatarColor').optional().trim().matches(/^#([0-9a-fA-F]{6})$/).withMessage('Invalid hex color'),
];

export const updateRoleRules = [
  body('role').isIn(ROLE_VALUES).withMessage('Invalid role'),
];

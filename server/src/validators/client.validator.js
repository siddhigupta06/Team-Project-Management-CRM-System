import { body, param } from 'express-validator';
import { CLIENT_STATUS } from '../models/Client.js';
import { INTERACTION_TYPE } from '../models/Interaction.js';

export const createClientRules = [
  body('name').trim().notEmpty().withMessage('Client name is required').isLength({ max: 120 }),
  body('company').optional().trim().isLength({ max: 120 }),
  body('email').optional({ checkFalsy: true }).isEmail().withMessage('Invalid email').normalizeEmail(),
  body('phone').optional().trim().isLength({ max: 40 }),
  body('status').optional().isIn(Object.values(CLIENT_STATUS)),
  body('dealValue').optional().isFloat({ min: 0 }).withMessage('Deal value must be >= 0'),
  body('notes').optional().trim().isLength({ max: 5000 }),
  body('tags').optional().isArray(),
];

export const updateClientRules = [
  param('id').isMongoId(),
  body('name').optional().trim().notEmpty().isLength({ max: 120 }),
  body('company').optional().trim().isLength({ max: 120 }),
  body('email').optional({ checkFalsy: true }).isEmail().normalizeEmail(),
  body('phone').optional().trim().isLength({ max: 40 }),
  body('status').optional().isIn(Object.values(CLIENT_STATUS)),
  body('dealValue').optional().isFloat({ min: 0 }),
  body('notes').optional().trim().isLength({ max: 5000 }),
  body('tags').optional().isArray(),
];

export const interactionRules = [
  param('id').isMongoId(),
  body('type').isIn(Object.values(INTERACTION_TYPE)).withMessage('Invalid interaction type'),
  body('subject').optional().trim().isLength({ max: 160 }),
  body('notes').optional().trim().isLength({ max: 5000 }),
  body('occurredAt').optional().isISO8601().toDate(),
];

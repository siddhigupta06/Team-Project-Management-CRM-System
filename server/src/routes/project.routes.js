import { Router } from 'express';
import * as projectController from '../controllers/project.controller.js';
import taskRouter from './task.routes.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createProjectRules,
  updateProjectRules,
  memberRules,
  projectIdRule,
} from '../validators/project.validator.js';
import { ROLES } from '../config/roles.js';

const router = Router();

router.use(protect);

router.use('/:projectId/tasks', taskRouter);

router
  .route('/')
  .get(projectController.listProjects)
  .post(authorize(ROLES.ADMIN, ROLES.MANAGER), createProjectRules, validate, projectController.createProject);

router
  .route('/:id')
  .get(projectIdRule, validate, projectController.getProject)
  .patch(updateProjectRules, validate, projectController.updateProject)
  .delete(projectIdRule, validate, projectController.deleteProject);

router.post('/:id/members', memberRules, validate, projectController.addMember);
router.delete('/:id/members/:userId', projectController.removeMember);

export default router;

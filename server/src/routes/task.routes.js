import { Router } from 'express';
import * as taskController from '../controllers/task.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createTaskRules,
  updateTaskRules,
  updateStatusRules,
  commentRules,
} from '../validators/task.validator.js';

// mergeParams so we can read :projectId when mounted under /projects
const router = Router({ mergeParams: true });

router.use(protect);

router
  .route('/')
  .get(taskController.listTasks)
  .post(createTaskRules, validate, taskController.createTask);

router
  .route('/:id')
  .get(taskController.getTask)
  .patch(updateTaskRules, validate, taskController.updateTask)
  .delete(taskController.deleteTask);

router.patch('/:id/status', updateStatusRules, validate, taskController.updateTaskStatus);

router
  .route('/:id/comments')
  .get(taskController.listComments)
  .post(commentRules, validate, taskController.addComment);

export default router;

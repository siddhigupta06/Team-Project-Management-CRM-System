import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { updateProfileRules, updateRoleRules } from '../validators/user.validator.js';
import { ROLES } from '../config/roles.js';

const router = Router();

router.use(protect);

router.get('/', userController.listUsers);
router.patch('/me', updateProfileRules, validate, userController.updateMe);
router.get('/:id', userController.getUser);

router.patch('/:id/role', authorize(ROLES.ADMIN), updateRoleRules, validate, userController.updateUserRole);
router.patch('/:id/status', authorize(ROLES.ADMIN), userController.setUserActive);

export default router;

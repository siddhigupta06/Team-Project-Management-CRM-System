import { Router } from 'express';
import * as clientController from '../controllers/client.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createClientRules,
  updateClientRules,
  interactionRules,
} from '../validators/client.validator.js';
import { ROLES } from '../config/roles.js';

const router = Router();

router.use(protect, authorize(ROLES.ADMIN, ROLES.MANAGER));

router
  .route('/')
  .get(clientController.listClients)
  .post(createClientRules, validate, clientController.createClient);

router
  .route('/:id')
  .get(clientController.getClient)
  .patch(updateClientRules, validate, clientController.updateClient)
  .delete(clientController.deleteClient);

router
  .route('/:id/interactions')
  .get(clientController.listInteractions)
  .post(interactionRules, validate, clientController.addInteraction);

router.delete('/:id/interactions/:interactionId', clientController.deleteInteraction);

export default router;

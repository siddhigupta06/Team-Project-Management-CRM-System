import { ActivityLog } from '../models/ActivityLog.js';
import { logger } from '../utils/logger.js';

export async function logActivity({ actor, action, entity, project = null, meta = {} }) {
  try {
    await ActivityLog.create({ actor, action, entity, project, meta });
  } catch (err) {
    logger.error('Failed to write activity log', err);
  }
}

export default { logActivity };

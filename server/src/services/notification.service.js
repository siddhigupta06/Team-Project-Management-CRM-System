import { Notification } from '../models/Notification.js';
import { emitToUser } from '../socket/index.js';
import { logger } from '../utils/logger.js';

export async function createNotification({ user, actor, type, title, message = '', entity }) {
  try {
    if (!user) return null;
    // don't notify someone about their own action
    if (actor && String(actor) === String(user)) return null;

    const notification = await Notification.create({
      user,
      actor: actor || null,
      type,
      title,
      message,
      entity: entity || { kind: null, id: null },
    });

    const populated = await notification.populate('actor', 'name email avatarColor');
    emitToUser(user, 'notification:new', populated.toObject());
    return populated;
  } catch (err) {
    // notifications shouldn't break the main request if they fail
    logger.error('Failed to create notification', err);
    return null;
  }
}

export default { createNotification };

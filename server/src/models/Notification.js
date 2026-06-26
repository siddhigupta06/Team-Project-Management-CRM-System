import mongoose from 'mongoose';

export const NOTIFICATION_TYPE = Object.freeze({
  TASK_ASSIGNED: 'task_assigned',
  TASK_STATUS_UPDATED: 'task_status_updated',
  TASK_COMMENT: 'task_comment',
  PROJECT_MEMBER_ADDED: 'project_member_added',
});

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: Object.values(NOTIFICATION_TYPE), required: true },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    entity: {
      kind: { type: String, enum: ['task', 'project', 'client', null], default: null },
      id: { type: mongoose.Schema.Types.ObjectId, default: null },
    },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;

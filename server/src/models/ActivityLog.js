import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true },
    entity: {
      kind: { type: String, required: true },
      id: { type: mongoose.Schema.Types.ObjectId, required: true },
      label: { type: String, default: '' },
    },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

activityLogSchema.index({ createdAt: -1 });

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
export default ActivityLog;

import mongoose from 'mongoose';

export const INTERACTION_TYPE = Object.freeze({
  CALL: 'call',
  EMAIL: 'email',
  MEETING: 'meeting',
  NOTE: 'note',
});

const interactionSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Client',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: Object.values(INTERACTION_TYPE),
      required: true,
    },
    subject: { type: String, trim: true, maxlength: 160, default: '' },
    notes: { type: String, trim: true, default: '' },
    occurredAt: { type: Date, default: Date.now },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export const Interaction = mongoose.model('Interaction', interactionSchema);
export default Interaction;

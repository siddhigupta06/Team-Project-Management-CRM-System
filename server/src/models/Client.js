import mongoose from 'mongoose';

export const CLIENT_STATUS = Object.freeze({
  LEAD: 'lead',
  PROSPECT: 'prospect',
  CUSTOMER: 'customer',
});

const clientSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Client name is required'], trim: true, maxlength: 120 },
    company: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: Object.values(CLIENT_STATUS),
      default: CLIENT_STATUS.LEAD,
      index: true,
    },
    dealValue: { type: Number, default: 0, min: 0 },
    notes: { type: String, trim: true, default: '' },
    tags: { type: [String], default: [] },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    lastContactedAt: { type: Date },
  },
  { timestamps: true }
);

clientSchema.index({ name: 'text', company: 'text', email: 'text' });

export const Client = mongoose.model('Client', clientSchema);
export default Client;

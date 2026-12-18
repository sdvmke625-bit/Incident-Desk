import mongoose from 'mongoose';
const schema = new mongoose.Schema(
  {
    incidentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['STATUS_CHANGE', 'NOTE', 'SEVERITY_CHANGE', 'SYSTEM'],
      required: true,
    },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
schema.index({ incidentId: 1, createdAt: 1 });
export const TimelineEvent = mongoose.model('TimelineEvent', schema);

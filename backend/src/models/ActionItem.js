import mongoose from 'mongoose';
const schema = new mongoose.Schema(
  {
    incidentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 1500, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM' },
    status: { type: String, enum: ['TODO', 'IN_PROGRESS', 'DONE'], default: 'TODO', index: true },
    dueDate: Date,
    completedAt: Date,
  },
  { timestamps: true },
);
schema.index({ owner: 1, status: 1 });
schema.index({ dueDate: 1, status: 1 });
export const ActionItem = mongoose.model('ActionItem', schema);

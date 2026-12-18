import mongoose from 'mongoose';
const rootCauseSchema = new mongoose.Schema(
  {
    summary: { type: String, trim: true, maxlength: 2000 },
    category: { type: String, trim: true, maxlength: 100 },
    contributingFactors: [{ type: String, trim: true, maxlength: 300 }],
    impact: { type: String, trim: true, maxlength: 2000 },
    resolutionNote: { type: String, trim: true, maxlength: 2000 },
    lessonsLearned: { type: String, trim: true, maxlength: 2000 },
  },
  { _id: false },
);
const incidentSchema = new mongoose.Schema(
  {
    incidentNumber: { type: String, unique: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    severity: { type: String, enum: ['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'], required: true },
    status: {
      type: String,
      enum: ['OPEN', 'INVESTIGATING', 'IDENTIFIED', 'MITIGATED', 'RESOLVED', 'CLOSED'],
      default: 'OPEN',
      index: true,
    },
    service: { type: String, required: true, trim: true, maxlength: 100 },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    commander: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    detectedAt: { type: Date, default: Date.now },
    acknowledgedAt: Date,
    resolvedAt: Date,
    rootCause: { type: rootCauseSchema, default: () => ({}) },
  },
  { timestamps: true },
);
incidentSchema.index({ status: 1, severity: 1, updatedAt: -1 });
incidentSchema.index({
  title: 'text',
  description: 'text',
  service: 'text',
  incidentNumber: 'text',
});
export const Incident = mongoose.model('Incident', incidentSchema);

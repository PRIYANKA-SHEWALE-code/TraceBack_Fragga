const mongoose = require('mongoose');
const C = require('../utils/constants');

const investigationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    category: { type: String, enum: C.CATEGORIES, required: true },
    severity: { type: String, enum: C.SEVERITIES, required: true },
    priority: { type: String, enum: C.PRIORITIES, required: true },
    status: { type: String, enum: C.STATUSES, default: 'Draft' },
    environment: { type: String, enum: C.ENVIRONMENTS, required: true },
    affectedService: { type: String, required: true, trim: true, maxlength: 120 },
    symptoms: { type: String, required: true, trim: true, maxlength: 3000 },
    expectedBehaviour: { type: String, required: true, trim: true, maxlength: 3000 },
    actualBehaviour: { type: String, required: true, trim: true, maxlength: 3000 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    confirmedRootCause: { type: mongoose.Schema.Types.ObjectId, ref: 'Hypothesis', default: null },
  },
  { timestamps: true }
);

// Indexes for the filters / sorts used by the list, dashboard and analytics endpoints.
investigationSchema.index({ status: 1, priority: 1 });
investigationSchema.index({ category: 1 });
investigationSchema.index({ createdBy: 1 });
investigationSchema.index({ createdAt: -1 });
investigationSchema.index({ title: 1 });

// Human friendly case id, e.g. TB-3F9A12 (derived, not stored).
investigationSchema.virtual('caseId').get(function () {
  return `TB-${this._id.toString().slice(-6).toUpperCase()}`;
});
investigationSchema.set('toJSON', { virtuals: true, versionKey: false, transform: (d, r) => { delete r.id; return r; } });

module.exports = mongoose.model('Investigation', investigationSchema);

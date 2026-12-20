const mongoose = require('mongoose');
const { HYPOTHESIS_STATUSES } = require('../utils/constants');

const hypothesisSchema = new mongoose.Schema(
  {
    investigationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Investigation', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    explanation: { type: String, required: true, trim: true, maxlength: 5000 },
    linkedEvidence: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Evidence' }],
    status: { type: String, enum: HYPOTHESIS_STATUSES, default: 'Proposed' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

hypothesisSchema.set('toJSON', { versionKey: false });
module.exports = mongoose.model('Hypothesis', hypothesisSchema);

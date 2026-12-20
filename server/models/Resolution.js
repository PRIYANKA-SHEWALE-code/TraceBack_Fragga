const mongoose = require('mongoose');
const { VERIFICATION_OUTCOMES } = require('../utils/constants');

const resolutionSchema = new mongoose.Schema(
  {
    investigationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Investigation', required: true, unique: true },
    rootCause: { type: String, required: true, trim: true, maxlength: 3000 },
    correctiveAction: { type: String, required: true, trim: true, maxlength: 3000 },
    resolutionDescription: { type: String, required: true, trim: true, maxlength: 5000 },
    verificationSteps: { type: String, trim: true, default: '', maxlength: 3000 },
    verificationOutcome: { type: String, enum: [...VERIFICATION_OUTCOMES, ''], default: '' },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resolvedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

resolutionSchema.set('toJSON', { versionKey: false });
module.exports = mongoose.model('Resolution', resolutionSchema);

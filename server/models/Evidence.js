const mongoose = require('mongoose');
const { EVIDENCE_TYPES } = require('../utils/constants');

const evidenceSchema = new mongoose.Schema(
  {
    investigationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Investigation', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    type: { type: String, enum: EVIDENCE_TYPES, required: true },
    description: { type: String, required: true, trim: true, maxlength: 20000 }, // log text etc.
    screenshotUrl: { type: String, trim: true, default: '' },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

evidenceSchema.set('toJSON', { versionKey: false });
module.exports = mongoose.model('Evidence', evidenceSchema);

const mongoose = require('mongoose');
const { ACTIVITY_ACTIONS } = require('../utils/constants');

const activitySchema = new mongoose.Schema(
  {
    investigationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Investigation', required: true },
    action: { type: String, enum: ACTIVITY_ACTIONS, required: true },
    description: { type: String, required: true, maxlength: 1000 },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    relatedEntityId: { type: mongoose.Schema.Types.ObjectId, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activitySchema.index({ investigationId: 1, createdAt: -1 });
activitySchema.index({ createdAt: -1 });
activitySchema.set('toJSON', { versionKey: false });
module.exports = mongoose.model('Activity', activitySchema);

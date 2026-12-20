const Resolution = require('../models/Resolution');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const activity = require('../services/activity.service');
const access = require('../services/access.service');

exports.get = asyncHandler(async (req, res) => {
  await access.loadInvestigation(req.params.id);
  // 200 with null when nothing is recorded yet (not an error condition).
  const data = await Resolution.findOne({ investigationId: req.params.id }).populate('resolvedBy', 'name');
  res.json({ success: true, data });
});

// Create OR update the single resolution record of an investigation.
exports.upsert = asyncHandler(async (req, res) => {
  const inv = await access.loadInvestigation(req.params.id);
  if (!access.canManageInvestigation(inv, req.user)) throw new ApiError(403, 'Only the creator, assignee or an admin can record a resolution');
  access.assertOpen(inv);
  if (!inv.confirmedRootCause || !['Root Cause Identified', 'Resolved'].includes(inv.status)) {
    throw new ApiError(422, 'A resolution can only be recorded once the investigation is at "Root Cause Identified"');
  }
  const { rootCause, correctiveAction, resolutionDescription, verificationSteps = '', verificationOutcome = '' } = req.body;
  const doc = await Resolution.findOneAndUpdate(
    { investigationId: inv._id },
    { rootCause, correctiveAction, resolutionDescription, verificationSteps, verificationOutcome,
      resolvedBy: req.user._id, resolvedAt: new Date() },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  ).populate('resolvedBy', 'name');
  await activity.log(inv._id, 'Resolution recorded',
    verificationOutcome ? `Resolution recorded (verification: ${verificationOutcome})` : 'Resolution recorded', req.user._id, doc._id);
  res.status(201).json({ success: true, data: doc });
});

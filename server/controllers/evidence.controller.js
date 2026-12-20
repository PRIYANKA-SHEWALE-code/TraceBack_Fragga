const Evidence = require('../models/Evidence');
const Hypothesis = require('../models/Hypothesis');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const activity = require('../services/activity.service');
const access = require('../services/access.service');

exports.list = asyncHandler(async (req, res) => {
  await access.loadInvestigation(req.params.id);
  const items = await Evidence.find({ investigationId: req.params.id }).sort({ createdAt: -1 }).populate('addedBy', 'name');
  res.json({ success: true, data: items });
});

exports.create = asyncHandler(async (req, res) => {
  const inv = await access.loadInvestigation(req.params.id);
  access.assertOpen(inv);
  const { title, type, description, screenshotUrl } = req.body;
  const ev = await Evidence.create({
    investigationId: inv._id, title, type, description, screenshotUrl: screenshotUrl || '', addedBy: req.user._id,
  });
  await activity.log(inv._id, 'Evidence added', `Added ${type} evidence "${title}"`, req.user._id, ev._id);
  res.status(201).json({ success: true, data: await Evidence.findById(ev._id).populate('addedBy', 'name') });
});

async function loadOwned(req) {
  const ev = await Evidence.findById(req.params.id);
  if (!ev) throw new ApiError(404, 'Evidence not found');
  const inv = await access.loadInvestigation(ev.investigationId);
  if (!access.isOwnerOrAdmin(ev.addedBy, req.user) && !access.canManageInvestigation(inv, req.user)) {
    throw new ApiError(403, 'You can only change evidence you added (or on investigations you manage)');
  }
  access.assertOpen(inv);
  return { ev, inv };
}

exports.update = asyncHandler(async (req, res) => {
  const { ev, inv } = await loadOwned(req);
  ['title', 'type', 'description', 'screenshotUrl'].forEach((f) => {
    if (req.body[f] !== undefined) ev[f] = req.body[f];
  });
  await ev.save();
  await activity.log(inv._id, 'Evidence updated', `Updated evidence "${ev.title}"`, req.user._id, ev._id);
  res.json({ success: true, data: await Evidence.findById(ev._id).populate('addedBy', 'name') });
});

exports.remove = asyncHandler(async (req, res) => {
  const { ev, inv } = await loadOwned(req);
  await ev.deleteOne();
  // Remove dangling links from any hypothesis that referenced this evidence.
  await Hypothesis.updateMany({ investigationId: inv._id }, { $pull: { linkedEvidence: ev._id } });
  await activity.log(inv._id, 'Evidence removed', `Removed evidence "${ev.title}"`, req.user._id, ev._id);
  res.json({ success: true, message: 'Evidence deleted' });
});

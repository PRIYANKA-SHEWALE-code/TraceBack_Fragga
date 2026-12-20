const Hypothesis = require('../models/Hypothesis');
const Evidence = require('../models/Evidence');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const activity = require('../services/activity.service');
const access = require('../services/access.service');

const populate = (q) => q.populate('createdBy', 'name').populate('linkedEvidence', 'title type');

// Every linked evidence id must exist AND belong to the same investigation.
async function assertEvidenceBelongs(ids, investigationId) {
  const unique = [...new Set(ids.map(String))];
  const count = await Evidence.countDocuments({ _id: { $in: unique }, investigationId });
  if (count !== unique.length) throw new ApiError(400, 'linkedEvidence contains evidence that does not belong to this investigation');
  return unique;
}

exports.list = asyncHandler(async (req, res) => {
  await access.loadInvestigation(req.params.id);
  const items = await populate(Hypothesis.find({ investigationId: req.params.id }).sort({ createdAt: -1 }));
  res.json({ success: true, data: items });
});

exports.create = asyncHandler(async (req, res) => {
  const inv = await access.loadInvestigation(req.params.id);
  access.assertOpen(inv);
  const { title, explanation, status = 'Proposed', linkedEvidence = [] } = req.body;
  if (status === 'Confirmed') throw new ApiError(400, 'Create the hypothesis first, then confirm it once you have evidence');
  const ids = await assertEvidenceBelongs(linkedEvidence, inv._id);
  const hyp = await Hypothesis.create({
    investigationId: inv._id, title, explanation, status, linkedEvidence: ids, createdBy: req.user._id,
  });
  await activity.log(inv._id, 'Hypothesis created', `Created hypothesis "${title}"`, req.user._id, hyp._id);
  res.status(201).json({ success: true, data: await populate(Hypothesis.findById(hyp._id)) });
});

exports.update = asyncHandler(async (req, res) => {
  const hyp = await Hypothesis.findById(req.params.id);
  if (!hyp) throw new ApiError(404, 'Hypothesis not found');
  const inv = await access.loadInvestigation(hyp.investigationId);
  if (!access.isOwnerOrAdmin(hyp.createdBy, req.user) && !access.canManageInvestigation(inv, req.user)) {
    throw new ApiError(403, 'You can only change hypotheses you created (or on investigations you manage)');
  }
  access.assertOpen(inv);

  const prev = hyp.status;
  const next = req.body.status;
  let editedContent = false;

  if (req.body.title !== undefined && req.body.title !== hyp.title) { hyp.title = req.body.title; editedContent = true; }
  if (req.body.explanation !== undefined && req.body.explanation !== hyp.explanation) { hyp.explanation = req.body.explanation; editedContent = true; }
  if (req.body.linkedEvidence !== undefined) {
    hyp.linkedEvidence = await assertEvidenceBelongs(req.body.linkedEvidence, inv._id);
    editedContent = true;
  }

  const statusChanged = next && next !== prev;
  if (statusChanged) {
    const touchesRootCause = next === 'Confirmed' || prev === 'Confirmed';
    if (touchesRootCause && ['Resolved', 'Closed'].includes(inv.status)) {
      throw new ApiError(409, 'The root cause cannot be changed after the investigation is resolved');
    }
    if (next === 'Confirmed') {
      // Only ONE hypothesis may be the confirmed root cause.
      if (inv.confirmedRootCause && inv.confirmedRootCause.toString() !== hyp._id.toString()) {
        throw new ApiError(409, 'Another hypothesis is already confirmed as the root cause. Change its status first.');
      }
      inv.confirmedRootCause = hyp._id;
      await inv.save();
    } else if (prev === 'Confirmed') {
      inv.confirmedRootCause = null;
      if (inv.status === 'Root Cause Identified') {
        inv.status = 'Investigating'; // root cause is gone, so step back
        await activity.log(inv._id, 'Status changed', 'Status moved back to Investigating because the confirmed root cause was withdrawn', req.user._id, inv._id);
      }
      await inv.save();
    }
    hyp.status = next;
  }
  await hyp.save();

  if (editedContent) await activity.log(inv._id, 'Hypothesis updated', `Updated hypothesis "${hyp.title}"`, req.user._id, hyp._id);
  if (statusChanged) {
    await activity.log(inv._id, 'Hypothesis status changed', `Hypothesis "${hyp.title}": ${prev} → ${next}`, req.user._id, hyp._id);
    if (next === 'Confirmed') {
      await activity.log(inv._id, 'Root cause confirmed', `Root cause confirmed: "${hyp.title}"`, req.user._id, hyp._id);
    }
  }
  res.json({ success: true, data: await populate(Hypothesis.findById(hyp._id)) });
});

exports.remove = asyncHandler(async (req, res) => {
  const hyp = await Hypothesis.findById(req.params.id);
  if (!hyp) throw new ApiError(404, 'Hypothesis not found');
  const inv = await access.loadInvestigation(hyp.investigationId);
  if (!access.isOwnerOrAdmin(hyp.createdBy, req.user) && !access.canManageInvestigation(inv, req.user)) {
    throw new ApiError(403, 'You can only delete hypotheses you created (or on investigations you manage)');
  }
  access.assertOpen(inv);
  if (hyp.status === 'Confirmed') {
    if (inv.status === 'Resolved') throw new ApiError(409, 'Cannot delete the confirmed root cause of a resolved investigation');
    inv.confirmedRootCause = null;
    if (inv.status === 'Root Cause Identified') inv.status = 'Investigating';
    await inv.save();
  }
  await hyp.deleteOne();
  await activity.log(inv._id, 'Hypothesis removed', `Removed hypothesis "${hyp.title}"`, req.user._id, hyp._id);
  res.json({ success: true, message: 'Hypothesis deleted' });
});

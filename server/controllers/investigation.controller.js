const Investigation = require('../models/Investigation');
const Evidence = require('../models/Evidence');
const Hypothesis = require('../models/Hypothesis');
const Resolution = require('../models/Resolution');
const Activity = require('../models/Activity');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const activity = require('../services/activity.service');
const access = require('../services/access.service');
const { assertTransition } = require('../services/lifecycle.service');

const EDITABLE = ['title', 'description', 'category', 'severity', 'priority', 'environment',
  'affectedService', 'symptoms', 'expectedBehaviour', 'actualBehaviour', 'assignedTo'];
const SORTABLE = ['createdAt', 'updatedAt', 'title', 'status', 'priority', 'category'];
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const populate = (q) => q.populate('createdBy', 'name email').populate('assignedTo', 'name email')
  .populate('confirmedRootCause', 'title status');

async function assertUserExists(id) {
  if (id && !(await User.exists({ _id: id }))) throw new ApiError(400, 'assignedTo refers to a user that does not exist');
}

exports.list = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const { search, status, priority, category, assignedTo } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;
  if (assignedTo && /^[0-9a-fA-F]{24}$/.test(assignedTo)) filter.assignedTo = assignedTo;
  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i'); // escaped: no regex injection
    filter.$or = [{ title: rx }, { description: rx }, { affectedService: rx }];
  }

  const [field, dir] = (req.query.sort || 'createdAt:desc').split(':');
  const sortField = SORTABLE.includes(field) ? field : 'createdAt';
  const sort = { [sortField]: dir === 'asc' ? 1 : -1, _id: -1 };

  const [items, total] = await Promise.all([
    populate(Investigation.find(filter).sort(sort).skip((page - 1) * limit).limit(limit)),
    Investigation.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: items,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
});

exports.create = asyncHandler(async (req, res) => {
  const data = {};
  EDITABLE.forEach((f) => { if (req.body[f] !== undefined) data[f] = req.body[f] || (f === 'assignedTo' ? null : req.body[f]); });
  await assertUserExists(data.assignedTo);
  // Status and creator are never taken from the client.
  const inv = await Investigation.create({ ...data, status: 'Draft', createdBy: req.user._id });
  await activity.log(inv._id, 'Investigation created', `Investigation "${inv.title}" was created`, req.user._id, inv._id);
  res.status(201).json({ success: true, data: await populate(Investigation.findById(inv._id)) });
});

exports.getOne = asyncHandler(async (req, res) => {
  const inv = await populate(Investigation.findById(req.params.id));
  if (!inv) throw new ApiError(404, 'Investigation not found');
  res.json({ success: true, data: inv });
});

exports.update = asyncHandler(async (req, res) => {
  const inv = await access.loadInvestigation(req.params.id);
  if (!access.canManageInvestigation(inv, req.user)) throw new ApiError(403, 'Only the creator, assignee or an admin can update this investigation');
  access.assertOpen(inv);

  const changed = [];
  for (const f of EDITABLE) {
    if (req.body[f] === undefined) continue;
    const value = f === 'assignedTo' ? req.body[f] || null : req.body[f];
    if (String(inv[f] ?? '') !== String(value ?? '')) {
      if (f === 'assignedTo') await assertUserExists(value);
      inv[f] = value;
      changed.push(f);
    }
  }

  const from = inv.status;
  const next = req.body.status;
  if (next && next !== from) {
    await assertTransition(inv, next);
    inv.status = next;
  }
  await inv.save();

  if (changed.length) {
    await activity.log(inv._id, 'Investigation updated', `Updated: ${changed.join(', ')}`, req.user._id, inv._id);
  }
  if (inv.status !== from) {
    if (inv.status === 'Closed') {
      await activity.log(inv._id, 'Investigation closed', 'Investigation was closed after verification', req.user._id, inv._id);
    } else {
      await activity.log(inv._id, 'Status changed', `Status changed from ${from} to ${inv.status}`, req.user._id, inv._id);
    }
  }
  res.json({ success: true, data: await populate(Investigation.findById(inv._id)) });
});

exports.remove = asyncHandler(async (req, res) => {
  const inv = await access.loadInvestigation(req.params.id);
  if (!access.isOwnerOrAdmin(inv.createdBy, req.user)) throw new ApiError(403, 'Only the creator or an admin can delete this investigation');
  // Cascade so no orphaned records are left behind.
  await Promise.all([
    Evidence.deleteMany({ investigationId: inv._id }),
    Hypothesis.deleteMany({ investigationId: inv._id }),
    Resolution.deleteMany({ investigationId: inv._id }),
    Activity.deleteMany({ investigationId: inv._id }),
  ]);
  await inv.deleteOne();
  res.json({ success: true, message: 'Investigation deleted' });
});

exports.timeline = asyncHandler(async (req, res) => {
  await access.loadInvestigation(req.params.id);
  const items = await Activity.find({ investigationId: req.params.id })
    .sort({ createdAt: -1, _id: -1 }).limit(300).populate('performedBy', 'name');
  res.json({ success: true, data: items });
});

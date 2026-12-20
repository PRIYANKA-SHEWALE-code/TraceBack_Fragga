const Investigation = require('../models/Investigation');
const Activity = require('../models/Activity');
const asyncHandler = require('../utils/asyncHandler');
const C = require('../utils/constants');

const countBy = async (field) => {
  const rows = await Investigation.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }]);
  return rows.map((r) => ({ name: r._id, count: r.count }));
};
// Make sure every enum value appears (with 0) so charts have stable categories.
const fill = (rows, names) => names.map((n) => ({ name: n, count: rows.find((r) => r.name === n)?.count || 0 }));

exports.stats = asyncHandler(async (req, res) => {
  const [byStatus, byPriority, recent] = await Promise.all([
    countBy('status'),
    countBy('priority'),
    Activity.find().sort({ createdAt: -1, _id: -1 }).limit(8)
      .populate('performedBy', 'name').populate('investigationId', 'title'),
  ]);
  const statusDist = fill(byStatus, C.STATUSES);
  const priorityDist = fill(byPriority, C.PRIORITIES);
  const n = (name) => statusDist.find((s) => s.name === name).count;
  res.json({
    success: true,
    data: {
      total: statusDist.reduce((a, s) => a + s.count, 0),
      // "open" = still active (not yet Resolved/Closed)
      open: n('Draft') + n('Investigating') + n('Root Cause Identified'),
      underInvestigation: n('Investigating'),
      resolved: n('Resolved') + n('Closed'),
      critical: priorityDist.find((p) => p.name === 'Critical').count,
      statusDistribution: statusDist,
      priorityDistribution: priorityDist,
      recentActivity: recent,
    },
  });
});

exports.analytics = asyncHandler(async (req, res) => {
  const since = new Date();
  since.setUTCDate(1);
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCMonth(since.getUTCMonth() - 11);

  const [byStatus, byPriority, byCategory, monthlyRows] = await Promise.all([
    countBy('status'), countBy('priority'), countBy('category'),
    Investigation.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } },
    ]),
  ]);

  const monthly = [];
  for (let i = 0; i < 12; i += 1) {
    const d = new Date(Date.UTC(since.getUTCFullYear(), since.getUTCMonth() + i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    monthly.push({ month: key, count: monthlyRows.find((r) => r._id === key)?.count || 0 });
  }
  res.json({
    success: true,
    data: {
      byStatus: fill(byStatus, C.STATUSES),
      byPriority: fill(byPriority, C.PRIORITIES),
      byCategory: fill(byCategory, C.CATEGORIES),
      monthly,
    },
  });
});

const Investigation = require('../models/Investigation');
const ApiError = require('../utils/ApiError');

const same = (a, b) => a && b && a.toString() === b.toString();
exports.isAdmin = (user) => user.role === 'Admin';

// Investigation creator, assignee or an admin may change an investigation.
exports.canManageInvestigation = (inv, user) =>
  user.role === 'Admin' || same(inv.createdBy, user._id) || same(inv.assignedTo, user._id);

// Evidence / hypotheses: the author or an admin.
exports.isOwnerOrAdmin = (ownerId, user) => user.role === 'Admin' || same(ownerId, user._id);

exports.loadInvestigation = async (id) => {
  const inv = await Investigation.findById(id);
  if (!inv) throw new ApiError(404, 'Investigation not found');
  return inv;
};

// Closed investigations are read-only.
exports.assertOpen = (inv) => {
  if (inv.status === 'Closed') throw new ApiError(409, 'This investigation is closed and can no longer be changed');
};

const Resolution = require('../models/Resolution');
const ApiError = require('../utils/ApiError');
const { TRANSITIONS } = require('../utils/constants');

// Enforces the workflow rules. Throws a meaningful 409/422 when a move is not allowed.
exports.assertTransition = async (inv, next) => {
  if (next === inv.status) return;
  const allowed = TRANSITIONS[inv.status] || [];
  if (!allowed.includes(next)) {
    const hint = allowed.length ? `Allowed next status: ${allowed.join(', ')}.` : 'This investigation is final.';
    throw new ApiError(409, `Invalid transition: ${inv.status} → ${next}. ${hint}`);
  }

  if (next === 'Root Cause Identified' && !inv.confirmedRootCause) {
    throw new ApiError(422, 'A confirmed hypothesis is required before moving to Root Cause Identified');
  }
  if (next === 'Resolved') {
    const res = await Resolution.findOne({ investigationId: inv._id });
    if (!res) throw new ApiError(422, 'A resolution record is required before the investigation can be Resolved');
  }
  if (next === 'Closed') {
    const res = await Resolution.findOne({ investigationId: inv._id });
    if (!res || !res.verificationSteps || !res.verificationOutcome) {
      throw new ApiError(422, 'Verification steps and outcome must be recorded before closing');
    }
    if (res.verificationOutcome === 'Failed') {
      throw new ApiError(422, 'Verification failed; update the resolution before closing');
    }
  }
};

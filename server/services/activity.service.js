const Activity = require('../models/Activity');

// Activities are only ever created here, by backend operations (never by the client).
exports.log = (investigationId, action, description, userId, relatedEntityId = null) =>
  Activity.create({ investigationId, action, description, performedBy: userId, relatedEntityId });

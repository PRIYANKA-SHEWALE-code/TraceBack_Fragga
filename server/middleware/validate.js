const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

// Runs after express-validator rules; turns failures into one consistent 400.
exports.validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
  next(new ApiError(400, 'Validation failed', details));
};

// Rejects malformed MongoDB ids before they reach the database.
exports.validateObjectId = (param = 'id') => (req, res, next) => {
  if (!/^[0-9a-fA-F]{24}$/.test(req.params[param] || '')) {
    return next(new ApiError(400, `Invalid ${param}: not a valid ObjectId`));
  }
  next();
};

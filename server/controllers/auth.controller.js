const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { jwtSecret, jwtExpiresIn } = require('../config/env');

const signToken = (user) => jwt.sign({ id: user._id }, jwtSecret, { expiresIn: jwtExpiresIn });

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email })) throw new ApiError(409, 'An account with this email already exists');

  // The very first account becomes Admin so the system can be administered; everyone else is a Member.
  const isFirst = (await User.countDocuments()) === 0;
  const user = await User.create({
    name, email, passwordHash: await User.hashPassword(password), role: isFirst ? 'Admin' : 'Member',
  });
  res.status(201).json({ success: true, data: { user, token: signToken(user) } });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for unknown email and wrong password, so emails cannot be probed.
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Invalid email or password');
  res.json({ success: true, data: { user, token: signToken(user) } });
});

exports.me = (req, res) => res.json({ success: true, data: { user: req.user } });

// Lightweight list used by the "assigned investigator" dropdown.
exports.listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select('name email role').sort('name');
  res.json({ success: true, data: users });
});

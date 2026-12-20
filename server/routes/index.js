const express = require('express');
const { protect } = require('../middleware/auth');
const dashboard = require('../controllers/dashboard.controller');
const { listUsers } = require('../controllers/auth.controller');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ success: true, status: 'ok', uptime: process.uptime() });
});

router.use('/auth', require('./auth.routes'));
router.use('/investigations', require('./investigation.routes'));
router.use('/evidence', require('./evidence.routes'));
router.use('/hypotheses', require('./hypothesis.routes'));
router.get('/dashboard/stats', protect, dashboard.stats);
router.get('/analytics', protect, dashboard.analytics);
router.get('/users', protect, listUsers);

module.exports = router;

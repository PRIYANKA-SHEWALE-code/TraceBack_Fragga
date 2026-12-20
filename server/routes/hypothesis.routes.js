const router = require('express').Router();
const ctrl = require('../controllers/hypothesis.controller');
const { protect } = require('../middleware/auth');
const { validate, validateObjectId } = require('../middleware/validate');
const v = require('../middleware/validators');

router.use(protect);
router.use('/:id', validateObjectId('id'));
router.route('/:id').put(v.updateHypothesis, validate, ctrl.update).delete(ctrl.remove);

module.exports = router;

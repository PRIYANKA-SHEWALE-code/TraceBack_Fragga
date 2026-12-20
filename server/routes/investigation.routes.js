const router = require('express').Router();
const inv = require('../controllers/investigation.controller');
const evidence = require('../controllers/evidence.controller');
const hypothesis = require('../controllers/hypothesis.controller');
const resolution = require('../controllers/resolution.controller');
const { protect } = require('../middleware/auth');
const { validate, validateObjectId } = require('../middleware/validate');
const v = require('../middleware/validators');

router.use(protect);

router.route('/')
  .get(v.listInvestigations, validate, inv.list)
  .post(v.createInvestigation, validate, inv.create);

router.use('/:id', validateObjectId('id'));

router.route('/:id')
  .get(inv.getOne)
  .put(v.updateInvestigation, validate, inv.update)
  .delete(inv.remove);

router.route('/:id/evidence')
  .get(evidence.list)
  .post(v.createEvidence, validate, evidence.create);

router.route('/:id/hypotheses')
  .get(hypothesis.list)
  .post(v.createHypothesis, validate, hypothesis.create);

router.get('/:id/timeline', inv.timeline);

router.route('/:id/resolution')
  .get(resolution.get)
  .post(v.resolution, validate, resolution.upsert);

module.exports = router;

const { body, query } = require('express-validator');
const C = require('../utils/constants');

const text = (field, max, label = field) =>
  body(field).isString().withMessage(`${label} is required`).trim().notEmpty().withMessage(`${label} is required`)
    .isLength({ max }).withMessage(`${label} must be at most ${max} characters`);
const optionalText = (field, max) => body(field).optional({ values: 'falsy' }).isString().trim().isLength({ max });
const oneOf = (field, list, required = true) => {
  const chain = body(field);
  return (required ? chain : chain.optional())
    .isIn(list).withMessage(`${field} must be one of: ${list.join(', ')}`);
};

exports.register = [
  text('name', 80, 'Name'),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').isString().isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/\d/).withMessage('Password must contain a number'),
];

exports.login = [
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

const investigationFields = (required) => {
  const t = (f, max) => (required ? text(f, max) : text(f, max).optional());
  return [
    t('title', 150), t('description', 5000), t('affectedService', 120),
    t('symptoms', 3000), t('expectedBehaviour', 3000), t('actualBehaviour', 3000),
    oneOf('category', C.CATEGORIES, required), oneOf('severity', C.SEVERITIES, required),
    oneOf('priority', C.PRIORITIES, required), oneOf('environment', C.ENVIRONMENTS, required),
    body('assignedTo').optional({ values: 'null' }).custom((v) => v === '' || /^[0-9a-fA-F]{24}$/.test(v))
      .withMessage('assignedTo must be a valid user id'),
  ];
};
exports.createInvestigation = investigationFields(true);
exports.updateInvestigation = [
  ...investigationFields(false),
  oneOf('status', C.STATUSES, false),
];

exports.listInvestigations = [
  query('status').optional().isIn(C.STATUSES).withMessage('Invalid status filter'),
  query('priority').optional().isIn(C.PRIORITIES).withMessage('Invalid priority filter'),
  query('category').optional().isIn(C.CATEGORIES).withMessage('Invalid category filter'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
];

const screenshot = body('screenshotUrl').optional({ values: 'falsy' })
  .isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage('screenshotUrl must be a valid http(s) URL');

exports.createEvidence = [text('title', 150), oneOf('type', C.EVIDENCE_TYPES), text('description', 20000), screenshot];
exports.updateEvidence = [
  text('title', 150).optional(), oneOf('type', C.EVIDENCE_TYPES, false),
  text('description', 20000).optional(), screenshot,
];

const linked = body('linkedEvidence').optional().isArray().withMessage('linkedEvidence must be an array')
  .bail().custom((arr) => arr.every((id) => /^[0-9a-fA-F]{24}$/.test(id))).withMessage('linkedEvidence must contain valid ids');
exports.createHypothesis = [text('title', 150), text('explanation', 5000), oneOf('status', C.HYPOTHESIS_STATUSES, false), linked];
exports.updateHypothesis = [
  text('title', 150).optional(), text('explanation', 5000).optional(),
  oneOf('status', C.HYPOTHESIS_STATUSES, false), linked,
];

exports.resolution = [
  text('rootCause', 3000, 'Root cause'), text('correctiveAction', 3000, 'Corrective action'),
  text('resolutionDescription', 5000, 'Resolution description'),
  optionalText('verificationSteps', 3000),
  body('verificationOutcome').optional({ values: 'falsy' }).isIn(C.VERIFICATION_OUTCOMES)
    .withMessage(`verificationOutcome must be one of: ${C.VERIFICATION_OUTCOMES.join(', ')}`),
];

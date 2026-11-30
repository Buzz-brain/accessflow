const { body, param, query } = require('express-validator');

const participantCode = (field = 'participantCode') =>
  body(field)
    .optional()
    .trim()
    .matches(/^[A-Za-z0-9_-]{2,50}$/)
    .withMessage('participantCode may only contain letters, numbers, hyphens and underscores');

const participantUserId = () =>
  body('participantUserId').optional().isMongoId().withMessage('participantUserId must be a valid identifier');

const evaluationSessionId = () =>
  body('evaluationSessionId').optional().isMongoId().withMessage('evaluationSessionId must be a valid identifier');

const startTask = [param('taskId').isMongoId().withMessage('taskId must be a valid identifier'), participantCode(), participantUserId(), evaluationSessionId()];

const completeTask = [
  param('taskId').isMongoId().withMessage('taskId must be a valid identifier'),
  body('taskEvaluationId').optional().isMongoId().withMessage('taskEvaluationId must be a valid identifier'),
  participantCode(),
  participantUserId(),
  evaluationSessionId(),
  body('outcome').optional().isIn(['success', 'failure', 'abandoned']).withMessage('outcome must be success, failure or abandoned'),
  body('isSuccessful')
    .custom((value, { req }) => req.body.outcome === 'abandoned' || typeof value === 'boolean')
    .withMessage('isSuccessful must be a boolean unless the attempt is abandoned'),
  body('errorCount').optional().isInt({ min: 0, max: 1000 }).withMessage('errorCount must be a non-negative integer'),
  body('assistanceRequired').optional().isBoolean().withMessage('assistanceRequired must be a boolean'),
  body('notes').optional().trim().isLength({ max: 1000 }).withMessage('notes must not exceed 1000 characters')
];

const sus = [
  participantCode(),
  participantUserId(),
  evaluationSessionId(),
  body('responses')
    .isArray({ min: 10, max: 10 })
    .withMessage('responses must contain exactly 10 answers'),
  body('responses.*').isInt({ min: 1, max: 5 }).withMessage('each SUS response must be an integer from 1 to 5')
];

const startSession = [
  body('participantUserId').isMongoId().withMessage('participantUserId must be a valid identifier'),
  participantCode(),
  body('notes').optional().trim().isLength({ max: 1000 }).withMessage('notes must not exceed 1000 characters')
];

const sessionDetail = [param('id').isMongoId().withMessage('id must be a valid evaluation session identifier')];

const completeSession = [
  param('id').isMongoId().withMessage('id must be a valid evaluation session identifier'),
  body('notes').optional().trim().isLength({ max: 1000 }).withMessage('notes must not exceed 1000 characters')
];

const listSessions = [
  query('participantCode')
    .optional()
    .matches(/^[A-Za-z0-9_-]{2,50}$/)
    .withMessage('participantCode is invalid'),
  query('participantUserId').optional().isMongoId().withMessage('participantUserId must be a valid identifier'),
  query('status').optional().isIn(['in_progress', 'completed']).withMessage('status must be in_progress or completed'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100')
];

const report = [
  query('from').optional().isISO8601().withMessage('from must be an ISO date'),
  query('to').optional().isISO8601().withMessage('to must be an ISO date'),
  query('participantCode')
    .optional()
    .matches(/^[A-Za-z0-9_-]{2,50}$/)
    .withMessage('participantCode is invalid')
];

const attemptDetail = [param('id').isMongoId().withMessage('id must be a valid task attempt identifier')];

const listAttempts = [
  ...report,
  query('taskId').optional().isMongoId().withMessage('taskId must be a valid identifier'),
  query('evaluationSessionId').optional().isMongoId().withMessage('evaluationSessionId must be a valid identifier'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100')
];

const listSus = [
  query('participantCode')
    .optional()
    .matches(/^[A-Za-z0-9_-]{2,50}$/)
    .withMessage('participantCode is invalid'),
  query('evaluationSessionId').optional().isMongoId().withMessage('evaluationSessionId must be a valid identifier'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100')
];

const exportData = [
  query('format').optional().isIn(['json', 'csv']).withMessage('format must be json or csv'),
  ...report
];

module.exports = {
  startTask,
  completeTask,
  sus,
  startSession,
  sessionDetail,
  completeSession,
  listSessions,
  report,
  attemptDetail,
  listAttempts,
  listSus,
  exportData
};

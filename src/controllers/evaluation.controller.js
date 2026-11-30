const evaluationService = require('../services/evaluation.service');
const reportService = require('../services/report.service');
const { sendSuccess } = require('../utils/response');

const tasks = async (req, res) => {
  const data = await evaluationService.getTasks();
  return sendSuccess(res, { message: 'Evaluation tasks retrieved', data });
};

const susQuestions = async (req, res) => {
  const data = await evaluationService.getSusQuestions();
  return sendSuccess(res, { message: 'SUS questions retrieved', data });
};

const startTask = async (req, res) => {
  const data = await evaluationService.startTask(req.user, req.params.taskId, req.body);
  return sendSuccess(res, { status: 201, message: 'Task attempt started', data });
};

const completeTask = async (req, res) => {
  const data = await evaluationService.completeTask(req.user, req.params.taskId, req.body);
  return sendSuccess(res, { message: 'Task attempt recorded', data });
};

const submitSus = async (req, res) => {
  const data = await evaluationService.submitSus(req.user, req.body);
  return sendSuccess(res, { status: 201, message: 'SUS response recorded', data });
};

const listSessions = async (req, res) => {
  const { items, meta } = await evaluationService.listSessionsForUser(req.user, req.query);
  return sendSuccess(res, { message: 'Evaluation sessions retrieved', data: items, meta });
};

const getSession = async (req, res) => {
  const data = await evaluationService.getSessionForUser(req.user, req.params.id);
  return sendSuccess(res, { message: 'Evaluation session retrieved', data });
};

const startSession = async (req, res) => {
  const data = await evaluationService.startSession(req.user, req.body);
  return sendSuccess(res, { status: 201, message: 'Evaluation session started', data });
};

const completeSession = async (req, res) => {
  const data = await evaluationService.completeSession(req.user, req.params.id, req.body);
  return sendSuccess(res, { message: 'Evaluation session completed', data });
};

const listAttempts = async (req, res) => {
  const data = await evaluationService.listAttemptsForUser(req.user);
  return sendSuccess(res, { message: 'Task attempts retrieved', data });
};

const listSus = async (req, res) => {
  const data = await evaluationService.listSusForUser(req.user);
  return sendSuccess(res, { message: 'SUS history retrieved', data });
};

const report = async (req, res) => {
  const data = await reportService.buildReport({
    from: req.query.from,
    to: req.query.to,
    participantCode: req.query.participantCode
  });
  return sendSuccess(res, { message: 'Evaluation report generated', data });
};

const attempt = async (req, res) => {
  const data = await evaluationService.getAttemptForUser(req.user, req.params.id);
  return sendSuccess(res, { message: 'Task attempt retrieved', data });
};

module.exports = {
  tasks,
  susQuestions,
  startTask,
  completeTask,
  submitSus,
  listSessions,
  getSession,
  startSession,
  completeSession,
  listAttempts,
  listSus,
  report,
  attempt
};

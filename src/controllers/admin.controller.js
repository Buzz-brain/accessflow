const mamService = require('../services/mam.service');
const masService = require('../services/mas.service');
const authService = require('../services/auth.service');
const reportService = require('../services/report.service');
const evaluationService = require('../services/evaluation.service');
const researchExportService = require('../services/research-export.service');
const { sendSuccess } = require('../utils/response');

const listDimensions = async (req, res) => {
  const data = await mamService.listDimensions({ activeOnly: false });
  return sendSuccess(res, { message: 'All accessibility dimensions retrieved', data });
};

const createDimension = async (req, res) => {
  const dimension = await mamService.createDimension(req.body);
  return sendSuccess(res, { status: 201, message: 'Accessibility dimension created', data: dimension.toClientObject() });
};

const updateDimension = async (req, res) => {
  const dimension = await mamService.updateDimension(req.params.code, req.body);
  return sendSuccess(res, { message: 'Accessibility dimension updated', data: dimension.toClientObject() });
};

const listCriteria = async (req, res) => {
  const data = await mamService.listCriteria();
  return sendSuccess(res, { message: 'All accessibility criteria retrieved', data });
};

const createCriterion = async (req, res) => {
  const criterion = await mamService.createCriterion(req.body);
  return sendSuccess(res, { status: 201, message: 'Accessibility criterion created', data: criterion.toClientObject() });
};

const updateCriterion = async (req, res) => {
  const criterion = await mamService.updateCriterion(req.params.code, req.body);
  return sendSuccess(res, { message: 'Accessibility criterion updated', data: criterion.toClientObject() });
};

const deactivateCriterion = async (req, res) => {
  const criterion = await mamService.deactivateCriterion(req.params.code);
  return sendSuccess(res, { message: 'Accessibility criterion deactivated', data: criterion.toClientObject() });
};

const updateWeights = async (req, res) => {
  const data = await mamService.updateWeights(req.body);
  return sendSuccess(res, { message: 'MAS dimension weights updated', data });
};

const assessments = async (req, res) => {
  const result = await masService.listAssessments({ status: req.query.status, page: 1, limit: 100 });
  return sendSuccess(res, {
    message: 'All MAS assessments retrieved',
    data: result.items.map((item) => item.toClientObject())
  });
};

const users = async (req, res) => {
  const data = await authService.listUsers();
  return sendSuccess(res, { message: 'Users retrieved', data });
};

const setUserActive = async (req, res) => {
  const data = await authService.setUserActive(req.params.id, req.body.isActive);
  return sendSuccess(res, { message: 'User status updated', data });
};

const evaluationReport = async (req, res) => {
  const data = await reportService.buildReport(req.query);
  return sendSuccess(res, { message: 'Evaluation report generated', data });
};

const tasks = async (req, res) => {
  const data = await evaluationService.getTasks();
  return sendSuccess(res, { message: 'Evaluation tasks retrieved', data });
};

const evaluationAttempt = async (req, res) => {
  const data = await evaluationService.getAttemptForAdmin(req.params.id);
  return sendSuccess(res, { message: 'Task attempt retrieved', data });
};

const evaluationAttempts = async (req, res) => {
  const result = await evaluationService.listAttemptsForAdmin(req.query);
  return sendSuccess(res, {
    message: 'Task attempts retrieved',
    data: result.items,
    meta: result.meta
  });
};

const researchParticipants = async (req, res) => {
  const data = await evaluationService.listParticipants();
  return sendSuccess(res, { message: 'Research participants retrieved', data });
};

const researchSessions = async (req, res) => {
  const result = await evaluationService.listSessionsForAdmin(req.query);
  return sendSuccess(res, {
    message: 'Evaluation sessions retrieved',
    data: result.items,
    meta: result.meta
  });
};

const researchSession = async (req, res) => {
  const data = await evaluationService.getSessionForAdmin(req.params.id);
  return sendSuccess(res, { message: 'Evaluation session retrieved', data });
};

const researchSus = async (req, res) => {
  const result = await evaluationService.listSusForAdmin(req.query);
  return sendSuccess(res, {
    message: 'SUS history retrieved',
    data: result.items,
    meta: result.meta
  });
};

const researchExport = async (req, res) => {
  const data = await researchExportService.buildExportData(req.query);
  const format = req.query.format === 'csv' ? 'csv' : 'json';

  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="accessflow-research-export.csv"');
    return res.status(200).send(researchExportService.toCsv(data));
  }

  return sendSuccess(res, { message: 'Research data exported', data });
};

module.exports = {
  listDimensions,
  createDimension,
  updateDimension,
  listCriteria,
  createCriterion,
  updateCriterion,
  deactivateCriterion,
  updateWeights,
  assessments,
  users,
  setUserActive,
  evaluationReport,
  tasks,
  evaluationAttempt,
  evaluationAttempts,
  researchParticipants,
  researchSessions,
  researchSession,
  researchSus,
  researchExport
};

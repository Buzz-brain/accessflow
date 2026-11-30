const { EvaluationTask, EvaluationSession, TaskEvaluation, SusSubmission, User } = require('../models');
const { SUS_QUESTIONS } = require('../constants');
const ApiError = require('../utils/ApiError');
const { calculateSusScore } = require('./sus.service');
const { getPagination, getPaginationMeta } = require('../utils/pagination');

const PARTICIPANT_CODE_PATTERN = /^[A-Za-z0-9_-]{2,50}$/;

const getTasks = async () => {
  const tasks = await EvaluationTask.find({ isActive: true }).sort({ createdAt: 1 });
  return tasks.map((task) => task.toClientObject());
};

const getSusQuestions = () => SUS_QUESTIONS.map((question, index) => ({ order: index + 1, text: question }));

const resolveParticipantCode = async (user, suppliedCode) => {
  const candidate = suppliedCode
    ? String(suppliedCode).trim()
    : user.researchParticipantCode || `P-${user._id.toString().slice(-8)}`;

  if (!PARTICIPANT_CODE_PATTERN.test(candidate)) {
    throw ApiError.badRequest('participantCode may only contain letters, numbers, hyphens and underscores', 'INVALID_PARTICIPANT_CODE');
  }

  if (user.researchParticipantCode) {
    if (user.researchParticipantCode !== candidate) {
      throw ApiError.conflict('This participant already uses a different research code', 'PARTICIPANT_CODE_MISMATCH', {
        expected: 'Use the participant code assigned to this account'
      });
    }
    return user.researchParticipantCode;
  }

  const collision = await User.exists({ researchParticipantCode: candidate, _id: { $ne: user._id } });
  if (collision) {
    throw ApiError.conflict('This participant code is already assigned to another account', 'PARTICIPANT_CODE_IN_USE');
  }

  try {
    await User.updateOne(
      { _id: user._id, researchParticipantCode: null },
      { $set: { researchParticipantCode: candidate } }
    );
  } catch (error) {
    if (error.code === 11000) {
      throw ApiError.conflict('This participant code is already assigned to another account', 'PARTICIPANT_CODE_IN_USE');
    }
    throw error;
  }

  const fresh = await User.findById(user._id);
  if (fresh.researchParticipantCode !== candidate) {
    throw ApiError.conflict('This participant already uses a different research code', 'PARTICIPANT_CODE_MISMATCH');
  }

  return candidate;
};

const resolveEvaluationActor = async (user, input = {}) => {
  const requestedUserId = input.participantUserId;
  if (!requestedUserId) return { participant: user, researcherId: user.role === 'admin' ? user._id : null };

  if (user.role !== 'admin') {
    throw ApiError.forbidden('Only an authorised researcher can record data for another participant', 'RESEARCHER_ROLE_REQUIRED');
  }

  const participant = await User.findOne({ _id: requestedUserId, role: 'user' });
  if (!participant || !participant.isActive) {
    throw ApiError.notFound('Participant not found or inactive');
  }

  return { participant, researcherId: user._id };
};

const resolveEvaluationSession = async (participant, researcherId, sessionId) => {
  if (!sessionId) return null;

  const session = await EvaluationSession.findById(sessionId);
  if (!session) throw ApiError.notFound('Evaluation session not found');
  if (session.participantUserId.toString() !== participant._id.toString()) {
    throw ApiError.notFound('Evaluation session not found');
  }
  if (researcherId && session.researcherUserId.toString() !== researcherId.toString()) {
    throw ApiError.forbidden('This evaluation session belongs to another researcher', 'SESSION_OWNER_MISMATCH');
  }
  if (session.status !== 'in_progress') {
    throw ApiError.conflict('Evaluation session is already completed', 'SESSION_COMPLETED');
  }

  return session;
};

const requireActiveTask = async (taskId) => {
  const task = await EvaluationTask.findOne({ _id: taskId, isActive: true });
  if (!task) throw ApiError.notFound('Evaluation task not found or inactive');
  return task;
};

const normalizeInput = (payload) => {
  if (typeof payload === 'string') return { participantCode: payload };
  if (!payload || typeof payload !== 'object') return {};
  return payload;
};

const startTask = async (user, taskId, payload) => {
  const input = normalizeInput(payload);
  await requireActiveTask(taskId);
  const { participant, researcherId } = await resolveEvaluationActor(user, input);
  const participantCode = await resolveParticipantCode(participant, input.participantCode);
  const session = await resolveEvaluationSession(participant, researcherId, input.evaluationSessionId);

  if (session) {
    const duplicate = await TaskEvaluation.findOne({
      evaluationSessionId: session._id,
      taskId,
      status: 'in_progress'
    });
    if (duplicate) {
      throw ApiError.conflict('This task is already in progress for the evaluation session', 'DUPLICATE_TASK_ATTEMPT');
    }
  }

  const record = await TaskEvaluation.create({
    participantCode,
    ownerUserId: participant._id,
    researcherUserId: researcherId,
    evaluationSessionId: session ? session._id : null,
    taskId,
    startedAt: new Date(),
    status: 'in_progress'
  });

  if (session) {
    session.taskAttemptIds.push(record._id);
    await session.save();
  }

  return record.toClientObject();
};

const completeTask = async (user, taskId, payload) => {
  const input = normalizeInput(payload);
  await requireActiveTask(taskId);
  const { participant, researcherId } = await resolveEvaluationActor(user, input);
  const participantCode = await resolveParticipantCode(participant, input.participantCode);
  const session = await resolveEvaluationSession(participant, researcherId, input.evaluationSessionId);

  const filter = {
    taskId,
    ownerUserId: participant._id,
    status: 'in_progress'
  };
  if (session) filter.evaluationSessionId = session._id;
  if (input.taskEvaluationId) filter._id = input.taskEvaluationId;
  else if (!session) filter.participantCode = participantCode;

  const record = await TaskEvaluation.findOne(filter).sort({ startedAt: -1 });
  if (!record) throw ApiError.notFound('No in-progress task attempt was found for this participant');

  const outcome = input.outcome || (input.isSuccessful === true ? 'success' : 'failure');
  const completedAt = new Date();
  record.completedAt = completedAt;
  record.completionTimeSeconds = Math.round(((completedAt - record.startedAt) / 1000) * 100) / 100;
  record.isSuccessful = outcome === 'abandoned' ? false : input.isSuccessful;
  record.outcome = outcome;
  record.errorCount = input.errorCount ?? 0;
  record.assistanceRequired = input.assistanceRequired ?? false;
  record.notes = input.notes || '';
  record.status = outcome === 'abandoned' ? 'abandoned' : 'completed';
  if (!record.researcherUserId && researcherId) record.researcherUserId = researcherId;
  await record.save();

  return record.toClientObject();
};

const submitSus = async (user, payload) => {
  const input = normalizeInput(payload);
  const { questionScores, totalSusScore } = calculateSusScore(input.responses);
  const { participant, researcherId } = await resolveEvaluationActor(user, input);
  const resolvedCode = await resolveParticipantCode(participant, input.participantCode);
  const session = await resolveEvaluationSession(participant, researcherId, input.evaluationSessionId);

  const duplicate = await SusSubmission.exists({ ownerUserId: participant._id });
  if (duplicate) {
    throw ApiError.conflict('A SUS response has already been recorded for this participant', 'DUPLICATE_SUS_SUBMISSION');
  }

  const submission = await SusSubmission.create({
    participantCode: resolvedCode,
    ownerUserId: participant._id,
    researcherUserId: researcherId,
    evaluationSessionId: session ? session._id : null,
    responses: input.responses,
    questionScores,
    totalSusScore,
    submittedAt: new Date()
  });

  if (session) {
    session.susSubmissionId = submission._id;
    await session.save();
  }

  return submission.toClientObject();
};

const listParticipants = async () => {
  const users = await User.find({ role: 'user' }).sort({ createdAt: -1 });
  return users.map((user) => ({
    id: user._id.toString(),
    participantCode: user.researchParticipantCode || `P-${user._id.toString().slice(-8)}`,
    hasAssignedCode: Boolean(user.researchParticipantCode),
    isActive: user.isActive
  }));
};

const startSession = async (researcher, input = {}) => {
  if (researcher.role !== 'admin') {
    throw ApiError.forbidden('Only an authorised researcher can start an evaluation session', 'RESEARCHER_ROLE_REQUIRED');
  }

  const participant = await User.findOne({ _id: input.participantUserId, role: 'user' });
  if (!participant || !participant.isActive) throw ApiError.notFound('Participant not found or inactive');

  const participantCode = await resolveParticipantCode(participant, input.participantCode);
  const session = await EvaluationSession.create({
    participantCode,
    participantUserId: participant._id,
    researcherUserId: researcher._id,
    startedAt: new Date(),
    notes: input.notes || ''
  });

  return session.toClientObject();
};

const completeSession = async (researcher, id, input = {}) => {
  const session = await EvaluationSession.findById(id);
  if (!session) throw ApiError.notFound('Evaluation session not found');
  if (researcher.role === 'admin' && session.researcherUserId.toString() !== researcher._id.toString()) {
    throw ApiError.forbidden('This evaluation session belongs to another researcher', 'SESSION_OWNER_MISMATCH');
  }
  if (session.status === 'completed') throw ApiError.conflict('Evaluation session is already completed', 'SESSION_COMPLETED');

  session.status = 'completed';
  session.completedAt = new Date();
  if (input.notes !== undefined) session.notes = input.notes;
  await session.save();
  return session.toClientObject();
};

const formatSessions = (items) => items.map((item) => item.toClientObject());

const listSessionsForAdmin = async (query = {}) => {
  const pagination = getPagination(query);
  const filter = {};
  if (query.participantCode) filter.participantCode = query.participantCode;
  if (query.participantUserId) filter.participantUserId = query.participantUserId;
  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    EvaluationSession.find(filter)
      .sort({ startedAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    EvaluationSession.countDocuments(filter)
  ]);

  return { items: formatSessions(items), meta: getPaginationMeta(pagination, total) };
};

const listSessionsForUser = async (user, query = {}) => {
  const pagination = getPagination(query);
  const filter = { participantUserId: user._id };
  if (query.status) filter.status = query.status;

  const [items, total] = await Promise.all([
    EvaluationSession.find(filter)
      .sort({ startedAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    EvaluationSession.countDocuments(filter)
  ]);

  return { items: formatSessions(items), meta: getPaginationMeta(pagination, total) };
};

const getSessionForUser = async (user, id) => {
  const session = await EvaluationSession.findOne({ _id: id, participantUserId: user._id });
  if (!session) throw ApiError.notFound('Evaluation session not found');
  return session.toClientObject();
};

const getSessionForAdmin = async (id) => {
  const session = await EvaluationSession.findById(id);
  if (!session) throw ApiError.notFound('Evaluation session not found');
  return session.toClientObject();
};

const listSusForUser = async (user, query = {}) => {
  const submissions = await SusSubmission.find({ ownerUserId: user._id }).sort({ submittedAt: -1 });
  return submissions.map((item) => item.toClientObject());
};

const listSusForAdmin = async (query = {}) => {
  const pagination = getPagination(query);
  const filter = {};
  if (query.participantCode) filter.participantCode = query.participantCode;
  if (query.evaluationSessionId) filter.evaluationSessionId = query.evaluationSessionId;

  const [items, total] = await Promise.all([
    SusSubmission.find(filter)
      .sort({ submittedAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    SusSubmission.countDocuments(filter)
  ]);

  return {
    items: items.map((item) => item.toClientObject()),
    meta: getPaginationMeta(pagination, total)
  };
};

const listAttemptsForUser = async (user) => {
  const attempts = await TaskEvaluation.find({ ownerUserId: user._id }).sort({ startedAt: -1 });
  return attempts.map((item) => item.toClientObject());
};

const getAttemptForUser = async (user, id) => {
  const record = await TaskEvaluation.findOne({ _id: id, ownerUserId: user._id });
  if (!record) throw ApiError.notFound('Task attempt not found');
  return record.toClientObject();
};

const getAttemptForAdmin = async (id) => {
  const record = await TaskEvaluation.findById(id);
  if (!record) throw ApiError.notFound('Task attempt not found');
  return record.toClientObject();
};

const listAttemptsForAdmin = async (query = {}) => {
  const pagination = getPagination(query);
  const filter = {};
  if (query.participantCode) filter.participantCode = query.participantCode;
  if (query.taskId) filter.taskId = query.taskId;
  if (query.evaluationSessionId) filter.evaluationSessionId = query.evaluationSessionId;

  const [items, total] = await Promise.all([
    TaskEvaluation.find(filter)
      .sort({ startedAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    TaskEvaluation.countDocuments(filter)
  ]);

  return {
    items: items.map((item) => item.toClientObject()),
    meta: getPaginationMeta(pagination, total)
  };
};

const getTaskMetricsFromRecords = (records) => {
  const totalAttempts = records.length;
  const successfulAttempts = records.filter((record) => record.isSuccessful === true).length;
  const unsuccessfulAttempts = records.filter((record) => record.isSuccessful === false).length;
  const timedRecords = records.filter(
    (record) => record.isSuccessful === true && Number.isFinite(record.completionTimeSeconds)
  );
  const totalTime = timedRecords.reduce((sum, record) => sum + record.completionTimeSeconds, 0);

  return {
    totalAttempts,
    successfulAttempts,
    unsuccessfulAttempts,
    taskSuccessRate: totalAttempts === 0 ? null : (successfulAttempts / totalAttempts) * 100,
    averageCompletionTimeSeconds: timedRecords.length === 0 ? null : totalTime / timedRecords.length,
    timedAttemptsIncluded: timedRecords.length
  };
};

module.exports = {
  getTasks,
  getSusQuestions,
  resolveParticipantCode,
  startTask,
  completeTask,
  submitSus,
  listParticipants,
  startSession,
  completeSession,
  listSessionsForAdmin,
  listSessionsForUser,
  getSessionForUser,
  getSessionForAdmin,
  listSusForUser,
  listSusForAdmin,
  listAttemptsForUser,
  getAttemptForUser,
  getAttemptForAdmin,
  listAttemptsForAdmin,
  getTaskMetricsFromRecords
};

const { MasAssessment, EvaluationSession, EvaluationTask, TaskEvaluation, SusSubmission } = require('../models');
const { parseDate } = require('../utils/pagination');
const { ASSESSMENT_STATUSES } = require('../constants');

const isoDate = (value) => (value ? new Date(value).toISOString() : '');

const serializeMas = (record) => ({
  recordType: 'masAssessment',
  participantCode: record.participantCode || '',
  assessmentName: record.assessmentName || '',
  assessedVersion: record.assessedVersion || '',
  overallMAS: record.overallMAS ?? null,
  isComplete: Boolean(record.isComplete),
  weightsUsed: record.weightsUsed || {},
  dimensionScores: (record.dimensionScores || []).map((item) => ({
    code: item.code,
    name: item.name,
    score: item.score ?? null,
    weight: item.weight
  })),
  completedAt: isoDate(record.completedAt)
});

const serializeSession = (record) => ({
  recordType: 'evaluationSession',
  participantCode: record.participantCode || '',
  status: record.status || '',
  startedAt: isoDate(record.startedAt),
  completedAt: isoDate(record.completedAt)
});

const serializeTask = (record, taskMap) => {
  const task = taskMap.get(record.taskId ? record.taskId.toString() : '');
  return {
    recordType: 'taskAttempt',
    participantCode: record.participantCode || '',
    taskCode: task ? task.taskCode : '',
    taskName: task ? task.taskName : '',
    outcome: record.outcome || '',
    isSuccessful: record.isSuccessful ?? null,
    completionTimeSeconds: record.completionTimeSeconds ?? null,
    errorCount: record.errorCount || 0,
    assistanceRequired: Boolean(record.assistanceRequired),
    startedAt: isoDate(record.startedAt),
    completedAt: isoDate(record.completedAt)
  };
};

const serializeSus = (record) => ({
  recordType: 'susSubmission',
  participantCode: record.participantCode || '',
  responses: record.responses || [],
  questionScores: record.questionScores || [],
  totalSusScore: record.totalSusScore,
  submittedAt: isoDate(record.submittedAt)
});

const buildExportData = async ({ from, to, participantCode } = {}) => {
  const fromDate = parseDate(from, 'from');
  const toDate = parseDate(to, 'to');

  const dateFilter = (field) => {
    const filter = {};
    if (participantCode) filter.participantCode = participantCode;
    if (fromDate || toDate) {
      filter[field] = {};
      if (fromDate) filter[field].$gte = fromDate;
      if (toDate) filter[field].$lte = toDate;
    }
    return filter;
  };

  const [masRecords, sessionRecords, taskRecords, susRecords, tasks] = await Promise.all([
    MasAssessment.find({
      assessmentStatus: ASSESSMENT_STATUSES.COMPLETED,
      ...dateFilter('completedAt')
    }).lean(),
    EvaluationSession.find(dateFilter('startedAt')).lean(),
    TaskEvaluation.find(dateFilter('startedAt')).lean(),
    SusSubmission.find(dateFilter('submittedAt')).lean(),
    EvaluationTask.find({}).lean()
  ]);

  const taskMap = new Map(tasks.map((task) => [task._id.toString(), task]));

  return {
    generatedAt: new Date().toISOString(),
    filters: {
      from: fromDate ? fromDate.toISOString() : null,
      to: toDate ? toDate.toISOString() : null,
      participantCode: participantCode || null
    },
    masAssessments: masRecords.map(serializeMas),
    sessions: sessionRecords.map(serializeSession),
    taskAttempts: taskRecords.map((record) => serializeTask(record, taskMap)),
    susSubmissions: susRecords.map(serializeSus)
  };
};

const csvCell = (value) => {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

const toCsv = (data) => {
  const records = [
    ...data.masAssessments,
    ...data.sessions,
    ...data.taskAttempts,
    ...data.susSubmissions
  ];
  const keys = Array.from(
    records.reduce((set, record) => {
      Object.keys(record).forEach((key) => set.add(key));
      return set;
    }, new Set())
  );

  return [
    keys.map(csvCell).join(','),
    ...records.map((record) => keys.map((key) => csvCell(record[key])).join(','))
  ].join('\r\n');
};

module.exports = { buildExportData, toCsv };

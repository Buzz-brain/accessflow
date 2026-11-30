import type { ApiSuccess } from '../../../types/api';
import type {
  Dimension,
  EvaluationReport,
  EvaluationSessionRecord,
  EvaluationTask,
  MasAssessment,
  ResearchExport,
  ResearchParticipant,
  SusQuestion,
  SusSubmission,
  TaskAttemptRecord
} from '../../../types/models';

type ResearchEndpoints = typeof import('../../../api/endpoints').endpoints;

export interface ResearchApiClient {
  get<T>(url: string, params?: Record<string, string | number | boolean | undefined>): Promise<ApiSuccess<T>>;
  post<T>(url: string, body?: unknown): Promise<ApiSuccess<T>>;
  getText(url: string): Promise<string>;
}

export interface ResearchDashboardData {
  report: EvaluationReport;
  latestMas: MasAssessment | null;
  participants: ResearchParticipant[];
  sessions: EvaluationSessionRecord[];
  attempts: TaskAttemptRecord[];
  sus: SusSubmission[];
}

export function normalizeListResponse<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && Array.isArray((value as { items?: unknown }).items)) {
    return (value as { items: T[] }).items;
  }
  throw new Error('The server returned an incomplete list response.');
}

export function createResearchService(client: ResearchApiClient, routes: ResearchEndpoints) {
  async function unwrap<T>(call: Promise<ApiSuccess<T>>): Promise<T> {
    const response = await call;
    if (response.data === undefined) throw new Error('The server returned an incomplete response.');
    return response.data;
  }

  async function unwrapList<T>(call: Promise<ApiSuccess<unknown>>): Promise<T[]> {
    return normalizeListResponse<T>(await unwrap(call));
  }

  const getResearchTasks = () => unwrapList<EvaluationTask>(client.get(routes.evaluation.tasks));

  const getSusQuestions = () => unwrapList<SusQuestion>(client.get(routes.evaluation.susQuestions));

  const getParticipantHistory = () => unwrapList<TaskAttemptRecord>(client.get(routes.evaluation.attempts));

  const getParticipantSusHistory = () => unwrapList<SusSubmission>(client.get(routes.evaluation.sus));

  const getParticipantSessions = () =>
    unwrapList<EvaluationSessionRecord>(client.get(routes.evaluation.sessions));

  const startTask = (taskId: string, input: Record<string, unknown>) =>
    unwrap(client.post<TaskAttemptRecord>(routes.evaluation.startTask(taskId), input));

  const completeTask = (taskId: string, input: Record<string, unknown>) =>
    unwrap(client.post<TaskAttemptRecord>(routes.evaluation.completeTask(taskId), input));

  const submitSus = (input: Record<string, unknown>) =>
    unwrap(client.post<SusSubmission>(routes.evaluation.sus, input));

  const startSession = (input: { participantUserId: string; participantCode?: string; notes?: string }) =>
    unwrap(client.post<EvaluationSessionRecord>(routes.evaluation.sessions, input));

  const completeSession = (id: string, notes: string) =>
    unwrap(client.post<EvaluationSessionRecord>(routes.evaluation.completeSession(id), { notes }));

  const getParticipants = () =>
    unwrapList<ResearchParticipant>(client.get(routes.research.participants));

  const getAdminSessions = () =>
    unwrapList<EvaluationSessionRecord>(client.get(routes.research.sessions));

  const getAdminSus = () => unwrapList<SusSubmission>(client.get(routes.research.sus));

  const getAdminAttempts = () =>
    unwrapList<TaskAttemptRecord>(client.get(routes.research.attempts));

  const getMasAssessments = () =>
    unwrapList<MasAssessment>(client.get(routes.research.assessmentList));

  const getMasAssessment = (id: string) =>
    unwrap(client.get<MasAssessment>(routes.research.assessment(id)));

  const getLatestMasAssessment = () =>
    unwrap(client.get<MasAssessment | null>(routes.research.latestAssessment));

  const createMasAssessment = (input: {
    assessmentName: string;
    assessedVersion: string;
    assessmentNotes?: string;
    evaluationSessionId?: string;
  }) => unwrap(client.post<MasAssessment>(routes.research.createAssessment, input));

  const saveMasScores = (
    id: string,
    scores: { criterionCode: string; score: number; evidence: string }[],
    assessmentNotes?: string
  ) => unwrap(client.post<MasAssessment>(routes.research.saveScores(id), { scores, assessmentNotes }));

  const completeMasAssessment = (id: string, assessmentNotes?: string) =>
    unwrap(client.post<MasAssessment>(routes.research.completeAssessment(id), { assessmentNotes }));

  const getReport = (params?: { participantCode?: string; from?: string; to?: string }) =>
    unwrap(client.get<EvaluationReport>(routes.evaluation.reports, params));

  const exportJson = () => unwrap(client.get<ResearchExport>(routes.research.export('json')));

  const exportCsv = () => client.getText(routes.research.export('csv'));

  const getMasDimensions = () => unwrapList<Dimension>(client.get(routes.mam.dimensions));

  const getMasCriteria = (dimensionCode?: Dimension['code']) =>
    unwrapList<{
      id: string;
      code: string;
      name: string;
      dimensionCode: Dimension['code'];
      description: string;
      assessmentInstructions: string;
      assessmentMethod: string;
      maximumScore: number;
      isActive: boolean;
    }>(client.get(routes.mam.criteria, dimensionCode ? { dimensionCode } : undefined));

  const getInProgressSessions = async () => (await getAdminSessions()).filter((session) => session.status === 'in_progress');

  const getDashboardData = async (): Promise<ResearchDashboardData> => {
    const [report, latestMas, participants, sessions, attempts, sus] = await Promise.all([
      getReport(),
      getLatestMasAssessment(),
      getParticipants(),
      getAdminSessions(),
      getAdminAttempts(),
      getAdminSus()
    ]);
    return { report, latestMas, participants, sessions, attempts, sus };
  };

  return {
    getResearchTasks,
    getSusQuestions,
    getParticipantHistory,
    getParticipantSusHistory,
    getParticipantSessions,
    startTask,
    completeTask,
    submitSus,
    startSession,
    completeSession,
    getParticipants,
    getAdminSessions,
    getAdminSus,
    getAdminAttempts,
    getMasAssessments,
    getMasAssessment,
    getLatestMasAssessment,
    createMasAssessment,
    saveMasScores,
    completeMasAssessment,
    getReport,
    exportJson,
    exportCsv,
    getMasDimensions,
    getMasCriteria,
    getInProgressSessions,
    getDashboardData
  };
}

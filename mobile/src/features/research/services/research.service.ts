import { api, apiGet, apiPost } from '@/src/api/client';
import { endpoints } from '@/src/api/endpoints';
import { createResearchService, normalizeListResponse } from './researchServiceCore';

const researchService = createResearchService(
  {
    get: apiGet,
    post: apiPost,
    getText: async (url: string) => {
      const response = await api.get<string>(url, { responseType: 'text' });
      return response.data;
    }
  },
  endpoints
);

export const {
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
} = researchService;

export { normalizeListResponse };

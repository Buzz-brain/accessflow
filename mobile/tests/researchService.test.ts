import assert from 'node:assert/strict';
import test from 'node:test';
import { endpoints } from '../src/api/endpoints.ts';
import { createResearchService, normalizeListResponse } from '../src/features/research/services/researchServiceCore.ts';
import type { ApiSuccess } from '../src/types/api.ts';

type Params = Record<string, string | number | boolean | undefined>;

const success = <T>(data: T): ApiSuccess<T> => ({ success: true, message: 'ok', data });

const session = (id: string, status: 'in_progress' | 'completed') => ({
  id,
  participantCode: 'P-001',
  status,
  startedAt: '2026-11-30T10:00:00.000Z'
});

test('normalizeListResponse accepts backend arrays and legacy item envelopes', () => {
  assert.deepEqual(normalizeListResponse([1, 2]), [1, 2]);
  assert.deepEqual(normalizeListResponse({ items: [3, 4] }), [3, 4]);
  assert.throws(() => normalizeListResponse(undefined), /incomplete list response/);
  assert.throws(() => normalizeListResponse({ other: [] }), /incomplete list response/);
});

test('research service parses real backend list response shapes', async () => {
  const calls: { url: string; params?: Params }[] = [];
  const client = {
    async get<T>(url: string, params?: Params) {
      calls.push({ url, params });
      const responses: Record<string, unknown> = {
        '/api/v1/admin/evaluation/sessions': [session('s1', 'in_progress'), session('s2', 'completed')],
        '/api/v1/admin/evaluation/sus': [{ id: 'sus1', totalSusScore: 80 }],
        '/api/v1/admin/evaluation/attempts': [{ id: 'attempt1', status: 'abandoned' }],
        '/api/v1/mas/assessments': [{ id: 'mas1', assessmentStatus: 'draft' }]
      };
      return success(responses[url] as T);
    },
    async post<T>() {
      return success({} as T);
    },
    async getText() {
      return 'recordType,participantCode';
    }
  };

  const service = createResearchService(client, endpoints);
  assert.deepEqual((await service.getAdminSessions()).map((item) => item.id), ['s1', 's2']);
  assert.equal((await service.getAdminSus()).length, 1);
  assert.equal((await service.getAdminAttempts()).length, 1);
  assert.equal((await service.getMasAssessments()).length, 1);
  assert.equal((await service.getInProgressSessions()).length, 1);
  assert.equal(calls.length, 5);
});

test('research service supports the legacy items envelope without regressions', async () => {
  const service = createResearchService({
    async get<T>() {
      return success({ items: [session('legacy', 'in_progress')] } as T);
    },
    async post<T>() {
      return success({} as T);
    },
    async getText() {
      return '';
    }
  }, endpoints);

  assert.deepEqual((await service.getAdminSessions()).map((item) => item.id), ['legacy']);
});

test('dashboard service data contains normalised arrays and report metrics', async () => {
  const report = {
    evaluationPeriod: { from: null, to: null, participantCode: null },
    mas: { overallMAS: 70.84, dimensionScores: [], assessedVersion: 'v1.0', completedAt: null, assessmentId: 'mas1' },
    taskMetrics: {
      totalAttempts: 1,
      successfulAttempts: 1,
      unsuccessfulAttempts: 0,
      taskSuccessRate: 100,
      averageCompletionTimeSeconds: 30,
      timedAttemptsIncluded: 1
    },
    taskBreakdown: [],
    sessions: { count: 1 },
    sus: { submissionCount: 1, averageScore: 80, scores: [80] },
    participants: { count: 1 }
  };
  const service = createResearchService({
    async get<T>(url: string) {
      if (url === '/api/v1/evaluation/reports') return success(report as T);
      if (url === '/api/v1/mas/results/latest') return success(null as T);
      if (url === '/api/v1/admin/evaluation/participants') return success([{ id: 'u1', participantCode: 'P-001' }] as T);
      if (url === '/api/v1/admin/evaluation/sessions') return success([session('s1', 'in_progress')] as T);
      if (url === '/api/v1/admin/evaluation/attempts') return success([{ id: 'a1' }] as T);
      if (url === '/api/v1/admin/evaluation/sus') return success([{ id: 'sus1' }] as T);
      throw new Error(`Unexpected URL: ${url}`);
    },
    async post<T>() {
      return success({} as T);
    },
    async getText() {
      return '';
    }
  }, endpoints);

  const data = await service.getDashboardData();
  assert.equal(data.report.mas.overallMAS, 70.84);
  assert.equal(data.participants.length, 1);
  assert.equal(data.sessions.length, 1);
  assert.equal(data.attempts.length, 1);
  assert.equal(data.sus.length, 1);
  assert.equal(data.latestMas, null);
});

test('research service rejects incomplete list responses', async () => {
  const service = createResearchService({
    async get<T>() {
      return success({} as T);
    },
    async post<T>() {
      return success({} as T);
    },
    async getText() {
      return '';
    }
  }, endpoints);

  await assert.rejects(() => service.getAdminSessions(), /incomplete list response/);
});

export const endpoints = {
  health: '/health',
  auth: {
    register: '/api/v1/auth/register',
    login: '/api/v1/auth/login',
    me: '/api/v1/auth/me',
    transactionPin: '/api/v1/auth/transaction-pin'
  },
  accounts: {
    me: '/api/v1/accounts/me',
    balance: '/api/v1/accounts/me/balance',
    lookupRecipient: (accountNumber: string) => `/api/v1/accounts/lookup/${accountNumber}`
  },
  transactions: {
    list: '/api/v1/transactions',
    detail: (id: string) => `/api/v1/transactions/${id}`,
    review: '/api/v1/transactions/transfer/review',
    confirm: (id: string) => `/api/v1/transactions/${id}/confirm`,
    cancel: (id: string) => `/api/v1/transactions/${id}/cancel`
  },
  accessibility: {
    preferences: '/api/v1/accessibility/preferences',
    reset: '/api/v1/accessibility/preferences/reset'
  },
  mam: {
    dimensions: '/api/v1/mam/dimensions',
    criteria: '/api/v1/mam/criteria',
    weights: '/api/v1/mam/weights'
  },
  evaluation: {
    tasks: '/api/v1/evaluation/tasks',
    attempts: '/api/v1/evaluation/attempts',
    attempt: (id: string) => `/api/v1/evaluation/attempts/${id}`,
    startTask: (taskId: string) => `/api/v1/evaluation/tasks/${taskId}/start`,
    completeTask: (taskId: string) => `/api/v1/evaluation/tasks/${taskId}/complete`,
    susQuestions: '/api/v1/evaluation/sus/questions',
    sus: '/api/v1/evaluation/sus',
    sessions: '/api/v1/evaluation/sessions',
    session: (id: string) => `/api/v1/evaluation/sessions/${id}`,
    completeSession: (id: string) => `/api/v1/evaluation/sessions/${id}/complete`,
    reports: '/api/v1/evaluation/reports'
  },
  research: {
    participants: '/api/v1/admin/evaluation/participants',
    sessions: '/api/v1/admin/evaluation/sessions',
    session: (id: string) => `/api/v1/admin/evaluation/sessions/${id}`,
    sus: '/api/v1/admin/evaluation/sus',
    attempts: '/api/v1/admin/evaluation/attempts',
    assessmentList: '/api/v1/mas/assessments',
    assessment: (id: string) => `/api/v1/mas/assessments/${id}`,
    createAssessment: '/api/v1/mas/assessments',
    saveScores: (id: string) => `/api/v1/mas/assessments/${id}/scores`,
    completeAssessment: (id: string) => `/api/v1/mas/assessments/${id}/complete`,
    latestAssessment: '/api/v1/mas/results/latest',
    export: (format: 'json' | 'csv') => `/api/v1/admin/evaluation/export?format=${format}`
  }
} as const;

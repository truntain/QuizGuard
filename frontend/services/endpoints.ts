/**
 * Danh mục tập trung toàn bộ REST API endpoints của QuizGuard (mục 17.1 Overview.md).
 * Dùng chung cho cả 4 thành viên để tránh hardcode sai đường dẫn.
 */
export const ENDPOINTS = {
  util: {
    health: '/health',
    time: '/time',
  },
  auth: {
    register: '/auth/register',
    login: '/auth/login',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    me: '/auth/me',
  },
  users: {
    me: '/users/me',
  },
  admin: {
    users: '/admin/users',
    userById: (id: number) => `/admin/users/${id}`,
    stats: '/admin/stats',
  },
  classes: {
    list: '/classes',
    byId: (id: number) => `/classes/${id}`,
    join: '/classes/join',
    removeMember: (classId: number, studentId: number) =>
      `/classes/${classId}/members/${studentId}`,
  },
  questions: {
    list: '/questions',
    byId: (id: number) => `/questions/${id}`,
  },
  ai: {
    jobs: '/ai/jobs',
    jobById: (id: number) => `/ai/jobs/${id}`,
    jobQuestions: (id: number) => `/ai/jobs/${id}/questions`,
    regenerateQuestion: (jobId: number, questionId: number) =>
      `/ai/jobs/${jobId}/questions/${questionId}/regenerate`,
    approve: (id: number) => `/ai/jobs/${id}/approve`,
  },
  exams: {
    list: '/exams',
    byId: (id: number) => `/exams/${id}`,
    duplicate: (id: number) => `/exams/${id}/duplicate`,
    random: '/exams/random',
  },
  rooms: {
    list: '/rooms',
    byId: (id: number) => `/rooms/${id}`,
    join: '/rooms/join',
    open: (id: number) => `/rooms/${id}/open`,
    close: (id: number) => `/rooms/${id}/close`,
    extend: (id: number) => `/rooms/${id}/extend`,
    publish: (id: number) => `/rooms/${id}/publish`,
    monitor: (id: number) => `/rooms/${id}/monitor`,
    results: (id: number) => `/rooms/${id}/results`,
    exportResults: (id: number) => `/rooms/${id}/results/export`,
    startAttempt: (id: number) => `/rooms/${id}/attempts`,
  },
  attempts: {
    byId: (id: number) => `/attempts/${id}`,
    saveAnswer: (id: number) => `/attempts/${id}/answers`,
    bulkSaveAnswers: (id: number) => `/attempts/${id}/answers/bulk`,
    reportViolation: (id: number) => `/attempts/${id}/violations`,
    submit: (id: number) => `/attempts/${id}/submit`,
    result: (id: number) => `/attempts/${id}/result`,
    unlock: (id: number) => `/attempts/${id}/unlock`,
    extend: (id: number) => `/attempts/${id}/extend`,
    forceSubmit: (id: number) => `/attempts/${id}/force-submit`,
    myHistory: '/me/attempts',
  },
} as const;

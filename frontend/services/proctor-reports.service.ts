import { api, apiGet, apiPost } from '@/lib/api';

export interface MonitorCheatLog {
  id: number;
  type: string;
  durationMs: number | null;
  questionIndex: number | null;
  severity: 'low' | 'medium' | 'high';
  occurredAt: string;
}

export interface MonitorStudent {
  attemptId: number;
  studentId: number;
  fullName: string;
  studentCode: string;
  status:
    | 'in_progress'
    | 'locked'
    | 'disconnected'
    | 'submitted'
    | 'auto_submitted'
    | 'graded';
  answeredCount: number;
  totalQuestions: number;
  violationCount: number;
  maxViolations: number;
  startedAt: string;
  deadline: string;
  submittedAt: string | null;
  logs: MonitorCheatLog[];
}

export interface RoomMonitorResponse {
  room: {
    id: number;
    title: string;
    pin: string;
    status: string;
    durationMinutes: number;
    openAt: string | null;
    closeAt: string | null;
    totalQuestions: number;
    maxViolations: number;
  };
  students: MonitorStudent[];
}

export interface RoomResultsResponse {
  room: {
    id: number;
    title: string;
    pin: string;
    status: string;
    resultVisibility: 'none' | 'score' | 'full';
    totalQuestions: number;
    createdAt: string;
  };
  stats: {
    totalSubmitted: number;
    average: number;
    median: number;
    stdDev: number;
    min: number;
    max: number;
    passRate: number;
    violatedAttemptsCount: number;
  };
  histogram: Array<{
    label: string;
    min: number;
    max: number;
    count: number;
  }>;
  questionStats: Array<{
    questionId: number;
    orderNumber: number;
    content: string;
    type: 'single' | 'multiple';
    difficulty: string;
    correctCount: number;
    totalAttempts: number;
    correctRate: number;
  }>;
  studentScores: Array<{
    attemptId: number;
    studentId: number;
    studentCode: string;
    fullName: string;
    score: number;
    correctCount: number;
    totalQuestions: number;
    durationSeconds: number;
    violationCount: number;
    status: string;
    submittedAt: string | null;
  }>;
}

export interface AttemptResultDetail {
  attemptId: number;
  roomId: number;
  roomTitle: string;
  student?: {
    id: number;
    fullName: string;
    studentCode: string;
  };
  status: string;
  startedAt?: string;
  submittedAt: string | null;
  violationCount: number;
  score?: number | null;
  correctCount?: number | null;
  totalQuestions: number;
  resultVisibility: 'none' | 'score' | 'full';
  message?: string;
  questions?: Array<{
    id: number;
    orderNumber: number;
    content: string;
    type: 'single' | 'multiple';
    points: number;
    explanation: string | null;
    imageUrl: string | null;
    selectedOptions: number[];
    isCorrect: boolean;
    pointsEarned: number;
    options: Array<{
      id: number;
      content: string;
      isCorrect: boolean;
    }>;
  }>;
}

export interface StudentAttemptHistoryItem {
  attemptId: number;
  roomId: number;
  roomTitle: string;
  pin: string;
  durationMinutes: number;
  status: string;
  startedAt: string;
  submittedAt: string | null;
  violationCount: number;
  totalQuestions: number;
  resultVisibility: 'none' | 'score' | 'full';
  score: number | null;
  correctCount: number | null;
}

export const proctorReportsService = {
  getRoomMonitor(roomId: number) {
    return apiGet<RoomMonitorResponse>(`/rooms/${roomId}/monitor`);
  },

  unlockAttempt(attemptId: number, reason?: string) {
    return apiPost<{ attemptId: number; roomId: number; status: string }>(
      `/attempts/${attemptId}/unlock`,
      { reason },
    );
  },

  extendAttempt(attemptId: number, extraMinutes: number) {
    return apiPost<{ attemptId: number; roomId: number; deadline: string }>(
      `/attempts/${attemptId}/extend`,
      { extraMinutes },
    );
  },

  forceSubmitAttempt(attemptId: number, reason?: string) {
    return apiPost<{
      attemptId: number;
      roomId: number;
      status: string;
      score: number | null;
    }>(`/attempts/${attemptId}/force-submit`, { reason });
  },

  extendRoom(roomId: number, extraMinutes: number) {
    return apiPost(`/rooms/${roomId}/extend`, { extraMinutes });
  },

  closeRoom(roomId: number) {
    return apiPost(`/rooms/${roomId}/close`, {});
  },

  getRoomResults(roomId: number) {
    return apiGet<RoomResultsResponse>(`/rooms/${roomId}/results`);
  },

  async downloadRoomResultsExcel(roomId: number) {
    const res = await api.get<Blob>(`/rooms/${roomId}/results/export`, {
      responseType: 'blob',
    });
    const disposition = res.headers['content-disposition'] as string | undefined;
    const match = disposition?.match(/filename="?([^"]+)"?/);
    const filename = match?.[1] ?? `QuizGuard_KetQua_Room_${roomId}.xlsx`;

    const url = window.URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },

  getAttemptResult(attemptId: number) {
    return apiGet<AttemptResultDetail>(`/attempts/${attemptId}/result`);
  },

  getMyAttempts() {
    return apiGet<StudentAttemptHistoryItem[]>('/me/attempts');
  },
};


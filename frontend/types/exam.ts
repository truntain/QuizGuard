export interface ProctorConfig {
  requireFullscreen: boolean;
  detectTab: boolean;
  blockCopy: boolean;
  blockShortcut: boolean;
  maxViolations: number;
  onExceed: 'log_only' | 'auto_submit' | 'lock';
}

export type RoomStatus =
  | 'draft'
  | 'scheduled'
  | 'open'
  | 'closed'
  | 'published'
  | 'cancelled';

export type AttemptStatus =
  | 'in_progress'
  | 'locked'
  | 'submitted'
  | 'auto_submitted'
  | 'graded';

export interface JoinRoomResponse {
  room: {
    id: number;
    title: string;
    status: RoomStatus;
    durationMinutes: number;
    openAt: string | null;
    closeAt: string | null;
    questionCount: number;
    proctorConfig: ProctorConfig;
    resultVisibility: 'none' | 'score' | 'full';
    teacherName: string;
    className: string | null;
  };
  existingAttempt: {
    id: number;
    status: AttemptStatus;
    deadline: string;
    submittedAt: string | null;
  } | null;
  serverNow: string;
}

export interface StudentQuestion {
  id: number;
  content: string;
  type: 'single' | 'multiple';
  difficulty: string;
  points: number;
  imageUrl: string | null;
  options: Array<{
    id: number;
    content: string;
  }>;
}

export interface AttemptSession {
  attemptId: number;
  roomId: number;
  roomTitle: string;
  status: AttemptStatus;
  serverNow: string;
  startedAt: string;
  deadline: string;
  violationCount: number;
  maxViolations: number;
  proctorConfig: ProctorConfig;
  questions: StudentQuestion[];
  answers: Record<string, number[]>;
}

export interface SubmitAttemptResponse {
  attemptId: number;
  status: AttemptStatus;
  submittedAt: string | null;
  totalQuestions: number;
  score?: number;
  correctCount?: number;
}

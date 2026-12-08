export interface SnapshotOption {
  id: number;
  content: string;
  isCorrect: boolean;
  orderIndex: number;
}

export interface SnapshotQuestion {
  id: number;
  content: string;
  type: 'single' | 'multiple';
  difficulty: string;
  points: number;
  orderIndex: number;
  explanation: string | null;
  imageUrl: string | null;
  options: SnapshotOption[];
}

export interface ExamSnapshot {
  examId: number;
  title: string;
  totalPoints: number;
  questions: SnapshotQuestion[];
}

export interface ProctorConfig {
  requireFullscreen: boolean;
  detectTab: boolean;
  blockCopy: boolean;
  blockShortcut: boolean;
  maxViolations: number;
  onExceed: 'log_only' | 'auto_submit' | 'lock';
}

export const DEFAULT_PROCTOR_CONFIG: ProctorConfig = {
  requireFullscreen: true,
  detectTab: true,
  blockCopy: true,
  blockShortcut: true,
  maxViolations: 3,
  onExceed: 'auto_submit',
};

import type { ProctorConfig, RoomStatus } from './exam';

export type ResultVisibility = 'none' | 'score' | 'full';

export interface RoomListItem {
  id: number;
  examId: number;
  classId: number | null;
  ownerId: number;
  title: string;
  pin: string;
  durationMinutes: number;
  openAt: string | null;
  closeAt: string | null;
  status: RoomStatus;
  proctorConfig: ProctorConfig;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  resultVisibility: ResultVisibility;
  createdAt: string;
  exam: {
    id: number;
    title: string;
  };
  class: {
    id: number;
    name: string;
    courseCode: string | null;
  } | null;
  _count: {
    attempts: number;
  };
}

export interface CreateRoomPayload {
  examId: number;
  classId?: number;
  title: string;
  durationMinutes: number;
  openAt?: string;
  closeAt?: string;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  resultVisibility?: ResultVisibility;
  proctorConfig?: Partial<ProctorConfig>;
}

export interface CloseRoomResponse {
  roomId: number;
  status: RoomStatus;
  autoSubmittedCount: number;
}

export interface ExtendRoomResponse {
  roomId: number;
  extraMinutes: number;
  newCloseAt: string | null;
  updatedAttempts: number;
}

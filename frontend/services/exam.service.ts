import { apiGet, apiPost, apiPut } from '@/lib/api';
import { ENDPOINTS } from '@/services/endpoints';
import { useAuthStore } from '@/store/auth-store';
import type { User } from '@/types';
import type {
  AttemptSession,
  JoinRoomResponse,
  SubmitAttemptResponse,
} from '@/types/exam';

export const examService = {
  async ensureAuthenticated(): Promise<boolean> {
    if (useAuthStore.getState().accessToken) {
      return true;
    }
    try {
      const data = await apiPost<{ user: User; accessToken: string }>(
        ENDPOINTS.auth.refresh,
      );
      useAuthStore.getState().setAuth(data.user, data.accessToken);
      return true;
    } catch {
      return false;
    }
  },

  async quickLogin(email: string, password: string): Promise<User> {
    const data = await apiPost<{ user: User; accessToken: string }>(
      ENDPOINTS.auth.login,
      { email, password },
    );
    useAuthStore.getState().setAuth(data.user, data.accessToken);
    return data.user;
  },

  async getServerTime(): Promise<string> {
    const data = await apiGet<{ serverNow: string }>(ENDPOINTS.util.time);
    return data.serverNow;
  },

  async joinRoomByPin(pin: string): Promise<JoinRoomResponse> {
    return apiPost<JoinRoomResponse>(ENDPOINTS.rooms.join, { pin });
  },

  async startOrResumeAttempt(roomId: number): Promise<AttemptSession> {
    return apiPost<AttemptSession>(ENDPOINTS.rooms.startAttempt(roomId));
  },

  async getAttempt(attemptId: number): Promise<AttemptSession> {
    return apiGet<AttemptSession>(ENDPOINTS.attempts.byId(attemptId));
  },

  async saveAnswer(
    attemptId: number,
    questionId: number,
    selectedOptions: number[],
  ) {
    return apiPut<{
      questionId: number;
      selectedOptions: number[];
      savedAt: string;
    }>(ENDPOINTS.attempts.saveAnswer(attemptId), {
      questionId,
      selectedOptions,
    });
  },

  async bulkSaveAnswers(
    attemptId: number,
    answers: Array<{ questionId: number; selectedOptions: number[] }>,
  ) {
    return apiPut<{ syncedCount: number; savedAt: string }>(
      ENDPOINTS.attempts.bulkSaveAnswers(attemptId),
      { answers },
    );
  },

  async submitAttempt(
    attemptId: number,
    reason: 'manual' | 'timeout' = 'manual',
  ): Promise<SubmitAttemptResponse> {
    return apiPost<SubmitAttemptResponse>(ENDPOINTS.attempts.submit(attemptId), {
      reason,
    });
  },
};

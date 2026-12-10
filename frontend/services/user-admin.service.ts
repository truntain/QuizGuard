import { apiGet, apiPatch, apiPut } from '@/lib/api';
import { ENDPOINTS } from '@/services/endpoints';
import type { User, UserRole, UserStatus } from '@/types';

export interface ProfileUser extends User {
  updatedAt?: string;
}

export interface UpdateProfilePayload {
  fullName?: string;
  studentCode?: string | null;
  avatarUrl?: string | null;
  currentPassword?: string;
  newPassword?: string;
}

export interface AdminUserListParams {
  role?: UserRole | '';
  status?: UserStatus | '';
  search?: string;
  page?: number;
  limit?: number;
}

export interface AdminUserListResponse {
  data: ProfileUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminStatsResponse {
  users: {
    total: number;
    byRole: Record<UserRole, number>;
    byStatus: Record<UserStatus, number>;
    pendingTeachers: number;
  };
  rooms: {
    total: number;
    open: number;
  };
  aiJobs: {
    total: number;
  };
  content: {
    questions: number;
    exams: number;
  };
}

export const userAdminService = {
  async getMyProfile(): Promise<ProfileUser> {
    return apiGet<ProfileUser>(ENDPOINTS.users.me);
  },

  async updateMyProfile(
    payload: UpdateProfilePayload,
  ): Promise<{ message: string; user: ProfileUser }> {
    return apiPut<{ message: string; user: ProfileUser }, UpdateProfilePayload>(
      ENDPOINTS.users.me,
      payload,
    );
  },

  async listAdminUsers(
    params: AdminUserListParams = {},
  ): Promise<AdminUserListResponse> {
    const cleanParams: Record<string, string | number> = {};
    if (params.role) cleanParams.role = params.role;
    if (params.status) cleanParams.status = params.status;
    if (params.search?.trim()) cleanParams.search = params.search.trim();
    if (params.page) cleanParams.page = params.page;
    if (params.limit) cleanParams.limit = params.limit;

    return apiGet<AdminUserListResponse>(ENDPOINTS.admin.users, {
      params: cleanParams,
    });
  },

  async updateAdminUser(
    id: number,
    payload: { status?: UserStatus; role?: UserRole },
  ): Promise<{ message: string; user: ProfileUser }> {
    return apiPatch<
      { message: string; user: ProfileUser },
      { status?: UserStatus; role?: UserRole }
    >(ENDPOINTS.admin.userById(id), payload);
  },

  async getAdminStats(): Promise<AdminStatsResponse> {
    return apiGet<AdminStatsResponse>(ENDPOINTS.admin.stats);
  },
};

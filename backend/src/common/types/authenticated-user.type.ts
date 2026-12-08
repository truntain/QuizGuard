import { UserRole, UserStatus } from '@prisma/client';

export interface AuthenticatedUser {
  id: number;
  email: string;
  fullName: string;
  studentCode: string | null;
  avatarUrl: string | null;
  role: UserRole;
  status: UserStatus;
}

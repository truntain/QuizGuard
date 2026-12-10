import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RoomStatus, UserRole, UserStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ListUsersQueryDto } from './dto/list-users-query.dto';
import { UpdateUserAdminDto } from './dto/update-user-admin.dto';

const ADMIN_USER_SELECT = {
  id: true,
  email: true,
  fullName: true,
  studentCode: true,
  avatarUrl: true,
  role: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async listUsers(query: ListUsersQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {};

    if (query.role) {
      where.role = query.role;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.search?.trim()) {
      const keyword = query.search.trim();
      where.OR = [
        { fullName: { contains: keyword, mode: 'insensitive' } },
        { email: { contains: keyword, mode: 'insensitive' } },
        { studentCode: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: ADMIN_USER_SELECT,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateUser(
    adminId: number,
    targetUserId: number,
    dto: UpdateUserAdminDto,
  ) {
    if (dto.status === undefined && dto.role === undefined) {
      throw new BadRequestException(
        'Vui lòng cung cấp ít nhất status hoặc role cần cập nhật',
      );
    }

    const existing = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true, status: true },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');
    }

    if (adminId === targetUserId) {
      if (dto.status === UserStatus.locked) {
        throw new BadRequestException(
          'Không thể tự khóa tài khoản quản trị viên đang đăng nhập',
        );
      }
      if (dto.role !== undefined && dto.role !== UserRole.admin) {
        throw new BadRequestException(
          'Không thể tự hạ quyền quản trị viên của chính mình',
        );
      }
    }

    const updateData: Prisma.UserUpdateInput = {};
    if (dto.status !== undefined) {
      updateData.status = dto.status;
    }
    if (dto.role !== undefined) {
      updateData.role = dto.role;
    }

    const updated = await this.prisma.user.update({
      where: { id: targetUserId },
      data: updateData,
      select: ADMIN_USER_SELECT,
    });

    // Thu hồi toàn bộ refresh token nếu tài khoản bị khóa
    if (dto.status === UserStatus.locked) {
      await this.prisma.refreshToken.updateMany({
        where: { userId: targetUserId, revoked: false },
        data: { revoked: true },
      });
    }

    return {
      message: 'Cập nhật tài khoản người dùng thành công',
      user: updated,
    };
  }

  async getStats() {
    const [
      usersByRoleRaw,
      usersByStatusRaw,
      pendingTeachers,
      totalRooms,
      openRooms,
      totalAiJobs,
      totalQuestions,
      totalExams,
    ] = await Promise.all([
      this.prisma.user.groupBy({
        by: ['role'],
        _count: { _all: true },
      }),
      this.prisma.user.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      this.prisma.user.count({
        where: { role: UserRole.teacher, status: UserStatus.pending },
      }),
      this.prisma.room.count(),
      this.prisma.room.count({ where: { status: RoomStatus.open } }),
      this.prisma.aiJob.count(),
      this.prisma.question.count(),
      this.prisma.exam.count(),
    ]);

    const usersByRole: Record<UserRole, number> = {
      student: 0,
      teacher: 0,
      admin: 0,
    };
    let totalUsers = 0;
    for (const row of usersByRoleRaw) {
      usersByRole[row.role] = row._count._all;
      totalUsers += row._count._all;
    }

    const usersByStatus: Record<UserStatus, number> = {
      active: 0,
      pending: 0,
      locked: 0,
    };
    for (const row of usersByStatusRaw) {
      usersByStatus[row.status] = row._count._all;
    }

    return {
      users: {
        total: totalUsers,
        byRole: usersByRole,
        byStatus: usersByStatus,
        pendingTeachers,
      },
      rooms: {
        total: totalRooms,
        open: openRooms,
      },
      aiJobs: {
        total: totalAiJobs,
      },
      content: {
        questions: totalQuestions,
        exams: totalExams,
      },
    };
  }
}

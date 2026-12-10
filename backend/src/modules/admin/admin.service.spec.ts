import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UserRole, UserStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AdminService } from './admin.service';

describe('AdminService', () => {
  let service: AdminService;
  let prisma: {
    user: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      count: jest.Mock;
      update: jest.Mock;
      groupBy: jest.Mock;
    };
    refreshToken: {
      updateMany: jest.Mock;
    };
    room: { count: jest.Mock };
    aiJob: { count: jest.Mock };
    question: { count: jest.Mock };
    exam: { count: jest.Mock };
  };

  beforeEach(() => {
    prisma = {
      user: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
        groupBy: jest.fn(),
      },
      refreshToken: {
        updateMany: jest.fn(),
      },
      room: { count: jest.fn() },
      aiJob: { count: jest.fn() },
      question: { count: jest.fn() },
      exam: { count: jest.fn() },
    };
    service = new AdminService(prisma as unknown as PrismaService);
  });

  it('listUsers filters and paginates users', async () => {
    prisma.user.findMany.mockResolvedValue([
      { id: 2, email: 'gv@hust.edu.vn', role: 'teacher', status: 'pending' },
    ]);
    prisma.user.count.mockResolvedValue(1);

    const res = await service.listUsers({
      role: UserRole.teacher,
      status: UserStatus.pending,
      search: 'gv',
      page: 1,
      limit: 10,
    });

    expect(res.data).toHaveLength(1);
    expect(res.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
    });
  });

  it('updateUser approves pending teacher to active', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 5,
      role: UserRole.teacher,
      status: UserStatus.pending,
    });
    prisma.user.update.mockResolvedValue({
      id: 5,
      email: 'newgv@hust.edu.vn',
      role: UserRole.teacher,
      status: UserStatus.active,
    });

    const res = await service.updateUser(1, 5, { status: UserStatus.active });
    expect(res.user.status).toBe(UserStatus.active);
    expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('updateUser revokes refresh tokens when locking a user', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 5,
      role: UserRole.student,
      status: UserStatus.active,
    });
    prisma.user.update.mockResolvedValue({
      id: 5,
      role: UserRole.student,
      status: UserStatus.locked,
    });

    await service.updateUser(1, 5, { status: UserStatus.locked });
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 5, revoked: false },
      data: { revoked: true },
    });
  });

  it('updateUser prevents admin from locking themselves', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      role: UserRole.admin,
      status: UserStatus.active,
    });

    await expect(
      service.updateUser(1, 1, { status: UserStatus.locked }),
    ).rejects.toThrow(BadRequestException);
  });

  it('updateUser throws NotFoundException for unknown user', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(
      service.updateUser(1, 999, { status: UserStatus.active }),
    ).rejects.toThrow(NotFoundException);
  });

  it('getStats aggregates users, rooms, aiJobs, and content counts', async () => {
    prisma.user.groupBy
      .mockResolvedValueOnce([
        { role: UserRole.student, _count: { _all: 10 } },
        { role: UserRole.teacher, _count: { _all: 3 } },
        { role: UserRole.admin, _count: { _all: 1 } },
      ])
      .mockResolvedValueOnce([
        { status: UserStatus.active, _count: { _all: 12 } },
        { status: UserStatus.pending, _count: { _all: 2 } },
      ]);
    prisma.user.count.mockResolvedValue(2);
    prisma.room.count.mockResolvedValueOnce(5).mockResolvedValueOnce(1);
    prisma.aiJob.count.mockResolvedValue(8);
    prisma.question.count.mockResolvedValue(42);
    prisma.exam.count.mockResolvedValue(6);

    const res = await service.getStats();
    expect(res.users.total).toBe(14);
    expect(res.users.pendingTeachers).toBe(2);
    expect(res.rooms).toEqual({ total: 5, open: 1 });
    expect(res.aiJobs.total).toBe(8);
  });
});

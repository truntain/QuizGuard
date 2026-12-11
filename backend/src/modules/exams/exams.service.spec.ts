import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma, RoomStatus, UserRole, UserStatus } from '@prisma/client';
import type { AuthenticatedUser } from '../../common';
import type { PrismaService } from '../../prisma/prisma.service';
import { ExamsService } from './exams.service';

describe('ExamsService', () => {
  const teacher: AuthenticatedUser = {
    id: 2,
    email: 'teacher@hust.edu.vn',
    fullName: 'TS. Nguyễn Văn Hùng',
    role: UserRole.teacher,
    status: UserStatus.active,
  };

  let service: ExamsService;
  let prisma: {
    question: { findMany: jest.Mock };
    exam: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    examQuestion: { deleteMany: jest.Mock; createMany: jest.Mock };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    prisma = {
      question: { findMany: jest.fn() },
      exam: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      examQuestion: { deleteMany: jest.fn(), createMany: jest.fn() },
      $transaction: jest.fn((fn: (tx: unknown) => Promise<unknown>) =>
        fn(prisma),
      ),
    };
    service = new ExamsService(prisma as unknown as PrismaService);
  });

  it('rejects duplicate questionIds when creating an exam', async () => {
    await expect(
      service.create(
        {
          title: 'Đề kiểm tra 1',
          items: [
            { questionId: 1, points: 5 },
            { questionId: 1, points: 5 },
          ],
        },
        teacher,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks update when exam is used by an open room (BR-10)', async () => {
    prisma.exam.findUnique.mockResolvedValue({
      id: 10,
      ownerId: teacher.id,
      totalPoints: new Prisma.Decimal(10),
      rooms: [{ id: 1, title: 'Phòng đang mở' }],
    });

    await expect(
      service.update(10, { title: 'Đổi tên' }, teacher),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks delete when exam has rooms attached', async () => {
    prisma.exam.findUnique.mockResolvedValue({
      id: 10,
      ownerId: teacher.id,
      rooms: [{ id: 1, status: RoomStatus.closed }],
    });

    await expect(service.remove(10, teacher)).rejects.toThrow(
      ConflictException,
    );
  });

  it('throws BadRequestException if bank lacks enough questions for random matrix', async () => {
    prisma.question.findMany.mockResolvedValue([{ id: 1 }]);

    await expect(
      service.createRandom(
        {
          title: 'Đề random',
          rules: [{ tag: 'REST-API', count: 5 }],
        },
        teacher,
      ),
    ).rejects.toThrow(BadRequestException);
  });
});

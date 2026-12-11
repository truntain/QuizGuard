import { NotFoundException } from '@nestjs/common';
import { UserRole, UserStatus } from '@prisma/client';
import type { AuthenticatedUser } from '../../common';
import type { PrismaService } from '../../prisma/prisma.service';
import { ClassesService } from './classes.service';

describe('ClassesService', () => {
  const teacher: AuthenticatedUser = {
    id: 2,
    email: 'teacher@hust.edu.vn',
    fullName: 'TS. Nguyễn Văn Hùng',
    role: UserRole.teacher,
    status: UserStatus.active,
  };
  const student: AuthenticatedUser = {
    id: 5,
    email: 'sv1@gmail.com',
    fullName: 'Trần Thị Mai',
    role: UserRole.student,
    status: UserStatus.active,
  };

  let service: ClassesService;
  let prisma: {
    class: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    classMember: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
      create: jest.Mock;
      delete: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      class: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      classMember: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
    };
    service = new ClassesService(prisma as unknown as PrismaService);
  });

  it('creates a class with an 8-character uppercase joinCode', async () => {
    prisma.class.findUnique.mockResolvedValue(null);
    prisma.class.create.mockImplementation(
      ({
        data,
      }: {
        data: { joinCode: string; name: string; teacherId: number };
      }) =>
        Promise.resolve({
          id: 1,
          ...data,
          courseCode: 'IT4409',
          semester: '2026.1',
          createdAt: new Date(),
          teacher: {
            id: teacher.id,
            fullName: teacher.fullName,
            email: teacher.email,
          },
        }),
    );

    const res = await service.create(
      { name: 'Công nghệ Web - 01', courseCode: 'IT4409', semester: '2026.1' },
      teacher,
    );

    expect(res.joinCode).toMatch(/^[A-Z2-9]{8}$/);
    expect(res.name).toBe('Công nghệ Web - 01');
  });

  it('throws NotFoundException when student enters invalid joinCode', async () => {
    prisma.class.findUnique.mockResolvedValue(null);

    await expect(
      service.joinByCode({ joinCode: 'INVALID1' }, student),
    ).rejects.toThrow(NotFoundException);
  });

  it('allows student to join class by joinCode', async () => {
    prisma.class.findUnique.mockResolvedValue({
      id: 1,
      name: 'IT4409-01',
      joinCode: 'ABCD2345',
      teacher: {
        id: teacher.id,
        fullName: teacher.fullName,
        email: teacher.email,
      },
    });
    prisma.classMember.findUnique.mockResolvedValue(null);
    prisma.classMember.create.mockResolvedValue({
      classId: 1,
      studentId: student.id,
    });

    const res = await service.joinByCode({ joinCode: 'abcd2345' }, student);
    expect(res.alreadyMember).toBe(false);
    expect(prisma.classMember.create).toHaveBeenCalledWith({
      data: { classId: 1, studentId: student.id },
    });
  });
});

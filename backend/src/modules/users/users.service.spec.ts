import { BadRequestException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    service = new UsersService(prisma as unknown as PrismaService);
  });

  it('getMe returns safe user profile', async () => {
    const mockUser = {
      id: 1,
      email: 'sv1@sis.hust.edu.vn',
      fullName: 'Trần Thị Mai',
      studentCode: '20235001',
      avatarUrl: null,
      role: 'student',
      status: 'active',
    };
    prisma.user.findUnique.mockResolvedValue(mockUser);

    const res = await service.getMe(1);
    expect(res).toEqual(mockUser);
  });

  it('getMe throws NotFoundException when user does not exist', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.getMe(999)).rejects.toThrow(NotFoundException);
  });

  it('updateMe updates profile fields and changes password when currentPassword matches', async () => {
    const oldHash = await bcrypt.hash('123456', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      passwordHash: oldHash,
    });
    prisma.user.update.mockResolvedValue({
      id: 1,
      email: 'sv1@sis.hust.edu.vn',
      fullName: 'Trần Thị Mai (Updated)',
      studentCode: '20235001',
      avatarUrl: 'https://example.com/a.png',
      role: 'student',
      status: 'active',
    });

    const res = await service.updateMe(1, {
      fullName: 'Trần Thị Mai (Updated)',
      avatarUrl: 'https://example.com/a.png',
      currentPassword: '123456',
      newPassword: 'newpassword123',
    });

    expect(res.user.fullName).toBe('Trần Thị Mai (Updated)');
    const calls = prisma.user.update.mock.calls as Array<
      [{ data: { passwordHash?: string } }]
    >;
    const updateCall = calls[0][0];
    expect(updateCall.data.passwordHash).toBeDefined();
    expect(
      await bcrypt.compare('newpassword123', updateCall.data.passwordHash!),
    ).toBe(true);
  });

  it('updateMe throws BadRequestException if currentPassword is wrong', async () => {
    const oldHash = await bcrypt.hash('123456', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      passwordHash: oldHash,
    });

    await expect(
      service.updateMe(1, {
        currentPassword: 'wrong-password',
        newPassword: 'newpassword123',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});

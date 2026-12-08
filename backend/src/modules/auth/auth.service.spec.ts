import {
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: { findUnique: jest.Mock; create: jest.Mock };
    refreshToken: {
      create: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
  };
  let jwtService: JwtService;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      refreshToken: {
        create: jest.fn().mockResolvedValue({ id: 1 }),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({ id: 1, revoked: true }),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };

    jwtService = new JwtService({});
    const configService = new ConfigService({
      JWT_ACCESS_SECRET: 'test-access-secret',
      JWT_REFRESH_SECRET: 'test-refresh-secret',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
    });

    service = new AuthService(
      prisma as unknown as PrismaService,
      jwtService,
      configService,
    );
  });

  it('registers a student as active and issues tokens', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 1,
      email: 'sv1@gmail.com',
      passwordHash: 'hashed',
      fullName: 'Trần Thị Mai',
      studentCode: '20235001',
      avatarUrl: null,
      role: UserRole.student,
      status: UserStatus.active,
    });

    const result = await service.register({
      fullName: 'Trần Thị Mai',
      email: 'SV1@gmail.com',
      password: 'password123',
      role: 'student',
      studentCode: '20235001',
    });

    expect(result.user.status).toBe(UserStatus.active);
    expect(result.accessToken).toBeDefined();
    expect(result.refreshToken).toBeDefined();
    expect(prisma.refreshToken.create).toHaveBeenCalledTimes(1);
  });

  it('registers a teacher as pending without issuing tokens (BR-12)', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 2,
      email: 'teacher@gmail.com',
      passwordHash: 'hashed',
      fullName: 'Nguyễn Văn Hùng',
      studentCode: null,
      avatarUrl: null,
      role: UserRole.teacher,
      status: UserStatus.pending,
    });

    const result = await service.register({
      fullName: 'Nguyễn Văn Hùng',
      email: 'teacher@gmail.com',
      password: 'password123',
      role: 'teacher',
    });

    expect(result.user.status).toBe(UserStatus.pending);
    expect(result.accessToken).toBeUndefined();
    expect(result.refreshToken).toBeUndefined();
  });

  it('rejects duplicate email with 409 ConflictException', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 1 });

    await expect(
      service.register({
        fullName: 'Test',
        email: 'sv1@gmail.com',
        password: 'password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects pending teacher login with 403 ForbiddenException', async () => {
    const hash = await bcrypt.hash('123456', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 2,
      email: 'pending@gmail.com',
      passwordHash: hash,
      fullName: 'Pending GV',
      studentCode: null,
      avatarUrl: null,
      role: UserRole.teacher,
      status: UserStatus.pending,
    });

    await expect(
      service.login({ email: 'pending@gmail.com', password: '123456' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects wrong password with 401 UnauthorizedException', async () => {
    const hash = await bcrypt.hash('123456', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      email: 'sv1@gmail.com',
      passwordHash: hash,
      role: UserRole.student,
      status: UserStatus.active,
    });

    await expect(
      service.login({ email: 'sv1@gmail.com', password: 'wrong' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('logs in active user, rotates refresh token, and revokes on logout', async () => {
    const hash = await bcrypt.hash('123456', 10);
    const activeUser = {
      id: 1,
      email: 'sv1@gmail.com',
      passwordHash: hash,
      fullName: 'Trần Thị Mai',
      studentCode: '20235001',
      avatarUrl: null,
      role: UserRole.student,
      status: UserStatus.active,
    };
    prisma.user.findUnique.mockResolvedValue(activeUser);

    const loginRes = await service.login({
      email: 'sv1@gmail.com',
      password: '123456',
    });
    expect(loginRes.accessToken).toBeDefined();
    expect(loginRes.refreshToken).toBeDefined();

    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 10,
      userId: activeUser.id,
      revoked: false,
      expiresAt: new Date(Date.now() + 60_000),
      user: activeUser,
    });

    const refreshRes = await service.refresh(loginRes.refreshToken);
    expect(refreshRes.accessToken).toBeDefined();
    expect(refreshRes.refreshToken).not.toBe(loginRes.refreshToken);
    expect(prisma.refreshToken.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { revoked: true },
    });

    const logoutRes = await service.logout(refreshRes.refreshToken);
    expect(logoutRes.message).toBe('Đăng xuất thành công');
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledTimes(1);
  });
});

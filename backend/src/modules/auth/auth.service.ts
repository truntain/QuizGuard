import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { User, UserRole, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID } from 'crypto';
import type { AuthenticatedUser } from '../../common/types/authenticated-user.type';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

export interface AuthTokensResult {
  user: AuthenticatedUser;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterResult {
  message: string;
  user: AuthenticatedUser;
  accessToken?: string;
  refreshToken?: string;
}

@Injectable()
export class AuthService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private readonly accessExpiresIn: string;
  private readonly refreshExpiresIn: string;
  private readonly refreshTtlMs = 7 * 24 * 60 * 60 * 1000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    this.accessSecret =
      this.configService.get<string>('JWT_ACCESS_SECRET') ??
      'quizguard-dev-access-secret-2026';
    this.refreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET') ??
      'quizguard-dev-refresh-secret-2026';
    this.accessExpiresIn =
      this.configService.get<string>('JWT_ACCESS_EXPIRES_IN') ?? '15m';
    this.refreshExpiresIn =
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d';
  }

  private toSafeUser(user: User): AuthenticatedUser {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      studentCode: user.studentCode,
      avatarUrl: user.avatarUrl,
      role: user.role,
      status: user.status,
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async issueTokens(user: User): Promise<AuthTokensResult> {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.accessSecret,
      expiresIn: this.accessExpiresIn as never,
    });

    const refreshToken = await this.jwtService.signAsync(
      { ...payload, jti: randomUUID() },
      {
        secret: this.refreshSecret,
        expiresIn: this.refreshExpiresIn as never,
      },
    );

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + this.refreshTtlMs),
      },
    });

    return {
      user: this.toSafeUser(user),
      accessToken,
      refreshToken,
    };
  }

  async register(dto: RegisterDto): Promise<RegisterResult> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existing) {
      throw new ConflictException('Email đã được sử dụng');
    }

    const role = dto.role ?? UserRole.student;
    // BR-12: Tài khoản giảng viên mới ở trạng thái pending chờ Admin duyệt
    const status =
      role === UserRole.teacher ? UserStatus.pending : UserStatus.active;

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        fullName: dto.fullName.trim(),
        studentCode:
          role === UserRole.student ? dto.studentCode?.trim() || null : null,
        role,
        status,
      },
    });

    if (status === UserStatus.pending) {
      return {
        message:
          'Đăng ký thành công. Tài khoản giảng viên đang chờ Admin phê duyệt.',
        user: this.toSafeUser(user),
      };
    }

    const tokens = await this.issueTokens(user);
    return {
      message: 'Đăng ký thành công',
      ...tokens,
    };
  }

  async login(dto: LoginDto): Promise<AuthTokensResult> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng');
    }

    if (user.status === UserStatus.pending) {
      throw new ForbiddenException(
        'Tài khoản giảng viên đang chờ Admin phê duyệt',
      );
    }

    if (user.status === UserStatus.locked) {
      throw new ForbiddenException('Tài khoản của bạn đã bị khóa');
    }

    return this.issueTokens(user);
  }

  async refresh(refreshToken?: string): Promise<AuthTokensResult> {
    if (!refreshToken) {
      throw new UnauthorizedException('Không tìm thấy refresh token');
    }

    let payload: { sub: number };
    try {
      payload = await this.jwtService.verifyAsync<{ sub: number }>(
        refreshToken,
        { secret: this.refreshSecret },
      );
    } catch {
      throw new UnauthorizedException(
        'Refresh token không hợp lệ hoặc đã hết hạn',
      );
    }

    const tokenHash = this.hashToken(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (
      !stored ||
      stored.revoked ||
      stored.expiresAt <= new Date() ||
      stored.userId !== payload.sub
    ) {
      throw new UnauthorizedException(
        'Refresh token đã bị thu hồi hoặc hết hạn',
      );
    }

    if (stored.user.status !== UserStatus.active) {
      throw new ForbiddenException('Tài khoản không ở trạng thái hoạt động');
    }

    // Rotate refresh token: thu hồi token cũ và cấp cặp token mới
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revoked: true },
    });

    return this.issueTokens(stored.user);
  }

  async logout(refreshToken?: string): Promise<{ message: string }> {
    if (refreshToken) {
      const tokenHash = this.hashToken(refreshToken);
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash, revoked: false },
        data: { revoked: true },
      });
    }

    return { message: 'Đăng xuất thành công' };
  }
}

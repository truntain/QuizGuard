import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

const SAFE_USER_SELECT = {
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
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_USER_SELECT,
    });

    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');
    }

    return user;
  }

  async updateMe(userId: number, dto: UpdateProfileDto) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');
    }

    const updateData: Prisma.UserUpdateInput = {};

    if (dto.fullName !== undefined) {
      const trimmed = dto.fullName.trim();
      if (trimmed.length < 2) {
        throw new BadRequestException('Họ tên tối thiểu 2 ký tự');
      }
      updateData.fullName = trimmed;
    }

    if (dto.studentCode !== undefined) {
      updateData.studentCode = dto.studentCode?.trim() || null;
    }

    if (dto.avatarUrl !== undefined) {
      updateData.avatarUrl = dto.avatarUrl?.trim() || null;
    }

    if (dto.newPassword !== undefined) {
      if (!dto.currentPassword) {
        throw new BadRequestException(
          'Vui lòng nhập mật khẩu hiện tại để đổi mật khẩu mới',
        );
      }

      const isValidPassword = await bcrypt.compare(
        dto.currentPassword,
        existing.passwordHash,
      );
      if (!isValidPassword) {
        throw new BadRequestException('Mật khẩu hiện tại không chính xác');
      }

      updateData.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: SAFE_USER_SELECT,
    });

    return {
      message: 'Cập nhật hồ sơ thành công',
      user: updated,
    };
  }
}

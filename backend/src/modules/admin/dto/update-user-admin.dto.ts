import { ApiProperty } from '@nestjs/swagger';
import { UserStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateUserAdminDto {
  @ApiProperty({
    enum: UserStatus,
    description:
      'Cập nhật trạng thái tài khoản: duyệt GV (active), khóa (locked) hoặc chờ duyệt (pending). Vai trò được cố định khi đăng ký.',
    example: UserStatus.active,
  })
  @IsEnum(UserStatus, {
    message: 'Trạng thái không hợp lệ (active, pending, locked)',
  })
  status: UserStatus;
}

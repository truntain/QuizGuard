import { ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole, UserStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';

export class UpdateUserAdminDto {
  @ApiPropertyOptional({
    enum: UserStatus,
    description: 'Duyệt GV (active), khóa (locked) hoặc chờ duyệt (pending)',
    example: UserStatus.active,
  })
  @IsOptional()
  @IsEnum(UserStatus, {
    message: 'Trạng thái không hợp lệ (active, pending, locked)',
  })
  status?: UserStatus;

  @ApiPropertyOptional({
    enum: UserRole,
    description: 'Đổi vai trò tài khoản',
    example: UserRole.teacher,
  })
  @IsOptional()
  @IsEnum(UserRole, {
    message: 'Vai trò không hợp lệ (student, teacher, admin)',
  })
  role?: UserRole;
}

import { ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole, UserStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class ListUsersQueryDto {
  @ApiPropertyOptional({ enum: UserRole, description: 'Lọc theo vai trò' })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Vai trò không hợp lệ (student, teacher, admin)' })
  role?: UserRole;

  @ApiPropertyOptional({ enum: UserStatus, description: 'Lọc theo trạng thái' })
  @IsOptional()
  @IsEnum(UserStatus, {
    message: 'Trạng thái không hợp lệ (active, pending, locked)',
  })
  status?: UserStatus;

  @ApiPropertyOptional({
    description: 'Tìm kiếm theo họ tên, email hoặc MSSV',
    example: 'hust',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Trần Thị Mai' })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Họ tên tối thiểu 2 ký tự' })
  @MaxLength(100, { message: 'Họ tên tối đa 100 ký tự' })
  fullName?: string;

  @ApiPropertyOptional({ type: String, example: '20235001', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(30, { message: 'Mã sinh viên tối đa 30 ký tự' })
  studentCode?: string | null;

  @ApiPropertyOptional({
    type: String,
    example: 'https://example.com/avatar.png',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'URL ảnh đại diện tối đa 500 ký tự' })
  avatarUrl?: string | null;

  @ApiPropertyOptional({
    description: 'Bắt buộc nhập khi muốn đổi mật khẩu',
    example: '123456',
  })
  @IsOptional()
  @IsString()
  currentPassword?: string;

  @ApiPropertyOptional({
    description: 'Mật khẩu mới (tối thiểu 6 ký tự)',
    example: '654321',
  })
  @IsOptional()
  @IsString()
  @MinLength(6, { message: 'Mật khẩu mới tối thiểu 6 ký tự' })
  @MaxLength(100, { message: 'Mật khẩu mới tối đa 100 ký tự' })
  newPassword?: string;
}

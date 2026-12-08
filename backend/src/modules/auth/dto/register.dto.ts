import { UserRole } from '@prisma/client';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty({ message: 'Họ tên không được để trống' })
  @MinLength(2, { message: 'Họ tên tối thiểu 2 ký tự' })
  @MaxLength(100, { message: 'Họ tên tối đa 100 ký tự' })
  fullName: string;

  @IsEmail({}, { message: 'Email không hợp lệ' })
  email: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu tối thiểu 6 ký tự' })
  @MaxLength(100, { message: 'Mật khẩu tối đa 100 ký tự' })
  password: string;

  @IsOptional()
  @IsIn([UserRole.student, UserRole.teacher], {
    message: 'Vai trò đăng ký chỉ được là student hoặc teacher',
  })
  role?: 'student' | 'teacher';

  @IsOptional()
  @IsString()
  @MaxLength(30, { message: 'Mã sinh viên tối đa 30 ký tự' })
  studentCode?: string;
}

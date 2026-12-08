import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ResultVisibility } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class ProctorConfigDto {
  @IsOptional()
  @IsBoolean()
  requireFullscreen?: boolean;

  @IsOptional()
  @IsBoolean()
  detectTab?: boolean;

  @IsOptional()
  @IsBoolean()
  blockCopy?: boolean;

  @IsOptional()
  @IsBoolean()
  blockShortcut?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  maxViolations?: number;

  @IsOptional()
  @IsIn(['log_only', 'auto_submit', 'lock'])
  onExceed?: 'log_only' | 'auto_submit' | 'lock';
}

export class CreateRoomDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  examId: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  classId?: number;

  @ApiProperty({ example: 'Kiểm tra 15 phút – Công nghệ Web' })
  @IsString()
  @IsNotEmpty({ message: 'Tên phòng thi không được để trống' })
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: 15 })
  @IsInt()
  @Min(1, { message: 'Thời lượng làm bài tối thiểu 1 phút' })
  @Max(300, { message: 'Thời lượng làm bài tối đa 300 phút' })
  durationMinutes: number;

  @IsOptional()
  @IsDateString()
  openAt?: string;

  @IsOptional()
  @IsDateString()
  closeAt?: string;

  @IsOptional()
  @IsBoolean()
  shuffleQuestions?: boolean;

  @IsOptional()
  @IsBoolean()
  shuffleOptions?: boolean;

  @IsOptional()
  @IsEnum(ResultVisibility)
  resultVisibility?: ResultVisibility;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProctorConfigDto)
  proctorConfig?: ProctorConfigDto;
}

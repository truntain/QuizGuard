import { ApiProperty } from '@nestjs/swagger';
import { ResultVisibility } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ProctorConfigDto } from './create-room.dto';

export class UpdateRoomDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(300)
  durationMinutes?: number;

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

export class ExtendRoomDto {
  @IsInt()
  @Min(1, { message: 'Số phút gia hạn tối thiểu là 1' })
  @Max(120, { message: 'Số phút gia hạn tối đa là 120' })
  extraMinutes: number;
}

export class JoinRoomDto {
  @ApiProperty({ example: '123456' })
  @IsString()
  @MaxLength(6)
  pin: string;
}

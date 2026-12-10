import { CheatType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class ViolationItemDto {
  @IsEnum(CheatType)
  type: CheatType;

  @IsOptional()
  @IsInt()
  @Min(0)
  durationMs?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  questionIndex?: number;

  @IsOptional()
  @IsNumber()
  at?: number;
}

export class ReportViolationDto {
  @ValidateIf((o: ReportViolationDto) => !o.violations)
  @IsEnum(CheatType)
  type?: CheatType;

  @IsOptional()
  @IsInt()
  @Min(0)
  durationMs?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  questionIndex?: number;

  @IsOptional()
  @IsNumber()
  at?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ViolationItemDto)
  violations?: ViolationItemDto[];
}

export class UnlockAttemptDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

export class ExtendAttemptDto {
  @IsInt()
  @Min(1)
  @Max(180)
  extraMinutes: number;
}

export class ForceSubmitDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

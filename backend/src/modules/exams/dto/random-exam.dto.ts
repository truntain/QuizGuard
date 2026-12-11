import { Difficulty } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class RandomExamRuleDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  tag?: string;

  @IsOptional()
  @IsEnum(Difficulty)
  difficulty?: Difficulty;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  count: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  @Max(100)
  pointsPerQuestion?: number;
}

export class RandomExamDto {
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề đề thi không được để trống' })
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Ma trận sinh đề phải có ít nhất 1 tiêu chí' })
  @ValidateNested({ each: true })
  @Type(() => RandomExamRuleDto)
  rules: RandomExamRuleDto[];
}

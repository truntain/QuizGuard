import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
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

export class ExamQuestionItemDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  questionId: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  @Max(100)
  points: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  orderIndex?: number;
}

export class CreateExamDto {
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề đề thi không được để trống' })
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Đề thi phải có ít nhất 1 câu hỏi' })
  @ValidateNested({ each: true })
  @Type(() => ExamQuestionItemDto)
  items: ExamQuestionItemDto[];
}

export class UpdateExamDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, { message: 'Đề thi phải có ít nhất 1 câu hỏi' })
  @ValidateNested({ each: true })
  @Type(() => ExamQuestionItemDto)
  items?: ExamQuestionItemDto[];
}

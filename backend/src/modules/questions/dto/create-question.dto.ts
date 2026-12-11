import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Difficulty, QuestionType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { QuestionOptionDto } from './question-option.dto';

export class CreateQuestionDto {
  @ApiProperty({
    example:
      'Phương thức HTTP nào có tính chất Idempotent nhưng KHÔNG an toàn (Safe)?',
  })
  @IsString()
  @IsNotEmpty({ message: 'Nội dung câu hỏi không được để trống' })
  @MaxLength(5000)
  content: string;

  @ApiPropertyOptional({ enum: QuestionType, default: QuestionType.single })
  @IsOptional()
  @IsEnum(QuestionType, {
    message: 'Loại câu hỏi chỉ được là single hoặc multiple',
  })
  type?: QuestionType = QuestionType.single;

  @ApiPropertyOptional({ enum: Difficulty, default: Difficulty.medium })
  @IsOptional()
  @IsEnum(Difficulty, { message: 'Độ khó chỉ được là easy, medium hoặc hard' })
  difficulty?: Difficulty = Difficulty.medium;

  @ApiPropertyOptional({
    type: String,
    example:
      'PUT và DELETE có tính Idempotent nhưng thay đổi trạng thái server.',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  explanation?: string | null;

  @ApiPropertyOptional({
    type: String,
    example: null,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  imageUrl?: string | null;

  @ApiProperty({
    type: [QuestionOptionDto],
    description: 'Danh sách từ 2 đến 6 phương án trả lời',
    example: [
      { content: 'GET', isCorrect: false, orderIndex: 0 },
      { content: 'PUT', isCorrect: true, orderIndex: 1 },
      { content: 'POST', isCorrect: false, orderIndex: 2 },
      { content: 'HEAD', isCorrect: false, orderIndex: 3 },
    ],
  })
  @IsArray()
  @ArrayMinSize(2, { message: 'Câu hỏi phải có tối thiểu 2 phương án' })
  @ArrayMaxSize(6, { message: 'Câu hỏi có tối đa 6 phương án' })
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  options: QuestionOptionDto[];

  @ApiPropertyOptional({
    type: [String],
    example: ['REST-API', 'HTTP'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

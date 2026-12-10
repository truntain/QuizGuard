import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class QuestionOptionDto {
  @ApiProperty({ example: 'Ngăn JavaScript đọc trộm token khi bị XSS' })
  @IsString()
  @IsNotEmpty({ message: 'Nội dung phương án không được để trống' })
  @MaxLength(1000)
  content: string;

  @ApiProperty({ example: true })
  @IsBoolean({ message: 'isCorrect phải là giá trị boolean (true/false)' })
  isCorrect: boolean;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  orderIndex?: number;
}

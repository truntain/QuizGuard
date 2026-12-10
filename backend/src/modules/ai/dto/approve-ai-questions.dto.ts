import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsInt, IsOptional } from 'class-validator';

export class ApproveAiQuestionsDto {
  @ApiPropertyOptional({
    type: [Number],
    description:
      'Danh sách ID câu hỏi nháp muốn duyệt vào ngân hàng. Bỏ trống để duyệt toàn bộ câu nháp của job.',
    example: [10, 11, 12],
  })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  questionIds?: number[];
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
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

export class AiPageInputDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  page: number;

  @ApiProperty({
    example:
      'REST API sử dụng các phương thức HTTP như GET, POST, PUT, DELETE. JWT Refresh Token nên lưu trong HttpOnly Cookie để chống XSS.',
  })
  @IsString()
  @IsNotEmpty()
  text: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  imageUrl?: string | null;

  @ApiPropertyOptional({
    type: String,
    description: 'Ảnh sơ đồ WebP/PNG dạng base64 (tùy chọn cho Multimodal)',
  })
  @IsOptional()
  @IsString()
  imageBase64?: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['page_1_scan'],
    description:
      'Danh sách mã ảnh đính kèm trong multipart/form-data (trùng tên file trong field images)',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];
}

export class CreateAiJobDto {
  @ApiPropertyOptional({
    description:
      'Chuỗi JSON chứa gói tri thức khi gửi bằng multipart/form-data kèm field images',
  })
  @IsOptional()
  @IsString()
  payload?: string;

  @ApiProperty({ example: 'lec_07_rest_api_jwt.pdf' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  fileName?: string;

  @ApiPropertyOptional({
    description: 'Văn bản dán trực tiếp (dùng khi không gửi mảng pages)',
    example:
      'REST API sử dụng giao thức HTTP. GET là phương thức an toàn và Idempotent. PUT là Idempotent nhưng không an toàn. JWT gồm 3 phần Header, Payload và Signature. Refresh Token nên lưu trong HttpOnly Cookie để tránh bị JavaScript đọc trộm khi xảy ra lỗ hổng XSS.',
  })
  @IsOptional()
  @IsString()
  text?: string;

  @ApiPropertyOptional({
    type: [AiPageInputDto],
    description: 'Danh sách nội dung đã tách theo từng trang từ trình duyệt',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AiPageInputDto)
  pages?: AiPageInputDto[];

  @ApiPropertyOptional({ default: 5, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  count?: number = 5;

  @ApiPropertyOptional({
    enum: ['easy', 'medium', 'hard', 'mixed'],
    default: 'mixed',
  })
  @IsOptional()
  @IsIn(['easy', 'medium', 'hard', 'mixed'])
  difficulty?: 'easy' | 'medium' | 'hard' | 'mixed' = 'mixed';

  @ApiPropertyOptional({
    enum: ['single', 'multiple', 'mixed'],
    default: 'single',
  })
  @IsOptional()
  @IsIn(['single', 'multiple', 'mixed'])
  questionType?: 'single' | 'multiple' | 'mixed' = 'single';

  @ApiPropertyOptional({ enum: ['vi', 'en'], default: 'vi' })
  @IsOptional()
  @IsIn(['vi', 'en'])
  language?: 'vi' | 'en' = 'vi';

  @ApiPropertyOptional({ type: [String], example: ['IT4409', 'REST-API'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}

import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { memoryStorage } from 'multer';
import {
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
  type AuthenticatedUser,
} from '../../common';
import { AiService, type UploadedImageFile } from './ai.service';
import { ApproveAiQuestionsDto } from './dto/approve-ai-questions.dto';
import { CreateAiJobDto } from './dto/create-ai-job.dto';

@ApiTags('AI Generator')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.teacher, UserRole.admin)
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('jobs')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiConsumes('multipart/form-data', 'application/json')
  @UseInterceptors(
    FilesInterceptor('images', 50, {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  @ApiOperation({
    summary:
      'Tạo phiên sinh câu hỏi AI từ gói tri thức (multipart/form-data hoặc JSON, trả 202 jobId)',
  })
  async createJob(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateAiJobDto,
    @UploadedFiles() files?: UploadedImageFile[],
  ) {
    let resolvedDto = dto;

    if (dto.payload) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(dto.payload);
      } catch {
        throw new BadRequestException(
          'Trường payload không phải JSON hợp lệ.',
        );
      }
      const instance = plainToInstance(CreateAiJobDto, parsed);
      const errors = await validate(instance, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });
      if (errors.length > 0) {
        const firstMsg =
          Object.values(errors[0].constraints ?? {})[0] ??
          'Dữ liệu gói tri thức không hợp lệ';
        throw new BadRequestException(firstMsg);
      }
      resolvedDto = instance;
    }

    if (!resolvedDto.fileName?.trim()) {
      throw new BadRequestException('Tên tài liệu (fileName) không được để trống');
    }

    return this.aiService.createJob(user.id, resolvedDto, files ?? []);
  }

  @Get('jobs/:id')
  @ApiOperation({ summary: 'Kiểm tra trạng thái & tiến độ phiên sinh AI' })
  getJobStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.aiService.getJobStatus(user.id, id);
  }

  @Get('jobs/:id/questions')
  @ApiOperation({ summary: 'Lấy danh sách câu hỏi nháp (draft) của phiên AI' })
  getJobQuestions(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.aiService.getJobQuestions(user.id, id);
  }

  @Post('jobs/:id/questions/:qid/regenerate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sinh lại riêng 1 câu hỏi nháp dựa trên đoạn văn bản nguồn',
  })
  regenerateQuestion(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Param('qid', ParseIntPipe) qid: number,
  ) {
    return this.aiService.regenerateQuestion(user.id, id, qid);
  }

  @Post('jobs/:id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Duyệt câu hỏi nháp (draft → approved) lưu vào Ngân hàng câu hỏi',
  })
  approveQuestions(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ApproveAiQuestionsDto,
  ) {
    return this.aiService.approveQuestions(user.id, id, dto);
  }
}

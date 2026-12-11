import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import {
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
  type AuthenticatedUser,
} from '../../common';
import { AiService } from './ai.service';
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
  @ApiOperation({
    summary:
      'Tạo phiên sinh câu hỏi AI từ văn bản/gói tri thức (trả 202 jobId)',
  })
  createJob(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateAiJobDto,
  ) {
    return this.aiService.createJob(user.id, dto);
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

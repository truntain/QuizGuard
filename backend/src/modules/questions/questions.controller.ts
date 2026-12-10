import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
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
import { CreateQuestionDto } from './dto/create-question.dto';
import { ListQuestionsQueryDto } from './dto/list-questions-query.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { QuestionsService } from './questions.service';

@ApiTags('Questions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.teacher, UserRole.admin)
@Controller('questions')
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Get()
  @ApiOperation({
    summary: 'Lấy danh sách câu hỏi của giảng viên (lọc & phân trang)',
  })
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListQuestionsQueryDto,
  ) {
    return this.questionsService.findAll(user.id, query);
  }

  @Post()
  @ApiOperation({ summary: 'Tạo mới 1 câu hỏi thủ công vào ngân hàng' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateQuestionDto,
  ) {
    return this.questionsService.create(user.id, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Xem chi tiết 1 câu hỏi kèm phương án & tags' })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.questionsService.findOne(user.id, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Cập nhật nội dung, phương án, độ khó hoặc tags' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateQuestionDto,
  ) {
    return this.questionsService.update(user.id, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa 1 câu hỏi khỏi ngân hàng' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.questionsService.remove(user.id, id);
  }
}

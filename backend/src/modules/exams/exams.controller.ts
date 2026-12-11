import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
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
import { CreateExamDto, UpdateExamDto } from './dto/exam.dto';
import { RandomExamDto } from './dto/random-exam.dto';
import { ExamsService } from './exams.service';

@ApiTags('Exams')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.teacher, UserRole.admin)
@Controller('exams')
export class ExamsController {
  constructor(private readonly examsService: ExamsService) {}

  @Get()
  @ApiOperation({ summary: 'Danh sách đề thi của giảng viên' })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.examsService.findAll(user);
  }

  @Post('random')
  @ApiOperation({ summary: 'Sinh đề thi ngẫu nhiên theo ma trận tag/độ khó' })
  createRandom(
    @Body() dto: RandomExamDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examsService.createRandom(dto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết đề thi kèm danh sách câu hỏi' })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examsService.findOne(id, user);
  }

  @Post()
  @ApiOperation({ summary: 'Tạo đề thi mới từ danh sách câu hỏi đã duyệt' })
  create(@Body() dto: CreateExamDto, @CurrentUser() user: AuthenticatedUser) {
    return this.examsService.create(dto, user);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Cập nhật đề thi (chặn nếu có phòng đang mở)' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateExamDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examsService.update(id, dto, user);
  }

  @Post(':id/duplicate')
  @ApiOperation({ summary: 'Nhân bản đề thi (copy toàn bộ câu hỏi & điểm)' })
  duplicate(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examsService.duplicate(id, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Xóa đề thi (chặn nếu đang gắn phòng thi)' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examsService.remove(id, user);
  }
}

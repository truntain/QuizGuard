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
import { ClassesService } from './classes.service';
import { CreateClassDto, JoinClassDto, UpdateClassDto } from './dto/class.dto';

@ApiTags('Classes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Get()
  @Roles(UserRole.student, UserRole.teacher, UserRole.admin)
  @ApiOperation({
    summary: 'Danh sách lớp học (GV: lớp sở hữu, SV: lớp đã tham gia)',
  })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.classesService.findAll(user);
  }

  @Post('join')
  @Roles(UserRole.student)
  @ApiOperation({ summary: 'Sinh viên nhập mã tham gia 8 ký tự để vào lớp' })
  joinByCode(
    @Body() dto: JoinClassDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.classesService.joinByCode(dto, user);
  }

  @Get(':id')
  @Roles(UserRole.student, UserRole.teacher, UserRole.admin)
  @ApiOperation({ summary: 'Chi tiết lớp học và danh sách thành viên' })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.classesService.findOne(id, user);
  }

  @Post()
  @Roles(UserRole.teacher, UserRole.admin)
  @ApiOperation({ summary: 'Giảng viên tạo lớp học mới (tự sinh mã 8 ký tự)' })
  create(@Body() dto: CreateClassDto, @CurrentUser() user: AuthenticatedUser) {
    return this.classesService.create(dto, user);
  }

  @Put(':id')
  @Roles(UserRole.teacher, UserRole.admin)
  @ApiOperation({ summary: 'Cập nhật thông tin lớp học' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateClassDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.classesService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(UserRole.teacher, UserRole.admin)
  @ApiOperation({ summary: 'Xóa lớp học' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.classesService.remove(id, user);
  }

  @Delete(':id/members/:studentId')
  @Roles(UserRole.teacher, UserRole.admin)
  @ApiOperation({ summary: 'Giảng viên xóa sinh viên khỏi lớp' })
  removeMember(
    @Param('id', ParseIntPipe) id: number,
    @Param('studentId', ParseIntPipe) studentId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.classesService.removeMember(id, studentId, user);
  }
}

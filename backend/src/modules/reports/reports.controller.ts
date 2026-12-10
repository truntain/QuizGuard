import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { Response } from 'express';
import {
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
  type AuthenticatedUser,
} from '../../common';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('rooms/:id/monitor')
  @Roles(UserRole.teacher, UserRole.admin)
  getRoomMonitor(
    @Param('id', ParseIntPipe) roomId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reportsService.getRoomMonitor(roomId, user);
  }

  @Get('rooms/:id/results')
  @Roles(UserRole.teacher, UserRole.admin)
  getRoomResults(
    @Param('id', ParseIntPipe) roomId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reportsService.getRoomResults(roomId, user);
  }

  @Get('rooms/:id/results/export')
  @Roles(UserRole.teacher, UserRole.admin)
  async exportRoomResults(
    @Param('id', ParseIntPipe) roomId: number,
    @CurrentUser() user: AuthenticatedUser,
    @Res() res: Response,
  ) {
    const { buffer, filename } =
      await this.reportsService.exportRoomResultsExcel(roomId, user);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  @Get('attempts/:id/result')
  @Roles(UserRole.student, UserRole.teacher, UserRole.admin)
  getAttemptResult(
    @Param('id', ParseIntPipe) attemptId: number,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.reportsService.getAttemptResult(attemptId, user);
  }

  @Get('me/attempts')
  @Roles(UserRole.student)
  getMyAttempts(@CurrentUser() student: AuthenticatedUser) {
    return this.reportsService.getMyAttempts(student);
  }
}

import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';
import {
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
  type AuthenticatedUser,
} from '../../common';
import { AttemptsService } from './attempts.service';
import {
  BulkSaveAnswersDto,
  SaveAnswerDto,
  SubmitAttemptDto,
} from './dto/attempt.dto';

@ApiTags('Attempts')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Post('rooms/:roomId/attempts')
  @Roles(UserRole.student)
  startOrResume(
    @Param('roomId', ParseIntPipe) roomId: number,
    @CurrentUser() student: AuthenticatedUser,
    @Req() req: Request,
  ) {
    return this.attemptsService.startOrResume(roomId, student, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('attempts/:id')
  @Roles(UserRole.student)
  getAttempt(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() student: AuthenticatedUser,
  ) {
    return this.attemptsService.getAttempt(id, student);
  }

  @Put('attempts/:id/answers')
  @Roles(UserRole.student)
  saveAnswer(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SaveAnswerDto,
    @CurrentUser() student: AuthenticatedUser,
  ) {
    return this.attemptsService.saveAnswer(id, dto, student);
  }

  @Put('attempts/:id/answers/bulk')
  @Roles(UserRole.student)
  bulkSaveAnswers(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: BulkSaveAnswersDto,
    @CurrentUser() student: AuthenticatedUser,
  ) {
    return this.attemptsService.bulkSaveAnswers(id, dto, student);
  }

  @Post('attempts/:id/submit')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.student)
  submitAttempt(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SubmitAttemptDto,
    @CurrentUser() student: AuthenticatedUser,
  ) {
    return this.attemptsService.submitAttempt(id, dto ?? {}, student);
  }
}

import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import {
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
  type AuthenticatedUser,
} from '../../common';
import {
  ExtendAttemptDto,
  ForceSubmitDto,
  ReportViolationDto,
  UnlockAttemptDto,
} from './dto/proctor.dto';
import { ProctorGateway } from './proctor.gateway';
import { ProctorService, type ViolationResult } from './proctor.service';

@ApiTags('Proctor')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProctorController {
  constructor(
    private readonly proctorService: ProctorService,
    private readonly proctorGateway: ProctorGateway,
  ) {}

  @Post('attempts/:id/violations')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.student)
  async reportViolations(
    @Param('id', ParseIntPipe) attemptId: number,
    @Body() dto: ReportViolationDto,
    @CurrentUser() student: AuthenticatedUser,
  ) {
    const items = dto.violations?.length
      ? dto.violations
      : dto.type
        ? [
            {
              type: dto.type,
              durationMs: dto.durationMs,
              questionIndex: dto.questionIndex,
              at: dto.at,
            },
          ]
        : [];

    if (items.length === 0) {
      throw new BadRequestException('Thiếu thông tin vi phạm cần ghi nhận');
    }

    let lastResult: ViolationResult | null = null;
    for (const item of items) {
      const res = await this.proctorService.recordViolation(
        attemptId,
        student.id,
        item,
      );
      this.proctorGateway.emitViolationSideEffects(res);
      lastResult = res;
    }

    return {
      processed: items.length,
      violationCount: lastResult?.violationCount ?? 0,
      maxViolations: lastResult?.maxViolations ?? 3,
      attemptStatus: lastResult?.attemptStatus,
    };
  }

  @Post('attempts/:id/unlock')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.teacher, UserRole.admin)
  async unlockAttempt(
    @Param('id', ParseIntPipe) attemptId: number,
    @Body() dto: UnlockAttemptDto,
    @CurrentUser() teacher: AuthenticatedUser,
  ) {
    const res = await this.proctorService.unlockAttempt(attemptId, teacher);
    this.proctorGateway.emitAttemptUnlocked(
      res.attemptId,
      res.roomId,
      dto?.reason,
    );
    return res;
  }

  @Post('attempts/:id/extend')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.teacher, UserRole.admin)
  async extendAttempt(
    @Param('id', ParseIntPipe) attemptId: number,
    @Body() dto: ExtendAttemptDto,
    @CurrentUser() teacher: AuthenticatedUser,
  ) {
    const res = await this.proctorService.extendAttempt(
      attemptId,
      teacher,
      dto.extraMinutes,
    );
    this.proctorGateway.emitAttemptExtended(res.attemptId, res.deadline);
    return res;
  }

  @Post('attempts/:id/force-submit')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.teacher, UserRole.admin)
  async forceSubmitAttempt(
    @Param('id', ParseIntPipe) attemptId: number,
    @Body() dto: ForceSubmitDto,
    @CurrentUser() teacher: AuthenticatedUser,
  ) {
    const res = await this.proctorService.forceSubmitAttempt(
      attemptId,
      teacher,
    );
    this.proctorGateway.emitAttemptForceSubmitted(
      res.attemptId,
      res.roomId,
      dto?.reason,
    );
    return res;
  }
}

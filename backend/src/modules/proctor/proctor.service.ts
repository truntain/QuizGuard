import {
  BadRequestException,
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AttemptStatus,
  CheatSeverity,
  CheatType,
  UserRole,
} from '@prisma/client';
import type { AuthenticatedUser } from '../../common';
import { PrismaService } from '../../prisma/prisma.service';
import { AttemptsService } from '../attempts/attempts.service';
import {
  DEFAULT_PROCTOR_CONFIG,
  type ProctorConfig,
} from '../rooms/types/room.types';
import type { ViolationItemDto } from './dto/proctor.dto';

export interface ViolationResult {
  deduplicated: boolean;
  attemptId: number;
  roomId: number;
  attemptStatus: AttemptStatus;
  violationCount: number;
  maxViolations: number;
  onExceed: ProctorConfig['onExceed'];
  actionTaken: 'none' | 'warning' | 'locked' | 'auto_submitted';
  student: {
    id: number;
    fullName: string;
    studentCode: string | null;
  };
  violation?: {
    id: number;
    type: CheatType;
    durationMs: number | null;
    questionIndex: number | null;
    severity: CheatSeverity;
    occurredAt: string;
  };
}

@Injectable()
export class ProctorService {
  /**
   * BR-06: Lưu timestamp gần nhất theo (attemptId, groupKey) để gộp sự kiện trùng trong 1 giây
   */
  private readonly recentEvents = new Map<string, number>();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => AttemptsService))
    private readonly attemptsService: AttemptsService,
  ) {}

  private getGroupKey(type: CheatType): string {
    if (type === CheatType.TAB_HIDDEN || type === CheatType.WINDOW_BLUR) {
      return 'FOCUS_LOSS';
    }
    return type;
  }

  private resolveSeverity(type: CheatType, durationMs?: number): CheatSeverity {
    if (
      (type === CheatType.TAB_HIDDEN || type === CheatType.WINDOW_BLUR) &&
      (durationMs ?? 0) > 10_000
    ) {
      return CheatSeverity.high;
    }
    if (type === CheatType.MULTI_SESSION) {
      return CheatSeverity.high;
    }
    if (type === CheatType.DISCONNECT) {
      return CheatSeverity.low;
    }
    return CheatSeverity.medium;
  }

  private parseProctorConfig(raw: unknown): ProctorConfig {
    if (!raw || typeof raw !== 'object') {
      return DEFAULT_PROCTOR_CONFIG;
    }
    return {
      ...DEFAULT_PROCTOR_CONFIG,
      ...(raw as Partial<ProctorConfig>),
    };
  }

  async verifyStudentAttempt(attemptId: number, userId: number) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        room: true,
        student: {
          select: { id: true, fullName: true, studentCode: true },
        },
      },
    });
    if (!attempt) {
      throw new NotFoundException('Không tìm thấy lượt làm bài');
    }
    if (attempt.studentId !== userId) {
      throw new ForbiddenException(
        'Bạn không có quyền truy cập lượt làm bài này',
      );
    }
    return attempt;
  }

  async verifyTeacherRoom(roomId: number, user: AuthenticatedUser) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
    });
    if (!room) {
      throw new NotFoundException('Không tìm thấy phòng thi');
    }
    if (user.role !== UserRole.admin && room.ownerId !== user.id) {
      throw new ForbiddenException('Bạn không có quyền giám sát phòng thi này');
    }
    return room;
  }

  async recordViolation(
    attemptId: number,
    userId: number,
    dto: ViolationItemDto,
  ): Promise<ViolationResult> {
    const attempt = await this.verifyStudentAttempt(attemptId, userId);
    const config = this.parseProctorConfig(attempt.room.proctorConfig);

    if (attempt.status !== AttemptStatus.in_progress) {
      return {
        deduplicated: true,
        attemptId: attempt.id,
        roomId: attempt.roomId,
        attemptStatus: attempt.status,
        violationCount: attempt.violationCount,
        maxViolations: config.maxViolations,
        onExceed: config.onExceed,
        actionTaken: 'none',
        student: attempt.student,
      };
    }

    // BR-06: Gộp sự kiện trùng trong cửa sổ 1 giây
    const now = Date.now();
    const dedupKey = `${attemptId}:${this.getGroupKey(dto.type)}`;
    const lastAt = this.recentEvents.get(dedupKey);
    if (lastAt && now - lastAt < 1000) {
      return {
        deduplicated: true,
        attemptId: attempt.id,
        roomId: attempt.roomId,
        attemptStatus: attempt.status,
        violationCount: attempt.violationCount,
        maxViolations: config.maxViolations,
        onExceed: config.onExceed,
        actionTaken: 'none',
        student: attempt.student,
      };
    }
    this.recentEvents.set(dedupKey, now);

    // Dọn bớt cache nếu quá lớn
    if (this.recentEvents.size > 5000) {
      for (const [key, ts] of this.recentEvents.entries()) {
        if (now - ts > 10_000) this.recentEvents.delete(key);
      }
    }

    const severity = this.resolveSeverity(dto.type, dto.durationMs);

    const [cheatLog, updatedAttempt] = await this.prisma.$transaction([
      this.prisma.cheatLog.create({
        data: {
          attemptId,
          type: dto.type,
          durationMs: dto.durationMs ?? null,
          questionIndex: dto.questionIndex ?? null,
          severity,
        },
      }),
      this.prisma.attempt.update({
        where: { id: attemptId },
        data: {
          violationCount: { increment: 1 },
        },
      }),
    ]);

    let finalStatus: AttemptStatus = updatedAttempt.status;
    let actionTaken: ViolationResult['actionTaken'] = 'warning';

    // BR-08: Kiểm tra vượt ngưỡng maxViolations
    if (updatedAttempt.violationCount >= config.maxViolations) {
      if (config.onExceed === 'lock') {
        const locked = await this.prisma.attempt.update({
          where: { id: attemptId },
          data: { status: AttemptStatus.locked },
        });
        finalStatus = locked.status;
        actionTaken = 'locked';
      } else if (config.onExceed === 'auto_submit') {
        const finalized = await this.attemptsService.gradeAndFinalizeAttempt(
          attemptId,
          'auto_submitted',
        );
        finalStatus = finalized.status;
        actionTaken = 'auto_submitted';
      }
    }

    return {
      deduplicated: false,
      attemptId: attempt.id,
      roomId: attempt.roomId,
      attemptStatus: finalStatus,
      violationCount: updatedAttempt.violationCount,
      maxViolations: config.maxViolations,
      onExceed: config.onExceed,
      actionTaken,
      student: attempt.student,
      violation: {
        id: cheatLog.id,
        type: cheatLog.type,
        durationMs: cheatLog.durationMs,
        questionIndex: cheatLog.questionIndex,
        severity: cheatLog.severity,
        occurredAt: cheatLog.occurredAt.toISOString(),
      },
    };
  }

  async unlockAttempt(attemptId: number, teacher: AuthenticatedUser) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { room: true },
    });
    if (!attempt) {
      throw new NotFoundException('Không tìm thấy lượt làm bài');
    }
    if (
      teacher.role !== UserRole.admin &&
      attempt.room.ownerId !== teacher.id
    ) {
      throw new ForbiddenException('Bạn không có quyền mở khóa bài thi này');
    }
    if (attempt.status !== AttemptStatus.locked) {
      throw new BadRequestException('Bài thi hiện không ở trạng thái bị khóa');
    }

    const updated = await this.prisma.attempt.update({
      where: { id: attemptId },
      data: { status: AttemptStatus.in_progress },
    });

    return {
      attemptId: updated.id,
      roomId: updated.roomId,
      status: updated.status,
    };
  }

  async extendAttempt(
    attemptId: number,
    teacher: AuthenticatedUser,
    extraMinutes: number,
  ) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { room: true },
    });
    if (!attempt) {
      throw new NotFoundException('Không tìm thấy lượt làm bài');
    }
    if (
      teacher.role !== UserRole.admin &&
      attempt.room.ownerId !== teacher.id
    ) {
      throw new ForbiddenException('Bạn không có quyền gia hạn bài thi này');
    }
    if (
      attempt.status !== AttemptStatus.in_progress &&
      attempt.status !== AttemptStatus.locked
    ) {
      throw new BadRequestException('Bài thi đã kết thúc, không thể gia hạn');
    }

    const newDeadline = new Date(
      attempt.deadline.getTime() + extraMinutes * 60_000,
    );
    const updated = await this.prisma.attempt.update({
      where: { id: attemptId },
      data: { deadline: newDeadline },
    });

    return {
      attemptId: updated.id,
      roomId: updated.roomId,
      deadline: updated.deadline.toISOString(),
    };
  }

  async forceSubmitAttempt(attemptId: number, teacher: AuthenticatedUser) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { room: true },
    });
    if (!attempt) {
      throw new NotFoundException('Không tìm thấy lượt làm bài');
    }
    if (
      teacher.role !== UserRole.admin &&
      attempt.room.ownerId !== teacher.id
    ) {
      throw new ForbiddenException('Bạn không có quyền buộc nộp bài thi này');
    }

    const finalized = await this.attemptsService.gradeAndFinalizeAttempt(
      attemptId,
      'auto_submitted',
    );

    return {
      attemptId: finalized.id,
      roomId: attempt.roomId,
      status: finalized.status,
      score: finalized.score ? Number(finalized.score) : null,
    };
  }
}

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  AttemptStatus,
  Prisma,
  ResultVisibility,
  RoomStatus,
  UserRole,
} from '@prisma/client';
import { randomInt } from 'crypto';
import type { AuthenticatedUser } from '../../common';
import { PrismaService } from '../../prisma/prisma.service';
import { ProctorGateway } from '../proctor/proctor.gateway';
import type { ExamSnapshot, ProctorConfig } from '../rooms/types/room.types';
import {
  BulkSaveAnswersDto,
  SaveAnswerDto,
  SubmitAttemptDto,
} from './dto/attempt.dto';
import { shuffleWithSeed } from './utils/shuffle.util';

const GRACE_PERIOD_MS = 5_000; // BR-04: 5 giây ân hạn độ trễ mạng

export interface StudentQuestionView {
  id: number;
  content: string;
  type: 'single' | 'multiple';
  difficulty: string;
  points: number;
  imageUrl: string | null;
  options: Array<{ id: number; content: string }>;
}

@Injectable()
export class AttemptsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional()
    @Inject(forwardRef(() => ProctorGateway))
    private readonly proctorGateway?: ProctorGateway,
  ) {}

  /**
   * NFR-05: Tuyệt đối KHÔNG trả về isCorrect hay explanation xuống client khi đang thi
   */
  private buildStudentQuestions(
    snapshot: ExamSnapshot,
    shuffleQuestions: boolean,
    shuffleOptions: boolean,
    shuffleSeed: number,
  ): StudentQuestionView[] {
    const orderedQuestions = shuffleQuestions
      ? shuffleWithSeed(snapshot.questions, shuffleSeed)
      : [...snapshot.questions].sort((a, b) => a.orderIndex - b.orderIndex);

    return orderedQuestions.map((q) => {
      const orderedOptions = shuffleOptions
        ? shuffleWithSeed(q.options, shuffleSeed ^ (q.id * 2654435761))
        : [...q.options].sort((a, b) => a.orderIndex - b.orderIndex);

      return {
        id: q.id,
        content: q.content,
        type: q.type,
        difficulty: q.difficulty,
        points: q.points,
        imageUrl: q.imageUrl,
        options: orderedOptions.map((opt) => ({
          id: opt.id,
          content: opt.content,
        })),
      };
    });
  }

  private formatAttemptSession(
    attempt: {
      id: number;
      roomId: number;
      status: AttemptStatus;
      startedAt: Date;
      deadline: Date;
      violationCount: number;
      shuffleSeed: number;
      answers: Array<{ questionId: number; selectedOptions: Prisma.JsonValue }>;
    },
    room: {
      title: string;
      examSnapshot: Prisma.JsonValue;
      proctorConfig: Prisma.JsonValue;
      shuffleQuestions: boolean;
      shuffleOptions: boolean;
    },
  ) {
    const snapshot = room.examSnapshot as unknown as ExamSnapshot;
    const proctorConfig = room.proctorConfig as unknown as ProctorConfig;

    const answersMap: Record<string, number[]> = {};
    for (const ans of attempt.answers) {
      answersMap[String(ans.questionId)] = Array.isArray(ans.selectedOptions)
        ? (ans.selectedOptions as number[])
        : [];
    }

    return {
      attemptId: attempt.id,
      roomId: attempt.roomId,
      roomTitle: room.title,
      status: attempt.status,
      serverNow: new Date().toISOString(),
      startedAt: attempt.startedAt.toISOString(),
      deadline: attempt.deadline.toISOString(),
      violationCount: attempt.violationCount,
      maxViolations: proctorConfig.maxViolations,
      proctorConfig,
      questions: this.buildStudentQuestions(
        snapshot,
        room.shuffleQuestions,
        room.shuffleOptions,
        attempt.shuffleSeed,
      ),
      answers: answersMap,
    };
  }

  async startOrResume(
    roomId: number,
    student: AuthenticatedUser,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const room = await this.prisma.room.findUnique({ where: { id: roomId } });
    if (!room) {
      throw new NotFoundException('Không tìm thấy phòng thi');
    }

    if (room.classId) {
      const member = await this.prisma.classMember.findUnique({
        where: {
          classId_studentId: { classId: room.classId, studentId: student.id },
        },
      });
      if (!member) {
        throw new ForbiddenException(
          'Bạn không thuộc lớp được phép vào phòng thi này',
        );
      }
    }

    const existing = await this.prisma.attempt.findUnique({
      where: { roomId_studentId: { roomId, studentId: student.id } },
      include: { answers: true },
    });

    if (existing) {
      if (
        existing.status === AttemptStatus.submitted ||
        existing.status === AttemptStatus.auto_submitted ||
        existing.status === AttemptStatus.graded
      ) {
        throw new ConflictException('Bạn đã nộp bài trong phòng thi này');
      }

      // Nếu đã quá hạn deadline + 5s nhưng Cron 10s chưa kịp chạy → tự nộp ngay
      if (Date.now() > existing.deadline.getTime() + GRACE_PERIOD_MS) {
        await this.gradeAndFinalizeAttempt(
          existing.id,
          AttemptStatus.auto_submitted,
        );
        throw new ConflictException(
          'Đã hết thời gian làm bài, bài thi của bạn đã được tự động nộp',
        );
      }

      // Khôi phục bài đang làm khi F5 / vào lại (không reset deadline)
      return this.formatAttemptSession(existing, room);
    }

    if (room.status !== RoomStatus.open) {
      throw new BadRequestException('Phòng thi chưa mở hoặc đã đóng');
    }

    const now = new Date();
    // BR-03: deadline = min(startedAt + duration, room.closeAt)
    const durationDeadline = new Date(
      now.getTime() + room.durationMinutes * 60 * 1000,
    );
    const deadline =
      room.closeAt && room.closeAt < durationDeadline
        ? room.closeAt
        : durationDeadline;

    if (deadline <= now) {
      throw new BadRequestException('Phòng thi đã hết thời gian làm bài');
    }

    const created = await this.prisma.attempt.create({
      data: {
        roomId,
        studentId: student.id,
        startedAt: now,
        deadline,
        status: AttemptStatus.in_progress,
        shuffleSeed: randomInt(1, 2_000_000_000),
        ip: meta?.ip ?? null,
        userAgent: meta?.userAgent ?? null,
      },
      include: { answers: true },
    });

    return this.formatAttemptSession(created, room);
  }

  async getAttempt(attemptId: number, student: AuthenticatedUser) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { room: true, answers: true },
    });

    if (!attempt) {
      throw new NotFoundException('Không tìm thấy lượt làm bài');
    }
    if (attempt.studentId !== student.id) {
      throw new ForbiddenException('Bạn không có quyền truy cập bài làm này');
    }

    return this.formatAttemptSession(attempt, attempt.room);
  }

  private assertEditableAttempt(
    attempt: {
      studentId: number;
      status: AttemptStatus;
      deadline: Date;
    },
    student: AuthenticatedUser,
  ) {
    if (attempt.studentId !== student.id) {
      throw new ForbiddenException('Bạn không có quyền chỉnh sửa bài làm này');
    }
    if (attempt.status === AttemptStatus.locked) {
      throw new ForbiddenException(
        'Bài thi của bạn đang bị khóa do vi phạm quy chế, vui lòng liên hệ giám thị',
      );
    }
    if (attempt.status !== AttemptStatus.in_progress) {
      throw new BadRequestException(
        'Bài thi đã được nộp, không thể lưu đáp án',
      );
    }
    // BR-04: Từ chối lưu sau deadline + 5 giây
    if (Date.now() > attempt.deadline.getTime() + GRACE_PERIOD_MS) {
      throw new BadRequestException('Đã hết thời gian làm bài');
    }
  }

  async saveAnswer(
    attemptId: number,
    dto: SaveAnswerDto,
    student: AuthenticatedUser,
  ) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { room: true },
    });

    if (!attempt) {
      throw new NotFoundException('Không tìm thấy lượt làm bài');
    }
    this.assertEditableAttempt(attempt, student);

    const snapshot = attempt.room.examSnapshot as unknown as ExamSnapshot;
    const question = snapshot.questions.find((q) => q.id === dto.questionId);
    if (!question) {
      throw new BadRequestException('Câu hỏi không thuộc đề thi này');
    }

    const validOptionIds = new Set(question.options.map((o) => o.id));
    const filteredSelected = dto.selectedOptions.filter((id) =>
      validOptionIds.has(id),
    );
    if (question.type === 'single' && filteredSelected.length > 1) {
      throw new BadRequestException(
        'Câu hỏi một đáp án chỉ được chọn tối đa 1 phương án',
      );
    }

    const saved = await this.prisma.answer.upsert({
      where: {
        attemptId_questionId: { attemptId, questionId: dto.questionId },
      },
      update: {
        selectedOptions: filteredSelected,
        savedAt: new Date(),
      },
      create: {
        attemptId,
        questionId: dto.questionId,
        selectedOptions: filteredSelected,
      },
    });

    return {
      questionId: saved.questionId,
      selectedOptions: filteredSelected,
      savedAt: saved.savedAt.toISOString(),
    };
  }

  async bulkSaveAnswers(
    attemptId: number,
    dto: BulkSaveAnswersDto,
    student: AuthenticatedUser,
  ) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { room: true },
    });

    if (!attempt) {
      throw new NotFoundException('Không tìm thấy lượt làm bài');
    }
    this.assertEditableAttempt(attempt, student);

    const snapshot = attempt.room.examSnapshot as unknown as ExamSnapshot;
    const questionMap = new Map(snapshot.questions.map((q) => [q.id, q]));

    const ops: Prisma.PrismaPromise<unknown>[] = [];
    for (const item of dto.answers) {
      const q = questionMap.get(item.questionId);
      if (!q) continue;

      const validOptionIds = new Set(q.options.map((o) => o.id));
      let selected = item.selectedOptions.filter((id) =>
        validOptionIds.has(id),
      );
      if (q.type === 'single' && selected.length > 1) {
        selected = [selected[0]];
      }

      ops.push(
        this.prisma.answer.upsert({
          where: {
            attemptId_questionId: { attemptId, questionId: item.questionId },
          },
          update: {
            selectedOptions: selected,
            savedAt: new Date(),
          },
          create: {
            attemptId,
            questionId: item.questionId,
            selectedOptions: selected,
          },
        }),
      );
    }

    if (ops.length > 0) {
      await this.prisma.$transaction(ops);
    }

    return {
      syncedCount: ops.length,
      savedAt: new Date().toISOString(),
    };
  }

  /**
   * BR-09: Chấm điểm tự động và quy về thang 10
   */
  async gradeAndFinalizeAttempt(
    attemptId: number,
    finalStatus: 'submitted' | 'auto_submitted',
  ) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { room: true, answers: true },
    });

    if (!attempt) {
      throw new NotFoundException('Không tìm thấy lượt làm bài');
    }

    // Nếu đã nộp rồi thì trả về kết quả hiện có (idempotent)
    if (
      attempt.status === AttemptStatus.submitted ||
      attempt.status === AttemptStatus.auto_submitted ||
      attempt.status === AttemptStatus.graded
    ) {
      return attempt;
    }

    const snapshot = attempt.room.examSnapshot as unknown as ExamSnapshot;
    const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

    let totalPossiblePoints = 0;
    let earnedPoints = 0;
    let correctCount = 0;

    const answerUpdates: Prisma.PrismaPromise<unknown>[] = [];

    for (const q of snapshot.questions) {
      const qPoints = Number(q.points) > 0 ? Number(q.points) : 1;
      totalPossiblePoints += qPoints;

      const correctIds = q.options
        .filter((o) => o.isCorrect)
        .map((o) => o.id)
        .sort((a, b) => a - b);

      const ans = answerMap.get(q.id);
      const selectedIds =
        ans && Array.isArray(ans.selectedOptions)
          ? [...new Set(ans.selectedOptions as number[])].sort((a, b) => a - b)
          : [];

      const isCorrect =
        correctIds.length > 0 &&
        selectedIds.length === correctIds.length &&
        selectedIds.every((id, idx) => id === correctIds[idx]);

      const pts = isCorrect ? qPoints : 0;
      if (isCorrect) {
        correctCount += 1;
        earnedPoints += pts;
      }

      if (ans) {
        answerUpdates.push(
          this.prisma.answer.update({
            where: { attemptId_questionId: { attemptId, questionId: q.id } },
            data: { isCorrect, pointsEarned: pts },
          }),
        );
      }
    }

    const scoreScale10 =
      totalPossiblePoints > 0
        ? Math.round((earnedPoints / totalPossiblePoints) * 10 * 100) / 100
        : 0;

    const submittedAt = new Date();

    const txResults = await this.prisma.$transaction([
      ...answerUpdates,
      this.prisma.attempt.update({
        where: { id: attemptId },
        data: {
          status: finalStatus,
          submittedAt,
          score: scoreScale10,
          correctCount,
        },
        include: { room: true },
      }),
    ]);

    const finalized = txResults[txResults.length - 1] as typeof attempt;
    this.proctorGateway?.emitStudentStatusUpdate(
      finalized.id,
      finalized.roomId,
      finalized.status,
    );
    return finalized;
  }

  async submitAttempt(
    attemptId: number,
    dto: SubmitAttemptDto,
    student: AuthenticatedUser,
  ) {
    const existing = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: { room: true },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy lượt làm bài');
    }
    if (existing.studentId !== student.id) {
      throw new ForbiddenException('Bạn không có quyền nộp bài làm này');
    }

    const targetStatus =
      dto.reason === 'timeout'
        ? AttemptStatus.auto_submitted
        : AttemptStatus.submitted;

    const finalized = await this.gradeAndFinalizeAttempt(
      attemptId,
      targetStatus,
    );
    const snapshot = existing.room.examSnapshot as unknown as ExamSnapshot;
    const canSeeScore =
      existing.room.resultVisibility !== ResultVisibility.none;

    return {
      attemptId: finalized.id,
      status: finalized.status,
      submittedAt: finalized.submittedAt?.toISOString() ?? null,
      totalQuestions: snapshot.questions.length,
      ...(canSeeScore
        ? {
            score: Number(finalized.score ?? 0),
            correctCount: finalized.correctCount ?? 0,
          }
        : {}),
    };
  }

  async closeRoomAndAutoSubmit(roomId: number, user: AuthenticatedUser) {
    const room = await this.prisma.room.findUnique({ where: { id: roomId } });
    if (!room) {
      throw new NotFoundException('Không tìm thấy phòng thi');
    }
    if (user.role !== UserRole.admin && room.ownerId !== user.id) {
      throw new ForbiddenException('Bạn không phải chủ phòng thi này');
    }
    if (
      room.status !== RoomStatus.open &&
      room.status !== RoomStatus.scheduled
    ) {
      throw new BadRequestException(
        `Không thể đóng phòng đang ở trạng thái "${room.status}"`,
      );
    }

    await this.prisma.room.update({
      where: { id: roomId },
      data: { status: RoomStatus.closed, closeAt: new Date() },
    });

    const openAttempts = await this.prisma.attempt.findMany({
      where: {
        roomId,
        status: { in: [AttemptStatus.in_progress, AttemptStatus.locked] },
      },
      select: { id: true },
    });

    for (const att of openAttempts) {
      await this.gradeAndFinalizeAttempt(att.id, AttemptStatus.auto_submitted);
    }

    return {
      roomId,
      status: RoomStatus.closed,
      autoSubmittedCount: openAttempts.length,
    };
  }

  async autoSubmitExpiredAttempts(): Promise<number> {
    const cutoff = new Date(Date.now() - GRACE_PERIOD_MS);
    const expired = await this.prisma.attempt.findMany({
      where: {
        status: { in: [AttemptStatus.in_progress, AttemptStatus.locked] },
        deadline: { lte: cutoff },
      },
      select: { id: true },
      take: 100,
    });

    for (const att of expired) {
      await this.gradeAndFinalizeAttempt(att.id, AttemptStatus.auto_submitted);
    }

    return expired.length;
  }
}

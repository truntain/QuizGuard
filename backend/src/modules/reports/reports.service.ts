import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AttemptStatus, ResultVisibility, UserRole } from '@prisma/client';
import ExcelJS from 'exceljs';
import type { AuthenticatedUser } from '../../common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  DEFAULT_PROCTOR_CONFIG,
  type ExamSnapshot,
  type ProctorConfig,
} from '../rooms/types/room.types';

const FINALIZED_STATUSES: AttemptStatus[] = [
  AttemptStatus.submitted,
  AttemptStatus.auto_submitted,
  AttemptStatus.graded,
];

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getRoomWithAuthCheck(roomId: number, user: AuthenticatedUser) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
    });
    if (!room) {
      throw new NotFoundException('Không tìm thấy phòng thi');
    }
    if (user.role !== UserRole.admin && room.ownerId !== user.id) {
      throw new ForbiddenException(
        'Bạn không có quyền xem báo cáo phòng thi này',
      );
    }
    return room;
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

  async getRoomMonitor(roomId: number, user: AuthenticatedUser) {
    const room = await this.getRoomWithAuthCheck(roomId, user);
    const snapshot = room.examSnapshot as unknown as ExamSnapshot;
    const totalQuestions = snapshot?.questions?.length ?? 0;
    const config = this.parseProctorConfig(room.proctorConfig);

    const attempts = await this.prisma.attempt.findMany({
      where: { roomId },
      orderBy: { startedAt: 'asc' },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            studentCode: true,
            email: true,
          },
        },
        answers: {
          select: { questionId: true, selectedOptions: true },
        },
        cheatLogs: {
          orderBy: { occurredAt: 'desc' },
        },
      },
    });

    const students = attempts.map((a) => {
      const answeredCount = a.answers.filter(
        (ans) =>
          Array.isArray(ans.selectedOptions) && ans.selectedOptions.length > 0,
      ).length;

      return {
        attemptId: a.id,
        studentId: a.student.id,
        fullName: a.student.fullName,
        studentCode: a.student.studentCode ?? a.student.email,
        status: a.status,
        answeredCount,
        totalQuestions,
        violationCount: a.violationCount,
        maxViolations: config.maxViolations,
        startedAt: a.startedAt.toISOString(),
        deadline: a.deadline.toISOString(),
        submittedAt: a.submittedAt?.toISOString() ?? null,
        logs: a.cheatLogs.map((log) => ({
          id: log.id,
          type: log.type,
          durationMs: log.durationMs,
          questionIndex: log.questionIndex,
          severity: log.severity,
          occurredAt: log.occurredAt.toISOString(),
        })),
      };
    });

    return {
      room: {
        id: room.id,
        title: room.title,
        pin: room.pin,
        status: room.status,
        durationMinutes: room.durationMinutes,
        openAt: room.openAt?.toISOString() ?? null,
        closeAt: room.closeAt?.toISOString() ?? null,
        totalQuestions,
        maxViolations: config.maxViolations,
      },
      students,
    };
  }

  async getRoomResults(roomId: number, user: AuthenticatedUser) {
    const room = await this.getRoomWithAuthCheck(roomId, user);
    const snapshot = room.examSnapshot as unknown as ExamSnapshot;
    const questions = snapshot?.questions ?? [];
    const totalQuestions = questions.length;

    const attempts = await this.prisma.attempt.findMany({
      where: {
        roomId,
        status: { in: FINALIZED_STATUSES },
      },
      orderBy: [{ score: 'desc' }, { submittedAt: 'asc' }],
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            studentCode: true,
            email: true,
          },
        },
        answers: true,
      },
    });

    const scores = attempts.map((a) => Number(a.score ?? 0));
    const totalSubmitted = attempts.length;
    const violatedAttemptsCount = attempts.filter(
      (a) => a.violationCount > 0,
    ).length;

    let average = 0;
    let median = 0;
    let stdDev = 0;
    let min = 0;
    let max = 0;
    let passRate = 0;

    if (totalSubmitted > 0) {
      const sum = scores.reduce((acc, s) => acc + s, 0);
      average = Number((sum / totalSubmitted).toFixed(2));

      const sorted = [...scores].sort((a, b) => a - b);
      min = Number(sorted[0].toFixed(2));
      max = Number(sorted[sorted.length - 1].toFixed(2));

      const mid = Math.floor(sorted.length / 2);
      median =
        sorted.length % 2 === 0
          ? Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2))
          : Number(sorted[mid].toFixed(2));

      const variance =
        scores.reduce((acc, s) => acc + (s - average) ** 2, 0) / totalSubmitted;
      stdDev = Number(Math.sqrt(variance).toFixed(2));

      const passed = scores.filter((s) => s >= 5).length;
      passRate = Number(((passed / totalSubmitted) * 100).toFixed(1));
    }

    // Histogram phổ điểm 10 khoảng: 0–1, 1–2, ..., 9–10
    const histogram = Array.from({ length: 10 }, (_, idx) => ({
      label: `${idx}–${idx + 1}`,
      min: idx,
      max: idx + 1,
      count: 0,
    }));

    for (const s of scores) {
      const binIndex = Math.min(9, Math.max(0, Math.floor(s)));
      histogram[binIndex].count += 1;
    }

    // Tỉ lệ làm đúng từng câu hỏi
    const questionStats = questions.map((q, idx) => {
      let correctCount = 0;
      for (const a of attempts) {
        const ans = a.answers.find((item) => item.questionId === q.id);
        if (ans?.isCorrect) correctCount += 1;
      }
      const correctRate =
        totalSubmitted > 0
          ? Number(((correctCount / totalSubmitted) * 100).toFixed(1))
          : 0;

      return {
        questionId: q.id,
        orderNumber: idx + 1,
        content: q.content,
        type: q.type,
        difficulty: q.difficulty,
        correctCount,
        totalAttempts: totalSubmitted,
        correctRate,
      };
    });

    const studentScores = attempts.map((a) => {
      const endMs = (a.submittedAt ?? a.deadline).getTime();
      const durationSeconds = Math.max(
        0,
        Math.round((endMs - a.startedAt.getTime()) / 1000),
      );
      return {
        attemptId: a.id,
        studentId: a.student.id,
        studentCode: a.student.studentCode ?? a.student.email,
        fullName: a.student.fullName,
        score: Number(a.score ?? 0),
        correctCount: a.correctCount ?? 0,
        totalQuestions,
        durationSeconds,
        violationCount: a.violationCount,
        status: a.status,
        submittedAt: a.submittedAt?.toISOString() ?? null,
      };
    });

    return {
      room: {
        id: room.id,
        title: room.title,
        pin: room.pin,
        status: room.status,
        resultVisibility: room.resultVisibility,
        totalQuestions,
        createdAt: room.createdAt.toISOString(),
      },
      stats: {
        totalSubmitted,
        average,
        median,
        stdDev,
        min,
        max,
        passRate,
        violatedAttemptsCount,
      },
      histogram,
      questionStats,
      studentScores,
    };
  }

  async exportRoomResultsExcel(roomId: number, user: AuthenticatedUser) {
    const data = await this.getRoomResults(roomId, user);
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'QuizGuard';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Bảng điểm');
    sheet.columns = [
      { header: 'STT', key: 'stt', width: 8 },
      { header: 'MSSV', key: 'studentCode', width: 16 },
      { header: 'Họ và tên', key: 'fullName', width: 28 },
      { header: 'Điểm (/10)', key: 'score', width: 14 },
      { header: 'Số câu đúng', key: 'correct', width: 14 },
      { header: 'Thời gian làm', key: 'duration', width: 16 },
      { header: 'Số vi phạm', key: 'violationCount', width: 14 },
      { header: 'Trạng thái', key: 'status', width: 18 },
      { header: 'Thời điểm nộp', key: 'submittedAt', width: 24 },
    ];

    sheet.getRow(1).font = { bold: true };

    data.studentScores.forEach((s, idx) => {
      const mins = Math.floor(s.durationSeconds / 60);
      const secs = s.durationSeconds % 60;
      sheet.addRow({
        stt: idx + 1,
        studentCode: s.studentCode,
        fullName: s.fullName,
        score: s.score,
        correct: `${s.correctCount}/${s.totalQuestions}`,
        duration: `${mins}p ${secs}s`,
        violationCount: s.violationCount,
        status: s.status,
        submittedAt: s.submittedAt
          ? new Date(s.submittedAt).toLocaleString('vi-VN')
          : '—',
      });
    });

    const statsSheet = workbook.addWorksheet('Thống kê');
    statsSheet.columns = [
      { header: 'Chỉ số', key: 'metric', width: 28 },
      { header: 'Giá trị', key: 'value', width: 24 },
    ];
    statsSheet.getRow(1).font = { bold: true };
    statsSheet.addRows([
      { metric: 'Phòng thi', value: data.room.title },
      { metric: 'Mã PIN', value: data.room.pin },
      { metric: 'Tổng số bài nộp', value: data.stats.totalSubmitted },
      { metric: 'Điểm trung bình', value: data.stats.average },
      { metric: 'Trung vị', value: data.stats.median },
      { metric: 'Độ lệch chuẩn', value: data.stats.stdDev },
      { metric: 'Điểm cao nhất', value: data.stats.max },
      { metric: 'Điểm thấp nhất', value: data.stats.min },
      { metric: 'Tỉ lệ đạt (>= 5.0)', value: `${data.stats.passRate}%` },
      { metric: 'Số bài có vi phạm', value: data.stats.violatedAttemptsCount },
    ]);

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const safeTitle = data.room.title
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 40);

    return {
      buffer,
      filename: `QuizGuard_KetQua_${safeTitle || `Room_${roomId}`}.xlsx`,
    };
  }

  async getAttemptResult(attemptId: number, user: AuthenticatedUser) {
    const attempt = await this.prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        room: true,
        student: {
          select: {
            id: true,
            fullName: true,
            studentCode: true,
            email: true,
          },
        },
        answers: true,
      },
    });

    if (!attempt) {
      throw new NotFoundException('Không tìm thấy lượt làm bài');
    }

    const isTeacherOrAdmin =
      user.role === UserRole.admin || attempt.room.ownerId === user.id;

    if (!isTeacherOrAdmin && attempt.studentId !== user.id) {
      throw new ForbiddenException(
        'Bạn không có quyền xem kết quả bài thi này',
      );
    }

    const snapshot = attempt.room.examSnapshot as unknown as ExamSnapshot;
    const totalQuestions = snapshot?.questions?.length ?? 0;

    const visibility: ResultVisibility = isTeacherOrAdmin
      ? ResultVisibility.full
      : attempt.room.resultVisibility;

    if (!isTeacherOrAdmin && visibility === ResultVisibility.none) {
      return {
        attemptId: attempt.id,
        roomId: attempt.roomId,
        roomTitle: attempt.room.title,
        status: attempt.status,
        submittedAt: attempt.submittedAt?.toISOString() ?? null,
        violationCount: attempt.violationCount,
        totalQuestions,
        resultVisibility: visibility,
        message: 'Giảng viên chưa công bố điểm cho phòng thi này.',
      };
    }

    const basePayload = {
      attemptId: attempt.id,
      roomId: attempt.roomId,
      roomTitle: attempt.room.title,
      student: {
        id: attempt.student.id,
        fullName: attempt.student.fullName,
        studentCode: attempt.student.studentCode ?? attempt.student.email,
      },
      status: attempt.status,
      startedAt: attempt.startedAt.toISOString(),
      submittedAt: attempt.submittedAt?.toISOString() ?? null,
      violationCount: attempt.violationCount,
      score: attempt.score !== null ? Number(attempt.score) : null,
      correctCount: attempt.correctCount,
      totalQuestions,
      resultVisibility: visibility,
    };

    if (visibility === ResultVisibility.score) {
      return basePayload;
    }

    // Full breakdown
    const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
    const questions = (snapshot?.questions ?? []).map((q, idx) => {
      const ans = answerMap.get(q.id);
      const selectedOptions = Array.isArray(ans?.selectedOptions)
        ? (ans.selectedOptions as number[])
        : [];
      return {
        id: q.id,
        orderNumber: idx + 1,
        content: q.content,
        type: q.type,
        points: q.points,
        explanation: q.explanation,
        imageUrl: q.imageUrl,
        selectedOptions,
        isCorrect: ans?.isCorrect ?? false,
        pointsEarned:
          ans?.pointsEarned !== null ? Number(ans?.pointsEarned ?? 0) : 0,
        options: q.options.map((o) => ({
          id: o.id,
          content: o.content,
          isCorrect: o.isCorrect,
        })),
      };
    });

    return {
      ...basePayload,
      questions,
    };
  }

  async getMyAttempts(student: AuthenticatedUser) {
    const attempts = await this.prisma.attempt.findMany({
      where: { studentId: student.id },
      orderBy: { startedAt: 'desc' },
      include: {
        room: {
          select: {
            id: true,
            title: true,
            pin: true,
            durationMinutes: true,
            resultVisibility: true,
            examSnapshot: true,
          },
        },
      },
    });

    return attempts.map((a) => {
      const snapshot = a.room.examSnapshot as unknown as ExamSnapshot;
      const totalQuestions = snapshot?.questions?.length ?? 0;
      const canShowScore = a.room.resultVisibility !== ResultVisibility.none;

      return {
        attemptId: a.id,
        roomId: a.room.id,
        roomTitle: a.room.title,
        pin: a.room.pin,
        durationMinutes: a.room.durationMinutes,
        status: a.status,
        startedAt: a.startedAt.toISOString(),
        submittedAt: a.submittedAt?.toISOString() ?? null,
        violationCount: a.violationCount,
        totalQuestions,
        resultVisibility: a.room.resultVisibility,
        score: canShowScore && a.score !== null ? Number(a.score) : null,
        correctCount: canShowScore ? a.correctCount : null,
      };
    });
  }
}

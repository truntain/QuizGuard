import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  AttemptStatus,
  ResultVisibility,
  RoomStatus,
  UserRole,
  UserStatus,
} from '@prisma/client';
import type { AuthenticatedUser } from '../../common';
import { PrismaService } from '../../prisma/prisma.service';
import type { ExamSnapshot } from '../rooms/types/room.types';
import { AttemptsService } from './attempts.service';
import { shuffleWithSeed } from './utils/shuffle.util';

describe('AttemptsService', () => {
  let service: AttemptsService;
  let prisma: {
    room: { findUnique: jest.Mock; update: jest.Mock };
    classMember: { findUnique: jest.Mock };
    attempt: {
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      findMany: jest.Mock;
    };
    answer: { upsert: jest.Mock; update: jest.Mock };
    $transaction: jest.Mock;
  };

  const student: AuthenticatedUser = {
    id: 3,
    email: 'sv1@gmail.com',
    fullName: 'Trần Thị Mai',
    studentCode: '20235001',
    avatarUrl: null,
    role: UserRole.student,
    status: UserStatus.active,
  };

  const sampleSnapshot: ExamSnapshot = {
    examId: 1,
    title: 'Đề mẫu',
    totalPoints: 10,
    questions: [
      {
        id: 10,
        content: 'Câu đơn',
        type: 'single',
        difficulty: 'easy',
        points: 4,
        orderIndex: 0,
        explanation: 'Giải thích mật',
        imageUrl: null,
        options: [
          { id: 101, content: 'Đúng', isCorrect: true, orderIndex: 0 },
          { id: 102, content: 'Sai', isCorrect: false, orderIndex: 1 },
        ],
      },
      {
        id: 20,
        content: 'Câu nhiều đáp án',
        type: 'multiple',
        difficulty: 'medium',
        points: 6,
        orderIndex: 1,
        explanation: 'Giải thích câu 2',
        imageUrl: null,
        options: [
          { id: 201, content: 'A', isCorrect: true, orderIndex: 0 },
          { id: 202, content: 'B', isCorrect: true, orderIndex: 1 },
          { id: 203, content: 'C', isCorrect: false, orderIndex: 2 },
        ],
      },
    ],
  };

  beforeEach(() => {
    prisma = {
      room: { findUnique: jest.fn(), update: jest.fn() },
      classMember: { findUnique: jest.fn() },
      attempt: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
      answer: { upsert: jest.fn(), update: jest.fn() },
      $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
    };

    service = new AttemptsService(prisma as unknown as PrismaService);
  });

  it('produces deterministic shuffle order for the same seed', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(shuffleWithSeed(items, 123456)).toEqual(
      shuffleWithSeed(items, 123456),
    );
  });

  it('strips isCorrect and explanation when starting an exam (NFR-05)', async () => {
    const now = new Date();
    const room = {
      id: 1,
      title: 'Phòng thi 1',
      classId: null,
      status: RoomStatus.open,
      durationMinutes: 15,
      closeAt: null,
      shuffleQuestions: true,
      shuffleOptions: true,
      resultVisibility: ResultVisibility.score,
      examSnapshot: sampleSnapshot,
      proctorConfig: { maxViolations: 3 },
    };

    prisma.room.findUnique.mockResolvedValue(room);
    prisma.attempt.findUnique.mockResolvedValue(null);
    prisma.attempt.create.mockResolvedValue({
      id: 99,
      roomId: 1,
      studentId: student.id,
      status: AttemptStatus.in_progress,
      startedAt: now,
      deadline: new Date(now.getTime() + 15 * 60 * 1000),
      violationCount: 0,
      shuffleSeed: 42,
      answers: [],
    });

    const session = await service.startOrResume(1, student);
    expect(session.attemptId).toBe(99);
    for (const q of session.questions) {
      expect('explanation' in q).toBe(false);
      for (const opt of q.options) {
        expect('isCorrect' in opt).toBe(false);
      }
    }
  });

  it('rejects autosave past deadline + 5s grace period (BR-04)', async () => {
    prisma.attempt.findUnique.mockResolvedValue({
      id: 99,
      studentId: student.id,
      status: AttemptStatus.in_progress,
      deadline: new Date(Date.now() - 10_000),
      room: { examSnapshot: sampleSnapshot },
    });

    await expect(
      service.saveAnswer(
        99,
        { questionId: 10, selectedOptions: [101] },
        student,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects autosave when attempt is locked', async () => {
    prisma.attempt.findUnique.mockResolvedValue({
      id: 99,
      studentId: student.id,
      status: AttemptStatus.locked,
      deadline: new Date(Date.now() + 60_000),
      room: { examSnapshot: sampleSnapshot },
    });

    await expect(
      service.saveAnswer(
        99,
        { questionId: 10, selectedOptions: [101] },
        student,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('grades single & multiple choice accurately on a 10-point scale (BR-09)', async () => {
    const attemptWithAnswers = {
      id: 99,
      roomId: 1,
      studentId: student.id,
      status: AttemptStatus.in_progress,
      room: {
        examSnapshot: sampleSnapshot,
        resultVisibility: ResultVisibility.score,
      },
      answers: [
        { attemptId: 99, questionId: 10, selectedOptions: [101] }, // 4/4 pts
        { attemptId: 99, questionId: 20, selectedOptions: [202, 201] }, // 6/6 pts (order independent)
      ],
    };

    prisma.attempt.findUnique.mockResolvedValue(attemptWithAnswers);
    prisma.answer.update.mockResolvedValue({});
    prisma.attempt.update.mockImplementation(
      ({
        data,
      }: {
        data: {
          score: number;
          correctCount: number;
          status: AttemptStatus;
          submittedAt: Date;
        };
      }) =>
        Promise.resolve({
          id: 99,
          ...data,
        }),
    );

    const finalized = await service.gradeAndFinalizeAttempt(
      99,
      AttemptStatus.submitted,
    );

    expect(finalized.score).toBe(10);
    expect(finalized.correctCount).toBe(2);
    expect(finalized.status).toBe(AttemptStatus.submitted);
  });
});

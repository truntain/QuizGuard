import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { Difficulty, QuestionType } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { QuestionsService } from './questions.service';

describe('QuestionsService', () => {
  let service: QuestionsService;
  let prisma: {
    question: {
      findMany: jest.Mock;
      count: jest.Mock;
      create: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    examQuestion: {
      count: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      question: {
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      examQuestion: {
        count: jest.fn(),
      },
    };
    service = new QuestionsService(prisma as unknown as PrismaService);
  });

  it('create validates single-choice must have exactly 1 correct option', async () => {
    await expect(
      service.create(2, {
        content: 'Câu hỏi test',
        type: QuestionType.single,
        options: [
          { content: 'A', isCorrect: true },
          { content: 'B', isCorrect: true },
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('create saves question with normalized tags', async () => {
    prisma.question.create.mockResolvedValue({
      id: 10,
      ownerId: 2,
      content: 'HTTP PUT là gì?',
      type: QuestionType.single,
      difficulty: Difficulty.easy,
      options: [],
      tags: [{ id: 1, name: 'REST-API' }],
    });

    const res = await service.create(2, {
      content: 'HTTP PUT là gì?',
      type: QuestionType.single,
      difficulty: Difficulty.easy,
      options: [
        { content: 'Idempotent', isCorrect: true },
        { content: 'Safe', isCorrect: false },
      ],
      tags: ['#REST-API', 'rest-api'],
    });

    expect(res.id).toBe(10);
    expect(prisma.question.create).toHaveBeenCalledTimes(1);
  });

  it('findOne throws ForbiddenException if question belongs to another teacher', async () => {
    prisma.question.findUnique.mockResolvedValue({ id: 5, ownerId: 99 });
    await expect(service.findOne(2, 5)).rejects.toThrow(ForbiddenException);
  });

  it('remove throws ConflictException when question is used in an exam', async () => {
    prisma.question.findUnique.mockResolvedValue({ id: 5, ownerId: 2 });
    prisma.examQuestion.count.mockResolvedValue(1);
    await expect(service.remove(2, 5)).rejects.toThrow(ConflictException);
  });
});

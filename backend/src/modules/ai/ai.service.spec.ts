import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiJobStatus, QuestionStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AiService } from './ai.service';

describe('AiService', () => {
  let service: AiService;
  let prisma: {
    aiJob: {
      create: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    question: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      aiJob: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      question: {
        create: jest.fn().mockResolvedValue({ id: 100 }),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
    };
    const config = {
      get: jest.fn().mockReturnValue(''),
    } as unknown as ConfigService;
    service = new AiService(prisma as unknown as PrismaService, config);
  });

  it('createJob rejects empty text and pages', async () => {
    await expect(
      service.createJob(2, { fileName: 'empty.pdf' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('createJob creates AiJob and returns jobId immediately', async () => {
    prisma.aiJob.create.mockResolvedValue({
      id: 7,
      status: AiJobStatus.queued,
      totalChunks: 1,
    });

    const res = await service.createJob(2, {
      fileName: 'lec_07.pdf',
      text: 'REST API sử dụng giao thức HTTP. GET là phương thức an toàn và Idempotent.',
      count: 2,
    });

    expect(res.jobId).toBe(7);
    expect(res.status).toBe(AiJobStatus.queued);
  });

  it('getJobStatus rejects access from another teacher', async () => {
    prisma.aiJob.findUnique.mockResolvedValue({ id: 7, teacherId: 99 });
    await expect(service.getJobStatus(2, 7)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('approveQuestions updates draft questions to approved', async () => {
    prisma.aiJob.findUnique.mockResolvedValue({ id: 7, teacherId: 2 });
    prisma.question.updateMany.mockResolvedValue({ count: 3 });

    const res = await service.approveQuestions(2, 7, {
      questionIds: [10, 11, 12],
    });

    expect(res.approvedCount).toBe(3);
    expect(prisma.question.updateMany).toHaveBeenCalledWith({
      where: {
        aiJobId: 7,
        ownerId: 2,
        status: QuestionStatus.draft,
        id: { in: [10, 11, 12] },
      },
      data: { status: QuestionStatus.approved },
    });
  });
});

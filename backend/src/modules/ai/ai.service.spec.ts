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

  it('createJob splits pages into chapter chunks when headings are detected', async () => {
    prisma.aiJob.create.mockImplementation(async ({ data }) => ({
      id: 11,
      status: data.status,
      totalChunks: data.totalChunks,
    }));

    const res = await service.createJob(2, {
      fileName: 'compiler.pdf',
      count: 6,
      pages: [
        { page: 1, text: 'Chương 1: Giới thiệu trình biên dịch. Nội dung tổng quan.' },
        { page: 2, text: 'Các giai đoạn của trình biên dịch gồm phân tích từ vựng.' },
        { page: 3, text: 'Chương 2: Phân tích từ vựng và biểu thức chính quy.' },
        { page: 4, text: 'Chương 3: Phân tích cú pháp LL(1) và LR(1).' },
      ],
    });

    expect(res.totalChunks).toBe(3);
  });

  it('allocateQuestionsAcrossChunks weights by words + 150 * images and sums to N', () => {
    const chunks = [
      { text: 'word '.repeat(150), images: [] }, // weight = 150
      { text: 'word '.repeat(150), images: [{}, {}] }, // weight = 150 + 300 = 450
    ];

    const alloc = service.allocateQuestionsAcrossChunks(chunks, 8);
    expect(alloc).toEqual([2, 6]);
    expect(alloc.reduce((s, n) => s + n, 0)).toBe(8);
  });

  it('isNearDuplicateQuestion detects exact and near-duplicate questions', () => {
    expect(
      service.isNearDuplicateQuestion(
        'Phương thức GET trong REST API có tính chất nào?',
        'Phương thức GET trong REST API có tính chất nào sau đây?',
      ),
    ).toBe(true);
    expect(
      service.isNearDuplicateQuestion(
        'JWT gồm mấy thành phần chính?',
        'Thuật toán phân tích cú pháp LL(1) hoạt động như thế nào?',
      ),
    ).toBe(false);
  });

  it('createJob caches parsed knowledge chunks by SHA-256 on repeated uploads', async () => {
    prisma.aiJob.create.mockImplementation(async ({ data }) => ({
      id: 20,
      status: data.status,
      totalChunks: data.totalChunks,
    }));

    const payload = {
      fileName: 'same-doc.pdf',
      text: 'Nội dung bài giảng về kiến trúc REST API và xác thực JWT.',
      count: 3,
    };

    const first = await service.createJob(2, payload);
    const second = await service.createJob(2, payload);

    expect(first.cacheHit).toBe(false);
    expect(second.cacheHit).toBe(true);
  });
});

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Difficulty,
  Prisma,
  QuestionSource,
  QuestionStatus,
  QuestionType,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { ListQuestionsQueryDto } from './dto/list-questions-query.dto';
import { QuestionOptionDto } from './dto/question-option.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';

const QUESTION_INCLUDE = {
  options: {
    orderBy: { orderIndex: 'asc' as const },
  },
  tags: {
    orderBy: { name: 'asc' as const },
  },
} satisfies Prisma.QuestionInclude;

@Injectable()
export class QuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  private normalizeTags(tags?: string[]): string[] {
    if (!tags || tags.length === 0) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const raw of tags) {
      const cleaned = raw.trim().replace(/^#+/, '').trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(cleaned);
      }
    }
    return result;
  }

  private validateOptions(type: QuestionType, options: QuestionOptionDto[]) {
    if (options.length < 2 || options.length > 6) {
      throw new BadRequestException('Câu hỏi phải có từ 2 đến 6 phương án');
    }

    const correctCount = options.filter((o) => o.isCorrect).length;
    if (type === QuestionType.single && correctCount !== 1) {
      throw new BadRequestException(
        'Câu hỏi 1 đáp án (single) phải có đúng 1 phương án đúng',
      );
    }
    if (type === QuestionType.multiple && correctCount < 1) {
      throw new BadRequestException(
        'Câu hỏi nhiều đáp án (multiple) phải có ít nhất 1 phương án đúng',
      );
    }
  }

  async findAll(ownerId: number, query: ListQuestionsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.QuestionWhereInput = {
      ownerId,
      status: query.status ?? QuestionStatus.approved,
    };

    if (query.difficulty) where.difficulty = query.difficulty;
    if (query.source) where.source = query.source;

    if (query.tag?.trim()) {
      const tagName = query.tag.trim().replace(/^#+/, '');
      where.tags = {
        some: {
          name: { contains: tagName, mode: 'insensitive' },
        },
      };
    }

    if (query.search?.trim()) {
      const keyword = query.search.trim();
      where.OR = [
        { content: { contains: keyword, mode: 'insensitive' } },
        { explanation: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.question.findMany({
        where,
        include: QUESTION_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.question.count({ where }),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async create(ownerId: number, dto: CreateQuestionDto) {
    const type = dto.type ?? QuestionType.single;
    this.validateOptions(type, dto.options);

    const tagNames = this.normalizeTags(dto.tags);

    return this.prisma.question.create({
      data: {
        ownerId,
        content: dto.content.trim(),
        type,
        difficulty: dto.difficulty ?? Difficulty.medium,
        explanation: dto.explanation?.trim() || null,
        imageUrl: dto.imageUrl?.trim() || null,
        source: QuestionSource.manual,
        status: QuestionStatus.approved,
        options: {
          create: dto.options.map((opt, idx) => ({
            content: opt.content.trim(),
            isCorrect: opt.isCorrect,
            orderIndex: opt.orderIndex ?? idx,
          })),
        },
        ...(tagNames.length > 0
          ? {
              tags: {
                connectOrCreate: tagNames.map((name) => ({
                  where: { name },
                  create: { name },
                })),
              },
            }
          : {}),
      },
      include: QUESTION_INCLUDE,
    });
  }

  async findOne(ownerId: number, id: number) {
    const question = await this.prisma.question.findUnique({
      where: { id },
      include: QUESTION_INCLUDE,
    });

    if (!question) {
      throw new NotFoundException('Không tìm thấy câu hỏi');
    }
    if (question.ownerId !== ownerId) {
      throw new ForbiddenException('Bạn không có quyền truy cập câu hỏi này');
    }

    return question;
  }

  async update(ownerId: number, id: number, dto: UpdateQuestionDto) {
    const existing = await this.findOne(ownerId, id);

    const nextType = dto.type ?? existing.type;
    if (dto.options) {
      this.validateOptions(nextType, dto.options);
    } else if (dto.type && dto.type !== existing.type) {
      this.validateOptions(nextType, existing.options);
    }

    const updateData: Prisma.QuestionUpdateInput = {};
    if (dto.content !== undefined) updateData.content = dto.content.trim();
    if (dto.type !== undefined) updateData.type = dto.type;
    if (dto.difficulty !== undefined) updateData.difficulty = dto.difficulty;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.explanation !== undefined) {
      updateData.explanation = dto.explanation?.trim() || null;
    }
    if (dto.imageUrl !== undefined) {
      updateData.imageUrl = dto.imageUrl?.trim() || null;
    }

    if (dto.options) {
      updateData.options = {
        deleteMany: {},
        create: dto.options.map((opt, idx) => ({
          content: opt.content.trim(),
          isCorrect: opt.isCorrect,
          orderIndex: opt.orderIndex ?? idx,
        })),
      };
    }

    if (dto.tags !== undefined) {
      const tagNames = this.normalizeTags(dto.tags);
      updateData.tags = {
        set: [],
        connectOrCreate: tagNames.map((name) => ({
          where: { name },
          create: { name },
        })),
      };
    }

    return this.prisma.question.update({
      where: { id },
      data: updateData,
      include: QUESTION_INCLUDE,
    });
  }

  async remove(ownerId: number, id: number) {
    await this.findOne(ownerId, id);

    const usageCount = await this.prisma.examQuestion.count({
      where: { questionId: id },
    });
    if (usageCount > 0) {
      throw new ConflictException(
        'Câu hỏi đang được sử dụng trong đề thi, không thể xóa',
      );
    }

    await this.prisma.question.delete({ where: { id } });
    return { message: 'Xóa câu hỏi thành công', id };
  }
}

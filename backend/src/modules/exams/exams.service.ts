import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, QuestionStatus, RoomStatus, UserRole } from '@prisma/client';
import type { AuthenticatedUser } from '../../common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateExamDto,
  ExamQuestionItemDto,
  UpdateExamDto,
} from './dto/exam.dto';
import { RandomExamDto } from './dto/random-exam.dto';

@Injectable()
export class ExamsService {
  constructor(private readonly prisma: PrismaService) {}

  private assertOwnerOrAdmin(ownerId: number, user: AuthenticatedUser) {
    if (user.role !== UserRole.admin && ownerId !== user.id) {
      throw new ForbiddenException('Bạn không có quyền truy cập đề thi này');
    }
  }

  private async validateApprovedQuestions(
    items: ExamQuestionItemDto[],
    user: AuthenticatedUser,
  ) {
    const ids = items.map((i) => i.questionId);
    const uniqueIds = new Set(ids);
    if (uniqueIds.size !== ids.length) {
      throw new BadRequestException('Danh sách câu hỏi trong đề bị trùng lặp');
    }

    const found = await this.prisma.question.findMany({
      where: {
        id: { in: ids },
        ...(user.role === UserRole.admin ? {} : { ownerId: user.id }),
        status: QuestionStatus.approved,
      },
      select: { id: true },
    });

    if (found.length !== ids.length) {
      const foundSet = new Set(found.map((q) => q.id));
      const invalid = ids.filter((id) => !foundSet.has(id));
      throw new BadRequestException(
        `Một số câu hỏi không tồn tại, chưa duyệt (approved) hoặc không thuộc quyền sở hữu của bạn: [${invalid.join(', ')}]`,
      );
    }
  }

  private calcTotalPoints(items: Array<{ points: number }>): Prisma.Decimal {
    const sum = items.reduce((acc, item) => acc + Number(item.points), 0);
    return new Prisma.Decimal(Number(sum.toFixed(2)));
  }

  async findAll(user: AuthenticatedUser) {
    const exams = await this.prisma.exam.findMany({
      where: user.role === UserRole.admin ? {} : { ownerId: user.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: {
          select: {
            questions: true,
            rooms: true,
          },
        },
        rooms: {
          where: { status: RoomStatus.open },
          select: { id: true },
        },
      },
    });

    return exams.map((exam) => ({
      id: exam.id,
      ownerId: exam.ownerId,
      title: exam.title,
      description: exam.description,
      totalPoints: Number(exam.totalPoints),
      questionCount: exam._count.questions,
      roomCount: exam._count.rooms,
      hasOpenRoom: exam.rooms.length > 0,
      createdAt: exam.createdAt,
      updatedAt: exam.updatedAt,
    }));
  }

  async findOne(id: number, user: AuthenticatedUser) {
    const exam = await this.prisma.exam.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { orderIndex: 'asc' },
          include: {
            question: {
              include: {
                options: { orderBy: { orderIndex: 'asc' } },
                tags: true,
              },
            },
          },
        },
        rooms: {
          where: { status: RoomStatus.open },
          select: { id: true },
        },
        _count: {
          select: { rooms: true },
        },
      },
    });

    if (!exam) {
      throw new NotFoundException(`Không tìm thấy đề thi #${id}`);
    }
    this.assertOwnerOrAdmin(exam.ownerId, user);

    return {
      id: exam.id,
      ownerId: exam.ownerId,
      title: exam.title,
      description: exam.description,
      totalPoints: Number(exam.totalPoints),
      roomCount: exam._count.rooms,
      hasOpenRoom: exam.rooms.length > 0,
      createdAt: exam.createdAt,
      updatedAt: exam.updatedAt,
      items: exam.questions.map((eq) => ({
        questionId: eq.questionId,
        orderIndex: eq.orderIndex,
        points: Number(eq.points),
        question: eq.question,
      })),
    };
  }

  async create(dto: CreateExamDto, user: AuthenticatedUser) {
    await this.validateApprovedQuestions(dto.items, user);
    const totalPoints = this.calcTotalPoints(dto.items);

    const created = await this.prisma.exam.create({
      data: {
        ownerId: user.id,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        totalPoints,
        questions: {
          create: dto.items.map((item, idx) => ({
            questionId: item.questionId,
            points: new Prisma.Decimal(Number(item.points.toFixed(2))),
            orderIndex: item.orderIndex ?? idx,
          })),
        },
      },
    });

    return this.findOne(created.id, user);
  }

  async update(id: number, dto: UpdateExamDto, user: AuthenticatedUser) {
    const existing = await this.prisma.exam.findUnique({
      where: { id },
      include: {
        rooms: {
          where: { status: RoomStatus.open },
          select: { id: true, title: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Không tìm thấy đề thi #${id}`);
    }
    this.assertOwnerOrAdmin(existing.ownerId, user);

    // BR-10: Chặn sửa khi có phòng thi đang mở dùng đề này
    if (existing.rooms.length > 0) {
      throw new ConflictException(
        'Không thể chỉnh sửa đề thi đang được sử dụng bởi phòng thi ở trạng thái Đang mở (BR-10)',
      );
    }

    if (dto.items) {
      await this.validateApprovedQuestions(dto.items, user);
    }

    await this.prisma.$transaction(async (tx) => {
      let totalPoints = existing.totalPoints;
      if (dto.items) {
        totalPoints = this.calcTotalPoints(dto.items);
        await tx.examQuestion.deleteMany({ where: { examId: id } });
        await tx.examQuestion.createMany({
          data: dto.items.map((item, idx) => ({
            examId: id,
            questionId: item.questionId,
            points: new Prisma.Decimal(Number(item.points.toFixed(2))),
            orderIndex: item.orderIndex ?? idx,
          })),
        });
      }

      await tx.exam.update({
        where: { id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.description !== undefined
            ? { description: dto.description ? dto.description.trim() : null }
            : {}),
          totalPoints,
        },
      });
    });

    return this.findOne(id, user);
  }

  async remove(id: number, user: AuthenticatedUser) {
    const existing = await this.prisma.exam.findUnique({
      where: { id },
      include: {
        rooms: {
          select: { id: true, status: true },
        },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Không tìm thấy đề thi #${id}`);
    }
    this.assertOwnerOrAdmin(existing.ownerId, user);

    if (existing.rooms.some((r) => r.status === RoomStatus.open)) {
      throw new ConflictException(
        'Không thể xóa đề thi đang có phòng thi ở trạng thái Đang mở (BR-10)',
      );
    }

    if (existing.rooms.length > 0) {
      throw new ConflictException(
        'Đề thi đã được gắn với phòng thi nên không thể xóa. Hãy nhân bản để tạo đề mới.',
      );
    }

    await this.prisma.exam.delete({ where: { id } });
    return { message: 'Đã xóa đề thi thành công', id };
  }

  async duplicate(id: number, user: AuthenticatedUser) {
    const source = await this.prisma.exam.findUnique({
      where: { id },
      include: {
        questions: { orderBy: { orderIndex: 'asc' } },
      },
    });

    if (!source) {
      throw new NotFoundException(`Không tìm thấy đề thi #${id}`);
    }
    this.assertOwnerOrAdmin(source.ownerId, user);

    const copy = await this.prisma.exam.create({
      data: {
        ownerId: user.id,
        title: `${source.title} (Bản sao)`,
        description: source.description,
        totalPoints: source.totalPoints,
        questions: {
          create: source.questions.map((eq) => ({
            questionId: eq.questionId,
            orderIndex: eq.orderIndex,
            points: eq.points,
          })),
        },
      },
    });

    return this.findOne(copy.id, user);
  }

  async createRandom(dto: RandomExamDto, user: AuthenticatedUser) {
    const selectedItems: ExamQuestionItemDto[] = [];
    const usedIds = new Set<number>();

    for (let idx = 0; idx < dto.rules.length; idx++) {
      const rule = dto.rules[idx];
      const candidates = await this.prisma.question.findMany({
        where: {
          ...(user.role === UserRole.admin ? {} : { ownerId: user.id }),
          status: QuestionStatus.approved,
          ...(rule.difficulty ? { difficulty: rule.difficulty } : {}),
          ...(rule.tag?.trim()
            ? {
                tags: {
                  some: {
                    name: {
                      equals: rule.tag.trim(),
                      mode: 'insensitive',
                    },
                  },
                },
              }
            : {}),
          ...(usedIds.size > 0 ? { id: { notIn: Array.from(usedIds) } } : {}),
        },
        select: { id: true },
      });

      if (candidates.length < rule.count) {
        const label = [
          rule.tag ? `Tag "${rule.tag}"` : 'Tất cả chủ đề',
          rule.difficulty ? `độ khó ${rule.difficulty}` : 'mọi độ khó',
        ].join(', ');
        throw new BadRequestException(
          `Dòng ma trận #${idx + 1} (${label}) yêu cầu ${rule.count} câu nhưng ngân hàng chỉ còn ${candidates.length} câu đã duyệt khả dụng`,
        );
      }

      // Fisher-Yates shuffle
      const pool = [...candidates];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }

      const picked = pool.slice(0, rule.count);
      const pts = rule.pointsPerQuestion ?? 1;
      for (const q of picked) {
        usedIds.add(q.id);
        selectedItems.push({
          questionId: q.id,
          points: pts,
          orderIndex: selectedItems.length,
        });
      }
    }

    const totalPoints = this.calcTotalPoints(selectedItems);
    const created = await this.prisma.exam.create({
      data: {
        ownerId: user.id,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        totalPoints,
        questions: {
          create: selectedItems.map((item, idx) => ({
            questionId: item.questionId,
            points: new Prisma.Decimal(Number(item.points.toFixed(2))),
            orderIndex: idx,
          })),
        },
      },
    });

    return this.findOne(created.id, user);
  }
}

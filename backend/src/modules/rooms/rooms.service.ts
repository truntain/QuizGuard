import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RoomStatus, UserRole } from '@prisma/client';
import { randomInt } from 'crypto';
import type { AuthenticatedUser } from '../../common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateRoomDto } from './dto/create-room.dto';
import {
  ExtendRoomDto,
  JoinRoomDto,
  UpdateRoomDto,
} from './dto/update-room.dto';
import {
  DEFAULT_PROCTOR_CONFIG,
  type ExamSnapshot,
  type ProctorConfig,
} from './types/room.types';

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * BR-01: Sinh mã PIN 6 chữ số duy nhất trong số các phòng scheduled hoặc open
   */
  private async generateUniquePin(): Promise<string> {
    for (let attempt = 0; attempt < 20; attempt++) {
      const pin = String(randomInt(100000, 1000000));
      const conflict = await this.prisma.room.findFirst({
        where: {
          pin,
          status: {
            in: [RoomStatus.scheduled, RoomStatus.open, RoomStatus.draft],
          },
        },
        select: { id: true },
      });
      if (!conflict) {
        return pin;
      }
    }
    throw new BadRequestException(
      'Không thể sinh mã PIN duy nhất, vui lòng thử lại',
    );
  }

  private assertRoomOwner(room: { ownerId: number }, user: AuthenticatedUser) {
    if (user.role !== UserRole.admin && room.ownerId !== user.id) {
      throw new ForbiddenException('Bạn không phải chủ phòng thi này');
    }
  }

  async findAll(user: AuthenticatedUser) {
    const where: Prisma.RoomWhereInput =
      user.role === UserRole.admin ? {} : { ownerId: user.id };

    return this.prisma.room.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        examId: true,
        classId: true,
        ownerId: true,
        title: true,
        pin: true,
        durationMinutes: true,
        openAt: true,
        closeAt: true,
        status: true,
        proctorConfig: true,
        shuffleQuestions: true,
        shuffleOptions: true,
        resultVisibility: true,
        createdAt: true,
        exam: { select: { id: true, title: true } },
        class: { select: { id: true, name: true, courseCode: true } },
        _count: { select: { attempts: true } },
      },
    });
  }

  async create(dto: CreateRoomDto, user: AuthenticatedUser) {
    const exam = await this.prisma.exam.findUnique({
      where: { id: dto.examId },
      include: {
        questions: {
          orderBy: { orderIndex: 'asc' },
          include: {
            question: {
              include: {
                options: { orderBy: { orderIndex: 'asc' } },
              },
            },
          },
        },
      },
    });

    if (!exam) {
      throw new NotFoundException('Không tìm thấy đề thi');
    }
    if (user.role !== UserRole.admin && exam.ownerId !== user.id) {
      throw new ForbiddenException('Bạn không có quyền sử dụng đề thi này');
    }
    if (exam.questions.length === 0) {
      throw new BadRequestException('Đề thi phải có ít nhất 1 câu hỏi');
    }

    if (dto.classId) {
      const cls = await this.prisma.class.findUnique({
        where: { id: dto.classId },
      });
      if (!cls) {
        throw new NotFoundException('Không tìm thấy lớp học');
      }
      if (user.role !== UserRole.admin && cls.teacherId !== user.id) {
        throw new ForbiddenException('Bạn không quản lý lớp học này');
      }
    }

    const openAt = dto.openAt ? new Date(dto.openAt) : null;
    const closeAt = dto.closeAt ? new Date(dto.closeAt) : null;
    if (openAt && closeAt && closeAt <= openAt) {
      throw new BadRequestException(
        'Thời gian đóng phòng phải sau thời gian mở phòng',
      );
    }

    // BR-10: Snapshot toàn bộ câu hỏi và đáp án tại thời điểm tạo phòng
    const examSnapshot: ExamSnapshot = {
      examId: exam.id,
      title: exam.title,
      totalPoints: Number(exam.totalPoints),
      questions: exam.questions.map((eq) => ({
        id: eq.question.id,
        content: eq.question.content,
        type: eq.question.type,
        difficulty: eq.question.difficulty,
        points: Number(eq.points),
        orderIndex: eq.orderIndex,
        explanation: eq.question.explanation,
        imageUrl: eq.question.imageUrl,
        options: eq.question.options.map((opt) => ({
          id: opt.id,
          content: opt.content,
          isCorrect: opt.isCorrect,
          orderIndex: opt.orderIndex,
        })),
      })),
    };

    const proctorConfig: ProctorConfig = {
      ...DEFAULT_PROCTOR_CONFIG,
      ...(dto.proctorConfig ?? {}),
    };

    const pin = await this.generateUniquePin();
    const status =
      openAt && openAt > new Date() ? RoomStatus.scheduled : RoomStatus.draft;

    return this.prisma.room.create({
      data: {
        examId: exam.id,
        classId: dto.classId ?? null,
        ownerId: user.id,
        title: dto.title.trim(),
        pin,
        durationMinutes: dto.durationMinutes,
        openAt,
        closeAt,
        status,
        examSnapshot: examSnapshot as unknown as Prisma.InputJsonValue,
        proctorConfig: proctorConfig as unknown as Prisma.InputJsonValue,
        shuffleQuestions: dto.shuffleQuestions ?? true,
        shuffleOptions: dto.shuffleOptions ?? true,
        resultVisibility: dto.resultVisibility ?? 'score',
      },
    });
  }

  async findOne(id: number, user: AuthenticatedUser) {
    const room = await this.prisma.room.findUnique({
      where: { id },
      include: {
        exam: { select: { id: true, title: true } },
        class: { select: { id: true, name: true, courseCode: true } },
        _count: { select: { attempts: true } },
      },
    });

    if (!room) {
      throw new NotFoundException('Không tìm thấy phòng thi');
    }
    this.assertRoomOwner(room, user);
    return room;
  }

  async update(id: number, dto: UpdateRoomDto, user: AuthenticatedUser) {
    const room = await this.prisma.room.findUnique({ where: { id } });
    if (!room) {
      throw new NotFoundException('Không tìm thấy phòng thi');
    }
    this.assertRoomOwner(room, user);

    if (
      room.status !== RoomStatus.draft &&
      room.status !== RoomStatus.scheduled
    ) {
      throw new BadRequestException(
        'Chỉ có thể sửa cấu hình khi phòng đang ở trạng thái nháp hoặc đã lên lịch',
      );
    }

    const openAt = dto.openAt ? new Date(dto.openAt) : room.openAt;
    const closeAt = dto.closeAt ? new Date(dto.closeAt) : room.closeAt;
    if (openAt && closeAt && closeAt <= openAt) {
      throw new BadRequestException(
        'Thời gian đóng phòng phải sau thời gian mở phòng',
      );
    }

    const currentProctor = (room.proctorConfig ??
      DEFAULT_PROCTOR_CONFIG) as unknown as ProctorConfig;
    const mergedProctor: ProctorConfig = {
      ...currentProctor,
      ...(dto.proctorConfig ?? {}),
    };

    return this.prisma.room.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.durationMinutes !== undefined
          ? { durationMinutes: dto.durationMinutes }
          : {}),
        ...(dto.openAt !== undefined ? { openAt } : {}),
        ...(dto.closeAt !== undefined ? { closeAt } : {}),
        ...(dto.shuffleQuestions !== undefined
          ? { shuffleQuestions: dto.shuffleQuestions }
          : {}),
        ...(dto.shuffleOptions !== undefined
          ? { shuffleOptions: dto.shuffleOptions }
          : {}),
        ...(dto.resultVisibility !== undefined
          ? { resultVisibility: dto.resultVisibility }
          : {}),
        ...(dto.proctorConfig !== undefined
          ? { proctorConfig: mergedProctor as unknown as Prisma.InputJsonValue }
          : {}),
      },
    });
  }

  async openRoom(id: number, user: AuthenticatedUser) {
    const room = await this.prisma.room.findUnique({ where: { id } });
    if (!room) {
      throw new NotFoundException('Không tìm thấy phòng thi');
    }
    this.assertRoomOwner(room, user);

    if (
      room.status !== RoomStatus.draft &&
      room.status !== RoomStatus.scheduled
    ) {
      throw new BadRequestException(
        `Không thể mở phòng đang ở trạng thái "${room.status}"`,
      );
    }

    const now = new Date();
    return this.prisma.room.update({
      where: { id },
      data: {
        status: RoomStatus.open,
        openAt: room.openAt && room.openAt <= now ? room.openAt : now,
      },
    });
  }

  async extendRoom(id: number, dto: ExtendRoomDto, user: AuthenticatedUser) {
    const room = await this.prisma.room.findUnique({ where: { id } });
    if (!room) {
      throw new NotFoundException('Không tìm thấy phòng thi');
    }
    this.assertRoomOwner(room, user);

    if (room.status !== RoomStatus.open) {
      throw new BadRequestException('Chỉ có thể gia hạn khi phòng thi đang mở');
    }

    const extraMs = dto.extraMinutes * 60 * 1000;
    const newCloseAt = room.closeAt
      ? new Date(room.closeAt.getTime() + extraMs)
      : null;

    const activeAttempts = await this.prisma.attempt.findMany({
      where: { roomId: id, status: { in: ['in_progress', 'locked'] } },
      select: { id: true, deadline: true },
    });

    await this.prisma.$transaction([
      this.prisma.room.update({
        where: { id },
        data: {
          ...(newCloseAt ? { closeAt: newCloseAt } : {}),
          durationMinutes: room.durationMinutes + dto.extraMinutes,
        },
      }),
      ...activeAttempts.map((attempt) =>
        this.prisma.attempt.update({
          where: { id: attempt.id },
          data: { deadline: new Date(attempt.deadline.getTime() + extraMs) },
        }),
      ),
    ]);

    return {
      roomId: id,
      extraMinutes: dto.extraMinutes,
      newCloseAt,
      updatedAttempts: activeAttempts.length,
    };
  }

  async publishRoom(id: number, user: AuthenticatedUser) {
    const room = await this.prisma.room.findUnique({ where: { id } });
    if (!room) {
      throw new NotFoundException('Không tìm thấy phòng thi');
    }
    this.assertRoomOwner(room, user);

    if (room.status !== RoomStatus.closed) {
      throw new BadRequestException(
        'Chỉ có thể công bố kết quả sau khi phòng thi đã đóng',
      );
    }

    return this.prisma.room.update({
      where: { id },
      data: { status: RoomStatus.published },
    });
  }

  async joinByPin(dto: JoinRoomDto, student: AuthenticatedUser) {
    const pin = dto.pin.trim();
    if (!/^\d{6}$/.test(pin)) {
      throw new BadRequestException('Mã PIN phải gồm đúng 6 chữ số');
    }

    const room = await this.prisma.room.findFirst({
      where: {
        pin,
        status: { in: [RoomStatus.scheduled, RoomStatus.open] },
      },
      include: {
        owner: { select: { id: true, fullName: true } },
        class: { select: { id: true, name: true, courseCode: true } },
      },
    });

    if (!room) {
      throw new NotFoundException('Mã PIN không hợp lệ hoặc phòng thi đã đóng');
    }

    if (room.classId) {
      const membership = await this.prisma.classMember.findUnique({
        where: {
          classId_studentId: {
            classId: room.classId,
            studentId: student.id,
          },
        },
      });
      if (!membership) {
        throw new ForbiddenException(
          'Phòng thi này chỉ dành cho sinh viên thuộc lớp đã chỉ định',
        );
      }
    }

    const existingAttempt = await this.prisma.attempt.findUnique({
      where: {
        roomId_studentId: {
          roomId: room.id,
          studentId: student.id,
        },
      },
      select: { id: true, status: true, deadline: true, submittedAt: true },
    });

    const snapshot = room.examSnapshot as unknown as ExamSnapshot;

    return {
      room: {
        id: room.id,
        title: room.title,
        status: room.status,
        durationMinutes: room.durationMinutes,
        openAt: room.openAt,
        closeAt: room.closeAt,
        questionCount: snapshot.questions.length,
        proctorConfig: room.proctorConfig,
        resultVisibility: room.resultVisibility,
        teacherName: room.owner.fullName,
        className: room.class?.name ?? null,
      },
      existingAttempt,
      serverNow: new Date().toISOString(),
    };
  }
}

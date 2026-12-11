import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RoomStatus, UserRole } from '@prisma/client';
import { randomBytes } from 'crypto';
import type { AuthenticatedUser } from '../../common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateClassDto, JoinClassDto, UpdateClassDto } from './dto/class.dto';

const JOIN_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

@Injectable()
export class ClassesService {
  constructor(private readonly prisma: PrismaService) {}

  private generateCode(length = 8): string {
    const bytes = randomBytes(length);
    let out = '';
    for (let i = 0; i < length; i++) {
      out += JOIN_CODE_CHARS[bytes[i] % JOIN_CODE_CHARS.length];
    }
    return out;
  }

  private async generateUniqueJoinCode(): Promise<string> {
    for (let attempt = 0; attempt < 15; attempt++) {
      const code = this.generateCode(8);
      const exists = await this.prisma.class.findUnique({
        where: { joinCode: code },
        select: { id: true },
      });
      if (!exists) return code;
    }
    throw new ConflictException(
      'Không thể sinh mã lớp duy nhất, vui lòng thử lại',
    );
  }

  private assertOwnerOrAdmin(teacherId: number, user: AuthenticatedUser) {
    if (user.role !== UserRole.admin && teacherId !== user.id) {
      throw new ForbiddenException('Bạn không có quyền quản lý lớp học này');
    }
  }

  async findAll(user: AuthenticatedUser) {
    if (user.role === UserRole.student) {
      const memberships = await this.prisma.classMember.findMany({
        where: { studentId: user.id },
        orderBy: { joinedAt: 'desc' },
        include: {
          class: {
            include: {
              teacher: {
                select: { id: true, fullName: true, email: true },
              },
              _count: {
                select: { members: true, rooms: true },
              },
              rooms: {
                where: {
                  status: { in: [RoomStatus.open, RoomStatus.scheduled] },
                },
                orderBy: { createdAt: 'desc' },
                select: {
                  id: true,
                  title: true,
                  pin: true,
                  status: true,
                  durationMinutes: true,
                  openAt: true,
                  closeAt: true,
                },
              },
            },
          },
        },
      });

      return memberships.map((m) => ({
        id: m.class.id,
        teacherId: m.class.teacherId,
        name: m.class.name,
        courseCode: m.class.courseCode,
        semester: m.class.semester,
        joinCode: m.class.joinCode,
        createdAt: m.class.createdAt,
        joinedAt: m.joinedAt,
        teacher: m.class.teacher,
        memberCount: m.class._count.members,
        roomCount: m.class._count.rooms,
        activeRooms: m.class.rooms,
      }));
    }

    const classes = await this.prisma.class.findMany({
      where: user.role === UserRole.admin ? {} : { teacherId: user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        teacher: {
          select: { id: true, fullName: true, email: true },
        },
        _count: {
          select: { members: true, rooms: true },
        },
      },
    });

    return classes.map((c) => ({
      id: c.id,
      teacherId: c.teacherId,
      name: c.name,
      courseCode: c.courseCode,
      semester: c.semester,
      joinCode: c.joinCode,
      createdAt: c.createdAt,
      teacher: c.teacher,
      memberCount: c._count.members,
      roomCount: c._count.rooms,
    }));
  }

  async findOne(id: number, user: AuthenticatedUser) {
    const cls = await this.prisma.class.findUnique({
      where: { id },
      include: {
        teacher: {
          select: { id: true, fullName: true, email: true },
        },
        members: {
          orderBy: { joinedAt: 'desc' },
          include: {
            student: {
              select: {
                id: true,
                fullName: true,
                email: true,
                studentCode: true,
                status: true,
              },
            },
          },
        },
        rooms: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            title: true,
            pin: true,
            status: true,
            durationMinutes: true,
            createdAt: true,
          },
        },
      },
    });

    if (!cls) {
      throw new NotFoundException(`Không tìm thấy lớp học #${id}`);
    }

    if (user.role === UserRole.student) {
      const isMember = cls.members.some((m) => m.studentId === user.id);
      if (!isMember) {
        throw new ForbiddenException('Bạn chưa tham gia lớp học này');
      }
    } else {
      this.assertOwnerOrAdmin(cls.teacherId, user);
    }

    return {
      id: cls.id,
      teacherId: cls.teacherId,
      name: cls.name,
      courseCode: cls.courseCode,
      semester: cls.semester,
      joinCode: cls.joinCode,
      createdAt: cls.createdAt,
      teacher: cls.teacher,
      memberCount: cls.members.length,
      members: cls.members.map((m) => ({
        studentId: m.studentId,
        joinedAt: m.joinedAt,
        ...m.student,
      })),
      rooms: cls.rooms,
    };
  }

  async create(dto: CreateClassDto, user: AuthenticatedUser) {
    const joinCode = await this.generateUniqueJoinCode();
    const created = await this.prisma.class.create({
      data: {
        teacherId: user.id,
        name: dto.name.trim(),
        courseCode: dto.courseCode?.trim() || null,
        semester: dto.semester?.trim() || null,
        joinCode,
      },
      include: {
        teacher: { select: { id: true, fullName: true, email: true } },
      },
    });

    return {
      id: created.id,
      teacherId: created.teacherId,
      name: created.name,
      courseCode: created.courseCode,
      semester: created.semester,
      joinCode: created.joinCode,
      createdAt: created.createdAt,
      teacher: created.teacher,
      memberCount: 0,
      roomCount: 0,
    };
  }

  async update(id: number, dto: UpdateClassDto, user: AuthenticatedUser) {
    const existing = await this.prisma.class.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy lớp học #${id}`);
    }
    this.assertOwnerOrAdmin(existing.teacherId, user);

    await this.prisma.class.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.courseCode !== undefined
          ? { courseCode: dto.courseCode ? dto.courseCode.trim() : null }
          : {}),
        ...(dto.semester !== undefined
          ? { semester: dto.semester ? dto.semester.trim() : null }
          : {}),
      },
    });

    return this.findOne(id, user);
  }

  async remove(id: number, user: AuthenticatedUser) {
    const existing = await this.prisma.class.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy lớp học #${id}`);
    }
    this.assertOwnerOrAdmin(existing.teacherId, user);

    await this.prisma.class.delete({ where: { id } });
    return { message: 'Đã xóa lớp học thành công', id };
  }

  async joinByCode(dto: JoinClassDto, user: AuthenticatedUser) {
    const code = dto.joinCode.trim().toUpperCase();
    const cls = await this.prisma.class.findUnique({
      where: { joinCode: code },
      include: {
        teacher: { select: { id: true, fullName: true, email: true } },
      },
    });

    if (!cls) {
      throw new NotFoundException(`Không tìm thấy lớp học với mã "${code}"`);
    }

    const existingMember = await this.prisma.classMember.findUnique({
      where: {
        classId_studentId: {
          classId: cls.id,
          studentId: user.id,
        },
      },
    });

    if (existingMember) {
      return {
        message: `Bạn đã là thành viên của lớp "${cls.name}"`,
        alreadyMember: true,
        class: cls,
      };
    }

    await this.prisma.classMember.create({
      data: {
        classId: cls.id,
        studentId: user.id,
      },
    });

    return {
      message: `Tham gia lớp "${cls.name}" thành công!`,
      alreadyMember: false,
      class: cls,
    };
  }

  async removeMember(
    classId: number,
    studentId: number,
    user: AuthenticatedUser,
  ) {
    const existing = await this.prisma.class.findUnique({
      where: { id: classId },
    });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy lớp học #${classId}`);
    }
    this.assertOwnerOrAdmin(existing.teacherId, user);

    const member = await this.prisma.classMember.findUnique({
      where: {
        classId_studentId: {
          classId,
          studentId,
        },
      },
    });

    if (!member) {
      throw new NotFoundException('Sinh viên không thuộc lớp học này');
    }

    await this.prisma.classMember.delete({
      where: {
        classId_studentId: {
          classId,
          studentId,
        },
      },
    });

    return { message: 'Đã xóa sinh viên khỏi lớp', classId, studentId };
  }
}

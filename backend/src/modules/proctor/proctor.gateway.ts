import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { AttemptStatus, CheatType, UserStatus } from '@prisma/client';
import type { Server, Socket } from 'socket.io';
import type { AuthenticatedUser } from '../../common';
import { PrismaService } from '../../prisma/prisma.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';
import { ProctorService, type ViolationResult } from './proctor.service';

interface SocketData {
  user?: AuthenticatedUser | null;
  authPromise?: Promise<AuthenticatedUser | null>;
  attemptId?: number;
  roomId?: number;
}

@Injectable()
@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    credentials: true,
  },
})
export class ProctorGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ProctorGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly proctorService: ProctorService,
  ) {}

  handleConnection(client: Socket) {
    const data = client.data as SocketData;
    data.authPromise = this.authenticateClient(client);
  }

  private async authenticateClient(
    client: Socket,
  ): Promise<AuthenticatedUser | null> {
    try {
      const authToken =
        typeof client.handshake.auth?.token === 'string'
          ? client.handshake.auth.token
          : undefined;
      const headerAuth = client.handshake.headers?.authorization;
      const bearerToken =
        typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')
          ? headerAuth.slice(7)
          : undefined;
      const token = authToken ?? bearerToken;

      if (!token) {
        client.disconnect(true);
        return null;
      }

      const secret =
        this.configService.get<string>('JWT_ACCESS_SECRET') ??
        'quizguard-dev-access-secret-2026';

      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret,
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          email: true,
          fullName: true,
          studentCode: true,
          avatarUrl: true,
          role: true,
          status: true,
        },
      });

      if (!user || user.status !== UserStatus.active) {
        client.disconnect(true);
        return null;
      }

      (client.data as SocketData).user = user;
      return user;
    } catch {
      client.disconnect(true);
      return null;
    }
  }

  async handleDisconnect(client: Socket) {
    const data = client.data as SocketData;
    if (!data.attemptId || !data.roomId) return;

    try {
      const attempt = await this.prisma.attempt.findUnique({
        where: { id: data.attemptId },
        select: { status: true },
      });
      if (attempt?.status === AttemptStatus.in_progress) {
        this.server
          .to(`room:${data.roomId}:proctor`)
          .emit('monitor:student_update', {
            attemptId: data.attemptId,
            status: 'disconnected',
          });
      }
    } catch (err) {
      this.logger.warn(`handleDisconnect error: ${String(err)}`);
    }
  }

  private async getUser(client: Socket): Promise<AuthenticatedUser> {
    const data = client.data as SocketData;
    if (data.user) {
      return data.user;
    }
    if (data.authPromise) {
      const resolved = await data.authPromise;
      if (resolved) return resolved;
    }
    throw new WsException('Chưa xác thực kết nối WebSocket');
  }

  @SubscribeMessage('attempt:join')
  async handleAttemptJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { attemptId: number },
  ) {
    const user = await this.getUser(client);
    const attemptId = Number(payload?.attemptId);
    if (!attemptId) {
      throw new WsException('Thiếu attemptId');
    }

    const attempt = await this.proctorService.verifyStudentAttempt(
      attemptId,
      user.id,
    );

    const data = client.data as SocketData;
    data.attemptId = attempt.id;
    data.roomId = attempt.roomId;

    await client.join(`attempt:${attempt.id}`);
    await client.join(`room:${attempt.roomId}:students`);

    this.server
      .to(`room:${attempt.roomId}:proctor`)
      .emit('monitor:student_joined', {
        attemptId: attempt.id,
        student: attempt.student,
        status: attempt.status,
      });

    return { ok: true, attemptId: attempt.id, roomId: attempt.roomId };
  }

  @SubscribeMessage('monitor:join')
  async handleMonitorJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: number },
  ) {
    const user = await this.getUser(client);
    const roomId = Number(payload?.roomId);
    if (!roomId) {
      throw new WsException('Thiếu roomId');
    }

    await this.proctorService.verifyTeacherRoom(roomId, user);
    await client.join(`room:${roomId}:proctor`);

    return { ok: true, roomId };
  }

  @SubscribeMessage('monitor:announce')
  async handleMonitorAnnounce(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId: number; message: string },
  ) {
    const user = await this.getUser(client);
    const roomId = Number(payload?.roomId);
    const message = payload?.message?.trim();
    if (!roomId || !message) {
      throw new WsException('Thiếu roomId hoặc nội dung thông báo');
    }

    await this.proctorService.verifyTeacherRoom(roomId, user);
    this.server.to(`room:${roomId}:students`).emit('room:announcement', {
      message,
      sentAt: new Date().toISOString(),
    });

    return { ok: true };
  }

  @SubscribeMessage('proctor:heartbeat')
  async handleHeartbeat(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: { attemptId: number; answered?: number; currentIndex?: number },
  ) {
    const user = await this.getUser(client);
    const attemptId = Number(payload?.attemptId);
    if (!attemptId) return;

    const data = client.data as SocketData;
    let roomId = data.roomId;
    if (!roomId || data.attemptId !== attemptId) {
      const attempt = await this.proctorService.verifyStudentAttempt(
        attemptId,
        user.id,
      );
      roomId = attempt.roomId;
      data.attemptId = attempt.id;
      data.roomId = roomId;
    }

    this.server.to(`room:${roomId}:proctor`).emit('monitor:progress', {
      attemptId,
      answered: payload.answered ?? 0,
      currentIndex: payload.currentIndex ?? 0,
    });
  }

  @SubscribeMessage('proctor:violation')
  async handleViolation(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: {
      attemptId: number;
      type: CheatType;
      duration?: number;
      durationMs?: number;
      questionIndex?: number;
      at?: number;
    },
  ) {
    const user = await this.getUser(client);
    const attemptId = Number(payload?.attemptId);
    if (!attemptId || !payload?.type) {
      throw new WsException('Dữ liệu vi phạm không hợp lệ');
    }

    const result = await this.proctorService.recordViolation(
      attemptId,
      user.id,
      {
        type: payload.type,
        durationMs: payload.durationMs ?? payload.duration,
        questionIndex: payload.questionIndex,
        at: payload.at,
      },
    );

    this.emitViolationSideEffects(result);
    return {
      deduplicated: result.deduplicated,
      violationCount: result.violationCount,
      maxViolations: result.maxViolations,
      attemptStatus: result.attemptStatus,
    };
  }

  emitViolationSideEffects(result: ViolationResult) {
    if (result.deduplicated || !result.violation) return;

    const attemptRoom = `attempt:${result.attemptId}`;
    const proctorRoom = `room:${result.roomId}:proctor`;

    this.server.to(attemptRoom).emit('proctor:warning', {
      count: result.violationCount,
      max: result.maxViolations,
      type: result.violation.type,
      message: `Phát hiện vi phạm (${result.violationCount}/${result.maxViolations}).`,
    });

    this.server.to(proctorRoom).emit('monitor:violation', {
      attemptId: result.attemptId,
      student: result.student,
      type: result.violation.type,
      duration: result.violation.durationMs,
      severity: result.violation.severity,
      questionIndex: result.violation.questionIndex,
      occurredAt: result.violation.occurredAt,
      count: result.violationCount,
    });

    if (result.actionTaken === 'locked') {
      this.server.to(attemptRoom).emit('attempt:locked', {
        reason: 'Bạn đã vượt quá số lần vi phạm cho phép.',
      });
      this.server.to(proctorRoom).emit('monitor:student_update', {
        attemptId: result.attemptId,
        status: AttemptStatus.locked,
      });
    } else if (result.actionTaken === 'auto_submitted') {
      this.server.to(attemptRoom).emit('attempt:force_submitted', {
        reason: 'Bài thi đã tự động nộp do vượt quá số lần vi phạm cho phép.',
      });
      this.server.to(proctorRoom).emit('monitor:student_update', {
        attemptId: result.attemptId,
        status: AttemptStatus.auto_submitted,
      });
    }
  }

  emitAttemptUnlocked(attemptId: number, roomId: number, reason?: string) {
    this.server.to(`attempt:${attemptId}`).emit('attempt:unlocked', {
      reason: reason ?? 'Giảng viên đã mở khóa bài thi cho bạn.',
    });
    this.server.to(`room:${roomId}:proctor`).emit('monitor:student_update', {
      attemptId,
      status: AttemptStatus.in_progress,
    });
  }

  emitAttemptExtended(attemptId: number, deadline: string) {
    this.server.to(`attempt:${attemptId}`).emit('attempt:deadline_updated', {
      deadline,
    });
  }

  emitAttemptForceSubmitted(
    attemptId: number,
    roomId: number,
    reason?: string,
  ) {
    this.server.to(`attempt:${attemptId}`).emit('attempt:force_submitted', {
      reason: reason ?? 'Giảng viên đã buộc nộp bài thi của bạn.',
    });
    this.server.to(`room:${roomId}:proctor`).emit('monitor:student_update', {
      attemptId,
      status: AttemptStatus.auto_submitted,
    });
  }

  emitStudentStatusUpdate(
    attemptId: number,
    roomId: number,
    status: AttemptStatus,
  ) {
    this.server?.to(`room:${roomId}:proctor`).emit('monitor:student_update', {
      attemptId,
      status,
    });
  }
}

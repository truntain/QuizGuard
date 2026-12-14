import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { AiJobStatus, UserRole } from '@prisma/client';
import type { Server, Socket } from 'socket.io';
import { PrismaService } from '../../prisma/prisma.service';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

export interface AiProgressEventPayload {
  jobId: number;
  status: AiJobStatus;
  progress: number;
  doneChunks: number;
  totalChunks: number;
  generatedCount: number;
}

export interface AiDoneEventPayload extends AiProgressEventPayload {
  error: string | null;
}

@Injectable()
@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    credentials: true,
  },
})
export class AiGateway {
  @WebSocketServer()
  server?: Server;

  private readonly logger = new Logger(AiGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private roomName(jobId: number): string {
    return `ai:job:${jobId}`;
  }

  private async verifySocketUser(client: Socket): Promise<JwtPayload> {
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
      throw new WsException('Thiếu Access Token để theo dõi AI Job');
    }

    const secret =
      this.configService.get<string>('JWT_ACCESS_SECRET') ??
      'quizguard-dev-access-secret-2026';

    try {
      return await this.jwtService.verifyAsync<JwtPayload>(token, { secret });
    } catch {
      throw new WsException('Access Token không hợp lệ hoặc đã hết hạn');
    }
  }

  @SubscribeMessage('ai:join')
  async handleJoinJob(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { jobId?: number },
  ) {
    const jobId = Number(body?.jobId);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      throw new WsException('jobId không hợp lệ');
    }

    const user = await this.verifySocketUser(client);
    const job = await this.prisma.aiJob.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new WsException('Không tìm thấy phiên sinh câu hỏi AI');
    }
    if (job.teacherId !== user.sub && user.role !== UserRole.admin) {
      throw new WsException('Bạn không có quyền theo dõi phiên AI này');
    }

    const room = this.roomName(jobId);
    await client.join(room);
    this.logger.debug(`User #${user.sub} joined ${room}`);

    // Gửi ngay trạng thái hiện tại để tránh lỡ sự kiện nếu job đã chạy xong trước khi client join
    const snapshot: AiDoneEventPayload = {
      jobId: job.id,
      status: job.status,
      progress: job.progress,
      doneChunks: job.doneChunks,
      totalChunks: job.totalChunks,
      generatedCount: job.generatedCount,
      error: job.error,
    };

    if (
      job.status === AiJobStatus.done ||
      job.status === AiJobStatus.partial ||
      job.status === AiJobStatus.failed
    ) {
      client.emit('ai:done', snapshot);
    } else {
      client.emit('ai:progress', {
        jobId: snapshot.jobId,
        status: snapshot.status,
        progress: snapshot.progress,
        doneChunks: snapshot.doneChunks,
        totalChunks: snapshot.totalChunks,
        generatedCount: snapshot.generatedCount,
      });
    }

    return { joined: true, jobId };
  }

  emitProgress(payload: AiProgressEventPayload) {
    this.server?.to(this.roomName(payload.jobId)).emit('ai:progress', payload);
  }

  emitDone(payload: AiDoneEventPayload) {
    this.server?.to(this.roomName(payload.jobId)).emit('ai:done', payload);
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { AttemptStatus, RoomStatus } from '@prisma/client';
import { AttemptsService } from '../modules/attempts/attempts.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RoomSchedulerJob {
  private readonly logger = new Logger(RoomSchedulerJob.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly attemptsService: AttemptsService,
  ) {}

  /**
   * Chạy mỗi 10 giây:
   * 1. Tự mở phòng scheduled khi đến giờ openAt
   * 2. Tự đóng phòng open khi quá giờ closeAt và thu bài còn lại của phòng đó
   * 3. BR-05: Tự thu bài & chấm điểm các attempt quá deadline + 5s
   */
  @Cron('*/10 * * * * *')
  async handleRoomAndAttemptSchedule() {
    try {
      const now = new Date();

      const opened = await this.prisma.room.updateMany({
        where: {
          status: RoomStatus.scheduled,
          openAt: { lte: now },
        },
        data: { status: RoomStatus.open },
      });

      if (opened.count > 0) {
        this.logger.log(`Auto-opened ${opened.count} scheduled room(s)`);
      }

      const expiringRooms = await this.prisma.room.findMany({
        where: {
          status: RoomStatus.open,
          closeAt: { lte: now },
        },
        select: { id: true },
      });

      if (expiringRooms.length > 0) {
        const roomIds = expiringRooms.map((r) => r.id);
        await this.prisma.room.updateMany({
          where: { id: { in: roomIds } },
          data: { status: RoomStatus.closed },
        });

        const remainingAttempts = await this.prisma.attempt.findMany({
          where: {
            roomId: { in: roomIds },
            status: { in: [AttemptStatus.in_progress, AttemptStatus.locked] },
          },
          select: { id: true },
        });

        for (const att of remainingAttempts) {
          await this.attemptsService.gradeAndFinalizeAttempt(
            att.id,
            AttemptStatus.auto_submitted,
          );
        }

        this.logger.log(
          `Auto-closed ${roomIds.length} room(s), auto-submitted ${remainingAttempts.length} attempt(s)`,
        );
      }

      const submittedCount =
        await this.attemptsService.autoSubmitExpiredAttempts();
      if (submittedCount > 0) {
        this.logger.log(`Auto-submitted ${submittedCount} expired attempt(s)`);
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.error(`Scheduler tick failed: ${msg}`);
    }
  }
}

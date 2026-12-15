import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type ConnectionOptions, Queue, Worker } from 'bullmq';

export interface AiQueueJobData {
  jobId: number;
  teacherId: number;
  chunks: Array<{
    index: number;
    startPage: number;
    endPage: number;
    chapterTitle?: string;
    text: string;
    imageUrl: string | null;
    imageBase64?: string;
    images: Array<{
      page: number;
      url: string;
      base64?: string;
      mimeType: string;
    }>;
  }>;
  options: {
    count: number;
    difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
    questionType: 'single' | 'multiple' | 'mixed';
    language: 'vi' | 'en';
    tags: string[];
  };
}

export const AI_QUEUE_NAME = 'ai-question-generation';

@Injectable()
export class AiQueueService implements OnModuleDestroy {
  private readonly logger = new Logger(AiQueueService.name);
  private readonly redisUrl: string;
  private queue: Queue<AiQueueJobData> | null = null;
  private worker: Worker<AiQueueJobData> | null = null;
  private processor: ((data: AiQueueJobData) => Promise<void>) | null = null;

  constructor(private readonly configService: ConfigService) {
    this.redisUrl = (this.configService.get<string>('REDIS_URL') ?? '').trim();
  }

  private parseConnection(urlStr: string): ConnectionOptions {
    const parsed = new URL(urlStr);
    return {
      host: parsed.hostname,
      port: Number(parsed.port || 6379),
      username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
      password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
      tls: parsed.protocol === 'rediss:' ? {} : undefined,
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    };
  }

  /**
   * Đăng ký hàm xử lý AiWorker. Nếu REDIS_URL đã cấu hình, khởi chạy BullMQ Queue + Worker;
   * nếu chưa có REDIS_URL, tự động dùng chế độ chạy nền in-process để không làm lỗi môi trường dev.
   */
  registerProcessor(handler: (data: AiQueueJobData) => Promise<void>) {
    this.processor = handler;

    if (!this.redisUrl) {
      this.logger.log(
        'REDIS_URL chưa được cấu hình — AI Job sẽ chạy nền trực tiếp (in-process).',
      );
      return;
    }

    if (this.queue && this.worker) return;

    try {
      const connection = this.parseConnection(this.redisUrl);

      this.queue = new Queue<AiQueueJobData>(AI_QUEUE_NAME, {
        connection,
        defaultJobOptions: {
          attempts: 2,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: 100,
          removeOnFail: 100,
        },
      });

      this.worker = new Worker<AiQueueJobData>(
        AI_QUEUE_NAME,
        async (job) => {
          if (!this.processor) return;
          await this.processor(job.data);
        },
        {
          connection,
          concurrency: 2,
        },
      );

      this.worker.on('completed', (job) => {
        this.logger.debug(`BullMQ hoàn thành AI Job #${job.data.jobId}`);
      });

      this.worker.on('failed', (job, err) => {
        this.logger.warn(
          `BullMQ AI Job #${job?.data?.jobId ?? '?'} lỗi: ${err.message}`,
        );
      });

      this.worker.on('error', (err) => {
        this.logger.warn(`BullMQ Worker error: ${err.message}`);
      });

      this.logger.log(
        `Đã kết nối BullMQ + Redis (${new URL(this.redisUrl).hostname}) cho hàng đợi "${AI_QUEUE_NAME}" (concurrency=2).`,
      );
    } catch (err) {
      this.logger.warn(
        `Không thể khởi tạo BullMQ/Redis (${err instanceof Error ? err.message : String(err)}) — chuyển sang chạy in-process.`,
      );
      this.queue = null;
      this.worker = null;
    }
  }

  isRedisQueueEnabled(): boolean {
    return this.queue !== null && this.worker !== null;
  }

  async enqueue(data: AiQueueJobData): Promise<'bullmq' | 'in_process'> {
    if (this.queue) {
      try {
        await this.queue.add('generate-questions', data, {
          jobId: `ai-job-${data.jobId}-${Date.now()}`,
        });
        return 'bullmq';
      } catch (err) {
        this.logger.warn(
          `Đẩy job #${data.jobId} vào BullMQ thất bại (${err instanceof Error ? err.message : String(err)}) — chạy fallback in-process.`,
        );
      }
    }

    if (this.processor) {
      void this.processor(data);
    }
    return 'in_process';
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.queue?.close();
  }
}

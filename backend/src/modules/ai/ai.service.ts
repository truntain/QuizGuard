import { createHash } from 'crypto';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { extname, join } from 'path';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AiJobStatus,
  Difficulty,
  Prisma,
  QuestionSource,
  QuestionStatus,
  QuestionType,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AiGateway } from './ai.gateway';
import { AiQueueService } from './ai-queue.service';
import { ApproveAiQuestionsDto } from './dto/approve-ai-questions.dto';
import { CreateAiJobDto } from './dto/create-ai-job.dto';

export interface UploadedImageFile {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

interface ChunkImage {
  page: number;
  url: string;
  base64?: string;
  mimeType: string;
}

interface TextChunk {
  index: number;
  startPage: number;
  endPage: number;
  chapterTitle?: string;
  text: string;
  imageUrl: string | null;
  imageBase64?: string;
  images: ChunkImage[];
}

interface GeneratedQuestionPayload {
  content: string;
  type: 'single' | 'multiple';
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
  sourcePage?: number;
  imageRef?: number | null;
  options: { content: string; isCorrect: boolean }[];
}

const QUESTION_INCLUDE = {
  options: { orderBy: { orderIndex: 'asc' as const } },
  tags: { orderBy: { name: 'asc' as const } },
} satisfies Prisma.QuestionInclude;

@Injectable()
export class AiService implements OnModuleInit {
  private readonly logger = new Logger(AiService.name);
  private readonly openaiApiKey: string;
  private readonly openaiModel: string;
  private readonly geminiApiKey: string;
  private readonly knowledgeCache = new Map<
    string,
    { chunks: TextChunk[]; totalSavedImages: number; cachedAt: number }
  >();

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    @Optional() private readonly aiGateway?: AiGateway,
    @Optional() private readonly aiQueue?: AiQueueService,
  ) {
    this.openaiApiKey = (
      this.configService.get<string>('OPENAI_API_KEY') ?? ''
    ).trim();
    this.openaiModel =
      (this.configService.get<string>('OPENAI_MODEL') ?? '').trim() ||
      'gpt-4o-mini';
    this.geminiApiKey = (
      this.configService.get<string>('GEMINI_API_KEY') ?? ''
    ).trim();
  }

  onModuleInit() {
    this.aiQueue?.registerProcessor(async (data) => {
      await this.processJob(data.jobId, data.teacherId, data.chunks, data.options);
    });
  }

  private getProviderMode(): 'openai' | 'gemini' | 'fallback_demo' {
    if (this.openaiApiKey) return 'openai';
    if (this.geminiApiKey) return 'gemini';
    return 'fallback_demo';
  }

  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(Boolean).length;
  }

  private normalizeTags(tags?: string[]): string[] {
    if (!tags) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of tags) {
      const cleaned = raw.trim().replace(/^#+/, '').trim();
      if (!cleaned) continue;
      const key = cleaned.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(cleaned);
      }
    }
    return out;
  }

  private ensureUploadsDir(): string {
    const dir = join(process.cwd(), 'uploads', 'ai');
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    return dir;
  }

  private persistUploadedImages(
    teacherId: number,
    files: UploadedImageFile[],
  ): Map<string, { url: string; base64: string; mimeType: string }> {
    const map = new Map<
      string,
      { url: string; base64: string; mimeType: string }
    >();
    if (!files || files.length === 0) return map;

    const dir = this.ensureUploadsDir();
    const stamp = Date.now();

    files.forEach((file, idx) => {
      if (!file.buffer || file.buffer.length === 0) return;
      const ext = extname(file.originalname || '').toLowerCase() || '.webp';
      const safeExt = ['.webp', '.png', '.jpg', '.jpeg'].includes(ext)
        ? ext
        : '.webp';
      const baseKey = (file.originalname || `img_${idx}`).replace(
        /\.[^.]+$/,
        '',
      );
      const safeBase = baseKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
      const storedName = `t${teacherId}-${stamp}-${idx}-${safeBase}${safeExt}`;
      const fullPath = join(dir, storedName);
      writeFileSync(fullPath, file.buffer);

      const entry = {
        url: `/uploads/ai/${storedName}`,
        base64: file.buffer.toString('base64'),
        mimeType: file.mimetype || 'image/webp',
      };
      map.set(file.originalname, entry);
      map.set(baseKey, entry);
    });

    return map;
  }

  private persistBase64Image(
    teacherId: number,
    page: number,
    base64: string,
  ): { url: string; base64: string; mimeType: string } {
    const dir = this.ensureUploadsDir();
    const storedName = `t${teacherId}-${Date.now()}-p${page}.webp`;
    const buffer = Buffer.from(base64, 'base64');
    writeFileSync(join(dir, storedName), buffer);
    return {
      url: `/uploads/ai/${storedName}`,
      base64,
      mimeType: 'image/webp',
    };
  }

  /**
   * Nhận diện tiêu đề Chương / Bài / Phần / Chapter ở đầu trang hoặc đầu dòng
   */
  private detectChapterHeading(text: string): string | null {
    const trimmed = text.trim();
    if (!trimmed) return null;
    const firstSegment = trimmed.split(/\r?\n/)[0].slice(0, 140).trim();
    const match = firstSegment.match(
      /^(?:chương|bài|phần|chapter|part|module|unit|lecture)\s+(?:[0-9]+|[ivxlcdm]+)\b[^\n.!?]{0,80}/i,
    );
    return match ? match[0].trim() : null;
  }

  /**
   * Chia 1 nhóm trang theo cửa sổ ~3000 từ, chồng lấn 200 từ
   */
  private splitPagesByWindow(
    pages: Array<{ page: number; text: string; pageImages: ChunkImage[] }>,
    targetWords = 3000,
    overlapWords = 200,
    chapterTitle?: string,
  ): TextChunk[] {
    if (pages.length === 0) return [];
    const chunks: TextChunk[] = [];
    let currentWords: string[] = [];
    let startPage = pages[0].page;
    let endPage = pages[0].page;
    let chunkImages: ChunkImage[] = [];

    for (const p of pages) {
      const words = p.text.trim().split(/\s+/).filter(Boolean);
      if (p.pageImages.length > 0) {
        chunkImages.push(...p.pageImages);
      }
      endPage = p.page;

      for (const w of words) {
        currentWords.push(w);
        if (currentWords.length >= targetWords) {
          chunks.push({
            index: chunks.length,
            startPage,
            endPage,
            ...(chapterTitle ? { chapterTitle } : {}),
            text: currentWords.join(' '),
            imageUrl: chunkImages[0]?.url ?? null,
            imageBase64: chunkImages[0]?.base64,
            images: chunkImages,
          });
          currentWords = currentWords.slice(-overlapWords);
          startPage = p.page;
          chunkImages = [];
        }
      }
    }

    if (currentWords.length > 0) {
      chunks.push({
        index: chunks.length,
        startPage,
        endPage,
        ...(chapterTitle ? { chapterTitle } : {}),
        text: currentWords.join(' '),
        imageUrl: chunkImages[0]?.url ?? null,
        imageBase64: chunkImages[0]?.base64,
        images: chunkImages,
      });
    }

    return chunks;
  }

  /**
   * Công thức phân bổ số câu theo upload-pipeline.md:
   * n_i = round(N * (w_i + 150 * img_i) / sum(w_j + 150 * img_j))
   * Phần dư do làm tròn cộng/trừ vào chunk có trọng số lớn nhất.
   */
  allocateQuestionsAcrossChunks(
    chunks: Array<{ text: string; images?: unknown[] }>,
    totalCount: number,
  ): number[] {
    if (chunks.length === 0 || totalCount <= 0) {
      return chunks.map(() => 0);
    }

    const weights = chunks.map((c) => {
      const words = this.countWords(c.text);
      const imgCount = c.images?.length ?? 0;
      return Math.max(1, words + 150 * imgCount);
    });
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);

    const allocations = weights.map((w) =>
      Math.round((totalCount * w) / totalWeight),
    );

    let diff = totalCount - allocations.reduce((sum, n) => sum + n, 0);

    // Sắp xếp chỉ số chunk theo trọng số giảm dần để bù/bớt phần dư làm tròn
    const sortedIndices = weights
      .map((w, idx) => ({ w, idx }))
      .sort((a, b) => b.w - a.w)
      .map((item) => item.idx);

    let cursor = 0;
    while (diff !== 0 && sortedIndices.length > 0) {
      const targetIdx = sortedIndices[cursor % sortedIndices.length];
      if (diff > 0) {
        allocations[targetIdx]++;
        diff--;
      } else if (allocations[targetIdx] > 0) {
        allocations[targetIdx]--;
        diff++;
      }
      cursor++;
      if (cursor > sortedIndices.length * (Math.abs(diff) + 2)) break;
    }

    return allocations;
  }

  /**
   * Chia tài liệu theo cấu trúc Chương (nếu nhận diện được >= 2 chương),
   * chương quá dài (> 3500 từ) mới cắt cửa sổ ~3000 từ (chồng lấn 200 từ),
   * kết hợp Chunk Sampling khi số chunk K > N.
   */
  private buildChunks(
    dto: CreateAiJobDto,
    maxChunks: number,
    teacherId: number,
    uploadedMap: Map<string, { url: string; base64: string; mimeType: string }>,
  ): { chunks: TextChunk[]; totalSavedImages: number } {
    const pages =
      dto.pages && dto.pages.length > 0
        ? dto.pages
        : dto.text?.trim()
          ? [{ page: 1, text: dto.text.trim(), imageUrl: null }]
          : [];

    if (pages.length === 0) {
      throw new BadRequestException(
        'Vui lòng cung cấp văn bản (text) hoặc danh sách trang (pages) để sinh câu hỏi',
      );
    }

    let totalSavedImages = 0;
    const preparedPages = pages.map((p) => {
      const pageImages: ChunkImage[] = [];

      if (p.images && p.images.length > 0) {
        for (const key of p.images) {
          const found = uploadedMap.get(key);
          if (found) {
            pageImages.push({
              page: p.page,
              url: found.url,
              base64: found.base64,
              mimeType: found.mimeType,
            });
            totalSavedImages++;
          }
        }
      } else if (p.imageBase64) {
        const persisted = this.persistBase64Image(
          teacherId,
          p.page,
          p.imageBase64,
        );
        pageImages.push({
          page: p.page,
          url: persisted.url,
          base64: persisted.base64,
          mimeType: persisted.mimeType,
        });
        totalSavedImages++;
      } else if (p.imageUrl) {
        pageImages.push({
          page: p.page,
          url: p.imageUrl,
          mimeType: 'image/webp',
        });
        totalSavedImages++;
      }

      return {
        page: p.page,
        text: p.text,
        pageImages,
        heading: this.detectChapterHeading(p.text),
      };
    });

    // Nhóm theo Chương nếu phát hiện ít nhất 2 tiêu đề chương/bài khác nhau
    const headingCount = preparedPages.filter((p) => Boolean(p.heading)).length;
    const rawChunks: TextChunk[] = [];

    if (headingCount >= 2) {
      const chapters: Array<{
        title?: string;
        pages: Array<{ page: number; text: string; pageImages: ChunkImage[] }>;
      }> = [];

      for (const p of preparedPages) {
        if (p.heading || chapters.length === 0) {
          chapters.push({
            title: p.heading ?? undefined,
            pages: [p],
          });
        } else {
          chapters[chapters.length - 1].pages.push(p);
        }
      }

      const maxChapterWords = 3500;
      for (const chapter of chapters) {
        const chapterWords = chapter.pages.reduce(
          (sum, p) => sum + this.countWords(p.text),
          0,
        );
        if (chapterWords <= maxChapterWords) {
          const combinedText = chapter.pages.map((p) => p.text.trim()).join('\n');
          const combinedImages = chapter.pages.flatMap((p) => p.pageImages);
          if (combinedText.trim()) {
            rawChunks.push({
              index: rawChunks.length,
              startPage: chapter.pages[0].page,
              endPage: chapter.pages[chapter.pages.length - 1].page,
              ...(chapter.title ? { chapterTitle: chapter.title } : {}),
              text: combinedText,
              imageUrl: combinedImages[0]?.url ?? null,
              imageBase64: combinedImages[0]?.base64,
              images: combinedImages,
            });
          }
        } else {
          const subChunks = this.splitPagesByWindow(
            chapter.pages,
            3000,
            200,
            chapter.title,
          );
          for (const sub of subChunks) {
            rawChunks.push({ ...sub, index: rawChunks.length });
          }
        }
      }
    } else {
      rawChunks.push(...this.splitPagesByWindow(preparedPages, 3000, 200));
    }

    // Chunk Sampling: nếu số chunk K > N, lấy mẫu phân bố đều tối đa N chunk
    if (rawChunks.length <= maxChunks) {
      return { chunks: rawChunks, totalSavedImages };
    }

    const sampled: TextChunk[] = [];
    const step = rawChunks.length / maxChunks;
    for (let i = 0; i < maxChunks; i++) {
      const idx = Math.min(rawChunks.length - 1, Math.floor(i * step));
      sampled.push({ ...rawChunks[idx], index: i });
    }
    return { chunks: sampled, totalSavedImages };
  }

  private computeContentHash(dto: CreateAiJobDto): string {
    const hash = createHash('sha256');
    if (dto.pages && dto.pages.length > 0) {
      for (const p of dto.pages) {
        hash.update(`p:${p.page}|`);
        hash.update(p.text.trim());
        if (p.images?.length) {
          hash.update(`|imgs:${p.images.join(',')}`);
        } else if (p.imageUrl) {
          hash.update(`|url:${p.imageUrl}`);
        } else if (p.imageBase64) {
          hash.update(`|b64:${p.imageBase64.slice(0, 128)}:${p.imageBase64.length}`);
        }
        hash.update('\n');
      }
    } else if (dto.text?.trim()) {
      hash.update(dto.text.trim());
    }
    return hash.digest('hex');
  }

  private sampleChunks(rawChunks: TextChunk[], maxChunks: number): TextChunk[] {
    if (rawChunks.length <= maxChunks) {
      return rawChunks.map((c, idx) => ({ ...c, index: idx }));
    }
    const sampled: TextChunk[] = [];
    const step = rawChunks.length / maxChunks;
    for (let i = 0; i < maxChunks; i++) {
      const idx = Math.min(rawChunks.length - 1, Math.floor(i * step));
      sampled.push({ ...rawChunks[idx], index: i });
    }
    return sampled;
  }

  private getCachedKnowledge(
    contentHash: string,
  ): { chunks: TextChunk[]; totalSavedImages: number } | null {
    const entry = this.knowledgeCache.get(contentHash);
    if (!entry) return null;
    const ttlMs = 2 * 60 * 60 * 1000; // 2 giờ
    if (Date.now() - entry.cachedAt > ttlMs) {
      this.knowledgeCache.delete(contentHash);
      return null;
    }
    return {
      chunks: entry.chunks,
      totalSavedImages: entry.totalSavedImages,
    };
  }

  private setCachedKnowledge(
    contentHash: string,
    chunks: TextChunk[],
    totalSavedImages: number,
  ) {
    if (this.knowledgeCache.size >= 50) {
      const oldestKey = this.knowledgeCache.keys().next().value;
      if (oldestKey) this.knowledgeCache.delete(oldestKey);
    }
    this.knowledgeCache.set(contentHash, {
      chunks,
      totalSavedImages,
      cachedAt: Date.now(),
    });
  }

  async createJob(
    teacherId: number,
    dto: CreateAiJobDto,
    files: UploadedImageFile[] = [],
  ) {
    const count = dto.count ?? 5;
    const hasContent =
      (dto.pages && dto.pages.length > 0) || Boolean(dto.text?.trim());
    if (!hasContent) {
      throw new BadRequestException(
        'Vui lòng cung cấp văn bản (text) hoặc danh sách trang (pages) để sinh câu hỏi',
      );
    }

    const contentHash = this.computeContentHash(dto);
    const cached = this.getCachedKnowledge(contentHash);
    let chunks: TextChunk[];
    let totalSavedImages: number;
    let cacheHit = false;

    if (cached) {
      cacheHit = true;
      chunks = this.sampleChunks(cached.chunks, count);
      totalSavedImages = cached.totalSavedImages;
      this.logger.debug(
        `SHA-256 cache HIT (${contentHash.slice(0, 12)}) — tái sử dụng ${cached.chunks.length} chunks`,
      );
    } else {
      const uploadedMap = this.persistUploadedImages(teacherId, files);
      const built = this.buildChunks(
        dto,
        Number.MAX_SAFE_INTEGER,
        teacherId,
        uploadedMap,
      );
      this.setCachedKnowledge(
        contentHash,
        built.chunks,
        built.totalSavedImages,
      );
      chunks = this.sampleChunks(built.chunks, count);
      totalSavedImages = built.totalSavedImages;
    }

    const totalWords = chunks.reduce(
      (sum, c) => sum + this.countWords(c.text),
      0,
    );
    const pageCount = dto.pages && dto.pages.length > 0 ? dto.pages.length : 1;
    const imageCount = totalSavedImages;
    const tags = this.normalizeTags(dto.tags);

    const job = await this.prisma.aiJob.create({
      data: {
        teacherId,
        fileName: (dto.fileName ?? 'document.txt').trim(),
        wordCount: totalWords,
        pageCount,
        imageCount,
        totalChunks: chunks.length,
        doneChunks: 0,
        progress: 0,
        status: AiJobStatus.queued,
        config: {
          count,
          difficulty: dto.difficulty ?? 'mixed',
          questionType: dto.questionType ?? 'single',
          language: dto.language ?? 'vi',
          tags,
          mode: this.getProviderMode(),
          contentHash,
          cacheHit,
          chunkSources: chunks.map((c) => ({
            index: c.index,
            startPage: c.startPage,
            endPage: c.endPage,
            chapterTitle: c.chapterTitle ?? null,
            text: c.text.slice(0, 8000),
            imageUrl: c.imageUrl,
          })),
        },
      },
    });

    // Đẩy job vào hàng đợi BullMQ + Redis (hoặc fallback in-process nếu chưa cấu hình REDIS_URL)
    const jobOptions = {
      count,
      difficulty: dto.difficulty ?? 'mixed',
      questionType: dto.questionType ?? 'single',
      language: dto.language ?? 'vi',
      tags,
    } as const;

    const queueMode = this.aiQueue
      ? await this.aiQueue.enqueue({
          jobId: job.id,
          teacherId,
          chunks,
          options: jobOptions,
        })
      : (() => {
          void this.processJob(job.id, teacherId, chunks, jobOptions);
          return 'in_process' as const;
        })();

    return {
      jobId: job.id,
      status: job.status,
      totalChunks: job.totalChunks,
      mode: this.getProviderMode(),
      queueMode,
      cacheHit,
      message: cacheHit
        ? 'Đã tái sử dụng gói tri thức từ cache SHA-256 và bắt đầu sinh câu hỏi nền'
        : 'Đã tiếp nhận tài liệu và bắt đầu sinh câu hỏi nền',
    };
  }

  /**
   * Chuẩn hóa nội dung câu hỏi để so sánh phát hiện câu trùng / gần trùng
   */
  private normalizeQuestionStem(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFC')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  isNearDuplicateQuestion(a: string, b: string): boolean {
    const na = this.normalizeQuestionStem(a);
    const nb = this.normalizeQuestionStem(b);
    if (!na || !nb) return false;
    if (na === nb) return true;

    const wordsA = new Set(na.split(' ').filter((w) => w.length > 1));
    const wordsB = new Set(nb.split(' ').filter((w) => w.length > 1));
    if (wordsA.size === 0 || wordsB.size === 0) return false;

    let intersection = 0;
    for (const w of wordsA) {
      if (wordsB.has(w)) intersection++;
    }
    const union = wordsA.size + wordsB.size - intersection;
    return union > 0 && intersection / union >= 0.72;
  }

  /**
   * Chạy song song tối đa `concurrency` tác vụ cùng lúc (Map phase)
   */
  private async runWithConcurrency<T>(
    items: T[],
    concurrency: number,
    worker: (item: T, index: number) => Promise<void>,
  ): Promise<void> {
    if (items.length === 0) return;
    let nextIndex = 0;
    const poolSize = Math.min(concurrency, items.length);

    const runners = Array.from({ length: poolSize }, async () => {
      while (nextIndex < items.length) {
        const current = nextIndex++;
        await worker(items[current], current);
      }
    });

    await Promise.all(runners);
  }

  private async processJob(
    jobId: number,
    teacherId: number,
    chunks: TextChunk[],
    options: {
      count: number;
      difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
      questionType: 'single' | 'multiple' | 'mixed';
      language: 'vi' | 'en';
      tags: string[];
    },
  ) {
    try {
      await this.prisma.aiJob.update({
        where: { id: jobId },
        data: { status: AiJobStatus.processing, progress: 5 },
      });
      this.aiGateway?.emitProgress({
        jobId,
        status: AiJobStatus.processing,
        progress: 5,
        doneChunks: 0,
        totalChunks: chunks.length,
        generatedCount: 0,
      });

      const allocations = this.allocateQuestionsAcrossChunks(
        chunks,
        options.count,
      );

      // 1. MAP: Gọi AI song song tối đa 3 chunk cùng lúc
      const tasks = chunks
        .map((chunk, idx) => ({
          chunk,
          chunkIdx: idx,
          targetCount: allocations[idx] ?? 0,
        }))
        .filter((t) => t.targetCount > 0);

      const candidates: Array<{
        chunk: TextChunk;
        chunkIdx: number;
        question: GeneratedQuestionPayload;
      }> = [];
      const failedChunkIndices = new Set<number>();
      let doneChunks = 0;
      let rawGenerated = 0;

      await this.runWithConcurrency(tasks, 3, async (task) => {
        try {
          const generated = await this.generateForChunkWithRetry(
            task.chunk,
            task.targetCount,
            options,
          );
          for (const q of generated) {
            candidates.push({
              chunk: task.chunk,
              chunkIdx: task.chunkIdx,
              question: q,
            });
          }
          rawGenerated += generated.length;
        } catch (err) {
          failedChunkIndices.add(task.chunkIdx);
          this.logger.warn(
            `Chunk ${task.chunkIdx} of AiJob #${jobId} failed: ${err instanceof Error ? err.message : String(err)}`,
          );
        } finally {
          doneChunks++;
          const progress = Math.min(
            90,
            Math.max(10, Math.round((doneChunks / Math.max(1, tasks.length)) * 88)),
          );
          await this.prisma.aiJob.update({
            where: { id: jobId },
            data: {
              doneChunks,
              progress,
              generatedCount: rawGenerated,
            },
          });
          this.aiGateway?.emitProgress({
            jobId,
            status: AiJobStatus.processing,
            progress,
            doneChunks,
            totalChunks: chunks.length,
            generatedCount: rawGenerated,
          });
        }
      });

      // 2. REDUCE: Gộp và loại bỏ các câu trùng / gần trùng ngữ nghĩa
      const uniqueCandidates: typeof candidates = [];
      const keptPerChunk = new Map<number, number>();
      for (const item of candidates) {
        const isDup = uniqueCandidates.some((existing) =>
          this.isNearDuplicateQuestion(
            existing.question.content,
            item.question.content,
          ),
        );
        if (!isDup) {
          uniqueCandidates.push(item);
          keptPerChunk.set(
            item.chunkIdx,
            (keptPerChunk.get(item.chunkIdx) ?? 0) + 1,
          );
        }
      }

      // 3. GỌI BÙ: Nếu sau khi lọc trùng bị thiếu so với số lượng yêu cầu N,
      // gọi bổ sung tối đa 2 lượt trên chunk còn ít câu nhất (chưa bị lỗi)
      const eligibleTopUpChunks = chunks.filter(
        (_, idx) => !failedChunkIndices.has(idx),
      );
      let topUpRounds = 0;
      while (
        uniqueCandidates.length < options.count &&
        eligibleTopUpChunks.length > 0 &&
        topUpRounds < 2
      ) {
        topUpRounds++;
        const missing = options.count - uniqueCandidates.length;
        const sortedChunks = [...eligibleTopUpChunks].sort(
          (a, b) =>
            (keptPerChunk.get(a.index) ?? 0) - (keptPerChunk.get(b.index) ?? 0),
        );
        const chosen = sortedChunks[0];

        try {
          const extra = await this.generateForChunkWithRetry(
            chosen,
            Math.min(missing, 5),
            options,
          );
          let added = 0;
          for (const q of extra) {
            if (uniqueCandidates.length >= options.count) break;
            const isDup = uniqueCandidates.some((existing) =>
              this.isNearDuplicateQuestion(existing.question.content, q.content),
            );
            if (!isDup) {
              uniqueCandidates.push({
                chunk: chosen,
                chunkIdx: chosen.index,
                question: q,
              });
              keptPerChunk.set(
                chosen.index,
                (keptPerChunk.get(chosen.index) ?? 0) + 1,
              );
              added++;
            }
          }
          if (added === 0) break;
        } catch (err) {
          this.logger.warn(
            `Top-up round ${topUpRounds} of AiJob #${jobId} failed: ${err instanceof Error ? err.message : String(err)}`,
          );
          break;
        }
      }

      // 4. LƯU DB: Lưu tối đa options.count câu nháp (draft) vào PostgreSQL
      const finalQuestions = uniqueCandidates.slice(0, options.count);
      let generatedTotal = 0;

      for (const { chunk, question: q } of finalQuestions) {
        const attachedImageUrl =
          typeof q.imageRef === 'number' && chunk.images[q.imageRef]
            ? chunk.images[q.imageRef].url
            : chunk.images.length > 0 && chunk.text.includes('ảnh scan')
              ? chunk.images[0].url
              : null;

        await this.prisma.question.create({
          data: {
            ownerId: teacherId,
            aiJobId: jobId,
            content: q.content,
            type:
              q.type === 'multiple'
                ? QuestionType.multiple
                : QuestionType.single,
            difficulty: this.mapDifficulty(q.difficulty),
            explanation: q.explanation || null,
            source: QuestionSource.ai,
            status: QuestionStatus.draft, // BR-11: luôn ở trạng thái nháp chờ GV duyệt
            sourcePage: q.sourcePage ?? chunk.startPage,
            imageUrl: attachedImageUrl,
            options: {
              create: q.options.map((opt, idx) => ({
                content: opt.content,
                isCorrect: opt.isCorrect,
                orderIndex: idx,
              })),
            },
            ...(options.tags.length > 0
              ? {
                  tags: {
                    connectOrCreate: options.tags.map((name) => ({
                      where: { name },
                      create: { name },
                    })),
                  },
                }
              : {}),
          },
        });
        generatedTotal++;
      }

      const failedChunks = failedChunkIndices.size;
      const finalStatus =
        generatedTotal === 0
          ? AiJobStatus.failed
          : failedChunks > 0
            ? AiJobStatus.partial
            : AiJobStatus.done;

      const finalError =
        failedChunks > 0
          ? `${failedChunks}/${chunks.length} đoạn gặp lỗi khi sinh câu hỏi`
          : null;

      await this.prisma.aiJob.update({
        where: { id: jobId },
        data: {
          status: finalStatus,
          progress: 100,
          doneChunks: chunks.length,
          generatedCount: generatedTotal,
          error: finalError,
        },
      });
      this.aiGateway?.emitDone({
        jobId,
        status: finalStatus,
        progress: 100,
        doneChunks: chunks.length,
        totalChunks: chunks.length,
        generatedCount: generatedTotal,
        error: finalError,
      });
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Lỗi xử lý AI job';
      await this.prisma.aiJob.update({
        where: { id: jobId },
        data: {
          status: AiJobStatus.failed,
          error: errMsg,
        },
      });
      this.aiGateway?.emitDone({
        jobId,
        status: AiJobStatus.failed,
        progress: 100,
        doneChunks: 0,
        totalChunks: chunks.length,
        generatedCount: 0,
        error: errMsg,
      });
    }
  }

  private mapDifficulty(diff: string): Difficulty {
    if (diff === 'easy') return Difficulty.easy;
    if (diff === 'hard') return Difficulty.hard;
    return Difficulty.medium;
  }

  private async generateForChunkWithRetry(
    chunk: TextChunk,
    count: number,
    options: {
      difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
      questionType: 'single' | 'multiple' | 'mixed';
      language: 'vi' | 'en';
    },
  ): Promise<GeneratedQuestionPayload[]> {
    const mode = this.getProviderMode();
    if (mode === 'fallback_demo') {
      return this.buildFallbackQuestions(chunk, count, options);
    }

    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return mode === 'openai'
          ? await this.callOpenAiApi(chunk, count, options)
          : await this.callGeminiApi(chunk, count, options);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new Error('AI API không trả về JSON hợp lệ sau 2 lần thử lại');
  }

  private normalizeGeneratedArray(
    rawList: unknown,
    count: number,
    defaultPage: number,
  ): GeneratedQuestionPayload[] {
    if (!Array.isArray(rawList) || rawList.length === 0) {
      throw new Error('JSON đầu ra không phải mảng câu hỏi hợp lệ');
    }

    return rawList.slice(0, count).map((item) => {
      const q = item as Partial<GeneratedQuestionPayload>;
      if (
        typeof q.content !== 'string' ||
        !Array.isArray(q.options) ||
        q.options.length < 2
      ) {
        throw new Error('Cấu trúc câu hỏi JSON không hợp lệ');
      }
      const normalizedOpts = q.options.slice(0, 6).map((o) => ({
        content: String(o.content ?? '').trim(),
        isCorrect: Boolean(o.isCorrect),
      }));
      if (!normalizedOpts.some((o) => o.isCorrect)) {
        normalizedOpts[0].isCorrect = true;
      }
      return {
        content: q.content.trim(),
        type: q.type === 'multiple' ? 'multiple' : 'single',
        difficulty:
          q.difficulty === 'easy' || q.difficulty === 'hard'
            ? q.difficulty
            : 'medium',
        explanation: typeof q.explanation === 'string' ? q.explanation : '',
        sourcePage:
          typeof q.sourcePage === 'number' ? q.sourcePage : defaultPage,
        imageRef: typeof q.imageRef === 'number' ? q.imageRef : null,
        options: normalizedOpts,
      };
    });
  }

  private async callOpenAiApi(
    chunk: TextChunk,
    count: number,
    options: {
      difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
      questionType: 'single' | 'multiple' | 'mixed';
      language: 'vi' | 'en';
    },
  ): Promise<GeneratedQuestionPayload[]> {
    const langLabel = options.language === 'en' ? 'English' : 'Tiếng Việt';
    const imagesWithData = chunk.images.filter((img) => img.base64).slice(0, 6);
    const imagePromptLine =
      imagesWithData.length > 0
        ? `HÌNH ẢNH ĐÍNH KÈM: ${imagesWithData.map((img, i) => `[${i}] Trang ${img.page}`).join(', ')}. Nếu câu hỏi dựa trên một hình, điền "imageRef" là chỉ số ảnh tương ứng (0..${imagesWithData.length - 1}), ngược lại để null.`
        : 'Không có hình ảnh đính kèm, luôn để "imageRef": null.';

    const prompt = [
      `Bạn là giảng viên đại học. Hãy tạo đúng ${count} câu hỏi trắc nghiệm chất lượng cao bằng ${langLabel} dựa trên nội dung tài liệu sau (Trang ${chunk.startPage}–${chunk.endPage}).`,
      `Độ khó: ${options.difficulty}. Loại câu hỏi: ${options.questionType} (single = đúng 1 đáp án đúng, multiple = nhiều đáp án đúng).`,
      `Trả về JSON object có đúng cấu trúc: {"questions": [{"content": string, "type": "single"|"multiple", "difficulty": "easy"|"medium"|"hard", "explanation": string, "sourcePage": number, "imageRef": number|null, "options": [{"content": string, "isCorrect": boolean}]}]}.`,
      `Mỗi câu phải có đúng 4 phương án trả lời hợp lý, các phương án nhiễu phải mang tính học thuật (không dùng kiểu "Tất cả đều sai").`,
      imagePromptLine,
      `Nội dung tài liệu:\n${chunk.text}`,
    ].join('\n');

    const userContent: Array<Record<string, unknown>> = [
      { type: 'text', text: prompt },
    ];
    for (const img of imagesWithData) {
      userContent.push({
        type: 'image_url',
        image_url: {
          url: `data:${img.mimeType};base64,${img.base64}`,
        },
      });
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.openaiApiKey}`,
      },
      body: JSON.stringify({
        model: this.openaiModel,
        temperature: 0.4,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are a university professor creating rigorous multiple-choice exam questions. Always respond with valid JSON matching the requested schema.',
          },
          {
            role: 'user',
            content: userContent,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(
        `OpenAI HTTP ${response.status}: ${errText.slice(0, 200)}`,
      );
    }

    const body = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawText = body.choices?.[0]?.message?.content;
    if (!rawText) {
      throw new Error('OpenAI trả về nội dung rỗng');
    }

    const parsed = JSON.parse(rawText) as { questions?: unknown } | unknown[];
    const list = Array.isArray(parsed) ? parsed : parsed?.questions;
    return this.normalizeGeneratedArray(list, count, chunk.startPage);
  }

  private async callGeminiApi(
    chunk: TextChunk,
    count: number,
    options: {
      difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
      questionType: 'single' | 'multiple' | 'mixed';
      language: 'vi' | 'en';
    },
  ): Promise<GeneratedQuestionPayload[]> {
    const langLabel = options.language === 'en' ? 'English' : 'Tiếng Việt';
    const imagesWithData = chunk.images.filter((img) => img.base64).slice(0, 6);
    const imagePromptLine =
      imagesWithData.length > 0
        ? `HÌNH ẢNH ĐÍNH KÈM: ${imagesWithData.map((img, i) => `[${i}] Trang ${img.page}`).join(', ')}. Nếu câu hỏi dựa trên một hình, điền "imageRef" là chỉ số ảnh tương ứng (0..${imagesWithData.length - 1}), ngược lại để null.`
        : 'Không có hình ảnh đính kèm, luôn để "imageRef": null.';

    const prompt = [
      `Bạn là giảng viên đại học. Hãy tạo đúng ${count} câu hỏi trắc nghiệm bằng ${langLabel} dựa trên nội dung tài liệu sau (Trang ${chunk.startPage}–${chunk.endPage}).`,
      `Độ khó: ${options.difficulty}. Loại câu hỏi: ${options.questionType} (single = đúng 1 đáp án đúng, multiple = nhiều đáp án đúng).`,
      `Trả về JSON thuần túy dạng mảng: [{"content": string, "type": "single"|"multiple", "difficulty": "easy"|"medium"|"hard", "explanation": string, "sourcePage": number, "imageRef": number|null, "options": [{"content": string, "isCorrect": boolean}]}].`,
      `Mỗi câu phải có đúng 4 phương án trả lời hợp lý.`,
      imagePromptLine,
      `Nội dung tài liệu:\n${chunk.text}`,
    ].join('\n');

    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    for (const img of imagesWithData) {
      parts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.base64,
        },
      });
    }

    const model =
      (this.configService.get<string>('GEMINI_MODEL') ?? '').trim() ||
      'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': this.geminiApiKey,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      }),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      this.logger.error(
        `Gemini API lỗi HTTP ${response.status} (model=${model}): ${errBody.slice(0, 400)}`,
      );
      throw new Error(`Gemini HTTP ${response.status}`);
    }

    const body = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const rawText = body.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Gemini trả về nội dung rỗng');
    }

    const cleanedText = rawText
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '');
    const parsed = JSON.parse(cleanedText) as unknown;
    return this.normalizeGeneratedArray(parsed, count, chunk.startPage);
  }

  /**
   * Chế độ sinh câu hỏi nháp dự phòng khi chưa cấu hình GEMINI_API_KEY trong backend/.env
   */
  private buildFallbackQuestions(
    chunk: TextChunk,
    count: number,
    options: {
      difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
      questionType: 'single' | 'multiple' | 'mixed';
    },
    seedOffset = 0,
  ): GeneratedQuestionPayload[] {
    const sentences = chunk.text
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 15);
    const diffs: Array<'easy' | 'medium' | 'hard'> = ['easy', 'medium', 'hard'];

    const results: GeneratedQuestionPayload[] = [];
    for (let i = 0; i < count; i++) {
      const idx = i + seedOffset;
      const snippet =
        sentences.length > 0
          ? sentences[idx % sentences.length]
          : chunk.text.slice(0, 120);
      const diff =
        options.difficulty === 'mixed'
          ? diffs[idx % diffs.length]
          : options.difficulty;
      const qType =
        options.questionType === 'mixed'
          ? idx % 3 === 2
            ? 'multiple'
            : 'single'
          : options.questionType;

      results.push({
        content: `[AI Draft #${idx + 1} · Trang ${chunk.startPage}] Phát biểu nào sau đây phản ánh đúng nội dung tài liệu về: "${snippet.slice(0, 110)}"?`,
        type: qType,
        difficulty: diff,
        explanation: `Trích từ trang ${chunk.startPage} của tài liệu nguồn (chế độ demo khi chưa cấu hình GEMINI_API_KEY).`,
        sourcePage: chunk.startPage,
        options: [
          { content: snippet.slice(0, 140), isCorrect: true },
          {
            content:
              'Nội dung này không được đề cập và trái ngược với tài liệu.',
            isCorrect: false,
          },
          {
            content: 'Chỉ áp dụng cho hệ thống offline không có kết nối mạng.',
            isCorrect: false,
          },
          {
            content: 'Tất cả các phương án trên đều sai hoàn toàn.',
            isCorrect: false,
          },
        ],
      });
    }
    return results;
  }

  private async getOwnedJob(teacherId: number, jobId: number) {
    const job = await this.prisma.aiJob.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new NotFoundException('Không tìm thấy phiên sinh câu hỏi AI');
    }
    if (job.teacherId !== teacherId) {
      throw new ForbiddenException('Bạn không có quyền truy cập phiên AI này');
    }
    return job;
  }

  async getJobStatus(teacherId: number, jobId: number) {
    const job = await this.getOwnedJob(teacherId, jobId);
    return {
      id: job.id,
      fileName: job.fileName,
      status: job.status,
      progress: job.progress,
      wordCount: job.wordCount,
      pageCount: job.pageCount,
      imageCount: job.imageCount,
      totalChunks: job.totalChunks,
      doneChunks: job.doneChunks,
      generatedCount: job.generatedCount,
      error: job.error,
      createdAt: job.createdAt,
    };
  }

  async getJobQuestions(teacherId: number, jobId: number) {
    await this.getOwnedJob(teacherId, jobId);
    const questions = await this.prisma.question.findMany({
      where: { aiJobId: jobId, ownerId: teacherId },
      include: QUESTION_INCLUDE,
      orderBy: { id: 'asc' },
    });
    return { jobId, total: questions.length, questions };
  }

  async regenerateQuestion(
    teacherId: number,
    jobId: number,
    questionId: number,
  ) {
    const job = await this.getOwnedJob(teacherId, jobId);
    const question = await this.prisma.question.findUnique({
      where: { id: questionId },
      include: QUESTION_INCLUDE,
    });

    if (!question || question.aiJobId !== jobId) {
      throw new NotFoundException(
        'Không tìm thấy câu hỏi thuộc phiên sinh AI này',
      );
    }
    if (question.ownerId !== teacherId) {
      throw new ForbiddenException('Bạn không có quyền sửa câu hỏi này');
    }

    const cfg = (job.config ?? {}) as {
      difficulty?: 'easy' | 'medium' | 'hard' | 'mixed';
      questionType?: 'single' | 'multiple' | 'mixed';
      language?: 'vi' | 'en';
      chunkSources?: Array<{
        index: number;
        startPage: number;
        endPage: number;
        text: string;
        imageUrl: string | null;
      }>;
    };

    const chunkSources = cfg.chunkSources ?? [];
    const targetPage = question.sourcePage ?? 1;
    const matchedSource = chunkSources.find(
      (c) => targetPage >= c.startPage && targetPage <= c.endPage,
    ) ??
      chunkSources[0] ?? {
        index: 0,
        startPage: targetPage,
        endPage: targetPage,
        text: question.content,
        imageUrl: question.imageUrl,
      };

    const matchedChunk: TextChunk = {
      ...matchedSource,
      images: matchedSource.imageUrl
        ? [
            {
              page: matchedSource.startPage,
              url: matchedSource.imageUrl,
              mimeType: 'image/webp',
            },
          ]
        : [],
    };

    const [regenerated] =
      this.getProviderMode() !== 'fallback_demo'
        ? await this.generateForChunkWithRetry(matchedChunk, 1, {
            difficulty: cfg.difficulty ?? 'mixed',
            questionType: cfg.questionType ?? 'single',
            language: cfg.language ?? 'vi',
          })
        : this.buildFallbackQuestions(
            matchedChunk,
            1,
            {
              difficulty: cfg.difficulty ?? 'mixed',
              questionType: cfg.questionType ?? 'single',
            },
            Date.now() % 100,
          );

    const updated = await this.prisma.question.update({
      where: { id: questionId },
      data: {
        content: regenerated.content,
        type:
          regenerated.type === 'multiple'
            ? QuestionType.multiple
            : QuestionType.single,
        difficulty: this.mapDifficulty(regenerated.difficulty),
        explanation: regenerated.explanation || null,
        options: {
          deleteMany: {},
          create: regenerated.options.map((opt, idx) => ({
            content: opt.content,
            isCorrect: opt.isCorrect,
            orderIndex: idx,
          })),
        },
      },
      include: QUESTION_INCLUDE,
    });

    return {
      message: 'Đã sinh lại câu hỏi thành công',
      question: updated,
    };
  }

  async approveQuestions(
    teacherId: number,
    jobId: number,
    dto: ApproveAiQuestionsDto,
  ) {
    await this.getOwnedJob(teacherId, jobId);

    const where: Prisma.QuestionWhereInput = {
      aiJobId: jobId,
      ownerId: teacherId,
      status: QuestionStatus.draft,
    };

    if (dto.questionIds && dto.questionIds.length > 0) {
      where.id = { in: dto.questionIds };
    }

    const result = await this.prisma.question.updateMany({
      where,
      data: { status: QuestionStatus.approved },
    });

    return {
      message: `Đã duyệt và lưu ${result.count} câu hỏi vào Ngân hàng câu hỏi`,
      approvedCount: result.count,
    };
  }
}

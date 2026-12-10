import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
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
import { ApproveAiQuestionsDto } from './dto/approve-ai-questions.dto';
import { CreateAiJobDto } from './dto/create-ai-job.dto';

interface TextChunk {
  index: number;
  startPage: number;
  endPage: number;
  text: string;
  imageUrl: string | null;
  imageBase64?: string;
}

interface GeneratedQuestionPayload {
  content: string;
  type: 'single' | 'multiple';
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
  sourcePage?: number;
  options: { content: string; isCorrect: boolean }[];
}

const QUESTION_INCLUDE = {
  options: { orderBy: { orderIndex: 'asc' as const } },
  tags: { orderBy: { name: 'asc' as const } },
} satisfies Prisma.QuestionInclude;

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly openaiApiKey: string;
  private readonly openaiModel: string;
  private readonly geminiApiKey: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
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

  /**
   * Chia tài liệu thành các chunk ~3000 từ (chồng lấn 200 từ) + Chunk Sampling khi K > N
   */
  private buildChunks(dto: CreateAiJobDto, maxChunks: number): TextChunk[] {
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

    const rawChunks: TextChunk[] = [];
    const targetWords = 3000;
    const overlapWords = 200;

    let currentWords: string[] = [];
    let startPage = pages[0].page;
    let endPage = pages[0].page;
    let chunkImageUrl: string | null = null;
    let chunkImageBase64: string | undefined;

    for (const p of pages) {
      const words = p.text.trim().split(/\s+/).filter(Boolean);
      if (!chunkImageUrl && p.imageUrl) chunkImageUrl = p.imageUrl;
      if (!chunkImageBase64 && p.imageBase64) chunkImageBase64 = p.imageBase64;
      endPage = p.page;

      for (const w of words) {
        currentWords.push(w);
        if (currentWords.length >= targetWords) {
          rawChunks.push({
            index: rawChunks.length,
            startPage,
            endPage,
            text: currentWords.join(' '),
            imageUrl: chunkImageUrl,
            imageBase64: chunkImageBase64,
          });
          currentWords = currentWords.slice(-overlapWords);
          startPage = p.page;
          chunkImageUrl = null;
          chunkImageBase64 = undefined;
        }
      }
    }

    if (currentWords.length > 0) {
      rawChunks.push({
        index: rawChunks.length,
        startPage,
        endPage,
        text: currentWords.join(' '),
        imageUrl: chunkImageUrl,
        imageBase64: chunkImageBase64,
      });
    }

    // Chunk Sampling: nếu số chunk K > N, lấy mẫu phân bố đều tối đa N chunk
    if (rawChunks.length <= maxChunks) {
      return rawChunks;
    }

    const sampled: TextChunk[] = [];
    const step = rawChunks.length / maxChunks;
    for (let i = 0; i < maxChunks; i++) {
      const idx = Math.min(rawChunks.length - 1, Math.floor(i * step));
      sampled.push({ ...rawChunks[idx], index: i });
    }
    return sampled;
  }

  async createJob(teacherId: number, dto: CreateAiJobDto) {
    const count = dto.count ?? 5;
    const chunks = this.buildChunks(dto, count);
    const totalWords = chunks.reduce(
      (sum, c) => sum + this.countWords(c.text),
      0,
    );
    const pageCount =
      dto.pages && dto.pages.length > 0 ? dto.pages.length : 1;
    const imageCount =
      dto.pages?.filter((p) => Boolean(p.imageUrl || p.imageBase64)).length ??
      0;
    const tags = this.normalizeTags(dto.tags);

    const job = await this.prisma.aiJob.create({
      data: {
        teacherId,
        fileName: dto.fileName.trim(),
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
          chunkSources: chunks.map((c) => ({
            index: c.index,
            startPage: c.startPage,
            endPage: c.endPage,
            text: c.text.slice(0, 8000),
            imageUrl: c.imageUrl,
          })),
        } as unknown as Prisma.InputJsonValue,
      },
    });

    // Chạy nền bất đồng bộ và trả 202 ngay cho client
    void this.processJob(job.id, teacherId, chunks, {
      count,
      difficulty: dto.difficulty ?? 'mixed',
      questionType: dto.questionType ?? 'single',
      language: dto.language ?? 'vi',
      tags,
    });

    return {
      jobId: job.id,
      status: job.status,
      totalChunks: job.totalChunks,
      mode: this.getProviderMode(),
      message: 'Đã tiếp nhận tài liệu và bắt đầu sinh câu hỏi nền',
    };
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

      const basePerChunk = Math.floor(options.count / chunks.length);
      let remainder = options.count % chunks.length;

      let generatedTotal = 0;
      let failedChunks = 0;

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const targetForChunk = basePerChunk + (remainder > 0 ? 1 : 0);
        if (remainder > 0) remainder--;
        if (targetForChunk <= 0) continue;

        try {
          const generated = await this.generateForChunkWithRetry(
            chunk,
            targetForChunk,
            options,
          );

          for (const q of generated) {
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
                imageUrl: chunk.imageUrl,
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
        } catch (err) {
          failedChunks++;
          this.logger.warn(
            `Chunk ${i} of AiJob #${jobId} failed: ${err instanceof Error ? err.message : String(err)}`,
          );
        }

        const doneChunks = i + 1;
        const progress = Math.round((doneChunks / chunks.length) * 100);
        await this.prisma.aiJob.update({
          where: { id: jobId },
          data: {
            doneChunks,
            progress,
            generatedCount: generatedTotal,
          },
        });
      }

      const finalStatus =
        generatedTotal === 0
          ? AiJobStatus.failed
          : failedChunks > 0
            ? AiJobStatus.partial
            : AiJobStatus.done;

      await this.prisma.aiJob.update({
        where: { id: jobId },
        data: {
          status: finalStatus,
          progress: 100,
          generatedCount: generatedTotal,
          error:
            failedChunks > 0
              ? `${failedChunks}/${chunks.length} đoạn gặp lỗi khi sinh câu hỏi`
              : null,
        },
      });
    } catch (err) {
      await this.prisma.aiJob.update({
        where: { id: jobId },
        data: {
          status: AiJobStatus.failed,
          error: err instanceof Error ? err.message : 'Lỗi xử lý AI job',
        },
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
    const prompt = [
      `Bạn là giảng viên đại học. Hãy tạo đúng ${count} câu hỏi trắc nghiệm chất lượng cao bằng ${langLabel} dựa trên nội dung tài liệu sau (Trang ${chunk.startPage}–${chunk.endPage}).`,
      `Độ khó: ${options.difficulty}. Loại câu hỏi: ${options.questionType} (single = đúng 1 đáp án đúng, multiple = nhiều đáp án đúng).`,
      `Trả về JSON object có đúng cấu trúc: {"questions": [{"content": string, "type": "single"|"multiple", "difficulty": "easy"|"medium"|"hard", "explanation": string, "sourcePage": number, "options": [{"content": string, "isCorrect": boolean}]}]}.`,
      `Mỗi câu phải có đúng 4 phương án trả lời hợp lý, các phương án nhiễu phải mang tính học thuật (không dùng kiểu "Tất cả đều sai").`,
      `Nội dung tài liệu:\n${chunk.text}`,
    ].join('\n');

    const userContent: Array<Record<string, unknown>> = [
      { type: 'text', text: prompt },
    ];
    if (chunk.imageBase64) {
      userContent.push({
        type: 'image_url',
        image_url: {
          url: `data:image/webp;base64,${chunk.imageBase64}`,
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
      throw new Error(`OpenAI HTTP ${response.status}: ${errText.slice(0, 200)}`);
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
    const prompt = [
      `Bạn là giảng viên đại học. Hãy tạo đúng ${count} câu hỏi trắc nghiệm bằng ${langLabel} dựa trên nội dung tài liệu sau (Trang ${chunk.startPage}–${chunk.endPage}).`,
      `Độ khó: ${options.difficulty}. Loại câu hỏi: ${options.questionType} (single = đúng 1 đáp án đúng, multiple = nhiều đáp án đúng).`,
      `Trả về JSON thuần túy dạng mảng: [{"content": string, "type": "single"|"multiple", "difficulty": "easy"|"medium"|"hard", "explanation": string, "sourcePage": number, "options": [{"content": string, "isCorrect": boolean}]}].`,
      `Mỗi câu phải có đúng 4 phương án trả lời hợp lý.`,
      `Nội dung tài liệu:\n${chunk.text}`,
    ].join('\n');

    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    if (chunk.imageBase64) {
      parts.push({
        inlineData: {
          mimeType: 'image/webp',
          data: chunk.imageBase64,
        },
      });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(this.geminiApiKey)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      }),
    });

    if (!response.ok) {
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

    const parsed = JSON.parse(rawText) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('JSON đầu ra không phải mảng câu hỏi hợp lệ');
    }

    return parsed.slice(0, count).map((item) => {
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
          typeof q.sourcePage === 'number' ? q.sourcePage : chunk.startPage,
        options: normalizedOpts,
      };
    });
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
            content: 'Nội dung này không được đề cập và trái ngược với tài liệu.',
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
    const matchedChunk =
      chunkSources.find(
        (c) => targetPage >= c.startPage && targetPage <= c.endPage,
      ) ??
      chunkSources[0] ?? {
        index: 0,
        startPage: targetPage,
        endPage: targetPage,
        text: question.content,
        imageUrl: question.imageUrl,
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

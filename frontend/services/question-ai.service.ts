import { apiDelete, apiGet, apiPost, apiPut } from '@/lib/api';
import { ENDPOINTS } from '@/services/endpoints';

export interface QuestionOptionItem {
  id?: number;
  content: string;
  isCorrect: boolean;
  orderIndex?: number;
}

export interface TagItem {
  id: number;
  name: string;
}

export interface QuestionItem {
  id: number;
  ownerId: number;
  aiJobId: number | null;
  content: string;
  type: 'single' | 'multiple';
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string | null;
  source: 'manual' | 'ai';
  status: 'draft' | 'approved' | 'archived';
  sourcePage: number | null;
  imageUrl: string | null;
  createdAt: string;
  options: QuestionOptionItem[];
  tags: TagItem[];
}

export interface QuestionListResponse {
  data: QuestionItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateQuestionPayload {
  content: string;
  type?: 'single' | 'multiple';
  difficulty?: 'easy' | 'medium' | 'hard';
  explanation?: string | null;
  options: QuestionOptionItem[];
  tags?: string[];
}

export interface AiJobStatusResponse {
  id: number;
  fileName: string;
  status: 'queued' | 'processing' | 'done' | 'partial' | 'failed';
  progress: number;
  wordCount: number;
  pageCount: number;
  imageCount: number;
  totalChunks: number;
  doneChunks: number;
  generatedCount: number;
  error: string | null;
  createdAt: string;
}

export const questionAiService = {
  async listQuestions(params: {
    search?: string;
    tag?: string;
    difficulty?: string;
    source?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<QuestionListResponse> {
    const clean: Record<string, string | number> = {};
    if (params.search?.trim()) clean.search = params.search.trim();
    if (params.tag?.trim()) clean.tag = params.tag.trim();
    if (params.difficulty) clean.difficulty = params.difficulty;
    if (params.source) clean.source = params.source;
    if (params.status) clean.status = params.status;
    if (params.page) clean.page = params.page;
    if (params.limit) clean.limit = params.limit;
    return apiGet<QuestionListResponse>(ENDPOINTS.questions.list, {
      params: clean,
    });
  },

  async getQuestion(id: number): Promise<QuestionItem> {
    return apiGet<QuestionItem>(ENDPOINTS.questions.byId(id));
  },

  async createQuestion(payload: CreateQuestionPayload): Promise<QuestionItem> {
    return apiPost<QuestionItem, CreateQuestionPayload>(
      ENDPOINTS.questions.list,
      payload,
    );
  },

  async updateQuestion(
    id: number,
    payload: Partial<CreateQuestionPayload> & {
      status?: 'draft' | 'approved' | 'archived';
    },
  ): Promise<QuestionItem> {
    return apiPut<
      QuestionItem,
      Partial<CreateQuestionPayload> & {
        status?: 'draft' | 'approved' | 'archived';
      }
    >(ENDPOINTS.questions.byId(id), payload);
  },

  async deleteQuestion(id: number): Promise<{ message: string; id: number }> {
    return apiDelete<{ message: string; id: number }>(
      ENDPOINTS.questions.byId(id),
    );
  },

  async createAiJob(payload: {
    fileName: string;
    text?: string;
    pages?: Array<{
      page: number;
      text: string;
      imageBase64?: string;
      imageUrl?: string | null;
    }>;
    count?: number;
    difficulty?: 'easy' | 'medium' | 'hard' | 'mixed';
    questionType?: 'single' | 'multiple' | 'mixed';
    language?: 'vi' | 'en';
    tags?: string[];
  }): Promise<{ jobId: number; status: string; mode: string; message: string }> {
    // Gửi gói tri thức theo đúng chuẩn multipart/form-data (payload JSON + các ảnh WebP đính kèm)
    if (payload.pages && payload.pages.length > 0) {
      const formData = new FormData();
      const cleanPages = payload.pages.map((p) => {
        const imageKeys: string[] = [];
        if (p.imageBase64) {
          const key = `page_${p.page}_scan`;
          const binary = atob(p.imageBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: 'image/webp' });
          formData.append('images', blob, `${key}.webp`);
          imageKeys.push(key);
        }
        return {
          page: p.page,
          text: p.text,
          ...(p.imageUrl ? { imageUrl: p.imageUrl } : {}),
          ...(imageKeys.length > 0 ? { images: imageKeys } : {}),
        };
      });

      const metadata = {
        fileName: payload.fileName,
        pages: cleanPages,
        count: payload.count,
        difficulty: payload.difficulty,
        questionType: payload.questionType,
        language: payload.language,
        tags: payload.tags,
      };
      formData.append('payload', JSON.stringify(metadata));
      return apiPost(ENDPOINTS.ai.jobs, formData);
    }

    return apiPost(ENDPOINTS.ai.jobs, payload);
  },

  async getAiJob(jobId: number): Promise<AiJobStatusResponse> {
    return apiGet<AiJobStatusResponse>(ENDPOINTS.ai.jobById(jobId));
  },

  async getAiJobQuestions(
    jobId: number,
  ): Promise<{ jobId: number; total: number; questions: QuestionItem[] }> {
    return apiGet(ENDPOINTS.ai.jobQuestions(jobId));
  },

  async regenerateAiQuestion(
    jobId: number,
    questionId: number,
  ): Promise<{ message: string; question: QuestionItem }> {
    return apiPost(ENDPOINTS.ai.regenerateQuestion(jobId, questionId), {});
  },

  async approveAiQuestions(
    jobId: number,
    questionIds?: number[],
  ): Promise<{ message: string; approvedCount: number }> {
    return apiPost(ENDPOINTS.ai.approve(jobId), { questionIds });
  },
};

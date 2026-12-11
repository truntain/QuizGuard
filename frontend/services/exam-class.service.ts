import { apiDelete, apiGet, apiPost, apiPut } from '@/lib/api';
import { ENDPOINTS } from '@/services/endpoints';
import type { QuestionItem } from '@/services/question-ai.service';

export interface ExamListItem {
  id: number;
  ownerId: number;
  title: string;
  description: string | null;
  totalPoints: number;
  questionCount: number;
  roomCount: number;
  hasOpenRoom: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExamDetailItem {
  questionId: number;
  orderIndex: number;
  points: number;
  question: QuestionItem;
}

export interface ExamDetail {
  id: number;
  ownerId: number;
  title: string;
  description: string | null;
  totalPoints: number;
  roomCount: number;
  hasOpenRoom: boolean;
  createdAt: string;
  updatedAt: string;
  items: ExamDetailItem[];
}

export interface SaveExamPayload {
  title: string;
  description?: string;
  items: Array<{ questionId: number; points: number; orderIndex?: number }>;
}

export interface RandomExamPayload {
  title: string;
  description?: string;
  rules: Array<{
    tag?: string;
    difficulty?: 'easy' | 'medium' | 'hard';
    count: number;
    pointsPerQuestion?: number;
  }>;
}

export interface ClassListItem {
  id: number;
  teacherId: number;
  name: string;
  courseCode: string | null;
  semester: string | null;
  joinCode: string;
  createdAt: string;
  joinedAt?: string;
  teacher: {
    id: number;
    fullName: string;
    email: string;
  };
  memberCount: number;
  roomCount: number;
  activeRooms?: Array<{
    id: number;
    title: string;
    pin: string;
    status: string;
    durationMinutes: number;
    openAt: string | null;
    closeAt: string | null;
  }>;
}

export interface ClassMemberItem {
  studentId: number;
  joinedAt: string;
  id: number;
  fullName: string;
  email: string;
  studentCode: string | null;
  status: string;
}

export interface ClassDetail {
  id: number;
  teacherId: number;
  name: string;
  courseCode: string | null;
  semester: string | null;
  joinCode: string;
  createdAt: string;
  teacher: {
    id: number;
    fullName: string;
    email: string;
  };
  memberCount: number;
  members: ClassMemberItem[];
  rooms: Array<{
    id: number;
    title: string;
    pin: string;
    status: string;
    durationMinutes: number;
    createdAt: string;
  }>;
}

export const examClassService = {
  // ---- EXAMS ----
  listExams(): Promise<ExamListItem[]> {
    return apiGet<ExamListItem[]>(ENDPOINTS.exams.list);
  },

  getExam(id: number): Promise<ExamDetail> {
    return apiGet<ExamDetail>(ENDPOINTS.exams.byId(id));
  },

  createExam(payload: SaveExamPayload): Promise<ExamDetail> {
    return apiPost<ExamDetail, SaveExamPayload>(ENDPOINTS.exams.list, payload);
  },

  updateExam(id: number, payload: Partial<SaveExamPayload>): Promise<ExamDetail> {
    return apiPut<ExamDetail, Partial<SaveExamPayload>>(
      ENDPOINTS.exams.byId(id),
      payload,
    );
  },

  deleteExam(id: number): Promise<{ message: string; id: number }> {
    return apiDelete<{ message: string; id: number }>(ENDPOINTS.exams.byId(id));
  },

  duplicateExam(id: number): Promise<ExamDetail> {
    return apiPost<ExamDetail>(ENDPOINTS.exams.duplicate(id), {});
  },

  createRandomExam(payload: RandomExamPayload): Promise<ExamDetail> {
    return apiPost<ExamDetail, RandomExamPayload>(ENDPOINTS.exams.random, payload);
  },

  // ---- CLASSES ----
  listClasses(): Promise<ClassListItem[]> {
    return apiGet<ClassListItem[]>(ENDPOINTS.classes.list);
  },

  getClass(id: number): Promise<ClassDetail> {
    return apiGet<ClassDetail>(ENDPOINTS.classes.byId(id));
  },

  createClass(payload: {
    name: string;
    courseCode?: string;
    semester?: string;
  }): Promise<ClassListItem> {
    return apiPost<ClassListItem>(ENDPOINTS.classes.list, payload);
  },

  updateClass(
    id: number,
    payload: { name?: string; courseCode?: string; semester?: string },
  ): Promise<ClassDetail> {
    return apiPut<ClassDetail>(ENDPOINTS.classes.byId(id), payload);
  },

  deleteClass(id: number): Promise<{ message: string; id: number }> {
    return apiDelete<{ message: string; id: number }>(ENDPOINTS.classes.byId(id));
  },

  joinClass(joinCode: string): Promise<{
    message: string;
    alreadyMember: boolean;
    class: ClassListItem;
  }> {
    return apiPost(ENDPOINTS.classes.join, { joinCode });
  },

  removeClassMember(
    classId: number,
    studentId: number,
  ): Promise<{ message: string; classId: number; studentId: number }> {
    return apiDelete(ENDPOINTS.classes.removeMember(classId, studentId));
  },
};

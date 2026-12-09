'use client';

import {
  Image as ImageIcon,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';

interface MockQuestion {
  id: number;
  content: string;
  tag: string;
  meta: string;
  type: '1 ĐA' | 'Nhiều ĐA';
  difficulty: 'Dễ' | 'TB' | 'Khó';
  source: 'AI' | 'Thủ công';
  hasImage?: boolean;
}

const INITIAL_QUESTIONS: MockQuestion[] = [
  {
    id: 1,
    content:
      'Phương thức HTTP nào có tính chất Idempotent nhưng KHÔNG an toàn (Safe)?',
    tag: '#REST-API',
    meta: 'Trang 12 · lec_07_rest_api.pdf',
    type: '1 ĐA',
    difficulty: 'Dễ',
    source: 'Thủ công',
  },
  {
    id: 2,
    content:
      'Dựa vào sơ đồ luồng xác thực JWT Refresh Token (Hình 3), bước nào ngăn XSS đọc trộm token?',
    tag: '#Auth-JWT',
    meta: 'Trang 18 · Có ảnh sơ đồ',
    type: '1 ĐA',
    difficulty: 'TB',
    source: 'AI',
    hasImage: true,
  },
  {
    id: 3,
    content:
      'Chọn các sự kiện trình duyệt được QuizGuard dùng để phát hiện thí sinh rời màn hình thi:',
    tag: '#Proctoring',
    meta: 'Chương 5 · Web APIs',
    type: 'Nhiều ĐA',
    difficulty: 'Khó',
    source: 'AI',
  },
  {
    id: 4,
    content:
      'Trong Prisma ORM, lệnh nào áp dụng lịch sử SQL migrations lên PostgreSQL trong môi trường phát triển?',
    tag: '#Database',
    meta: 'PostgreSQL · Prisma',
    type: '1 ĐA',
    difficulty: 'Dễ',
    source: 'Thủ công',
  },
  {
    id: 5,
    content:
      'Chiến lược Chunk Sampling giúp giải quyết vấn đề gì khi giảng viên tải lên slide bài giảng 200 trang?',
    tag: '#AI-Pipeline',
    meta: 'Trang 42 · upload-pipeline.md',
    type: '1 ĐA',
    difficulty: 'TB',
    source: 'AI',
    hasImage: true,
  },
];

export default function QuestionBankPage() {
  const [questions, setQuestions] = useState<MockQuestion[]>(INITIAL_QUESTIONS);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<string>('ALL');
  const [source, setSource] = useState<string>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [newTag, setNewTag] = useState('#IT4409');
  const [newDiff, setNewDiff] = useState<'Dễ' | 'TB' | 'Khó'>('TB');

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      const matchSearch =
        !search.trim() ||
        q.content.toLowerCase().includes(search.toLowerCase()) ||
        q.tag.toLowerCase().includes(search.toLowerCase());
      const matchDiff = difficulty === 'ALL' || q.difficulty === difficulty;
      const matchSource = source === 'ALL' || q.source === source;
      return matchSearch && matchDiff && matchSource;
    });
  }, [questions, search, difficulty, source]);

  const handleAddQuestion = () => {
    if (!newContent.trim()) return;
    setQuestions((prev) => [
      {
        id: Date.now(),
        content: newContent.trim(),
        tag: newTag.trim() || '#IT4409',
        meta: 'Vừa thêm thủ công',
        type: '1 ĐA',
        difficulty: newDiff,
        source: 'Thủ công',
      },
      ...prev,
    ]);
    setNewContent('');
    setShowAddModal(false);
  };

  return (
    <DashboardShell
      title={`Ngân hàng câu hỏi (${questions.length} câu)`}
      subtitle="Quản lý câu hỏi trắc nghiệm chuẩn Item Bank · Dữ liệu mẫu giao diện (chờ nối BE /api/questions)"
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/teacher/ai-generate"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D95D39] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#BF4B29]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Sinh bằng AI
          </Link>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E5A64] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#09444C]"
          >
            <Plus className="h-3.5 w-3.5" />
            Thêm câu hỏi
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: 'Tổng câu hỏi',
              value: String(questions.length),
              sub: 'Đã duyệt',
              color: 'text-[#0E5A64]',
            },
            {
              label: 'Sinh bởi AI',
              value: String(questions.filter((q) => q.source === 'AI').length),
              sub: 'Multimodal Gemini',
              color: 'text-[#D95D39]',
            },
            {
              label: 'Có ảnh sơ đồ',
              value: String(questions.filter((q) => q.hasImage).length),
              sub: 'Giữ nguyên ngữ cảnh',
              color: 'text-[#0369A1]',
            },
            {
              label: 'Đề thi liên kết',
              value: '14',
              sub: 'Đang sử dụng',
              color: 'text-[#15803D]',
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm"
            >
              <p className="text-xs font-medium text-[#64747A]">{kpi.label}</p>
              <p className={`mt-1.5 font-mono text-3xl font-bold ${kpi.color}`}>
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-[#4A5A60]">{kpi.sub}</p>
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-sm">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64747A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm nội dung câu hỏi hoặc #tag..."
              className="w-full rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] py-2 pl-9 pr-3 text-sm text-[#141D20] focus:border-[#0E5A64] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-xl border border-[#E5E2DC] bg-white px-3 py-2 text-sm text-[#141D20] focus:border-[#0E5A64] focus:outline-none"
          >
            <option value="ALL">Độ khó: Tất cả</option>
            <option value="Dễ">Dễ</option>
            <option value="TB">Trung bình</option>
            <option value="Khó">Khó</option>
          </select>
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="rounded-xl border border-[#E5E2DC] bg-white px-3 py-2 text-sm text-[#141D20] focus:border-[#0E5A64] focus:outline-none"
          >
            <option value="ALL">Nguồn: Tất cả</option>
            <option value="AI">Sinh bởi AI</option>
            <option value="Thủ công">Thủ công</option>
          </select>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-sm">
          <div className="border-b border-[#E5E2DC] bg-[#F7F6F2] px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-[#64747A]">
            Danh sách câu hỏi ({filtered.length})
          </div>
          <div className="divide-y divide-[#E5E2DC]">
            {filtered.map((q) => (
              <div
                key={q.id}
                className="flex flex-col justify-between gap-4 px-5 py-4 transition hover:bg-[#F7F6F2]/60 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <p className="text-sm font-medium text-[#141D20]">
                    {q.content}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#64747A]">
                    <span className="rounded-md bg-[#E6F4F4] px-2 py-0.5 font-semibold text-[#0E5A64]">
                      {q.tag}
                    </span>
                    <span>{q.meta}</span>
                    {q.hasImage && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#BAE6FD] bg-[#F0F9FF] px-2 py-0.5 text-[#0369A1]">
                        <ImageIcon className="h-3 w-3" />
                        Có ảnh sơ đồ
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full border border-[#E5E2DC] bg-[#F7F6F2] px-2.5 py-0.5 text-xs font-semibold text-[#4A5A60]">
                    {q.type}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      q.difficulty === 'Dễ'
                        ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]'
                        : q.difficulty === 'TB'
                          ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                          : 'border-[#FECACA] bg-[#FEF2F2] text-[#C81E1E]'
                    }`}
                  >
                    {q.difficulty}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      q.source === 'AI'
                        ? 'border-[#F5C9BC] bg-[#FDF0EC] text-[#D95D39]'
                        : 'border-[#CBD5E1] bg-[#F1F5F9] text-[#475569]'
                    }`}
                  >
                    {q.source}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuestions((prev) => prev.filter((x) => x.id !== q.id))
                    }
                    className="rounded-lg p-1.5 text-[#64747A] transition hover:bg-[#FEF2F2] hover:text-[#C81E1E]"
                    title="Xóa câu hỏi"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Question Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141D20]/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-[#141D20]">
              Thêm câu hỏi mới (Demo UI)
            </h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4A5A60]">
                  Nội dung câu hỏi
                </label>
                <textarea
                  rows={3}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Nhập nội dung câu hỏi trắc nghiệm..."
                  className="w-full rounded-xl border border-[#E5E2DC] p-3 text-sm focus:border-[#0E5A64] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A5A60]">
                    Tag
                  </label>
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E2DC] px-3 py-2 font-mono text-sm focus:border-[#0E5A64] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4A5A60]">
                    Độ khó
                  </label>
                  <select
                    value={newDiff}
                    onChange={(e) =>
                      setNewDiff(e.target.value as 'Dễ' | 'TB' | 'Khó')
                    }
                    className="w-full rounded-xl border border-[#E5E2DC] px-3 py-2 text-sm focus:border-[#0E5A64] focus:outline-none"
                  >
                    <option value="Dễ">Dễ</option>
                    <option value="TB">Trung bình</option>
                    <option value="Khó">Khó</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl border border-[#E5E2DC] bg-white px-4 py-2 text-sm font-medium text-[#4A5A60] hover:bg-[#F7F6F2]"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleAddQuestion}
                className="rounded-xl bg-[#0E5A64] px-4 py-2 text-sm font-semibold text-white hover:bg-[#09444C]"
              >
                Lưu câu hỏi
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

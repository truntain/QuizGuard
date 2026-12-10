'use client';

import {
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { getApiErrorMessage } from '@/lib/api';
import { examService } from '@/services/exam.service';
import {
  type QuestionItem,
  questionAiService,
} from '@/services/question-ai.service';

export default function QuestionBankPage() {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [source, setSource] = useState('');
  const [statusFilter, setStatusFilter] = useState('approved');

  const [loading, setLoading] = useState(true);
  const [isAuthed, setIsAuthed] = useState(true);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [regeneratingId, setRegeneratingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Modal state (Create & Edit)
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loadingDetailId, setLoadingDetailId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [newContent, setNewContent] = useState('');
  const [newDifficulty, setNewDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [newTags, setNewTags] = useState('IT4409, REST-API');
  const [newExplanation, setNewExplanation] = useState('');
  const [optTexts, setOptTexts] = useState(['', '', '', '']);
  const [correctIndices, setCorrectIndices] = useState<number[]>([0]);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const ok = await examService.ensureAuthenticated();
      setIsAuthed(ok);
      if (!ok) {
        setLoading(false);
        return;
      }

      const res = await questionAiService.listQuestions({
        search,
        difficulty,
        source,
        status: statusFilter,
        page,
        limit: 15,
      });
      setQuestions(res.data);
      setTotal(res.pagination.total);
      setTotalPages(Math.max(1, res.pagination.totalPages));
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'Không thể tải ngân hàng câu hỏi. Hãy đăng nhập bằng tài khoản Giảng viên.',
        ),
      );
    } finally {
      setLoading(false);
    }
  }, [search, difficulty, source, statusFilter, page]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadQuestions();
    }, 200);
    return () => clearTimeout(t);
  }, [loadQuestions]);

  const openCreateModal = () => {
    setEditingId(null);
    setNewContent('');
    setNewDifficulty('medium');
    setNewTags('IT4409, REST-API');
    setNewExplanation('');
    setOptTexts(['', '', '', '']);
    setCorrectIndices([0]);
    setShowAddModal(true);
  };

  const openEditModal = async (id: number) => {
    setLoadingDetailId(id);
    setError(null);
    try {
      const detail = await questionAiService.getQuestion(id);
      setEditingId(detail.id);
      setNewContent(detail.content);
      setNewDifficulty(detail.difficulty);
      setNewTags(detail.tags.map((t) => t.name).join(', '));
      setNewExplanation(detail.explanation ?? '');
      const opts = detail.options.map((o) => o.content);
      while (opts.length < 4) opts.push('');
      setOptTexts(opts);
      const corrects = detail.options
        .map((o, idx) => (o.isCorrect ? idx : -1))
        .filter((idx) => idx >= 0);
      setCorrectIndices(corrects.length > 0 ? corrects : [0]);
      setShowAddModal(true);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải chi tiết câu hỏi.'));
    } finally {
      setLoadingDetailId(null);
    }
  };

  const toggleCorrectIdx = (idx: number) => {
    setCorrectIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx],
    );
  };

  const handleAddQuestion = async (e: FormEvent) => {
    e.preventDefault();
    const validOpts = optTexts
      .map((c, idx) => ({
        content: c.trim(),
        isCorrect: correctIndices.includes(idx),
        orderIndex: idx,
      }))
      .filter((o) => o.content.length > 0);

    if (validOpts.length < 2) {
      setError('Vui lòng nhập ít nhất 2 phương án trả lời.');
      return;
    }
    const correctCount = validOpts.filter((o) => o.isCorrect).length;
    if (correctCount === 0) {
      setError('Vui lòng tick chọn ít nhất 1 đáp án đúng.');
      return;
    }

    const inferredType: 'single' | 'multiple' =
      correctCount > 1 ? 'multiple' : 'single';

    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload = {
        content: newContent.trim(),
        type: inferredType,
        difficulty: newDifficulty,
        explanation: newExplanation.trim() || null,
        options: validOpts,
        tags: newTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      if (editingId) {
        await questionAiService.updateQuestion(editingId, payload);
        setNotice(`Đã cập nhật câu hỏi #${editingId} thành công!`);
      } else {
        await questionAiService.createQuestion(payload);
        setNotice(
          `Đã tạo câu hỏi (${inferredType === 'multiple' ? 'Nhiều đáp án' : '1 đáp án'}) và lưu vào PostgreSQL!`,
        );
      }

      setEditingId(null);
      setNewContent('');
      setNewExplanation('');
      setOptTexts(['', '', '', '']);
      setCorrectIndices([0]);
      setShowAddModal(false);
      await loadQuestions();
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          editingId ? 'Không thể cập nhật câu hỏi.' : 'Không thể tạo câu hỏi.',
        ),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleApproveDraft = async (id: number) => {
    setApprovingId(id);
    setError(null);
    setNotice(null);
    try {
      await questionAiService.updateQuestion(id, { status: 'approved' });
      setNotice(`Đã duyệt câu hỏi #${id} vào Ngân hàng chính thức!`);
      await loadQuestions();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể duyệt câu hỏi.'));
    } finally {
      setApprovingId(null);
    }
  };

  const handleRegenerate = async (q: QuestionItem) => {
    if (!q.aiJobId) return;
    setRegeneratingId(q.id);
    setError(null);
    setNotice(null);
    try {
      await questionAiService.regenerateAiQuestion(q.aiJobId, q.id);
      setNotice(`Đã sinh lại câu hỏi #${q.id} bằng AI thành công!`);
      await loadQuestions();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể sinh lại câu hỏi bằng AI.'));
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleDelete = async (id: number) => {
    setError(null);
    setNotice(null);
    try {
      await questionAiService.deleteQuestion(id);
      setNotice(`Đã xóa câu hỏi #${id}.`);
      await loadQuestions();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể xóa câu hỏi.'));
    }
  };

  return (
    <DashboardShell
      title={`Ngân hàng câu hỏi (${total} câu)`}
      subtitle="Nối trực tiếp API /api/questions · Lưu thật trong PostgreSQL"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadQuestions()}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <Link
            href="/teacher/ai-generate"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E2B3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#F7B764]" />
            Sinh bằng AI
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4338CA]"
          >
            <Plus className="h-3.5 w-3.5" />
            Thêm câu hỏi
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {!isAuthed && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <span>Vui lòng đăng nhập tài khoản Giảng viên để xem và tạo câu hỏi.</span>
            <Link
              href="/login"
              className="rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white"
            >
              Đăng nhập
            </Link>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm nội dung câu hỏi..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-[#4F46E5] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="">Độ khó: Tất cả</option>
            <option value="easy">Dễ</option>
            <option value="medium">Trung bình</option>
            <option value="hard">Khó</option>
          </select>
          <select
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="">Nguồn: Tất cả</option>
            <option value="ai">Sinh bởi AI</option>
            <option value="manual">Thủ công</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="">Trạng thái: Tất cả</option>
            <option value="approved">Đã duyệt (approved)</option>
            <option value="draft">Nháp (draft)</option>
          </select>
        </div>

        {/* Questions List */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#4F46E5]" />
              Đang tải câu hỏi từ PostgreSQL...
            </div>
          ) : questions.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Chưa có câu hỏi nào khớp bộ lọc. Hãy bấm <strong>+ Thêm câu hỏi</strong> hoặc <strong>Sinh bằng AI</strong>!
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="flex flex-col justify-between gap-4 px-5 py-4 hover:bg-slate-50/70 sm:flex-row sm:items-start"
                >
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-slate-900">
                      <span className="mr-1.5 font-mono text-xs text-slate-400">
                        #{q.id}
                      </span>
                      {q.content}
                    </p>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {q.options.map((opt, idx) => (
                        <span
                          key={opt.id ?? idx}
                          className={`rounded-lg border px-2.5 py-1 text-xs ${
                            opt.isCorrect
                              ? 'border-emerald-200 bg-emerald-50 font-semibold text-emerald-700'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          <strong className="mr-1 font-mono">
                            {String.fromCharCode(65 + idx)}.
                          </strong>
                          {opt.content}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500">
                      {q.tags.map((t) => (
                        <span
                          key={t.id}
                          className="rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-[#4F46E5]"
                        >
                          #{t.name}
                        </span>
                      ))}
                      {q.sourcePage && <span>Trang {q.sourcePage}</span>}
                      {q.imageUrl && (
                        <span className="inline-flex items-center gap-1 text-blue-600">
                          <ImageIcon className="h-3 w-3" /> Có ảnh
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        q.status === 'approved'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-amber-200 bg-amber-50 text-amber-700'
                      }`}
                    >
                      {q.status}
                    </span>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {q.difficulty}
                    </span>
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-bold uppercase text-[#4F46E5]">
                      {q.source}
                    </span>
                    {q.source === 'ai' && q.aiJobId && (
                      <button
                        type="button"
                        disabled={regeneratingId === q.id}
                        onClick={() => void handleRegenerate(q)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#4F46E5] transition hover:bg-indigo-50 disabled:opacity-50"
                        title="Gọi AI sinh lại riêng câu hỏi này"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${regeneratingId === q.id ? 'animate-spin' : ''}`}
                        />
                        {regeneratingId === q.id ? 'Đang sinh...' : 'Sinh lại'}
                      </button>
                    )}
                    {q.status === 'draft' && (
                      <button
                        type="button"
                        disabled={approvingId === q.id}
                        onClick={() => void handleApproveDraft(q.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                        title="Duyệt vào Ngân hàng chính thức"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {approvingId === q.id ? 'Đang duyệt...' : 'Duyệt'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={loadingDetailId === q.id}
                      onClick={() => void openEditModal(q.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-[#4F46E5] disabled:opacity-50"
                      title="Xem chi tiết & Sửa câu hỏi"
                    >
                      {loadingDetailId === q.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Pencil className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(q.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Xóa câu hỏi"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
            <span>
              Tổng: <strong className="font-mono text-slate-900">{total}</strong>{' '}
              câu hỏi
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40"
              >
                ← Trước
              </button>
              <span className="font-mono">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40"
              >
                Sau →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add Question Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleAddQuestion}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <h2 className="text-lg font-bold text-slate-900">
              {editingId
                ? `Chi tiết & Sửa câu hỏi #${editingId} (PUT /api/questions/${editingId})`
                : 'Thêm câu hỏi mới (POST /api/questions)'}
            </h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Nội dung câu hỏi
                </label>
                <textarea
                  rows={2}
                  required
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Nhập nội dung câu hỏi..."
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-[#4F46E5] focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-600">
                    Các phương án trả lời (tick ô vuông cho 1 hoặc nhiều đáp án đúng)
                  </label>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#4F46E5]">
                    {correctIndices.length > 1
                      ? `Nhiều đáp án (${correctIndices.length})`
                      : '1 đáp án đúng'}
                  </span>
                </div>
                {optTexts.map((val, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={correctIndices.includes(idx)}
                      onChange={() => toggleCorrectIdx(idx)}
                      className="h-4 w-4 rounded accent-[#4F46E5]"
                    />
                    <input
                      type="text"
                      required={idx < 2}
                      value={val}
                      onChange={(e) => {
                        const copy = [...optTexts];
                        copy[idx] = e.target.value;
                        setOptTexts(copy);
                      }}
                      placeholder={`Phương án ${String.fromCharCode(65 + idx)}`}
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Độ khó
                  </label>
                  <select
                    value={newDifficulty}
                    onChange={(e) =>
                      setNewDifficulty(e.target.value as 'easy' | 'medium' | 'hard')
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="easy">Dễ</option>
                    <option value="medium">Trung bình</option>
                    <option value="hard">Khó</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Tags (cách nhau dấu phẩy)
                  </label>
                  <input
                    type="text"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Giải thích đáp án (tùy chọn)
                </label>
                <input
                  type="text"
                  value={newExplanation}
                  onChange={(e) => setNewExplanation(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50"
              >
                {saving
                  ? 'Đang lưu...'
                  : editingId
                    ? 'Lưu thay đổi'
                    : 'Lưu vào Ngân hàng'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}

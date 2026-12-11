'use client';

import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckSquare,
  Loader2,
  Plus,
  Save,
  Search,
  Shuffle,
  Square,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { TeacherShell } from '@/components/layout/RoleShells';
import { getApiErrorMessage } from '@/lib/api';
import { examClassService } from '@/services/exam-class.service';
import {
  type QuestionItem,
  questionAiService,
} from '@/services/question-ai.service';

interface SelectedRow {
  questionId: number;
  points: number;
  question: QuestionItem;
}

interface MatrixRule {
  id: string;
  tag: string;
  difficulty: '' | 'easy' | 'medium' | 'hard';
  count: number;
  pointsPerQuestion: number;
}

export function ExamEditor({ examId }: { examId?: number }) {
  const router = useRouter();
  const isEdit = Boolean(examId);

  const [mode, setMode] = useState<'manual' | 'random'>('manual');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const [bank, setBank] = useState<QuestionItem[]>([]);
  const [selected, setSelected] = useState<SelectedRow[]>([]);
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');

  const [rules, setRules] = useState<MatrixRule[]>([
    { id: 'r1', tag: '', difficulty: 'easy', count: 3, pointsPerQuestion: 1 },
    { id: 'r2', tag: '', difficulty: 'medium', count: 2, pointsPerQuestion: 1 },
  ]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [qRes, examRes] = await Promise.all([
          questionAiService.listQuestions({ status: 'approved', limit: 100 }),
          examId ? examClassService.getExam(examId) : Promise.resolve(null),
        ]);
        if (!active) return;
        setBank(qRes.data);
        if (examRes) {
          setTitle(examRes.title);
          setDescription(examRes.description ?? '');
          setSelected(
            examRes.items.map((it) => ({
              questionId: it.questionId,
              points: it.points,
              question: it.question,
            })),
          );
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Không thể tải ngân hàng câu hỏi.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [examId]);

  const selectedIds = useMemo(
    () => new Set(selected.map((s) => s.questionId)),
    [selected],
  );

  const filteredBank = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bank.filter((item) => {
      if (difficultyFilter && item.difficulty !== difficultyFilter) return false;
      if (!q) return true;
      return (
        item.content.toLowerCase().includes(q) ||
        item.tags.some((t) => t.name.toLowerCase().includes(q))
      );
    });
  }, [bank, search, difficultyFilter]);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const q of bank) {
      for (const t of q.tags) set.add(t.name);
    }
    return Array.from(set).sort();
  }, [bank]);

  const totalPoints = useMemo(
    () =>
      Number(
        selected.reduce((sum, r) => sum + (Number(r.points) || 0), 0).toFixed(2),
      ),
    [selected],
  );

  const toggleQuestion = (q: QuestionItem) => {
    if (selectedIds.has(q.id)) {
      setSelected((prev) => prev.filter((item) => item.questionId !== q.id));
    } else {
      setSelected((prev) => [
        ...prev,
        { questionId: q.id, points: 1, question: q },
      ]);
    }
  };

  const moveSelected = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= selected.length) return;
    setSelected((prev) => {
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const distributeTenPoints = () => {
    if (selected.length === 0) return;
    const perQ = Number((10 / selected.length).toFixed(2));
    setSelected((prev) => prev.map((r) => ({ ...r, points: perQ })));
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Vui lòng nhập tiêu đề đề thi.');
      return;
    }
    if (selected.length === 0) {
      setError('Vui lòng chọn ít nhất 1 câu hỏi từ ngân hàng.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        items: selected.map((row, idx) => ({
          questionId: row.questionId,
          points: Number(row.points) || 1,
          orderIndex: idx,
        })),
      };
      if (isEdit && examId) {
        await examClassService.updateExam(examId, payload);
      } else {
        await examClassService.createExam(payload);
      }
      router.push('/teacher/exams');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể lưu đề thi.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRandomSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Vui lòng nhập tiêu đề đề thi.');
      return;
    }
    setSaving(true);
    try {
      await examClassService.createRandomExam({
        title: title.trim(),
        description: description.trim() || undefined,
        rules: rules.map((r) => ({
          ...(r.tag ? { tag: r.tag } : {}),
          ...(r.difficulty ? { difficulty: r.difficulty } : {}),
          count: Number(r.count) || 1,
          pointsPerQuestion: Number(r.pointsPerQuestion) || 1,
        })),
      });
      router.push('/teacher/exams');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể sinh đề ngẫu nhiên.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <TeacherShell
      title={isEdit ? `Chỉnh sửa đề thi #${examId}` : 'Tạo đề thi mới'}
      subtitle="Chọn câu hỏi từ ngân hàng đã duyệt hoặc sinh đề tự động theo ma trận độ khó"
      actions={
        <Link
          href="/teacher/exams"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại danh sách đề
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-base text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          Đang tải ngân hàng câu hỏi...
        </div>
      ) : (
        <div className="space-y-6">
          {!isEdit && (
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
              <button
                type="button"
                onClick={() => setMode('manual')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
                  mode === 'manual'
                    ? 'bg-[#1E2B3B] text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <CheckSquare className="h-4 w-4" />
                Chọn câu hỏi thủ công
              </button>
              <button
                type="button"
                onClick={() => setMode('random')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition ${
                  mode === 'random'
                    ? 'bg-[#4F46E5] text-white'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Shuffle className="h-4 w-4" />
                Sinh đề ngẫu nhiên theo ma trận
              </button>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Thông tin đề thi chung */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-[#0F172A]">
              1. Thông tin đề thi
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Tiêu đề đề thi *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Kiểm tra giữa kỳ — Công nghệ Web (Đề số 01)"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Mô tả ngắn (không bắt buộc)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Nội dung chương 1 – 5, thời lượng dự kiến 30 phút"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                />
              </div>
            </div>
          </div>

          {mode === 'manual' ? (
            <form onSubmit={handleManualSubmit} className="space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Cột trái: Ngân hàng câu hỏi đã duyệt */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-[#0F172A]">
                      2. Ngân hàng câu hỏi đã duyệt ({filteredBank.length})
                    </h2>
                    <Link
                      href="/teacher/questions"
                      className="text-sm font-semibold text-indigo-600 hover:underline"
                    >
                      + Quản lý ngân hàng
                    </Link>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Tìm nội dung hoặc #tag..."
                        className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-600 focus:outline-none"
                      />
                    </div>
                    <select
                      value={difficultyFilter}
                      onChange={(e) => setDifficultyFilter(e.target.value)}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
                    >
                      <option value="">Độ khó: Tất cả</option>
                      <option value="easy">Dễ (easy)</option>
                      <option value="medium">Trung bình (medium)</option>
                      <option value="hard">Khó (hard)</option>
                    </select>
                  </div>

                  {filteredBank.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                      Không tìm thấy câu hỏi đã duyệt nào phù hợp.
                    </div>
                  ) : (
                    <div className="max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
                      {filteredBank.map((q) => {
                        const checked = selectedIds.has(q.id);
                        return (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => toggleQuestion(q)}
                            className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                              checked
                                ? 'border-indigo-500 bg-indigo-50/70'
                                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {checked ? (
                              <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                            ) : (
                              <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                            )}
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <p className="text-sm font-semibold text-slate-900">
                                <span className="mr-1.5 font-mono text-slate-400">
                                  #{q.id}
                                </span>
                                {q.content}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                  {q.difficulty}
                                </span>
                                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                                  {q.type === 'multiple' ? 'Nhiều đáp án' : '1 đáp án'}
                                </span>
                                {q.tags.map((t) => (
                                  <span
                                    key={t.id}
                                    className="rounded-full bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-800"
                                  >
                                    #{t.name}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Cột phải: Câu hỏi đã chọn + sắp xếp + điểm */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-[#0F172A]">
                        3. Đề thi ({selected.length} câu)
                      </h2>
                      <p className="text-sm text-slate-600">
                        Tổng điểm:{' '}
                        <strong className="font-mono text-indigo-700">
                          {totalPoints}
                        </strong>
                      </p>
                    </div>
                    {selected.length > 0 && (
                      <button
                        type="button"
                        onClick={distributeTenPoints}
                        className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                      >
                        Chia đều 10 điểm
                      </button>
                    )}
                  </div>

                  {selected.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                      Bấm chọn câu hỏi ở cột bên trái để thêm vào đề thi.
                    </div>
                  ) : (
                    <div className="max-h-[440px] space-y-2.5 overflow-y-auto pr-1">
                      {selected.map((row, idx) => (
                        <div
                          key={row.questionId}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900 line-clamp-2">
                              <span className="mr-1.5 font-mono text-indigo-600">
                                Câu {idx + 1}.
                              </span>
                              {row.question.content}
                            </p>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => moveSelected(idx, -1)}
                                disabled={idx === 0}
                                className="rounded-lg p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                                title="Lên"
                              >
                                <ArrowUp className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveSelected(idx, 1)}
                                disabled={idx === selected.length - 1}
                                className="rounded-lg p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                                title="Xuống"
                              >
                                <ArrowDown className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setSelected((prev) =>
                                    prev.filter(
                                      (item) => item.questionId !== row.questionId,
                                    ),
                                  )
                                }
                                className="rounded-lg p-1 text-red-500 hover:bg-red-50"
                                title="Xóa khỏi đề"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <label className="text-xs font-semibold text-slate-600">
                              Điểm:
                            </label>
                            <input
                              type="number"
                              step="0.25"
                              min="0.1"
                              max="100"
                              value={row.points}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setSelected((prev) =>
                                  prev.map((item) =>
                                    item.questionId === row.questionId
                                      ? { ...item, points: val }
                                      : item,
                                  ),
                                );
                              }}
                              className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-sm text-slate-900"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={saving || selected.length === 0}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#4338CA] disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    {saving
                      ? 'Đang lưu đề thi...'
                      : isEdit
                        ? 'Cập nhật đề thi'
                        : 'Lưu đề thi mới'}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            /* CHẾ ĐỘ SINH ĐỀ NGẪU NHIÊN THEO MA TRẬN */
            <form
              onSubmit={handleRandomSubmit}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#0F172A]">
                    2. Ma trận sinh đề ngẫu nhiên
                  </h2>
                  <p className="text-sm text-slate-600">
                    Hệ thống sẽ tự động rút ngẫu nhiên các câu hỏi đã duyệt (không
                    trùng lặp) từ ngân hàng của bạn ({bank.length} câu khả dụng).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setRules((prev) => [
                      ...prev,
                      {
                        id: `r${Date.now()}`,
                        tag: '',
                        difficulty: '',
                        count: 2,
                        pointsPerQuestion: 1,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  <Plus className="h-4 w-4" />
                  Thêm dòng ma trận
                </button>
              </div>

              <div className="space-y-3">
                {rules.map((rule, idx) => (
                  <div
                    key={rule.id}
                    className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Chủ đề / Tag (dòng #{idx + 1})
                      </label>
                      <select
                        value={rule.tag}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((r) =>
                              r.id === rule.id ? { ...r, tag: e.target.value } : r,
                            ),
                          )
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">Tất cả chủ đề</option>
                        {availableTags.map((t) => (
                          <option key={t} value={t}>
                            #{t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Độ khó
                      </label>
                      <select
                        value={rule.difficulty}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((r) =>
                              r.id === rule.id
                                ? {
                                    ...r,
                                    difficulty: e.target
                                      .value as MatrixRule['difficulty'],
                                  }
                                : r,
                            ),
                          )
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">Mọi độ khó</option>
                        <option value="easy">Dễ (easy)</option>
                        <option value="medium">Trung bình (medium)</option>
                        <option value="hard">Khó (hard)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Số câu
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={rule.count}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((r) =>
                              r.id === rule.id
                                ? { ...r, count: Number(e.target.value) }
                                : r,
                            ),
                          )
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Điểm / câu
                      </label>
                      <input
                        type="number"
                        step="0.25"
                        min={0.1}
                        value={rule.pointsPerQuestion}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((r) =>
                              r.id === rule.id
                                ? {
                                    ...r,
                                    pointsPerQuestion: Number(e.target.value),
                                  }
                                : r,
                            ),
                          )
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm"
                      />
                    </div>

                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        disabled={rules.length === 1}
                        onClick={() =>
                          setRules((prev) => prev.filter((r) => r.id !== rule.id))
                        }
                        className="rounded-xl p-2 text-red-500 hover:bg-red-50 disabled:opacity-30"
                        title="Xóa dòng"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end border-t border-slate-100 pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#4338CA] disabled:opacity-50"
                >
                  <Shuffle className="h-4 w-4" />
                  {saving ? 'Đang sinh đề...' : 'Sinh đề thi ngẫu nhiên'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </TeacherShell>
  );
}

'use client';

import { AlertCircle, ArrowLeft, Save, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { TeacherShell } from '@/components/layout/RoleShells';
import { getApiErrorMessage } from '@/lib/api';
import {
  type ClassListItem,
  type ExamListItem,
  examClassService,
} from '@/services/exam-class.service';
import { examService } from '@/services/exam.service';
import { roomService } from '@/services/room.service';
import type { ResultVisibility } from '@/types/room';

export default function NewRoomPage() {
  const router = useRouter();

  const [exams, setExams] = useState<ExamListItem[]>([]);
  const [classes, setClasses] = useState<ClassListItem[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [title, setTitle] = useState('Kiểm tra 15 phút – Công nghệ Web');
  const [examId, setExamId] = useState(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('examId') ?? '';
  });
  const [classId, setClassId] = useState(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('classId') ?? '';
  });

  useEffect(() => {
    let active = true;
    const loadOptions = async () => {
      try {
        const ok = await examService.ensureAuthenticated();
        if (!active || !ok) return;

        const [exList, clsList] = await Promise.all([
          examClassService.listExams(),
          examClassService.listClasses(),
        ]);
        if (!active) return;
        setExams(exList);
        setClasses(clsList);

        if (exList.length > 0) {
          setExamId((prev) =>
            exList.some((ex) => String(ex.id) === prev)
              ? prev
              : String(exList[0].id),
          );
        } else {
          setExamId('');
        }

        setClassId((prev) =>
          clsList.some((c) => String(c.id) === prev) ? prev : '',
        );
      } catch {
        if (!active) return;
        setError('Không thể tải danh sách đề thi và lớp học. Vui lòng thử lại.');
      } finally {
        if (active) setLoadingOptions(false);
      }
    };
    const timer = window.setTimeout(() => {
      void loadOptions();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);
  const [durationMinutes, setDurationMinutes] = useState('15');
  const [openAt, setOpenAt] = useState('');
  const [closeAt, setCloseAt] = useState('');
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [resultVisibility, setResultVisibility] =
    useState<ResultVisibility>('score');

  const [requireFullscreen, setRequireFullscreen] = useState(true);
  const [detectTab, setDetectTab] = useState(true);
  const [blockCopy, setBlockCopy] = useState(true);
  const [blockShortcut, setBlockShortcut] = useState(true);
  const [maxViolations, setMaxViolations] = useState('3');
  const [onExceed, setOnExceed] = useState<'log_only' | 'auto_submit' | 'lock'>(
    'auto_submit',
  );
  const [openImmediately, setOpenImmediately] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!examId || exams.length === 0) {
      setError('Bạn chưa có đề thi nào để tạo phòng. Vui lòng tạo đề thi mới trước.');
      return;
    }

    setSubmitting(true);

    try {
      const ok = await examService.ensureAuthenticated();
      if (!ok) {
        router.push('/teacher/rooms');
        return;
      }

      const created = await roomService.createRoom({
        examId: Number(examId),
        ...(classId.trim() ? { classId: Number(classId) } : {}),
        title: title.trim(),
        durationMinutes: Number(durationMinutes),
        ...(openAt ? { openAt: new Date(openAt).toISOString() } : {}),
        ...(closeAt ? { closeAt: new Date(closeAt).toISOString() } : {}),
        shuffleQuestions,
        shuffleOptions,
        resultVisibility,
        proctorConfig: {
          requireFullscreen,
          detectTab,
          blockCopy,
          blockShortcut,
          maxViolations: Number(maxViolations),
          onExceed,
        },
      });

      if (openImmediately && !openAt) {
        await roomService.openRoom(created.id);
      }

      router.push(`/teacher/rooms/${created.id}/present`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tạo phòng thi.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <TeacherShell
      title="Tạo & Cấu hình Phòng thi PIN"
      subtitle="Thiết lập thời lượng, đề thi nguồn và quy tắc chống gian lận."
      actions={
        <Link
          href="/teacher/rooms"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại danh sách phòng
        </Link>
      }
    >
      <div className="max-w-3xl mx-auto space-y-6">

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6"
        >
          {/* Thông tin cơ bản */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
              1. Thông tin phòng & Thời gian
            </h2>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Tên phòng thi *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Chọn Đề thi *
                </label>
                {loadingOptions ? (
                  <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500">
                    Đang tải danh sách đề thi...
                  </div>
                ) : exams.length > 0 ? (
                  <select
                    required
                    value={examId}
                    onChange={(e) => setExamId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
                  >
                    {exams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        #{ex.id} — {ex.title} ({ex.questionCount} câu)
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="w-full rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                    Bạn chưa có đề thi nào.{' '}
                    <Link
                      href="/teacher/exams/new"
                      className="font-semibold underline hover:text-amber-900"
                    >
                      Tạo đề thi ngay
                    </Link>
                  </div>
                )}
                <p className="text-xs text-slate-500 mt-1">
                  <Link href="/teacher/exams/new" className="text-indigo-600 hover:underline">
                    + Tạo đề thi mới
                  </Link>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Thời lượng (phút) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  required
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Giới hạn theo Lớp học
                </label>
                <select
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900"
                >
                  <option value="">Mở tự do (tất cả SV có PIN)</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.courseCode ? `${c.courseCode} · ` : ''}
                      {c.name} ({c.memberCount} SV)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Hẹn giờ mở (tùy chọn)
                </label>
                <input
                  type="datetime-local"
                  value={openAt}
                  onChange={(e) => setOpenAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Hẹn giờ đóng (tùy chọn)
                </label>
                <input
                  type="datetime-local"
                  value={closeAt}
                  onChange={(e) => setCloseAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900"
                />
              </div>
            </div>

            {!openAt && (
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={openImmediately}
                  onChange={(e) => setOpenImmediately(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Mở phòng thi ngay sau khi tạo để sinh viên có thể vào thi luôn
              </label>
            )}
          </div>

          {/* Xáo trộn & Xem kết quả */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
              2. Đề thi & Quyền xem kết quả
            </h2>

            <div className="flex flex-wrap gap-6">
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Xáo trộn thứ tự câu hỏi theo từng SV
              </label>

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Xáo trộn thứ tự đáp án A/B/C/D
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Cho sinh viên xem gì sau khi nộp bài?
              </label>
              <select
                value={resultVisibility}
                onChange={(e) =>
                  setResultVisibility(e.target.value as ResultVisibility)
                }
                className="w-full sm:w-80 rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 bg-white"
              >
                <option value="none">Không xem điểm (chờ GV công bố)</option>
                <option value="score">Chỉ xem điểm số & số câu đúng</option>
                <option value="full">Xem điểm + đáp án đúng & giải thích</option>
              </select>
            </div>
          </div>

          {/* Cấu hình chống gian lận */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              3. Cấu hình Giám sát chống gian lận (QuizGuard)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireFullscreen}
                  onChange={(e) => setRequireFullscreen(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Bắt buộc Toàn màn hình (Fullscreen)
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={detectTab}
                  onChange={(e) => setDetectTab(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Phát hiện chuyển tab / mất focus
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={blockCopy}
                  onChange={(e) => setBlockCopy(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Chặn Copy / Paste / Chuột phải
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={blockShortcut}
                  onChange={(e) => setBlockShortcut(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Chặn phím tắt (F12, Ctrl+C/V/U...)
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Số lần vi phạm tối đa
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={maxViolations}
                  onChange={(e) => setMaxViolations(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Xử lý khi vượt ngưỡng vi phạm
                </label>
                <select
                  value={onExceed}
                  onChange={(e) =>
                    setOnExceed(
                      e.target.value as 'log_only' | 'auto_submit' | 'lock',
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 bg-white"
                >
                  <option value="auto_submit">Tự động nộp bài ngay</option>
                  <option value="lock">Khóa bài (chờ giám thị mở lại)</option>
                  <option value="log_only">Chỉ ghi log cảnh báo</option>
                </select>
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Link
              href="/teacher/rooms"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </Link>
            <button
              type="submit"
              disabled={submitting || loadingOptions || exams.length === 0 || !examId}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold px-6 py-2.5 text-sm"
            >
              <Save className="w-4 h-4" />
              {submitting ? 'Đang tạo phòng...' : 'Tạo phòng & Sinh mã PIN'}
            </button>
          </div>
        </form>
      </div>
    </TeacherShell>
  );
}

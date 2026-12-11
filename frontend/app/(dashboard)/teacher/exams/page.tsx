'use client';

import {
  AlertCircle,
  Copy,
  Edit3,
  Eye,
  FileText,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { TeacherShell } from '@/components/layout/RoleShells';
import { getApiErrorMessage } from '@/lib/api';
import {
  type ExamListItem,
  examClassService,
} from '@/services/exam-class.service';

export default function TeacherExamsPage() {
  const [exams, setExams] = useState<ExamListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadExams = useCallback(async () => {
    setLoading(true);
    try {
      const data = await examClassService.listExams();
      setExams(data);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải danh sách đề thi.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadExams();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadExams]);

  const handleDuplicate = async (id: number) => {
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      await examClassService.duplicateExam(id);
      setNotice('Đã nhân bản đề thi thành công!');
      await loadExams();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể nhân bản đề thi.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (exam: ExamListItem) => {
    if (!window.confirm(`Bạn có chắc muốn xóa đề thi "${exam.title}"?`)) return;
    setBusyId(exam.id);
    setError(null);
    setNotice(null);
    try {
      await examClassService.deleteExam(exam.id);
      setNotice('Đã xóa đề thi thành công!');
      await loadExams();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể xóa đề thi.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <TeacherShell
      title="Quản lý Đề thi"
      subtitle="Tạo đề từ ngân hàng câu hỏi, sinh đề ngẫu nhiên theo ma trận và mở phòng thi nhanh"
      actions={
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadExams()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            Làm mới
          </button>
          <Link
            href="/teacher/exams/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#4338CA]"
          >
            <Plus className="h-4 w-4" />
            Tạo đề thi mới
          </Link>
        </div>
      }
    >
      <div className="space-y-5">
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-base text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Đang tải danh sách đề thi...
          </div>
        ) : exams.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-4">
            <FileText className="mx-auto h-12 w-12 text-slate-300" />
            <p className="text-lg font-bold text-slate-800">
              Chưa có đề thi nào được tạo
            </p>
            <p className="text-sm text-slate-500">
              Bấm &ldquo;Tạo đề thi mới&rdquo; để chọn câu hỏi từ ngân hàng hoặc
              sinh đề ngẫu nhiên theo ma trận.
            </p>
            <Link
              href="/teacher/exams/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#4338CA]"
            >
              <Plus className="h-4 w-4" />
              Tạo đề thi đầu tiên
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {exams.map((exam) => (
              <div
                key={exam.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-bold text-[#0F172A]">
                      {exam.title}
                    </h2>
                    {exam.hasOpenRoom && (
                      <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                        Đang có phòng mở
                      </span>
                    )}
                  </div>
                  {exam.description && (
                    <p className="text-sm text-slate-600">{exam.description}</p>
                  )}
                  <p className="text-sm text-slate-500">
                    <strong className="font-mono text-slate-800">
                      {exam.questionCount} câu hỏi
                    </strong>{' '}
                    · Tổng điểm:{' '}
                    <strong className="font-mono text-indigo-700">
                      {exam.totalPoints}
                    </strong>{' '}
                    · Đã dùng cho {exam.roomCount} phòng thi
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/teacher/rooms/new?examId=${exam.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E2B3B] px-4 py-2 text-sm font-bold text-white transition hover:bg-slate-800"
                  >
                    <KeyRound className="h-4 w-4 text-[#F7B764]" />
                    Tạo phòng thi
                  </Link>
                  <Link
                    href={`/teacher/exams/${exam.id}/preview`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Eye className="h-4 w-4" />
                    Xem trước
                  </Link>
                  <Link
                    href={`/teacher/exams/${exam.id}/edit`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Edit3 className="h-4 w-4" />
                    Sửa
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === exam.id}
                    onClick={() => void handleDuplicate(exam.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Copy className="h-4 w-4" />
                    Nhân bản
                  </button>
                  <button
                    type="button"
                    disabled={busyId === exam.id || exam.hasOpenRoom}
                    onClick={() => void handleDelete(exam)}
                    title={
                      exam.hasOpenRoom
                        ? 'Không thể xóa khi có phòng đang mở'
                        : 'Xóa đề thi'
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </TeacherShell>
  );
}

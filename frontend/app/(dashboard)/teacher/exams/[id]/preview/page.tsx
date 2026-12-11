'use client';

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  KeyRound,
  Loader2,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { TeacherShell } from '@/components/layout/RoleShells';
import { getApiErrorMessage } from '@/lib/api';
import {
  type ExamDetail,
  examClassService,
} from '@/services/exam-class.service';

export default function PreviewExamPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <PreviewExamPageContent />
    </Suspense>
  );
}

function PreviewExamPageContent() {
  const params = useParams<{ id: string }>();
  const examId = Number(params.id);

  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [showAnswers, setShowAnswers] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!examId) return;
    let active = true;
    const load = async () => {
      try {
        const res = await examClassService.getExam(examId);
        if (active) setExam(res);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Không thể tải nội dung đề thi.'));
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

  return (
    <TeacherShell
      title={exam ? `Xem trước: ${exam.title}` : 'Xem trước đề thi'}
      subtitle={
        exam
          ? `${exam.items.length} câu hỏi · Tổng ${exam.totalPoints} điểm`
          : 'Xem bố cục câu hỏi dưới góc nhìn thí sinh'
      }
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/teacher/exams"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Danh sách đề
          </Link>
          {exam && (
            <>
              <Link
                href={`/teacher/exams/${exam.id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <Edit3 className="h-4 w-4" />
                Chỉnh sửa
              </Link>
              <Link
                href={`/teacher/rooms/new?examId=${exam.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-sm font-bold text-white hover:bg-[#4338CA]"
              >
                <KeyRound className="h-4 w-4" />
                Tạo phòng thi
              </Link>
            </>
          )}
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-base text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          Đang tải đề thi...
        </div>
      ) : error || !exam ? (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error ?? 'Không tìm thấy đề thi.'}</span>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <p className="text-base font-bold text-slate-900">{exam.title}</p>
              {exam.description && (
                <p className="mt-1 text-sm text-slate-600">{exam.description}</p>
              )}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={showAnswers}
                onChange={(e) => setShowAnswers(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Hiển thị đáp án đúng &amp; giải thích
            </label>
          </div>

          <div className="space-y-4">
            {exam.items.map((item, idx) => (
              <div
                key={item.questionId}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 font-mono text-xs font-bold text-indigo-700">
                    Câu {idx + 1} / {exam.items.length}
                  </span>
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                      {item.question.type === 'multiple'
                        ? 'Nhiều đáp án'
                        : '1 đáp án'}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 font-mono text-amber-800">
                      {item.points} điểm
                    </span>
                  </div>
                </div>

                <p className="text-base font-semibold text-slate-900 leading-relaxed">
                  {item.question.content}
                </p>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {item.question.options.map((opt, oIdx) => {
                    const letter = String.fromCharCode(65 + oIdx);
                    const highlight = showAnswers && opt.isCorrect;
                    return (
                      <div
                        key={opt.id ?? oIdx}
                        className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                          highlight
                            ? 'border-emerald-400 bg-emerald-50 font-semibold text-emerald-900'
                            : 'border-slate-200 bg-slate-50/70 text-slate-700'
                        }`}
                      >
                        <span>
                          <strong className="mr-2 font-mono">{letter}.</strong>
                          {opt.content}
                        </span>
                        {highlight && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                      </div>
                    );
                  })}
                </div>

                {showAnswers && item.question.explanation && (
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-sm text-indigo-900">
                    <strong>Giải thích:</strong> {item.question.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </TeacherShell>
  );
}

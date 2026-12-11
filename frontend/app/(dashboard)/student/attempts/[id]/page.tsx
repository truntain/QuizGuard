'use client';

import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  EyeOff,
  Loader2,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { StudentShell } from '@/components/layout/RoleShells';
import { getApiErrorMessage } from '@/lib/api';
import {
  proctorReportsService,
  type AttemptResultDetail,
} from '@/services/proctor-reports.service';

export default function StudentAttemptResultPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <StudentAttemptResultPageContent />
    </Suspense>
  );
}

function StudentAttemptResultPageContent() {
  const params = useParams<{ id: string }>();
  const attemptId = Number(params.id);

  const [data, setData] = useState<AttemptResultDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!attemptId) return;
    let active = true;
    void (async () => {
      try {
        const res = await proctorReportsService.getAttemptResult(attemptId);
        if (active) setData(res);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Không thể tải kết quả bài thi.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [attemptId]);

  return (
    <StudentShell title="Kết quả bài thi">
      <div className="space-y-6">
        <Link
          href="/student/history"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F46E5] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại lịch sử thi
        </Link>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-sm text-[#64748B]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#4F46E5]" />
            Đang tải kết quả bài thi...
          </div>
        ) : error || !data ? (
          <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-6 text-sm text-[#C81E1E]">
            <div className="flex items-center gap-2 font-bold">
              <AlertCircle className="h-5 w-5" />
              {error ?? 'Không tìm thấy kết quả bài thi.'}
            </div>
          </div>
        ) : data.resultVisibility === 'none' ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center shadow-sm">
            <EyeOff className="mx-auto h-10 w-10 text-[#64748B]" />
            <h1 className="mt-3 text-lg font-bold text-[#0F172A]">
              {data.roomTitle}
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              {data.message ??
                'Giảng viên chưa công bố điểm cho phòng thi này.'}
            </p>
          </div>
        ) : (
          <>
            {/* Summary Card */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <span className="font-mono text-sm font-bold uppercase text-[#4F46E5]">
                    Kết quả bài thi
                  </span>
                  <h1 className="mt-1 text-xl font-bold text-[#0F172A]">
                    {data.roomTitle}
                  </h1>
                  <p className="mt-1 text-sm text-[#64748B]">
                    Nộp lúc:{' '}
                    {data.submittedAt
                      ? new Date(data.submittedAt).toLocaleString('vi-VN')
                      : '—'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <div className="rounded-2xl border border-[#C7D2FE] bg-[#EEF2FF] px-5 py-3 text-center">
                    <p className="text-[11px] font-semibold text-[#4F46E5]">
                      Điểm số
                    </p>
                    <p className="font-mono text-2xl font-extrabold text-[#4F46E5]">
                      {data.score !== null && data.score !== undefined
                        ? `${data.score.toFixed(2)}/10`
                        : '—'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF3] px-5 py-3 text-center">
                    <p className="text-[11px] font-semibold text-[#15803D]">
                      Số câu đúng
                    </p>
                    <p className="font-mono text-2xl font-extrabold text-[#15803D]">
                      {data.correctCount ?? 0}/{data.totalQuestions}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-5 py-3 text-center">
                    <p className="text-[11px] font-semibold text-[#C81E1E]">
                      Vi phạm
                    </p>
                    <p className="inline-flex items-center gap-1 font-mono text-2xl font-extrabold text-[#C81E1E]">
                      <ShieldAlert className="h-5 w-5" />
                      {data.violationCount}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {data.resultVisibility === 'score' && (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center text-sm text-[#475569]">
                <Award className="mx-auto mb-2 h-8 w-8 text-[#4F46E5]" />
                Phòng thi này chỉ hiển thị điểm tổng kết (không hiển thị đáp án
                chi tiết từng câu).
              </div>
            )}

            {data.resultVisibility === 'full' && data.questions && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Chi tiết từng câu hỏi
                </h2>
                {data.questions.map((q) => (
                  <div
                    key={q.id}
                    className={`rounded-2xl border bg-white p-5 shadow-sm ${
                      q.isCorrect
                        ? 'border-[#BBF7D0]'
                        : 'border-[#FECACA]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-[#0F172A]">
                        Câu #{q.orderNumber}
                      </span>
                      {q.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-[#15803D]">
                          <CheckCircle2 className="h-4 w-4" /> Đúng
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-sm font-bold text-[#C81E1E]">
                          <XCircle className="h-4 w-4" /> Sai
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-medium text-[#0F172A]">
                      {q.content}
                    </p>
                    <div className="mt-3 space-y-2">
                      {q.options.map((opt) => {
                        const chosen = q.selectedOptions.includes(opt.id);
                        return (
                          <div
                            key={opt.id}
                            className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                              opt.isCorrect
                                ? 'border-[#BBF7D0] bg-[#ECFDF3] font-semibold text-[#15803D]'
                                : chosen
                                  ? 'border-[#FECACA] bg-[#FEF2F2] font-semibold text-[#C81E1E]'
                                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
                            }`}
                          >
                            {opt.content}
                            {chosen ? ' (Bạn chọn)' : ''}
                            {opt.isCorrect ? ' ✓ Đáp án đúng' : ''}
                          </div>
                        );
                      })}
                    </div>
                    {q.explanation && (
                      <p className="mt-3 rounded-xl bg-[#F8FAFC] p-3 text-sm text-[#475569]">
                        <strong>Giải thích:</strong> {q.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </StudentShell>
  );
}


'use client';

import { Award, CheckCircle2, Clock, Home, KeyRound } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { Suspense, useMemo, useSyncExternalStore } from 'react';
import type { SubmitAttemptResponse } from '@/types/exam';

const emptySubscribe = () => () => {};

interface StoredResult extends SubmitAttemptResponse {
  roomTitle?: string;
}

export default function ExamSubmittedPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <ExamSubmittedPageContent />
    </Suspense>
  );
}

function ExamSubmittedPageContent() {
  const params = useParams<{ roomId: string }>();
  const router = useRouter();
  const roomId = Number(params.roomId);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const result = useMemo<StoredResult | null>(() => {
    if (!isClient) return null;
    const raw = window.sessionStorage.getItem(`quizguard_result_${roomId}`);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as StoredResult;
    } catch {
      return null;
    }
  }, [isClient, roomId]);

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-slate-900">
            Nộp bài thành công!
          </h1>
          {result?.roomTitle && (
            <p className="text-sm text-slate-500">{result.roomTitle}</p>
          )}
        </div>

        {result && (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3 text-sm">
            {result.score !== undefined ? (
              <div className="flex flex-col items-center py-2">
                <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider text-slate-500 font-semibold">
                  <Award className="w-4 h-4 text-indigo-600" />
                  Điểm số của bạn
                </span>
                <span className="text-4xl font-extrabold text-indigo-600 mt-1">
                  {result.score} / 10
                </span>
                {result.correctCount !== undefined && (
                  <span className="text-xs text-slate-600 mt-1">
                    Đúng {result.correctCount}/{result.totalQuestions} câu
                  </span>
                )}
              </div>
            ) : (
              <p className="text-slate-600">
                Giảng viên sẽ công bố điểm sau khi phòng thi kết thúc.
              </p>
            )}

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Thời điểm nộp:
              </span>
              <span className="font-medium text-slate-700">
                {result.submittedAt
                  ? new Date(result.submittedAt).toLocaleString('vi-VN')
                  : 'Vừa xong'}
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => router.push('/join')}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 text-sm transition"
          >
            <KeyRound className="w-4 h-4" />
            Vào phòng thi khác
          </button>
          <button
            onClick={() => router.push('/student')}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold py-2.5 text-sm transition"
          >
            <Home className="w-4 h-4" />
            Về cổng Sinh viên
          </button>
        </div>
      </div>
    </main>
  );
}

'use client';

import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  CloudOff,
  Flag,
  Loader2,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  LockedAttemptOverlay,
  ViolationModal,
} from '@/components/proctor/ViolationModal';
import { useAutosave } from '@/hooks/useAutosave';
import { useProctor } from '@/hooks/useProctor';
import { useServerTimer } from '@/hooks/useServerTimer';
import { getApiErrorMessage } from '@/lib/api';
import { examService } from '@/services/exam.service';
import type { AttemptSession } from '@/types/exam';

export default function ExamAttemptPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-100" />}>
      <ExamAttemptPageContent />
    </Suspense>
  );
}

function ExamAttemptPageContent() {
  const params = useParams<{ roomId: string }>();
  const router = useRouter();
  const roomId = Number(params.roomId);

  const [session, setSession] = useState<AttemptSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [flaggedIds, setFlaggedIds] = useState<Set<number>>(new Set());
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deadlineOverride, setDeadlineOverride] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const authed = await examService.ensureAuthenticated();
        if (!authed) {
          router.replace('/join');
          return;
        }
        const data = await examService.startOrResumeAttempt(roomId);
        if (active) {
          setSession(data);
        }
      } catch (err) {
        if (!active) return;
        setError(
          getApiErrorMessage(err, 'Không thể tải bài thi. Vui lòng thử lại.'),
        );
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [roomId, router]);

  const initialAnswers = useMemo(
    () => session?.answers ?? {},
    [session?.answers],
  );

  const { answers, saveStatus, selectAnswer, flushPending, clearQueue } =
    useAutosave(session?.attemptId ?? null, initialAnswers);

  const handleFinalizeSubmit = useCallback(
    async (reason: 'manual' | 'timeout') => {
      if (!session || submitting) return;
      setSubmitting(true);
      try {
        await flushPending();
        const result = await examService.submitAttempt(
          session.attemptId,
          reason,
        );
        clearQueue();
        window.sessionStorage.setItem(
          `quizguard_result_${roomId}`,
          JSON.stringify({
            roomTitle: session.roomTitle,
            ...result,
          }),
        );
        if (document.fullscreenElement) {
          try {
            await document.exitFullscreen();
          } catch {
            // Bỏ qua lỗi thoát fullscreen
          }
        }
        router.replace(`/exam/${roomId}/submitted`);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Nộp bài thất bại, vui lòng thử lại.'));
        setSubmitting(false);
        setShowSubmitModal(false);
      }
    },
    [clearQueue, flushPending, roomId, router, session, submitting],
  );

  const { formattedTime, isWarning, isCritical } = useServerTimer({
    deadlineIso: deadlineOverride ?? session?.deadline ?? null,
    initialServerNowIso: session?.serverNow ?? null,
    enabled: Boolean(session && session.status === 'in_progress'),
    onExpire: () => {
      void handleFinalizeSubmit('timeout');
    },
  });

  const answeredCountForProctor = useMemo(() => {
    if (!session) return 0;
    return session.questions.filter(
      (q) => (answers[String(q.id)]?.length ?? 0) > 0,
    ).length;
  }, [answers, session]);

  const {
    isFullscreen,
    violationCount: liveViolationCount,
    isLocked: proctorLocked,
    lockReason,
    announcement,
    warning,
    closeWarning,
    clearAnnouncement,
    enterFullscreen,
  } = useProctor({
    attemptId: session?.attemptId ?? null,
    proctorConfig: session?.proctorConfig,
    enabled: Boolean(session && session.status === 'in_progress'),
    answeredCount: answeredCountForProctor,
    currentIndex,
    initialViolationCount: session?.violationCount ?? 0,
    initialLocked: session?.status === 'locked',
    onForceSubmitted: (reason) => {
      clearQueue();
      window.sessionStorage.setItem(
        `quizguard_result_${roomId}`,
        JSON.stringify({
          roomTitle: session?.roomTitle ?? '',
          attemptId: session?.attemptId,
          status: 'auto_submitted',
          reason,
        }),
      );
      router.replace(`/exam/${roomId}/submitted`);
    },
    onDeadlineUpdated: (newDeadline) => {
      setDeadlineOverride(newDeadline);
    },
  });

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-sm font-medium">
          Đang tải đề thi và đồng bộ đồng hồ server...
        </p>
      </main>
    );
  }

  if (error || !session || session.questions.length === 0) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-red-200 p-8 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">
            Không thể vào bài thi
          </h1>
          <p className="text-sm text-slate-600">
            {error ?? 'Đề thi chưa có câu hỏi nào.'}
          </p>
          <button
            onClick={() => router.push('/join')}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 text-sm font-semibold"
          >
            Quay lại trang nhập PIN
          </button>
        </div>
      </main>
    );
  }

  const isLocked = session.status === 'locked' || proctorLocked;

  const currentQuestion = session.questions[currentIndex];
  const currentSelected = answers[String(currentQuestion.id)] ?? [];
  const answeredCount = session.questions.filter(
    (q) => (answers[String(q.id)]?.length ?? 0) > 0,
  ).length;
  const unansweredCount = session.questions.length - answeredCount;

  const toggleOption = (optionId: number) => {
    if (session.status !== 'in_progress') return;
    if (currentQuestion.type === 'single') {
      selectAnswer(currentQuestion.id, [optionId]);
    } else {
      const exists = currentSelected.includes(optionId);
      const next = exists
        ? currentSelected.filter((id) => id !== optionId)
        : [...currentSelected, optionId];
      selectAnswer(currentQuestion.id, next);
    }
  };

  const toggleFlag = (questionId: number) => {
    setFlaggedIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Dark Navy Sticky Header matching Figma U04 */}
      <header className="sticky top-0 z-20 bg-[#1E2B3B] text-white border-b border-white/10 px-4 lg:px-8 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-bold text-white truncate">
              {session.roomTitle}
            </h1>
            <div className="flex items-center gap-3 text-xs mt-0.5">
              {saveStatus === 'saving' && (
                <span className="inline-flex items-center gap-1 text-indigo-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Đang lưu đáp án...
                </span>
              )}
              {saveStatus === 'saved' && (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <Cloud className="w-3.5 h-3.5" />
                  Đã lưu tự động
                </span>
              )}
              {saveStatus === 'offline' && (
                <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
                  <CloudOff className="w-3.5 h-3.5" />
                  Đang offline – đã lưu tạm trên máy
                </span>
              )}
              {saveStatus === 'error' && (
                <span className="inline-flex items-center gap-1 text-red-400">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Lỗi lưu, sẽ tự thử lại
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-base font-bold border ${
                isCritical
                  ? 'bg-red-950/90 text-red-300 border-red-400 animate-pulse'
                  : isWarning
                    ? 'bg-amber-950/80 text-amber-300 border-amber-400'
                    : 'bg-[#0F172A] text-[#F7B764] border-[#F7B764]/80'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formattedTime}
            </div>

            <div className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-semibold text-slate-200">
              <ShieldAlert className="w-4 h-4 text-[#F7B764]" />
              Vi phạm: {liveViolationCount}/{session.maxViolations}
            </div>

            <button
              onClick={() => setShowSubmitModal(true)}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] hover:bg-indigo-500 text-white text-sm font-bold px-4 py-2 shadow-sm transition"
            >
              <Send className="w-4 h-4" />
              Nộp bài
            </button>
          </div>
        </div>
      </header>

      {/* Locked Banner (BR-08) */}
      {isLocked && (
        <div className="bg-red-600 text-white px-4 py-3 text-center text-sm font-semibold">
          Bài thi của bạn đang bị khóa do vượt ngưỡng vi phạm quy chế. Vui lòng
          liên hệ giảng viên giám thị để mở khóa.
        </div>
      )}

      {/* Teacher Announcement Banner */}
      {announcement && (
        <div className="bg-indigo-600 text-white px-4 py-2.5 text-center text-xs font-semibold flex items-center justify-center gap-3">
          <span>Thông báo từ giảng viên: {announcement}</span>
          <button
            type="button"
            onClick={clearAnnouncement}
            className="rounded bg-white/20 px-2 py-0.5 text-[11px] hover:bg-white/30"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Fullscreen Prompt Banner */}
      {!isLocked &&
        session.proctorConfig?.requireFullscreen &&
        !isFullscreen && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs font-semibold text-amber-900 flex flex-wrap items-center justify-center gap-3">
            <span>
              Phòng thi yêu cầu bật chế độ toàn màn hình (Fullscreen) để tiếp tục
              giám sát.
            </span>
            <button
              type="button"
              onClick={() => void enterFullscreen()}
              className="rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-3 py-1 font-semibold transition"
            >
              Bật Fullscreen ngay
            </button>
          </div>
        )}

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Question Card */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 font-bold text-sm px-3 py-1">
                Câu {currentIndex + 1} / {session.questions.length}
              </span>
              <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                {currentQuestion.type === 'multiple'
                  ? 'Chọn nhiều đáp án'
                  : 'Chọn 1 đáp án'}
              </span>
              <span className="text-xs text-slate-500">
                ({currentQuestion.points} điểm)
              </span>
            </div>

            <button
              onClick={() => toggleFlag(currentQuestion.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition ${
                flaggedIds.has(currentQuestion.id)
                  ? 'bg-amber-50 border-amber-300 text-amber-700'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              {flaggedIds.has(currentQuestion.id)
                ? 'Đã đánh dấu'
                : 'Xem lại sau'}
            </button>
          </div>

          <div className="space-y-4">
            <p className="text-base lg:text-lg font-medium text-slate-900 leading-relaxed whitespace-pre-line">
              {currentQuestion.content}
            </p>

            {currentQuestion.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={currentQuestion.imageUrl}
                alt={`Hình minh họa câu ${currentIndex + 1}`}
                className="max-h-80 rounded-xl border border-slate-200 object-contain"
              />
            )}
          </div>

          <div className="space-y-3">
            {currentQuestion.options.map((opt, idx) => {
              const checked = currentSelected.includes(opt.id);
              const letter = String.fromCharCode(65 + idx);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleOption(opt.id)}
                  className={`w-full text-left flex items-start gap-3.5 rounded-xl border p-4 transition ${
                    checked
                      ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                      checked
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="text-sm lg:text-base text-slate-800 leading-relaxed">
                    {opt.content}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              disabled={currentIndex === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              Câu trước
            </button>

            <button
              onClick={() =>
                setCurrentIndex((i) =>
                  Math.min(session.questions.length - 1, i + 1),
                )
              }
              disabled={currentIndex === session.questions.length - 1}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-sm font-medium disabled:opacity-40"
            >
              Câu tiếp
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Question Navigator Sidebar */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-slate-900 text-sm">
              Danh sách câu hỏi
            </h2>
            <span className="text-xs font-medium text-slate-500">
              Đã làm: <strong>{answeredCount}</strong>/{session.questions.length}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {session.questions.map((q, idx) => {
              const isAnswered = (answers[String(q.id)]?.length ?? 0) > 0;
              const isFlagged = flaggedIds.has(q.id);
              const isCurrent = idx === currentIndex;

              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIndex(idx)}
                  className={`relative h-10 rounded-lg text-sm font-semibold transition border ${
                    isCurrent
                      ? 'ring-2 ring-indigo-600 ring-offset-1 border-indigo-600'
                      : ''
                  } ${
                    isFlagged
                      ? 'bg-amber-100 border-amber-300 text-amber-800'
                      : isAnswered
                        ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-200 border border-emerald-400" />
              Đã làm
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-200 border border-amber-400" />
              Xem lại
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-slate-100 border border-slate-300" />
              Chưa làm
            </span>
          </div>
        </aside>
      </main>

      {/* U06: Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-indigo-600 shrink-0" />
              <h3 className="text-lg font-bold text-slate-900">
                Xác nhận nộp bài thi?
              </h3>
            </div>

            <div className="text-sm text-slate-600 space-y-2">
              <p>
                Bạn đã hoàn thành{' '}
                <strong>
                  {answeredCount}/{session.questions.length}
                </strong>{' '}
                câu hỏi.
              </p>
              {unansweredCount > 0 && (
                <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-800">
                  Cảnh báo: Còn <strong>{unansweredCount} câu chưa chọn</strong>{' '}
                  đáp án!
                </p>
              )}
              {flaggedIds.size > 0 && (
                <p className="text-amber-700">
                  Bạn vẫn còn {flaggedIds.size} câu đang đánh dấu xem lại.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowSubmitModal(false)}
                disabled={submitting}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Quay lại làm tiếp
              </button>
              <button
                onClick={() => void handleFinalizeSubmit('manual')}
                disabled={submitting}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-5 py-2 text-sm font-semibold"
              >
                {submitting ? 'Đang nộp bài...' : 'Xác nhận nộp bài'}
              </button>
            </div>
          </div>
        </div>
      )}
      <ViolationModal
        open={warning.open}
        count={warning.count}
        max={warning.max}
        type={warning.type}
        message={warning.message}
        requireFullscreen={Boolean(session.proctorConfig?.requireFullscreen)}
        onClose={closeWarning}
        onEnterFullscreen={() => void enterFullscreen()}
      />
      <LockedAttemptOverlay locked={isLocked} reason={lockReason} />
    </div>
  );
}

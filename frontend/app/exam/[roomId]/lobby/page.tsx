'use client';

import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  Maximize2,
  Play,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { Suspense, useMemo, useState, useSyncExternalStore } from 'react';
import type { JoinRoomResponse } from '@/types/exam';

const emptySubscribe = () => () => {};

const ON_EXCEED_LABELS: Record<string, string> = {
  log_only: 'Chỉ ghi nhận log vi phạm để giảng viên xem xét',
  auto_submit: 'Hệ thống tự động nộp bài ngay lập tức',
  lock: 'Khóa bài thi, chỉ giảng viên giám thị mới mở lại được',
};

export default function ExamLobbyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <ExamLobbyPageContent />
    </Suspense>
  );
}

function ExamLobbyPageContent() {
  const params = useParams<{ roomId: string }>();
  const router = useRouter();
  const roomId = Number(params.roomId);

  const [agreed, setAgreed] = useState(false);
  const [starting, setStarting] = useState(false);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const fullscreenSupported = useMemo(() => {
    if (!isClient) return true;
    return typeof document.documentElement.requestFullscreen === 'function';
  }, [isClient]);

  const joinData = useMemo<JoinRoomResponse | null>(() => {
    if (!isClient) return null;
    const raw = window.sessionStorage.getItem(`quizguard_room_${roomId}`);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as JoinRoomResponse;
    } catch {
      return null;
    }
  }, [isClient, roomId]);

  const handleStartExam = async () => {
    setStarting(true);
    try {
      const requireFullscreen =
        joinData?.room.proctorConfig?.requireFullscreen ?? true;
      if (requireFullscreen && fullscreenSupported && !document.fullscreenElement) {
        try {
          await document.documentElement.requestFullscreen();
        } catch {
          // Trình duyệt từ chối fullscreen — màn làm bài sẽ nhắc bật lại
        }
      }
      router.push(`/exam/${roomId}/attempt`);
    } finally {
      setStarting(false);
    }
  };

  if (!joinData) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">
            Chưa có thông tin phòng chờ
          </h1>
          <p className="text-sm text-slate-600">
            Vui lòng nhập lại mã PIN 6 chữ số để vào phòng thi hợp lệ.
          </p>
          <button
            onClick={() => router.push('/join')}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại nhập mã PIN
          </button>
        </div>
      </main>
    );
  }

  const { room, existingAttempt } = joinData;
  const isSubmitted =
    existingAttempt &&
    ['submitted', 'auto_submitted', 'graded'].includes(existingAttempt.status);
  const canStart = room.status === 'open' && !isSubmitted;

  return (
    <main className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-indigo-600 text-white px-6 py-5">
          <p className="text-xs uppercase tracking-wider text-indigo-200 font-semibold">
            Phòng chờ & Nội quy thi
          </p>
          <h1 className="text-2xl font-bold mt-1">{room.title}</h1>
          <div className="flex flex-wrap gap-4 mt-3 text-sm text-indigo-100">
            <span className="inline-flex items-center gap-1.5">
              <User className="w-4 h-4" />
              GV: {room.teacherName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              Thời lượng: {room.durationMinutes} phút
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="w-4 h-4" />
              {room.questionCount} câu hỏi
            </span>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {room.status === 'scheduled' && (
            <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 text-sm text-blue-800">
              Phòng thi hiện đang ở trạng thái <strong>chưa mở</strong>. Vui
              lòng chờ giảng viên mở phòng
              {room.openAt
                ? ` (dự kiến: ${new Date(room.openAt).toLocaleString('vi-VN')})`
                : ''}
              .
            </div>
          )}

          {isSubmitted && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Bạn đã hoàn thành và nộp bài trong phòng thi này.</span>
            </div>
          )}

          {existingAttempt && existingAttempt.status === 'in_progress' && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800">
              Bạn đang có một lượt làm bài dang dở. Bấm{' '}
              <strong>Tiếp tục làm bài</strong> để khôi phục đáp án và thời gian
              còn lại.
            </div>
          )}

          {!fullscreenSupported && room.proctorConfig.requireFullscreen && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
              Trình duyệt của bạn không hỗ trợ chế độ Toàn màn hình (Fullscreen
              API). Khuyến nghị sử dụng Chrome hoặc Edge trên máy tính.
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
            <div className="flex items-center gap-2 text-slate-900 font-semibold">
              <ShieldAlert className="w-5 h-5 text-indigo-600" />
              Nội quy giám sát tự động (QuizGuard)
            </div>
            <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
              {room.proctorConfig.requireFullscreen && (
                <li>
                  Bắt buộc bật chế độ <strong>Toàn màn hình (Fullscreen)</strong>{' '}
                  trong suốt quá trình làm bài.
                </li>
              )}
              {room.proctorConfig.detectTab && (
                <li>
                  Không chuyển tab, không mở cửa sổ ứng dụng khác — mọi lần rời
                  trang đều được ghi log thời gian thực về cho giảng viên.
                </li>
              )}
              {room.proctorConfig.blockCopy && (
                <li>Chặn sao chép (Copy/Paste) và menu chuột phải.</li>
              )}
              <li>
                Ngưỡng vi phạm tối đa:{' '}
                <strong>{room.proctorConfig.maxViolations} lần</strong>. Khi
                vượt ngưỡng:{' '}
                <strong>
                  {ON_EXCEED_LABELS[room.proctorConfig.onExceed] ??
                    room.proctorConfig.onExceed}
                </strong>
                .
              </li>
              <li>
                Đáp án được tự động lưu liên tục lên server. Đồng hồ tính theo
                giờ server và tự động nộp khi hết giờ.
              </li>
            </ul>
          </div>

          {canStart && (
            <label className="flex items-start gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-slate-700">
                Tôi đã đọc kỹ nội quy phòng thi, hiểu rằng hành vi rời trang sẽ
                được ghi nhận và sẵn sàng bắt đầu làm bài.
              </span>
            </label>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <button
              onClick={() => router.push('/join')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="w-4 h-4" />
              Đổi mã PIN
            </button>

            {canStart && (
              <button
                onClick={handleStartExam}
                disabled={!agreed || starting}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold px-6 py-3 transition"
              >
                {room.proctorConfig.requireFullscreen ? (
                  <Maximize2 className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                {starting
                  ? 'Đang mở bài thi...'
                  : existingAttempt
                    ? 'Tiếp tục làm bài'
                    : 'Bắt đầu làm bài'}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

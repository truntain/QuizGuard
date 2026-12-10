'use client';

import { AlertTriangle, Lock, Maximize2, ShieldAlert } from 'lucide-react';

const VIOLATION_LABELS: Record<string, string> = {
  TAB_HIDDEN: 'Rời khỏi tab làm bài',
  WINDOW_BLUR: 'Mất tiêu điểm cửa sổ trình duyệt',
  EXIT_FULLSCREEN: 'Thoát chế độ toàn màn hình (Fullscreen)',
  COPY: 'Thao tác sao chép (Copy)',
  PASTE: 'Thao tác dán (Paste)',
  CONTEXTMENU: 'Mở menu chuột phải',
  BLOCKED_SHORTCUT: 'Sử dụng phím tắt bị cấm',
  MULTI_SESSION: 'Phát hiện đăng nhập nhiều phiên',
  DISCONNECT: 'Mất kết nối máy chủ',
};

interface ViolationModalProps {
  open: boolean;
  count: number;
  max: number;
  type: string;
  message: string;
  requireFullscreen: boolean;
  onClose: () => void;
  onEnterFullscreen: () => void;
}

export function ViolationModal({
  open,
  count,
  max,
  type,
  message,
  requireFullscreen,
  onClose,
  onEnterFullscreen,
}: ViolationModalProps) {
  if (!open) return null;

  const label = VIOLATION_LABELS[type] ?? type;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-[#FECACA] bg-white p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#C81E1E]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#0F172A]">
                Cảnh báo giám sát thi
              </h3>
              <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 font-mono text-xs font-bold text-[#C81E1E]">
                {count} / {max}
              </span>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-[#C81E1E]">
              {label}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#475569]">
              {message} Nếu tiếp tục vi phạm đạt ngưỡng cho phép, hệ thống sẽ tự
              động xử lý theo quy chế phòng thi.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          {requireFullscreen && (
            <button
              type="button"
              onClick={() => {
                onEnterFullscreen();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#4338CA]"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Vào lại Fullscreen & Tiếp tục
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#334155] transition hover:bg-[#F8FAFC]"
          >
            Tôi đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
}

interface LockedOverlayProps {
  locked: boolean;
  reason: string | null;
}

export function LockedAttemptOverlay({ locked, reason }: LockedOverlayProps) {
  if (!locked) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-[#FECACA] bg-white p-7 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#C81E1E]">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-lg font-extrabold text-[#0F172A]">
          Bài thi tạm thời bị khóa
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#475569]">
          {reason ??
            'Bạn đã vượt quá số lần vi phạm cho phép. Vui lòng giữ nguyên màn hình và liên hệ giảng viên để được mở khóa.'}
        </p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-xs font-medium text-[#64748B]">
          <ShieldAlert className="h-4 w-4 text-[#C81E1E]" />
          Đang chờ giảng viên mở khóa trên hệ thống...
        </div>
      </div>
    </div>
  );
}


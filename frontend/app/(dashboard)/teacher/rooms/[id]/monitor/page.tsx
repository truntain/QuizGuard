'use client';

import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Clock,
  Loader2,
  LockOpen,
  Megaphone,
  OctagonX,
  Search,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { getApiErrorMessage } from '@/lib/api';
import { createAuthSocket } from '@/lib/socket';
import {
  proctorReportsService,
  type MonitorStudent,
  type RoomMonitorResponse,
} from '@/services/proctor-reports.service';

const STATUS_STYLE: Record<
  MonitorStudent['status'],
  { label: string; cls: string }
> = {
  in_progress: {
    label: 'Đang làm',
    cls: 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]',
  },
  locked: {
    label: 'Bị khóa',
    cls: 'border-[#FECACA] bg-[#FEF2F2] text-[#C81E1E]',
  },
  disconnected: {
    label: 'Mất kết nối',
    cls: 'border-[#CBD5E1] bg-[#F1F5F9] text-[#475569]',
  },
  submitted: {
    label: 'Đã nộp',
    cls: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]',
  },
  auto_submitted: {
    label: 'Tự động nộp',
    cls: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]',
  },
  graded: {
    label: 'Đã chấm',
    cls: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]',
  },
};

const VIOLATION_LABEL: Record<string, string> = {
  TAB_HIDDEN: 'Rời tab',
  WINDOW_BLUR: 'Mất focus',
  EXIT_FULLSCREEN: 'Thoát Fullscreen',
  COPY: 'Sao chép',
  PASTE: 'Dán nội dung',
  CONTEXTMENU: 'Chuột phải',
  BLOCKED_SHORTCUT: 'Phím tắt cấm',
  MULTI_SESSION: 'Đa phiên',
  DISCONNECT: 'Mất kết nối',
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatViolationSummary(
  type: string,
  durationMs: number | null,
): string {
  const base = VIOLATION_LABEL[type] ?? type;
  if (durationMs && durationMs > 0) {
    return `${base} ${Math.max(1, Math.round(durationMs / 1000))}s`;
  }
  return base;
}

export default function MonitorRoomPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <MonitorRoomPageContent />
    </Suspense>
  );
}

function MonitorRoomPageContent() {
  const params = useParams<{ id: string }>();
  const roomId = Number(params.id);

  const [room, setRoom] = useState<RoomMonitorResponse['room'] | null>(null);
  const [students, setStudents] = useState<MonitorStudent[]>([]);
  const [selectedAttemptId, setSelectedAttemptId] = useState<number | null>(
    null,
  );
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [liveAlert, setLiveAlert] = useState<string | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [flashingIds, setFlashingIds] = useState<Set<number>>(new Set());
  const [announceText, setAnnounceText] = useState('');
  const [showAnnounceBox, setShowAnnounceBox] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  const loadSnapshot = useCallback(async () => {
    try {
      const data = await proctorReportsService.getRoomMonitor(roomId);
      setRoom(data.room);
      setStudents(data.students);
      setSelectedAttemptId((prev) =>
        prev && data.students.some((s) => s.attemptId === prev)
          ? prev
          : (data.students[0]?.attemptId ?? null),
      );
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải dữ liệu giám sát phòng.'));
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    if (!roomId) return;
    const timer = window.setTimeout(() => {
      void loadSnapshot();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [roomId, loadSnapshot]);

  useEffect(() => {
    if (!roomId) return;
    const socket = createAuthSocket();
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      socket.emit('monitor:join', { roomId });
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('monitor:student_joined', () => {
      void loadSnapshot();
    });

    socket.on(
      'monitor:progress',
      (payload: { attemptId: number; answered: number }) => {
        setStudents((prev) =>
          prev.map((s) =>
            s.attemptId === payload.attemptId
              ? {
                  ...s,
                  answeredCount: payload.answered,
                  status: s.status === 'disconnected' ? 'in_progress' : s.status,
                }
              : s,
          ),
        );
      },
    );

    socket.on(
      'monitor:violation',
      (payload: {
        attemptId: number;
        student: { fullName: string; studentCode: string | null };
        type: string;
        duration: number | null;
        severity: 'low' | 'medium' | 'high';
        questionIndex: number | null;
        occurredAt: string;
        count: number;
      }) => {
        const summary = formatViolationSummary(payload.type, payload.duration);
        setLiveAlert(
          `${payload.student.fullName}${payload.student.studentCode ? ` (${payload.student.studentCode})` : ''} vừa vi phạm: ${summary} — Tổng ${payload.count} lần`,
        );

        setFlashingIds((prev) => {
          const next = new Set(prev);
          next.add(payload.attemptId);
          return next;
        });
        window.setTimeout(() => {
          setFlashingIds((prev) => {
            const next = new Set(prev);
            next.delete(payload.attemptId);
            return next;
          });
        }, 4000);

        setStudents((prev) =>
          prev.map((s) =>
            s.attemptId === payload.attemptId
              ? {
                  ...s,
                  violationCount: payload.count,
                  logs: [
                    {
                      id: Date.now(),
                      type: payload.type,
                      durationMs: payload.duration,
                      questionIndex: payload.questionIndex,
                      severity: payload.severity,
                      occurredAt: payload.occurredAt,
                    },
                    ...s.logs,
                  ],
                }
              : s,
          ),
        );
      },
    );

    socket.on(
      'monitor:student_update',
      (payload: { attemptId: number; status: MonitorStudent['status'] }) => {
        setStudents((prev) =>
          prev.map((s) =>
            s.attemptId === payload.attemptId
              ? { ...s, status: payload.status }
              : s,
          ),
        );
      },
    );

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [roomId, loadSnapshot]);

  const selected =
    students.find((s) => s.attemptId === selectedAttemptId) ??
    students[0] ??
    null;

  const filtered = students.filter(
    (s) =>
      !search.trim() ||
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.studentCode.toLowerCase().includes(search.toLowerCase()),
  );

  const totalCount = students.length;
  const activeCount = students.filter((s) => s.status === 'in_progress').length;
  const submittedCount = students.filter(
    (s) =>
      s.status === 'submitted' ||
      s.status === 'auto_submitted' ||
      s.status === 'graded',
  ).length;
  const violatedCount = students.filter((s) => s.violationCount > 0).length;

  const handleUnlock = async (attemptId: number) => {
    setBusyAction(true);
    try {
      await proctorReportsService.unlockAttempt(attemptId);
      setStudents((prev) =>
        prev.map((s) =>
          s.attemptId === attemptId ? { ...s, status: 'in_progress' } : s,
        ),
      );
      setNotice('Đã mở khóa bài thi cho thí sinh tiếp tục làm bài.');
    } catch (err) {
      setNotice(getApiErrorMessage(err, 'Không thể mở khóa bài thi.'));
    } finally {
      setBusyAction(false);
    }
  };

  const handleExtendAttempt = async (s: MonitorStudent, minutes: number) => {
    setBusyAction(true);
    try {
      await proctorReportsService.extendAttempt(s.attemptId, minutes);
      setNotice(`Đã cộng +${minutes} phút cho ${s.fullName} (${s.studentCode}).`);
    } catch (err) {
      setNotice(getApiErrorMessage(err, 'Không thể gia hạn cho thí sinh.'));
    } finally {
      setBusyAction(false);
    }
  };

  const handleForceSubmit = async (attemptId: number) => {
    setBusyAction(true);
    try {
      await proctorReportsService.forceSubmitAttempt(attemptId);
      setStudents((prev) =>
        prev.map((s) =>
          s.attemptId === attemptId ? { ...s, status: 'auto_submitted' } : s,
        ),
      );
      setNotice('Đã buộc nộp bài và ghi nhận kết quả thí sinh.');
    } catch (err) {
      setNotice(getApiErrorMessage(err, 'Không thể buộc nộp bài thi.'));
    } finally {
      setBusyAction(false);
    }
  };

  const handleExtendRoom = async () => {
    setBusyAction(true);
    try {
      await proctorReportsService.extendRoom(roomId, 10);
      setNotice('Đã cộng thêm +10 phút cho phòng thi.');
      void loadSnapshot();
    } catch (err) {
      setNotice(getApiErrorMessage(err, 'Không thể gia hạn phòng thi.'));
    } finally {
      setBusyAction(false);
    }
  };

  const handleSendAnnouncement = () => {
    const msg = announceText.trim();
    if (!msg || !socketRef.current?.connected) return;
    socketRef.current.emit('monitor:announce', { roomId, message: msg });
    setNotice(`Đã gửi thông báo tới toàn phòng thi: "${msg}"`);
    setAnnounceText('');
    setShowAnnounceBox(false);
  };

  const handleCloseRoom = async () => {
    setBusyAction(true);
    try {
      await proctorReportsService.closeRoom(roomId);
      setNotice('Đã đóng phòng thi và tự động nộp các bài đang làm.');
      void loadSnapshot();
    } catch (err) {
      setNotice(getApiErrorMessage(err, 'Không thể đóng phòng thi.'));
    } finally {
      setBusyAction(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell title="Giám sát Realtime" subtitle="Đang tải dữ liệu phòng thi...">
        <div className="flex items-center justify-center py-20 text-sm text-[#64748B]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#4F46E5]" />
          Đang tải danh sách thí sinh...
        </div>
      </DashboardShell>
    );
  }

  if (error || !room) {
    return (
      <DashboardShell title="Giám sát Realtime">
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-6 text-sm text-[#C81E1E]">
          <div className="flex items-center gap-2 font-bold">
            <AlertCircle className="h-5 w-5" />
            {error ?? 'Không tìm thấy phòng thi.'}
          </div>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title={`Giám sát Realtime · ${room.title}`}
      subtitle={`PIN: ${room.pin} · Trạng thái: ${room.status} · Thời lượng: ${room.durationMinutes} phút`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold ${
              socketConnected
                ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]'
                : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
            }`}
          >
            {socketConnected ? (
              <Wifi className="h-3.5 w-3.5" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" />
            )}
            {socketConnected ? 'Socket.IO Đã kết nối' : 'Đang kết nối lại...'}
          </span>
          <button
            type="button"
            disabled={busyAction}
            onClick={() => void handleExtendRoom()}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <Clock className="h-3.5 w-3.5" />
            +10 phút
          </button>
          <button
            type="button"
            onClick={() => setShowAnnounceBox((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-4 py-2 text-sm font-semibold text-[#4F46E5] hover:bg-[#E0E7FF]"
          >
            <Megaphone className="h-3.5 w-3.5" />
            Nhắc cả lớp
          </button>
          <Link
            href={`/teacher/rooms/${roomId}/results`}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Phổ điểm
          </Link>
          <button
            type="button"
            disabled={busyAction || room.status === 'closed'}
            onClick={() => void handleCloseRoom()}
            className="inline-flex items-center gap-1 rounded-xl bg-[#C81E1E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#991B1B] disabled:opacity-50"
          >
            <OctagonX className="h-3.5 w-3.5" />
            Đóng phòng
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Monitor Table (8 cols) */}
        <div className="space-y-5 xl:col-span-8">
          {liveAlert && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#C81E1E]">
              <span className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                CẢNH BÁO REALTIME: {liveAlert}
              </span>
              <button
                type="button"
                onClick={() => setLiveAlert(null)}
                className="shrink-0 font-mono text-sm underline"
              >
                Ẩn
              </button>
            </div>
          )}

          {notice && (
            <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-4 py-2.5 text-sm font-semibold text-[#4F46E5]">
              {notice}
            </div>
          )}

          {showAnnounceBox && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#C7D2FE] bg-white p-3 shadow-sm">
              <input
                type="text"
                value={announceText}
                onChange={(e) => setAnnounceText(e.target.value)}
                placeholder="Nhập nội dung nhắc nhở gửi tới tất cả sinh viên đang thi..."
                className="flex-1 rounded-xl border border-[#E2E8F0] px-4 py-2 text-sm focus:border-[#4F46E5] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSendAnnouncement}
                disabled={!announceText.trim() || !socketConnected}
                className="rounded-xl bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-40"
              >
                Gửi ngay
              </button>
            </div>
          )}

          {/* 4 KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { l: 'Tổng thí sinh', v: String(totalCount), c: 'text-[#0F172A]' },
              { l: 'Đang làm bài', v: String(activeCount), c: 'text-[#15803D]' },
              { l: 'Đã nộp bài', v: String(submittedCount), c: 'text-[#4F46E5]' },
              { l: 'Có vi phạm (>0)', v: String(violatedCount), c: 'text-[#C81E1E]' },
            ].map((k) => (
              <div
                key={k.l}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm"
              >
                <p className="text-sm font-medium text-[#64748B]">{k.l}</p>
                <p className={`mt-1 font-mono text-2xl font-bold ${k.c}`}>
                  {k.v}
                </p>
              </div>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên sinh viên hoặc MSSV..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#4F46E5] focus:outline-none"
            />
          </div>

          {/* Live Table */}
          <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
            {filtered.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#64748B]">
                Chưa có thí sinh nào tham gia phòng thi này.
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-sm font-bold uppercase text-[#64748B]">
                  <tr>
                    <th className="px-4 py-3">Sinh viên / MSSV</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Tiến độ</th>
                    <th className="px-4 py-3">Vi phạm</th>
                    <th className="px-4 py-3">Gần nhất</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filtered.map((s) => {
                    const st = STATUS_STYLE[s.status] ?? STATUS_STYLE.in_progress;
                    const isSel = selected?.attemptId === s.attemptId;
                    const lastLog = s.logs[0];
                    return (
                      <tr
                        key={s.attemptId}
                        onClick={() => setSelectedAttemptId(s.attemptId)}
                        className={`cursor-pointer transition ${
                          flashingIds.has(s.attemptId)
                            ? 'animate-pulse bg-red-100'
                            : s.status === 'locked'
                              ? 'bg-[#FEF2F2]/70 hover:bg-[#FEF2F2]'
                              : isSel
                                ? 'bg-[#EEF2FF]/50'
                                : 'hover:bg-[#F8FAFC]/70'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0F172A]">
                            {s.fullName}
                          </p>
                          <p className="font-mono text-sm text-[#64748B]">
                            {s.studentCode}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-sm font-bold text-[#0F172A]">
                          {s.answeredCount} / {s.totalQuestions}
                        </td>
                        <td
                          className={`px-4 py-3 font-mono text-sm font-bold ${
                            s.violationCount >= s.maxViolations
                              ? 'text-[#C81E1E]'
                              : s.violationCount > 0
                                ? 'text-[#B45309]'
                                : 'text-[#15803D]'
                          }`}
                        >
                          {s.violationCount} / {s.maxViolations}
                        </td>
                        <td className="px-4 py-3 text-sm text-[#334155]">
                          {lastLog
                            ? formatViolationSummary(
                                lastLog.type,
                                lastLog.durationMs,
                              )
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`inline-block rounded-lg px-2.5 py-1 text-sm font-semibold ${
                              isSel
                                ? 'bg-[#4F46E5] text-white'
                                : 'border border-[#E2E8F0] bg-white text-[#0F172A]'
                            }`}
                          >
                            {isSel ? 'Đang xem →' : 'Chi tiết'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right Violation Drawer (4 cols) */}
        <aside className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm xl:col-span-4">
          {!selected ? (
            <div className="py-12 text-center text-sm text-[#64748B]">
              Chọn một thí sinh trong bảng để xem chi tiết vi phạm và can thiệp.
            </div>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 font-mono text-xs font-bold text-[#C81E1E]">
                <ShieldAlert className="h-3.5 w-3.5" />
                HỒ SƠ GIÁM SÁT THÍ SINH
              </span>
              <h2 className="mt-3 text-xl font-bold text-[#0F172A]">
                {selected.fullName}
              </h2>
              <p className="mt-0.5 font-mono text-sm text-[#64748B]">
                MSSV: {selected.studentCode} · Vi phạm: {selected.violationCount}/
                {selected.maxViolations}
              </p>

              <div className="mt-5 space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#334155]">
                  Lịch sử vi phạm (CheatLog Timeline)
                </h3>
                {selected.logs.length === 0 ? (
                  <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF3] p-4 text-sm font-medium text-[#15803D]">
                    Thí sinh chưa ghi nhận vi phạm nào.
                  </div>
                ) : (
                  <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                    {selected.logs.map((log) => (
                      <div
                        key={log.id}
                        className={`rounded-xl border p-3.5 ${
                          log.severity === 'high'
                            ? 'border-[#FECACA] bg-[#FEF2F2]'
                            : 'border-[#FDE68A] bg-[#FFFBEB]'
                        }`}
                      >
                        <p
                          className={`font-mono text-sm font-bold ${
                            log.severity === 'high'
                              ? 'text-[#C81E1E]'
                              : 'text-[#B45309]'
                          }`}
                        >
                          {formatTime(log.occurredAt)} ·{' '}
                          {formatViolationSummary(log.type, log.durationMs)}
                        </p>
                        <p className="mt-1 text-sm text-[#334155]">
                          {log.questionIndex !== null
                            ? `Câu #${log.questionIndex + 1} · `
                            : ''}
                          Mức độ: {log.severity}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 space-y-2.5 border-t border-[#E2E8F0] pt-5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#334155]">
                  Can thiệp trực tiếp của Giám thị
                </h3>
                <button
                  type="button"
                  disabled={busyAction || selected.status !== 'locked'}
                  onClick={() => void handleUnlock(selected.attemptId)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#166534] disabled:opacity-40"
                >
                  <LockOpen className="h-4 w-4" />
                  Mở khóa cho thí sinh làm tiếp
                </button>
                <button
                  type="button"
                  disabled={
                    busyAction ||
                    (selected.status !== 'in_progress' &&
                      selected.status !== 'locked')
                  }
                  onClick={() => void handleExtendAttempt(selected, 5)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-4 py-2.5 text-sm font-semibold text-[#4F46E5] transition hover:bg-[#E0E7FF] disabled:opacity-40"
                >
                  <Clock className="h-4 w-4" />
                  Cộng thêm +5 phút làm bài
                </button>
                <button
                  type="button"
                  disabled={
                    busyAction ||
                    (selected.status !== 'in_progress' &&
                      selected.status !== 'locked')
                  }
                  onClick={() => void handleForceSubmit(selected.attemptId)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C81E1E] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#991B1B] disabled:opacity-40"
                >
                  <OctagonX className="h-4 w-4" />
                  Buộc nộp bài ngay lập tức
                </button>
              </div>
            </>
          )}
        </aside>
      </div>
    </DashboardShell>
  );
}

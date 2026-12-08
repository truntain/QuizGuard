'use client';

import {
  AlertCircle,
  BarChart3,
  Clock,
  Copy,
  Eye,
  Lock,
  LogIn,
  MonitorPlay,
  Play,
  Plus,
  PlusCircle,
  RefreshCw,
  Send,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { getApiErrorMessage } from '@/lib/api';
import { examService } from '@/services/exam.service';
import { roomService } from '@/services/room.service';
import { useAuthStore } from '@/store/auth-store';
import type { RoomStatus } from '@/types/exam';
import type { RoomListItem } from '@/types/room';

const STATUS_BADGE: Record<RoomStatus, { label: string; className: string }> = {
  draft: {
    label: 'Nháp',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  scheduled: {
    label: 'Đã lên lịch',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  open: {
    label: 'Đang mở',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  closed: {
    label: 'Đã đóng',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  published: {
    label: 'Đã công bố điểm',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  cancelled: {
    label: 'Đã hủy',
    className: 'bg-red-50 text-red-700 border-red-200',
  },
};

export default function TeacherRoomsPage() {
  const user = useAuthStore((s) => s.user);
  const [rooms, setRooms] = useState<RoomListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAuthed, setIsAuthed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<number | null>(null);
  const [copiedPin, setCopiedPin] = useState<string | null>(null);

  // Đăng nhập nhanh dự phòng cho GV khi TV3 chưa hoàn tất trang /login
  const [email, setEmail] = useState('teacher@gmail.com');
  const [password, setPassword] = useState('123456');
  const [loginLoading, setLoginLoading] = useState(false);

  const loadRooms = useCallback(async () => {
    try {
      const ok = await examService.ensureAuthenticated();
      setIsAuthed(ok);
      if (!ok) {
        setError(null);
        return;
      }
      const data = await roomService.listRooms();
      setRooms(data);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải danh sách phòng thi.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const ok = await examService.ensureAuthenticated();
        if (!active) return;
        setIsAuthed(ok);
        if (!ok) return;
        const data = await roomService.listRooms();
        if (active) {
          setRooms(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            getApiErrorMessage(err, 'Không thể tải danh sách phòng thi.'),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleQuickLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setError(null);
    try {
      await examService.quickLogin(email, password);
      await loadRooms();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Đăng nhập giảng viên thất bại.'));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAction = async (
    roomId: number,
    fn: () => Promise<unknown>,
  ) => {
    setActionId(roomId);
    setError(null);
    try {
      await fn();
      await loadRooms();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Thao tác thất bại, vui lòng thử lại.'));
    } finally {
      setActionId(null);
    }
  };

  const copyPin = async (pin: string) => {
    try {
      await navigator.clipboard.writeText(pin);
      setCopiedPin(pin);
      window.setTimeout(() => setCopiedPin(null), 2000);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  if (!loading && !isAuthed) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <form
          onSubmit={handleQuickLogin}
          className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-4"
        >
          <h1 className="text-xl font-bold text-slate-900">
            Đăng nhập Giảng viên
          </h1>
          <p className="text-sm text-slate-500">
            Đăng nhập để quản lý, mở phòng thi và chiếu mã PIN.
          </p>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Mật khẩu
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900"
            />
          </div>
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loginLoading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-2.5"
          >
            <LogIn className="w-4 h-4" />
            {loginLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Quản lý Phòng thi PIN
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {user ? `Giảng viên: ${user.fullName} · ` : ''}
              Tạo phòng thi, mở/đóng phòng và trình chiếu mã PIN cho lớp.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => void loadRooms()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2.5 text-sm font-medium"
            >
              <RefreshCw className="w-4 h-4" />
              Làm mới
            </button>
            <Link
              href="/teacher/rooms/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 text-sm font-semibold shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Tạo phòng thi mới
            </Link>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
            Đang tải danh sách phòng thi...
          </div>
        ) : rooms.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <p className="text-slate-700 font-semibold">
              Chưa có phòng thi nào được tạo
            </p>
            <p className="text-sm text-slate-500">
              Bấm nút &ldquo;Tạo phòng thi mới&rdquo; để sinh mã PIN 6 chữ số từ
              đề thi của bạn.
            </p>
            <Link
              href="/teacher/rooms/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Tạo phòng đầu tiên
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {rooms.map((room) => {
              const badge = STATUS_BADGE[room.status];
              const busy = actionId === room.id;

              return (
                <div
                  key={room.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-bold text-slate-900 truncate">
                        {room.title}
                      </h2>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                      <button
                        type="button"
                        onClick={() => void copyPin(room.pin)}
                        title="Sao chép mã PIN"
                        className="inline-flex items-center gap-1.5 font-mono font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg transition"
                      >
                        PIN: {room.pin}
                        <Copy className="w-3.5 h-3.5" />
                        {copiedPin === room.pin && (
                          <span className="text-[11px] font-sans text-emerald-700">
                            Đã chép
                          </span>
                        )}
                      </button>

                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-4 h-4 text-slate-400" />
                        {room.durationMinutes} phút
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <Users className="w-4 h-4 text-slate-400" />
                        {room._count.attempts} thí sinh
                      </span>

                      <span className="text-slate-500 truncate">
                        Đề: <strong>{room.exam.title}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(room.status === 'draft' ||
                      room.status === 'scheduled') && (
                      <button
                        onClick={() =>
                          void handleAction(room.id, () =>
                            roomService.openRoom(room.id),
                          )
                        }
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-3.5 py-2 text-xs font-semibold"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Mở phòng ngay
                      </button>
                    )}

                    {(room.status === 'draft' ||
                      room.status === 'scheduled' ||
                      room.status === 'open') && (
                      <Link
                        href={`/teacher/rooms/${room.id}/present`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 text-xs font-semibold"
                      >
                        <MonitorPlay className="w-3.5 h-3.5" />
                        Chiếu PIN / QR
                      </Link>
                    )}

                    {room.status === 'open' && (
                      <>
                        <button
                          onClick={() =>
                            void handleAction(room.id, () =>
                              roomService.extendRoom(room.id, 10),
                            )
                          }
                          disabled={busy}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-semibold"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          +10 phút
                        </button>

                        <Link
                          href={`/teacher/rooms/${room.id}/monitor`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-2 text-xs font-semibold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Giám sát
                        </Link>

                        <button
                          onClick={() =>
                            void handleAction(room.id, () =>
                              roomService.closeRoom(room.id),
                            )
                          }
                          disabled={busy}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-3.5 py-2 text-xs font-semibold"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          Đóng phòng
                        </button>
                      </>
                    )}

                    {room.status === 'closed' && (
                      <button
                        onClick={() =>
                          void handleAction(room.id, () =>
                            roomService.publishRoom(room.id),
                          )
                        }
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-3.5 py-2 text-xs font-semibold"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Công bố điểm
                      </button>
                    )}

                    {(room.status === 'closed' ||
                      room.status === 'published') && (
                      <Link
                        href={`/teacher/rooms/${room.id}/results`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-semibold"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        Phổ điểm & Kết quả
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

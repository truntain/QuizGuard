'use client';

import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Eye,
  Lock,
  Play,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { getApiErrorMessage } from '@/lib/api';
import { examService } from '@/services/exam.service';
import { roomService } from '@/services/room.service';
import type { RoomListItem } from '@/types/room';

export default function PresentRoomPinPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <PresentRoomPinPageContent />
    </Suspense>
  );
}

function PresentRoomPinPageContent() {
  const params = useParams<{ id: string }>();
  const roomId = Number(params.id);

  const [room, setRoom] = useState<RoomListItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<'pin' | 'link' | null>(null);
  const [busy, setBusy] = useState(false);

  const fetchRoom = useCallback(async () => {
    try {
      const ok = await examService.ensureAuthenticated();
      if (!ok) {
        setError('Vui lòng đăng nhập tài khoản Giảng viên để xem mã phòng.');
        return;
      }
      const data = await roomService.getRoom(roomId);
      setRoom(data);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải thông tin phòng thi.'));
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    let active = true;
    const loadOnce = async () => {
      try {
        const ok = await examService.ensureAuthenticated();
        if (!active) return;
        if (!ok) {
          setError('Vui lòng đăng nhập tài khoản Giảng viên để xem mã phòng.');
          return;
        }
        const data = await roomService.getRoom(roomId);
        if (active) {
          setRoom(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            getApiErrorMessage(err, 'Không thể tải thông tin phòng thi.'),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadOnce();
    const interval = window.setInterval(() => {
      void loadOnce();
    }, 5_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [roomId]);

  const joinUrl =
    typeof window !== 'undefined' && room
      ? `${window.location.origin}/join?pin=${room.pin}`
      : '';

  const copyText = async (text: string, type: 'pin' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      // Bỏ qua nếu clipboard bị chặn
    }
  };

  const handleOpen = async () => {
    if (!room) return;
    setBusy(true);
    try {
      await roomService.openRoom(room.id);
      await fetchRoom();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể mở phòng.'));
    } finally {
      setBusy(false);
    }
  };

  const handleClose = async () => {
    if (!room) return;
    setBusy(true);
    try {
      await roomService.closeRoom(room.id);
      await fetchRoom();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể đóng phòng.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Đang tải màn hình trình chiếu mã PIN...
      </main>
    );
  }

  if (error || !room) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
          <p className="text-sm text-slate-300">{error}</p>
          <Link
            href="/teacher/rooms"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại danh sách phòng
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col justify-between p-6 lg:p-10">
      {/* Top Bar */}
      <div className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/teacher/rooms"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Danh sách phòng thi
        </Link>

        <div className="flex items-center gap-3">
          {(room.status === 'draft' || room.status === 'scheduled') && (
            <button
              onClick={() => void handleOpen()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-sm font-semibold"
            >
              <Play className="w-4 h-4" />
              Mở phòng ngay
            </button>
          )}
          {room.status === 'open' && (
            <>
              <Link
                href={`/teacher/rooms/${room.id}/monitor`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-semibold"
              >
                <Eye className="w-4 h-4" />
                Dashboard Giám sát
              </Link>
              <button
                onClick={() => void handleClose()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-500 px-4 py-2 text-sm font-semibold"
              >
                <Lock className="w-4 h-4" />
                Đóng phòng
              </button>
            </>
          )}
        </div>
      </div>

      {/* Center Projection Content */}
      <div className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-4 py-1.5 text-sm font-medium text-indigo-200">
            Trạng thái:{' '}
            <strong className="uppercase">{room.status}</strong>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {room.title}
          </h1>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 inline-block w-full">
            <p className="text-xs uppercase tracking-widest text-slate-400 font-semibold mb-3">
              Mã PIN tham gia phòng thi
            </p>
            <div className="text-6xl sm:text-8xl font-mono font-black tracking-[0.22em] text-indigo-400 select-all">
              {room.pin}
            </div>
            <div className="flex flex-wrap justify-center lg:justify-start gap-3 mt-6">
              <button
                onClick={() => void copyText(room.pin, 'pin')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-2 text-sm font-medium text-slate-200"
              >
                {copied === 'pin' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {copied === 'pin' ? 'Đã sao chép PIN' : 'Sao chép PIN'}
              </button>
              <button
                onClick={() => void copyText(joinUrl, 'link')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-2 text-sm font-medium text-slate-200"
              >
                {copied === 'link' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {copied === 'link' ? 'Đã sao chép Link' : 'Sao chép Link thi'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap justify-center lg:justify-start gap-6 text-slate-300 text-base">
            <span className="inline-flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-400" />
              Thời lượng: <strong>{room.durationMinutes} phút</strong>
            </span>
            <span className="inline-flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-400" />
              Đã vào thi: <strong>{room._count.attempts} sinh viên</strong>
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="bg-white p-6 rounded-3xl shadow-2xl">
            <QRCodeSVG value={joinUrl || room.pin} size={260} level="M" />
          </div>
          <p className="text-sm text-slate-400 mt-4 text-center">
            Quét mã QR hoặc truy cập <code className="text-indigo-300">/join</code>{' '}
            và nhập mã PIN 6 chữ số
          </p>
        </div>
      </div>

      {/* Footer note */}
      <div className="max-w-5xl w-full mx-auto text-center text-xs text-slate-500">
        QuizGuard · Tự động cập nhật số thí sinh mỗi 5 giây
      </div>
    </main>
  );
}

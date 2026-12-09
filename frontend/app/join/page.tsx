'use client';

import { AxiosError } from 'axios';
import {
  AlertCircle,
  ArrowRight,
  KeyRound,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { getApiErrorMessage } from '@/lib/api';
import { examService } from '@/services/exam.service';
import { useAuthStore } from '@/store/auth-store';

export default function JoinRoomPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);

  const [pin, setPin] = useState(() => {
    if (typeof window === 'undefined') return '';
    const q = new URLSearchParams(window.location.search).get('pin') ?? '';
    return q.replace(/\D/g, '').slice(0, 6);
  });
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthed, setIsAuthed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form đăng nhập nhanh dự phòng khi TV3 chưa hoàn tất trang /login
  const [email, setEmail] = useState('sv1@gmail.com');
  const [password, setPassword] = useState('123456');
  const [loginLoading, setLoginLoading] = useState(false);

  useEffect(() => {
    void (async () => {
      const ok = await examService.ensureAuthenticated();
      setIsAuthed(ok);
      setCheckingAuth(false);
    })();
  }, []);

  const handleQuickLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoginLoading(true);
    try {
      await examService.quickLogin(email, password);
      setIsAuthed(true);
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Đăng nhập thất bại, kiểm tra lại email/mật khẩu'),
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleaned = pin.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setError('Vui lòng nhập đủ 6 chữ số mã PIN phòng thi.');
      return;
    }

    setLoading(true);
    try {
      const data = await examService.joinRoomByPin(cleaned);
      window.sessionStorage.setItem(
        `quizguard_room_${data.room.id}`,
        JSON.stringify(data),
      );
      router.push(`/exam/${data.room.id}/lobby`);
    } catch (err) {
      const axiosErr = err as AxiosError;
      if (axiosErr.response?.status === 401) {
        setIsAuthed(false);
        setError('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
      } else {
        setError(
          getApiErrorMessage(
            err,
            'Không thể tham gia phòng thi, vui lòng kiểm tra lại mã PIN.',
          ),
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFBF5] flex flex-col">
      <header className="sticky top-0 z-20 bg-[#1E2B3B] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
            </span>
            <span className="text-lg font-bold tracking-tight">QuizGuard</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition"
            >
              ← Quay lại trang chủ
            </Link>
            <Link
              href="/login"
              className="rounded-full bg-[#F7B764] hover:bg-[#f5aa49] text-[#1E2B3B] font-bold text-xs sm:text-sm px-4 py-2 transition"
            >
              Đăng nhập
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-slate-900/5 border border-slate-200 p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-[#1E2B3B] text-[#F7B764] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#1E2B3B]">
                Nhập mã PIN phòng thi
              </h1>
              <p className="text-xs text-slate-500">
                Nhập 6 chữ số do giảng viên chiếu trên lớp học
              </p>
            </div>
          </div>

        {checkingAuth ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Đang kiểm tra phiên đăng nhập...
          </div>
        ) : !isAuthed ? (
          <form onSubmit={handleQuickLogin} className="space-y-4">
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
              Bạn cần đăng nhập tài khoản <strong>Sinh viên</strong> trước khi
              nhập mã PIN phòng thi.
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Email sinh viên
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-2.5 transition"
            >
              <LogIn className="w-4 h-4" />
              {loginLoading ? 'Đang đăng nhập...' : 'Đăng nhập để vào thi'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="space-y-5">
            {user && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 text-sm text-slate-700 flex items-center justify-between">
                <span>
                  Thí sinh: <strong>{user.fullName}</strong>
                </span>
                {user.studentCode && (
                  <span className="text-xs font-mono bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                    {user.studentCode}
                  </span>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="pin-input"
                className="block text-sm font-medium text-slate-700 mb-2"
              >
                Mã PIN phòng thi (6 chữ số)
              </label>
              <div className="relative">
                <KeyRound className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="pin-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={pin}
                  onChange={(e) =>
                    setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  autoFocus
                  className="w-full rounded-xl border border-slate-300 pl-11 pr-4 py-3.5 text-center text-2xl font-mono tracking-[0.4em] text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || pin.length !== 6}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold py-3 transition"
            >
              {loading ? 'Đang kiểm tra mã PIN...' : 'Vào phòng chờ'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
        </div>
      </main>
    </div>
  );
}

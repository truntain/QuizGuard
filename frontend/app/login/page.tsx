'use client';

import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { getApiErrorMessage } from '@/lib/api';
import { examService } from '@/services/exam.service';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('teacher@hust.edu.vn');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await examService.quickLogin(email.trim(), password);
      const nextParam =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('next')
          : null;
      if (nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')) {
        router.push(nextParam);
        return;
      }
      if (user.role === 'teacher') {
        router.push('/teacher');
      } else if (user.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/student');
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Email hoặc mật khẩu không đúng.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFBF5] text-slate-900">
      {/* Top Navbar matching Home Page & Figma S02 */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#1E2B3B] text-white">
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link href="/" className="flex items-center gap-2.5 group whitespace-nowrap">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm transition group-hover:scale-105">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
            </span>
            <span className="text-lg font-bold tracking-tight">QuizGuard</span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-slate-300 transition hover:text-white sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Quay lại trang chủ</span>
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#F7B764] px-4 py-2 text-xs font-bold text-[#1E2B3B] shadow-sm transition hover:bg-[#f5aa49] sm:text-sm"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Đăng ký
            </Link>
          </div>
        </div>
      </header>

      {/* Subtle top curved Navy/Amber accent matching Home Page Hero */}
      <div className="relative overflow-hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="block h-12 w-full -mt-px sm:h-16"
        >
          <path
            d="M0,0 L1440,0 L1440,110 C1080,25 560,5 0,18 Z"
            fill="#F7B764"
          />
          <path
            d="M0,0 L1440,0 L1440,85 C1090,10 560,0 0,8 Z"
            fill="#1E2B3B"
          />
        </svg>
      </div>

      {/* Main Centered Auth Card */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-16 pt-4">
        <div className="w-full max-w-[448px] rounded-2xl border border-slate-200/90 bg-white p-8 shadow-xl shadow-slate-900/5 sm:p-9">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Cổng đăng nhập QuizGuard
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#1E2B3B]">
              Đăng nhập tài khoản
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Dành cho Sinh viên, Giảng viên và Quản trị viên hệ thống.
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Email tài khoản
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="sinhvien@gmail.com"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E2B3B] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              {loading ? 'Đang xác thực...' : 'Đăng nhập'}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5 text-xs">
            <span className="text-slate-500">Chưa có tài khoản?</span>
            <Link
              href="/register"
              className="inline-flex items-center gap-1 font-bold text-indigo-600 transition hover:text-indigo-700"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Đăng ký ngay →
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          IT4409 · SOICT – ĐHBK Hà Nội · Bảo vệ quyền riêng tư, không yêu cầu Webcam.
        </p>
      </main>
    </div>
  );
}

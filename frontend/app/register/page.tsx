'use client';

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  User,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { apiPost, getApiErrorMessage } from '@/lib/api';
import { ENDPOINTS } from '@/services/endpoints';

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [fullName, setFullName] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      await apiPost(ENDPOINTS.auth.register, {
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
        ...(role === 'student' && studentCode.trim()
          ? { studentCode: studentCode.trim() }
          : {}),
      });

      if (role === 'teacher') {
        setSuccessMsg(
          'Đăng ký tài khoản Giảng viên thành công! Tài khoản đang chờ Quản trị viên phê duyệt trước khi đăng nhập.',
        );
      } else {
        setSuccessMsg(
          'Đăng ký tài khoản Sinh viên thành công! Đang chuyển sang trang đăng nhập...',
        );
        setTimeout(() => router.push('/login'), 1500);
      }
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Không thể đăng ký tài khoản. Vui lòng kiểm tra lại thông tin.'),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFBF5] text-slate-900">
      {/* Top Navbar matching Home Page & Figma S03 */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#1E2B3B] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm transition group-hover:scale-105">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
            </span>
            <span className="text-lg font-bold tracking-tight">QuizGuard</span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition hover:text-white sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Quay lại trang chủ</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F7B764] px-4 py-2 text-xs font-bold text-[#1E2B3B] shadow-sm transition hover:bg-[#f5aa49] sm:text-sm"
            >
              <LogIn className="h-3.5 w-3.5" />
              Đăng nhập
            </Link>
          </div>
        </div>
      </header>

      {/* Subtle top curved Navy/Amber accent */}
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

      {/* Main Centered Register Card */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-16 pt-4">
        <div className="w-full max-w-[496px] rounded-2xl border border-slate-200/90 bg-white p-8 shadow-xl shadow-slate-900/5 sm:p-9">
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              <UserPlus className="h-3.5 w-3.5" />
              Tạo tài khoản mới
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#1E2B3B]">
              Đăng ký sử dụng QuizGuard
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Chọn vai trò phù hợp để hệ thống thiết lập không gian làm việc cho bạn.
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role Selector Cards (Matches Figma S03) */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700">
                Vai trò sử dụng
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                    role === 'student'
                      ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/15'
                      : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <GraduationCap
                      className={`h-4 w-4 ${
                        role === 'student' ? 'text-indigo-600' : 'text-slate-500'
                      }`}
                    />
                    <span
                      className={`text-sm font-bold ${
                        role === 'student' ? 'text-indigo-950' : 'text-slate-900'
                      }`}
                    >
                      Sinh viên
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-500">
                    Nhập mã PIN vào phòng thi &amp; xem kết quả ngay.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('teacher')}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                    role === 'teacher'
                      ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/15'
                      : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <UserCheck
                      className={`h-4 w-4 ${
                        role === 'teacher' ? 'text-indigo-600' : 'text-slate-500'
                      }`}
                    />
                    <span
                      className={`text-sm font-bold ${
                        role === 'teacher' ? 'text-indigo-950' : 'text-slate-900'
                      }`}
                    >
                      Giảng viên
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-500">
                    Tạo đề AI &amp; mở phòng thi (Chờ Admin duyệt).
                  </p>
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-name"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Họ và tên
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reg-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn An"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                />
              </div>
            </div>

            {role === 'student' && (
              <div>
                <label
                  htmlFor="reg-code"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Mã số sinh viên (không bắt buộc)
                </label>
                <div className="relative">
                  <IdCard className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="reg-code"
                    type="text"
                    value={studentCode}
                    onChange={(e) => setStudentCode(e.target.value)}
                    placeholder="20235001"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pl-10 pr-3.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="reg-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="an.nv@gmail.com"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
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
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              {loading ? 'Đang tạo tài khoản...' : 'Đăng ký tài khoản'}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5 text-xs">
            <span className="text-slate-500">Đã có tài khoản QuizGuard?</span>
            <Link
              href="/login"
              className="font-bold text-[#1E2B3B] transition hover:text-indigo-600"
            >
              Đăng nhập ngay →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

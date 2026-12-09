'use client';

import {
  AlertCircle,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  KeyRound,
  LogIn,
  LogOut,
  Shield,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { apiPost, getApiErrorMessage } from '@/lib/api';
import { ENDPOINTS } from '@/services/endpoints';
import { examService } from '@/services/exam.service';
import { useAuthStore } from '@/store/auth-store';

const SEED_ACCOUNTS = [
  {
    label: 'Sinh viên 1',
    email: 'sv1@sis.hust.edu.vn',
    role: 'student',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700',
  },
  {
    label: 'Giảng viên',
    email: 'teacher@hust.edu.vn',
    role: 'teacher',
    badgeClass: 'border-[#B8DFDF] bg-[#E6F4F4] text-[#0E5A64]',
  },
  {
    label: 'Admin',
    email: 'admin@quizguard.vn',
    role: 'admin',
    badgeClass: 'border-orange-200 bg-orange-50 text-orange-700',
  },
  {
    label: 'Sinh viên 2',
    email: 'sv2@sis.hust.edu.vn',
    role: 'student',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700',
  },
] as const;

const SWAGGER_URL =
  (process.env.NEXT_PUBLIC_SOCKET_URL ?? 'http://localhost:3001') + '/docs';

export default function HomePage() {
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [email, setEmail] = useState('teacher@hust.edu.vn');
  const [password, setPassword] = useState('123456');
  const [loginLoading, setLoginLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      await examService.ensureAuthenticated();
      setCheckingAuth(false);
    })();
  }, []);

  const performLogin = async (targetEmail: string, targetPassword: string) => {
    setError(null);
    setSuccessMsg(null);
    setLoginLoading(true);
    try {
      const loggedIn = await examService.quickLogin(
        targetEmail.trim(),
        targetPassword,
      );
      setSuccessMsg(`Đã đăng nhập: ${loggedIn.fullName} (${loggedIn.role})`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Đăng nhập thất bại.'));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleFormLogin = async (e: FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleLogout = async () => {
    try {
      await apiPost(ENDPOINTS.auth.logout);
    } catch {
      // ignore
    } finally {
      clearAuth();
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#141D20]">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[#E5E2DC] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0E5A64] text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#141D20]">
                QuizGuard
              </span>
              <p className="hidden text-[11px] text-[#64747A] sm:block">
                IT4409 · Tạo đề thi AI &amp; Giám sát trực tuyến
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <a
              href={SWAGGER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1 font-mono text-xs font-semibold text-[#64747A] hover:text-[#0E5A64] sm:inline-flex"
            >
              Swagger API
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            {checkingAuth ? (
              <span className="text-xs text-[#64747A]">Đang kiểm tra...</span>
            ) : user ? (
              <div className="flex items-center gap-2">
                <span className="hidden rounded-full border border-[#B8DFDF] bg-[#E6F4F4] px-3 py-1 font-mono text-xs font-bold text-[#0E5A64] sm:inline">
                  {user.fullName} · {user.role.toUpperCase()}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-white px-3 py-2 text-xs font-medium text-[#4A5A60] hover:bg-[#F7F6F2]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Đăng xuất
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="rounded-xl border border-[#E5E2DC] bg-white px-3.5 py-2 text-xs font-semibold text-[#141D20] hover:bg-[#F7F6F2]"
              >
                Đăng nhập
              </Link>
            )}
            <Link
              href="/join"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E5A64] px-4 py-2 text-xs font-semibold text-white hover:bg-[#09444C]"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Vào phòng PIN
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        {/* Intro */}
        <section className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C9BC] bg-[#FDF0EC] px-3.5 py-1 font-mono text-xs font-bold text-[#D95D39]">
            3 KHÔNG GIAN CHUYÊN BIỆT THEO VAI TRÒ
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#141D20] sm:text-4xl">
            Chọn không gian làm việc trên QuizGuard
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#4A5A60]">
            Mỗi vai trò được thiết kế ngôn ngữ giao diện, bảng màu và thanh điều
            hướng tách biệt hoàn toàn để tối ưu trải nghiệm học tập, giảng dạy
            và vận hành hệ thống.
          </p>
        </section>

        {/* 3 Distinct Role Portals */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* 1. STUDENT PORTAL (Unified Light Top-Bar Focus Hub) */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#BBF7D0] bg-white p-7 shadow-sm">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF3] text-[#15803D]">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <span className="rounded-full border border-[#BBF7D0] bg-[#ECFDF3] px-3 py-1 font-mono text-[11px] font-bold text-[#15803D]">
                  TOP-BAR FOCUS HUB
                </span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#141D20]">Cổng Sinh viên</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#4A5A60]">
                  Không có sidebar rườm rà — tập trung tối đa vào hộp nhập mã
                  PIN 6 ô, lịch thi sắp tới và bảng điểm kèm độ trung thực.
                </p>
              </div>
              <ul className="space-y-1.5 text-xs text-[#4A5A60]">
                <li>• Hero nhập mã PIN 6 ô vào thi trong 3 giây</li>
                <li>• Timeline lịch thi &amp; trạng thái phòng mở</li>
                <li>• Thẻ điểm trung bình &amp; độ trung thực (0 vi phạm)</li>
              </ul>
            </div>
            <div className="mt-7 space-y-2.5">
              <Link
                href="/student"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#166534]"
              >
                Mở Cổng Sinh viên
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/join"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] px-4 py-2 text-xs font-semibold text-[#141D20] transition hover:bg-[#ECFDF3]"
              >
                Vào thẳng trang Nhập PIN (/join)
              </Link>
            </div>
          </div>

          {/* 2. TEACHER STUDIO (Academic Nordic Teal Theme) */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#B8DFDF] bg-white p-7 shadow-md">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0E5A64] text-white shadow-sm">
                  <BookOpenCheck className="h-6 w-6" />
                </div>
                <span className="rounded-full border border-[#B8DFDF] bg-[#E6F4F4] px-3 py-1 font-mono text-[11px] font-bold text-[#0E5A64]">
                  ACADEMIC STUDIO
                </span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#141D20]">
                  Studio Giảng viên
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#4A5A60]">
                  Giao diện sáng học thuật chuyên sâu cho việc soạn ngân hàng
                  câu hỏi, sinh đề bằng AI đa phương thức, chiếu PIN và giám sát
                  phòng thi realtime.
                </p>
              </div>
              <ul className="space-y-1.5 text-xs text-[#4A5A60]">
                <li>• Biểu đồ lượt thi &amp; Donut ngân hàng câu hỏi</li>
                <li>• Wizard sinh đề AI 3 bước từ PDF/DOCX/PPTX</li>
                <li>• Giám sát chống gian lận &amp; Phổ điểm Histogram</li>
              </ul>
            </div>
            <div className="mt-7 space-y-2.5">
              <Link
                href="/teacher"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0E5A64] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#09444C]"
              >
                Mở Studio Giảng viên
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/teacher/rooms"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] px-4 py-2 text-xs font-semibold text-[#141D20] transition hover:bg-[#E6F4F4]"
              >
                Quản lý Phòng thi thật (/teacher/rooms)
              </Link>
            </div>
          </div>

          {/* 3. ADMIN CONSOLE (Executive Orange Theme) */}
          <div className="flex flex-col justify-between rounded-2xl border border-orange-200 bg-white p-7 shadow-md">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-600 text-white shadow-sm shadow-orange-600/20">
                  <Shield className="h-6 w-6" />
                </div>
                <span className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 font-mono text-[11px] font-bold text-orange-700">
                  EXECUTIVE ADMIN
                </span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Quản trị hệ thống
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Bảng điều khiển quản trị cấp toàn trường với biểu đồ tăng
                  trưởng người dùng, phân bố vai trò và hàng đợi duyệt tài khoản
                  Giảng viên (BR-12).
                </p>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600">
                <li>• Biểu đồ tăng trưởng 12 tháng &amp; Donut vai trò</li>
                <li>• Phê duyệt / Từ chối tài khoản Giảng viên mới</li>
                <li>• Khóa / Mở khóa người dùng &amp; theo dõi AI quota</li>
              </ul>
            </div>
            <div className="mt-7 space-y-2.5">
              <Link
                href="/admin"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-orange-700"
              >
                Mở Bảng điều khiển Admin
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/admin/users"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-orange-50 hover:text-orange-700"
              >
                Danh sách người dùng (/admin/users)
              </Link>
            </div>
          </div>
        </section>

        {/* Quick Test Login Panel */}
        <section className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#0E5A64]" />
              <h2 className="text-base font-bold text-[#141D20]">
                Đăng nhập nhanh tài khoản mẫu (Seed DB)
              </h2>
            </div>
            <span className="font-mono text-xs text-[#64747A]">
              Mật khẩu mặc định: 123456
            </span>
          </div>

          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#C81E1E]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {successMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#ECFDF3] px-4 py-3 text-xs font-semibold text-[#15803D]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SEED_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={loginLoading}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('123456');
                    void performLogin(acc.email, '123456');
                  }}
                  className="flex flex-col items-start gap-1 rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-3 text-left transition hover:border-[#0E5A64] disabled:opacity-50"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#141D20]">
                      {acc.label}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${acc.badgeClass}`}
                    >
                      {acc.role}
                    </span>
                  </div>
                  <span className="truncate font-mono text-xs text-[#64747A]">
                    {acc.email}
                  </span>
                </button>
              ))}
            </div>

            <form onSubmit={handleFormLogin} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full rounded-xl border border-[#E5E2DC] bg-white px-3.5 py-2.5 text-sm focus:border-[#0E5A64] focus:outline-none"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mật khẩu"
                  className="w-full rounded-xl border border-[#E5E2DC] bg-white px-3.5 py-2.5 text-sm focus:border-[#0E5A64] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loginLoading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0E5A64] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#09444C] disabled:opacity-50"
              >
                <LogIn className="h-4 w-4" />
                {loginLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </button>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}

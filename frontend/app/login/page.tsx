'use client';

import {
  AlertCircle,
  ArrowLeft,
  KeyRound,
  LogIn,
  ShieldCheck,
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await examService.quickLogin(email.trim(), password);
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#4F46E5] text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-[#0F172A]">QuizGuard</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#4F46E5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Trang chủ
          </Link>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          Đăng nhập hệ thống
        </h1>
        <p className="mt-1.5 text-sm text-[#334155]">
          Sử dụng tài khoản Giảng viên, Sinh viên hoặc Admin để tiếp tục.
        </p>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#C81E1E]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-sm font-medium text-[#0F172A]"
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teacher@hust.edu.vn"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-sm font-medium text-[#0F172A]"
            >
              Mật khẩu
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#4338CA] disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E2E8F0] pt-4 text-center">
          <Link
            href="/join"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F46E5] hover:underline"
          >
            <KeyRound className="h-4 w-4" />
            Sinh viên vào phòng thi bằng mã PIN
          </Link>
        </div>
      </div>
    </div>
  );
}

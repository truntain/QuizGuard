'use client';

import { ArrowRight, LogIn, Menu, ShieldCheck, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

export function LandingNavbar() {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleQuickJoin = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = pin.replace(/\D/g, '').slice(0, 6);
    if (cleaned.length > 0) {
      router.push(`/join?pin=${cleaned}`);
    } else {
      router.push('/join');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#1E2B3B] text-white border-b border-white/10">
      <div className="w-full px-4 sm:px-6 lg:px-10 h-18 flex items-center justify-between gap-4">
        {/* Brand + Nav Links */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="w-9 h-9 rounded-full bg-white text-[#1E2B3B] flex items-center justify-center shadow-sm group-hover:scale-105 transition">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
            </span>
            <span className="text-lg font-bold tracking-tight">QuizGuard</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm text-slate-200">
            <a href="#tinh-nang" className="hover:text-white transition">
              Tính năng
            </a>
            <a href="#tai-sao" className="hover:text-white transition">
              Chống gian lận
            </a>
            <a href="#hoc-phan" className="hover:text-white transition">
              Học phần
            </a>
            <a href="#bat-dau" className="hover:text-white transition">
              Cách hoạt động
            </a>
          </nav>
        </div>

        {/* Right: Quick PIN Input + Actions (Exam.net signature) */}
        <div className="hidden md:flex items-center gap-3">
          <form
            onSubmit={handleQuickJoin}
            className="flex items-center bg-white rounded-full pl-4 pr-1.5 py-1 shadow-sm"
          >
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(e) =>
                setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
              }
              placeholder="Mã PIN phòng thi"
              aria-label="Nhập mã PIN phòng thi"
              className="w-36 text-sm text-slate-800 placeholder:text-slate-400 bg-transparent focus:outline-none font-mono"
            />
            <button
              type="submit"
              title="Vào phòng thi"
              className="w-8 h-8 rounded-full bg-[#1E2B3B] hover:bg-indigo-600 text-white flex items-center justify-center transition"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <Link
            href="/teacher/rooms/new"
            className="rounded-full border border-white/50 bg-white/10 hover:border-white hover:bg-white/20 px-5 py-2 text-sm font-semibold text-white transition"
          >
            Tạo phòng thi
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F7B764] hover:bg-[#f5aa49] px-5 py-2 text-sm font-bold text-[#1E2B3B] shadow-sm transition"
          >
            <LogIn className="w-4 h-4" />
            Đăng nhập
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10"
          aria-label="Mở menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#192432] border-t border-white/10 px-4 py-4 space-y-4">
          <form
            onSubmit={handleQuickJoin}
            className="flex items-center bg-white rounded-full pl-4 pr-1.5 py-1.5"
          >
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(e) =>
                setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
              }
              placeholder="Nhập mã PIN 6 số..."
              className="flex-1 text-sm text-slate-800 bg-transparent focus:outline-none font-mono"
            />
            <button
              type="submit"
              className="w-8 h-8 rounded-full bg-[#1E2B3B] text-white flex items-center justify-center"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="flex flex-col gap-2 text-sm">
            <a
              href="#tinh-nang"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-slate-200"
            >
              Tính năng
            </a>
            <a
              href="#tai-sao"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-slate-200"
            >
              Chống gian lận
            </a>
            <a
              href="#hoc-phan"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-slate-200"
            >
              Học phần
            </a>
            <Link
              href="/teacher/rooms"
              className="mt-2 text-center rounded-full bg-white text-[#1E2B3B] font-semibold py-2.5"
            >
              Vào trang Giảng viên
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

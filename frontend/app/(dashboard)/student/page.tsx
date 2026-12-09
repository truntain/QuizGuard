'use client';

import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { StudentShell } from '@/components/layout/RoleShells';

const UPCOMING_EXAMS = [
  {
    title: 'Kiểm tra giữa kỳ — REST API & JWT',
    course: 'IT4409 · Công nghệ Web',
    lecturer: 'TS. Nguyễn Văn Hùng',
    time: 'Đang mở · Đóng lúc 17:30 hôm nay',
    duration: '15 phút · 20 câu',
    pin: '482913',
    status: 'open' as const,
  },
  {
    title: 'Quiz Chương 5 — WebSocket & Realtime Proctoring',
    course: 'IT4409 · Công nghệ Web',
    lecturer: 'TS. Nguyễn Văn Hùng',
    time: 'Ngày mai · 14:00 – 14:30',
    duration: '20 phút · 25 câu',
    pin: '',
    status: 'soon' as const,
  },
  {
    title: 'Kiểm tra 15 phút — PostgreSQL Indexing & Query Plan',
    course: 'IT3290 · Cơ sở dữ liệu',
    lecturer: 'PGS.TS. Phạm Văn Long',
    time: 'Thứ Sáu · 09:15 – 09:45',
    duration: '15 phút · 15 câu',
    pin: '',
    status: 'soon' as const,
  },
];

const RECENT_SCORES = [
  { exam: 'Quiz Chương 3 — Next.js App Router', date: '05/12/2026', score: 9.0, violations: 0 },
  { exam: 'Kiểm tra 15p — HTTP & Caching', date: '28/11/2026', score: 8.5, violations: 0 },
  { exam: 'Quiz Chương 2 — TypeScript & Prisma', date: '20/11/2026', score: 7.5, violations: 1 },
];

export default function StudentDashboardPage() {
  const router = useRouter();
  const [digits, setDigits] = useState(['4', '8', '2', '9', '1', '3']);

  const handleDigitChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
  };

  const handleJoin = (e: FormEvent) => {
    e.preventDefault();
    const pin = digits.join('');
    router.push(pin.length === 6 ? `/join?pin=${pin}` : '/join');
  };

  return (
    <StudentShell title="Cổng Sinh viên">
      <div className="space-y-8">
        {/* SIGNATURE STUDENT HERO: Light Warm Card + 6-box Segmented PIN Entry */}
        <section className="overflow-hidden rounded-3xl border border-[#C7D2FE] bg-white shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Info */}
            <div className="flex flex-col justify-between bg-[#4F46E5] p-7 text-white sm:p-9 lg:col-span-6">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-[11px] font-bold text-[#F7B764]">
                  ● 1 PHÒNG THI ĐANG MỞ NGAY BÂY GIỜ
                </span>
                <h1 className="mt-4 text-2xl font-extrabold leading-snug sm:text-3xl">
                  Xin chào, Trần Thị Mai!
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#EEF2FF]">
                  Nhập mã PIN 6 chữ số do giảng viên trình chiếu để vào phòng chờ,
                  kiểm tra thiết bị và bắt đầu làm bài thi.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-4 border-t border-white/15 pt-4 font-mono text-xs text-[#EEF2FF]">
                <span>✓ Lưu bài tự động 500ms</span>
                <span>✓ Đồng hồ đồng bộ Server</span>
                <span>✓ Không mất bài khi F5</span>
              </div>
            </div>

            {/* Right 6-Box PIN Input */}
            <form
              onSubmit={handleJoin}
              className="flex flex-col justify-center p-7 sm:p-9 lg:col-span-6"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                  <KeyRound className="h-4 w-4 text-[#4F46E5]" />
                  Nhập mã PIN phòng thi (6 số)
                </span>
                <button
                  type="button"
                  onClick={() => setDigits(['', '', '', '', '', ''])}
                  className="text-xs font-medium text-[#64748B] hover:text-[#4F46E5]"
                >
                  Xóa mã
                </button>
              </div>

              <div className="my-5 grid grid-cols-6 gap-2 sm:gap-3">
                {digits.map((d, i) => (
                  <input
                    key={i}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={d}
                    onChange={(e) => handleDigitChange(i, e.target.value)}
                    className="h-14 w-full rounded-xl border-2 border-[#C7D2FE] bg-[#EEF2FF]/60 text-center font-mono text-2xl font-extrabold text-[#4F46E5] transition focus:border-[#4F46E5] focus:bg-white focus:outline-none sm:h-16"
                  />
                ))}
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#4338CA]"
              >
                Vào phòng chờ thi ngay
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </section>

        {/* Asymmetric Bento Grid: Left Upcoming Exam Timeline (7 cols) + Right Academic Record (5 cols) */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Exam Schedule Timeline */}
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm lg:col-span-7">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-[#4F46E5]" />
                <h2 className="text-base font-bold text-[#0F172A]">
                  Lịch thi của bạn
                </h2>
              </div>
              <span className="font-mono text-xs text-[#64748B]">
                Học kỳ 2026.1
              </span>
            </div>

            <div className="space-y-3.5">
              {UPCOMING_EXAMS.map((exam) => (
                <div
                  key={exam.title}
                  className={`rounded-2xl border p-4 transition ${
                    exam.status === 'open'
                      ? 'border-[#C7D2FE] bg-[#EEF2FF]/40'
                      : 'border-[#E2E8F0] bg-[#F8FAFC]/60'
                  }`}
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#4F46E5]">
                          {exam.course}
                        </span>
                        <span className="text-xs text-[#64748B]">
                          · {exam.lecturer}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0F172A]">
                        {exam.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#334155]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#64748B]" />
                          {exam.time}
                        </span>
                        <span className="font-mono text-[11px] text-[#64748B]">
                          {exam.duration}
                        </span>
                      </div>
                    </div>

                    {exam.status === 'open' ? (
                      <Link
                        href={`/join?pin=${exam.pin}`}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#4F46E5] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#4338CA]"
                      >
                        Vào thi · {exam.pin}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <span className="shrink-0 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-xs font-semibold text-[#B45309]">
                        Sắp diễn ra
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Academic Profile & Integrity Card + Recent Scores */}
          <div className="space-y-6 lg:col-span-5">
            {/* Integrity & GPA Summary */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0F172A]">
                  Hồ sơ học tập &amp; Trung thực
                </h2>
                <Award className="h-5 w-5 text-[#1E2B3B]" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F8FAFC] p-4">
                  <p className="text-xs font-medium text-[#64748B]">
                    Điểm trung bình
                  </p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-[#4F46E5]">
                    8.45<span className="text-sm text-[#64748B]">/10</span>
                  </p>
                </div>
                <div className="rounded-xl bg-[#ECFDF3] p-4">
                  <p className="text-xs font-medium text-[#15803D]">
                    Độ trung thực
                  </p>
                  <p className="mt-1 font-mono text-2xl font-extrabold text-[#15803D]">
                    98%
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#334155]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D]" />
                <span>
                  <strong>11/12</strong> bài thi hoàn thành với{' '}
                  <strong>0 vi phạm</strong> giám sát.
                </span>
              </div>
            </div>

            {/* Recent Scores with Progress Bars */}
            <div
              id="history"
              className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0F172A]">
                  Kết quả gần đây
                </h2>
                <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
                  <BookOpen className="h-3.5 w-3.5" />3 bài mới nhất
                </span>
              </div>
              <div className="space-y-4">
                {RECENT_SCORES.map((s) => (
                  <div key={s.exam} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-[#0F172A]">
                        {s.exam}
                      </span>
                      <span className="shrink-0 font-mono font-bold text-[#4F46E5]">
                        {s.score.toFixed(1)}/10
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                      <div
                        className="h-full rounded-full bg-[#4F46E5]"
                        style={{ width: `${s.score * 10}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#64748B]">
                      <span>{s.date}</span>
                      <span className="inline-flex items-center gap-1 text-[#15803D]">
                        <CheckCircle2 className="h-3 w-3" />
                        {s.violations} vi phạm
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </StudentShell>
  );
}

'use client';

import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { StudentShell } from '@/components/layout/RoleShells';
import {
  type ClassListItem,
  examClassService,
} from '@/services/exam-class.service';
import {
  proctorReportsService,
  type StudentAttemptHistoryItem,
} from '@/services/proctor-reports.service';
import { useAuthStore } from '@/store/auth-store';

export default function StudentDashboardPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [classes, setClasses] = useState<ClassListItem[]>([]);
  const [attempts, setAttempts] = useState<StudentAttemptHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const [clsRes, attRes] = await Promise.all([
          examClassService.listClasses(),
          proctorReportsService.getMyAttempts(),
        ]);
        if (!active) return;
        setClasses(clsRes);
        setAttempts(attRes);
      } catch {
        // giữ trạng thái rỗng nếu chưa có dữ liệu
      } finally {
        if (active) setLoading(false);
      }
    };
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  const handleDigitChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (clean && idx < 5) {
      document.getElementById(`pin-digit-${idx + 1}`)?.focus();
    }
  };

  const handleSubmitPin = (e: FormEvent) => {
    e.preventDefault();
    const pin = digits.join('');
    router.push(pin.length === 6 ? `/join?pin=${pin}` : '/join');
  };

  const activeRooms = useMemo(() => {
    const list: Array<{
      id: number;
      title: string;
      pin: string;
      status: string;
      durationMinutes: number;
      className: string;
      teacherName: string;
    }> = [];
    for (const c of classes) {
      for (const r of c.activeRooms ?? []) {
        list.push({
          ...r,
          className: c.courseCode ? `${c.courseCode} · ${c.name}` : c.name,
          teacherName: c.teacher.fullName,
        });
      }
    }
    return list;
  }, [classes]);

  const metrics = useMemo(() => {
    const scored = attempts.filter((a) => a.score !== null);
    const avg =
      scored.length > 0
        ? (
            scored.reduce((s, a) => s + Number(a.score ?? 0), 0) / scored.length
          ).toFixed(2)
        : '—';
    const cleanCount = attempts.filter((a) => a.violationCount === 0).length;
    const honesty =
      attempts.length > 0
        ? Math.round((cleanCount / attempts.length) * 100)
        : 100;
    return { avg, cleanCount, total: attempts.length, honesty };
  }, [attempts]);

  return (
    <StudentShell
      title="Trang thi của tôi"
      subtitle="Nhập mã PIN để vào phòng thi hoặc theo dõi lịch thi và kết quả"
    >
      <div className="space-y-8">
        {/* HERO PIN ENTRY */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="bg-[#1E2B3B] p-7 text-white lg:col-span-6 sm:p-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7B764]/20 px-3 py-1 text-xs font-bold text-[#F7B764]">
                <KeyRound className="h-3.5 w-3.5" />
                VÀO PHÒNG THI NHANH
              </span>
              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Xin chào, {user?.fullName ?? 'Sinh viên'}!
              </h1>
              <p className="mt-2 text-base text-slate-300 leading-relaxed">
                Nhập mã PIN 6 chữ số do giảng viên trình chiếu để vào phòng chờ,
                kiểm tra thiết bị và bắt đầu làm bài thi.
              </p>
              <div className="mt-5 flex flex-wrap gap-4 text-sm text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Lưu bài tự động
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Đồng hồ đồng bộ Server
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Không mất bài khi F5
                </span>
              </div>
            </div>

            <form
              onSubmit={handleSubmitPin}
              className="flex flex-col justify-center gap-5 p-7 lg:col-span-6 sm:p-8"
            >
              <div>
                <p className="mb-3 text-sm font-bold text-slate-700">
                  Nhập mã PIN 6 chữ số:
                </p>
                <div className="grid grid-cols-6 gap-2.5">
                  {digits.map((d, idx) => (
                    <input
                      key={idx}
                      id={`pin-digit-${idx}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={d}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      placeholder="•"
                      className="h-14 w-full rounded-xl border-2 border-slate-200 bg-slate-50 text-center font-mono text-2xl font-extrabold text-[#1E2B3B] transition focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                    />
                  ))}
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-[#4338CA]"
              >
                Vào phòng chờ thi ngay
                <ArrowRight className="h-5 w-5" />
              </button>
            </form>
          </div>
        </section>

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-base text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Đang tải dữ liệu học tập của bạn...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* LEFT: Phòng thi đang mở từ các lớp đã tham gia */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-5 w-5 text-indigo-600" />
                  <h2 className="text-lg font-extrabold text-[#0F172A]">
                    Phòng thi từ lớp của bạn ({activeRooms.length})
                  </h2>
                </div>
                <Link
                  href="/student/classes"
                  className="inline-flex items-center gap-1 text-sm font-bold text-indigo-600 hover:underline"
                >
                  <BookOpen className="h-4 w-4" />
                  {classes.length} lớp đã vào
                </Link>
              </div>

              {activeRooms.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-3">
                  <p className="text-base font-semibold text-slate-700">
                    Hiện chưa có phòng thi nào đang mở trong các lớp của bạn
                  </p>
                  <p className="text-sm text-slate-500">
                    Bạn có thể nhập trực tiếp mã PIN 6 số phía trên hoặc tham gia
                    lớp học phần bằng mã 8 ký tự.
                  </p>
                  <Link
                    href="/student/classes"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E2B3B] px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
                  >
                    Quản lý lớp học
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeRooms.map((room) => (
                    <div
                      key={room.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-indigo-700">
                          {room.className} · {room.teacherName}
                        </p>
                        <p className="text-base font-bold text-[#0F172A]">
                          {room.title}
                        </p>
                        <p className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                          <Clock className="h-4 w-4" />
                          {room.durationMinutes} phút · PIN:{' '}
                          <strong className="font-mono text-slate-800">
                            {room.pin}
                          </strong>
                        </p>
                      </div>
                      {room.status === 'open' ? (
                        <Link
                          href={`/join?pin=${room.pin}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#4338CA]"
                        >
                          Vào thi ngay <ArrowRight className="h-4 w-4" />
                        </Link>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                          Sắp diễn ra
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT: Hồ sơ học tập + Kết quả gần đây thật */}
            <div className="space-y-5 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-[#0F172A]">
                    Hồ sơ học tập &amp; Trung thực
                  </h2>
                  <Award className="h-5 w-5 text-amber-500" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
                    <p className="text-xs font-semibold text-slate-600">
                      Điểm trung bình
                    </p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-indigo-700">
                      {metrics.avg}
                      {metrics.avg !== '—' && (
                        <span className="text-sm font-normal text-slate-500">
                          /10
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                    <p className="text-xs font-semibold text-slate-600">
                      Độ trung thực
                    </p>
                    <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-700">
                      {metrics.honesty}%
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    <strong>
                      {metrics.cleanCount}/{metrics.total}
                    </strong>{' '}
                    bài thi hoàn thành với <strong>0 vi phạm</strong> giám sát.
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-[#0F172A]">
                    Kết quả gần đây
                  </h2>
                  <Link
                    href="/student/history"
                    className="text-sm font-bold text-indigo-600 hover:underline"
                  >
                    Xem tất cả →
                  </Link>
                </div>

                {attempts.length === 0 ? (
                  <p className="py-4 text-center text-sm text-slate-500">
                    Bạn chưa hoàn thành bài thi nào.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {attempts.slice(0, 4).map((att) => (
                      <Link
                        key={att.attemptId}
                        href={`/student/attempts/${att.attemptId}`}
                        className="flex items-center justify-between gap-3 py-3 transition hover:bg-slate-50 rounded-lg px-2 -mx-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {att.roomTitle}
                          </p>
                          <p className="text-xs text-slate-500">
                            {new Date(
                              att.submittedAt ?? att.startedAt,
                            ).toLocaleDateString('vi-VN')}{' '}
                            · {att.violationCount} vi phạm
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-base font-extrabold text-indigo-700">
                          {att.score !== null
                            ? `${Number(att.score).toFixed(2)}/10`
                            : 'Chưa công bố'}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentShell>
  );
}

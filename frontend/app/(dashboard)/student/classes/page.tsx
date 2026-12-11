'use client';

import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  KeyRound,
  Loader2,
  PlusCircle,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { StudentShell } from '@/components/layout/RoleShells';
import { getApiErrorMessage } from '@/lib/api';
import {
  type ClassListItem,
  examClassService,
} from '@/services/exam-class.service';

export default function StudentClassesPage() {
  const [classes, setClasses] = useState<ClassListItem[]>([]);
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadClasses = useCallback(async () => {
    setLoading(true);
    try {
      const data = await examClassService.listClasses();
      setClasses(data);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải danh sách lớp học.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadClasses();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadClasses]);

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    setJoining(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await examClassService.joinClass(cleaned);
      setSuccess(res.message);
      setJoinCode('');
      await loadClasses();
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Mã lớp không hợp lệ hoặc không tồn tại.'),
      );
    } finally {
      setJoining(false);
    }
  };

  return (
    <StudentShell
      title="Lớp học của tôi"
      subtitle="Tham gia lớp học phần bằng mã 8 ký tự do giảng viên cung cấp"
    >
      <div className="space-y-6">
        {/* Form nhập mã lớp 8 ký tự */}
        <section className="rounded-2xl bg-[#1E2B3B] p-6 text-white shadow-md sm:p-7">
          <h1 className="text-2xl font-extrabold text-white">
            Tham gia lớp học mới
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Nhập mã lớp 8 ký tự từ giảng viên để vào danh sách lớp và nhận thông
            báo phòng thi.
          </p>

          <form
            onSubmit={handleJoin}
            className="mt-5 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              maxLength={20}
              required
              placeholder="VD: QG84K2M9"
              className="flex-1 rounded-xl border border-white/20 bg-white px-4 py-3 font-mono text-base font-bold tracking-widest text-[#0F172A] uppercase placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#F7B764] focus:outline-none"
            />
            <button
              type="submit"
              disabled={joining}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F7B764] px-6 py-3 text-sm font-bold text-[#1E2B3B] shadow-sm transition hover:bg-[#f5aa49] disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4" />
              {joining ? 'Đang tham gia...' : 'Tham gia lớp'}
            </button>
          </form>
        </section>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Danh sách lớp đã tham gia */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-[#0F172A]">
            Các lớp đang theo học ({classes.length})
          </h2>

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-base text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
              Đang tải danh sách lớp...
            </div>
          ) : classes.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-2">
              <BookOpen className="mx-auto h-12 w-12 text-slate-300" />
              <p className="text-base font-bold text-slate-800">
                Bạn chưa tham gia lớp học nào
              </p>
              <p className="text-sm text-slate-500">
                Nhập mã lớp 8 ký tự ở ô phía trên để tham gia lớp học phần của
                bạn.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {classes.map((cls) => (
                <div
                  key={cls.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {cls.courseCode && (
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-bold text-indigo-700">
                          {cls.courseCode}
                        </span>
                      )}
                      {cls.semester && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-600">
                          HK {cls.semester}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-extrabold text-[#0F172A]">
                      {cls.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Giảng viên: <strong>{cls.teacher.fullName}</strong>
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-slate-500">
                      <Users className="h-4 w-4 text-slate-400" />
                      {cls.memberCount} thành viên · Mã lớp:{' '}
                      <span className="font-mono font-bold text-slate-700">
                        {cls.joinCode}
                      </span>
                    </p>
                  </div>

                  {cls.activeRooms && cls.activeRooms.length > 0 && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                        Phòng thi đang mở / sắp mở
                      </p>
                      {cls.activeRooms.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">
                              {r.title}
                            </p>
                            <p className="font-mono text-xs text-slate-600">
                              PIN: {r.pin} · {r.durationMinutes} phút
                            </p>
                          </div>
                          {r.status === 'open' && (
                            <Link
                              href={`/join?pin=${r.pin}`}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#4F46E5] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#4338CA]"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              Vào thi
                            </Link>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </StudentShell>
  );
}

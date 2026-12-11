'use client';

import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Database,
  Loader2,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/layout/RoleShells';
import { getApiErrorMessage } from '@/lib/api';
import { examService } from '@/services/exam.service';
import {
  type AdminStatsResponse,
  type ProfileUser,
  userAdminService,
} from '@/services/user-admin.service';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [pendingTeachers, setPendingTeachers] = useState<ProfileUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAuthed, setIsAuthed] = useState(true);
  const [actionId, setActionId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadDashboard = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const ok = await examService.ensureAuthenticated();
      setIsAuthed(ok);
      if (!ok) {
        if (!silent) setLoading(false);
        return;
      }

      const [statsRes, pendingRes] = await Promise.all([
        userAdminService.getAdminStats(),
        userAdminService.listAdminUsers({
          role: 'teacher',
          status: 'pending',
          limit: 10,
        }),
      ]);
      setStats(statsRes);
      setPendingTeachers(pendingRes.data);
    } catch (err) {
      if (!silent) {
        setError(
          getApiErrorMessage(
            err,
            'Không thể tải dữ liệu Admin. Hãy đăng nhập bằng tài khoản admin@quizguard.vn.',
          ),
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard(false);
    }, 0);
    const interval = window.setInterval(() => {
      if (!document.hidden) void loadDashboard(true);
    }, 4000);
    const handleFocus = () => void loadDashboard(true);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadDashboard]);

  const handleTeacherAction = async (
    id: number,
    status: 'active' | 'locked',
  ) => {
    setActionId(id);
    setError(null);
    setNotice(null);
    try {
      await userAdminService.updateAdminUser(id, { status });
      setNotice(
        status === 'active'
          ? 'Đã duyệt tài khoản Giảng viên thành công!'
          : 'Đã từ chối / khóa tài khoản.',
      );
      await loadDashboard();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Thao tác thất bại.'));
    } finally {
      setActionId(null);
    }
  };

  const totalUsers = stats?.users.total ?? 0;
  const studentPct = totalUsers
    ? Math.round(((stats?.users.byRole.student ?? 0) / totalUsers) * 100)
    : 0;
  const teacherPct = totalUsers
    ? Math.round(((stats?.users.byRole.teacher ?? 0) / totalUsers) * 100)
    : 0;
  const adminPct = totalUsers ? Math.max(0, 100 - studentPct - teacherPct) : 0;

  return (
    <AdminShell
      title="Trung tâm Vận hành & Phê duyệt Hệ thống"
      subtitle="Dữ liệu thật từ /api/admin/stats & /api/admin/users"
    >
      <div className="space-y-6">
        {!isAuthed && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <span>
              Vui lòng đăng nhập bằng tài khoản Admin (
              <strong className="font-mono">admin@quizguard.vn</strong>) để xem
              thống kê thật.
            </span>
            <Link
              href="/login"
              className="rounded-xl bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA]"
            >
              Đăng nhập ngay
            </Link>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* System Telemetry Strip */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              name: 'Tổng người dùng',
              status: stats ? `${stats.users.total} tài khoản` : '—',
              detail: stats
                ? `${stats.users.pendingTeachers} GV đang chờ duyệt`
                : 'Đang tải...',
              icon: <Database className="h-4 w-4 text-emerald-600" />,
              badge: 'DB LIVE',
            },
            {
              name: 'Phòng thi hệ thống',
              status: stats ? `${stats.rooms.total} phòng` : '—',
              detail: stats ? `${stats.rooms.open} phòng đang mở` : 'Đang tải...',
              icon: <Wifi className="h-4 w-4 text-[#4F46E5]" />,
              badge: 'ACTIVE',
            },
            {
              name: 'Lượt gọi AI',
              status: stats ? `${stats.aiJobs.total} phiên AI` : '—',
              detail: stats
                ? `${stats.content.questions} câu hỏi · ${stats.content.exams} đề thi`
                : 'Đang tải...',
              icon: <Cpu className="h-4 w-4 text-[#1E2B3B]" />,
              badge: 'AI',
            },
            {
              name: 'Helmet & Throttler',
              status: '5 req / 60s (Auth/PIN)',
              detail: 'Chống brute-force đang bật',
              icon: <ShieldCheck className="h-4 w-4 text-[#4F46E5]" />,
              badge: 'ACTIVE',
            },
          ].map((sys) => (
            <div
              key={sys.name}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
                  {sys.icon}
                  {sys.name}
                </span>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-xs font-bold text-emerald-700">
                  {sys.badge}
                </span>
              </div>
              <p className="mt-2 font-mono text-base font-bold text-slate-900">
                {sys.status}
              </p>
              <p className="mt-0.5 text-sm text-slate-500">{sys.detail}</p>
            </div>
          ))}
        </section>

        {/* Main 2-Col Split */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Pending Teacher Queue */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Hàng đợi duyệt tài khoản Giảng viên ({pendingTeachers.length})
                </h2>
                <p className="text-sm text-slate-500">
                  Giảng viên đăng ký mới ở trạng thái pending cho tới khi Admin
                  duyệt
                </p>
              </div>
              <Link
                href="/admin/users"
                className="text-sm font-semibold text-[#4F46E5] hover:underline"
              >
                Tất cả người dùng →
              </Link>
            </div>

            {loading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#4F46E5]" />
                Đang tải danh sách chờ duyệt...
              </div>
            ) : pendingTeachers.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
                Hiện không có tài khoản Giảng viên nào đang chờ duyệt.
              </div>
            ) : (
              <div className="space-y-3">
                {pendingTeachers.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-base font-bold text-slate-900">
                        {t.fullName}
                      </p>
                      <p className="mt-0.5 font-mono text-sm text-slate-600">
                        {t.email}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        disabled={actionId === t.id}
                        onClick={() => void handleTeacherAction(t.id, 'active')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Phê duyệt
                      </button>
                      <button
                        type="button"
                        disabled={actionId === t.id}
                        onClick={() => void handleTeacherAction(t.id, 'locked')}
                        className="rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Từ chối
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Role Distribution */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <h2 className="text-lg font-bold text-slate-900">
              Cơ cấu người dùng trong Database
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Cập nhật trực tiếp từ PostgreSQL
            </p>
            <div className="mt-5 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="bg-[#4F46E5]"
                style={{ width: `${studentPct}%` }}
              />
              <div
                className="bg-emerald-600"
                style={{ width: `${teacherPct}%` }}
              />
              <div
                className="bg-amber-500"
                style={{ width: `${adminPct}%` }}
              />
            </div>
            <div className="mt-5 space-y-2.5 text-sm">
              {[
                {
                  label: 'Sinh viên (student)',
                  count: stats?.users.byRole.student ?? 0,
                  pct: `${studentPct}%`,
                  dot: 'bg-[#4F46E5]',
                },
                {
                  label: 'Giảng viên (teacher)',
                  count: stats?.users.byRole.teacher ?? 0,
                  pct: `${teacherPct}%`,
                  dot: 'bg-emerald-600',
                },
                {
                  label: 'Quản trị viên (admin)',
                  count: stats?.users.byRole.admin ?? 0,
                  pct: `${adminPct}%`,
                  dot: 'bg-amber-500',
                },
              ].map((r) => (
                <div key={r.label} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className={`h-2.5 w-2.5 rounded-full ${r.dot}`} />
                    {r.label}
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {r.count} ({r.pct})
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-slate-200 pt-4">
              <Link
                href="/profile"
                className="text-sm font-semibold text-[#4F46E5] hover:underline"
              >
                Mở trang Hồ sơ cá nhân (/profile) →
              </Link>
            </div>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}

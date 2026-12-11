'use client';

import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  Unlock,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { getApiErrorMessage } from '@/lib/api';
import { examService } from '@/services/exam.service';
import {
  type AdminStatsResponse,
  type ProfileUser,
  userAdminService,
} from '@/services/user-admin.service';
import type { UserRole, UserStatus } from '@/types';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<ProfileUser[]>([]);
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [statusFilter, setStatusFilter] = useState<UserStatus | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [loading, setLoading] = useState(true);
  const [isAuthed, setIsAuthed] = useState(true);
  const [actionId, setActionId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadData = useCallback(
    async (silent = false) => {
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

        const [listRes, statsRes] = await Promise.all([
          userAdminService.listAdminUsers({
            role: roleFilter,
            status: statusFilter,
            search,
            page,
            limit: 15,
          }),
          userAdminService.getAdminStats(),
        ]);

        setUsers(listRes.data);
        setTotal(listRes.pagination.total);
        setTotalPages(Math.max(1, listRes.pagination.totalPages));
        setStats(statsRes);
      } catch (err) {
        if (!silent) {
          setError(
            getApiErrorMessage(
              err,
              'Không thể tải danh sách người dùng. Hãy chắc chắn bạn đang đăng nhập bằng tài khoản Admin.',
            ),
          );
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [roleFilter, statusFilter, search, page],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData(false);
    }, 200);
    const interval = window.setInterval(() => {
      if (!document.hidden) void loadData(true);
    }, 4000);
    const handleFocus = () => void loadData(true);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadData]);

  const handleUpdate = async (id: number, payload: { status: UserStatus }) => {
    setActionId(id);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await userAdminService.updateAdminUser(id, payload);
      setSuccessMsg(res.message);
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Cập nhật tài khoản thất bại.'));
    } finally {
      setActionId(null);
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="Quản trị hệ thống & Duyệt tài khoản Giảng viên"
      subtitle="Nối trực tiếp API /api/admin/users · /api/admin/stats (Yêu cầu tài khoản Admin)"
      actions={
        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Làm mới
        </button>
      }
    >
      <div className="space-y-6">
        {!isAuthed && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <span>
              Bạn chưa đăng nhập. Vui lòng đăng nhập bằng tài khoản{' '}
              <strong className="font-mono">admin@quizguard.vn</strong> để quản
              lý người dùng.
            </span>
            <Link
              href="/login"
              className="rounded-xl bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA]"
            >
              Đi tới Đăng nhập
            </Link>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* KPIs from GET /api/admin/stats */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              l: 'Tổng người dùng',
              v: stats ? String(stats.users.total) : '—',
              c: 'text-[#1E2B3B]',
            },
            {
              l: 'GV chờ duyệt',
              v: stats ? String(stats.users.pendingTeachers) : '—',
              c: 'text-amber-600',
            },
            {
              l: 'Phòng thi (Đang mở)',
              v: stats ? `${stats.rooms.total} (${stats.rooms.open})` : '—',
              c: 'text-[#4F46E5]',
            },
            {
              l: 'Lượt gọi AI',
              v: stats ? String(stats.aiJobs.total) : '—',
              c: 'text-emerald-600',
            },
          ].map((k) => (
            <div
              key={k.l}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <p className="text-sm font-medium text-slate-500">{k.l}</p>
              <p className={`mt-1.5 font-mono text-3xl font-bold ${k.c}`}>
                {k.v}
              </p>
            </div>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm theo họ tên, email hoặc MSSV..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-[#4F46E5] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as UserRole | '');
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#4F46E5] focus:outline-none"
          >
            <option value="">Tất cả vai trò</option>
            <option value="student">Sinh viên</option>
            <option value="teacher">Giảng viên</option>
            <option value="admin">Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as UserStatus | '');
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#4F46E5] focus:outline-none"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="pending">Chờ duyệt (pending)</option>
            <option value="active">Hoạt động (active)</option>
            <option value="locked">Đã khóa (locked)</option>
          </select>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#4F46E5]" />
              Đang tải danh sách người dùng...
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Không tìm thấy tài khoản nào khớp bộ lọc.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-sm font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">ID / Người dùng</th>
                  <th className="px-5 py-3">MSSV</th>
                  <th className="px-5 py-3">Vai trò</th>
                  <th className="px-5 py-3">Trạng thái</th>
                  <th className="px-5 py-3 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">
                        <span className="mr-1.5 font-mono text-sm text-slate-400">
                          #{u.id}
                        </span>
                        {u.fullName}
                      </p>
                      <p className="font-mono text-sm text-slate-500">
                        {u.email}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-sm text-slate-600">
                      {u.studentCode ?? '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-3 py-1 font-mono text-xs font-bold uppercase ${
                          u.role === 'admin'
                            ? 'border-amber-300 bg-amber-50 text-amber-900'
                            : u.role === 'teacher'
                              ? 'border-indigo-200 bg-indigo-50 text-[#4F46E5]'
                              : 'border-slate-200 bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role === 'admin'
                          ? 'ADMIN'
                          : u.role === 'teacher'
                            ? 'GIẢNG VIÊN'
                            : 'SINH VIÊN'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          u.status === 'active'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : u.status === 'pending'
                              ? 'border-amber-200 bg-amber-50 text-amber-700'
                              : 'border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        {u.status === 'active'
                          ? 'Hoạt động'
                          : u.status === 'pending'
                            ? 'Chờ duyệt'
                            : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {u.status === 'pending' ? (
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            disabled={actionId === u.id}
                            onClick={() =>
                              void handleUpdate(u.id, { status: 'active' })
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Duyệt GV
                          </button>
                          <button
                            type="button"
                            disabled={actionId === u.id}
                            onClick={() =>
                              void handleUpdate(u.id, { status: 'locked' })
                            }
                            className="rounded-xl border border-red-200 bg-white px-3.5 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            Từ chối
                          </button>
                        </div>
                      ) : u.status === 'active' ? (
                        <button
                          type="button"
                          disabled={actionId === u.id}
                          onClick={() =>
                            void handleUpdate(u.id, { status: 'locked' })
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          Khóa
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={actionId === u.id}
                          onClick={() =>
                            void handleUpdate(u.id, { status: 'active' })
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-[#4F46E5] hover:bg-indigo-100 disabled:opacity-50"
                        >
                          <Unlock className="h-3.5 w-3.5" />
                          Mở khóa
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-sm text-slate-500">
            <span>
              Tổng: <strong className="font-mono text-slate-900">{total}</strong>{' '}
              tài khoản
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40"
              >
                ← Trước
              </button>
              <span className="font-mono">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40"
              >
                Sau →
              </button>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

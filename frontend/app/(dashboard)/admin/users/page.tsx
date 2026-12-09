'use client';

import { CheckCircle2, Lock, Unlock } from 'lucide-react';
import { useState } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  role: 'TEACHER' | 'STUDENT' | 'ADMIN';
  status: 'active' | 'pending' | 'locked';
}

const INITIAL_USERS: AdminUserRow[] = [
  {
    id: 1,
    name: 'PGS.TS. Phạm Văn Long',
    email: 'long.pv@hust.edu.vn',
    role: 'TEACHER',
    status: 'pending',
  },
  {
    id: 2,
    name: 'ThS. Nguyễn Lan Anh',
    email: 'lananh.nt@hust.edu.vn',
    role: 'TEACHER',
    status: 'pending',
  },
  {
    id: 3,
    name: 'TS. Nguyễn Văn Hùng',
    email: 'teacher@hust.edu.vn',
    role: 'TEACHER',
    status: 'active',
  },
  {
    id: 4,
    name: 'Trần Thị Mai (20235001)',
    email: 'sv1@sis.hust.edu.vn',
    role: 'STUDENT',
    status: 'active',
  },
  {
    id: 5,
    name: 'Lê Hoàng Nam (20235002)',
    email: 'sv2@sis.hust.edu.vn',
    role: 'STUDENT',
    status: 'locked',
  },
];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>(INITIAL_USERS);
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  const pendingCount = users.filter((u) => u.status === 'pending').length;
  const filtered = users.filter(
    (u) => roleFilter === 'ALL' || u.role === roleFilter,
  );

  const updateStatus = (id: number, status: 'active' | 'locked') => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status } : u)));
  };

  return (
    <DashboardShell
      role="admin"
      title="Quản trị hệ thống & Duyệt tài khoản Giảng viên"
      subtitle="Phân quyền RBAC · Phê duyệt yêu cầu đăng ký Giảng viên BR-12 (UI Demo chờ nối BE /api/admin/users)"
    >
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { l: 'Tổng người dùng', v: '1.248', c: 'text-[#141D20]' },
            {
              l: 'GV chờ duyệt',
              v: String(pendingCount),
              c: 'text-[#D95D39]',
            },
            { l: 'Phòng thi đã mở', v: '86', c: 'text-[#0E5A64]' },
            { l: 'Lượt gọi AI tháng này', v: '412', c: 'text-[#0369A1]' },
          ].map((k) => (
            <div
              key={k.l}
              className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm"
            >
              <p className="text-xs font-medium text-[#64747A]">{k.l}</p>
              <p className={`mt-1.5 font-mono text-3xl font-bold ${k.c}`}>
                {k.v}
              </p>
            </div>
          ))}
        </div>

        {/* Role Filter */}
        <div className="flex flex-wrap gap-2">
          {['ALL', 'TEACHER', 'STUDENT'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                roleFilter === r
                  ? 'bg-[#0E5A64] text-white'
                  : 'border border-[#E5E2DC] bg-white text-[#4A5A60] hover:bg-[#F7F6F2]'
              }`}
            >
              {r === 'ALL'
                ? 'Tất cả vai trò'
                : r === 'TEACHER'
                  ? 'Giảng viên'
                  : 'Sinh viên'}
            </button>
          ))}
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto rounded-2xl border border-[#E5E2DC] bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E2DC] bg-[#F7F6F2] text-[11px] font-bold uppercase text-[#64747A]">
              <tr>
                <th className="px-5 py-3">Người dùng / Email</th>
                <th className="px-5 py-3">Vai trò</th>
                <th className="px-5 py-3">Trạng thái</th>
                <th className="px-5 py-3 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E2DC]">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-[#F7F6F2]/60">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#141D20]">{u.name}</p>
                    <p className="font-mono text-xs text-[#64747A]">
                      {u.email}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="rounded-full border border-[#B8DFDF] bg-[#E6F4F4] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0E5A64]">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        u.status === 'active'
                          ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]'
                          : u.status === 'pending'
                            ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                            : 'border-[#FECACA] bg-[#FEF2F2] text-[#C81E1E]'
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
                          onClick={() => updateStatus(u.id, 'active')}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Duyệt GV
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStatus(u.id, 'locked')}
                          className="rounded-xl border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-semibold text-[#C81E1E] hover:bg-[#FEF2F2]"
                        >
                          Từ chối
                        </button>
                      </div>
                    ) : u.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => updateStatus(u.id, 'locked')}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-semibold text-[#4A5A60] hover:bg-[#FEF2F2] hover:text-[#C81E1E]"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Khóa
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateStatus(u.id, 'active')}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#B8DFDF] bg-[#E6F4F4] px-3 py-1.5 text-xs font-semibold text-[#0E5A64] hover:bg-[#D5ECEC]"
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
        </div>
      </div>
    </DashboardShell>
  );
}

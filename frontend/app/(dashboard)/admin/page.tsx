'use client';

import {
  CheckCircle2,
  Cpu,
  Database,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Wifi,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { AdminShell } from '@/components/layout/RoleShells';

const MONTHLY_USERS = [
  { m: 'T1', v: 180 },
  { m: 'T2', v: 240 },
  { m: 'T3', v: 310 },
  { m: 'T4', v: 390 },
  { m: 'T5', v: 460 },
  { m: 'T6', v: 520 },
  { m: 'T7', v: 640 },
  { m: 'T8', v: 760 },
  { m: 'T9', v: 890 },
  { m: 'T10', v: 1020 },
  { m: 'T11', v: 1140 },
  { m: 'T12', v: 1248 },
];

const AUDIT_LOGS = [
  { ts: '15:37:12', msg: 'Rate Limiter chặn IP 127.0.0.1 vượt 5 lần đăng nhập/phút', level: 'warn' },
  { ts: '14:22:05', msg: 'TS. Nguyễn Văn Hùng mở phòng thi PIN 482913 (IT4409)', level: 'info' },
  { ts: '13:10:44', msg: 'Admin khóa tài khoản sv2@sis.hust.edu.vn do vi phạm nhiều lần', level: 'danger' },
];

export default function AdminDashboardPage() {
  const [pendingTeachers, setPendingTeachers] = useState([
    { id: 1, name: 'PGS.TS. Phạm Văn Long', email: 'long.pv@hust.edu.vn', dept: 'Khoa Khoa học Máy tính', date: 'Hôm nay, 10:15' },
    { id: 2, name: 'ThS. Nguyễn Lan Anh', email: 'lananh.nt@hust.edu.vn', dept: 'Khoa Kỹ thuật Máy tính', date: 'Hôm qua, 16:40' },
  ]);

  const maxV = 1300;
  const chartW = 480;
  const chartH = 180;
  const points = MONTHLY_USERS.map((d, i) => {
    const x = (i / (MONTHLY_USERS.length - 1)) * chartW;
    const y = chartH - (d.v / maxV) * chartH;
    return `${x},${y}`;
  }).join(' ');
  const areaPath = `M 0,${chartH} L ${points} L ${chartW},${chartH} Z`;

  return (
    <AdminShell
      title="Trung tâm Vận hành & Phê duyệt Hệ thống"
      subtitle="Giám sát trạng thái hạ tầng, phê duyệt giảng viên (BR-12) và theo dõi nhật ký bảo mật"
    >
      <div className="space-y-6">
        {/* SIGNATURE ADMIN FEATURE: System Health & Security Telemetry Strip */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              name: 'PostgreSQL 18',
              status: 'Healthy · 14 bảng',
              detail: 'Latency 4ms · Prisma ORM',
              icon: <Database className="h-4 w-4 text-[#15803D]" />,
              badge: 'ONLINE',
            },
            {
              name: 'Socket.IO Proctor',
              status: '2 phòng đang live',
              detail: '45 kết nối thí sinh ổn định',
              icon: <Wifi className="h-4 w-4 text-[#0E5A64]" />,
              badge: 'ONLINE',
            },
            {
              name: 'Gemini AI Quota',
              status: '412 / 1.000 lượt',
              detail: '41.2% hạn mức tháng 12',
              icon: <Cpu className="h-4 w-4 text-[#D95D39]" />,
              badge: 'OK',
            },
            {
              name: 'Helmet & Throttler',
              status: '5 req / 60s (Auth/PIN)',
              detail: 'Chống brute-force đang bật',
              icon: <ShieldCheck className="h-4 w-4 text-[#0E5A64]" />,
              badge: 'ACTIVE',
            },
          ].map((sys) => (
            <div
              key={sys.name}
              className="rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-[#141D20]">
                  {sys.icon}
                  {sys.name}
                </span>
                <span className="rounded-full border border-[#BBF7D0] bg-[#ECFDF3] px-2 py-0.5 font-mono text-[10px] font-bold text-[#15803D]">
                  {sys.badge}
                </span>
              </div>
              <p className="mt-2 font-mono text-sm font-bold text-[#141D20]">
                {sys.status}
              </p>
              <p className="mt-0.5 text-[11px] text-[#64747A]">{sys.detail}</p>
            </div>
          ))}
        </section>

        {/* 2-Column Operations Split: Left Priority Approval Inbox + Audit Log (7 cols) | Right Growth & Role Distribution (5 cols) */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Approval Queue + Security Audit */}
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#141D20]">
                    Hàng đợi duyệt tài khoản Giảng viên ({pendingTeachers.length})
                  </h2>
                  <p className="text-xs text-[#64747A]">
                    Giảng viên đăng ký mới ở trạng thái pending cho tới khi Admin duyệt
                  </p>
                </div>
                <Link
                  href="/admin/users"
                  className="text-xs font-semibold text-[#D95D39] hover:underline"
                >
                  Tất cả người dùng →
                </Link>
              </div>

              {pendingTeachers.length === 0 ? (
                <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF3] p-4 text-xs font-semibold text-[#15803D]">
                  Tất cả yêu cầu đăng ký Giảng viên đã được xử lý!
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingTeachers.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#141D20]">{t.name}</p>
                        <p className="mt-0.5 font-mono text-xs text-[#4A5A60]">
                          {t.email} · {t.dept}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#64747A]">
                          Đăng ký: {t.date}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPendingTeachers((prev) =>
                              prev.filter((x) => x.id !== t.id),
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-xl bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#166534]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Phê duyệt
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingTeachers((prev) =>
                              prev.filter((x) => x.id !== t.id),
                            )
                          }
                          className="rounded-xl border border-[#FECACA] bg-white px-3 py-2 text-xs font-semibold text-[#C81E1E] hover:bg-[#FEF2F2]"
                        >
                          Từ chối
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Security Audit Log */}
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#D95D39]" />
                <h2 className="text-base font-bold text-[#141D20]">
                  Nhật ký bảo mật &amp; Hoạt động gần đây
                </h2>
              </div>
              <div className="space-y-2.5">
                {AUDIT_LOGS.map((log, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] px-4 py-3 text-xs"
                  >
                    <span className="shrink-0 font-mono font-bold text-[#64747A]">
                      {log.ts}
                    </span>
                    <span className="text-[#141D20]">{log.msg}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Growth Chart + Role Stacked Distribution */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#141D20]">
                    Tăng trưởng tài khoản (1.248)
                  </h2>
                  <p className="text-xs text-[#64747A]">12 tháng gần nhất</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] px-2.5 py-1 font-mono text-xs font-bold text-[#15803D]">
                  <TrendingUp className="h-3.5 w-3.5" />
                  +12.5%
                </span>
              </div>

              <svg
                viewBox={`0 0 ${chartW} ${chartH + 24}`}
                className="h-44 w-full"
              >
                <defs>
                  <linearGradient id="copperArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D95D39" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#D95D39" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[0, 0.5, 1].map((r) => (
                  <line
                    key={r}
                    x1={0}
                    y1={chartH * r}
                    x2={chartW}
                    y2={chartH * r}
                    stroke="#E5E2DC"
                    strokeDasharray="4 4"
                  />
                ))}
                <path d={areaPath} fill="url(#copperArea)" />
                <polyline
                  fill="none"
                  stroke="#D95D39"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={points}
                />
                {MONTHLY_USERS.filter((_, idx) => idx % 2 === 0).map((d, i) => {
                  const x = ((i * 2) / (MONTHLY_USERS.length - 1)) * chartW;
                  return (
                    <text
                      key={d.m}
                      x={x}
                      y={chartH + 18}
                      textAnchor="middle"
                      fill="#64747A"
                      fontSize="11"
                      fontFamily="monospace"
                    >
                      {d.m}
                    </text>
                  );
                })}
              </svg>
            </div>

            {/* Stacked Role Distribution Bar */}
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-[#141D20]">
                Cơ cấu người dùng toàn trường
              </h2>
              <div className="mt-4 flex h-3.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                <div className="bg-[#0E5A64]" style={{ width: '82%' }} />
                <div className="bg-[#D95D39]" style={{ width: '16%' }} />
                <div className="bg-[#15803D]" style={{ width: '2%' }} />
              </div>
              <div className="mt-4 space-y-2 text-xs">
                {[
                  { label: 'Sinh viên (Student)', count: '1.024', pct: '82%', dot: 'bg-[#0E5A64]' },
                  { label: 'Giảng viên (Teacher)', count: '200', pct: '16%', dot: 'bg-[#D95D39]' },
                  { label: 'Quản trị viên (Admin)', count: '24', pct: '2%', dot: 'bg-[#15803D]' },
                ].map((r) => (
                  <div key={r.label} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#4A5A60]">
                      <span className={`h-2.5 w-2.5 rounded-full ${r.dot}`} />
                      {r.label}
                    </span>
                    <span className="font-mono font-bold text-[#141D20]">
                      {r.count} ({r.pct})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}

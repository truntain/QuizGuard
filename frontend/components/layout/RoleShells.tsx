'use client';

import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Database,
  GraduationCap,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, Suspense, useState } from 'react';
import { apiPost } from '@/lib/api';
import { ENDPOINTS } from '@/services/endpoints';
import { useAuthStore } from '@/store/auth-store';

export interface RoleShellProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

// ============================================================================
// 1. STUDENT SHELL — Light Top-Navigation Focus Hub (NO Sidebar, distraction-free)
// ============================================================================
const STUDENT_TABS = [
  { href: '/student', label: 'Trang thi của tôi', icon: <GraduationCap className="h-4 w-4" /> },
  { href: '/join', label: 'Nhập mã PIN', icon: <KeyRound className="h-4 w-4" /> },
  { href: '/student#classes', label: 'Lớp học', icon: <BookOpen className="h-4 w-4" /> },
  { href: '/student#history', label: 'Lịch sử & Điểm', icon: <History className="h-4 w-4" /> },
];

export function StudentShell(props: RoleShellProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F6F2]" />}>
      <StudentShellInner {...props} />
    </Suspense>
  );
}

function StudentShellInner({ actions, children }: RoleShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const handleLogout = async () => {
    try { await apiPost(ENDPOINTS.auth.logout); } catch { /* ignore */ }
    clearAuth();
    router.push('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F6F2] text-[#141D20]">
      {/* Clean Top-Bar Only (Distinct from Teacher Sidebar & Admin Console) */}
      <header className="sticky top-0 z-20 border-b border-[#E5E2DC] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0E5A64] text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <span className="text-base font-bold tracking-tight text-[#141D20]">QuizGuard</span>
                <span className="ml-2 rounded-full border border-[#BBF7D0] bg-[#ECFDF3] px-2 py-0.5 font-mono text-[10px] font-bold text-[#15803D]">
                  SINH VIÊN
                </span>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {STUDENT_TABS.map((t) => {
                const active = pathname === t.href;
                return (
                  <Link
                    key={t.href}
                    href={t.href}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#E6F4F4] text-[#0E5A64]'
                        : 'text-[#4A5A60] hover:bg-[#F7F6F2] hover:text-[#141D20]'
                    }`}
                  >
                    {t.icon}
                    {t.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {actions}
            <div className="hidden items-center gap-2.5 sm:flex">
              <div className="text-right">
                <p className="text-xs font-bold text-[#141D20]">
                  {user?.fullName ?? 'Trần Thị Mai'}
                </p>
                <p className="font-mono text-[11px] text-[#64747A]">MSSV 20235001</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#B8DFDF] bg-[#E6F4F4] font-mono text-xs font-bold text-[#0E5A64]">
                TM
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-[#E5E2DC] p-2 text-[#64747A] transition hover:bg-[#FEF2F2] hover:text-[#C81E1E]"
              title="Đăng xuất"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}

// ============================================================================
// 2. TEACHER SHELL — Light Academic Studio with Fixed Left Sidebar
// ============================================================================
const TEACHER_NAV = [
  { href: '/teacher', label: 'Studio Tổng quan', icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: '/teacher/rooms', label: 'Phòng thi PIN', icon: <KeyRound className="h-4 w-4" /> },
  { href: '/teacher/questions', label: 'Ngân hàng câu hỏi', icon: <Database className="h-4 w-4" /> },
  { href: '/teacher/ai-generate', label: 'Sinh đề AI', icon: <Sparkles className="h-4 w-4" />, badge: 'AI' },
  { href: '/teacher/rooms/1/monitor', label: 'Giám sát Realtime', icon: <Activity className="h-4 w-4" /> },
  { href: '/teacher/rooms/1/results', label: 'Báo cáo Phổ điểm', icon: <BarChart3 className="h-4 w-4" /> },
];

export function TeacherShell(props: RoleShellProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F6F2]" />}>
      <TeacherShellInner {...props} />
    </Suspense>
  );
}

function TeacherShellInner({ title, subtitle, actions, children }: RoleShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === '/teacher') return pathname === '/teacher';
    if (href === '/teacher/rooms') {
      return pathname === '/teacher/rooms' || pathname === '/teacher/rooms/new';
    }
    return pathname === href || pathname.startsWith(href + '/');
  };

  const handleLogout = async () => {
    try { await apiPost(ENDPOINTS.auth.logout); } catch { /* ignore */ }
    clearAuth();
    router.push('/');
  };

  return (
    <div className="flex min-h-screen bg-[#F7F6F2] text-[#141D20]">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E5E2DC] bg-white lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-[#E5E2DC] px-5">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0E5A64] text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#141D20]">QuizGuard</span>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0E5A64]">
                Teacher Studio
              </p>
            </div>
          </Link>
        </div>

        <nav className="mt-3 flex-1 space-y-1 px-3">
          {TEACHER_NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition ${
                  active
                    ? 'bg-[#E6F4F4] font-semibold text-[#0E5A64]'
                    : 'font-medium text-[#4A5A60] hover:bg-[#F7F6F2] hover:text-[#141D20]'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge && (
                  <span className="rounded-full border border-[#F5C9BC] bg-[#FDF0EC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#D95D39]">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#E5E2DC] p-4">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0E5A64] font-mono text-xs font-bold text-white">
              GV
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#141D20]">
                {user?.fullName ?? 'TS. Nguyễn Văn Hùng'}
              </p>
              <p className="truncate text-[11px] text-[#64747A]">Giảng viên · SOICT</p>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-[#64747A]">
            <Link href="/" className="font-medium hover:text-[#0E5A64]">Đổi vai trò</Link>
            <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1 hover:text-[#C81E1E]">
              <LogOut className="h-3.5 w-3.5" /> Đăng xuất
            </button>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#141D20]/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-64 flex-col bg-white p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-bold text-[#141D20]">QuizGuard · Giảng viên</span>
              <button type="button" onClick={() => setMobileOpen(false)} className="text-[#64747A]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="space-y-1">
              {TEACHER_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#4A5A60] hover:bg-[#F7F6F2]"
                >
                  {item.icon}
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#E5E2DC] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-[#E5E2DC] p-2 text-[#4A5A60] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#141D20]">{title}</h1>
              {subtitle && <p className="hidden text-xs text-[#64747A] sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {actions}
            <button
              type="button"
              className="relative rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-2 text-[#4A5A60] hover:text-[#0E5A64]"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#D95D39]" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

// ============================================================================
// 3. ADMIN SHELL — Light Executive Ops Console (Top Command Bar + Sub-Nav Tabs)
// ============================================================================
const ADMIN_TABS = [
  { href: '/admin', label: 'Trung tâm vận hành', icon: <Shield className="h-4 w-4" /> },
  { href: '/admin/users', label: 'Quản lý người dùng & Duyệt GV', icon: <Users className="h-4 w-4" />, badge: '2' },
];

export function AdminShell(props: RoleShellProps) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F6F2]" />}>
      <AdminShellInner {...props} />
    </Suspense>
  );
}

function AdminShellInner({ title, subtitle, actions, children }: RoleShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  const handleLogout = async () => {
    try { await apiPost(ENDPOINTS.auth.logout); } catch { /* ignore */ }
    clearAuth();
    router.push('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F6F2] text-[#141D20]">
      {/* Top Executive Header + Integrated Sub-Nav Strip */}
      <header className="sticky top-0 z-20 border-b border-[#E5E2DC] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D95D39] text-white">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <span className="text-base font-bold tracking-tight text-[#141D20]">QuizGuard</span>
                <span className="ml-2 rounded-full border border-[#F5C9BC] bg-[#FDF0EC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#D95D39]">
                  ADMIN OPS
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden font-mono text-xs text-[#64747A] md:inline">
              09/12/2026 · System Healthy
            </span>
            <Link
              href="/"
              className="rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] px-3 py-1.5 text-xs font-semibold text-[#4A5A60] hover:text-[#141D20]"
            >
              Đổi vai trò
            </Link>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#141D20] font-mono text-xs font-bold text-white">
                AD
              </div>
              <span className="hidden text-xs font-semibold text-[#141D20] sm:inline">
                {user?.fullName ?? 'Admin'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-[#E5E2DC] p-2 text-[#64747A] hover:bg-[#FEF2F2] hover:text-[#C81E1E]"
              title="Đăng xuất"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Sub-nav Tabs Bar */}
        <div className="border-t border-[#E5E2DC] bg-[#F7F6F2]/70">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center gap-1 py-2">
              {ADMIN_TABS.map((t) => {
                const active = pathname === t.href;
                return (
                  <Link
                    key={t.href}
                    href={t.href}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-white text-[#D95D39] shadow-sm ring-1 ring-[#E5E2DC]'
                        : 'text-[#4A5A60] hover:bg-white/70 hover:text-[#141D20]'
                    }`}
                  >
                    {t.icon}
                    {t.label}
                    {t.badge && (
                      <span className="rounded-full bg-[#FDF0EC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#D95D39]">
                        {t.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
            {actions && <div className="py-2">{actions}</div>}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-[#141D20]">{title}</h1>
          {subtitle && <p className="mt-1 text-xs text-[#64747A]">{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}

'use client';

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Save,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { getApiErrorMessage } from '@/lib/api';
import { examService } from '@/services/exam.service';
import {
  type ProfileUser,
  userAdminService,
} from '@/services/user-admin.service';
import { useAuthStore } from '@/store/auth-store';

export default function ProfilePage() {
  const setAuth = useAuthStore((s) => s.setAuth);
  const storeUser = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);

  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthed, setIsAuthed] = useState(true);

  const [fullName, setFullName] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const ok = await examService.ensureAuthenticated();
        setIsAuthed(ok);
        if (!ok) {
          setLoading(false);
          return;
        }
        const me = await userAdminService.getMyProfile();
        setProfile(me);
        setFullName(me.fullName);
        setStudentCode(me.studentCode ?? '');
        setAvatarUrl(me.avatarUrl ?? '');
      } catch (err) {
        setError(getApiErrorMessage(err, 'Không thể tải thông tin hồ sơ.'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await userAdminService.updateMyProfile({
        fullName: fullName.trim(),
        ...(profile?.role === 'student'
          ? { studentCode: studentCode.trim() || null }
          : {}),
        avatarUrl: avatarUrl.trim() || null,
      });
      setProfile(res.user);
      if (accessToken) {
        setAuth(res.user, accessToken);
      }
      setSuccess(res.message);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Cập nhật hồ sơ thất bại.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await userAdminService.updateMyProfile({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setSuccess(res.message + ' (Mật khẩu mới đã được áp dụng)');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Đổi mật khẩu thất bại.'));
    } finally {
      setSavingPassword(false);
    }
  };

  const activeRole = profile?.role ?? storeUser?.role;
  const dashboardHref =
    activeRole === 'teacher'
      ? '/teacher'
      : activeRole === 'admin'
        ? '/admin'
        : activeRole === 'student'
          ? '/student'
          : '/';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#1E2B3B] text-white">
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link href={dashboardHref} className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              QuizGuard · Hồ sơ cá nhân
            </span>
          </Link>
          <Link
            href={dashboardHref}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F7B764] px-4 py-2 text-sm font-bold text-[#1E2B3B] shadow-sm transition hover:bg-[#f5aa49]"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại bảng điều khiển
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-base text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#4F46E5]" />
            Đang tải thông tin hồ sơ...
          </div>
        ) : !isAuthed || !profile ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
            <p className="text-sm font-medium text-amber-800">
              Bạn cần đăng nhập để xem và chỉnh sửa hồ sơ cá nhân.
            </p>
            <Link
              href="/login"
              className="mt-4 inline-block rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA]"
            >
              Đi tới Đăng nhập
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* User Summary Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-[#4F46E5]">
                  <UserIcon className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    {profile.fullName}
                  </h1>
                  <p className="font-mono text-sm text-slate-500">
                    {profile.email}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 font-mono text-xs font-bold uppercase text-[#4F46E5]">
                  {profile.role}
                </span>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-xs font-bold uppercase text-emerald-700">
                  {profile.status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Form 1: Profile Info */}
              <form
                onSubmit={handleSaveProfile}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-lg font-bold text-slate-900">
                  Thông tin cơ bản
                </h2>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-600">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                {profile.role === 'student' && (
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-slate-600">
                      Mã số sinh viên (MSSV)
                    </label>
                    <input
                      type="text"
                      value={studentCode}
                      onChange={(e) => setStudentCode(e.target.value)}
                      placeholder="VD: 20235001"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-600">
                    URL ảnh đại diện
                  </label>
                  <input
                    type="text"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://example.com/avatar.png"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </form>

              {/* Form 2: Change Password */}
              <form
                onSubmit={handleChangePassword}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-lg font-bold text-slate-900">
                  Đổi mật khẩu
                </h2>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-600">
                    Mật khẩu hiện tại
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-600">
                    Mật khẩu mới (tối thiểu 6 ký tự)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#4F46E5] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1E2B3B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <KeyRound className="h-4 w-4" />
                  {savingPassword ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
                </button>
              </form>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

'use client';

import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Loader2,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { TeacherShell } from '@/components/layout/RoleShells';
import { getApiErrorMessage } from '@/lib/api';
import {
  type ClassListItem,
  examClassService,
} from '@/services/exam-class.service';

export default function TeacherClassesPage() {
  const [classes, setClasses] = useState<ClassListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [semester, setSemester] = useState('2026.1');

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadClasses = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await examClassService.listClasses();
      setClasses(data);
      setError(null);
    } catch (err) {
      if (!silent) {
        setError(getApiErrorMessage(err, 'Không thể tải danh sách lớp học.'));
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadClasses(false);
    }, 0);
    const interval = window.setInterval(() => {
      if (!document.hidden) void loadClasses(true);
    }, 4000);
    const handleFocus = () => void loadClasses(true);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadClasses]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      const created = await examClassService.createClass({
        name: name.trim(),
        courseCode: courseCode.trim() || undefined,
        semester: semester.trim() || undefined,
      });
      setName('');
      setCourseCode('');
      setShowCreate(false);
      setNotice(
        `Đã tạo lớp "${created.name}" thành công! Mã tham gia: ${created.joinCode}`,
      );
      await loadClasses();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tạo lớp học.'));
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (cls: ClassListItem) => {
    if (!window.confirm(`Xóa lớp học "${cls.name}"?`)) return;
    setError(null);
    try {
      await examClassService.deleteClass(cls.id);
      setNotice(`Đã xóa lớp "${cls.name}".`);
      await loadClasses();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể xóa lớp học.'));
    }
  };

  const copyJoinCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <TeacherShell
      title="Quản lý Lớp học"
      subtitle="Tạo lớp học phần, chia sẻ mã tham gia 8 ký tự và quản lý danh sách sinh viên"
      actions={
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#4338CA]"
        >
          <Plus className="h-4 w-4" />
          Tạo lớp học mới
        </button>
      }
    >
      <div className="space-y-6">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            {notice}
          </div>
        )}

        {showCreate && (
          <form
            onSubmit={handleCreate}
            className="rounded-2xl border-2 border-indigo-200 bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-bold text-[#0F172A]">
              Tạo lớp học mới (tự sinh mã tham gia 8 ký tự)
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Tên lớp học *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Công nghệ Web - Nhóm 01"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Mã học phần
                </label>
                <input
                  type="text"
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  placeholder="VD: IT4409"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Học kỳ
                </label>
                <input
                  type="text"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  placeholder="VD: 2026.1"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={creating}
                className="rounded-xl bg-[#1E2B3B] px-5 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {creating ? 'Đang tạo...' : 'Tạo lớp & Sinh mã'}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-base text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            Đang tải danh sách lớp học...
          </div>
        ) : classes.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-4">
            <BookOpen className="mx-auto h-12 w-12 text-slate-300" />
            <p className="text-lg font-bold text-slate-800">
              Chưa có lớp học nào
            </p>
            <p className="text-sm text-slate-500">
              Tạo lớp để cấp mã 8 ký tự cho sinh viên tham gia và giới hạn phòng
              thi theo lớp.
            </p>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#4338CA]"
            >
              <Plus className="h-4 w-4" />
              Tạo lớp đầu tiên
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {classes.map((cls) => (
              <div
                key={cls.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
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
                      <h2 className="mt-2 text-lg font-extrabold text-[#0F172A]">
                        {cls.name}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDelete(cls)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Xóa lớp học"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => void copyJoinCode(cls.joinCode)}
                      className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-1.5 font-mono text-sm font-bold text-amber-900 transition hover:bg-amber-100"
                    >
                      Mã lớp: {cls.joinCode}
                      {copiedCode === cls.joinCode ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                      <Users className="h-4 w-4 text-slate-400" />
                      <strong>{cls.memberCount}</strong> sinh viên ·{' '}
                      <strong>{cls.roomCount}</strong> phòng thi
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                  <Link
                    href={`/teacher/classes/${cls.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E2B3B] px-4 py-2 text-sm font-bold text-white transition hover:bg-slate-800"
                  >
                    <Users className="h-4 w-4 text-[#F7B764]" />
                    Xem thành viên
                  </Link>
                  <Link
                    href={`/teacher/rooms/new?classId=${cls.id}`}
                    className="text-sm font-bold text-indigo-600 hover:underline"
                  >
                    + Mở phòng cho lớp →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </TeacherShell>
  );
}

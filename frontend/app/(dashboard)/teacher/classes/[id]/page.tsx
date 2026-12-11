'use client';

import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  Loader2,
  Trash2,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { TeacherShell } from '@/components/layout/RoleShells';
import { getApiErrorMessage } from '@/lib/api';
import {
  type ClassDetail,
  examClassService,
} from '@/services/exam-class.service';

export default function TeacherClassDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <TeacherClassDetailContent />
    </Suspense>
  );
}

function TeacherClassDetailContent() {
  const params = useParams<{ id: string }>();
  const classId = Number(params.id);

  const [cls, setCls] = useState<ClassDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadClass = useCallback(
    async (silent = false) => {
      if (!classId) return;
      if (!silent) setLoading(true);
      try {
        const data = await examClassService.getClass(classId);
        setCls(data);
        setError(null);
      } catch (err) {
        if (!silent) {
          setError(getApiErrorMessage(err, 'Không thể tải thông tin lớp học.'));
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [classId],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadClass(false);
    }, 0);
    const interval = window.setInterval(() => {
      if (!document.hidden) void loadClass(true);
    }, 4000);
    const handleFocus = () => void loadClass(true);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadClass]);

  const handleRemoveStudent = async (studentId: number, fullName: string) => {
    if (!window.confirm(`Xóa sinh viên "${fullName}" khỏi lớp?`)) return;
    try {
      await examClassService.removeClassMember(classId, studentId);
      await loadClass();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể xóa sinh viên khỏi lớp.'));
    }
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <TeacherShell
      title={cls ? cls.name : 'Chi tiết lớp học'}
      subtitle={
        cls
          ? `${cls.courseCode ? cls.courseCode + ' · ' : ''}${cls.semester ? 'HK ' + cls.semester + ' · ' : ''}${cls.memberCount} sinh viên`
          : 'Quản lý danh sách sinh viên và phòng thi của lớp'
      }
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/teacher/classes"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Danh sách lớp
          </Link>
          {cls && (
            <Link
              href={`/teacher/rooms/new?classId=${cls.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-sm font-bold text-white hover:bg-[#4338CA]"
            >
              <KeyRound className="h-4 w-4" />
              Mở phòng cho lớp
            </Link>
          )}
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-base text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          Đang tải chi tiết lớp học...
        </div>
      ) : error || !cls ? (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error ?? 'Không tìm thấy lớp học.'}</span>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Banner mã lớp */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#1E2B3B] p-6 text-white shadow-md">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Mã tham gia lớp học (gửi cho sinh viên)
              </p>
              <p className="mt-1 font-mono text-3xl font-extrabold tracking-widest text-[#F7B764]">
                {cls.joinCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void copyCode(cls.joinCode)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F7B764] px-5 py-2.5 text-sm font-bold text-[#1E2B3B] transition hover:bg-[#f5aa49]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" /> Đã sao chép mã lớp
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" /> Sao chép mã lớp
                </>
              )}
            </button>
          </div>

          {/* Danh sách sinh viên */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Users className="h-5 w-5 text-indigo-600" />
              <h2 className="text-lg font-bold text-[#0F172A]">
                Danh sách sinh viên ({cls.members.length})
              </h2>
            </div>

            {cls.members.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Chưa có sinh viên nào tham gia lớp này. Hãy gửi mã{' '}
                <strong className="font-mono text-indigo-700">
                  {cls.joinCode}
                </strong>{' '}
                cho sinh viên nhập tại mục Lớp học.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Họ và tên</th>
                      <th className="px-4 py-3">MSSV</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Ngày tham gia</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cls.members.map((m) => (
                      <tr key={m.studentId} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {m.fullName}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-600">
                          {m.studentCode ?? '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{m.email}</td>
                        <td className="px-4 py-3 text-slate-500">
                          {new Date(m.joinedAt).toLocaleDateString('vi-VN')}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              void handleRemoveStudent(m.studentId, m.fullName)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Xóa khỏi lớp
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </TeacherShell>
  );
}

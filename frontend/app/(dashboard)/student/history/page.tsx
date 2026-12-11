'use client';

import {
  AlertCircle,
  ArrowRight,
  Award,
  Clock,
  History,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { StudentShell } from '@/components/layout/RoleShells';
import { getApiErrorMessage } from '@/lib/api';
import {
  proctorReportsService,
  type StudentAttemptHistoryItem,
} from '@/services/proctor-reports.service';

const STATUS_LABEL: Record<string, { text: string; cls: string }> = {
  in_progress: {
    text: 'Đang làm',
    cls: 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]',
  },
  locked: {
    text: 'Bị khóa',
    cls: 'border-[#FECACA] bg-[#FEF2F2] text-[#C81E1E]',
  },
  submitted: {
    text: 'Đã nộp',
    cls: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]',
  },
  auto_submitted: {
    text: 'Tự động nộp',
    cls: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  },
  graded: {
    text: 'Đã chấm',
    cls: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4F46E5]',
  },
};

export default function StudentHistoryPage() {
  const [items, setItems] = useState<StudentAttemptHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await proctorReportsService.getMyAttempts();
        if (active) setItems(res);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Không thể tải lịch sử thi.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  return (
    <StudentShell title="Lịch sử thi">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <History className="h-5 w-5 text-[#4F46E5]" />
            <h1 className="text-xl font-bold text-[#0F172A]">
              Lịch sử các bài thi đã tham gia
            </h1>
          </div>
          <Link
            href="/join"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4338CA]"
          >
            Nhập PIN vào thi
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-sm text-[#64748B]">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#4F46E5]" />
            Đang tải lịch sử bài thi...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-sm text-[#C81E1E]">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-5 w-5" />
              {error}
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center">
            <Award className="mx-auto h-10 w-10 text-[#94A3B8]" />
            <p className="mt-3 text-sm font-semibold text-[#0F172A]">
              Bạn chưa tham gia bài thi nào
            </p>
            <p className="mt-1 text-sm text-[#64748B]">
              Hãy nhập mã PIN 6 chữ số từ giảng viên để bắt đầu làm bài.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-bold uppercase text-[#64748B]">
                <tr>
                  <th className="px-5 py-3">Phòng thi</th>
                  <th className="px-5 py-3">Trạng thái</th>
                  <th className="px-5 py-3">Điểm số</th>
                  <th className="px-5 py-3">Số câu đúng</th>
                  <th className="px-5 py-3">Vi phạm</th>
                  <th className="px-5 py-3">Thời gian</th>
                  <th className="px-5 py-3 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((item) => {
                  const st = STATUS_LABEL[item.status] ?? {
                    text: item.status,
                    cls: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]',
                  };
                  const isActive =
                    item.status === 'in_progress' || item.status === 'locked';

                  return (
                    <tr key={item.attemptId} className="hover:bg-[#F8FAFC]/60">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#0F172A]">
                          {item.roomTitle}
                        </p>
                        <p className="font-mono text-sm text-[#64748B]">
                          PIN: {item.pin} · {item.durationMinutes} phút
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}
                        >
                          {st.text}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-mono text-base font-bold text-[#4F46E5]">
                        {item.resultVisibility === 'none'
                          ? 'Chưa công bố'
                          : item.score !== null
                            ? `${item.score.toFixed(2)} / 10`
                            : '—'}
                      </td>
                      <td className="px-5 py-4 font-mono text-sm text-[#334155]">
                        {item.resultVisibility === 'none' ||
                        item.correctCount === null
                          ? '—'
                          : `${item.correctCount} / ${item.totalQuestions}`}
                      </td>
                      <td className="px-5 py-4 font-mono text-sm font-bold">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            item.violationCount > 0
                              ? 'text-[#C81E1E]'
                              : 'text-[#15803D]'
                          }`}
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          {item.violationCount}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm text-[#64748B]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {new Date(item.startedAt).toLocaleString('vi-VN')}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        {isActive ? (
                          <Link
                            href={`/exam/${item.roomId}/attempt`}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#4F46E5] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#4338CA]"
                          >
                            Làm tiếp
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <Link
                            href={`/student/attempts/${item.attemptId}`}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                          >
                            Xem kết quả
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </StudentShell>
  );
}


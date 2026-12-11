'use client';

import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  MonitorPlay,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { getApiErrorMessage } from '@/lib/api';
import {
  proctorReportsService,
  type AttemptResultDetail,
  type RoomResultsResponse,
} from '@/services/proctor-reports.service';

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}p ${String(s).padStart(2, '0')}s`;
}

export default function RoomResultsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <RoomResultsPageContent />
    </Suspense>
  );
}

function RoomResultsPageContent() {
  const params = useParams<{ id: string }>();
  const roomId = Number(params.id);

  const [data, setData] = useState<RoomResultsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'overview' | 'students' | 'questions'>(
    'overview',
  );
  const [search, setSearch] = useState('');
  const [exporting, setExporting] = useState(false);

  const [detailModal, setDetailModal] = useState<AttemptResultDetail | null>(
    null,
  );
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    if (!roomId) return;
    let active = true;
    void (async () => {
      try {
        const res = await proctorReportsService.getRoomResults(roomId);
        if (active) setData(res);
      } catch (err) {
        if (active) {
          setError(
            getApiErrorMessage(err, 'Không thể tải báo cáo kết quả phòng thi.'),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [roomId]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await proctorReportsService.downloadRoomResultsExcel(roomId);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Xuất file Excel thất bại.'));
    } finally {
      setExporting(false);
    }
  };

  const handleViewStudentAttempt = async (attemptId: number) => {
    setLoadingDetail(true);
    try {
      const detail = await proctorReportsService.getAttemptResult(attemptId);
      setDetailModal(detail);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải chi tiết bài làm.'));
    } finally {
      setLoadingDetail(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell
        title="Báo cáo kết quả & Phổ điểm"
        subtitle="Đang tổng hợp dữ liệu từ cơ sở dữ liệu..."
      >
        <div className="flex items-center justify-center py-20 text-sm text-[#64748B]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#4F46E5]" />
          Đang tính toán phổ điểm...
        </div>
      </DashboardShell>
    );
  }

  if (error || !data) {
    return (
      <DashboardShell title="Báo cáo kết quả & Phổ điểm">
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-6 text-sm text-[#C81E1E]">
          <div className="flex items-center gap-2 font-bold">
            <AlertCircle className="h-5 w-5" />
            {error ?? 'Không có dữ liệu kết quả.'}
          </div>
        </div>
      </DashboardShell>
    );
  }

  const maxBinCount = Math.max(1, ...data.histogram.map((b) => b.count));
  const hardestQuestions = [...data.questionStats]
    .sort((a, b) => a.correctRate - b.correctRate)
    .slice(0, 3);
  const filteredStudents = data.studentScores.filter(
    (s) =>
      !search.trim() ||
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.studentCode.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <DashboardShell
      title={`Báo cáo kết quả & Phổ điểm — ${data.room.title}`}
      subtitle={`${data.stats.totalSubmitted} bài nộp · PIN ${data.room.pin} · Trạng thái: ${data.room.status}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/teacher/rooms/${roomId}/monitor`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F8FAFC]"
          >
            <MonitorPlay className="h-4 w-4" />
            Giám sát phòng
          </Link>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#166534] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Đang xuất Excel...' : 'Xuất báo cáo Excel (.xlsx)'}
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview' as const, label: 'Tổng quan & Phổ điểm' },
            {
              id: 'students' as const,
              label: `Bảng điểm thí sinh (${data.studentScores.length})`,
            },
            {
              id: 'questions' as const,
              label: `Phân tích theo câu hỏi (${data.questionStats.length})`,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                tab === t.id
                  ? 'bg-[#4F46E5] text-white'
                  : 'border border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F8FAFC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 5 KPIs */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {[
            {
              l: 'Điểm trung bình',
              v: data.stats.average.toFixed(2),
              c: 'text-[#4F46E5]',
            },
            {
              l: 'Trung vị (Độ lệch chuẩn)',
              v: `${data.stats.median.toFixed(2)} (±${data.stats.stdDev.toFixed(2)})`,
              c: 'text-[#0F172A]',
            },
            {
              l: 'Cao / Thấp nhất',
              v: `${data.stats.max.toFixed(1)} / ${data.stats.min.toFixed(1)}`,
              c: 'text-[#0F172A]',
            },
            {
              l: 'Tỉ lệ đạt (>=5.0)',
              v: `${data.stats.passRate}%`,
              c: 'text-[#15803D]',
            },
            {
              l: 'Bài có vi phạm',
              v: `${data.stats.violatedAttemptsCount} bài`,
              c: 'text-[#C81E1E]',
            },
          ].map((k) => (
            <div
              key={k.l}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm"
            >
              <p className="text-sm font-medium text-[#64748B]">{k.l}</p>
              <p className={`mt-1.5 font-mono text-xl font-bold ${k.c}`}>
                {k.v}
              </p>
            </div>
          ))}
        </div>

        {tab === 'overview' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Score Histogram */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm lg:col-span-8">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Biểu đồ Histogram Phổ điểm (Thang 10)
              </h2>
              <div className="mt-8 flex h-64 items-end justify-between gap-2 sm:gap-3">
                {data.histogram.map((bin) => {
                  const hPct =
                    bin.count === 0
                      ? 4
                      : Math.max(8, Math.round((bin.count / maxBinCount) * 100));
                  const barColor =
                    bin.count >= Math.ceil(maxBinCount * 0.7) && bin.count > 0
                      ? 'bg-[#4F46E5]'
                      : bin.count > 0
                        ? 'bg-[#6366F1]'
                        : 'bg-[#E2E8F0]';
                  return (
                    <div
                      key={bin.label}
                      className="flex flex-1 flex-col items-center gap-2"
                    >
                      <span className="font-mono text-sm font-bold text-[#0F172A]">
                        {bin.count}
                      </span>
                      <div className="flex h-48 w-full items-end">
                        <div
                          className={`w-full rounded-t-lg transition-all ${barColor}`}
                          style={{ height: `${hPct}%` }}
                        />
                      </div>
                      <span className="font-mono text-sm font-medium text-[#64748B]">
                        {bin.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top 3 Hardest */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm lg:col-span-4">
              <h2 className="text-lg font-bold text-[#0F172A]">
                Top 3 câu hỏi sai nhiều nhất
              </h2>
              <div className="mt-4 space-y-3">
                {hardestQuestions.length === 0 ? (
                  <p className="text-sm text-[#64748B]">
                    Chưa có dữ liệu câu hỏi.
                  </p>
                ) : (
                  hardestQuestions.map((item) => (
                    <div
                      key={item.questionId}
                      className="rounded-xl bg-[#F8FAFC] p-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-bold text-[#0F172A]">
                          Câu #{item.orderNumber}
                        </span>
                        <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 font-mono text-xs font-bold text-[#C81E1E]">
                          {item.correctRate}% đúng
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#334155]">
                        {item.content}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'students' && (
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm sinh viên theo tên hoặc MSSV..."
                className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#4F46E5] focus:outline-none"
              />
            </div>
            <div className="overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-sm">
              {filteredStudents.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#64748B]">
                  Không có thí sinh phù hợp hoặc chưa có bài nộp.
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-sm font-bold uppercase text-[#64748B]">
                    <tr>
                      <th className="px-5 py-3">MSSV</th>
                      <th className="px-5 py-3">Họ tên</th>
                      <th className="px-5 py-3">Điểm (/10)</th>
                      <th className="px-5 py-3">Số câu đúng</th>
                      <th className="px-5 py-3">Thời gian làm</th>
                      <th className="px-5 py-3">Vi phạm</th>
                      <th className="px-5 py-3 text-right">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredStudents.map((s) => (
                    <tr key={s.attemptId} className="hover:bg-[#F8FAFC]/60">
                      <td className="px-5 py-3.5 font-mono text-sm text-[#64748B]">
                        {s.studentCode}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#0F172A]">
                        {s.fullName}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-base font-bold text-[#4F46E5]">
                        {s.score.toFixed(2)}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-sm">
                        {s.correctCount}/{s.totalQuestions}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-sm text-[#334155]">
                        {formatDuration(s.durationSeconds)}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-sm font-bold">
                        <span
                          className={
                            s.violationCount >= 3
                              ? 'text-[#C81E1E]'
                              : s.violationCount > 0
                                ? 'text-[#B45309]'
                                : 'text-[#15803D]'
                          }
                        >
                          {s.violationCount} lần
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={loadingDetail}
                          onClick={() =>
                            void handleViewStudentAttempt(s.attemptId)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Xem bài
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            </div>
          </div>
        )}

        {tab === 'questions' && (
          <div className="space-y-3">
            {data.questionStats.map((item) => (
              <div
                key={item.questionId}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-[#4F46E5]">
                    Câu #{item.orderNumber} · {item.difficulty}
                  </span>
                  <span
                    className={`font-mono text-sm font-bold ${
                      item.correctRate < 50
                        ? 'text-[#C81E1E]'
                        : 'text-[#15803D]'
                    }`}
                  >
                    Tỉ lệ làm đúng: {item.correctRate}% ({item.correctCount}/
                    {item.totalAttempts})
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-medium text-[#0F172A]">
                  {item.content}
                </p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                  <div
                    className="h-full rounded-full bg-[#1E2B3B]"
                    style={{ width: `${item.correctRate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal xem chi tiết bài làm 1 sinh viên */}
      {detailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  Chi tiết bài làm: {detailModal.student?.fullName} (
                  {detailModal.student?.studentCode})
                </h3>
                <p className="font-mono text-sm text-[#64748B]">
                  Điểm: {detailModal.score?.toFixed(2) ?? '—'}/10 · Đúng{' '}
                  {detailModal.correctCount}/{detailModal.totalQuestions} câu ·
                  Vi phạm: {detailModal.violationCount}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              {detailModal.questions?.map((q) => (
                <div
                  key={q.id}
                  className={`rounded-xl border p-4 ${
                    q.isCorrect
                      ? 'border-[#BBF7D0] bg-[#ECFDF3]/40'
                      : 'border-[#FECACA] bg-[#FEF2F2]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[#0F172A]">
                      Câu #{q.orderNumber}
                    </span>
                    {q.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-[#15803D]">
                        <CheckCircle2 className="h-4 w-4" /> Đúng
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-[#C81E1E]">
                        <XCircle className="h-4 w-4" /> Sai
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-[#0F172A]">
                    {q.content}
                  </p>
                  <div className="mt-2.5 space-y-1.5">
                    {q.options.map((opt) => {
                      const chosen = q.selectedOptions.includes(opt.id);
                      return (
                        <div
                          key={opt.id}
                          className={`rounded-lg border px-4 py-2 text-sm ${
                            opt.isCorrect
                              ? 'border-[#BBF7D0] bg-[#ECFDF3] font-semibold text-[#15803D]'
                              : chosen
                                ? 'border-[#FECACA] bg-[#FEF2F2] font-semibold text-[#C81E1E]'
                                : 'border-[#E2E8F0] bg-white text-[#475569]'
                          }`}
                        >
                          {opt.content}
                          {chosen ? ' (SV chọn)' : ''}
                          {opt.isCorrect ? ' ✓' : ''}
                        </div>
                      );
                    })}
                  </div>
                  {q.explanation && (
                    <p className="mt-2 text-sm italic text-[#475569]">
                      Giải thích: {q.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

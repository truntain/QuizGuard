'use client';

import { Download } from 'lucide-react';
import { useState } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';

const HISTOGRAM_BINS = [
  { label: '0–1', count: 0 },
  { label: '1–2', count: 0 },
  { label: '2–3', count: 1 },
  { label: '3–4', count: 2 },
  { label: '4–5', count: 2 },
  { label: '5–6', count: 5 },
  { label: '6–7', count: 8 },
  { label: '7–8', count: 13 },
  { label: '8–9', count: 9 },
  { label: '9–10', count: 5 },
];

const HARDEST_QUESTIONS = [
  {
    q: 'Câu #14',
    pct: '28% đúng',
    desc: 'Phân biệt SameSite=Lax và SameSite=Strict khi gửi Refresh Cookie cross-site.',
  },
  {
    q: 'Câu #09',
    pct: '35% đúng',
    desc: 'Thứ tự thực thi Guard, Pipe, Interceptor và Exception Filter trong NestJS.',
  },
  {
    q: 'Câu #18',
    pct: '42% đúng',
    desc: 'Tính toán serverOffset để đồng bộ đồng hồ đếm ngược khi client đổi giờ máy.',
  },
];

const STUDENT_SCORES = [
  { mssv: '20235022', name: 'Nguyễn Thu Hà', score: 9.5, correct: '19/20', time: '11p 40s', vio: 0 },
  { mssv: '20235001', name: 'Trần Thị Mai', score: 8.5, correct: '17/20', time: '13p 12s', vio: 0 },
  { mssv: '20235039', name: 'Đỗ Quang Huy', score: 7.0, correct: '14/20', time: '14p 50s', vio: 2 },
  { mssv: '20235015', name: 'Phạm Minh Đức', score: 6.5, correct: '13/20', time: '14p 10s', vio: 1 },
  { mssv: '20235002', name: 'Lê Hoàng Nam', score: 3.5, correct: '07/20', time: '06p 20s', vio: 3 },
];

export default function RoomResultsPage() {
  const [tab, setTab] = useState<'overview' | 'students' | 'questions'>(
    'overview',
  );
  const [exported, setExported] = useState(false);

  return (
    <DashboardShell
      title="Báo cáo kết quả & Phổ điểm — Kiểm tra giữa kỳ IT4409"
      subtitle="45 bài nộp · Đã công bố điểm · Ngày thi 09/12/2026 (UI Demo chờ nối BE /api/rooms/:id/results)"
      actions={
        <button
          type="button"
          onClick={() => setExported(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#166534]"
        >
          <Download className="h-4 w-4" />
          Xuất báo cáo Excel (.xlsx)
        </button>
      }
    >
      <div className="space-y-6">
        {exported && (
          <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF3] px-4 py-3 text-xs font-semibold text-[#15803D]">
            Đã mô phỏng xuất file Excel bảng điểm + tổng số vi phạm!
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview' as const, label: 'Tổng quan & Phổ điểm' },
            { id: 'students' as const, label: 'Bảng điểm thí sinh (45)' },
            { id: 'questions' as const, label: 'Phân tích theo câu hỏi (20)' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-[#0E5A64] text-white'
                  : 'border border-[#E5E2DC] bg-white text-[#4A5A60] hover:bg-[#F7F6F2]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 5 KPIs */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { l: 'Điểm trung bình', v: '7.45', c: 'text-[#0E5A64]' },
            { l: 'Trung vị', v: '7.50', c: 'text-[#141D20]' },
            { l: 'Cao / Thấp nhất', v: '9.5 / 3.0', c: 'text-[#141D20]' },
            { l: 'Tỉ lệ đạt (>=5.0)', v: '88.9%', c: 'text-[#15803D]' },
            { l: 'Bài có vi phạm', v: '4 bài', c: 'text-[#C81E1E]' },
          ].map((k) => (
            <div
              key={k.l}
              className="rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-sm"
            >
              <p className="text-xs font-medium text-[#64747A]">{k.l}</p>
              <p className={`mt-1.5 font-mono text-2xl font-bold ${k.c}`}>
                {k.v}
              </p>
            </div>
          ))}
        </div>

        {tab === 'overview' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Score Histogram */}
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm lg:col-span-8">
              <h2 className="text-base font-bold text-[#141D20]">
                Biểu đồ Histogram Phổ điểm (Thang 10)
              </h2>
              <div className="mt-8 flex h-64 items-end justify-between gap-2 sm:gap-3">
                {HISTOGRAM_BINS.map((bin) => {
                  const hPct = Math.max(4, Math.round((bin.count / 13) * 100));
                  const barColor =
                    bin.count >= 9
                      ? 'bg-[#0E5A64]'
                      : bin.count >= 5
                        ? 'bg-[#3B8E98]'
                        : 'bg-[#D95D39]';
                  return (
                    <div
                      key={bin.label}
                      className="flex flex-1 flex-col items-center gap-2"
                    >
                      <span className="font-mono text-xs font-bold text-[#141D20]">
                        {bin.count}
                      </span>
                      <div className="flex h-48 w-full items-end">
                        <div
                          className={`w-full rounded-t-lg transition-all ${barColor}`}
                          style={{ height: `${hPct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] font-medium text-[#64747A]">
                        {bin.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top 3 Hardest */}
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm lg:col-span-4">
              <h2 className="text-base font-bold text-[#141D20]">
                Top 3 câu hỏi khó nhất
              </h2>
              <div className="mt-4 space-y-3">
                {HARDEST_QUESTIONS.map((item) => (
                  <div
                    key={item.q}
                    className="rounded-xl bg-[#F7F6F2] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#141D20]">
                        {item.q}
                      </span>
                      <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#C81E1E]">
                        {item.pct}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4A5A60]">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'students' && (
          <div className="overflow-x-auto rounded-2xl border border-[#E5E2DC] bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E2DC] bg-[#F7F6F2] text-[11px] font-bold uppercase text-[#64747A]">
                <tr>
                  <th className="px-5 py-3">MSSV</th>
                  <th className="px-5 py-3">Họ tên</th>
                  <th className="px-5 py-3">Điểm (/10)</th>
                  <th className="px-5 py-3">Số câu đúng</th>
                  <th className="px-5 py-3">Thời gian làm</th>
                  <th className="px-5 py-3">Vi phạm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                {STUDENT_SCORES.map((s) => (
                  <tr key={s.mssv} className="hover:bg-[#F7F6F2]/60">
                    <td className="px-5 py-3.5 font-mono text-xs text-[#64747A]">
                      {s.mssv}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#141D20]">
                      {s.name}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-sm font-bold text-[#0E5A64]">
                      {s.score.toFixed(1)}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs">
                      {s.correct}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#4A5A60]">
                      {s.time}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold">
                      <span
                        className={
                          s.vio >= 3
                            ? 'text-[#C81E1E]'
                            : s.vio > 0
                              ? 'text-[#B45309]'
                              : 'text-[#15803D]'
                        }
                      >
                        {s.vio} lần
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'questions' && (
          <div className="space-y-3">
            {HARDEST_QUESTIONS.map((item, idx) => {
              const rate = idx === 0 ? 28 : idx === 1 ? 35 : 42;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#0E5A64]">
                      {item.q}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#C81E1E]">
                      Tỉ lệ làm đúng: {rate}%
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-[#141D20]">
                    {item.desc}
                  </p>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                    <div
                      className="h-full rounded-full bg-[#D95D39]"
                      style={{ width: `${rate}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

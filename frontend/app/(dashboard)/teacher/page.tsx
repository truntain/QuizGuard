'use client';

import {
  Activity,
  ArrowRight,
  BarChart3,
  Database,
  FileUp,
  MonitorPlay,
  Plus,
  Radio,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { TeacherShell } from '@/components/layout/RoleShells';

const TOPIC_BREAKDOWN = [
  { tag: '#REST-API', count: 38, aiCount: 24, pct: 80 },
  { tag: '#Auth-JWT', count: 32, aiCount: 20, pct: 68 },
  { tag: '#PostgreSQL', count: 34, aiCount: 16, pct: 72 },
  { tag: '#Proctoring', count: 24, aiCount: 14, pct: 52 },
];

const RECENT_AI_JOBS = [
  {
    file: 'lec_07_rest_api_jwt.pdf',
    pages: '120 trang · 12 sơ đồ',
    result: '20 câu · Đã duyệt',
    status: 'approved' as const,
  },
  {
    file: 'lec_05_websocket_realtime.pptx',
    pages: '64 slide · 6 sơ đồ',
    result: '15 câu · Chờ duyệt',
    status: 'draft' as const,
  },
  {
    file: 'lec_03_prisma_postgresql.pdf',
    pages: '48 trang · 4 sơ đồ',
    result: '18 câu · Đã duyệt',
    status: 'approved' as const,
  },
];

export default function TeacherDashboardPage() {
  return (
    <TeacherShell
      title="Studio Giảng viên"
      subtitle="Điều phối phòng thi trực tiếp, sinh đề từ slide bài giảng và quản lý kho câu hỏi"
      actions={
        <Link
          href="/teacher/rooms/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E5A64] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#09444C]"
        >
          <Plus className="h-3.5 w-3.5" />
          Tạo phòng thi mới
        </Link>
      }
    >
      <div className="space-y-6">
        {/* TOP SIGNATURE WORKSPACE: Live Room Radar (7 cols) + AI Slide Quick-Drop (5 cols) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Live Room Radar */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#B8DFDF] bg-white p-6 shadow-sm lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#ECFDF3] px-3 py-1 font-mono text-[11px] font-bold text-[#15803D]">
                  <Radio className="h-3.5 w-3.5" />
                  PHÒNG THI ĐANG MỞ LIVE
                </span>
                <span className="rounded-lg border border-[#B8DFDF] bg-[#E6F4F4] px-3 py-1 font-mono text-xs font-bold text-[#0E5A64]">
                  PIN: 482 913
                </span>
              </div>

              <h2 className="mt-4 text-xl font-bold text-[#141D20]">
                Kiểm tra giữa kỳ — IT4409: Công nghệ Web &amp; REST API
              </h2>
              <p className="mt-1 text-xs text-[#64747A]">
                Lớp IT4409-01 · Thời lượng 15 phút · Còn lại{' '}
                <strong className="font-mono text-[#B45309]">08:14</strong>
              </p>

              {/* Live Completion Progress Bar */}
              <div className="mt-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#4A5A60]">
                    Tiến độ phòng thi (45 thí sinh)
                  </span>
                  <span className="font-mono text-[#0E5A64]">
                    32 đang làm · 10 đã nộp ·{' '}
                    <span className="text-[#C81E1E]">3 cảnh báo</span>
                  </span>
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                  <div className="bg-[#0E5A64]" style={{ width: '22%' }} />
                  <div className="bg-[#15803D]" style={{ width: '68%' }} />
                  <div className="bg-[#C81E1E]" style={{ width: '10%' }} />
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5 border-t border-[#E5E2DC] pt-5">
              <Link
                href="/teacher/rooms/1/monitor"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E5A64] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#09444C]"
              >
                <Activity className="h-4 w-4" />
                Mở Giám sát Realtime
              </Link>
              <Link
                href="/teacher/rooms/1/present"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-white px-4 py-2.5 text-xs font-semibold text-[#141D20] transition hover:bg-[#F7F6F2]"
              >
                <MonitorPlay className="h-4 w-4" />
                Chiếu PIN / QR
              </Link>
              <Link
                href="/teacher/rooms/1/results"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#B8DFDF] bg-[#E6F4F4] px-4 py-2.5 text-xs font-semibold text-[#0E5A64] transition hover:bg-[#D5ECEC]"
              >
                <BarChart3 className="h-4 w-4" />
                Xem Phổ điểm
              </Link>
            </div>
          </div>

          {/* AI Slide Quick-Drop Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#F5C9BC] bg-white p-6 shadow-sm lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C9BC] bg-[#FDF0EC] px-3 py-1 font-mono text-[11px] font-bold text-[#D95D39]">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI MULTIMODAL GENERATOR
                </span>
                <span className="font-mono text-xs font-semibold text-[#64747A]">
                  8/10 lượt hôm nay
                </span>
              </div>
              <h2 className="mt-4 text-lg font-bold text-[#141D20]">
                Sinh nhanh câu hỏi từ Slide bài giảng
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4A5A60]">
                Hỗ trợ PDF, DOCX, PPTX không giới hạn dung lượng. Trình duyệt tự
                tách chữ &amp; nén ảnh sơ đồ để AI sinh đề chuẩn xác.
              </p>

              <Link
                href="/teacher/ai-generate"
                className="mt-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D95D39]/50 bg-[#FDF0EC]/40 px-4 py-6 text-center transition hover:border-[#D95D39] hover:bg-[#FDF0EC]"
              >
                <FileUp className="h-6 w-6 text-[#D95D39]" />
                <span className="mt-2 text-xs font-bold text-[#141D20]">
                  Nhấn để chọn tài liệu &amp; cấu hình sinh đề
                </span>
                <span className="mt-0.5 font-mono text-[11px] text-[#64747A]">
                  Tiết kiệm ~70% thời gian soạn đề
                </span>
              </Link>
            </div>
          </div>
        </div>

        {/* BOTTOM SPLIT: Question Bank by Topic (6 cols) + Recent AI Sessions (6 cols) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Topic Breakdown */}
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm lg:col-span-6">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-[#0E5A64]" />
                <h2 className="text-base font-bold text-[#141D20]">
                  Kho câu hỏi theo chuyên đề (128 câu)
                </h2>
              </div>
              <Link
                href="/teacher/questions"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E5A64] hover:underline"
              >
                Mở ngân hàng
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-4">
              {TOPIC_BREAKDOWN.map((t) => (
                <div key={t.tag} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-[#0E5A64]">
                      {t.tag}
                    </span>
                    <span className="text-[#4A5A60]">
                      <strong className="font-mono text-[#141D20]">
                        {t.count} câu
                      </strong>{' '}
                      ({t.aiCount} từ AI)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                    <div
                      className="h-full rounded-full bg-[#0E5A64]"
                      style={{ width: `${t.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent AI Generation Jobs */}
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm lg:col-span-6">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#D95D39]" />
                <h2 className="text-base font-bold text-[#141D20]">
                  Phiên sinh câu hỏi AI gần đây
                </h2>
              </div>
              <Link
                href="/teacher/ai-generate"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#D95D39] hover:underline"
              >
                Tạo phiên mới
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-[#E5E2DC]">
              {RECENT_AI_JOBS.map((job) => (
                <div
                  key={job.file}
                  className="flex flex-col justify-between gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-[#141D20]">
                      {job.file}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64747A]">{job.pages}</p>
                  </div>
                  <span
                    className={`w-fit rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      job.status === 'approved'
                        ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]'
                        : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                    }`}
                  >
                    {job.result}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </TeacherShell>
  );
}

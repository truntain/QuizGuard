'use client';

import {
  ArrowRight,
  CheckCircle2,
  FileUp,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';

interface DraftQuestion {
  id: number;
  page: number;
  text: string;
  options: string[];
  correctIdx: number;
  selected: boolean;
}

const MOCK_DRAFTS: DraftQuestion[] = [
  {
    id: 1,
    page: 14,
    text: 'Trong kiến trúc RESTful API, mã trạng thái HTTP nào biểu thị yêu cầu tạo tài nguyên mới thành công?',
    options: ['200 OK', '201 Created', '204 No Content', '400 Bad Request'],
    correctIdx: 1,
    selected: true,
  },
  {
    id: 2,
    page: 22,
    text: 'Cơ chế nào giúp ngăn chặn tấn công Brute-force vào API đăng nhập và nhập mã PIN 6 số?',
    options: [
      'Rate Limiting (@nestjs/throttler)',
      'Tắt CORS trên trình duyệt',
      'Lưu mật khẩu dạng plain-text',
      'Xóa Refresh Token mỗi 1 giây',
    ],
    correctIdx: 0,
    selected: true,
  },
  {
    id: 3,
    page: 31,
    text: 'Tại sao đồng hồ đếm ngược trong phòng thi QuizGuard cần tính theo deadline từ Server thay vì giờ máy client?',
    options: [
      'Vì trình duyệt không hỗ trợ setInterval()',
      'Để tránh sinh viên tự chỉnh lùi đồng hồ máy tính nhằm kéo dài thời gian thi',
      'Để giảm dung lượng bộ nhớ RAM của trình duyệt',
      'Vì WebSocket không chạy khi đồng hồ client khác múi giờ',
    ],
    correctIdx: 1,
    selected: true,
  },
];

export default function AiGeneratePage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fileName, setFileName] = useState('lec_07_rest_api_jwt.pdf');
  const [questionCount, setQuestionCount] = useState(20);
  const [pageFrom, setPageFrom] = useState(10);
  const [pageTo, setPageTo] = useState(45);
  const [drafts, setDrafts] = useState<DraftQuestion[]>(MOCK_DRAFTS);
  const [savedNotice, setSavedNotice] = useState(false);

  const selectedCount = drafts.filter((d) => d.selected).length;

  const startDemoGenerate = () => {
    setStep(2);
    setTimeout(() => {
      setStep(3);
    }, 1200);
  };

  return (
    <DashboardShell
      title="Sinh câu hỏi bằng AI từ tài liệu"
      subtitle="Wizard 3 bước · Trích xuất cục bộ bằng Web Worker & AI đa phương thức (UI Demo chờ nối BE /api/ai/jobs)"
    >
      <div className="space-y-6">
        {/* Stepper */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-sm">
          {[
            { num: 1 as const, label: '1. Tải tài liệu & Cấu hình' },
            { num: 2 as const, label: '2. AI đang xử lý nền' },
            { num: 3 as const, label: '3. Duyệt & Lưu ngân hàng' },
          ].map((s, idx) => (
            <div key={s.num} className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(s.num)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  step === s.num
                    ? 'bg-[#4F46E5] text-white'
                    : step > s.num
                      ? 'border border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]'
                      : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                }`}
              >
                {s.label}
              </button>
              {idx < 2 && <span className="text-xs text-[#64748B]">→</span>}
            </div>
          ))}
        </div>

        {/* STEP 1 */}
        {step === 1 && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left 7 cols */}
            <div className="space-y-5 lg:col-span-7">
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#4F46E5]/60 bg-white px-6 py-10 text-center transition hover:border-[#4F46E5] hover:bg-[#EEF2FF]/30">
                <span className="rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-3 py-1 font-mono text-[11px] font-bold text-[#4F46E5]">
                  KHÔNG GIỚI HẠN DUNG LƯỢNG · XỬ LÝ CỤC BỘ
                </span>
                <FileUp className="mt-4 h-8 w-8 text-[#4F46E5]" />
                <p className="mt-3 text-base font-bold text-[#0F172A]">
                  Kéo thả file PDF, DOCX, PPTX vào đây
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Web Worker tách chữ &amp; nén ảnh sơ đồ ngay trên trình duyệt
                  — file gốc không đẩy lên server.
                </p>
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.docx,.pptx,.txt"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setFileName(f.name);
                  }}
                />
              </label>

              {/* Knowledge Package Preview */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
                <p className="text-sm font-bold text-[#0F172A]">
                  Gói tri thức đã trích xuất:{' '}
                  <span className="font-mono text-[#4F46E5]">{fileName}</span>
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { l: 'Số trang', v: '120', c: 'text-[#0F172A]' },
                    { l: 'Số từ', v: '18.400', c: 'text-[#0F172A]' },
                    { l: 'Ảnh sơ đồ', v: '12 ảnh', c: 'text-[#4F46E5]' },
                    { l: 'Ước tính Token', v: '~28.000', c: 'text-[#1E2B3B]' },
                  ].map((item) => (
                    <div
                      key={item.l}
                      className="rounded-xl bg-[#F8FAFC] p-3"
                    >
                      <p className="text-[11px] font-medium text-[#64748B]">
                        {item.l}
                      </p>
                      <p
                        className={`mt-1 font-mono text-lg font-bold ${item.c}`}
                      >
                        {item.v}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#334155]">
                  <span className="font-semibold">Khoảng trang chọn sinh:</span>
                  <input
                    type="number"
                    value={pageFrom}
                    onChange={(e) => setPageFrom(Number(e.target.value))}
                    className="w-20 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 font-mono text-xs"
                  />
                  <span>đến</span>
                  <input
                    type="number"
                    value={pageTo}
                    onChange={(e) => setPageTo(Number(e.target.value))}
                    className="w-20 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 font-mono text-xs"
                  />
                  <span className="font-mono text-[#64748B]">
                    (Đã lọc 45 ảnh logo/nền)
                  </span>
                </div>
              </div>
            </div>

            {/* Right 5 cols */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm lg:col-span-5">
              <h2 className="text-base font-bold text-[#0F172A]">
                Cấu hình sinh câu hỏi
              </h2>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    Số lượng câu hỏi (5 – 50)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={50}
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-sm focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    Mức độ khó
                  </label>
                  <select className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#4F46E5] focus:bg-white focus:outline-none">
                    <option>Trộn đều (30% Dễ · 50% TB · 20% Khó)</option>
                    <option>Dễ</option>
                    <option>Trung bình</option>
                    <option>Khó</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    Loại câu hỏi
                  </label>
                  <select className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#4F46E5] focus:bg-white focus:outline-none">
                    <option>Kết hợp 1 đáp án &amp; Nhiều đáp án</option>
                    <option>Chỉ 1 đáp án đúng</option>
                    <option>Nhiều đáp án đúng</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    Gắn thẻ (Tag) tự động
                  </label>
                  <input
                    type="text"
                    defaultValue="#IT4409 #REST-API #Chuong-7"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-xs focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={startDemoGenerate}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E2B3B] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0F172A]"
                >
                  <Sparkles className="h-4 w-4" />
                  Bắt đầu sinh {questionCount} câu hỏi bằng AI
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="mx-auto max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#1E2B3B]" />
            <h2 className="mt-4 text-lg font-bold text-[#0F172A]">
              AI đang xử lý gói tri thức (Đoạn 3/5 — 60%)
            </h2>
            <p className="mt-2 text-xs text-[#64748B]">
              Bạn có thể đóng tab này, hệ thống vẫn tiếp tục xử lý nền qua hàng
              đợi BullMQ và thông báo khi xong.
            </p>
            <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
              <div className="h-full w-3/5 rounded-full bg-[#1E2B3B]" />
            </div>
          </div>
        )}

        {/* STEP 3: Review Drafts */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-4 shadow-sm">
              <div className="text-sm font-bold text-[#0F172A]">
                Đã chọn{' '}
                <span className="font-mono text-[#4F46E5]">
                  {selectedCount}/{drafts.length}
                </span>{' '}
                câu hỏi nháp
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
                >
                  Tạo phiên khác
                </button>
                <button
                  type="button"
                  onClick={() => setSavedNotice(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Lưu {selectedCount} câu vào Ngân hàng
                </button>
              </div>
            </div>

            {savedNotice && (
              <div className="flex items-center justify-between rounded-xl border border-[#BBF7D0] bg-[#ECFDF3] px-4 py-3 text-xs font-semibold text-[#15803D]">
                <span>
                  Đã lưu mô phỏng {selectedCount} câu hỏi vào Ngân hàng!
                </span>
                <Link href="/teacher/questions" className="underline">
                  Xem Ngân hàng câu hỏi →
                </Link>
              </div>
            )}

            <div className="space-y-4">
              {drafts.map((d) => (
                <div
                  key={d.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[#4F46E5]">
                      <input
                        type="checkbox"
                        checked={d.selected}
                        onChange={() =>
                          setDrafts((prev) =>
                            prev.map((x) =>
                              x.id === d.id
                                ? { ...x, selected: !x.selected }
                                : x,
                            ),
                          )
                        }
                        className="h-4 w-4 accent-[#4F46E5]"
                      />
                      <span className="rounded-full border border-[#FCD34D] bg-[#FFFBEB] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#1E2B3B]">
                        Trang {d.page}
                      </span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Sinh lại
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDrafts((prev) => prev.filter((x) => x.id !== d.id))
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-medium text-[#C81E1E]"
                      >
                        <Trash2 className="h-3 w-3" />
                        Bỏ qua
                      </button>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {d.text}
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {d.options.map((opt, i) => (
                      <div
                        key={opt}
                        className={`rounded-xl border px-3.5 py-2 text-xs ${
                          i === d.correctIdx
                            ? 'border-[#4F46E5] bg-[#EEF2FF] font-semibold text-[#4F46E5]'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        <span className="mr-2 font-mono font-bold">
                          {String.fromCharCode(65 + i)}.
                        </span>
                        {opt}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

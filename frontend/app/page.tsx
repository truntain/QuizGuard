import {
  ArrowUp,
  BarChart3,
  Check,
  ChevronsRight,
  CloudCheck,
  FileText,
  KeyRound,
  Lock,
  MonitorCheck,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { HeroMockup } from '@/components/landing/HeroMockup';
import { LandingNavbar } from '@/components/landing/Navbar';
import { SubjectTabs } from '@/components/landing/SubjectTabs';

export default function HomePage() {
  return (
    <div id="top" className="min-h-screen flex flex-col bg-white text-slate-900">
      <LandingNavbar />

      {/* 1. HERO SECTION — Warm Cream + Curved Navy/Amber Accent (Exam.net Page 1) */}
      <section className="relative overflow-hidden bg-[#FFFBF5]">
        {/* Curved Navy & Amber Wave Accent Top-Right */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="w-full h-24 sm:h-36 lg:h-44 block -mt-px"
        >
          <path
            d="M0,0 L1440,0 L1440,210 C1120,40 620,10 0,24 Z"
            fill="#F7B764"
          />
          <path
            d="M0,0 L1440,0 L1440,175 C1130,20 620,0 0,10 Z"
            fill="#1E2B3B"
          />
        </svg>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-bold text-amber-900">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Thi trực tuyến thông minh &amp; Chống gian lận realtime
              </div>
              <h1 className="text-5xl sm:text-6xl font-extrabold text-[#1E2B3B] leading-[1.1] tracking-tight">
                Đơn giản và
                <br />
                <span className="text-indigo-600 underline decoration-[#F7B764] decoration-4 underline-offset-8">
                  An toàn
                </span>
              </h1>
              <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-lg">
                Dễ sử dụng và đáng tin cậy, <strong className="text-[#1E2B3B]">QuizGuard</strong> giúp
                giảng viên tạo đề trắc nghiệm tự động bằng AI từ tài liệu bài
                giảng và tổ chức phòng thi giám sát chống gian lận thời gian
                thực.
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 pt-2">
                <Link
                  href="/teacher"
                  className="inline-flex items-center justify-center rounded-full bg-[#1E2B3B] hover:bg-slate-800 text-white font-bold px-8 py-3.5 text-sm shadow-md transition"
                >
                  Vào trang Giảng viên
                </Link>
                <Link
                  href="/join"
                  className="inline-flex items-center justify-center rounded-full border-2 border-[#1E2B3B]/25 hover:border-[#1E2B3B] bg-white text-[#1E2B3B] font-bold px-8 py-3.5 text-sm shadow-sm transition"
                >
                  Nhập mã PIN vào thi
                </Link>
              </div>

              <p className="text-xs text-slate-500 pt-1">
                Không cần cài phần mềm phụ trợ · Hoạt động trực tiếp trên Chrome,
                Edge &amp; Firefox.
              </p>

              {/* Trust Badges Row */}
              <div className="flex flex-wrap items-center gap-6 pt-3 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  IT4409 · SOICT – HUST
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-amber-500" />
                  Không dùng Webcam · Bảo vệ quyền riêng tư
                </span>
              </div>
            </div>

            {/* Right Overlapping UI Mockup */}
            <div className="lg:col-span-6">
              <HeroMockup />
            </div>
          </div>
        </div>
      </section>

      {/* 2. 5-FEATURE GRID (Exam.net Page 2–3: 3 top + 2 bottom centered) */}
      <section id="tinh-nang" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-[#1E2B3B] tracking-tight leading-snug">
              Mọi thứ bạn cần để tạo và tổ chức
              <br className="hidden sm:inline" /> kỳ thi trực tuyến trọn vẹn &amp;
              minh bạch.
            </h2>
            <p className="text-slate-600 mt-4 text-base">
              QuizGuard đơn giản hóa toàn bộ quy trình từ soạn đề, mở phòng thi
              đến giám sát và chấm điểm — không phức tạp kỹ thuật.
            </p>
          </div>

          {/* Row 1: 3 features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 text-center">
            <div className="space-y-3 px-2">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                <strong className="text-slate-900">
                  Tạo đề trong vài phút
                </strong>{' '}
                bằng cách tải slide PDF, Word, PPTX để AI tự động trích xuất câu
                hỏi kèm hình ảnh sơ đồ.
              </p>
            </div>

            <div className="space-y-3 px-2">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <KeyRound className="w-6 h-6" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                <strong className="text-slate-900">
                  Phòng thi mã PIN 6 chữ số &amp; QR code
                </strong>{' '}
                — sinh viên vào phòng nhanh chóng, đề thi được xáo trộn riêng
                theo từng thí sinh.
              </p>
            </div>

            <div className="space-y-3 px-2">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                <strong className="text-slate-900">Ngăn chặn gian lận</strong>{' '}
                với chế độ bắt buộc Toàn màn hình, phát hiện chuyển tab, mất
                focus và chặn copy/paste.
              </p>
            </div>
          </div>

          {/* Row 2: 2 features centered */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 max-w-3xl mx-auto mt-12 text-center">
            <div className="space-y-3 px-2">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <CloudCheck className="w-6 h-6" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                <strong className="text-slate-900">
                  Tự động lưu &amp; Đồng hồ Server
                </strong>{' '}
                — không bao giờ mất bài khi F5 hay rớt mạng tạm thời, tự động
                nộp bài chính xác khi hết giờ.
              </p>
            </div>

            <div className="space-y-3 px-2">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <BarChart3 className="w-6 h-6" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                <strong className="text-slate-900">
                  Chấm điểm tự động &amp; Phổ điểm tức thì
                </strong>{' '}
                — thống kê điểm trung bình, độ khó từng câu hỏi và xuất bảng
                điểm Excel trong 1 click.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-4 mt-14">
            <a
              href="#tai-sao"
              className="rounded-full border border-slate-300 hover:border-slate-500 px-6 py-3 text-sm font-semibold text-slate-800 transition"
            >
              Tìm hiểu thêm tính năng
            </a>
            <Link
              href="/teacher/rooms/new"
              className="inline-flex items-center gap-2 rounded-full bg-[#1E2B3B] hover:bg-slate-800 text-white px-6 py-3 text-sm font-semibold transition"
            >
              <Play className="w-4 h-4" />
              Tạo phòng thi đầu tiên
            </Link>
          </div>
        </div>
      </section>

      {/* 3. METRICS BAND (Exam.net Page 3 — 3 columns with warm amber dividers) */}
      <section className="bg-slate-50 py-16 px-4 sm:px-6 lg:px-8 border-y border-slate-200/70">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1E2B3B] mb-12">
            Hiệu quả vượt trội cho giảng dạy &amp; đánh giá trực tuyến
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-amber-300/80">
            <div className="py-6 md:py-2 px-6">
              <div className="text-4xl font-extrabold text-[#1E2B3B]">
                ≥ 70%
              </div>
              <p className="text-sm text-slate-600 mt-2">
                Tiết kiệm thời gian soạn đề nhờ AI
              </p>
            </div>

            <div className="py-6 md:py-2 px-6">
              <div className="text-4xl font-extrabold text-[#1E2B3B]">100%</div>
              <p className="text-sm text-slate-600 mt-2">
                Phát hiện chuyển tab &amp; thoát Fullscreen
              </p>
            </div>

            <div className="py-6 md:py-2 px-6">
              <div className="text-4xl font-extrabold text-[#1E2B3B]">
                &lt; 2 giây
              </div>
              <p className="text-sm text-slate-600 mt-2">
                Cảnh báo vi phạm realtime tới giám thị
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. WHY CHOOSE QUIZGUARD — 4 Alternating Zig-Zag Showcases (Exam.net Pages 4–6) */}
      <section id="tai-sao" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-6xl mx-auto space-y-24">
          <h2 className="text-3xl sm:text-4xl font-bold text-center text-[#1E2B3B]">
            Tại sao chọn QuizGuard?
          </h2>

          {/* Zig-Zag 1: AI & Question Bank */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <span className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    AI đã sinh 20 câu hỏi từ lec_7-web_api.pdf
                  </span>
                  <span className="text-[11px] bg-emerald-100 text-emerald-700 font-semibold px-2.5 py-0.5 rounded-full">
                    Đã duyệt 18/20
                  </span>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-indigo-600">
                      Câu 1 · Trang 14
                    </span>
                    <span className="bg-slate-100 px-2 py-0.5 rounded">
                      Độ khó: Trung bình
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-800">
                    Phương thức nào của Response trong Fetch API dùng để đọc dữ
                    liệu JSON?
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-800 px-3 py-1.5 font-medium">
                      ✓ A. response.json()
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200 text-slate-600 px-3 py-1.5">
                      B. response.parseJSON()
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <h3 className="text-2xl font-bold text-[#1E2B3B]">
                Tiết kiệm thời gian soạn đề với AI &amp; Ngân hàng câu hỏi
              </h3>
              <ul className="space-y-3.5 text-sm sm:text-base text-slate-600">
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">
                      Sinh câu hỏi tự động từ tài liệu:
                    </strong>{' '}
                    Xử lý file slide dung lượng lớn ngay tại trình duyệt, giữ
                    trọn sơ đồ &amp; biểu đồ quan trọng.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">
                      Chấm điểm tự động thang 10:
                    </strong>{' '}
                    Hỗ trợ cả câu 1 đáp án lẫn nhiều đáp án đúng, trả kết quả
                    ngay sau khi nộp.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">
                      Ngân hàng câu hỏi cá nhân:
                    </strong>{' '}
                    Gắn tag, phân loại độ khó và tái sử dụng nhanh cho nhiều học
                    kỳ.
                  </span>
                </li>
              </ul>
            </div>
          </div>

          {/* Zig-Zag 2: Anti-cheating (Text left with amber border, Mockup right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-4 order-2 lg:order-1">
              <h3 className="text-2xl font-bold text-[#1E2B3B]">
                Ngăn chặn gian lận hiệu quả với 3 chế độ bảo vệ linh hoạt
              </h3>
              <div className="border-l-2 border-amber-400 pl-5 text-sm sm:text-base text-slate-600 leading-relaxed">
                QuizGuard giám sát liên tục hành vi trình duyệt (chuyển tab, mất
                focus, thoát toàn màn hình, copy/paste, phím tắt F12). Giảng
                viên chủ động cấu hình ngưỡng vi phạm và chọn hành động khi vượt
                ngưỡng: <strong>Ghi log cảnh báo</strong>,{' '}
                <strong>Khóa bài chờ giám thị</strong> hoặc{' '}
                <strong>Tự động nộp bài ngay</strong>.
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2">
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="bg-white rounded-xl border border-red-200 p-5 space-y-3 shadow-sm">
                  <div className="flex items-center gap-2.5 text-red-600 font-bold text-sm">
                    <Lock className="w-5 h-5" />
                    Cảnh báo vi phạm quy chế (2 / 3 lần)
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Hệ thống phát hiện bạn vừa <strong>rời khỏi tab thi</strong>{' '}
                    trong 8 giây. Sự kiện đã được ghi nhận vào lịch sử giám sát
                    của giảng viên.
                  </p>
                  <div className="pt-1">
                    <span className="inline-flex items-center rounded-xl bg-indigo-600 text-white text-xs font-semibold px-4 py-2">
                      Quay lại Toàn màn hình &amp; Tiếp tục làm bài
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Zig-Zag 3: PIN Entry (Mockup left, Text right with amber border) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-8 shadow-sm flex justify-center">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 w-full max-w-xs text-center space-y-4 shadow-sm">
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1E2B3B]">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    QuizGuard
                  </div>
                  <div className="text-xs text-slate-500">
                    Nhập mã PIN 6 chữ số do giảng viên cung cấp
                  </div>
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 py-3 font-mono text-2xl font-bold tracking-[0.3em] text-indigo-700">
                    482913
                  </div>
                  <div className="rounded-full bg-[#1E2B3B] text-white text-xs font-semibold py-2.5">
                    Vào phòng chờ
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <h3 className="text-2xl font-bold text-[#1E2B3B]">
                Vào phòng thi trong 5 giây bằng mã PIN &amp; QR Code
              </h3>
              <div className="border-l-2 border-amber-400 pl-5 text-sm sm:text-base text-slate-600 leading-relaxed">
                Giảng viên chiếu mã PIN 6 chữ số và mã QR cỡ lớn lên máy chiếu
                giảng đường. Sinh viên quét QR hoặc gõ mã PIN trực tiếp ngay
                trên thanh điều hướng là vào thẳng phòng chờ đọc nội quy và bắt
                đầu làm bài.
              </div>
            </div>
          </div>

          {/* Zig-Zag 4: Realtime Monitoring (Text left with amber border, Mockup right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-4 order-2 lg:order-1">
              <h3 className="text-2xl font-bold text-[#1E2B3B]">
                Giám sát toàn bộ phòng thi theo thời gian thực
              </h3>
              <div className="border-l-2 border-amber-400 pl-5 text-sm sm:text-base text-slate-600 leading-relaxed">
                Theo dõi trực tiếp tiến độ số câu đã làm, trạng thái kết nối và
                mọi cảnh báo vi phạm của từng sinh viên qua Socket.IO. Giảng
                viên có thể <strong>xem timeline vi phạm chi tiết</strong>,{' '}
                <strong>mở khóa bài</strong>, <strong>cộng thêm giờ</strong>{' '}
                hoặc <strong>buộc nộp bài</strong> mà không làm gián đoạn cả
                lớp.
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2">
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <MonitorCheck className="w-4 h-4 text-emerald-600" />
                    Dashboard Giám sát trực tiếp
                  </span>
                  <span className="text-emerald-600">● Live</span>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                  <div className="flex items-center justify-between px-4 py-2.5">
                    <span className="font-medium text-slate-800">
                      Trần Thị Mai · 20235001
                    </span>
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
                      16/20 · 0 vi phạm
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-2.5 bg-red-50/60">
                    <span className="font-medium text-slate-800">
                      Lê Hoàng Nam · 20235002
                    </span>
                    <span className="text-red-700 bg-red-100 px-2 py-0.5 rounded-full font-semibold">
                      Bị khóa · 3/3 vi phạm
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. INTERACTIVE SUBJECTS / USE-CASES (Exam.net Pages 7–8) */}
      <SubjectTabs />

      {/* 6. QUICK START SECTION (Exam.net Page 11) */}
      <section id="bat-dau" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h2 className="text-3xl font-bold text-[#1E2B3B] leading-snug">
                Tạo và tổ chức bài thi đầu tiên
                <br />
                chỉ trong vòng 5 phút
              </h2>
              <ul className="space-y-3.5 text-sm sm:text-base text-slate-600">
                {[
                  'Tải lên slide bài giảng PDF/DOCX hoặc chọn từ ngân hàng câu hỏi có sẵn',
                  'Cấu hình thời lượng, xáo trộn đề và ngưỡng chống gian lận trong 1 màn hình',
                  'Chiếu mã PIN 6 số & QR code — sinh viên vào thi ngay trên trình duyệt',
                  'Nhận bảng điểm, biểu đồ phổ điểm và file Excel ngay khi đóng phòng',
                ].map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <ChevronsRight className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 grid grid-cols-2 gap-4">
                {[
                  { title: '1. Upload Tài liệu', desc: 'PDF · DOCX · PPTX' },
                  { title: '2. AI Sinh câu hỏi', desc: 'Duyệt & sửa trực tiếp' },
                  { title: '3. Mở phòng PIN', desc: 'Chiếu PIN 6 số & QR' },
                  { title: '4. Giám sát & Điểm', desc: 'Realtime + Phổ điểm' },
                ].map((card, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border p-4 bg-white transition ${
                      idx === 1
                        ? 'border-amber-300 shadow-md ring-2 ring-amber-100'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="text-sm font-bold text-[#1E2B3B]">
                      {card.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {card.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="text-center mt-14 space-y-3">
            <Link
              href="/teacher/rooms/new"
              className="inline-flex items-center justify-center rounded-full bg-[#1E2B3B] hover:bg-slate-800 text-white font-semibold px-9 py-3.5 text-sm shadow-sm transition"
            >
              Bắt đầu tạo phòng thi ngay
            </Link>
            <p className="text-xs text-slate-500">
              Miễn phí sử dụng cho giảng viên &amp; sinh viên · Không cần cài
              đặt phần mềm.
            </p>
          </div>
        </div>
      </section>

      {/* 7. DARK NAVY FOOTER (Exam.net Pages 13–14) */}
      <footer className="bg-[#223041] text-slate-300 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 text-sm">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 text-white">
                <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                </span>
                <span className="text-lg font-bold">QuizGuard</span>
              </div>
              <div className="flex flex-col gap-2 text-slate-300">
                <Link href="/teacher/rooms" className="hover:text-white">
                  Đăng nhập Giảng viên
                </Link>
                <Link href="/join" className="hover:text-white">
                  Nhập mã PIN phòng thi
                </Link>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-white font-semibold border-b border-white/15 pb-2">
                Tính năng chính
              </h4>
              <ul className="space-y-2 text-slate-300">
                <li>
                  <a href="#tinh-nang" className="hover:text-white">
                    Sinh đề thi bằng AI
                  </a>
                </li>
                <li>
                  <a href="#tai-sao" className="hover:text-white">
                    Giám sát chống gian lận
                  </a>
                </li>
                <li>
                  <a href="#tai-sao" className="hover:text-white">
                    Phòng thi mã PIN &amp; QR
                  </a>
                </li>
                <li>
                  <a href="#hoc-phan" className="hover:text-white">
                    Phổ điểm &amp; Xuất Excel
                  </a>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-white font-semibold border-b border-white/15 pb-2">
                Truy cập nhanh
              </h4>
              <ul className="space-y-2 text-slate-300">
                <li>
                  <Link href="/teacher/rooms" className="hover:text-white">
                    Quản lý phòng thi
                  </Link>
                </li>
                <li>
                  <Link href="/teacher/rooms/new" className="hover:text-white">
                    Tạo phòng thi mới
                  </Link>
                </li>
                <li>
                  <Link href="/join" className="hover:text-white">
                    Trang vào thi Sinh viên
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-white font-semibold border-b border-white/15 pb-2">
                Thông tin đề tài
              </h4>
              <p className="text-slate-300 leading-relaxed">
                Đề tài môn học <strong>IT4409</strong> – Công nghệ Web và Dịch
                vụ trực tuyến.
                <br />
                Trường CNTT &amp; TT (SOICT) – Đại học Bách khoa Hà Nội.
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 bg-[#1B2635]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between text-xs text-slate-400">
            <span>Copyright © 2026 – QuizGuard (SOICT – HUST)</span>
            <a
              href="#top"
              title="Lên đầu trang"
              className="w-8 h-8 rounded-full border border-white/25 hover:border-white text-slate-300 hover:text-white flex items-center justify-center transition"
            >
              <ArrowUp className="w-4 h-4" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

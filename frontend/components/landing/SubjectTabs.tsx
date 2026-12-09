'use client';

import {
  ArrowUpRight,
  BookOpen,
  ChevronsRight,
  Code2,
  Database,
  Globe,
  GraduationCap,
  Network,
  Timer,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

interface SubjectItem {
  id: string;
  label: string;
  icon: typeof Code2;
  author: string;
  role: string;
  quote: string;
  highlights: string[];
}

const SUBJECTS: SubjectItem[] = [
  {
    id: 'web',
    label: 'Công nghệ Web',
    icon: Globe,
    author: 'TS. Nguyễn Văn Hùng',
    role: 'Giảng viên IT4409 · SOICT – ĐHBK Hà Nội',
    quote:
      'Tôi chỉ cần tải slide PDF bài giảng Web API lên, sau chưa đầy 1 phút QuizGuard đã sinh sẵn 20 câu trắc nghiệm kèm sơ đồ luồng HTTP. Cả lớp 120 sinh viên nhập mã PIN thi 15 phút rất trật tự và có ngay phổ điểm cuối giờ.',
    highlights: [
      'AI đọc hiểu trực tiếp slide PDF/DOCX/PPTX kể cả hình ảnh sơ đồ kiến trúc',
      'Hỗ trợ câu hỏi 1 đáp án và nhiều đáp án đúng (chọn tất cả phát biểu đúng)',
      'Xáo trộn thứ tự câu hỏi và đáp án theo mã seed riêng cho từng sinh viên',
      'Chặn sao chép câu hỏi và phát hiện chuyển tab tra cứu ngay tức thì',
      'Đồng hồ đồng bộ giờ server, F5 hay rớt mạng Wi-Fi không mất bài làm',
    ],
  },
  {
    id: 'db',
    label: 'Cơ sở dữ liệu',
    icon: Database,
    author: 'ThS. Phạm Minh Tuấn',
    role: 'Giảng viên Hệ quản trị CSDL',
    quote:
      'Điểm tôi đánh giá cao nhất là hệ thống giữ nguyên hình ảnh sơ đồ ERD và bảng quan hệ khi AI tạo câu hỏi. Sinh viên nhìn trực tiếp sơ đồ trên màn hình thi để trả lời thay vì chỉ đọc chữ thuần.',
    highlights: [
      'Tự động lọc bỏ logo/ảnh nền và nén gọn ảnh sơ đồ ERD trước khi gửi AI',
      'Đính kèm hình ảnh trực tiếp vào từng câu hỏi trong ngân hàng đề',
      'Chấm điểm tự động quy đổi thang 10 và phân tích câu nhiều sinh viên sai nhất',
      'Xuất bảng điểm kèm cột số lần vi phạm ra file Excel chỉ với 1 click',
    ],
  },
  {
    id: 'network',
    label: 'Mạng máy tính',
    icon: Network,
    author: 'PGS. Lê Quang Hải',
    role: 'Bộ môn Truyền thông & Mạng máy tính',
    quote:
      'Với các lớp đại trà hơn 150 sinh viên, màn hình chiếu mã PIN và QR code giúp cả lớp vào phòng thi trong chưa đầy 1 phút. Dashboard giám sát realtime hiển thị rõ ai đang mất kết nối hay rời toàn màn hình.',
    highlights: [
      'Màn hình chiếu mã PIN 6 chữ số cỡ lớn kèm QR code cho giảng đường đông',
      'Giới hạn chỉ sinh viên thuộc lớp học phần mới được tham gia phòng thi',
      'Giảng viên có thể cộng thêm giờ hoặc mở khóa bài cho từng cá nhân ngay khi đang thi',
      'Tự động thu bài và chấm điểm bằng bộ lập lịch server khi hết giờ',
    ],
  },
  {
    id: 'programming',
    label: 'Lập trình & Thuật toán',
    icon: Code2,
    author: 'TS. Trần Quốc Bảo',
    role: 'Giảng viên Cấu trúc dữ liệu & Giải thuật',
    quote:
      'Đề thi giữa kỳ được tạo nhanh từ ngân hàng câu hỏi theo ma trận độ khó Dễ – Trung bình – Khó. Khi tạo phòng thi, đề được đóng băng snapshot nên sửa ngân hàng không ảnh hưởng kết quả các lớp cũ.',
    highlights: [
      'Tạo đề ngẫu nhiên theo ma trận Chủ đề × Độ khó × Số câu',
      'Cơ chế Snapshot đề thi đảm bảo toàn vẹn lịch sử chấm điểm',
      'Chặn phím tắt F12, Ctrl+C/V/U và ghi log thời lượng rời trang',
      'Hỗ trợ cấu hình 3 mức xử lý vi phạm: Ghi log · Khóa bài · Tự nộp bài',
    ],
  },
  {
    id: 'quiz15',
    label: 'Kiểm tra 15 phút',
    icon: Timer,
    author: 'ThS. Vũ Thị Lan Anh',
    role: 'Giảng viên Khoa học Máy tính',
    quote:
      'Mỗi 2 tuần tôi tổ chức 1 bài quiz nhanh 15 phút để điểm danh và nắm mức độ hiểu bài. Không còn phải gõ tay đề hay tổng hợp Excel thủ công như trước.',
    highlights: [
      'Tạo phòng thi & mở ngay trong 30 giây từ ngân hàng câu hỏi có sẵn',
      'Công bố điểm ngay sau khi nộp bài kèm giải thích chi tiết từng câu',
      'Biểu đồ Histogram phổ điểm 0–10 giúp đánh giá nhanh mặt bằng lớp',
      'Lưu toàn bộ lịch sử bài thi và bằng chứng vi phạm minh bạch',
    ],
  },
  {
    id: 'university',
    label: 'Thi giữa kỳ / Cuối kỳ',
    icon: GraduationCap,
    author: 'Ban Khảo thí Bộ môn',
    role: 'Đào tạo Đại học Chính quy',
    quote:
      'QuizGuard giải quyết trọn vẹn bài toán minh bạch khi thi trực tuyến: không bao giờ gửi đáp án xuống trình duyệt, mọi vi phạm đều có timestamp làm căn cứ xử lý khiếu nại.',
    highlights: [
      'Bảo mật tuyệt đối: API không bao giờ trả trường đáp án đúng khi đang thi',
      'Chống dò mã PIN 6 số với cơ chế giới hạn tốc độ 5 lần/phút',
      'Phân quyền chặt chẽ 3 vai trò: Sinh viên · Giảng viên (Admin duyệt) · Quản trị viên',
      'Không thu thập webcam/micro, đảm bảo quyền riêng tư cho sinh viên',
    ],
  },
];

export function SubjectTabs() {
  const [activeId, setActiveId] = useState<string>(SUBJECTS[0].id);
  const active = SUBJECTS.find((s) => s.id === activeId) ?? SUBJECTS[0];

  return (
    <section id="hoc-phan" className="bg-slate-50/80 py-20 px-4 sm:px-6 lg:px-8 border-y border-slate-200/70">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
            Phù hợp cho mọi học phần &amp; hình thức đánh giá
          </h2>
          <p className="text-slate-600 mt-3 text-base">
            Chọn học phần hoặc kịch bản kiểm tra để xem cách QuizGuard hỗ trợ
            giảng viên và sinh viên.
          </p>
        </div>

        {/* Pill Tabs */}
        <div className="flex flex-wrap justify-center gap-2.5 mb-12">
          {SUBJECTS.map((item) => {
            const Icon = item.icon;
            const isSelected = item.id === active.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition border ${
                  isSelected
                    ? 'bg-white border-indigo-600 text-indigo-700 ring-2 ring-indigo-100 shadow-sm'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Active Subject Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Testimonial Card */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-lg p-7 space-y-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {active.author}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">{active.role}</p>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              &ldquo;{active.quote}&rdquo;
            </p>
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <Link
                href="/teacher/rooms/new"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <BookOpen className="w-4 h-4" />
                Tạo phòng thi thử cho học phần này
              </Link>
              <ArrowUpRight className="w-4 h-4 text-indigo-600" />
            </div>
          </div>

          {/* Right Highlight List with Amber Chevrons (Exam.net Page 8 style) */}
          <div className="lg:col-span-7 space-y-4 lg:pt-2">
            {active.highlights.map((text, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <ChevronsRight className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-base text-slate-700 leading-relaxed">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom CTA pair */}
        <div className="flex flex-wrap justify-center gap-4 mt-14">
          <Link
            href="/teacher/rooms"
            className="rounded-full bg-[#1E2B3B] hover:bg-slate-800 text-white font-semibold px-7 py-3 text-sm transition"
          >
            Trải nghiệm ngay
          </Link>
          <Link
            href="/join"
            className="rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold px-7 py-3 text-sm transition"
          >
            Vào thi thử bằng PIN
          </Link>
        </div>
      </div>
    </section>
  );
}

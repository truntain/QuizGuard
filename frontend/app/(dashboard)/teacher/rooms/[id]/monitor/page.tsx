'use client';

import {
  AlertTriangle,
  Clock,
  LockOpen,
  Megaphone,
  OctagonX,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useState } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';

interface StudentRow {
  id: number;
  name: string;
  mssv: string;
  status: 'in_progress' | 'locked' | 'disconnected' | 'submitted';
  progress: string;
  violations: number;
  maxViolations: number;
  lastViolation: string;
  logs: { ts: string; event: string; detail: string; level: 'high' | 'med' }[];
}

const INITIAL_STUDENTS: StudentRow[] = [
  {
    id: 1,
    name: 'Trần Thị Mai',
    mssv: '20235001',
    status: 'in_progress',
    progress: '14 / 20',
    violations: 0,
    maxViolations: 3,
    lastViolation: '—',
    logs: [],
  },
  {
    id: 2,
    name: 'Lê Hoàng Nam',
    mssv: '20235002',
    status: 'locked',
    progress: '08 / 20',
    violations: 3,
    maxViolations: 3,
    lastViolation: 'Chuyển tab 14s',
    logs: [
      {
        ts: '14:05:12',
        event: 'TAB_HIDDEN · Rời trang 14s',
        detail: 'Câu #8 · Nghiêm trọng',
        level: 'high',
      },
      {
        ts: '14:03:40',
        event: 'EXIT_FULLSCREEN · Thoát toàn màn hình',
        detail: 'Câu #6 · Trung bình',
        level: 'med',
      },
      {
        ts: '14:01:18',
        event: 'COPY_BLOCKED · Nhấn Ctrl+C',
        detail: 'Câu #3 · Cảnh báo',
        level: 'med',
      },
    ],
  },
  {
    id: 3,
    name: 'Phạm Minh Đức',
    mssv: '20235015',
    status: 'disconnected',
    progress: '11 / 20',
    violations: 1,
    maxViolations: 3,
    lastViolation: 'Mất focus 4s',
    logs: [
      {
        ts: '14:02:05',
        event: 'WINDOW_BLUR · Mất focus 4s',
        detail: 'Câu #5 · Cảnh báo',
        level: 'med',
      },
    ],
  },
  {
    id: 4,
    name: 'Nguyễn Thu Hà',
    mssv: '20235022',
    status: 'submitted',
    progress: '20 / 20',
    violations: 0,
    maxViolations: 3,
    lastViolation: '—',
    logs: [],
  },
  {
    id: 5,
    name: 'Đỗ Quang Huy',
    mssv: '20235039',
    status: 'in_progress',
    progress: '16 / 20',
    violations: 2,
    maxViolations: 3,
    lastViolation: 'Thoát Fullscreen',
    logs: [
      {
        ts: '14:04:10',
        event: 'EXIT_FULLSCREEN · Thoát toàn màn hình',
        detail: 'Câu #11 · Trung bình',
        level: 'med',
      },
      {
        ts: '14:00:52',
        event: 'TAB_HIDDEN · Rời trang 5s',
        detail: 'Câu #2 · Cảnh báo',
        level: 'med',
      },
    ],
  },
];

const STATUS_STYLE = {
  in_progress: {
    label: 'Đang làm',
    cls: 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]',
  },
  locked: {
    label: 'Bị khóa',
    cls: 'border-[#FECACA] bg-[#FEF2F2] text-[#C81E1E]',
  },
  disconnected: {
    label: 'Mất kết nối',
    cls: 'border-[#CBD5E1] bg-[#F1F5F9] text-[#475569]',
  },
  submitted: {
    label: 'Đã nộp',
    cls: 'border-[#B8DFDF] bg-[#E6F4F4] text-[#0E5A64]',
  },
};

export default function MonitorRoomPage() {
  const [students, setStudents] = useState<StudentRow[]>(INITIAL_STUDENTS);
  const [selectedId, setSelectedId] = useState<number>(2);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const selected = students.find((s) => s.id === selectedId) ?? students[0];
  const filtered = students.filter(
    (s) =>
      !search.trim() ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.mssv.includes(search),
  );

  const handleUnlock = (id: number) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: 'in_progress' } : s)),
    );
    setNotice('Đã mở khóa bài thi cho thí sinh tiếp tục làm bài.');
  };

  const handleForceSubmit = (id: number) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: 'submitted' } : s)),
    );
    setNotice('Đã buộc nộp bài và ghi nhận kết quả thí sinh.');
  };

  return (
    <DashboardShell
      title="Giám sát Realtime · Kiểm tra giữa kỳ IT4409"
      subtitle="PIN: 482 913 · Socket.IO Đã kết nối · Còn lại 08:14 (UI Demo chờ nối ProctorGateway)"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setNotice('Đã cộng thêm +10 phút cho cả phòng thi.')}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-white px-3 py-2 text-xs font-semibold text-[#141D20] hover:bg-[#F7F6F2]"
          >
            <Clock className="h-3.5 w-3.5" />
            +10 phút
          </button>
          <button
            type="button"
            onClick={() => setNotice('Đã gửi thông báo nhắc nhở tới toàn lớp.')}
            className="inline-flex items-center gap-1 rounded-xl border border-[#B8DFDF] bg-[#E6F4F4] px-3 py-2 text-xs font-semibold text-[#0E5A64] hover:bg-[#D5ECEC]"
          >
            <Megaphone className="h-3.5 w-3.5" />
            Nhắc cả lớp
          </button>
          <button
            type="button"
            onClick={() => setNotice('Đã đóng phòng thi sớm.')}
            className="inline-flex items-center gap-1 rounded-xl bg-[#C81E1E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#991B1B]"
          >
            <OctagonX className="h-3.5 w-3.5" />
            Đóng phòng
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Monitor Table (8 cols) */}
        <div className="space-y-5 xl:col-span-8">
          {/* Realtime Violation Toast */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#C81E1E]">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              CẢNH BÁO REALTIME: Lê Hoàng Nam (20235002) vừa chuyển tab 14 giây
              — Đạt ngưỡng 3/3 (Đã khóa bài)
            </span>
            <span className="shrink-0 font-mono text-[11px]">Vừa xong</span>
          </div>

          {notice && (
            <div className="rounded-xl border border-[#B8DFDF] bg-[#E6F4F4] px-4 py-2.5 text-xs font-semibold text-[#0E5A64]">
              {notice}
            </div>
          )}

          {/* 4 KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { l: 'Tổng thí sinh', v: '45', c: 'text-[#141D20]' },
              { l: 'Đang làm bài', v: '32', c: 'text-[#15803D]' },
              { l: 'Đã nộp bài', v: '10', c: 'text-[#0E5A64]' },
              { l: 'Có vi phạm (>0)', v: '3', c: 'text-[#C81E1E]' },
            ].map((k) => (
              <div
                key={k.l}
                className="rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-sm"
              >
                <p className="text-xs font-medium text-[#64747A]">{k.l}</p>
                <p className={`mt-1 font-mono text-2xl font-bold ${k.c}`}>
                  {k.v}
                </p>
              </div>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64747A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên sinh viên hoặc MSSV..."
              className="w-full rounded-xl border border-[#E5E2DC] bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#0E5A64] focus:outline-none"
            />
          </div>

          {/* Live Table */}
          <div className="overflow-x-auto rounded-2xl border border-[#E5E2DC] bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5E2DC] bg-[#F7F6F2] text-[11px] font-bold uppercase text-[#64747A]">
                <tr>
                  <th className="px-4 py-3">Sinh viên / MSSV</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Tiến độ</th>
                  <th className="px-4 py-3">Vi phạm</th>
                  <th className="px-4 py-3">Gần nhất</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                {filtered.map((s) => {
                  const st = STATUS_STYLE[s.status];
                  const isSel = s.id === selected.id;
                  return (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedId(s.id)}
                      className={`cursor-pointer transition ${
                        s.status === 'locked'
                          ? 'bg-[#FEF2F2]/70 hover:bg-[#FEF2F2]'
                          : isSel
                            ? 'bg-[#E6F4F4]/50'
                            : 'hover:bg-[#F7F6F2]/70'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#141D20]">{s.name}</p>
                        <p className="font-mono text-xs text-[#64747A]">
                          {s.mssv}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[#141D20]">
                        {s.progress}
                      </td>
                      <td
                        className={`px-4 py-3 font-mono text-xs font-bold ${
                          s.violations >= 3
                            ? 'text-[#C81E1E]'
                            : s.violations > 0
                              ? 'text-[#B45309]'
                              : 'text-[#15803D]'
                        }`}
                      >
                        {s.violations} / {s.maxViolations}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4A5A60]">
                        {s.lastViolation}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-block rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            isSel
                              ? 'bg-[#0E5A64] text-white'
                              : 'border border-[#E5E2DC] bg-white text-[#141D20]'
                          }`}
                        >
                          {isSel ? 'Đang xem →' : 'Chi tiết'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Violation Drawer (4 cols) */}
        <aside className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm xl:col-span-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 font-mono text-[11px] font-bold text-[#C81E1E]">
            <ShieldAlert className="h-3.5 w-3.5" />
            HỒ SƠ GIÁM SÁT THÍ SINH
          </span>
          <h2 className="mt-3 text-xl font-bold text-[#141D20]">
            {selected.name}
          </h2>
          <p className="mt-0.5 font-mono text-xs text-[#64747A]">
            MSSV: {selected.mssv} · Vi phạm: {selected.violations}/
            {selected.maxViolations}
          </p>

          <div className="mt-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A5A60]">
              Lịch sử vi phạm (CheatLog Timeline)
            </h3>
            {selected.logs.length === 0 ? (
              <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF3] p-4 text-xs font-medium text-[#15803D]">
                Thí sinh chưa ghi nhận vi phạm nào.
              </div>
            ) : (
              selected.logs.map((log, i) => (
                <div
                  key={i}
                  className={`rounded-xl border p-3.5 ${
                    log.level === 'high'
                      ? 'border-[#FECACA] bg-[#FEF2F2]'
                      : 'border-[#FDE68A] bg-[#FFFBEB]'
                  }`}
                >
                  <p
                    className={`font-mono text-xs font-bold ${
                      log.level === 'high'
                        ? 'text-[#C81E1E]'
                        : 'text-[#B45309]'
                    }`}
                  >
                    {log.ts} · {log.event}
                  </p>
                  <p className="mt-1 text-xs text-[#4A5A60]">{log.detail}</p>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 space-y-2.5 border-t border-[#E5E2DC] pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A5A60]">
              Can thiệp trực tiếp của Giám thị
            </h3>
            <button
              type="button"
              onClick={() => handleUnlock(selected.id)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#166534]"
            >
              <LockOpen className="h-4 w-4" />
              Mở khóa cho thí sinh làm tiếp
            </button>
            <button
              type="button"
              onClick={() =>
                setNotice(`Đã cộng +5 phút cho ${selected.name} (${selected.mssv}).`)
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#B8DFDF] bg-[#E6F4F4] px-4 py-2.5 text-xs font-semibold text-[#0E5A64] transition hover:bg-[#D5ECEC]"
            >
              <Clock className="h-4 w-4" />
              Cộng thêm +5 phút làm bài
            </button>
            <button
              type="button"
              onClick={() => handleForceSubmit(selected.id)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#C81E1E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#991B1B]"
            >
              <OctagonX className="h-4 w-4" />
              Buộc nộp bài ngay lập tức
            </button>
          </div>
        </aside>
      </div>
    </DashboardShell>
  );
}

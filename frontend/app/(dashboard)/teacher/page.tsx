'use client';

import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  Clock,
  Database,
  KeyRound,
  Loader2,
  MonitorPlay,
  Plus,
  Radio,
  Sparkles,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { TeacherShell } from '@/components/layout/RoleShells';
import { getApiErrorMessage } from '@/lib/api';
import {
  type QuestionItem,
  questionAiService,
} from '@/services/question-ai.service';
import { roomService } from '@/services/room.service';
import type { RoomStatus } from '@/types/exam';
import type { RoomListItem } from '@/types/room';

const ROOM_STATUS_BADGE: Record<RoomStatus, { label: string; cls: string }> = {
  draft: {
    label: 'Bản nháp',
    cls: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200',
  },
  scheduled: {
    label: 'Đã lên lịch',
    cls: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
  },
  open: {
    label: 'Đang mở thi',
    cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  },
  closed: {
    label: 'Đã đóng',
    cls: 'bg-amber-50 text-amber-800 ring-1 ring-amber-300',
  },
  published: {
    label: 'Đã công bố điểm',
    cls: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200',
  },
  cancelled: {
    label: 'Đã hủy',
    cls: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  },
};

function formatPin(pin: string) {
  return pin.length === 6 ? `${pin.slice(0, 3)} ${pin.slice(3)}` : pin;
}

export default function TeacherDashboardPage() {
  const [rooms, setRooms] = useState<RoomListItem[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const [roomsRes, questionsRes] = await Promise.all([
          roomService.listRooms(),
          questionAiService.listQuestions({ limit: 100 }),
        ]);
        if (!active) return;
        setRooms(roomsRes);
        setQuestions(questionsRes.data);
        setTotalQuestions(questionsRes.pagination.total);
        setError(null);
      } catch (err) {
        if (active) {
          setError(
            getApiErrorMessage(err, 'Không thể tải dữ liệu tổng quan Giảng viên.'),
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  const openRoom = useMemo(
    () => rooms.find((r) => r.status === 'open') ?? null,
    [rooms],
  );

  const stats = useMemo(() => {
    const openCount = rooms.filter((r) => r.status === 'open').length;
    const totalAttempts = rooms.reduce((sum, r) => sum + (r._count?.attempts ?? 0), 0);
    const aiQuestions = questions.filter((q) => q.source === 'ai').length;
    return { openCount, totalAttempts, aiQuestions };
  }, [rooms, questions]);

  const topicBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; aiCount: number }>();
    for (const q of questions) {
      const names =
        q.tags && q.tags.length > 0
          ? q.tags.map((t) => `#${t.name}`)
          : ['#Chưa gắn thẻ'];
      for (const name of names) {
        const cur = map.get(name) ?? { count: 0, aiCount: 0 };
        cur.count += 1;
        if (q.source === 'ai') cur.aiCount += 1;
        map.set(name, cur);
      }
    }
    const entries = Array.from(map.entries())
      .map(([tag, info]) => ({ tag, ...info }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
    const maxCount = entries[0]?.count || 1;
    return entries.map((e) => ({
      ...e,
      pct: Math.max(12, Math.round((e.count / maxCount) * 100)),
    }));
  }, [questions]);

  return (
    <TeacherShell
      title="Tổng quan Giảng viên"
      subtitle="Theo dõi phòng thi đang mở, sinh đề bằng AI và quản lý ngân hàng câu hỏi"
      actions={
        <Link
          href="/teacher/rooms/new"
          className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#4338CA]"
        >
          <Plus className="h-4 w-4" />
          Tạo phòng thi mới
        </Link>
      }
    >
      <div className="space-y-8">
        {error && (
          <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* ================================================================
            TẦNG 1: BANNER PHÒNG THI ĐANG MỞ LIVE (100% DỮ LIỆU THẬT)
           ================================================================ */}
        {loading ? (
          <section className="flex items-center justify-center gap-3 rounded-2xl bg-[#1E2B3B] p-12 text-white shadow-lg">
            <Loader2 className="h-6 w-6 animate-spin text-[#F7B764]" />
            <span className="text-base font-medium text-slate-200">
              Đang tải dữ liệu phòng thi từ hệ thống...
            </span>
          </section>
        ) : openRoom ? (
          <section className="rounded-2xl bg-[#1E2B3B] p-7 text-white shadow-lg sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-4 py-1.5 text-sm font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                <Radio className="h-4 w-4 animate-pulse" />
                PHÒNG THI ĐANG MỞ TRỰC TIẾP
              </span>

              <div className="inline-flex items-center gap-3 rounded-xl bg-[#0F172A] px-4 py-2 ring-1 ring-[#F7B764]/60">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Mã PIN
                </span>
                <span className="font-mono text-2xl font-extrabold tracking-widest text-[#F7B764]">
                  {formatPin(openRoom.pin)}
                </span>
              </div>
            </div>

            <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {openRoom.title}
            </h2>

            <div className="mt-3 flex flex-wrap items-center gap-6 text-base text-slate-300">
              <span className="inline-flex items-center gap-2">
                <Users className="h-5 w-5 text-[#F7B764]" />
                <strong className="text-white">{openRoom._count?.attempts ?? 0}</strong> lượt
                thí sinh đã tham gia
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock className="h-5 w-5 text-[#F7B764]" />
                Thời lượng{' '}
                <strong className="font-mono text-lg text-[#F7B764]">
                  {openRoom.durationMinutes} phút
                </strong>
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-white/10 p-4 ring-1 ring-white/10">
                <p className="text-sm font-medium text-slate-300">Phòng đang mở</p>
                <p className="mt-1 font-mono text-3xl font-extrabold text-emerald-300">
                  {stats.openCount}{' '}
                  <span className="text-base font-normal text-slate-400">
                    / {rooms.length} phòng
                  </span>
                </p>
              </div>
              <div className="rounded-xl bg-white/10 p-4 ring-1 ring-white/10">
                <p className="text-sm font-medium text-slate-300">
                  Tổng lượt làm bài
                </p>
                <p className="mt-1 font-mono text-3xl font-extrabold text-indigo-300">
                  {stats.totalAttempts}{' '}
                  <span className="text-base font-normal text-slate-400">lượt</span>
                </p>
              </div>
              <div className="rounded-xl bg-white/10 p-4 ring-1 ring-white/10">
                <p className="text-sm font-medium text-slate-300">
                  Kho câu hỏi hiện có
                </p>
                <p className="mt-1 font-mono text-3xl font-extrabold text-[#F7B764]">
                  {totalQuestions}{' '}
                  <span className="text-base font-normal text-slate-400">câu</span>
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3.5 border-t border-white/15 pt-6">
              <Link
                href={`/teacher/rooms/${openRoom.id}/monitor`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-6 py-3 text-base font-bold text-white shadow-md transition hover:bg-indigo-500"
              >
                <Activity className="h-5 w-5" />
                Mở Giám sát Realtime
              </Link>
              <Link
                href={`/teacher/rooms/${openRoom.id}/present`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F7B764] px-6 py-3 text-base font-bold text-[#1E2B3B] shadow-md transition hover:bg-[#f5aa49]"
              >
                <MonitorPlay className="h-5 w-5" />
                Chiếu mã PIN / QR
              </Link>
              <Link
                href={`/teacher/rooms/${openRoom.id}/results`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-base font-bold text-white transition hover:bg-white/20"
              >
                <BarChart3 className="h-5 w-5" />
                Xem Phổ điểm
              </Link>
            </div>
          </section>
        ) : (
          <section className="rounded-2xl bg-[#1E2B3B] p-7 text-white shadow-lg sm:p-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-bold text-[#F7B764]">
              <KeyRound className="h-4 w-4" />
              CHƯA CÓ PHÒNG THI NÀO ĐANG MỞ
            </span>
            <h2 className="mt-4 text-2xl font-extrabold text-white sm:text-3xl">
              Sẵn sàng tổ chức kỳ thi tiếp theo
            </h2>
            <p className="mt-2 max-w-2xl text-base text-slate-300">
              Hiện bạn có <strong className="text-white">{rooms.length}</strong>{' '}
              phòng thi và{' '}
              <strong className="text-white">{totalQuestions}</strong> câu hỏi trong
              ngân hàng. Tạo phòng mới hoặc mở lại phòng đã tạo để phát mã PIN cho
              sinh viên.
            </p>
            <div className="mt-6 flex flex-wrap gap-3.5">
              <Link
                href="/teacher/rooms/new"
                className="inline-flex items-center gap-2 rounded-xl bg-[#F7B764] px-6 py-3 text-base font-bold text-[#1E2B3B] shadow-md transition hover:bg-[#f5aa49]"
              >
                <Plus className="h-5 w-5" />
                Tạo phòng thi mới
              </Link>
              <Link
                href="/teacher/rooms"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-base font-bold text-white transition hover:bg-white/20"
              >
                Quản lý {rooms.length} phòng thi
              </Link>
            </div>
          </section>
        )}

        {/* ================================================================
            TẦNG 2: 3 LỐI TẮT CHỨC NĂNG CHÍNH
           ================================================================ */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-[#0F172A]">
            Thao tác nhanh
          </h2>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <Link
              href="/teacher/rooms/new"
              className="group flex flex-col justify-between rounded-2xl border-2 border-indigo-200 bg-white p-6 shadow-sm transition hover:border-indigo-500 hover:shadow-md"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                  <KeyRound className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-[#0F172A] group-hover:text-indigo-700">
                  Mở phòng thi mã PIN
                </h3>
                <p className="mt-1.5 text-base leading-relaxed text-slate-600">
                  Chọn đề thi, cài đặt luật chống gian lận và phát mã PIN 6 số cho
                  lớp.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600">
                Tạo phòng thi ngay{' '}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>

            <Link
              href="/teacher/ai-generate"
              className="group flex flex-col justify-between rounded-2xl border-2 border-amber-200 bg-[#FFFBF5] p-6 shadow-sm transition hover:border-amber-500 hover:shadow-md"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F7B764] text-[#1E2B3B] shadow-sm">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-[#0F172A] group-hover:text-amber-800">
                  Sinh câu hỏi từ Slide AI
                </h3>
                <p className="mt-1.5 text-base leading-relaxed text-slate-600">
                  Tải lên PDF, DOCX hoặc PPTX — tự tách văn bản &amp; sơ đồ để tạo bộ
                  đề ({stats.aiQuestions} câu từ AI).
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-amber-800">
                Tải tài liệu &amp; sinh đề{' '}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>

            <Link
              href="/teacher/questions"
              className="group flex flex-col justify-between rounded-2xl border-2 border-emerald-200 bg-white p-6 shadow-sm transition hover:border-emerald-500 hover:shadow-md"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                  <Database className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-[#0F172A] group-hover:text-emerald-700">
                  Ngân hàng câu hỏi ({totalQuestions})
                </h3>
                <p className="mt-1.5 text-base leading-relaxed text-slate-600">
                  Xem, lọc theo chuyên đề/độ khó, chỉnh sửa hoặc thêm câu hỏi mới.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                Mở ngân hàng câu hỏi{' '}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          </div>
        </section>

        {/* ================================================================
            TẦNG 3A: DANH SÁCH PHÒNG THI GẦN ĐÂY (THẬT TỪ DB)
           ================================================================ */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-indigo-600" />
              <h2 className="text-xl font-extrabold text-[#0F172A]">
                Phòng thi gần đây ({rooms.length})
              </h2>
            </div>
            <Link
              href="/teacher/rooms"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-bold text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-100"
            >
              Xem tất cả phòng thi <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {rooms.length === 0 ? (
            <p className="py-8 text-center text-base text-slate-500">
              Chưa có phòng thi nào. Bấm &ldquo;Tạo phòng thi mới&rdquo; để bắt đầu.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {rooms.slice(0, 5).map((room) => {
                const badge = ROOM_STATUS_BADGE[room.status];
                return (
                  <div
                    key={room.id}
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <p className="truncate text-base font-bold text-[#0F172A]">
                          {room.title}
                        </p>
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500">
                        PIN:{' '}
                        <strong className="font-mono text-indigo-700">
                          {formatPin(room.pin)}
                        </strong>{' '}
                        · {room.durationMinutes} phút · {room._count?.attempts ?? 0} lượt thi
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {room.status === 'open' && (
                        <Link
                          href={`/teacher/rooms/${room.id}/monitor`}
                          className="rounded-xl bg-[#4F46E5] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#4338CA]"
                        >
                          Giám sát
                        </Link>
                      )}
                      <Link
                        href={`/teacher/rooms/${room.id}/present`}
                        className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                      >
                        Chiếu PIN
                      </Link>
                      <Link
                        href={`/teacher/rooms/${room.id}/results`}
                        className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
                      >
                        Phổ điểm
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ================================================================
            TẦNG 3B: PHÂN BỔ KHO CÂU HỎI THEO CHUYÊN ĐỀ (THẬT TỪ DB)
           ================================================================ */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <Database className="h-5 w-5 text-emerald-600" />
              <h2 className="text-xl font-extrabold text-[#0F172A]">
                Phân bổ kho câu hỏi theo chuyên đề ({totalQuestions} câu)
              </h2>
            </div>
            <Link
              href="/teacher/questions"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100"
            >
              Mở toàn bộ ngân hàng <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {topicBreakdown.length === 0 ? (
            <p className="py-8 text-center text-base text-slate-500">
              Ngân hàng câu hỏi hiện đang trống. Hãy thêm câu hỏi thủ công hoặc sinh
              tự động từ slide bằng AI.
            </p>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              {topicBreakdown.map((t) => (
                <div
                  key={t.tag}
                  className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex items-center justify-between text-base">
                    <span className="font-mono font-bold text-indigo-700">
                      {t.tag}
                    </span>
                    <span className="text-slate-700">
                      <strong className="font-mono text-[#0F172A]">
                        {t.count} câu
                      </strong>{' '}
                      <span className="text-sm text-slate-500">
                        ({t.aiCount} từ AI)
                      </span>
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${t.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </TeacherShell>
  );
}

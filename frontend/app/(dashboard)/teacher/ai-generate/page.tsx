'use client';

import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  FileUp,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { getApiErrorMessage, resolveAssetUrl } from '@/lib/api';
import { createAuthSocket } from '@/lib/socket';
import {
  ExtractCancelledError,
  type ExtractedDocument,
  type ExtractProgress,
  extractDocumentInBrowser,
  renderPdfPagePreview,
} from '@/lib/doc-extractor';
import { examService } from '@/services/exam.service';
import {
  type AiJobStatusResponse,
  type QuestionItem,
  questionAiService,
} from '@/services/question-ai.service';

const SAMPLE_TEXT = `REST API sử dụng giao thức HTTP với các phương thức chuẩn như GET, POST, PUT, PATCH và DELETE.
Phương thức GET là an toàn (Safe) và có tính Idempotent vì không làm thay đổi dữ liệu trên máy chủ.
Phương thức PUT có tính Idempotent nhưng không an toàn vì ghi đè tài nguyên trên server.
JWT (JSON Web Token) gồm 3 phần: Header, Payload và Signature.
Refresh Token nên được lưu trong HttpOnly Cookie với cờ SameSite=Lax để ngăn chặn JavaScript đọc trộm khi trang web bị tấn công XSS.
Rate Limiting giúp ngăn chặn tấn công dò mật khẩu và dò mã PIN phòng thi 6 chữ số.`;

export default function AiGeneratePage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [inputMode, setInputMode] = useState<'file' | 'paste'>('file');

  // File extraction state
  const [extracting, setExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState<ExtractProgress | null>(
    null,
  );
  const [extractedDoc, setExtractedDoc] = useState<ExtractedDocument | null>(
    null,
  );
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [pagePreviews, setPagePreviews] = useState<Record<number, string>>({});
  const [loadingPreviewPages, setLoadingPreviewPages] = useState<
    Record<number, boolean>
  >({});
  const [pageFrom, setPageFrom] = useState(1);
  const [pageTo, setPageTo] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const extractAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      extractAbortRef.current?.abort();
    };
  }, []);

  // Paste text state
  const [fileName, setFileName] = useState('lec_07_rest_api_jwt.txt');
  const [text, setText] = useState(SAMPLE_TEXT);

  // Config state
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState<
    'easy' | 'medium' | 'hard' | 'mixed'
  >('mixed');
  const [questionType, setQuestionType] = useState<
    'single' | 'multiple' | 'mixed'
  >('single');
  const [tags, setTags] = useState('IT4409, REST-API');

  // Job & review state
  const [jobId, setJobId] = useState<number | null>(null);
  const [jobStatus, setJobStatus] = useState<AiJobStatusResponse | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [drafts, setDrafts] = useState<QuestionItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [expandedSourceIds, setExpandedSourceIds] = useState<number[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [regenId, setRegenId] = useState<number | null>(null);
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Theo dõi tiến độ AI Job realtime qua Socket.IO (ai:join, ai:progress, ai:done)
  // kèm cơ chế polling dự phòng GET /api/ai/jobs/:id khi mất kết nối socket
  useEffect(() => {
    if (step !== 2 || !jobId) return;
    let active = true;
    let finished = false;

    const finalizeSuccess = async (
      status: 'done' | 'partial',
      warningMsg?: string | null,
    ) => {
      if (finished || !active) return;
      finished = true;
      try {
        const qRes = await questionAiService.getAiJobQuestions(jobId);
        if (!active) return;
        setDrafts(qRes.questions);
        setSelectedIds(qRes.questions.map((q) => q.id));
        setExpandedSourceIds([]);
        if (status === 'partial' && warningMsg) {
          setNotice(
            `Đã sinh được ${qRes.questions.length} câu hỏi (${warningMsg}).`,
          );
        }
        setStep(3);
      } catch (err) {
        if (active) {
          setError(
            getApiErrorMessage(err, 'Không thể tải danh sách câu hỏi nháp.'),
          );
          setStep(1);
        }
      }
    };

    const pollOnce = async () => {
      if (finished || !active) return;
      try {
        const st = await questionAiService.getAiJob(jobId);
        if (!active || finished) return;
        setJobStatus(st);

        if (st.status === 'done' || st.status === 'partial') {
          await finalizeSuccess(st.status, st.error);
        } else if (st.status === 'failed') {
          finished = true;
          setError(st.error ?? 'Phiên sinh câu hỏi AI thất bại.');
          setStep(1);
        }
      } catch (err) {
        if (active && !finished) {
          setError(
            getApiErrorMessage(err, 'Không thể kiểm tra tiến độ AI job.'),
          );
          setStep(1);
        }
      }
    };

    const socket = createAuthSocket();

    const joinRoom = () => {
      if (!active) return;
      setSocketConnected(true);
      socket.emit('ai:join', { jobId });
    };

    socket.on('connect', joinRoom);
    socket.on('disconnect', () => {
      if (active) setSocketConnected(false);
    });
    socket.on('connect_error', () => {
      if (active) setSocketConnected(false);
    });

    socket.on(
      'ai:progress',
      (payload: {
        jobId: number;
        status: AiJobStatusResponse['status'];
        progress: number;
        doneChunks: number;
        totalChunks: number;
        generatedCount: number;
      }) => {
        if (!active || payload.jobId !== jobId) return;
        setJobStatus((prev) => ({
          id: jobId,
          fileName: prev?.fileName ?? '',
          status: payload.status,
          progress: payload.progress,
          wordCount: prev?.wordCount ?? 0,
          pageCount: prev?.pageCount ?? 0,
          imageCount: prev?.imageCount ?? 0,
          totalChunks: payload.totalChunks,
          doneChunks: payload.doneChunks,
          generatedCount: payload.generatedCount,
          error: prev?.error ?? null,
          createdAt: prev?.createdAt ?? new Date().toISOString(),
        }));
      },
    );

    socket.on(
      'ai:done',
      (payload: {
        jobId: number;
        status: AiJobStatusResponse['status'];
        progress: number;
        doneChunks: number;
        totalChunks: number;
        generatedCount: number;
        error: string | null;
      }) => {
        if (!active || payload.jobId !== jobId) return;
        setJobStatus((prev) => ({
          id: jobId,
          fileName: prev?.fileName ?? '',
          status: payload.status,
          progress: payload.progress,
          wordCount: prev?.wordCount ?? 0,
          pageCount: prev?.pageCount ?? 0,
          imageCount: prev?.imageCount ?? 0,
          totalChunks: payload.totalChunks,
          doneChunks: payload.doneChunks,
          generatedCount: payload.generatedCount,
          error: payload.error,
          createdAt: prev?.createdAt ?? new Date().toISOString(),
        }));

        if (payload.status === 'done' || payload.status === 'partial') {
          void finalizeSuccess(payload.status, payload.error);
        } else if (payload.status === 'failed') {
          finished = true;
          setError(payload.error ?? 'Phiên sinh câu hỏi AI thất bại.');
          setStep(1);
        }
      },
    );

    if (socket.connected) {
      joinRoom();
    }

    // Gọi 1 lần ban đầu và giữ polling dự phòng 4s/lần chỉ khi socket mất kết nối
    void pollOnce();
    const fallbackInterval = setInterval(() => {
      if (!socket.connected && !finished) {
        void pollOnce();
      }
    }, 4000);

    return () => {
      active = false;
      clearInterval(fallbackInterval);
      socket.disconnect();
      setSocketConnected(false);
    };
  }, [step, jobId]);

  const handleCancelExtract = () => {
    extractAbortRef.current?.abort();
    extractAbortRef.current = null;
    setExtracting(false);
    setExtractProgress(null);
    setNotice('Đã hủy quá trình trích xuất tài liệu.');
  };

  const handleFileSelected = async (file: File) => {
    extractAbortRef.current?.abort();
    const controller = new AbortController();
    extractAbortRef.current = controller;

    setError(null);
    setNotice(null);
    setExtracting(true);
    setExtractProgress({
      current: 0,
      total: 1,
      message: `Đang khởi chạy Web Worker cho ${file.name}...`,
    });
    try {
      const doc = await extractDocumentInBrowser(
        file,
        (p) => setExtractProgress(p),
        controller.signal,
      );
      if (extractAbortRef.current !== controller) return;
      setSourceFile(file);
      setPagePreviews({});
      setLoadingPreviewPages({});
      setExtractedDoc(doc);
      setPageFrom(1);
      setPageTo(doc.pageCount);
      setNotice(
        `Đã tách thành công ${doc.pageCount} trang (${doc.wordCount.toLocaleString()} từ) bằng Web Worker ngay trên trình duyệt!`,
      );
    } catch (err) {
      if (err instanceof ExtractCancelledError) {
        return;
      }
      setExtractedDoc(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể đọc tài liệu. Vui lòng thử file khác.',
      );
    } finally {
      if (extractAbortRef.current === controller) {
        extractAbortRef.current = null;
        setExtracting(false);
      }
    }
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileSelected(file);
    }
  };

  const handleStartJob = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (inputMode === 'file' && !extractedDoc) {
      setError(
        'Vui lòng chọn file PDF, DOCX, PPTX hoặc TXT trước khi sinh câu hỏi.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const ok = await examService.ensureAuthenticated();
      if (!ok) {
        setError('Vui lòng đăng nhập bằng tài khoản Giảng viên trước.');
        return;
      }

      const parsedTags = tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      if (inputMode === 'file' && extractedDoc) {
        const from = Math.max(1, Math.min(pageFrom, extractedDoc.pageCount));
        const to = Math.max(from, Math.min(pageTo, extractedDoc.pageCount));
        const selectedPages = extractedDoc.pages.filter(
          (p) => p.page >= from && p.page <= to,
        );

        const res = await questionAiService.createAiJob({
          fileName: extractedDoc.fileName,
          pages: selectedPages,
          count,
          difficulty,
          questionType,
          language: 'vi',
          tags: parsedTags,
        });
        setJobId(res.jobId);
        setStep(2);
      } else {
        const res = await questionAiService.createAiJob({
          fileName: fileName.trim() || 'pasted-text.txt',
          text: text.trim(),
          count,
          difficulty,
          questionType,
          language: 'vi',
          tags: parsedTags,
        });
        setJobId(res.jobId);
        setStep(2);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể khởi tạo phiên sinh AI.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegenerate = async (qid: number) => {
    if (!jobId) return;
    setRegenId(qid);
    setError(null);
    try {
      const res = await questionAiService.regenerateAiQuestion(jobId, qid);
      setDrafts((prev) =>
        prev.map((q) => (q.id === qid ? res.question : q)),
      );
      setNotice(`Đã sinh lại câu hỏi #${qid}!`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể sinh lại câu hỏi.'));
    } finally {
      setRegenId(null);
    }
  };

  const toggleSourcePreview = (qid: number, pageNum: number | null) => {
    const targetPage = pageNum ?? 1;
    const isOpening = !expandedSourceIds.includes(qid);
    setExpandedSourceIds((prev) =>
      prev.includes(qid) ? prev.filter((id) => id !== qid) : [...prev, qid],
    );

    if (
      isOpening &&
      inputMode === 'file' &&
      sourceFile &&
      sourceFile.name.toLowerCase().endsWith('.pdf') &&
      !pagePreviews[targetPage] &&
      !loadingPreviewPages[targetPage]
    ) {
      setLoadingPreviewPages((prev) => ({ ...prev, [targetPage]: true }));
      void renderPdfPagePreview(sourceFile, targetPage)
        .then((dataUrl) => {
          setPagePreviews((prev) => ({ ...prev, [targetPage]: dataUrl }));
        })
        .catch(() => {
          // Nếu không render được ảnh trang thì tự động fallback sang văn bản
        })
        .finally(() => {
          setLoadingPreviewPages((prev) => ({ ...prev, [targetPage]: false }));
        });
    }
  };

  const getSourcePageData = (pageNum: number | null) => {
    const target = pageNum ?? 1;
    if (inputMode === 'file' && extractedDoc) {
      return extractedDoc.pages.find((p) => p.page === target) ?? null;
    }
    return text.trim() ? { page: 1, text: text.trim() } : null;
  };

  const handleApprove = async () => {
    if (!jobId || selectedIds.length === 0) return;
    setApproving(true);
    setError(null);
    try {
      const res = await questionAiService.approveAiQuestions(jobId, selectedIds);
      setNotice(res.message);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Duyệt câu hỏi thất bại.'));
    } finally {
      setApproving(false);
    }
  };

  return (
    <DashboardShell
      title="Sinh câu hỏi bằng AI từ tài liệu"
      subtitle="Hỗ trợ Upload PDF / DOCX / PPTX / TXT xử lý cục bộ trên trình duyệt hoặc dán văn bản trực tiếp"
    >
      <div className="space-y-6">
        {/* Stepper */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
          {[
            { num: 1 as const, label: '1. Tải tài liệu & Cấu hình' },
            { num: 2 as const, label: '2. AI đang xử lý nền' },
            { num: 3 as const, label: '3. Duyệt & Lưu ngân hàng' },
          ].map((s, idx) => (
            <div key={s.num} className="flex items-center gap-3">
              <span
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  step === s.num
                    ? 'bg-[#4F46E5] text-white'
                    : step > s.num
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border border-slate-200 bg-slate-50 text-slate-500'
                }`}
              >
                {s.label}
              </span>
              {idx < 2 && <span className="text-sm text-slate-400">→</span>}
            </div>
          ))}
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {notice}
            </span>
            {step === 3 && (
              <Link href="/teacher/questions" className="font-bold underline">
                Xem Ngân hàng câu hỏi →
              </Link>
            )}
          </div>
        )}

        {/* STEP 1 */}
        {step === 1 && (
          <form
            onSubmit={handleStartJob}
            className="grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            {/* Left 7 cols: Source Input (Upload File OR Paste Text) */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
              {/* Mode Switch Tabs */}
              <div className="flex gap-2 border-b border-slate-200 pb-3">
                <button
                  type="button"
                  onClick={() => setInputMode('file')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    inputMode === 'file'
                      ? 'bg-[#4F46E5] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <FileUp className="h-3.5 w-3.5" />
                  Tải file từ máy (PDF, DOCX, PPTX, TXT)
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('paste')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                    inputMode === 'paste'
                      ? 'bg-[#4F46E5] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Dán văn bản trực tiếp
                </button>
              </div>

              {inputMode === 'file' ? (
                <div className="space-y-4">
                  {/* Drag & Drop Zone */}
                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
                      isDragging
                        ? 'border-[#4F46E5] bg-indigo-50/70'
                        : 'border-slate-300 bg-slate-50/60 hover:border-[#4F46E5] hover:bg-indigo-50/30'
                    }`}
                  >
                    <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 font-mono text-xs font-bold text-[#4F46E5]">
                      KHÔNG GIỚI HẠN DUNG LƯỢNG · WEB WORKER TẠI TRÌNH DUYỆT
                    </span>
                    <FileUp className="mt-4 h-9 w-9 text-[#4F46E5]" />
                    <p className="mt-3 text-base font-bold text-slate-900">
                      Kéo thả file PDF, DOCX, PPTX, TXT vào đây hoặc bấm để chọn
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Trình duyệt tự tách văn bản theo từng trang (hỗ trợ cả PDF
                      scan) — file gốc không đẩy lên server.
                    </p>
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.docx,.pptx,.txt,.md"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleFileSelected(f);
                        e.target.value = '';
                      }}
                    />
                  </label>

                  {/* Extraction Progress */}
                  {extracting && extractProgress && (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-[#4F46E5]">
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                          <span className="truncate">
                            {extractProgress.message}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="font-mono text-xs font-bold text-[#4F46E5]">
                            {Math.round(
                              (extractProgress.current /
                                Math.max(1, extractProgress.total)) *
                                100,
                            )}
                            %
                          </span>
                          <button
                            type="button"
                            onClick={handleCancelExtract}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Hủy
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-indigo-100">
                        <div
                          className="h-full rounded-full bg-[#4F46E5] transition-all"
                          style={{
                            width: `${Math.round((extractProgress.current / Math.max(1, extractProgress.total)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Knowledge Package Preview */}
                  {extractedDoc && !extracting && (
                    <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-base font-bold text-slate-900">
                            {extractedDoc.fileName}
                          </p>
                          <p className="font-mono text-sm text-slate-500">
                            {(extractedDoc.fileSizeBytes / (1024 * 1024)).toFixed(
                              2,
                            )}{' '}
                            MB · Sẵn sàng gửi AI
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExtractedDoc(null)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="Xóa file đã chọn"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-sm text-slate-500">Số trang</p>
                          <p className="mt-0.5 font-mono text-lg font-bold text-slate-900">
                            {extractedDoc.pageCount}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-sm text-slate-500">Số từ</p>
                          <p className="mt-0.5 font-mono text-lg font-bold text-slate-900">
                            {extractedDoc.wordCount.toLocaleString()}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-sm text-slate-500">
                            Trang scan OCR
                          </p>
                          <p className="mt-0.5 font-mono text-lg font-bold text-[#4F46E5]">
                            {extractedDoc.scannedPageCount}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <p className="text-sm text-slate-500">
                            Ước tính Token
                          </p>
                          <p className="mt-0.5 font-mono text-lg font-bold text-amber-600">
                            ~{extractedDoc.estimatedTokens.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {/* Page Range Selector */}
                      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
                        <span className="font-semibold">
                          Khoảng trang chọn sinh:
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={extractedDoc.pageCount}
                          value={pageFrom}
                          onChange={(e) => setPageFrom(Number(e.target.value))}
                          className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm"
                        />
                        <span>đến</span>
                        <input
                          type="number"
                          min={1}
                          max={extractedDoc.pageCount}
                          value={pageTo}
                          onChange={(e) => setPageTo(Number(e.target.value))}
                          className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm"
                        />
                        <span className="text-slate-500">
                          (tối đa {extractedDoc.pageCount} trang)
                        </span>
                      </div>

                      {/* Preview snippet */}
                      <div className="rounded-xl border border-slate-200 bg-white p-3">
                        <p className="mb-1 text-sm font-semibold uppercase text-slate-400">
                          Xem trước văn bản trích xuất (Trang {pageFrom})
                        </p>
                        <p className="line-clamp-4 text-sm leading-relaxed text-slate-600">
                          {extractedDoc.pages.find((p) => p.page === pageFrom)
                            ?.text ?? extractedDoc.pages[0]?.text}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-slate-600">
                      Tên tài liệu nguồn
                    </label>
                    <input
                      type="text"
                      required
                      value={fileName}
                      onChange={(e) => setFileName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-slate-600">
                      Nội dung tài liệu (dán văn bản trực tiếp)
                    </label>
                    <textarea
                      rows={10}
                      required
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-3.5 text-sm leading-relaxed focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Right 5 cols: Configuration */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
              <h2 className="text-lg font-bold text-slate-900">
                Cấu hình sinh câu hỏi
              </h2>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-600">
                  Số lượng câu hỏi (1 – 50)
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-600">
                  Độ khó
                </label>
                <select
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(
                      e.target.value as 'easy' | 'medium' | 'hard' | 'mixed',
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                >
                  <option value="mixed">Trộn đều (easy / medium / hard)</option>
                  <option value="easy">Dễ</option>
                  <option value="medium">Trung bình</option>
                  <option value="hard">Khó</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-600">
                  Loại câu hỏi
                </label>
                <select
                  value={questionType}
                  onChange={(e) =>
                    setQuestionType(
                      e.target.value as 'single' | 'multiple' | 'mixed',
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                >
                  <option value="single">Một đáp án đúng (single)</option>
                  <option value="multiple">Nhiều đáp án đúng (multiple)</option>
                  <option value="mixed">Kết hợp cả hai (mixed)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-600">
                  Gắn Tags tự động (cách nhau dấu phẩy)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || extracting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-3 text-sm font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {submitting
                  ? 'Đang gửi lên POST /api/ai/jobs...'
                  : `Bắt đầu sinh ${count} câu hỏi bằng AI`}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="mb-3 flex justify-center">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-semibold ${
                  socketConnected
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border border-amber-200 bg-amber-50 text-amber-700'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    socketConnected
                      ? 'animate-pulse bg-emerald-500'
                      : 'bg-amber-500'
                  }`}
                />
                {socketConnected
                  ? 'Realtime Socket.IO'
                  : 'Đang dùng Polling dự phòng'}
              </span>
            </div>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#4F46E5]" />
            <h2 className="mt-4 text-lg font-bold text-slate-900">
              AI đang xử lý Job #{jobId} ({jobStatus?.progress ?? 0}%)
            </h2>
            <p className="mt-1 font-mono text-sm text-slate-500">
              Trạng thái: {jobStatus?.status ?? 'queued'} · Đoạn{' '}
              {jobStatus?.doneChunks ?? 0}/{jobStatus?.totalChunks ?? 1} · Đã
              sinh {jobStatus?.generatedCount ?? 0} câu
            </p>
            <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#4F46E5] transition-all"
                style={{ width: `${jobStatus?.progress ?? 10}%` }}
              />
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <div className="text-base font-bold text-slate-900">
                Job #{jobId} · Đã chọn{' '}
                <span className="font-mono text-[#4F46E5]">
                  {selectedIds.length}/{drafts.length}
                </span>{' '}
                câu hỏi nháp
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Tạo phiên mới
                </button>
                <button
                  type="button"
                  disabled={approving || selectedIds.length === 0}
                  onClick={() => void handleApprove()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {approving
                    ? 'Đang lưu...'
                    : `Duyệt & Lưu ${selectedIds.length} câu vào Ngân hàng`}
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {drafts.map((d) => {
                const checked = selectedIds.includes(d.id);
                const isSourceOpen = expandedSourceIds.includes(d.id);
                const sourceData = isSourceOpen
                  ? getSourcePageData(d.sourcePage)
                  : null;
                return (
                  <div
                    key={d.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#4F46E5]">
                        <label className="flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedIds((prev) =>
                                checked
                                  ? prev.filter((id) => id !== d.id)
                                  : [...prev, d.id],
                              )
                            }
                            className="h-4 w-4 accent-[#4F46E5]"
                          />
                          <span className="font-mono">#{d.id}</span>
                        </label>
                        <span className="text-slate-300">·</span>
                        <button
                          type="button"
                          onClick={() =>
                            toggleSourcePreview(d.id, d.sourcePage)
                          }
                          title="Bấm để xem ảnh trang nguồn này"
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-semibold transition ${
                            isSourceOpen
                              ? 'bg-[#4F46E5] text-white'
                              : 'bg-indigo-50 text-[#4F46E5] hover:bg-indigo-100'
                          }`}
                        >
                          <FileText className="h-3 w-3" />
                          Trang {d.sourcePage ?? 1}
                          <span>{isSourceOpen ? '▲' : '▼'}</span>
                        </button>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono text-xs text-slate-500">
                          {d.difficulty}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={regenId === d.id}
                        onClick={() => void handleRegenerate(d.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${regenId === d.id ? 'animate-spin' : ''}`}
                        />
                        {regenId === d.id
                          ? 'Đang sinh lại...'
                          : 'Sinh lại câu này'}
                      </button>
                    </div>

                    {isSourceOpen && (
                      <div className="mb-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 text-xs text-slate-700">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#4F46E5]">
                            Trang nguồn #{d.sourcePage ?? 1} (
                            {inputMode === 'file' && extractedDoc
                              ? extractedDoc.fileName
                              : fileName}
                            )
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              toggleSourcePreview(d.id, d.sourcePage)
                            }
                            className="rounded px-1.5 py-0.5 text-slate-500 hover:bg-indigo-100 hover:text-slate-800"
                          >
                            Đóng
                          </button>
                        </div>
                        {(() => {
                          const targetPage = d.sourcePage ?? 1;
                          const isPdf =
                            inputMode === 'file' &&
                            Boolean(
                              sourceFile?.name.toLowerCase().endsWith('.pdf'),
                            );
                          const previewImg = pagePreviews[targetPage];
                          const isLoadingImg = loadingPreviewPages[targetPage];

                          if (isPdf && isLoadingImg) {
                            return (
                              <div className="flex items-center justify-center gap-2 rounded-lg border border-indigo-100 bg-white py-10 text-sm text-[#4F46E5]">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span>
                                  Đang hiển thị ảnh Trang {targetPage}...
                                </span>
                              </div>
                            );
                          }

                          if (previewImg) {
                            return (
                              <div className="overflow-auto rounded-lg border border-indigo-100 bg-white p-2">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={previewImg}
                                  alt={`Ảnh trang ${targetPage}`}
                                  className="mx-auto max-h-[540px] w-auto rounded object-contain"
                                />
                              </div>
                            );
                          }

                          if (sourceData) {
                            return (
                              <div className="space-y-2">
                                {'imageBase64' in sourceData &&
                                sourceData.imageBase64 ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={`data:image/webp;base64,${sourceData.imageBase64}`}
                                    alt={`Ảnh trang ${sourceData.page}`}
                                    className="mx-auto max-h-[540px] rounded-lg border border-indigo-100 bg-white object-contain"
                                  />
                                ) : (
                                  <p className="max-h-52 overflow-y-auto whitespace-pre-wrap rounded-lg border border-indigo-100 bg-white p-3 leading-relaxed text-slate-700">
                                    {sourceData.text}
                                  </p>
                                )}
                              </div>
                            );
                          }

                          return (
                            <p className="italic text-slate-500">
                              Không tìm thấy nội dung gốc cho trang này trong phiên hiện tại.
                            </p>
                          );
                        })()}
                      </div>
                    )}
                    <p className="text-sm font-semibold text-slate-900">
                      {d.content}
                    </p>
                    {d.imageUrl && (
                      <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolveAssetUrl(d.imageUrl) ?? undefined}
                          alt={`Hình minh họa trang ${d.sourcePage ?? ''}`}
                          className="max-h-64 rounded-lg object-contain"
                        />
                      </div>
                    )}
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {d.options.map((opt, i) => (
                        <div
                          key={opt.id ?? i}
                          className={`rounded-xl border px-4 py-2.5 text-sm ${
                            opt.isCorrect
                              ? 'border-emerald-200 bg-emerald-50 font-semibold text-emerald-700'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          <span className="mr-2 font-mono font-bold">
                            {String.fromCharCode(65 + i)}.
                          </span>
                          {opt.content}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

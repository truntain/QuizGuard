export interface ExtractedPage {
  page: number;
  text: string;
  imageBase64?: string;
}

export interface ExtractedDocument {
  fileName: string;
  fileSizeBytes: number;
  pageCount: number;
  wordCount: number;
  estimatedTokens: number;
  scannedPageCount: number;
  pages: ExtractedPage[];
}

export interface ExtractProgress {
  current: number;
  total: number;
  message: string;
}

export class ExtractCancelledError extends Error {
  constructor(message = 'Đã hủy quá trình trích xuất tài liệu.') {
    super(message);
    this.name = 'ExtractCancelledError';
  }
}

type WorkerOutboundMessage =
  | { type: 'progress'; payload: ExtractProgress }
  | { type: 'done'; payload: ExtractedDocument }
  | { type: 'cancelled' }
  | { type: 'error'; message: string };

/**
 * Chạy bộ trích xuất tài liệu (PDF, DOCX, PPTX, TXT) trong Web Worker riêng
 * với OffscreenCanvas để không làm đơ giao diện và hỗ trợ hủy giữa chừng qua AbortSignal.
 */
export function extractDocumentInBrowser(
  file: File,
  onProgress?: (p: ExtractProgress) => void,
  signal?: AbortSignal,
): Promise<ExtractedDocument> {
  if (signal?.aborted) {
    return Promise.reject(new ExtractCancelledError());
  }

  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    return Promise.reject(
      new Error('Trình duyệt hiện tại không hỗ trợ Web Worker để đọc tài liệu.'),
    );
  }

  return new Promise<ExtractedDocument>((resolve, reject) => {
    const worker = new Worker(
      new URL('../workers/doc-extractor.worker.ts', import.meta.url),
      { type: 'module' },
    );

    let settled = false;

    const cleanup = () => {
      signal?.removeEventListener('abort', handleAbort);
      worker.terminate();
    };

    const handleAbort = () => {
      if (settled) return;
      settled = true;
      try {
        worker.postMessage({ type: 'cancel' });
      } catch {
        // Ignore postMessage failure during abort
      }
      cleanup();
      reject(new ExtractCancelledError());
    };

    signal?.addEventListener('abort', handleAbort, { once: true });

    worker.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
      if (settled) return;
      const msg = event.data;

      if (msg.type === 'progress') {
        onProgress?.(msg.payload);
        return;
      }

      if (msg.type === 'done') {
        settled = true;
        cleanup();
        resolve(msg.payload);
        return;
      }

      if (msg.type === 'cancelled') {
        settled = true;
        cleanup();
        reject(new ExtractCancelledError());
        return;
      }

      if (msg.type === 'error') {
        settled = true;
        cleanup();
        reject(new Error(msg.message));
      }
    };

    worker.onerror = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new Error(
          err.message || 'Web Worker gặp lỗi khi xử lý tài liệu. Vui lòng thử lại.',
        ),
      );
    };

    worker.postMessage({
      type: 'extract',
      file,
      origin: window.location.origin,
    });
  });
}

/**
 * Render nhanh 1 trang PDF cụ thể thành ảnh data URL (WebP/PNG) khi giảng viên
 * bấm xem trước trang nguồn — chỉ chạy theo yêu cầu nên không tốn RAM trước đó.
 */
export async function renderPdfPagePreview(
  file: File,
  pageNumber: number,
  maxWidth = 1100,
): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
  const pdfDoc = await loadingTask.promise;

  try {
    const safePage = Math.max(1, Math.min(pageNumber, pdfDoc.numPages));
    const page = await pdfDoc.getPage(safePage);
    try {
      const baseViewport = page.getViewport({ scale: 1.5 });
      const ratio = Math.min(1, maxWidth / Math.max(1, baseViewport.width));
      const viewport = page.getViewport({ scale: 1.5 * ratio });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Không khởi tạo được canvas để hiển thị trang PDF.');
      }

      await page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      }).promise;

      return canvas.toDataURL('image/webp', 0.85);
    } finally {
      page.cleanup();
    }
  } finally {
    await loadingTask.destroy();
  }
}

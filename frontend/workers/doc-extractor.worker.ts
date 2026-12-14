/// <reference lib="webworker" />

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

type WorkerInboundMessage =
  | { type: 'extract'; file: File; origin: string }
  | { type: 'cancel' };

type WorkerOutboundMessage =
  | { type: 'progress'; payload: ExtractProgress }
  | { type: 'done'; payload: ExtractedDocument }
  | { type: 'cancelled' }
  | { type: 'error'; message: string };

const ctx: DedicatedWorkerGlobalScope =
  self as unknown as DedicatedWorkerGlobalScope;

let cancelled = false;

function post(msg: WorkerOutboundMessage) {
  ctx.postMessage(msg);
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function renderScannedPageToWebp(
  page: {
    getViewport: (opts: { scale: number }) => { width: number; height: number };
    render: (params: Record<string, unknown>) => { promise: Promise<void> };
  },
  maxDim = 1536,
): Promise<string | undefined> {
  if (typeof OffscreenCanvas === 'undefined') return undefined;

  try {
    const baseViewport = page.getViewport({ scale: 1.5 });
    const ratio = Math.min(
      1,
      maxDim / Math.max(baseViewport.width, baseViewport.height),
    );
    const scaledViewport = page.getViewport({ scale: 1.5 * ratio });

    const canvas = new OffscreenCanvas(
      Math.max(1, Math.round(scaledViewport.width)),
      Math.max(1, Math.round(scaledViewport.height)),
    );
    const canvasCtx = canvas.getContext('2d');
    if (!canvasCtx) return undefined;

    await page.render({
      canvasContext: canvasCtx,
      viewport: scaledViewport,
      canvas,
    }).promise;

    const blob = await canvas.convertToBlob({
      type: 'image/webp',
      quality: 0.8,
    });

    // Giải phóng bộ nhớ canvas ngay sau khi nén xong
    canvas.width = 0;
    canvas.height = 0;

    return await blobToBase64(blob);
  } catch {
    return undefined;
  }
}

async function extractPdf(
  file: File,
  origin: string,
): Promise<ExtractedDocument | null> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = `${origin}/pdf.worker.min.mjs`;

  const arrayBuffer = await file.arrayBuffer();
  if (cancelled) return null;

  const loadingTask = pdfjs.getDocument({
    data: arrayBuffer,
    disableFontFace: true,
  });

  let pdfDoc: Awaited<ReturnType<typeof pdfjs.getDocument>['promise']>;
  try {
    pdfDoc = await loadingTask.promise;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('password')) {
      throw new Error(
        'File PDF đang được đặt mật khẩu. Vui lòng mở khóa trước khi tải lên.',
      );
    }
    throw new Error('Không thể đọc file PDF này. File có thể bị hỏng.');
  }

  try {
    const total = pdfDoc.numPages;
    const pages: ExtractedPage[] = [];
    let totalWords = 0;
    let scannedPageCount = 0;

    for (let pageNum = 1; pageNum <= total; pageNum++) {
      if (cancelled) return null;

      post({
        type: 'progress',
        payload: {
          current: pageNum,
          total,
          message: `Web Worker đang trích xuất trang ${pageNum}/${total}...`,
        },
      });

      const page = await pdfDoc.getPage(pageNum);
      try {
        const textContent = await page.getTextContent();
        const rawText = textContent.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();

        let imageBase64: string | undefined;
        // Trang PDF scan gần như không có text -> render OffscreenCanvas (1536px WebP) để AI OCR
        if (rawText.length < 30) {
          scannedPageCount++;
          imageBase64 = await renderScannedPageToWebp(
            page as unknown as Parameters<typeof renderScannedPageToWebp>[0],
            1536,
          );
        }

        const words = countWords(rawText);
        totalWords += words;
        pages.push({
          page: pageNum,
          text: rawText || `[Trang ${pageNum} dạng ảnh scan]`,
          ...(imageBase64 ? { imageBase64 } : {}),
        });
      } finally {
        // Giải phóng bộ nhớ của từng trang sau khi xử lý xong
        page.cleanup();
      }
    }

    return {
      fileName: file.name,
      fileSizeBytes: file.size,
      pageCount: total,
      wordCount: totalWords,
      estimatedTokens: Math.round(totalWords * 1.45) + scannedPageCount * 516,
      scannedPageCount,
      pages,
    };
  } finally {
    await loadingTask.destroy();
  }
}

async function extractDocx(file: File): Promise<ExtractedDocument | null> {
  post({
    type: 'progress',
    payload: {
      current: 1,
      total: 2,
      message: 'Web Worker đang đọc file DOCX...',
    },
  });

  const mammoth = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  if (cancelled) return null;

  const result = await mammoth.extractRawText({ arrayBuffer });
  if (cancelled) return null;

  const fullText = result.value.replace(/\r\n/g, '\n').trim();
  if (!fullText) {
    throw new Error('File DOCX không có nội dung văn bản.');
  }

  const words = fullText.split(/\s+/).filter(Boolean);
  const wordsPerPage = 450;
  const pages: ExtractedPage[] = [];
  for (let i = 0; i < words.length; i += wordsPerPage) {
    pages.push({
      page: pages.length + 1,
      text: words.slice(i, i + wordsPerPage).join(' '),
    });
  }

  post({
    type: 'progress',
    payload: { current: 2, total: 2, message: 'Hoàn tất trích xuất DOCX' },
  });

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    pageCount: pages.length,
    wordCount: words.length,
    estimatedTokens: Math.round(words.length * 1.45),
    scannedPageCount: 0,
    pages,
  };
}

async function extractPptx(file: File): Promise<ExtractedDocument | null> {
  const JSZip = (await import('jszip')).default;
  const arrayBuffer = await file.arrayBuffer();
  if (cancelled) return null;

  const zip = await JSZip.loadAsync(arrayBuffer);
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
      const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? 0);
      return na - nb;
    });

  if (slideFiles.length === 0) {
    throw new Error('Không tìm thấy slide nào trong file PPTX.');
  }

  const pages: ExtractedPage[] = [];
  let totalWords = 0;

  for (let i = 0; i < slideFiles.length; i++) {
    if (cancelled) return null;

    post({
      type: 'progress',
      payload: {
        current: i + 1,
        total: slideFiles.length,
        message: `Web Worker đang đọc slide ${i + 1}/${slideFiles.length}...`,
      },
    });

    const xml = await zip.files[slideFiles[i]].async('string');
    const text = xml
      .replace(/<a:t[^>]*>/g, ' ')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    totalWords += countWords(text);
    pages.push({
      page: i + 1,
      text: text || `[Slide ${i + 1}]`,
    });
  }

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    pageCount: pages.length,
    wordCount: totalWords,
    estimatedTokens: Math.round(totalWords * 1.45),
    scannedPageCount: 0,
    pages,
  };
}

async function extractTextFile(file: File): Promise<ExtractedDocument | null> {
  const fullText = (await file.text()).trim();
  if (cancelled) return null;
  if (!fullText) {
    throw new Error('File văn bản đang trống.');
  }
  const words = countWords(fullText);
  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    pageCount: 1,
    wordCount: words,
    estimatedTokens: Math.round(words * 1.45),
    scannedPageCount: 0,
    pages: [{ page: 1, text: fullText }],
  };
}

ctx.onmessage = async (event: MessageEvent<WorkerInboundMessage>) => {
  const data = event.data;

  if (data.type === 'cancel') {
    cancelled = true;
    post({ type: 'cancelled' });
    return;
  }

  if (data.type === 'extract') {
    cancelled = false;
    try {
      const { file, origin } = data;
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      let doc: ExtractedDocument | null = null;

      if (ext === 'pdf') {
        doc = await extractPdf(file, origin);
      } else if (ext === 'docx') {
        doc = await extractDocx(file);
      } else if (ext === 'pptx') {
        doc = await extractPptx(file);
      } else if (ext === 'txt' || ext === 'md') {
        doc = await extractTextFile(file);
      } else {
        throw new Error(
          `Định dạng .${ext || '?'} chưa được hỗ trợ. Vui lòng chọn file PDF, DOCX, PPTX hoặc TXT.`,
        );
      }

      if (cancelled || !doc) {
        post({ type: 'cancelled' });
        return;
      }

      post({ type: 'done', payload: doc });
    } catch (err) {
      if (cancelled) {
        post({ type: 'cancelled' });
        return;
      }
      post({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Không thể đọc tài liệu. Vui lòng thử file khác.',
      });
    }
  }
};

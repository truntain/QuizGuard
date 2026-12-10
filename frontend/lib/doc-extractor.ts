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

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

async function extractPdf(
  file: File,
  onProgress?: (p: ExtractProgress) => void,
): Promise<ExtractedDocument> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

  const arrayBuffer = await file.arrayBuffer();
  let pdfDoc: Awaited<ReturnType<typeof pdfjs.getDocument>['promise']>;
  try {
    pdfDoc = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('password')) {
      throw new Error(
        'File PDF đang được đặt mật khẩu. Vui lòng mở khóa trước khi tải lên.',
      );
    }
    throw new Error('Không thể đọc file PDF này. File có thể bị hỏng.');
  }

  const total = pdfDoc.numPages;
  const pages: ExtractedPage[] = [];
  let totalWords = 0;
  let scannedPageCount = 0;

  for (let pageNum = 1; pageNum <= total; pageNum++) {
    onProgress?.({
      current: pageNum,
      total,
      message: `Đang trích xuất trang ${pageNum}/${total}...`,
    });

    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();
    const rawText = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    let imageBase64: string | undefined;
    // Nếu trang PDF scan gần như không có lớp chữ -> render ảnh nén WebP gửi AI OCR
    if (rawText.length < 30 && typeof document !== 'undefined') {
      scannedPageCount++;
      try {
        const viewport = page.getViewport({ scale: 1.2 });
        const maxDim = 1024;
        const scale = Math.min(
          1,
          maxDim / Math.max(viewport.width, viewport.height),
        );
        const scaledViewport = page.getViewport({ scale: 1.2 * scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(scaledViewport.width);
        canvas.height = Math.round(scaledViewport.height);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({
            canvasContext: ctx,
            viewport: scaledViewport,
            canvas,
          }).promise;
          const dataUrl = canvas.toDataURL('image/webp', 0.75);
          imageBase64 = dataUrl.split(',')[1];
        }
      } catch {
        // Bỏ qua nếu không render được canvas
      }
    }

    const words = countWords(rawText);
    totalWords += words;
    pages.push({
      page: pageNum,
      text: rawText || `[Trang ${pageNum} dạng ảnh scan]`,
      ...(imageBase64 ? { imageBase64 } : {}),
    });
  }

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    pageCount: total,
    wordCount: totalWords,
    estimatedTokens: Math.round(totalWords * 1.45) + scannedPageCount * 258,
    scannedPageCount,
    pages,
  };
}

async function extractDocx(
  file: File,
  onProgress?: (p: ExtractProgress) => void,
): Promise<ExtractedDocument> {
  onProgress?.({ current: 1, total: 2, message: 'Đang đọc file DOCX...' });
  const mammoth = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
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

  onProgress?.({ current: 2, total: 2, message: 'Hoàn tất trích xuất DOCX' });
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

async function extractPptx(
  file: File,
  onProgress?: (p: ExtractProgress) => void,
): Promise<ExtractedDocument> {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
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
    onProgress?.({
      current: i + 1,
      total: slideFiles.length,
      message: `Đang đọc slide ${i + 1}/${slideFiles.length}...`,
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

async function extractTextFile(file: File): Promise<ExtractedDocument> {
  const fullText = (await file.text()).trim();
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

export async function extractDocumentInBrowser(
  file: File,
  onProgress?: (p: ExtractProgress) => void,
): Promise<ExtractedDocument> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return extractPdf(file, onProgress);
  if (ext === 'docx') return extractDocx(file, onProgress);
  if (ext === 'pptx') return extractPptx(file, onProgress);
  if (ext === 'txt' || ext === 'md') return extractTextFile(file);

  throw new Error(
    `Định dạng .${ext || '?'} chưa được hỗ trợ. Vui lòng chọn file PDF, DOCX, PPTX hoặc TXT.`,
  );
}

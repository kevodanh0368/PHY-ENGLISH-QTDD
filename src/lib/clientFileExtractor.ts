import JSZip from 'jszip';

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_m, dec: string) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function cleanExtractedText(raw: string): string {
  const altTextJunkPatterns = [
    /^\s*PPT\s*[-–—].*(?:PowerPoint|Presentation|free\s+download|ID:\s*\d+)/i,
    /^\s*(?:Image|Picture|Clipart|Illustration|Diagram|Photo)\s*(?:result\s+for|of)?[:\s-].*(?:shutterstock|istockphoto|dreamstime|vecteezy|slideserve|slideshare|pinterest|gettyimages|freepik|ID:\s*\d+)/i,
    /^\s*A\s+(?:picture|photo|diagram|screenshot|close-up)\s+containing\b.*$/i,
    /^\s*Description\s+automatically\s+generated\s*$/i,
    /^\s*https?:\/\/\S+\.(?:png|jpe?g|gif|webp|svg|bmp)(?:\?\S*)?\s*$/i,
    /^\s*(?:image|picture|media)\d+\.(?:png|jpe?g|gif|wmf|emf)\s*$/i,
  ];

  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((line) => {
      const t = line.trim();
      if (!t) return true;
      return !altTextJunkPatterns.some((re) => re.test(t));
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractTextFromRtf(raw: string): string {
  return cleanExtractedText(
    raw
      .replace(
        /\{\\(?:fonttbl|colortbl|stylesheet|info|pict|object|header|footer|fldinst)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/gi,
        ''
      )
      .replace(/\\u(-?\d+)\??/g, (_m, numStr: string) => {
        const n = Number(numStr);
        const code = n < 0 ? n + 65536 : n;
        return Number.isFinite(code) && code > 0 ? String.fromCharCode(code) : '';
      })
      .replace(/\\'([0-9a-fA-F]{2})/g, (_m, hex: string) =>
        String.fromCharCode(parseInt(hex, 16))
      )
      .replace(/\\(?:par|line)\b\s?/gi, '\n')
      .replace(/\\tab\b\s?/gi, ' ')
      .replace(/\\[a-zA-Z]+-?\d*\s?/g, '')
      .replace(/[{}]/g, '')
  );
}

function extractTextFromHtml(raw: string): string {
  return cleanExtractedText(
    decodeXmlEntities(
      raw
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<(?:\/p|\/div|\/tr|\/li|\/h[1-6]|br\s*\/?)>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
    )
  );
}

function extractTextFromLegacyDocBytes(bytes: Uint8Array): string {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const runs: string[] = [];
  let current = '';

  const isReadableChar = (code: number) =>
    code === 9 ||
    code === 10 ||
    code === 13 ||
    (code >= 32 && code <= 126) ||
    (code >= 0x00c0 && code <= 0x024f) ||
    (code >= 0x1e00 && code <= 0x1eff) ||
    (code >= 0x2010 && code <= 0x2026) ||
    (code >= 0x2200 && code <= 0x22ff);

  for (let i = 0; i + 1 < bytes.byteLength; i += 2) {
    const code = view.getUint16(i, true);
    if (isReadableChar(code)) {
      current += code === 13 ? '\n' : String.fromCharCode(code);
    } else {
      if (current.trim().length >= 12 && /[A-Za-zÀ-ỹ]{3,}/.test(current)) {
        runs.push(current.trim());
      }
      current = '';
    }
  }
  if (current.trim().length >= 12 && /[A-Za-zÀ-ỹ]{3,}/.test(current)) {
    runs.push(current.trim());
  }

  const oleNoise =
    /^(?:Root Entry|WordDocument|1Table|0Table|Data|CompObj|SummaryInformation|DocumentSummaryInformation|MsoDataStore|Times New Roman|Calibri|Cambria|Arial|Symbol|Wingdings|Normal|Heading\s*\d+|HYPERLINK|PAGEREF|TOC\b|MERGEFORMAT)/i;

  const filtered = runs
    .flatMap((run) => run.split('\n'))
    .map((line) => line.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 4 && !oleNoise.test(line));

  return cleanExtractedText(filtered.join('\n'));
}

async function extractFromZipArchive(buffer: ArrayBuffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);

  // Word .docx
  const wordDoc = zip.file('word/document.xml');
  if (wordDoc) {
    const xml = await wordDoc.async('string');
    const paragraphs = xml.split(/<\/w:p>/i);
    const lines: string[] = [];
    for (const p of paragraphs) {
      const withBreaks = p
        .replace(/<w:br\b[^>]*\/>/gi, '\n')
        .replace(/<w:tab\b[^>]*\/>/gi, ' ');
      const tokens: string[] = [];
      const regex = /<(?:w|m):t\b[^>]*>([\s\S]*?)<\/(?:w|m):t>/gi;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(withBreaks)) !== null) {
        tokens.push(decodeXmlEntities(match[1]));
      }
      const line = tokens.join('').replace(/[ \t]+/g, ' ').trim();
      if (line) lines.push(line);
    }
    return cleanExtractedText(lines.join('\n'));
  }

  // PowerPoint .pptx
  const slideEntries = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
      const numB = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
      return numA - numB;
    });

  if (slideEntries.length > 0) {
    const slideBlocks: string[] = [];
    for (let idx = 0; idx < slideEntries.length; idx++) {
      const entry = zip.file(slideEntries[idx]);
      if (!entry) continue;
      const xml = await entry.async('string');
      const paragraphs = xml.split(/<\/a:p>/i);
      const lines: string[] = [];
      for (const p of paragraphs) {
        const tokens: string[] = [];
        const regex = /<a:t\b[^>]*>([\s\S]*?)<\/a:t>/gi;
        let match: RegExpExecArray | null;
        while ((match = regex.exec(p)) !== null) {
          tokens.push(decodeXmlEntities(match[1]));
        }
        const line = tokens.join('').replace(/[ \t]+/g, ' ').trim();
        if (line) lines.push(line);
      }
      if (lines.length > 0) {
        slideBlocks.push(`Slide ${idx + 1}:\n${lines.join('\n')}`);
      }
    }
    return cleanExtractedText(slideBlocks.join('\n\n'));
  }

  return '';
}

/**
 * Attempts instant, zero-network client-side text extraction for DOCX, PPTX, TXT, MD, RTF, and simple DOC.
 * Returns null for PDF, images, or unreadable binary files so the caller can send them to the AI server OCR route.
 */
export async function tryExtractLessonTextLocally(file: File): Promise<string | null> {
  const lower = file.name.toLowerCase();
  const ext = lower.includes('.') ? lower.slice(lower.lastIndexOf('.')) : '';

  if (ext === '.pdf' || file.type === 'application/pdf') {
    return null;
  }
  if (
    file.type.startsWith('image/') ||
    ['.png', '.jpg', '.jpeg', '.webp', '.heic', '.bmp'].includes(ext)
  ) {
    return null;
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Plain text / Markdown
  if (ext === '.txt' || ext === '.md' || file.type === 'text/plain') {
    const text = cleanExtractedText(new TextDecoder('utf-8').decode(bytes));
    return text || null;
  }

  // RTF
  if (ext === '.rtf' || file.type === 'application/rtf' || file.type === 'text/rtf') {
    const raw = new TextDecoder('latin1').decode(bytes);
    const text = extractTextFromRtf(raw);
    return text || null;
  }

  // ZIP-based Office files (.docx, .pptx, or renamed .doc)
  const isZip =
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    bytes[2] === 0x03 &&
    bytes[3] === 0x04;
  if (isZip || ext === '.docx' || ext === '.pptx') {
    try {
      const text = await extractFromZipArchive(buffer);
      if (text.length >= 10) return text;
    } catch {
      return null;
    }
  }

  // Legacy .doc
  if (ext === '.doc' || file.type === 'application/msword') {
    const head = new TextDecoder('latin1').decode(bytes.subarray(0, 64)).trimStart().toLowerCase();
    if (head.startsWith('{\\rtf')) {
      const text = extractTextFromRtf(new TextDecoder('latin1').decode(bytes));
      if (text.length >= 20) return text;
    } else if (head.startsWith('<html') || head.startsWith('<!doctype') || head.includes('<body')) {
      const text = extractTextFromHtml(new TextDecoder('utf-8').decode(bytes));
      if (text.length >= 20) return text;
    } else {
      const text = extractTextFromLegacyDocBytes(bytes);
      if (text.length >= 40) return text;
    }
  }

  return null;
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      if (!base64) {
        reject(new Error('Không thể đọc dữ liệu tệp từ máy tính.'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Không thể đọc tệp từ máy tính.'));
    reader.readAsDataURL(file);
  });
}

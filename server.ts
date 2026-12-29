import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import PptxGenJS from 'pptxgenjs';
import QRCode from 'qrcode';
import { GoogleGenAI } from '@google/genai';
import { Packer } from 'docx';
import {
  evaluatePhysicsSpeechRubric,
  PHYSICS_IPA_DICT,
  SCORE_WEIGHTS,
} from './src/lib/speechRubric.ts';
import {
  PHYSICS_TRANSLATION_LOCK_RULES,
  auditTranslationFidelity,
} from './src/lib/translationFidelityAudit.ts';
import { buildSVStartupProposalDocument } from './src/lib/proposalDocxExport.ts';
import {
  buildTeacherGuideDocument,
  buildOnePageLeafletDocument,
  buildVideoScriptPhuLuc02Document,
  buildZoomFreeFallPlanDocument,
  buildLessonReviewEvidenceDocument,
  buildMultiLessonReviewPackDocument,
  type LessonReviewErrorRow,
  type LessonReviewEvidenceOptions,
} from './src/lib/promoDocsExport.ts';
import {
  buildBilingualLessonPlanDocument,
  type LessonDocxPayload,
} from './src/lib/lessonDocxExport.ts';
import {
  buildClusterPitch10MinDocument,
  buildIpaGlossaryLayer3Document,
} from './src/lib/clusterDefenseDocsExport.ts';
import { buildVideoPitch10MinStoryboardDocument } from './src/lib/videoPitch10MinDocxExport.ts';
import { buildSurveyPackDocument } from './src/lib/surveyPackDocxExport.ts';
import { buildEvidencePackDocument } from './src/lib/evidencePackDocxExport.ts';
import { buildJudgeQaPracticeDocument } from './src/lib/judgeQaDocxExport.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared Gemini clients (server-side only, never exposed to client)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Fast-failover v1 client (attempts: 1 prevents 32s SDK retry loops on 429 so failover happens in <100ms)
const fastAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
    retryOptions: { attempts: 1 },
  },
});

// Dedicated v1beta client for Gemini TTS & audio transcription
// attempts: 1 disables the SDK's 32s exponential retry loop on 429 quota limits so failover happens in <200ms
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
    retryOptions: { attempts: 1 },
  },
});

const TEXT_MODEL = 'gemini-4-hydrogen';
const FALLBACK_TEXT_MODEL = 'gemini-3.5-flash-lite';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const FALLBACK_TTS_MODEL = 'gemini-3.8-flash-tts';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '25mb' }));

// File upload handler (memory storage, 25 MB limit)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

function ensureApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Dịch vụ AI chưa sẵn sàng vì chưa có khóa GEMINI_API_KEY trên máy chủ.',
      code: 'AI_KEY_MISSING',
    });
    return false;
  }
  return true;
}

function parseJsonSafe<T>(raw: string | undefined, fallbackMsg: string): T {
  if (!raw) throw new Error(fallbackMsg);
  const trimmed = raw.trim().replace(/^```json\s*/i, '').replace(/```\s*$/, '');
  return JSON.parse(trimmed) as T;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, ms: number, label = 'timeout'): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`504 ${label} after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isTransientError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit') ||
    msg.includes('503') ||
    msg.includes('502') ||
    msg.includes('504') ||
    msg.includes('timeout') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('temporarily') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed')
  );
}

interface InteractionParams {
  input: unknown;
  system_instruction?: string;
  generation_config?: Record<string, unknown>;
  response_format?: Record<string, unknown>;
  store?: boolean;
}

interface NonStreamInteractionResult {
  output_text?: string;
  output_audio?: { data?: string; mime_type?: string };
}

// Circuit breaker: when primary model hits 503/high-demand/timeout, route immediately
// to secondary model for 2 minutes so requests stay fast and never hit gateway timeouts.
let primaryTextCooldownUntil = 0;
let primaryTtsCooldownUntil = 0;
let allTtsQuotaCooldownUntil = 0;

async function createTextInteraction(
  params: InteractionParams,
  options?: { primaryTimeoutMs?: number; fallbackTimeoutMs?: number }
): Promise<NonStreamInteractionResult> {
  const primaryTimeoutMs = options?.primaryTimeoutMs ?? 11_000;
  const fallbackTimeoutMs = options?.fallbackTimeoutMs ?? 24_000;
  const now = Date.now();

  const plan: Array<{ model: string; timeoutMs: number; delayMs: number }> =
    now < primaryTextCooldownUntil
      ? [
          { model: FALLBACK_TEXT_MODEL, timeoutMs: fallbackTimeoutMs, delayMs: 0 },
          { model: FALLBACK_TEXT_MODEL, timeoutMs: fallbackTimeoutMs, delayMs: 500 },
        ]
      : [
          { model: TEXT_MODEL, timeoutMs: primaryTimeoutMs, delayMs: 0 },
          { model: FALLBACK_TEXT_MODEL, timeoutMs: fallbackTimeoutMs, delayMs: 0 },
          { model: FALLBACK_TEXT_MODEL, timeoutMs: fallbackTimeoutMs, delayMs: 600 },
        ];

  let lastError: unknown;
  for (const step of plan) {
    if (step.delayMs > 0) {
      await sleep(step.delayMs);
    }
    try {
      const result = await withTimeout(
        ai.interactions.create({
          ...params,
          model: step.model,
          stream: false,
        } as unknown as Parameters<typeof ai.interactions.create>[0]),
        step.timeoutMs,
        'ai_request_timeout'
      );
      return result as unknown as NonStreamInteractionResult;
    } catch (err) {
      lastError = err;
      const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      const shouldFallback =
        isTransientError(err) || msg.includes('429') || msg.includes('resource_exhausted');
      if (step.model === TEXT_MODEL && shouldFallback) {
        primaryTextCooldownUntil = Date.now() + 120_000;
        continue;
      }
      if (!isTransientError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

// In-memory LRU cache for generated TTS PCM/WAV audio (makes repeat reads instant ~10ms)
const TTS_PCM_CACHE_MAX = 220;
const ttsPcmCache = new Map<string, Buffer>();
const ttsWavCache = new Map<string, { audioBase64: string; mimeType: string; voice: string; language: string }>();

function cacheTtsPcm(key: string, buf: Buffer) {
  if (ttsPcmCache.has(key)) ttsPcmCache.delete(key);
  ttsPcmCache.set(key, buf);
  if (ttsPcmCache.size > TTS_PCM_CACHE_MAX) {
    const oldest = ttsPcmCache.keys().next().value;
    if (oldest) ttsPcmCache.delete(oldest);
  }
}

function cacheTtsWav(
  key: string,
  val: { audioBase64: string; mimeType: string; voice: string; language: string }
) {
  if (ttsWavCache.has(key)) ttsWavCache.delete(key);
  ttsWavCache.set(key, val);
  if (ttsWavCache.size > TTS_PCM_CACHE_MAX) {
    const oldest = ttsWavCache.keys().next().value;
    if (oldest) ttsWavCache.delete(oldest);
  }
}

function buildPaceStyle(baseStyle: string, speed?: number): string {
  if (typeof speed !== 'number') {
    return `${baseStyle} Speak at a crisp, natural, fluent native teacher pace (around 160 words per minute): smooth connected speech, clear lively phrasing, brief natural pauses only at punctuation, authentic rising intonation on questions, and zero dragging or robotic stiffness.`;
  }
  if (speed <= 0.78) {
    return `${baseStyle} Speak clearly and slightly slower so learners can follow each term easily, while keeping natural human melody, smooth word linking, and warm conversational flow — never choppy or word-by-word.`;
  }
  if (speed <= 0.9) {
    return `${baseStyle} Speak at a steady, clear, natural classroom teaching pace with smooth connected speech, warm approachable tone, brief natural pauses at commas, and authentic rising intonation on questions.`;
  }
  if (speed >= 1.09) {
    return `${baseStyle} Speak at a brisk, lively, confident native teacher pace (around 180 words per minute) with effortless connected speech and energetic classroom flow.`;
  }
  return `${baseStyle} Speak at a crisp, fluent, completely natural native conversational pace (around 160 words per minute) with smooth word linking, lively classroom clarity, and zero drawn-out syllables.`;
}

function prepareTextForNaturalTts(raw: string): string {
  return raw
    .replace(/[*_`#]+/g, '')
    .replace(/\bm\/s²|\bm\/s\^2\b/gi, 'meters per second squared')
    .replace(/\bm\/s\b/g, 'meters per second')
    .replace(/°C\b/g, ' degrees Celsius')
    .replace(/°F\b/g, ' degrees Fahrenheit')
    .replace(/Ω/g, ' ohms')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 2000);
}

async function createAudioInteraction(
  params: InteractionParams
): Promise<NonStreamInteractionResult> {
  const now = Date.now();
  const plan: Array<{ model: string; timeoutMs: number; delayMs: number }> =
    now < primaryTtsCooldownUntil
      ? [{ model: FALLBACK_TTS_MODEL, timeoutMs: 14_000, delayMs: 0 }]
      : [
          { model: TTS_MODEL, timeoutMs: 9_000, delayMs: 0 },
          { model: FALLBACK_TTS_MODEL, timeoutMs: 14_000, delayMs: 0 },
        ];

  let lastError: unknown;
  for (const step of plan) {
    if (step.delayMs > 0) {
      await sleep(step.delayMs);
    }
    try {
      const result = await withTimeout(
        audioAi.interactions.create({
          ...params,
          model: step.model,
          stream: false,
        } as unknown as Parameters<typeof audioAi.interactions.create>[0]),
        step.timeoutMs,
        'tts_request_timeout'
      );
      return result as unknown as NonStreamInteractionResult;
    } catch (err) {
      lastError = err;
      if (step.model === TTS_MODEL && isTransientError(err)) {
        primaryTtsCooldownUntil = Date.now() + 120_000;
        continue;
      }
      if (!isTransientError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

function formatGeminiError(err: unknown): { status: number; message: string; code: string } {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  if (
    lower.includes('503') ||
    lower.includes('high demand') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded')
  ) {
    return {
      status: 503,
      message:
        'Hệ thống AI đang có lượng truy cập cao đột biến nên tạm thời bận. Thầy/cô vui lòng đợi 5–10 giây rồi bấm thử lại.',
      code: 'AI_HIGH_DEMAND',
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted')) {
    return {
      status: 429,
      message: 'Hệ thống AI tạm thời đạt giới hạn lượt gọi. Vui lòng thử lại sau ít phút.',
      code: 'RESOURCE_EXHAUSTED',
    };
  }
  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    return {
      status: 503,
      message: 'Không thể xác thực dịch vụ AI. Vui lòng kiểm tra cấu hình khóa API trên máy chủ.',
      code: 'API_KEY_ERROR',
    };
  }
  return {
    status: 500,
    message: 'Hệ thống AI gặp sự cố tạm thời khi xử lí yêu cầu. Thầy/cô vui lòng thử lại sau giây lát.',
    code: 'AI_PROCESSING_ERROR',
  };
}

// Supported natural Gemini TTS voice profiles (explicitly verified voices)
interface VoiceProfile {
  id: string;
  label: string;
  accent: 'en-GB' | 'en-US';
  gender: 'female' | 'male';
  voice: string;
  style: string;
  description: string;
}

const VOICE_PROFILES: Record<string, VoiceProfile> = {
  'en-GB-female': {
    id: 'en-GB-female',
    label: 'Giọng nữ Anh – Anh (Ấm áp · Mặc định)',
    accent: 'en-GB',
    gender: 'female',
    voice: 'Kore',
    style:
      'A real, warm, articulate British female Physics teacher speaking fluently and engagingly to her class. Natural human voice with lively conversational melody, effortless Modern RP accent, fluid phrasing, and crisp unforced pronunciation of scientific terms.',
    description: 'Ấm áp, tự nhiên, tốc độ chuẩn bản xứ Anh – Anh như giáo viên thật, dễ nghe và rõ thuật ngữ Vật lí.',
  },
  'en-US-female': {
    id: 'en-US-female',
    label: 'Giọng nữ Anh – Mỹ (Mượt tự nhiên)',
    accent: 'en-US',
    gender: 'female',
    voice: 'Zephyr',
    style:
      'A real, friendly, warm American female Physics teacher speaking smoothly and briskly to her students. Clear, pleasant human timbre, natural fluent rhythm, effortless connected speech, and engaging classroom warmth.',
    description: 'Rất mượt, rõ ràng và tự nhiên như người bản xứ Mỹ, dễ bắt nhịp luyện nói đuổi.',
  },
  'en-GB-male': {
    id: 'en-GB-male',
    label: 'Giọng nam Anh – Anh (Trầm ấm)',
    accent: 'en-GB',
    gender: 'male',
    voice: 'Charon',
    style:
      'A real, confident, warm British male Physics teacher with a clear baritone voice. Engaging, natural conversational delivery like a lively BBC science presenter speaking to students, fluid and completely human.',
    description: 'Trầm ấm, truyền cảm, mạch lạc chuẩn Anh – Anh, rất dễ nghe khi phát biểu định luật.',
  },
  'en-US-male': {
    id: 'en-US-male',
    label: 'Giọng nam Anh – Mỹ (Thân thiện)',
    accent: 'en-US',
    gender: 'male',
    voice: 'Puck',
    style:
      'A real, approachable, friendly American male Physics teacher speaking naturally and energetically in class. Fluent everyday human cadence, effortless word linking, and lively engaging classroom tone.',
    description: 'Thân thiện, tự nhiên, ngữ điệu bản xứ Mỹ mượt mà và sinh động khi đứng lớp.',
  },
};

const STUDENT_VOICES: Record<string, { voice: string; language: string; style: string }> = {
  struggling: {
    voice: 'Zephyr',
    language: 'en-US',
    style: 'Natural, polite high school student asking a genuine clarification question in class with smooth conversational flow.',
  },
  average: {
    voice: 'Puck',
    language: 'en-US',
    style: 'Natural, curious high school student speaking smoothly and spontaneously during a bilingual Physics lesson.',
  },
  advanced: {
    voice: 'Charon',
    language: 'en-GB',
    style: 'Confident, articulate high school Physics honors student asking a thoughtful conceptual question with smooth native cadence.',
  },
  critical: {
    voice: 'Fenrir',
    language: 'en-GB',
    style: 'Analytical, poised high school student politely questioning an assumption in Physics with natural British intonation.',
  },
  strong_english: {
    voice: 'Kore',
    language: 'en-GB',
    style: 'Fluent, expressive high school student speaking effortlessly with silky-smooth native rhythm and asking a detailed question.',
  },
};

// Health & voice catalog endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    voices: Object.values(VOICE_PROFILES).map(({ id, label, accent, gender, description }) => ({
      id,
      label,
      accent,
      gender,
      description,
    })),
  });
});

function cleanExtractedLessonText(raw: string): string {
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

function decodeUploadedFileName(rawName: string): string {
  try {
    // Multer often decodes UTF-8 filenames as latin1; recover clean Vietnamese characters when detected
    if (/[ÃÂÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö]/.test(rawName)) {
      const recovered = Buffer.from(rawName, 'latin1').toString('utf8');
      if (!recovered.includes('\uFFFD')) {
        return recovered;
      }
    }
  } catch {
    // ignore
  }
  return rawName;
}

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

async function extractTextFromDocxXml(buffer: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) return '';
  const xml = await docFile.async('string');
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
  return cleanExtractedLessonText(lines.join('\n'));
}

async function extractTextFromPptx(buffer: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const slideEntries = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
      const numB = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
      return numA - numB;
    });

  const slideBlocks: string[] = [];
  for (let idx = 0; idx < slideEntries.length; idx++) {
    const file = zip.file(slideEntries[idx]);
    if (!file) continue;
    const xml = await file.async('string');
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
  return cleanExtractedLessonText(slideBlocks.join('\n\n'));
}

function extractTextFromRtf(raw: string): string {
  return cleanExtractedLessonText(
    raw
      .replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|pict|object|header|footer|fldinst)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/gi, '')
      .replace(/\\u(-?\d+)\??/g, (_m, numStr: string) => {
        const n = Number(numStr);
        const code = n < 0 ? n + 65536 : n;
        return Number.isFinite(code) && code > 0 ? String.fromCharCode(code) : '';
      })
      .replace(/\\'([0-9a-fA-F]{2})/g, (_m, hex: string) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/\\(?:par|line)\b\s?/gi, '\n')
      .replace(/\\tab\b\s?/gi, ' ')
      .replace(/\\[a-zA-Z]+-?\d*\s?/g, '')
      .replace(/[{}]/g, '')
  );
}

function extractTextFromHtmlString(raw: string): string {
  return cleanExtractedLessonText(
    decodeXmlEntities(
      raw
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<(?:\/p|\/div|\/tr|\/li|\/h[1-6]|br\s*\/?)>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
    )
  );
}

function extractTextFromLegacyDocBinary(buffer: Buffer): string {
  // Scan UTF-16LE text runs (which preserve Vietnamese Unicode in Word 97-2003 .doc)
  const utf16Runs: string[] = [];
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

  for (let i = 0; i + 1 < buffer.length; i += 2) {
    const code = buffer.readUInt16LE(i);
    if (isReadableChar(code)) {
      current += code === 13 ? '\n' : String.fromCharCode(code);
    } else {
      if (current.trim().length >= 12 && /[A-Za-zÀ-ỹ]{3,}/.test(current)) {
        utf16Runs.push(current.trim());
      }
      current = '';
    }
  }
  if (current.trim().length >= 12 && /[A-Za-zÀ-ỹ]{3,}/.test(current)) {
    utf16Runs.push(current.trim());
  }

  const oleNoise =
    /^(?:Root Entry|WordDocument|1Table|0Table|Data|CompObj|SummaryInformation|DocumentSummaryInformation|MsoDataStore|Times New Roman|Calibri|Cambria|Arial|Symbol|Wingdings|Normal|Heading\s*\d+|HYPERLINK|PAGEREF|TOC\b|MERGEFORMAT)/i;

  const filtered = utf16Runs
    .flatMap((run) => run.split('\n'))
    .map((line) => line.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 4 && !oleNoise.test(line));

  return cleanExtractedLessonText(filtered.join('\n'));
}

async function extractLessonBuffer(
  buffer: Buffer,
  rawFileName: string,
  mimeType: string,
  res: Response
): Promise<{ text: string; fileName: string; fileType: string } | null> {
  const displayName = decodeUploadedFileName(rawFileName || 'giao-an');
  const lowerName = displayName.toLowerCase();
  const ext = path.extname(lowerName);
  const safeMime = (mimeType || '').toLowerCase();
  const isZipMagic =
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04;

  // Plain text / Markdown / RTF
  if (ext === '.txt' || ext === '.md' || safeMime === 'text/plain') {
    const text = cleanExtractedLessonText(buffer.toString('utf-8'));
    if (!text) {
      res.status(400).json({ error: 'Tệp văn bản không có nội dung.' });
      return null;
    }
    return { text, fileName: displayName, fileType: ext === '.md' ? 'MD' : 'TXT' };
  }

  if (ext === '.rtf' || safeMime === 'application/rtf' || safeMime === 'text/rtf') {
    const text = extractTextFromRtf(buffer.toString('latin1'));
    if (!text) {
      res.status(400).json({ error: 'Không trích xuất được văn bản từ tệp RTF này.' });
      return null;
    }
    return { text, fileName: displayName, fileType: 'RTF' };
  }

  // PowerPoint (.pptx)
  if (
    ext === '.pptx' ||
    safeMime === 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ) {
    const text = await extractTextFromPptx(buffer);
    if (!text) {
      res.status(400).json({ error: 'Không đọc được văn bản từ tệp PowerPoint PPTX này.' });
      return null;
    }
    return { text, fileName: displayName, fileType: 'PPTX' };
  }

  // Word (.docx) with robust JSZip XML fallback (including Word Math <m:t> equations)
  if (
    ext === '.docx' ||
    safeMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    (ext === '.doc' && isZipMagic)
  ) {
    let text = '';
    try {
      const result = await mammoth.extractRawText({ buffer });
      text = cleanExtractedLessonText(result.value);
    } catch {
      text = '';
    }
    if (!text || text.length < 20) {
      try {
        const fallbackXmlText = await extractTextFromDocxXml(buffer);
        if (fallbackXmlText.length > text.length) {
          text = fallbackXmlText;
        }
      } catch {
        // keep whatever mammoth found
      }
    }
    if (!text) {
      res.status(400).json({
        error:
          'Không đọc được văn bản từ tệp Word DOCX này (có thể tệp chỉ chứa ảnh chụp hoặc bị đặt mật khẩu). Thầy/cô có thể lưu sang PDF hoặc sao chép dán trực tiếp vào ô nội dung.',
      });
      return null;
    }
    return { text, fileName: displayName, fileType: 'DOCX' };
  }

  // Legacy Word (.doc) — handles RTF/HTML disguised as .doc and Word 97-2003 OLE binary
  if (ext === '.doc' || safeMime === 'application/msword') {
    const headAscii = buffer.subarray(0, 64).toString('latin1').trimStart().toLowerCase();
    let text = '';
    if (headAscii.startsWith('{\\rtf')) {
      text = extractTextFromRtf(buffer.toString('latin1'));
    } else if (
      headAscii.startsWith('<html') ||
      headAscii.startsWith('<!doctype') ||
      headAscii.includes('<body')
    ) {
      text = extractTextFromHtmlString(buffer.toString('utf-8'));
    } else {
      text = extractTextFromLegacyDocBinary(buffer);
    }
    if (!text || text.length < 20) {
      res.status(400).json({
        error:
          'Tệp Word đời cũ (.doc) này bị mã hóa nhị phân nên không đọc trực tiếp được. Thầy/cô vui lòng mở trong Word → chọn "Lưu thành" (Save As) định dạng .docx hoặc .pdf rồi tải lại, hoặc dán trực tiếp nội dung vào ô bên dưới.',
      });
      return null;
    }
    return { text, fileName: displayName, fileType: 'DOC' };
  }

  // PDF (.pdf)
  if (ext === '.pdf' || safeMime === 'application/pdf') {
    if (!ensureApiKey(res)) return null;
    const base64Pdf = buffer.toString('base64');
    const interaction = await createTextInteraction(
      {
        input: [
          {
            type: 'document',
            mime_type: 'application/pdf',
            data: base64Pdf,
          },
          {
            type: 'text',
            text: 'Trích xuất toàn bộ nội dung giáo án Vật lí từ tệp PDF này sang văn bản tiếng Việt rõ ràng. Giữ nguyên cấu trúc mục tiêu, tiến trình dạy học (Công văn 5512 nếu có), công thức toán học (viết bằng LaTeX trong $...$), kí hiệu vectơ, chỉ số trên/dưới, bảng biểu. Không tự ý sửa kiến thức Vật lí. Chỉ trả về văn bản giáo án đã trích xuất, không thêm lời mở đầu hay nhận xét.',
          },
        ],
        generation_config: { thinking_level: 'low' },
        store: false,
      },
      { primaryTimeoutMs: 28_000, fallbackTimeoutMs: 45_000 }
    );
    const text = cleanExtractedLessonText(interaction.output_text?.trim() || '');
    if (!text) {
      res.status(422).json({ error: 'Không thể trích xuất nội dung từ tệp PDF này.' });
      return null;
    }
    return { text, fileName: displayName, fileType: 'PDF' };
  }

  // Lesson plan photos / scans (.png, .jpg, .jpeg, .webp)
  const imageMimeMap: Record<string, string> = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
  };
  const resolvedImageMime =
    imageMimeMap[ext] || (safeMime.startsWith('image/') ? safeMime : '');
  if (resolvedImageMime) {
    if (!ensureApiKey(res)) return null;
    const base64Img = buffer.toString('base64');
    const interaction = await createTextInteraction(
      {
        input: [
          {
            type: 'image',
            mime_type: resolvedImageMime,
            data: base64Img,
          },
          {
            type: 'text',
            text: 'Đọc và trích xuất toàn bộ nội dung giáo án / trang sách Vật lí trong ảnh này sang văn bản tiếng Việt rõ ràng. Giữ nguyên cấu trúc đề mục, câu hỏi, công thức Vật lí (viết bằng LaTeX trong $...$). Chỉ trả về văn bản đã trích xuất, không thêm lời giải thích.',
          },
        ],
        generation_config: { thinking_level: 'low' },
        store: false,
      },
      { primaryTimeoutMs: 25_000, fallbackTimeoutMs: 40_000 }
    );
    const text = cleanExtractedLessonText(interaction.output_text?.trim() || '');
    if (!text) {
      res.status(422).json({ error: 'Không đọc được chữ từ ảnh giáo án này.' });
      return null;
    }
    return { text, fileName: displayName, fileType: 'IMAGE' };
  }

  res.status(400).json({
    error: `Định dạng "${ext || 'không xác định'}" chưa được hỗ trợ. Vui lòng chọn tệp Word (.docx, .doc), PowerPoint (.pptx), PDF (.pdf), ảnh chụp (.png, .jpg) hoặc văn bản (.txt, .rtf).`,
  });
  return null;
}

// 1. Extract text from uploaded DOCX / DOC / PPTX / PDF / Image / TXT / RTF / MD lesson plan (multipart)
app.post('/api/lesson-plans/extract', upload.single('file'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({
        error: 'Vui lòng chọn tệp giáo án (DOCX, DOC, PPTX, PDF, ảnh chụp hoặc TXT).',
      });
      return;
    }
    const extracted = await extractLessonBuffer(file.buffer, file.originalname, file.mimetype, res);
    if (extracted) {
      res.json(extracted);
    }
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// 1b. JSON base64 lesson extraction endpoint (proxy-proof alternative to multipart/form-data)
app.post('/api/lesson-plans/extract-base64', async (req: Request, res: Response) => {
  try {
    const { fileName, mimeType, dataBase64 } = req.body as {
      fileName?: string;
      mimeType?: string;
      dataBase64?: string;
    };
    if (!dataBase64 || typeof dataBase64 !== 'string') {
      res.status(400).json({ error: 'Thiếu dữ liệu tệp cần trích xuất.' });
      return;
    }
    const buffer = Buffer.from(dataBase64, 'base64');
    if (buffer.length === 0) {
      res.status(400).json({ error: 'Tệp tải lên không có dữ liệu.' });
      return;
    }
    const extracted = await extractLessonBuffer(
      buffer,
      fileName || 'giao-an',
      mimeType || 'application/octet-stream',
      res
    );
    if (extracted) {
      res.json(extracted);
    }
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

function splitLessonIntoChunks(rawText: string, maxChunkChars = 2600): string[] {
  const normalized = rawText.replace(/\r\n/g, '\n').trim().slice(0, 36000);
  if (normalized.length <= maxChunkChars) {
    return [normalized];
  }

  const lines = normalized.split('\n');
  const headingRegex =
    /^\s*(?:(?:I|II|III|IV|V|VI|VII|VIII|IX|X)\.\s+|(?:A|B|C|D)\.\s+|Hoạt động\s+\d|HOẠT ĐỘNG\s+\d|PHIẾU HỌC TẬP|Phiếu học tập|BÀI TẬP|Bài tập|MỤC TIÊU|THIẾT BỊ|TIẾN TRÌNH|KẾ HOẠCH BÀI DẠY|\d+\.\s+[A-ZÀ-Ỹ])/u;

  const blocks: string[] = [];
  let currentBlock: string[] = [];

  for (const line of lines) {
    if (headingRegex.test(line) && currentBlock.join('\n').trim().length >= 250) {
      blocks.push(currentBlock.join('\n').trim());
      currentBlock = [line];
    } else {
      currentBlock.push(line);
    }
  }
  if (currentBlock.join('\n').trim()) {
    blocks.push(currentBlock.join('\n').trim());
  }

  const chunks: string[] = [];
  let buffer = '';

  const flushBuffer = () => {
    if (buffer.trim()) {
      chunks.push(buffer.trim());
      buffer = '';
    }
  };

  for (const block of blocks) {
    if (block.length > maxChunkChars) {
      flushBuffer();
      const paragraphs = block.split(/\n{2,}/);
      let sub = '';
      for (const p of paragraphs) {
        if ((sub + '\n\n' + p).length > maxChunkChars && sub.trim()) {
          chunks.push(sub.trim());
          sub = p;
        } else {
          sub = sub ? `${sub}\n\n${p}` : p;
        }
      }
      if (sub.trim()) {
        for (let i = 0; i < sub.length; i += maxChunkChars) {
          chunks.push(sub.slice(i, i + maxChunkChars).trim());
        }
      }
      continue;
    }

    if ((buffer + '\n\n' + block).length > maxChunkChars && buffer.trim()) {
      flushBuffer();
      buffer = block;
    } else {
      buffer = buffer ? `${buffer}\n\n${block}` : block;
    }
  }
  flushBuffer();

  if (chunks.length > 8) {
    const merged: string[] = [];
    const groupSize = Math.ceil(chunks.length / 8);
    for (let i = 0; i < chunks.length; i += groupSize) {
      merged.push(chunks.slice(i, i + groupSize).join('\n\n'));
    }
    return merged;
  }
  return chunks;
}

// 2. Convert Vietnamese Physics lesson plan to complete bilingual teaching kit
app.post('/api/ai/convert-lesson', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const {
      sourceText,
      grade,
      textbook,
      lessonTitle,
      periods,
      englishLevel,
      englishRatio,
    } = req.body as {
      sourceText?: string;
      grade?: string;
      textbook?: string;
      lessonTitle?: string;
      periods?: number;
      englishLevel?: 'basic' | 'intermediate' | 'advanced';
      englishRatio?: number;
    };

    if (!sourceText || typeof sourceText !== 'string' || sourceText.trim().length < 20) {
      res.status(400).json({ error: 'Nội dung giáo án quá ngắn (cần tối thiểu 20 kí tự).' });
      return;
    }

    const levelMap: Record<string, string> = {
      basic: 'Cơ bản: câu tiếng Anh ngắn gọn, cấu trúc đơn giản, dễ đọc to và dễ nhớ khi đứng lớp.',
      intermediate: 'Trung cấp: diễn đạt tiếng Anh tự nhiên, lưu loát, chuẩn ngôn ngữ lớp học song ngữ.',
      advanced: 'Nâng cao: tiếng Anh học thuật chuẩn xác về Vật lí và phương pháp sư phạm quốc tế.',
    };
    const ratio = Math.min(100, Math.max(10, Number(englishRatio) || 50));
    const levelDesc = levelMap[englishLevel || 'basic'] || levelMap.basic;
    const cleanedSource = cleanExtractedLessonText(sourceText);
    const chunks = splitLessonIntoChunks(cleanedSource, 2600);

    // Pipeline A: Translate 100% of EVERY chunk faithfully into 2-column bilingualSections (no skipping or summarizing!)
    const translateSystemInstruction = `Bạn là chuyên gia chuyển đổi giáo án Vật lí THPT song ngữ Việt – Anh chuẩn Công văn 5512 của dự án PHY-ENGLISH.
NGUYÊN TẮC TUYỆT ĐỐI BẮT BUỘC:
1. KHÔNG ĐƯỢC TÓM TẮT, KHÔNG CẮT BỚT, KHÔNG BỎ SÓT BẤT KÌ NỘI DUNG NÀO của giáo án gốc.
2. Tách mỗi mục / hoạt động rõ ràng trong đoạn văn bản gốc thành một phần tử riêng trong mảng bilingualSections (ví dụ: I. Mục tiêu, II. Thiết bị dạy học và học liệu, Hoạt động 1: Khởi động, Hoạt động 2: Hình thành kiến thức mới [hoặc từng mục 2.1, 2.2...], Hoạt động 3: Luyện tập, Hoạt động 4: Vận dụng, Phiếu học tập, v.v.).
3. Với mỗi mục:
   - contentVi: GIỮ NGUYÊN ĐẦY ĐỦ 100% nội dung tiếng Việt của mục đó (mọi gạch đầu dòng, câu hỏi, bước tổ chức hoạt động, công thức, đáp án, bài tập). Giữ rõ từng dòng / gạch đầu dòng bằng dấu xuống dòng (\\n).
   - contentEn: DỊCH ĐẦY ĐỦ 100% SANG TIẾNG ANH (trình độ: ${levelDesc}) khớp từng ý, từng dòng, từng công thức tương ứng với contentVi. ĐẶC BIỆT: cố gắng giữ SỐ DÒNG (\\n) VÀ THỨ TỰ Ý của contentEn khớp 1-1 với contentVi để hai cột luôn căn ngang hàng từng câu/từng ý rõ ràng.
4. LỌC BỎ RÁC MÔ TẢ ẢNH (ALT-TEXT) TỪ FILE WORD: Tự động bỏ qua hoàn toàn các dòng rác sinh ra từ ảnh chèn trong Word như "PPT - ... PowerPoint Presentation - ID:...", "free download", "Description automatically generated", tên tệp ảnh hoặc đường link ảnh không phải nội dung dạy học.

${PHYSICS_TRANSLATION_LOCK_RULES}`;

    const chunkPromises = chunks.map((chunkText, idx) =>
      createTextInteraction(
        {
          input: `Đây là PHẦN ${idx + 1}/${chunks.length} của giáo án Vật lí ${grade || '10'} – Bài "${lessonTitle || 'Bài học Vật lí'}" (${textbook || 'SGK Vật lí THPT'}).
Hãy chuyển đổi ĐẦY ĐỦ 100% đoạn văn bản sau thành các mục song ngữ 2 cột (bilingualSections) mà KHÔNG cắt bỏ bất kỳ ý nào:

${chunkText}`,
          system_instruction: translateSystemInstruction,
          generation_config: { thinking_level: 'low' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                verificationFlags: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      originalExcerpt: { type: 'string' },
                      concernVi: { type: 'string' },
                      suggestionVi: { type: 'string' },
                    },
                    required: ['originalExcerpt', 'concernVi', 'suggestionVi'],
                  },
                },
                bilingualSections: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      headingVi: { type: 'string' },
                      headingEn: { type: 'string' },
                      sectionType: { type: 'string' },
                      contentVi: { type: 'string' },
                      contentEn: { type: 'string' },
                    },
                    required: [
                      'id',
                      'headingVi',
                      'headingEn',
                      'sectionType',
                      'contentVi',
                      'contentEn',
                    ],
                  },
                },
              },
              required: ['verificationFlags', 'bilingualSections'],
            },
          },
        },
        { primaryTimeoutMs: 16_000, fallbackTimeoutMs: 28_000 }
      ).then((resChunk) =>
        parseJsonSafe<{
          verificationFlags?: Array<{
            originalExcerpt: string;
            concernVi: string;
            suggestionVi: string;
          }>;
          bilingualSections?: Array<{
            id: string;
            headingVi: string;
            headingEn: string;
            sectionType: string;
            contentVi: string;
            contentEn: string;
          }>;
        }>(resChunk.output_text, `Không dịch được phần ${idx + 1} của giáo án.`)
      )
    );

    // Pipeline B: Generate complete speaking & rehearsal kit in PARALLEL with Pipeline A
    const kitSystemInstruction = `Bạn là chuyên gia sư phạm Vật lí THPT song ngữ Việt – Anh của dự án PHY-ENGLISH.
Dựa trên toàn bộ giáo án Vật lí sau, hãy xây dựng bộ ngữ liệu tập giảng đầy đủ và bám sát nội dung bài học:
1. teachingScript: 6–10 lời giảng trực tiếp của giáo viên xuyên suốt cả tiết học (từ Khởi động, Hình thành kiến thức, Thí nghiệm/Ví dụ, Luyện tập đến Tổng kết), ngắn gọn, tự nhiên, có dấu ngắt nhịp và phiên âm IPA đầy đủ (/.../).
2. terms: 8–14 thuật ngữ Vật lí trọng tâm trong bài kèm phiên âm IPA, nghĩa tiếng Việt, định nghĩa tiếng Anh ngắn gọn, ví dụ câu trên lớp và hướng dẫn phát âm tiếng Việt.
3. formulas: TẤT CẢ công thức Vật lí xuất hiện trong bài (viết LaTeX sạch không bọc $ để KaTeX hiển thị đẹp), có đủ 2 cách đọc tiếng Anh tự nhiên (mathReading và physicsMeaning) KÈM phiên âm IPA đầy đủ (mathReadingIpa, physicsMeaningIpa).
4. laws: các định luật, định nghĩa, tính chất Vật lí chính trong bài ở 3 mức độ (levelEasy, levelClassroom, levelAcademic) KÈM phiên âm IPA đầy đủ cho cả 3 mức.
   NGUYÊN TẮC CHÍNH XÁC CHUYÊN MÔN VẬT LÍ CHO formulaLatex:
   - CHỈ điền formulaLatex khi bản thân định luật/định nghĩa đó có biểu thức toán học tương ứng trực tiếp (ví dụ: Định luật II Newton -> \\vec{a} = \\frac{\\vec{F}}{m}, Định luật Ôm -> I = \\frac{U}{R}).
   - Đối với ĐỊNH NGHĨA ĐỊNH TÍNH hoặc khái niệm không có công thức định nghĩa trực tiếp (ví dụ: "Sự rơi tự do là sự rơi chỉ dưới tác dụng của trọng lực", "Định luật I Newton", "Đặc điểm chuyển động rơi tự do"), BẮT BUỘC để formulaLatex là chuỗi rỗng "" — TUYỆT ĐỐI KHÔNG tự ý gắn công thức hệ quả (như v = gt hay h = \\frac{1}{2}gt^2) vào mục định nghĩa!
5. classroomPhrases: 8–10 câu giao tiếp điều khiển lớp học gắn với bài học KÈM phiên âm IPA.
6. studentQuestions: 6–8 câu hỏi học sinh hay thắc mắc về bài này kèm câu trả lời mẫu của giáo viên và phiên âm IPA đầy đủ.
7. practiceRoadmap: 4–5 bước luyện tập trước giờ lên lớp.
Điều chỉnh độ khó theo trình độ yêu cầu (${levelDesc}) và tỉ lệ tiếng Anh ${ratio}%.`;

    const kitPromise = createTextInteraction(
      {
        input: `Xây dựng bộ ngữ liệu tập giảng (kịch bản lời giảng, thuật ngữ, công thức, định luật, câu giao tiếp, hỏi đáp học sinh, lộ trình luyện tập) cho bài học:
- Khối lớp: Vật lí ${grade || '10'}
- Bộ sách giáo khoa: ${textbook || 'Kết nối tri thức với cuộc sống'}
- Tên bài học: ${lessonTitle || 'Bài học Vật lí'}
- Số tiết: ${periods || 2}
- Trình độ tiếng Anh: ${englishLevel || 'basic'}
- Tỉ lệ tiếng Anh: ${ratio}%

NỘI DUNG GIÁO ÁN TIẾNG VIỆT:
${cleanedSource.slice(0, 16000)}`,
        system_instruction: kitSystemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              teachingScript: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    stage: { type: 'string' },
                    vietnameseCue: { type: 'string' },
                    englishSpeech: { type: 'string' },
                    ipa: { type: 'string' },
                    deliveryTipVi: { type: 'string' },
                  },
                  required: ['id', 'stage', 'vietnameseCue', 'englishSpeech', 'ipa', 'deliveryTipVi'],
                },
              },
              terms: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    termEn: { type: 'string' },
                    ipa: { type: 'string' },
                    meaningVi: { type: 'string' },
                    definitionEn: { type: 'string' },
                    exampleEn: { type: 'string' },
                    pronunciationGuideVi: { type: 'string' },
                    confusableNoteVi: { type: 'string' },
                  },
                  required: [
                    'id',
                    'termEn',
                    'ipa',
                    'meaningVi',
                    'definitionEn',
                    'exampleEn',
                    'pronunciationGuideVi',
                  ],
                },
              },
              formulas: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    titleVi: { type: 'string' },
                    latex: { type: 'string' },
                    mathReading: { type: 'string' },
                    mathReadingIpa: { type: 'string' },
                    physicsMeaning: { type: 'string' },
                    physicsMeaningIpa: { type: 'string' },
                    unitsNoteVi: { type: 'string' },
                  },
                  required: [
                    'id',
                    'titleVi',
                    'latex',
                    'mathReading',
                    'mathReadingIpa',
                    'physicsMeaning',
                    'physicsMeaningIpa',
                    'unitsNoteVi',
                  ],
                },
              },
              laws: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    nameVi: { type: 'string' },
                    nameEn: { type: 'string' },
                    statementVi: { type: 'string' },
                    formulaLatex: { type: 'string' },
                    conditionsVi: { type: 'string' },
                    exampleEn: { type: 'string' },
                    levelEasy: { type: 'string' },
                    levelEasyIpa: { type: 'string' },
                    levelClassroom: { type: 'string' },
                    levelClassroomIpa: { type: 'string' },
                    levelAcademic: { type: 'string' },
                    levelAcademicIpa: { type: 'string' },
                  },
                  required: [
                    'id',
                    'nameVi',
                    'nameEn',
                    'statementVi',
                    'conditionsVi',
                    'exampleEn',
                    'levelEasy',
                    'levelEasyIpa',
                    'levelClassroom',
                    'levelClassroomIpa',
                    'levelAcademic',
                    'levelAcademicIpa',
                  ],
                },
              },
              classroomPhrases: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    category: { type: 'string' },
                    english: { type: 'string' },
                    ipa: { type: 'string' },
                    vietnamese: { type: 'string' },
                  },
                  required: ['id', 'category', 'english', 'ipa', 'vietnamese'],
                },
              },
              studentQuestions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    studentType: { type: 'string' },
                    questionEn: { type: 'string' },
                    questionIpa: { type: 'string' },
                    questionVi: { type: 'string' },
                    sampleAnswerEn: { type: 'string' },
                    sampleAnswerIpa: { type: 'string' },
                    sampleAnswerVi: { type: 'string' },
                  },
                  required: [
                    'id',
                    'studentType',
                    'questionEn',
                    'questionIpa',
                    'questionVi',
                    'sampleAnswerEn',
                    'sampleAnswerIpa',
                    'sampleAnswerVi',
                  ],
                },
              },
              practiceRoadmap: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    step: { type: 'integer' },
                    titleVi: { type: 'string' },
                    durationMinutes: { type: 'integer' },
                    focusVi: { type: 'string' },
                  },
                  required: ['step', 'titleVi', 'durationMinutes', 'focusVi'],
                },
              },
            },
            required: [
              'teachingScript',
              'terms',
              'formulas',
              'laws',
              'classroomPhrases',
              'studentQuestions',
              'practiceRoadmap',
            ],
          },
        },
      },
      { primaryTimeoutMs: 18_000, fallbackTimeoutMs: 30_000 }
    ).then((resKit) =>
      parseJsonSafe<Record<string, unknown>>(
        resKit.output_text,
        'AI không trả về bộ ngữ liệu tập giảng hợp lệ.'
      )
    );

    const [chunkResults, kitResult] = await Promise.all([
      Promise.all(chunkPromises),
      kitPromise,
    ]);

    const allSections: Array<{
      id: string;
      headingVi: string;
      headingEn: string;
      sectionType: string;
      contentVi: string;
      contentEn: string;
    }> = [];
    const allFlags: Array<{
      originalExcerpt: string;
      concernVi: string;
      suggestionVi: string;
    }> = [];

    chunkResults.forEach((chunkData, chunkIdx) => {
      const secs = chunkData.bilingualSections || [];
      if (secs.length === 0) {
        allSections.push({
          id: `sec-fallback-${chunkIdx + 1}`,
          headingVi: `Phần ${chunkIdx + 1} của giáo án`,
          headingEn: `Lesson Plan Part ${chunkIdx + 1}`,
          sectionType: 'Nội dung giáo án',
          contentVi: chunks[chunkIdx],
          contentEn: '(Đang chờ dịch bổ sung — thầy/cô có thể bấm Sửa hoặc Dịch lại toàn văn)',
        });
      } else {
        secs.forEach((sec) => {
          allSections.push({
            ...sec,
            id: `sec-${allSections.length + 1}`,
          });
        });
      }
      if (chunkData.verificationFlags && chunkData.verificationFlags.length > 0) {
        allFlags.push(...chunkData.verificationFlags);
      }
    });

    // Tự động đối chiếu bản dịch tiếng Anh với bản gốc tiếng Việt bằng bộ quy tắc lập trình
    // (kiểm tra dịch thiếu dòng, lệch cặp thuật ngữ Vật lí dễ nhầm, rơi số liệu/đơn vị SI)
    const deterministicFlags = auditTranslationFidelity(allSections);
    const mergedFlags = [...deterministicFlags];
    const existingExcerpts = new Set(
      deterministicFlags.map((f) => `${f.originalExcerpt.toLowerCase()}::${f.concernVi.slice(0, 40).toLowerCase()}`)
    );
    for (const aiFlag of allFlags) {
      const key = `${(aiFlag.originalExcerpt || '').toLowerCase()}::${(aiFlag.concernVi || '').slice(0, 40).toLowerCase()}`;
      if (!existingExcerpts.has(key) && mergedFlags.length < 25) {
        existingExcerpts.add(key);
        mergedFlags.push(aiFlag);
      }
    }

    res.json({
      verificationFlags: mergedFlags,
      bilingualSections: allSections,
      ...kitResult,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// 2b. Auto-translate a single edited Vietnamese lesson section to keep the 2-column bilingual plan in sync
app.post('/api/ai/translate-section', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const {
      headingVi,
      contentVi,
      previousHeadingVi,
      previousHeadingEn,
      previousContentVi,
      previousContentEn,
      grade,
      textbook,
      lessonTitle,
      englishLevel,
    } = req.body as {
      headingVi?: string;
      contentVi?: string;
      previousHeadingVi?: string;
      previousHeadingEn?: string;
      previousContentVi?: string;
      previousContentEn?: string;
      grade?: string;
      textbook?: string;
      lessonTitle?: string;
      englishLevel?: 'basic' | 'intermediate' | 'advanced';
    };

    if (!contentVi || typeof contentVi !== 'string' || !contentVi.trim()) {
      res.status(400).json({ error: 'Nội dung tiếng Việt không được để trống.' });
      return;
    }

    const levelMap: Record<string, string> = {
      basic: 'Cơ bản: câu tiếng Anh ngắn gọn, cấu trúc đơn giản, dễ đọc to và dễ nhớ khi đứng lớp.',
      intermediate: 'Trung cấp: diễn đạt tiếng Anh tự nhiên, lưu loát, chuẩn ngôn ngữ lớp học song ngữ.',
      advanced: 'Nâng cao: tiếng Anh học thuật chuẩn xác về Vật lí và phương pháp sư phạm quốc tế.',
    };
    const levelDesc = levelMap[englishLevel || 'basic'] || levelMap.basic;

    // Split Vietnamese content into exact non-empty lines so every added/edited line is 100% translated 1-to-1
    const viLines = contentVi
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const numberedViLines = viLines.map((line, i) => `[${i + 1}] ${line}`).join('\n');

    const systemInstruction = `Bạn là chuyên gia chuyển đổi giáo án Vật lí THPT song ngữ Việt – Anh chuẩn Công văn 5512 của dự án PHY-ENGLISH.
Nhiệm vụ: Giáo viên vừa CHỈNH SỬA hoặc THÊM CÂU MỚI trong cột tiếng Việt của một mục giáo án. Hãy dịch ĐẦY ĐỦ 100% tiêu đề (headingEn) và TỪNG DÒNG tiếng Việt (linesEn) sang tiếng Anh (${levelDesc}).
NGUYÊN TẮC TUYỆT ĐỐI BẮT BUỘC:
1. Mảng linesEn PHẢI CÓ ĐÚNG ${viLines.length} PHẦN TỬ, tương ứng chính xác 1-1 với từng dòng [1]..[${viLines.length}] của bản tiếng Việt mới. KHÔNG BAO GIỜ ĐƯỢC BỎ SÓT dòng mới thêm, KHÔNG gộp dòng, KHÔNG giữ lại dòng đã bị xóa.
2. Giữ dấu gạch đầu dòng ("- " hoặc "• ") nếu dòng tiếng Việt tương ứng có dấu gạch đầu dòng.
3. Không lặp lại số thứ tự "[1]", "[2]" trong chuỗi kết quả của linesEn.
4. Giữ nguyên kí hiệu đại lượng, số liệu, công thức Vật lí và đơn vị SI chuẩn xác.

${PHYSICS_TRANSLATION_LOCK_RULES}`;

    const promptParts = [
      `Ngữ cảnh: Vật lí ${grade || '10'} – "${lessonTitle || 'Bài học Vật lí'}" (${textbook || 'SGK Vật lí THPT'}).`,
      headingVi?.trim() ? `TIÊU ĐỀ TIẾNG VIỆT MỚI:\n${headingVi.trim()}` : '',
      `DANH SÁCH ${viLines.length} DÒNG TIẾNG VIỆT MỚI (BẮT BUỘC DỊCH ĐỦ CẢ ${viLines.length} DÒNG VÀO MẢNG linesEn):\n${numberedViLines}`,
      previousHeadingVi && previousHeadingEn
        ? `Tham chiếu tiêu đề cũ: "${previousHeadingVi}" -> "${previousHeadingEn}"`
        : '',
      previousContentVi && previousContentEn
        ? `Tham chiếu bản cũ (chỉ để giữ văn phong cho các dòng chưa đổi; các dòng mới/sửa PHẢI dịch mới chính xác):\n[EN cũ]\n${previousContentEn.slice(0, 1800)}`
        : '',
    ].filter(Boolean);

    const requestPayload = {
      input: promptParts.join('\n\n'),
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text' as const,
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headingEn: { type: 'string' },
            linesEn: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['headingEn', 'linesEn'],
        },
      },
    };

    // Fast path: gemini-helium with minimal thinking (~1–2s), instant fallback to gemini-3.5-flash-lite
    const fastModels: Array<{ model: string; thinking?: 'minimal'; timeoutMs: number }> = [
      { model: 'gemini-helium', thinking: 'minimal', timeoutMs: 9_000 },
      { model: FALLBACK_TEXT_MODEL, timeoutMs: 14_000 },
    ];

    let outputText: string | undefined;
    let lastErr: unknown;
    for (const candidate of fastModels) {
      try {
        const interaction = await withTimeout(
          fastAi.interactions.create({
            ...requestPayload,
            model: candidate.model,
            stream: false,
            ...(candidate.thinking
              ? { generation_config: { thinking_level: candidate.thinking } }
              : {}),
          } as Parameters<typeof fastAi.interactions.create>[0]),
          candidate.timeoutMs
        );
        outputText = (interaction as NonStreamInteractionResult).output_text;
        if (outputText && outputText.trim()) break;
      } catch (err) {
        lastErr = err;
        console.warn(`[translate-section] ${candidate.model} failed:`, err instanceof Error ? err.message : err);
      }
    }

    if (!outputText || !outputText.trim()) {
      throw lastErr || new Error('Không thể dịch tự động đoạn giáo án vừa sửa.');
    }

    const parsed = parseJsonSafe<{ headingEn?: string; linesEn?: string[]; contentEn?: string }>(
      outputText,
      'Không thể dịch tự động đoạn giáo án vừa sửa.'
    );

    const cleanedLines = Array.isArray(parsed.linesEn)
      ? parsed.linesEn
          .map((l) => String(l ?? '').replace(/^\[\d+\]\s*/, '').trim())
          .filter(Boolean)
      : [];

    const finalContentEn =
      cleanedLines.length > 0
        ? cleanedLines.join('\n')
        : (parsed.contentEn || '').trim();

    if (!finalContentEn) {
      throw new Error('AI chưa trả về nội dung tiếng Anh cho đoạn giáo án này. Thầy/cô vui lòng thử lại.');
    }

    res.json({
      headingEn: (parsed.headingEn || previousHeadingEn || headingVi || '').trim(),
      contentEn: finalContentEn,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// 3. Quick Translate (1 focused classroom-ready Physics English translation)
app.post('/api/ai/quick-translate', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { vietnameseText, lessonContext } = req.body as {
      vietnameseText?: string;
      lessonContext?: string;
    };
    if (!vietnameseText || !vietnameseText.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập câu tiếng Việt cần dịch.' });
      return;
    }

    const interaction = await createTextInteraction({
      input: `Câu tiếng Việt giáo viên Vật lí muốn nói trên lớp: "${vietnameseText.trim()}"\nNgữ cảnh bài học (nếu có): ${lessonContext || 'Lớp học Vật lí THPT song ngữ'}.`,
      system_instruction:
        'Bạn là chuyên gia tiếng Anh sư phạm Vật lí THPT. Chuyển câu tiếng Việt sang ĐÚNG 1 câu tiếng Anh chuẩn đứng lớp: tự nhiên, ngắn gọn, dễ bật miệng nói ngay trên bục giảng và chính xác 100% thuật ngữ Vật lí (không dịch quá hàn lâm dài dòng, không sai cặp thuật ngữ dễ nhầm như velocity/speed, mass/weight, force/pressure). BẮT BUỘC trả về: translationEn, phiên âm IPA đầy đủ cho cả câu (ipa), 2–4 từ khó hoặc thuật ngữ cần chú ý trọng âm kèm phiên âm IPA và mẹo đọc tiếng Việt (difficultWords), và 1–2 cách nói thay thế ngắn gọn (alternativesEn).',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            result: {
              type: 'object',
              properties: {
                labelVi: { type: 'string' },
                translationEn: { type: 'string' },
                ipa: { type: 'string' },
                difficultWords: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      word: { type: 'string' },
                      ipa: { type: 'string' },
                      noteVi: { type: 'string' },
                    },
                    required: ['word', 'ipa', 'noteVi'],
                  },
                },
                alternativesEn: { type: 'array', items: { type: 'string' } },
              },
              required: ['labelVi', 'translationEn', 'ipa', 'difficultWords', 'alternativesEn'],
            },
          },
          required: ['result'],
        },
      },
    });

    const parsed = parseJsonSafe<Record<string, unknown>>(
      interaction.output_text,
      'Không nhận được bản dịch hợp lệ.'
    );
    res.json(parsed);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// 4. High-quality Natural AI Voice (Gemini TTS v1beta)
// 4a. Streaming Gemini TTS (Raw 24kHz 16-bit PCM — first audio chunk plays in <1s)
app.post('/api/ai/tts-stream', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { text, voiceId, studentPersona } = req.body as {
      text?: string;
      voiceId?: string;
      studentPersona?: string;
    };

    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Thiếu văn bản cần đọc.' });
      return;
    }

    const cleanText = prepareTextForNaturalTts(text);
    const studentVoice = studentPersona ? STUDENT_VOICES[studentPersona] : undefined;
    const profile = VOICE_PROFILES[voiceId || 'en-GB-female'] || VOICE_PROFILES['en-GB-female'];

    const language = studentVoice ? studentVoice.language : profile.accent;
    const voice = studentVoice ? studentVoice.voice : profile.voice;
    const baseStyle = studentVoice ? studentVoice.style : profile.style;
    // Generate at crisp natural 1.0x pace so default live streaming plays at 1.0x native pitch,
    // and cached replays adjust playbackRate with preservesPitch=true at 0ms.
    const style = buildPaceStyle(baseStyle, 1.0);
    const cacheKey = `v6::${language}::${voice}::${cleanText}`;

    const cachedPcm = ttsPcmCache.get(cacheKey);
    if (cachedPcm) {
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-store');
      res.end(cachedPcm);
      return;
    }

    if (Date.now() < allTtsQuotaCooldownUntil) {
      res.status(429).json({
        error: 'Giọng đọc AI tạm bận trong giây lát, hệ thống đang chuyển kênh dự phòng.',
        code: 'TTS_QUOTA_COOLDOWN',
      });
      return;
    }

    const modelsToTry =
      Date.now() < primaryTtsCooldownUntil
        ? [FALLBACK_TTS_MODEL]
        : [TTS_MODEL, FALLBACK_TTS_MODEL];

    let stream: AsyncIterable<{ event_type?: string; delta?: { type?: string; data?: string } }> | null =
      null;
    let lastStreamErr: unknown = null;
    let quotaHitCount = 0;

    for (const modelToUse of modelsToTry) {
      try {
        stream = await withTimeout(
          (audioAi.interactions.create as unknown as (
            body: Record<string, unknown>,
            opts?: { maxRetries?: number }
          ) => Promise<AsyncIterable<{ event_type?: string; delta?: { type?: string; data?: string } }>>)(
            {
              model: modelToUse,
              input: [
                {
                  type: 'text',
                  text: cleanText,
                  annotations: [
                    {
                      type: 'speech_metadata',
                      style,
                    },
                  ],
                },
              ],
              response_format: { type: 'audio' },
              generation_config: {
                speech_config: [
                  {
                    language,
                    voice,
                  },
                ],
              },
              stream: true,
              store: false,
            },
            { maxRetries: 0 }
          ),
          7_000,
          'tts_stream_open_timeout'
        );
        break;
      } catch (err) {
        lastStreamErr = err;
        const errMsg = (err instanceof Error ? err.message : String(err)).toLowerCase();
        const isQuota = errMsg.includes('429') || errMsg.includes('rate limit') || errMsg.includes('quota');
        if (isQuota) quotaHitCount += 1;
        if (modelToUse === TTS_MODEL && (isTransientError(err) || isQuota)) {
          primaryTtsCooldownUntil = Date.now() + (isQuota ? 60_000 : 45_000);
          continue;
        }
        if (isQuota && quotaHitCount >= modelsToTry.length) {
          allTtsQuotaCooldownUntil = Date.now() + 30_000;
        }
        throw err;
      }
    }

    if (!stream) {
      throw lastStreamErr || new Error('TTS stream unavailable');
    }

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    res.flushHeaders?.();

    const collected: Buffer[] = [];
    for await (const event of stream) {
      if (res.writableEnded) break;
      if (event.event_type === 'step.delta' && event.delta?.type === 'audio' && event.delta.data) {
        const chunk = Buffer.from(event.delta.data, 'base64');
        if (chunk.length > 0) {
          collected.push(chunk);
          res.write(chunk);
        }
      }
    }

    if (collected.length > 0) {
      cacheTtsPcm(cacheKey, Buffer.concat(collected));
    }
    res.end();
  } catch (err) {
    const errMsg = (err instanceof Error ? err.message : String(err)).toLowerCase();
    if (errMsg.includes('429') || errMsg.includes('rate limit') || errMsg.includes('quota')) {
      allTtsQuotaCooldownUntil = Date.now() + 25_000;
    } else if (isTransientError(err)) {
      primaryTtsCooldownUntil = Date.now() + 45_000;
    }
    if (!res.headersSent) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    } else if (!res.writableEnded) {
      res.end();
    }
  }
});

// 4b. Unary Gemini TTS (with server-side LRU cache fallback)
app.post('/api/ai/tts', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { text, voiceId, speed, studentPersona } = req.body as {
      text?: string;
      voiceId?: string;
      speed?: number;
      studentPersona?: string;
    };

    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Thiếu văn bản cần đọc.' });
      return;
    }

    const cleanText = prepareTextForNaturalTts(text);
    const studentVoice = studentPersona ? STUDENT_VOICES[studentPersona] : undefined;
    const profile = VOICE_PROFILES[voiceId || 'en-GB-female'] || VOICE_PROFILES['en-GB-female'];

    const language = studentVoice ? studentVoice.language : profile.accent;
    const voice = studentVoice ? studentVoice.voice : profile.voice;
    const effectiveSpeed = typeof speed === 'number' ? speed : 1.0;
    const style = buildPaceStyle(studentVoice ? studentVoice.style : profile.style, effectiveSpeed);
    const cacheKey = `v6::${language}::${voice}::${effectiveSpeed}::${cleanText}`;

    const cachedWav = ttsWavCache.get(cacheKey);
    if (cachedWav) {
      res.json({
        audioBase64: cachedWav.audioBase64,
        mimeType: cachedWav.mimeType,
        voiceUsed: cachedWav.voice,
        accent: cachedWav.language,
      });
      return;
    }

    const interaction = await createAudioInteraction({
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language,
            voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({
        error: 'Dịch vụ giọng đọc AI không trả về dữ liệu âm thanh. Vui lòng thử lại.',
        code: 'EMPTY_TTS_AUDIO',
      });
      return;
    }

    const mimeType = audio.mime_type || 'audio/wav';
    cacheTtsWav(cacheKey, { audioBase64: audio.data, mimeType, voice, language });

    res.json({
      audioBase64: audio.data,
      mimeType,
      voiceUsed: voice,
      accent: language,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// 5. Ultra-Fast High-Accuracy Multimodal Acoustic Speech Evaluation (~1.5-2.8s)
// Primary: gemini-3.5-flash-lite (thinking_level: minimal, high quota, ~1.6-2.5s)
// Secondary: gemini-4-hydrogen (thinking_level: low, high quota, ~4-5s)
// Tertiary: gemini-helium (thinking_level: low)
// Plus hybrid deterministic rubric cross-check so scores are NEVER inflated and NEVER fail with 429 hangs.
const speechModelCooldownUntil = new Map<string, number>();

function clampScore(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function buildIpaReferenceBlock(targetText: string): string {
  const words = targetText
    .toLowerCase()
    .replace(/[^a-z'\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const seen = new Set<string>();
  const hints: string[] = [];
  for (const w of words) {
    if (seen.has(w)) continue;
    seen.add(w);
    const entry = PHYSICS_IPA_DICT[w];
    if (entry) {
      hints.push(`"${w}"=${entry.ipa} (${entry.stressTipVi})`);
    }
  }
  return hints.length > 0 ? `\nIPA chuẩn: ${hints.join('; ')}` : '';
}

app.post('/api/ai/evaluate-speech', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const {
      audioBase64,
      mimeType,
      targetText,
      contextType,
      physicsTopic,
      durationSec,
      browserTranscript,
    } = req.body as {
      audioBase64?: string;
      mimeType?: string;
      targetText?: string;
      contextType?: string;
      physicsTopic?: string;
      durationSec?: number;
      browserTranscript?: string;
    };

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      res.status(400).json({ error: 'Không nhận được dữ liệu ghi âm.' });
      return;
    }

    const safeMime = (mimeType || 'audio/webm').split(';')[0] || 'audio/webm';
    const cleanTarget = (targetText || '').trim();
    const targetWords = cleanTarget
      .replace(/[^a-zA-Z0-9'\s-]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
    const isShortTerm = targetWords.length > 0 && targetWords.length <= 3;

    const tryFastTranscribe = async (): Promise<boolean> => {
      const transcribeCooldown = speechModelCooldownUntil.get('gemini-3.5-transcribe') ?? 0;
      if (Date.now() < transcribeCooldown) return false;
      try {
        const interaction = await withTimeout(
          audioAi.interactions.create({
            model: 'gemini-3.5-transcribe',
            input: [
              {
                type: 'audio',
                mime_type: safeMime,
                data: audioBase64,
              },
              {
                type: 'text',
                text: 'Transcribe the exact spoken English sounds/words verbatim without auto-correcting mispronounced vowels or dropped -s/-ed endings. Return empty text if silent.',
              },
            ],
            store: false,
          } as unknown as Parameters<typeof audioAi.interactions.create>[0]),
          4_000,
          'speech_transcribe_timeout'
        );

        const transcript =
          (interaction as unknown as NonStreamInteractionResult).output_text?.trim() || '';
        res.json(
          evaluatePhysicsSpeechRubric({
            transcript,
            targetText: cleanTarget,
            durationSec,
            source: 'ai',
          })
        );
        return true;
      } catch (tErr) {
        const msg = (tErr instanceof Error ? tErr.message : String(tErr)).toLowerCase();
        if (msg.includes('429') || msg.includes('rate limit') || msg.includes('quota')) {
          speechModelCooldownUntil.set('gemini-3.5-transcribe', Date.now() + 5 * 60_000);
        }
        console.warn('[evaluate-speech] gemini-3.5-transcribe failover:', msg.slice(0, 140));
        return false;
      }
    };

    // Fast Path A (Sentences >= 4 words): gemini-3.5-transcribe (~0.7s, zero tail latency spikes,
    // zero silence hallucination) + deterministic calibrated PHY-ENGLISH rubric (<1ms).
    if (cleanTarget && !isShortTerm) {
      const done = await tryFastTranscribe();
      if (done) return;
    }

    // Fast Path B (Isolated 1-3 word Physics terms, or fallback if transcribe is unavailable):
    // Direct multimodal acoustic check (vowels/stress/endings) with tight timeout so it never hangs.
    if (cleanTarget) {
      const ipaRefBlock = buildIpaReferenceBlock(cleanTarget);
      const compactPrompt = [
        `Listen to audio FIRST; NEVER copy Target if silent/noise/different words, and NEVER auto-correct pronunciation errors.`,
        `Target: "${cleanTarget}" (${contextType || (isShortTerm ? 'Thuật ngữ Vật lí' : 'Câu giao tiếp/giảng bài')}${physicsTopic ? `, ${physicsTopic}` : ''}).${ipaRefBlock}`,
        isShortTerm
          ? `Short term (1-3 words): Do NOT penalize speed (WPM). Judge vowels, primary stress, and ending consonants strictly (wrong vowel like "ecceleration" or wrong stress => pron 45-68, stress 40-68, add to b with st="i").`
          : `Classroom sentence: Check every word, ending -s/-ed, linking, stress, clarity, and natural rhythm.`,
        `Return compact JSON:`,
        `- t: "en" (English voice) | "other" (Vietnamese/other) | "silent" (silence/noise only)`,
        `- h: exact verbatim words/sounds heard (omit skipped words; keep mispronounced vowels)`,
        `- s: 5 integers on 0-100 scale [pronunciation, wordStress, intonation, clarity, fluency]`,
        `- b: ONLY mispronounced ("i") or missing ("m") words (empty [] if all words clear), max 6 items [{w, st:"i"|"m", n:"ngắn gọn tiếng Việt có dấu"}]`,
        `- tip: 1 câu góp ý ngắn tiếng Việt có dấu (<=16 từ)`,
      ].join('\n');

      const compactSchema = {
        type: 'object',
        properties: {
          t: {
            type: 'string',
            enum: ['en', 'other', 'silent'],
          },
          h: { type: 'string' },
          s: { type: 'array', items: { type: 'integer' } },
          b: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                w: { type: 'string' },
                st: { type: 'string', enum: ['i', 'm'] },
                n: { type: 'string' },
              },
              required: ['w', 'st'],
            },
          },
          tip: { type: 'string' },
        },
        required: ['t', 'h', 's', 'b', 'tip'],
      };

      const candidateModels: Array<{
        model: string;
        thinkingLevel: 'minimal' | 'low';
        timeoutMs: number;
      }> = isShortTerm
        ? [{ model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', timeoutMs: 3_200 }]
        : [
            { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', timeoutMs: 4_500 },
            { model: 'gemini-helium', thinkingLevel: 'minimal', timeoutMs: 6_000 },
          ];

      const now = Date.now();
      const activeModels = candidateModels.filter(
        (m) => (speechModelCooldownUntil.get(m.model) ?? 0) <= now
      );
      const plan = activeModels.length > 0 ? activeModels : candidateModels.slice(0, 1);

      for (const step of plan) {
        try {
          const acousticRes = await withTimeout(
            fastAi.interactions.create({
              model: step.model,
              input: [
                {
                  type: 'audio',
                  mime_type: safeMime,
                  data: audioBase64,
                },
                {
                  type: 'text',
                  text: compactPrompt,
                },
              ],
              system_instruction:
                'Strict English phonetician for Vietnamese Physics teachers. Judge vowels, stress, and ending consonants directly from audio acoustics. Never hallucinate speech from silence or auto-correct mistakes. Output minimal JSON with accented Vietnamese notes.',
              generation_config: { thinking_level: step.thinkingLevel },
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: compactSchema,
              },
              store: false,
            } as unknown as Parameters<typeof fastAi.interactions.create>[0]),
            step.timeoutMs,
            `speech_acoustic_timeout_${step.model}`
          );

          const rawJson = (acousticRes as unknown as NonStreamInteractionResult).output_text;
          const parsed = parseJsonSafe<{
            t: 'en' | 'other' | 'silent';
            h: string;
            s: number[];
            b: Array<{ w: string; st: 'i' | 'm'; n?: string }>;
            tip: string;
          }>(rawJson, 'Invalid compact acoustic JSON');

          const heard = (parsed.h || '').trim();
          if (parsed.t === 'silent' || !heard) {
            const emptyEval = evaluatePhysicsSpeechRubric({
              transcript: '',
              targetText: cleanTarget,
              durationSec,
              source: 'ai',
            });
            res.json(emptyEval);
            return;
          }

          // Hybrid cross-check (<1ms): align verbatim transcript against target, attach official IPA,
          // and overlay AI's direct acoustic detections from parsed.b so zero accuracy is lost.
          const rubricRef = evaluatePhysicsSpeechRubric({
            transcript: heard,
            targetText: cleanTarget,
            durationSec,
            source: 'ai',
          });

          const rubricWords = rubricRef.wordFeedback ?? [];
          const rubricBreakdown = rubricRef.scoreBreakdown;
          const aiIssues = (parsed.b || []).slice(0, 6);
          const aiIssueByKey = new Map<string, { w: string; st: 'improve' | 'missing'; n?: string }>();
          for (const item of aiIssues) {
            const key = (item.w || '').toLowerCase().replace(/[^a-z]/g, '');
            if (!key) continue;
            aiIssueByKey.set(key, {
              w: item.w,
              st: item.st === 'm' ? 'missing' : 'improve',
              n: item.n?.trim() || undefined,
            });
          }

          const seenKeys = new Set<string>();
          const mergedWordFeedback = rubricWords.map((wf) => {
            const key = wf.word.toLowerCase().replace(/[^a-z]/g, '');
            seenKeys.add(key);
            const aiHit = aiIssueByKey.get(key);
            if (!aiHit) return wf;
            const dict = PHYSICS_IPA_DICT[key];
            return {
              ...wf,
              status: aiHit.st,
              ipa: wf.ipa || dict?.ipa,
              noteVi:
                aiHit.n ||
                wf.noteVi ||
                (aiHit.st === 'missing'
                  ? dict
                    ? `Chưa nghe rõ · ${dict.stressTipVi}`
                    : 'Chưa nghe rõ hoặc bỏ sót'
                  : dict?.stressTipVi || 'Cần chỉnh lại nguyên âm/âm cuối rõ hơn'),
            };
          });

          // Include any AI-detected acoustic issue not already in rubric's top-8 slice
          for (const [key, aiHit] of aiIssueByKey.entries()) {
            if (seenKeys.has(key)) continue;
            seenKeys.add(key);
            const dict = PHYSICS_IPA_DICT[key];
            mergedWordFeedback.unshift({
              word: aiHit.w,
              status: aiHit.st,
              ipa: dict?.ipa,
              noteVi:
                aiHit.n ||
                (aiHit.st === 'missing'
                  ? dict
                    ? `Chưa nghe rõ · ${dict.stressTipVi}`
                    : 'Chưa nghe rõ hoặc bỏ sót'
                  : dict?.stressTipVi || 'Cần chỉnh lại nguyên âm/âm cuối rõ hơn'),
            });
          }

          // Sort issues first (missing -> improve -> good) and cap at 10 chips
          const statusRank = { missing: 0, improve: 1, good: 2 } as const;
          mergedWordFeedback.sort((a, b) => statusRank[a.status] - statusRank[b.status]);
          const finalWordFeedback = mergedWordFeedback.slice(0, 10);

          // Extract 5 AI acoustic scores (guard against accidental 0-10 scale output)
          const rawScores = (Array.isArray(parsed.s) ? parsed.s : []).slice(0, 5);
          const looksLikeTenScale =
            parsed.t === 'en' &&
            rawScores.length >= 3 &&
            rawScores.every((n) => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 10) &&
            (rubricRef.overallScore ?? 0) >= 40;
          const s = looksLikeTenScale ? rawScores.map((n) => Math.round(n * 10)) : rawScores;

          let pron = clampScore(s[0], rubricBreakdown?.pronunciation ?? 0);
          let stress = clampScore(s[1], rubricBreakdown?.wordStress ?? 0);
          let inton = clampScore(s[2], rubricBreakdown?.intonation ?? 0);
          let clarity = clampScore(s[3], rubricBreakdown?.clarity ?? 0);
          let fluency = clampScore(s[4], rubricBreakdown?.fluency ?? 0);

          // Cross-check cap against deterministic rubric when words are clearly missing or off-target
          if (rubricRef.overallScore !== null && rubricBreakdown && rubricBreakdown.clarity < 75) {
            pron = Math.min(pron, Math.max(rubricBreakdown.pronunciation + 10, 45));
            clarity = Math.min(clarity, rubricBreakdown.clarity + 8);
            fluency = Math.min(fluency, rubricBreakdown.fluency + 12);
          }

          if (parsed.t === 'other') {
            pron = Math.min(pron, 35);
            stress = Math.min(stress, 35);
            clarity = Math.min(clarity, 35);
            fluency = Math.min(fluency, 35);
            inton = Math.min(inton, 35);
          }

          const improveWords = finalWordFeedback.filter((w) => w.status === 'improve');
          const missingWords = finalWordFeedback.filter((w) => w.status === 'missing');
          const goodWords = finalWordFeedback.filter((w) => w.status === 'good');

          // Consistency guardrail for isolated terms: never award 85-100 if any term needs improvement
          if (isShortTerm) {
            if (missingWords.length > 0 && missingWords.length >= targetWords.length) {
              pron = Math.min(pron, 40);
              stress = Math.min(stress, 40);
              clarity = Math.min(clarity, 42);
              fluency = Math.min(fluency, 45);
              inton = Math.min(inton, 45);
            } else if (missingWords.length > 0) {
              pron = Math.min(pron, 62);
              stress = Math.min(stress, 64);
              clarity = Math.min(clarity, 65);
            } else if (improveWords.length > 0) {
              pron = Math.min(pron, 70);
              stress = Math.min(stress, 72);
              clarity = Math.min(clarity, 74);
            }
          }

          const overallScore = clampScore(
            Math.round(pron * SCORE_WEIGHTS.pronunciation) +
              Math.round(stress * SCORE_WEIGHTS.wordStress) +
              Math.round(clarity * SCORE_WEIGHTS.clarity) +
              Math.round(fluency * SCORE_WEIGHTS.fluency) +
              Math.round(inton * SCORE_WEIGHTS.intonation)
          );

          const issueWords = [...improveWords, ...missingWords];
          const issueNames = issueWords.slice(0, 3).map((w) => w.word);
          const totalTracked = Math.max(1, finalWordFeedback.length);

          let overallSummaryVi = '';
          if (overallScore >= 90) {
            overallSummaryVi = `Xuất sắc (${goodWords.length}/${totalTracked} từ chuẩn) — phát âm rõ, đúng trọng âm, tự tin dùng ngay trên lớp.`;
          } else if (overallScore >= 80) {
            overallSummaryVi = `Tốt (${goodWords.length}/${totalTracked} từ chuẩn) — rõ ràng, học sinh dễ theo kịp${issueNames.length ? `; chỉnh nhẹ: ${issueNames.join(', ')}` : ''}.`;
          } else if (overallScore >= 65) {
            overallSummaryVi = `Khá – Đạt yêu cầu đứng lớp (${goodWords.length}/${totalTracked} từ chuẩn); cần luyện rõ hơn: ${issueNames.join(', ') || 'trọng âm & âm cuối'}.`;
          } else if (overallScore >= 50) {
            overallSummaryVi = `Trung bình (${goodWords.length}/${totalTracked} từ chuẩn) — còn lệch âm hoặc trọng âm ở: ${issueNames.join(', ') || 'từ khóa chính'}.`;
          } else {
            overallSummaryVi = `Cần luyện thêm (${goodWords.length}/${totalTracked} từ chuẩn) — hãy nghe mẫu chậm 0,85× và đọc rõ từng cụm âm.`;
          }

          const suggestionsVi: string[] = [];
          if (parsed.tip?.trim()) suggestionsVi.push(parsed.tip.trim());
          if (issueWords.length > 0 && suggestionsVi.length < 2) {
            const firstIssue = issueWords[0];
            suggestionsVi.push(
              firstIssue.noteVi
                ? `${firstIssue.word}: ${firstIssue.noteVi}`
                : `Nghe lại mẫu và đọc rõ từ "${firstIssue.word}".`
            );
          }
          if (suggestionsVi.length === 0) {
            suggestionsVi.push('Phát âm chuẩn xác, rõ ràng — giữ vững phong độ này khi đứng lớp.');
          }

          const detectedMistakes = issueWords.slice(0, 2).map((w) => {
            const key = w.word.toLowerCase().replace(/[^a-z]/g, '');
            const dict = PHYSICS_IPA_DICT[key];
            return {
              category: (dict ? 'terminology' : 'pronunciation') as
                | 'pronunciation'
                | 'terminology',
              spokenContent: w.status === 'missing' ? `(Bỏ sót "${w.word}")` : heard,
              suggestedCorrection: w.word,
              explanationVi:
                w.noteVi ||
                (dict
                  ? `Phiên âm: ${dict.ipa} · ${dict.stressTipVi}`
                  : `Luyện rõ nguyên âm, trọng âm và âm cuối của "${w.word}".`),
            };
          });

          res.json({
            transcript: heard,
            confidenceLevel: overallScore >= 40 ? 'high' : 'medium',
            confidenceReasonVi:
              'Đã phân tích âm học trực tiếp (nguyên âm, trọng âm, âm cuối) tốc độ cao bằng AI.',
            overallScore,
            scoreBreakdown: {
              pronunciation: pron,
              wordStress: stress,
              intonation: inton,
              clarity,
              fluency,
            },
            wordFeedback: finalWordFeedback,
            overallSummaryVi,
            intelligibilityNoteVi:
              overallScore >= 65
                ? 'Đạt yêu cầu giảng dạy song ngữ cho giáo viên không chuyên — học sinh dễ nghe hiểu.'
                : 'Cần luyện thêm nguyên âm/trọng âm ở tốc độ chậm 0,85× để đạt mốc 65/100 trở lên.',
            criteria: {
              pronunciation:
                issueNames.length === 0
                  ? `Phát âm chuẩn xác ${goodWords.length}/${totalTracked} từ.`
                  : `Chuẩn ${goodWords.length}/${totalTracked} từ; cần chỉnh rõ: ${issueNames.join(', ')}.`,
              wordStress:
                stress >= 82
                  ? 'Đặt đúng vị trí trọng âm các từ khóa.'
                  : `Cần nhấn đúng trọng âm hơn${issueNames.length ? ` ở: ${issueNames.join(', ')}` : ''}.`,
              endingSounds: rubricRef.criteria.endingSounds,
              linking:
                missingWords.length === 0
                  ? 'Đọc đủ từ, nối cụm gọn gàng.'
                  : `Thiếu hoặc chưa nghe rõ ${missingWords.length} từ trong câu mẫu.`,
              intonation:
                inton >= 80
                  ? 'Ngữ điệu tự nhiên, tự tin khi giao tiếp trên lớp.'
                  : 'Nhấn cao nhẹ từ khóa chính và hạ giọng tự nhiên cuối câu.',
              clarity: `Độ rõ lời đạt ${clarity}/100 so với câu mẫu.`,
              fluency: isShortTerm
                ? overallScore >= 80
                  ? 'Đọc dứt khoát, rõ từng âm tiết thuật ngữ.'
                  : 'Tách rõ từng âm tiết và giữ đúng trọng âm thuật ngữ.'
                : rubricRef.criteria.fluency,
            },
            suggestionsVi: suggestionsVi.slice(0, 2),
            detectedMistakes,
          });
          return;
        } catch (stepErr) {
          const msg = (stepErr instanceof Error ? stepErr.message : String(stepErr)).toLowerCase();
          if (msg.includes('429') || msg.includes('rate limit') || msg.includes('quota')) {
            speechModelCooldownUntil.set(step.model, Date.now() + 5 * 60_000);
          }
          console.warn(`[evaluate-speech] ${step.model} failover:`, msg.slice(0, 160));
        }
      }
    }

    // Fast Failover for short terms or empty target: gemini-3.5-transcribe (~0.7s)
    if (isShortTerm || !cleanTarget) {
      const done = await tryFastTranscribe();
      if (done) return;
    }

    // Fallback 2: graceful local calibrated rubric using live browser transcript so user NEVER hits a dead-end error
    if (browserTranscript && browserTranscript.trim()) {
      res.json(
        evaluatePhysicsSpeechRubric({
          transcript: browserTranscript.trim(),
          targetText: cleanTarget,
          durationSec,
          source: 'ai',
        })
      );
      return;
    }

    res.status(503).json({
      error: 'Hệ thống chấm âm AI đang quá tải tạm thời. Thầy/cô vui lòng bấm thử lại sau vài giây.',
      code: 'AI_BUSY',
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// 5b. On-demand IPA Phonetics for any English Physics sentence
app.post('/api/ai/phonetics', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { text } = req.body as { text?: string };
    if (!text || typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Thiếu câu tiếng Anh cần phiên âm.' });
      return;
    }

    const interaction = await createTextInteraction({
      input: `Cung cấp phiên âm IPA chuẩn quốc tế (Anh – Anh) cho toàn bộ câu tiếng Anh sau trong ngữ cảnh giảng dạy Vật lí THPT:\n"${text.trim().slice(0, 800)}"`,
      system_instruction:
        'Bạn là chuyên gia ngữ âm tiếng Anh học thuật. Trả về phiên âm IPA đầy đủ cho cả câu (đặt trong dấu /.../) và danh sách 2–4 từ khó hoặc thuật ngữ cần chú ý trọng âm kèm gợi ý đọc ngắn bằng tiếng Việt.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            ipa: { type: 'string' },
            keyWords: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: { type: 'string' },
                  ipa: { type: 'string' },
                  stressNoteVi: { type: 'string' },
                },
                required: ['word', 'ipa', 'stressNoteVi'],
              },
            },
          },
          required: ['ipa', 'keyWords'],
        },
      },
    });

    const parsed = parseJsonSafe<Record<string, unknown>>(
      interaction.output_text,
      'Không tạo được phiên âm IPA.'
    );
    res.json(parsed);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// 6. Dynamic AI Student Unexpected Questions (Học sinh hỏi bất ngờ)
app.post('/api/ai/student-qa', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const {
      lessonTitle,
      lessonSummary,
      studentPersona,
      difficulty,
      history,
      teacherReplyText,
      teacherAudioBase64,
      teacherAudioMime,
      responseSeconds,
    } = req.body as {
      lessonTitle?: string;
      lessonSummary?: string;
      studentPersona?: string;
      difficulty?: 'basic' | 'intermediate' | 'advanced';
      history?: Array<{ role: 'student' | 'teacher'; text: string }>;
      teacherReplyText?: string;
      teacherAudioBase64?: string;
      teacherAudioMime?: string;
      responseSeconds?: number;
    };

    const personaDescriptions: Record<string, string> = {
      struggling: 'Học sinh chưa hiểu bài: đặt câu hỏi cơ bản, nhầm lẫn khái niệm phổ biến, cần giáo viên giải thích chậm và ví dụ gần gũi.',
      average: 'Học sinh khá: nắm công thức nhưng hay hỏi cách áp dụng vào bài tập thực tế hoặc đổi đơn vị.',
      advanced: 'Học sinh giỏi: hỏi mở rộng bản chất Vật lí, trường hợp đặc biệt hoặc liên hệ định luật khác.',
      critical: 'Học sinh hay phản biện: đặt câu hỏi ngược, thử kiểm tra giới hạn đúng của công thức/định luật.',
      strong_english: 'Học sinh giỏi tiếng Anh: nói tiếng Anh tự nhiên, nhanh, dùng thuật ngữ chuẩn quốc tế.',
    };

    const isStart = !teacherReplyText && !teacherAudioBase64;

    const systemInstruction = `Bạn đóng 2 vai trong cùng một JSON trả về cho phòng luyện phản xạ PHY-ENGLISH dành cho GIÁO VIÊN VẬT LÍ KHÔNG CHUYÊN TIẾNG ANH:
1) Vai HỌC SINH THPT trong lớp Vật lí song ngữ (${personaDescriptions[studentPersona || 'average'] || personaDescriptions.average}).
   - Trình độ phòng luyện: ${difficulty || 'basic'}.
   - Đặt câu hỏi tiếng Anh ngắn gọn (1–2 câu, dễ hiểu, trình độ A2–B1 ở mức cơ bản), bám sát bài "${lessonTitle || 'Vật lí THPT'}", tự nhiên như học sinh thật.
   - Nếu giáo viên vừa trả lời, hãy phản hồi thân thiện rồi hỏi tiếp 1 ý ngắn gọn.
2) Vai TRỢ GIẢNG KHÍCH LỆ (khi giáo viên đã trả lời):
   - Luôn nhớ giáo viên là giáo viên Vật lí KHÔNG CHUYÊN tiếng Anh: ưu tiên tiêu chí HỌC SINH HIỂU ĐƯỢC Ý và ĐÚNG KIẾN THỨC VẬT LÍ. Không soi lỗi ngữ pháp nhỏ hay đòi hỏi diễn đạt như người bản xứ.
   - Đánh giá nhẹ nhàng, khích lệ bằng tiếng Việt (mỗi mục chỉ 1 câu ngắn gọn, thực tế).
   - Gợi ý 1 câu trả lời mẫu tiếng Anh NGẮN GỌN, DỄ NÓI (1–2 câu đơn giản) + tối đa 1–2 lỗi đáng lưu nhất (để mảng rỗng nếu giáo viên đã diễn đạt dễ hiểu).`;

    const historyText = (history || [])
      .map((m) => `${m.role === 'student' ? 'Học sinh' : 'Giáo viên'}: ${m.text}`)
      .join('\n');

    const promptText = isStart
      ? `Bắt đầu tình huống hỏi đáp bất ngờ cho bài học: "${lessonTitle || 'Tổng hợp và phân tích lực'}".
Tóm tắt giáo án: ${(lessonSummary || '').slice(0, 3000)}
Hãy tạo câu hỏi mở đầu của học sinh (bằng tiếng Anh), kèm bản dịch tiếng Việt và 2 gợi ý diễn đạt (cho chế độ Cơ bản/khi cần xem gợi ý). Để evaluation là null vì giáo viên chưa trả lời.`
      : `Bài học: "${lessonTitle || 'Vật lí THPT'}"
Tóm tắt giáo án: ${(lessonSummary || '').slice(0, 2500)}
Lịch sử hội thoại trước đó:
${historyText || '(Chưa có)'}
Câu trả lời mới nhất của giáo viên: ${teacherReplyText || '(Xem trong file âm thanh đính kèm)'}

Hãy:
1. Chép lại chính xác câu trả lời của giáo viên nếu có âm thanh (teacherTranscript).
2. Đánh giá câu trả lời của giáo viên (evaluation) và rút ra lỗi cần luyện thêm nếu có.
3. Với vai học sinh, phản hồi ngắn gọn rồi đặt câu hỏi tiếp nối tự nhiên (nextStudentQuestionEn, nextStudentQuestionVi, hintsEn).`;

    const inputContent: Array<Record<string, unknown>> = [];
    if (teacherAudioBase64) {
      inputContent.push({
        type: 'audio',
        mime_type: (teacherAudioMime || 'audio/webm').split(';')[0],
        data: teacherAudioBase64,
      });
    }
    inputContent.push({ type: 'text', text: promptText });

    const interaction = await createTextInteraction({
      input: inputContent as unknown as string,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            teacherTranscript: { type: 'string' },
            nextStudentQuestionEn: { type: 'string' },
            nextStudentQuestionVi: { type: 'string' },
            hintsEn: { type: 'array', items: { type: 'string' } },
            evaluation: {
              type: 'object',
              properties: {
                understoodQuestionVi: { type: 'string' },
                physicsAccuracyVi: { type: 'string' },
                terminologyVi: { type: 'string' },
                grammarClarityVi: { type: 'string' },
                reflexAndSuitabilityVi: { type: 'string' },
                modelAnswerEn: { type: 'string' },
                detectedMistakes: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      category: { type: 'string' },
                      spokenContent: { type: 'string' },
                      suggestedCorrection: { type: 'string' },
                      explanationVi: { type: 'string' },
                    },
                    required: ['category', 'spokenContent', 'suggestedCorrection', 'explanationVi'],
                  },
                },
              },
              required: [
                'understoodQuestionVi',
                'physicsAccuracyVi',
                'terminologyVi',
                'grammarClarityVi',
                'reflexAndSuitabilityVi',
                'modelAnswerEn',
                'detectedMistakes',
              ],
            },
          },
          required: ['nextStudentQuestionEn', 'nextStudentQuestionVi', 'hintsEn'],
        },
      },
    });

    const parsed = parseJsonSafe<Record<string, unknown>>(
      interaction.output_text,
      'Không tạo được lượt hỏi đáp.'
    );
    res.json(parsed);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// 7. Simulated Teaching with AI (Tập giảng với AI)
app.post('/api/ai/simulate-class', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const {
      action,
      lessonTitle,
      lessonSummary,
      durationMinutes,
      feedbackTiming,
      transcriptHistory,
      teacherSegmentText,
      teacherAudioBase64,
      teacherAudioMime,
    } = req.body as {
      action: 'turn' | 'finish';
      lessonTitle?: string;
      lessonSummary?: string;
      durationMinutes?: number;
      feedbackTiming?: 'immediate' | 'per_section' | 'end_only';
      transcriptHistory?: Array<{ speaker: string; text: string }>;
      teacherSegmentText?: string;
      teacherAudioBase64?: string;
      teacherAudioMime?: string;
    };

    const historyStr = (transcriptHistory || [])
      .map((item) => `${item.speaker}: ${item.text}`)
      .join('\n');

    if (action === 'finish') {
      const interaction = await createTextInteraction({
        input: `Tổng kết buổi tập giảng mô phỏng ${durationMinutes || 10} phút cho bài "${lessonTitle || 'Vật lí THPT'}".
Diễn biến lớp học thực tế vừa diễn ra:
${historyStr || '(Giáo viên mới bắt đầu buổi tập giảng)'}

Hãy viết báo cáo tập giảng trung thực dựa trên đúng nội dung đã diễn ra (KHÔNG bịa thêm lỗi hoặc khen ngợi những gì không có trong bản ghi), đề xuất nội dung cần luyện thêm và rút ra các lỗi cần lưu vào Sổ tay lỗi sai.`,
        system_instruction:
          'Bạn là cố vấn sư phạm Vật lí song ngữ thân thiện của PHY-ENGLISH dành cho giáo viên Vật lí KHÔNG CHUYÊN tiếng Anh. Viết báo cáo ngắn gọn, động viên, chỉ nêu 1–2 điểm dễ cải thiện nhất, ưu tiên khả năng giao tiếp dễ hiểu thay vì chuẩn bản xứ.',
        generation_config: { thinking_level: 'medium' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summaryVi: { type: 'string' },
              strengthsVi: { type: 'array', items: { type: 'string' } },
              areasToImproveVi: { type: 'array', items: { type: 'string' } },
              recommendedNextDrillsVi: { type: 'array', items: { type: 'string' } },
              detectedMistakes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: { type: 'string' },
                    spokenContent: { type: 'string' },
                    suggestedCorrection: { type: 'string' },
                    explanationVi: { type: 'string' },
                  },
                  required: ['category', 'spokenContent', 'suggestedCorrection', 'explanationVi'],
                },
              },
            },
            required: [
              'summaryVi',
              'strengthsVi',
              'areasToImproveVi',
              'recommendedNextDrillsVi',
              'detectedMistakes',
            ],
          },
        },
      });
      res.json(parseJsonSafe(interaction.output_text, 'Không tạo được báo cáo buổi tập giảng.'));
      return;
    }

    const timingNote =
      feedbackTiming === 'immediate'
        ? 'Chế độ SỬA NGAY: kèm nhận xét ngắn gọn bằng tiếng Việt ngay sau lượt giảng này.'
        : feedbackTiming === 'per_section'
          ? 'Chế độ SỬA SAU TỪNG PHẦN: chỉ đưa góp ý trọng tâm nhất cho phần vừa giảng.'
          : 'Chế độ NHẬN XÉT CUỐI BUỔI: để instantFeedbackVi là chuỗi rỗng "", chỉ phản hồi trong vai học sinh để không ngắt mạch giảng.';

    const inputParts: Array<Record<string, unknown>> = [];
    if (teacherAudioBase64) {
      inputParts.push({
        type: 'audio',
        mime_type: (teacherAudioMime || 'audio/webm').split(';')[0],
        data: teacherAudioBase64,
      });
    }
    inputParts.push({
      type: 'text',
      text: `Lớp học mô phỏng ${durationMinutes || 10} phút – Bài: "${lessonTitle || 'Vật lí THPT'}".
Tóm tắt bài: ${(lessonSummary || '').slice(0, 2000)}
Diễn biến trước đó:
${historyStr || '(Giáo viên vừa bắt đầu tiết dạy)'}
Lời giảng mới của giáo viên: ${teacherSegmentText || '(Nghe từ âm thanh đính kèm)'}
${timingNote}
Hãy đóng vai một học sinh trong lớp phản hồi tự nhiên bằng tiếng Anh (trả lời câu hỏi của giáo viên, xin giải thích lại một ý khó hoặc đặt câu hỏi bất ngờ liên quan đến lời giảng vừa rồi).`,
    });

    const interaction = await createTextInteraction({
      input: inputParts as unknown as string,
      system_instruction:
        'Bạn mô phỏng học sinh lớp Vật lí song ngữ THPT thân thiện cho giáo viên Vật lí không chuyên tiếng Anh. Phản ứng ngắn gọn (1–2 câu tiếng Anh dễ hiểu), lễ phép, sát bài giảng; nếu có góp ý thì nhẹ nhàng, khích lệ và tối đa 1 câu.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            teacherTranscript: { type: 'string' },
            studentName: { type: 'string' },
            studentPersona: { type: 'string' },
            studentReactionEn: { type: 'string' },
            studentReactionVi: { type: 'string' },
            instantFeedbackVi: { type: 'string' },
          },
          required: [
            'teacherTranscript',
            'studentName',
            'studentPersona',
            'studentReactionEn',
            'studentReactionVi',
            'instantFeedbackVi',
          ],
        },
      },
    });
    res.json(parseJsonSafe(interaction.output_text, 'Không nhận được phản hồi lớp học mô phỏng.'));
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// 8. Pre-class Urgent Revision ("Tôi sắp lên lớp" - 3/5/10 min)
app.post('/api/ai/preclass-plan', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { minutes, lessonTitle, terms, formulas, laws, mistakes } = req.body as {
      minutes?: number;
      lessonTitle?: string;
      terms?: Array<{ termEn: string; meaningVi: string }>;
      formulas?: Array<{ titleVi: string; latex: string; physicsMeaning: string }>;
      laws?: Array<{ nameVi: string; nameEn: string }>;
      mistakes?: Array<{ category: string; spokenContent: string; suggestedCorrection: string }>;
    };

    const mins = [3, 5, 10].includes(Number(minutes)) ? Number(minutes) : 5;
    const pacingGuide =
      mins === 3
        ? 'Cực gọn 2 chặng (Phút 0–1,5 và Phút 1,5–3), tổng tối đa 4–5 ý đinh để nhẩm nhanh ngay trước cửa lớp.'
        : mins === 5
          ? 'Gọn 2–3 chặng (tổng tối đa 6–7 ý trọng tâm) vừa đúng 5 phút giờ ra chơi ngắn.'
          : 'Gọn 3 chặng rõ ràng (từ khóa + lỗi ưu tiên → công thức/định luật → câu mở bài tự tin) vừa đúng 10 phút giờ ra chơi giữa buổi.';

    const interaction = await createTextInteraction({
      input: `Giáo viên chỉ còn đúng ${mins} phút trước khi bước vào lớp dạy bài "${lessonTitle || 'Vật lí THPT'}".
Thuật ngữ trọng tâm: ${JSON.stringify((terms || []).slice(0, 6))}
Công thức cốt lõi: ${JSON.stringify((formulas || []).slice(0, 3))}
Định luật chính: ${JSON.stringify((laws || []).slice(0, 2))}
Top 3–5 lỗi ưu tiên nhất từ Sổ tay lỗi sai: ${JSON.stringify((mistakes || []).slice(0, 5))}

Hãy thiết kế lộ trình ôn siêu tốc đúng ${mins} phút để giáo viên chỉ cần NGHE MẪU & NHẨM NHANH trên 1 màn hình (không dàn trải như buổi luyện dài ở nhà). ${pacingGuide}`,
      system_instruction:
        'Bạn là trợ lí nhắc bài siêu tốc trước giờ lên lớp của PHY-ENGLISH. Lập danh sách cực ngắn gọn, ưu tiên đúng 3–5 lỗi hay vấp nhất và 1–2 công thức/từ khóa đinh để giáo viên bình tĩnh, tự tin bước vào lớp.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headlineVi: { type: 'string' },
            confidenceReminderVi: { type: 'string' },
            blocks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  minuteRange: { type: 'string' },
                  titleVi: { type: 'string' },
                  actionItems: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        englishPhrase: { type: 'string' },
                        ipa: { type: 'string' },
                        vietnameseNote: { type: 'string' },
                      },
                      required: ['englishPhrase', 'ipa', 'vietnameseNote'],
                    },
                  },
                },
                required: ['minuteRange', 'titleVi', 'actionItems'],
              },
            },
          },
          required: ['headlineVi', 'confidenceReminderVi', 'blocks'],
        },
      },
    });

    res.json(parseJsonSafe(interaction.output_text, 'Không tạo được lộ trình ôn tập nhanh.'));
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// 8b. Auto-generate an interactive parameterized Physics graph simulation tailored to ANY uploaded lesson
app.post('/api/ai/generate-simulation', async (req: Request, res: Response) => {
  if (!ensureApiKey(res)) return;
  try {
    const { lessonTitle, grade, formulas, laws, terms } = req.body as {
      lessonTitle?: string;
      grade?: string;
      formulas?: Array<{ titleVi?: string; latex?: string; physicsMeaning?: string }>;
      laws?: Array<{ nameVi?: string; levelStandard?: string }>;
      terms?: Array<{ termEn?: string; meaningVi?: string }>;
    };

    if (!lessonTitle || typeof lessonTitle !== 'string' || !lessonTitle.trim()) {
      res.status(400).json({ error: 'Thiếu tên bài học để tự sinh mô phỏng.' });
      return;
    }

    const formulaSummary = (formulas || [])
      .slice(0, 6)
      .map((f) => `${f.titleVi || ''}: ${f.latex || ''} (${f.physicsMeaning || ''})`)
      .join('\n');
    const lawSummary = (laws || [])
      .slice(0, 4)
      .map((l) => `${l.nameVi || ''}: ${l.levelStandard || ''}`)
      .join('\n');
    const termSummary = (terms || [])
      .slice(0, 12)
      .map((t) => `${t.termEn || ''} = ${t.meaningVi || ''}`)
      .join(', ');

    const interaction = await createTextInteraction({
      system_instruction:
        'You are a Vietnamese high-school Physics curriculum designer (GDPT 2018) and bilingual Physics teaching coach. ' +
        'Given a teacher\'s Physics lesson plan, design ONE clean, physically accurate interactive 2D graph simulation for that exact lesson.\n' +
        'Choose the exact mathematical relationType that best represents the core law/formula of this lesson:\n' +
        '- "linear": y(x) = p1 * x + p2 (e.g., U = R*I, F = k*x, v = g*t + v0, Q = m*c*dT, F = m*a)\n' +
        '- "quadratic": y(x) = 0.5 * p1 * x^2 + p2 * x (e.g., Wd = 0.5*m*v^2, Wt = 0.5*k*x^2, s = 0.5*a*t^2 + v0*t)\n' +
        '- "inverse": y(x) = p1 / x + p2 (e.g., Boyle p = k/V, Ohm I = U/R, wavelength lambda = v/f; ensure xMin > 0)\n' +
        '- "sine": y(x) = p1 * sin(2 * pi * p2 * x) (e.g., harmonic wave, SHM, AC current/voltage; ensure param2.enabled = true with p2 = frequency in Hz)\n' +
        '- "sqrt": y(x) = p1 * sqrt(x) + p2 (e.g., pendulum T = p1*sqrt(l), fall time t = p1*sqrt(h); ensure xMin >= 0)\n' +
        'Rules:\n' +
        '1. Use realistic textbook SI values and ranges (xMax > xMin, param.max > param.min, param.step > 0, defaultVal strictly within [min, max]).\n' +
        '2. Keep shortTemplateEn (1 concise classroom sentence) and fullTemplateEn (2 clear classroom sentences) natural to speak aloud. You may include placeholders {p1}, {p2}, {xMid}, {yMid} so the UI updates numbers live when the teacher drags the sliders. Write units in full spoken English words (e.g., "newtons", "meters per second", "ohms", "amperes", "volts", "joules").\n' +
        '3. Return ONLY valid JSON matching the schema.',
      input:
        `Bài học: ${lessonTitle.trim()}\nKhối lớp: ${grade || 'Vật lí THPT'}\n` +
        (formulaSummary ? `Công thức trong bài:\n${formulaSummary}\n` : '') +
        (lawSummary ? `Định luật / quy tắc trong bài:\n${lawSummary}\n` : '') +
        (termSummary ? `Thuật ngữ chính: ${termSummary}\n` : '') +
        'Hãy tự sinh mô phỏng đồ thị tương tác bám sát đúng bài học này để giáo viên kéo thanh trượt và luyện diễn giải tiếng Anh.',
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            titleVi: { type: 'string' },
            titleEn: { type: 'string' },
            formulaLatex: { type: 'string' },
            relationType: {
              type: 'string',
              enum: ['linear', 'quadratic', 'inverse', 'sine', 'sqrt'],
            },
            xSymbol: { type: 'string' },
            xLabel: { type: 'string' },
            xUnit: { type: 'string' },
            xMin: { type: 'number' },
            xMax: { type: 'number' },
            ySymbol: { type: 'string' },
            yLabel: { type: 'string' },
            yUnit: { type: 'string' },
            param1: {
              type: 'object',
              properties: {
                symbol: { type: 'string' },
                labelVi: { type: 'string' },
                unit: { type: 'string' },
                min: { type: 'number' },
                max: { type: 'number' },
                step: { type: 'number' },
                defaultVal: { type: 'number' },
              },
              required: ['symbol', 'labelVi', 'unit', 'min', 'max', 'step', 'defaultVal'],
            },
            param2: {
              type: 'object',
              properties: {
                enabled: { type: 'boolean' },
                symbol: { type: 'string' },
                labelVi: { type: 'string' },
                unit: { type: 'string' },
                min: { type: 'number' },
                max: { type: 'number' },
                step: { type: 'number' },
                defaultVal: { type: 'number' },
              },
              required: ['enabled', 'symbol', 'labelVi', 'unit', 'min', 'max', 'step', 'defaultVal'],
            },
            shortTemplateEn: { type: 'string' },
            fullTemplateEn: { type: 'string' },
            explanationVi: { type: 'string' },
          },
          required: [
            'titleVi',
            'titleEn',
            'formulaLatex',
            'relationType',
            'xSymbol',
            'xLabel',
            'xUnit',
            'xMin',
            'xMax',
            'ySymbol',
            'yLabel',
            'yUnit',
            'param1',
            'param2',
            'shortTemplateEn',
            'fullTemplateEn',
            'explanationVi',
          ],
        },
      },
    });

    const parsed = parseJsonSafe<Record<string, unknown>>(
      interaction.output_text,
      'Không tự sinh được mô phỏng đồ thị cho bài học này.'
    );
    res.json(parsed);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// 9. Export Bilingual Lesson Plan to Word (.docx) — Print-Ready Công văn 5512 Standard
app.post('/api/lesson-plans/export-docx', async (req: Request, res: Response) => {
  try {
    const payload = (req.body || {}) as LessonDocxPayload;
    const doc = buildBilingualLessonPlanDocument(payload);
    const buffer = await Packer.toBuffer(doc);
    const safeName = (payload.title || 'giao-an-song-ngu')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="PHY-ENGLISH-${safeName || 'giao-an-song-ngu'}.docx"`
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất file Word: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

interface FirebaseAppletServerConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId?: string;
}

const BOOTSTRAPPED_ADMIN_EMAIL = 'phamminhphuongbg@gmail.com';
const AUTHORIZED_PROPOSAL_ROLES = new Set(['admin', 'mentor', 'guiding_teacher']);
const SAFE_UID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

let cachedFirebaseConfig: FirebaseAppletServerConfig | null = null;
function getFirebaseAppletServerConfig(): FirebaseAppletServerConfig {
  if (cachedFirebaseConfig) return cachedFirebaseConfig;
  const configPath = path.join(__dirname, 'firebase-applet-config.json');
  const parsed = JSON.parse(readFileSync(configPath, 'utf-8')) as FirebaseAppletServerConfig;
  if (!parsed?.projectId || !parsed?.apiKey) {
    throw new Error('Thiếu cấu hình Firebase xác thực phía máy chủ.');
  }
  cachedFirebaseConfig = parsed;
  return parsed;
}

async function verifyAdminOrMentorRequest(
  req: Request
): Promise<{ ok: true; uid: string; email: string; role: string } | { ok: false; status: number; error: string }> {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      status: 401,
      error: 'Chỉ quản trị viên và trợ giảng đã đăng nhập mới có quyền tải tài liệu nội bộ của nhóm dự án.',
    };
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 8192) {
    return {
      ok: false,
      status: 401,
      error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.',
    };
  }

  const fbConfig = getFirebaseAppletServerConfig();
  const lookupRes = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbConfig.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!lookupRes.ok) {
    return {
      ok: false,
      status: 401,
      error: 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.',
    };
  }

  const lookupJson = (await lookupRes.json()) as {
    users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
  };
  const verifiedUser = lookupJson.users?.[0];
  const uid = verifiedUser?.localId?.trim() || '';
  const email = verifiedUser?.email?.trim().toLowerCase() || '';
  const emailVerified = verifiedUser?.emailVerified === true;

  if (!uid || !SAFE_UID_PATTERN.test(uid) || !emailVerified) {
    return {
      ok: false,
      status: 401,
      error: 'Tài khoản chưa được xác thực hợp lệ.',
    };
  }

  if (email === BOOTSTRAPPED_ADMIN_EMAIL) {
    return { ok: true, uid, email, role: 'admin' };
  }

  const databaseId = fbConfig.firestoreDatabaseId || '(default)';
  const profileUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    fbConfig.projectId
  )}/databases/${encodeURIComponent(databaseId)}/documents/users/${encodeURIComponent(uid)}`;

  const profileRes = await fetch(profileUrl, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });

  if (!profileRes.ok) {
    return {
      ok: false,
      status: 403,
      error: 'Chỉ quản trị viên và trợ giảng được cấp quyền mới có thể tải tài liệu nội bộ của nhóm dự án.',
    };
  }

  const profileJson = (await profileRes.json()) as {
    fields?: { role?: { stringValue?: string } };
  };
  const role = profileJson.fields?.role?.stringValue || 'teacher';

  if (!AUTHORIZED_PROPOSAL_ROLES.has(role)) {
    return {
      ok: false,
      status: 403,
      error: 'Chỉ quản trị viên và trợ giảng được cấp quyền mới có thể tải tài liệu nội bộ của nhóm dự án.',
    };
  }

  return { ok: true, uid, email, role };
}

// Protected download route for the official SV_STARTUP IX Word proposal (Admin & Mentors only)
app.get('/api/export/proposal-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    const doc = buildSVStartupProposalDocument();
    const buffer = await Packer.toBuffer(doc);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Thuyet_Minh_Du_An_PHY_ENGLISH_SV_STARTUP_IX.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất bản thuyết minh Word: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

// Protected download route for the numbered 12-item Evidence & Appendix Pack (Admin & Mentors only)
app.get('/api/export/evidence-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    const doc = buildEvidencePackDocument();
    const buffer = await Packer.toBuffer(doc);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Bo_Minh_Chung_Phu_Luc_PHY_ENGLISH_SV_STARTUP_IX.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất Bộ Minh chứng & Phụ lục Word: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

// Protected download route for the 8-scenario Judge Q&A Defense Practice Handbook (Admin & Mentors only)
app.get('/api/export/judge-qa-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    const doc = buildJudgeQaPracticeDocument();
    const buffer = await Packer.toBuffer(doc);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Cam_Nang_Hoi_Dap_Giam_Khao_PHY_ENGLISH_SV_STARTUP_IX.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất Cẩm nang Hỏi đáp Giám khảo Word: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

// Direct download routes for Teacher Guide, 1-Page Leaflet, and Phu luc 02 3-Min Video Script
app.get('/api/export/teacher-guide-docx', async (_req: Request, res: Response) => {
  try {
    const buffer = await Packer.toBuffer(buildTeacherGuideDocument());
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Huong_Dan_Su_Dung_PHY_ENGLISH_Cho_Giao_Vien.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất hướng dẫn sử dụng: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.get('/api/export/leaflet-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const buffer = await Packer.toBuffer(buildOnePageLeafletDocument());
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="To_Roi_1_Trang_PHY_ENGLISH.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất tờ rơi 1 trang: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.get('/api/export/video-script-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const buffer = await Packer.toBuffer(buildVideoScriptPhuLuc02Document());
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Kich_Ban_Video_3_Phut_Phu_Luc_02_PHY_ENGLISH.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất kịch bản video: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.get('/api/export/cluster-pitch-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const buffer = await Packer.toBuffer(buildClusterPitch10MinDocument());
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Kich_Ban_Thuyet_Trinh_10_Phut_Va_Hoi_Dap_Cap_Cum_PHY_ENGLISH.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất kịch bản thuyết trình 10 phút: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.get('/api/export/video-pitch-10m-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const buffer = await Packer.toBuffer(buildVideoPitch10MinStoryboardDocument());
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Kich_Ban_Quay_Dung_Video_Thuyet_Trinh_10_Phut_PHY_ENGLISH.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất kịch bản quay dựng video 10 phút: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.get('/api/export/ipa-glossary-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const buffer = await Packer.toBuffer(buildIpaGlossaryLayer3Document());
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Phieu_Nghe_Sua_Loi_Phat_Am_GV_Lop3_PHY_ENGLISH.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất phiếu nghe & sửa lỗi phát âm giáo viên: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.get('/api/export/survey-pack-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const buffer = await Packer.toBuffer(buildSurveyPackDocument());
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Bo_3_Phieu_Khao_Sat_Va_Pilot_Test_PHY_ENGLISH.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất bộ 3 phiếu khảo sát: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.get('/api/export/zoom-free-fall-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const buffer = await Packer.toBuffer(buildZoomFreeFallPlanDocument());
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Giao_An_Zoom_Tro_Giang_Su_Roi_Tu_Do_PHY_ENGLISH.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất giáo án Zoom mẫu: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.get('/api/export/lesson-review-evidence-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const buffer = await Packer.toBuffer(buildLessonReviewEvidenceDocument());
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Mau_Phieu_5HS_Kiem_Tra_Va_Sua_Loi_Giao_An_Song_Ngu.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất mẫu phiếu minh chứng sửa lỗi: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.post('/api/export/lesson-review-evidence-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const rawErrors = Array.isArray(body.errors) ? body.errors : [];
    const sanitizedErrors: LessonReviewErrorRow[] = rawErrors.slice(0, 30).map((item) => {
      const r = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        location: typeof r.location === 'string' ? r.location.slice(0, 160) : '',
        category: typeof r.category === 'string' ? r.category.slice(0, 80) : '',
        aiOriginal: typeof r.aiOriginal === 'string' ? r.aiOriginal.slice(0, 500) : '',
        issueReason: typeof r.issueReason === 'string' ? r.issueReason.slice(0, 500) : '',
        correctedText: typeof r.correctedText === 'string' ? r.correctedText.slice(0, 500) : '',
        reviewerName: typeof r.reviewerName === 'string' ? r.reviewerName.slice(0, 100) : '',
      };
    });
    const checkedReviewers = Array.isArray(body.checkedReviewers)
      ? body.checkedReviewers.filter((x): x is string => typeof x === 'string').slice(0, 10)
      : [];
    const doc = buildLessonReviewEvidenceDocument({
      evidenceCode: typeof body.evidenceCode === 'string' ? body.evidenceCode.slice(0, 60) : undefined,
      lessonTitle: typeof body.lessonTitle === 'string' ? body.lessonTitle.slice(0, 180) : undefined,
      grade: typeof body.grade === 'string' ? body.grade.slice(0, 10) : undefined,
      textbook: typeof body.textbook === 'string' ? body.textbook.slice(0, 120) : undefined,
      teacherName: typeof body.teacherName === 'string' ? body.teacherName.slice(0, 120) : undefined,
      schoolName: typeof body.schoolName === 'string' ? body.schoolName.slice(0, 140) : undefined,
      reviewDate: typeof body.reviewDate === 'string' ? body.reviewDate.slice(0, 40) : undefined,
      checkedReviewers,
      errors: sanitizedErrors,
      generalNote: typeof body.generalNote === 'string' ? body.generalNote.slice(0, 600) : undefined,
    });
    const buffer = await Packer.toBuffer(doc);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Phieu_Minh_Chung_5HS_Sua_Loi_Giao_An_Song_Ngu.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất phiếu minh chứng đã điền: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.get('/api/export/lesson-review-pack-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const today = new Date().toLocaleDateString('vi-VN');
    const buffer = await Packer.toBuffer(buildMultiLessonReviewPackDocument(undefined, today));
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Bo_Phieu_5HS_Kiem_Tra_Ca_4_Bai_Giao_An_Song_Ngu.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất bộ phiếu kiểm tra 4 bài: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.post('/api/export/lesson-review-pack-docx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const body = (req.body || {}) as Record<string, unknown>;
    const rawLessons = Array.isArray(body.lessons) ? body.lessons : [];
    const sanitizedLessons: LessonReviewEvidenceOptions[] = rawLessons
      .slice(0, 12)
      .map((item, idx) => {
        const l = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const rawErrs = Array.isArray(l.errors) ? l.errors : [];
        const errors: LessonReviewErrorRow[] = rawErrs.slice(0, 25).map((e) => {
          const r = (e && typeof e === 'object' ? e : {}) as Record<string, unknown>;
          return {
            location: typeof r.location === 'string' ? r.location.slice(0, 160) : '',
            category: typeof r.category === 'string' ? r.category.slice(0, 80) : '',
            aiOriginal: typeof r.aiOriginal === 'string' ? r.aiOriginal.slice(0, 500) : '',
            issueReason: typeof r.issueReason === 'string' ? r.issueReason.slice(0, 500) : '',
            correctedText: typeof r.correctedText === 'string' ? r.correctedText.slice(0, 500) : '',
            reviewerName: typeof r.reviewerName === 'string' ? r.reviewerName.slice(0, 100) : '',
          };
        });
        const checkedReviewers = Array.isArray(l.checkedReviewers)
          ? l.checkedReviewers.filter((x): x is string => typeof x === 'string').slice(0, 10)
          : [];
        return {
          evidenceCode:
            typeof l.evidenceCode === 'string' && l.evidenceCode.trim()
              ? l.evidenceCode.slice(0, 60)
              : `MC-GA-2026-${String(idx + 1).padStart(2, '0')}`,
          lessonTitle: typeof l.lessonTitle === 'string' ? l.lessonTitle.slice(0, 180) : undefined,
          grade: typeof l.grade === 'string' ? l.grade.slice(0, 10) : undefined,
          textbook: typeof l.textbook === 'string' ? l.textbook.slice(0, 120) : undefined,
          teacherName: typeof l.teacherName === 'string' ? l.teacherName.slice(0, 120) : undefined,
          schoolName: typeof l.schoolName === 'string' ? l.schoolName.slice(0, 140) : undefined,
          reviewDate: typeof l.reviewDate === 'string' ? l.reviewDate.slice(0, 40) : undefined,
          checkedReviewers,
          errors,
          generalNote: typeof l.generalNote === 'string' ? l.generalNote.slice(0, 600) : undefined,
        };
      });
    const assignedDate =
      typeof body.assignedDate === 'string' && body.assignedDate.trim()
        ? body.assignedDate.slice(0, 40)
        : new Date().toLocaleDateString('vi-VN');
    const doc = buildMultiLessonReviewPackDocument(
      sanitizedLessons.length > 0 ? sanitizedLessons : undefined,
      assignedDate
    );
    const buffer = await Packer.toBuffer(doc);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Bo_Phieu_5HS_Kiem_Tra_Ca_4_Bai_Giao_An_Song_Ngu.docx"'
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất bộ phiếu kiểm tra nhiều bài: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

const PPT_SLIDE_IMAGE_FILES = [
  {
    id: 0,
    diskName: 'ppt_slide_cover_hero_1798387412693.jpg',
    downloadName: 'PPT_Slide_00_Trang_Bia_Trinh_Chieu_16x9.jpg',
  },
  {
    id: 1,
    diskName: 'ppt_slide_problem_1797594796725.jpg',
    downloadName: 'PPT_Slide_01_Bai_Toan_Thuc_Tien_16x9.jpg',
  },
  {
    id: 2,
    diskName: 'ppt_slide_reverse_mentoring_1797594799182.jpg',
    downloadName: 'PPT_Slide_02_Tro_Giang_Nguoc_16x9.jpg',
  },
  {
    id: 3,
    diskName: 'ppt_slide_bilingual_app_1797594800551.jpg',
    downloadName: 'PPT_Slide_03_Demo_App_Song_Ngu_16x9.jpg',
  },
  {
    id: 4,
    diskName: 'ppt_slide_zoom_freefall_1797594800947.jpg',
    downloadName: 'PPT_Slide_04_Zoom_Su_Roi_Tu_Do_16x9.jpg',
  },
  {
    id: 5,
    diskName: 'ppt_slide_impact_model_1797594804189.jpg',
    downloadName: 'PPT_Slide_05_Tac_Dong_Xa_Hoi_10_Suat_Pro_16x9.jpg',
  },
  {
    id: 6,
    diskName: 'ppt_slide_three_grades_1797594801729.jpg',
    downloadName: 'PPT_Slide_06_Kiem_Chung_3_Khoi_16x9.jpg',
  },
] as const;

function resolvePptImageBuffer(diskName: string): Buffer | null {
  const candidates = [
    path.resolve(__dirname, 'src/assets/images', diskName),
    path.resolve(process.cwd(), 'src/assets/images', diskName),
  ];
  for (const fullPath of candidates) {
    if (existsSync(fullPath)) {
      return readFileSync(fullPath);
    }
  }
  return null;
}

app.get('/api/export/ppt-image/:id', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  const authCheck = await verifyAdminOrMentorRequest(req);
  if (!authCheck.ok) {
    res.status(authCheck.status).json({ error: authCheck.error });
    return;
  }
  const idNum = Number(req.params.id);
  const item = PPT_SLIDE_IMAGE_FILES.find((f) => f.id === idNum);
  if (!item) {
    res.status(404).json({ error: 'Không tìm thấy ảnh PowerPoint yêu cầu.' });
    return;
  }
  const buf = resolvePptImageBuffer(item.diskName);
  if (!buf) {
    res.status(404).json({ error: 'Tệp ảnh PowerPoint chưa tồn tại trên máy chủ.' });
    return;
  }
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('Content-Disposition', `attachment; filename="${item.downloadName}"`);
  res.setHeader('Content-Length', String(buf.length));
  res.send(buf);
});

app.get('/api/export/ppt-images-zip', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const zip = new JSZip();
    for (const item of PPT_SLIDE_IMAGE_FILES) {
      const buf = resolvePptImageBuffer(item.diskName);
      if (buf) {
        zip.file(item.downloadName, buf);
      }
    }
    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Bo_7_Anh_PowerPoint_16x9_PHY_ENGLISH.zip"'
    );
    res.setHeader('Content-Length', String(zipBuffer.length));
    res.send(zipBuffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể đóng gói bộ ảnh PowerPoint: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.get('/api/export/video-slides-pptx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const PptxCtor = (PptxGenJS as unknown as { default?: typeof PptxGenJS }).default || PptxGenJS;
    const pptx = new PptxCtor();
    pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in (16:9)
    pptx.author = 'PHY-ENGLISH · THPT Quang Trung – Đống Đa';
    pptx.subject = 'SV_STARTUP IX · Bộ Slide Thuyết trình & Video Vòng Quốc gia';
    pptx.title = 'PHY-ENGLISH – Bản Trình Chiếu Chính Thức SV_STARTUP IX';

    const imgDataUri = (diskName: string): string | null => {
      const buf = resolvePptImageBuffer(diskName);
      return buf ? `image/jpeg;base64,${buf.toString('base64')}` : null;
    };

    const getImgById = (id: number): string | null => {
      const entry = PPT_SLIDE_IMAGE_FILES.find((f) => f.id === id);
      return entry ? imgDataUri(entry.diskName) : null;
    };

    // Slide 1 (Opening Cover): Trang đầu trình chiếu chuyên nghiệp trước khi thuyết trình
    const sCover = pptx.addSlide();
    const bgCover = getImgById(0);
    if (bgCover) {
      sCover.background = { data: bgCover };
    } else {
      sCover.background = { color: '0B1B34' };
    }
    // Subtle dark gradient panel on the left for ultra-crisp text contrast
    sCover.addShape(pptx.ShapeType.rect, {
      x: 0, y: 0, w: 8.2, h: 7.5,
      fill: { color: '071122', transparency: 24 },
      line: { color: '071122', transparency: 100 },
    });
    // Top gold editorial hairline accent
    sCover.addShape(pptx.ShapeType.rect, {
      x: 0.68, y: 0.56, w: 1.15, h: 0.045,
      fill: { color: 'F5B82E' },
      line: { color: 'F5B82E', width: 0 },
    });
    sCover.addText('CUỘC THI SV_STARTUP LẦN THỨ IX  ·  KHỐI THPT  ·  KINH DOANH TẠO TÁC ĐỘNG XÃ HỘI', {
      x: 0.68, y: 0.72, w: 8.8, h: 0.36,
      fontFace: 'Arial', fontSize: 11, bold: true, color: 'F5B82E',
    });
    sCover.addText('PHY-ENGLISH', {
      x: 0.65, y: 1.32, w: 7.4, h: 1.05,
      fontFace: 'Arial', fontSize: 52, bold: true, color: 'FFFFFF',
    });
    sCover.addText(
      'Hệ thống huấn luyện và hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp học sinh trợ giảng',
      {
        x: 0.68, y: 2.48, w: 7.35, h: 1.1,
        fontFace: 'Arial', fontSize: 19, bold: true, color: 'E2E8F0', lineSpacingMultiple: 1.25,
      }
    );
    sCover.addText('“Practice before teaching — Luyện trước khi dạy, tự tin khi đứng lớp”', {
      x: 0.68, y: 3.68, w: 7.35, h: 0.45,
      fontFace: 'Arial', fontSize: 14, italic: true, color: '7DD3FC',
    });
    // Structural hairline divider
    sCover.addShape(pptx.ShapeType.rect, {
      x: 0.68, y: 4.32, w: 6.9, h: 0.018,
      fill: { color: '94A3B8', transparency: 65 },
      line: { color: '94A3B8', transparency: 100 },
    });
    sCover.addText('TRƯỜNG THPT QUANG TRUNG – ĐỐNG ĐA, HÀ NỘI', {
      x: 0.68, y: 4.55, w: 7.4, h: 0.36,
      fontFace: 'Arial', fontSize: 13.5, bold: true, color: 'F8FAFC',
    });
    sCover.addText(
      'Nhóm tác giả: Phạm Nam Khánh · Nguyễn Nhã Thái An · Lê Minh Anh · Trần Hà Quang Minh · Lê Huy Phong',
      {
        x: 0.68, y: 4.96, w: 7.6, h: 0.55,
        fontFace: 'Arial', fontSize: 12, color: 'CBD5E1', lineSpacingMultiple: 1.2,
      }
    );
    sCover.addText('Giáo viên hướng dẫn: ThS. Nguyễn Thị Huệ  ·  Đội ngũ 05 học sinh IELTS 7.0 – 8.0', {
      x: 0.68, y: 5.56, w: 7.4, h: 0.36,
      fontFace: 'Arial', fontSize: 11.5, color: '94A3B8',
    });
    sCover.addText('Căn cứ triển khai: Kết luận 91-KL/TW  ·  Quyết định 2371/QĐ-TTg  ·  Công văn 8151/BGDĐT-ĐANN', {
      x: 0.68, y: 6.72, w: 8.6, h: 0.35,
      fontFace: 'Arial', fontSize: 10, color: '94A3B8',
    });
    // Embedded live QR card in bottom-right corner
    try {
      const coverQrData = await QRCode.toDataURL('https://phy-english-1.ai.studio', {
        width: 300,
        margin: 1,
        color: { dark: '#0B1B34', light: '#FFFFFF' },
      });
      sCover.addShape(pptx.ShapeType.roundRect, {
        x: 11.05, y: 5.1, w: 1.75, h: 2.02,
        rectRadius: 0.1,
        fill: { color: '0B1B34', transparency: 14 },
        line: { color: 'F5B82E', width: 1.2, transparency: 45 },
      });
      sCover.addShape(pptx.ShapeType.roundRect, {
        x: 11.2, y: 5.24, w: 1.45, h: 1.45,
        rectRadius: 0.06,
        fill: { color: 'FFFFFF' },
        line: { color: 'FFFFFF', width: 0 },
      });
      sCover.addImage({
        data: coverQrData,
        x: 11.25, y: 5.29, w: 1.35, h: 1.35,
      });
      sCover.addText('Quét trải nghiệm web\nphy-english-1.ai.studio', {
        x: 11.08, y: 6.72, w: 1.7, h: 0.38,
        fontFace: 'Arial', fontSize: 8.5, bold: true, color: 'E2E8F0', align: 'center',
      });
    } catch {
      // Skip QR if generation fails
    }

    // Slide 2: Căn cứ pháp lý & 3 rào cản (nền kem trống bên trái)
    const s1 = pptx.addSlide();
    const bg1 = getImgById(1);
    if (bg1) s1.background = { data: bg1 };
    s1.addText('SV_STARTUP IX · CẢNH 01–02 (0:00 – 0:25)', {
      x: 0.6, y: 0.55, w: 5.8, h: 0.4,
      fontFace: 'Arial', fontSize: 12, bold: true, color: '0E7490',
    });
    s1.addText('PHY-ENGLISH\nBÀI TOÁN THỰC TIỄN', {
      x: 0.6, y: 1.05, w: 5.8, h: 1.4,
      fontFace: 'Arial', fontSize: 30, bold: true, color: '0F2342',
    });
    s1.addText('KL 91-KL/TW · QĐ 2371/QĐ-TTg · CV 8151/BGDĐT', {
      x: 0.6, y: 2.55, w: 5.8, h: 0.45,
      fontFace: 'Arial', fontSize: 13, bold: true, color: 'B45309',
    });
    s1.addText(
      [
        { text: '1. Mất nhiều giờ tự chuyển giáo án tiếng Việt sang giáo án song ngữ', options: { breakLine: true, bullet: true } },
        { text: '2. Lúng túng khi đọc công thức & thuật ngữ Vật lí (F = ma, h = ½gt², Φ)', options: { breakLine: true, bullet: true } },
        { text: '3. Thiếu môi trường an toàn để tập giảng trước khi lên lớp', options: { bullet: true } },
      ],
      {
        x: 0.6, y: 3.15, w: 5.8, h: 3.5,
        fontFace: 'Arial', fontSize: 17, color: '1E293B', paraSpaceAfter: 14,
      }
    );

    // Slide 3: Mô hình Trợ giảng ngược (Reverse Mentoring)
    const s2 = pptx.addSlide();
    const bg2 = getImgById(2);
    if (bg2) s2.background = { data: bg2 };
    s2.addShape(pptx.ShapeType.rect, {
      x: 0, y: 0, w: 13.333, h: 1.15,
      fill: { color: '0F2342', transparency: 14 },
    });
    s2.addText('CẢNH 03–04 (0:25 – 0:52) · LỢI THẾ KHÁC BIỆT CỐT LÕI', {
      x: 0.55, y: 0.14, w: 12.2, h: 0.3,
      fontFace: 'Arial', fontSize: 11, bold: true, color: 'FCD34D',
    });
    s2.addText('MÔ HÌNH TRỢ GIẢNG NGƯỢC (REVERSE MENTORING) VỚI GIÁO ÁN SONG NGỮ', {
      x: 0.55, y: 0.48, w: 12.2, h: 0.52,
      fontFace: 'Arial', fontSize: 22, bold: true, color: 'FFFFFF',
    });
    s2.addShape(pptx.ShapeType.rect, {
      x: 0, y: 6.45, w: 13.333, h: 1.05,
      fill: { color: '0F2342', transparency: 12 },
    });
    s2.addText(
      'AI hỗ trợ tự luyện 24/7  ·  5 HS THPT IELTS 7.0–8.0 kèm phát âm & phản xạ  ·  Giáo viên giữ quyền quyết định chuyên môn Vật lí',
      {
        x: 0.55, y: 6.65, w: 12.2, h: 0.65,
        fontFace: 'Arial', fontSize: 16, bold: true, color: 'FFFFFF', align: 'center',
      }
    );

    // Slide 4: Demo sản phẩm chạy thực tế (nền xanh tối bên trái)
    const s3 = pptx.addSlide();
    const bg3 = getImgById(3);
    if (bg3) s3.background = { data: bg3 };
    s3.addText('CẢNH 05–06 (0:52 – 1:20)', {
      x: 0.55, y: 0.65, w: 4.4, h: 0.35,
      fontFace: 'Arial', fontSize: 12, bold: true, color: '38BDF8',
    });
    s3.addText('SẢN PHẨM WEB\nCHẠY THỰC TẾ', {
      x: 0.55, y: 1.1, w: 4.4, h: 1.35,
      fontFace: 'Arial', fontSize: 28, bold: true, color: 'FFFFFF',
    });
    s3.addText(
      [
        { text: 'Giáo án song ngữ 2 cột Việt–Anh căn khớp từng dòng', options: { breakLine: true, bullet: true } },
        { text: 'Bấm từng câu hoặc bôi đen cụm từ đọc ngay 0 giây + IPA', options: { breakLine: true, bullet: true } },
        { text: 'Xuất Word (.docx) giáo án song ngữ giữ nguyên bố cục bài dạy', options: { breakLine: true, bullet: true } },
        { text: 'Phòng luyện đọc công thức · Sổ tay lỗi sai · Mô phỏng động tự sinh theo bài', options: { bullet: true } },
      ],
      {
        x: 0.55, y: 2.75, w: 4.35, h: 4.0,
        fontFace: 'Arial', fontSize: 16, color: 'E2E8F0', paraSpaceAfter: 16,
      }
    );

    // Slide 5: Zoom 1-1 thực chiến & Sự rơi tự do
    const s4 = pptx.addSlide();
    const bg4 = getImgById(4);
    if (bg4) s4.background = { data: bg4 };
    s4.addText('CẢNH 07–08 (1:20 – 1:42)', {
      x: 0.55, y: 0.7, w: 4.1, h: 0.35,
      fontFace: 'Arial', fontSize: 12, bold: true, color: 'FCD34D',
    });
    s4.addText('ZOOM 1-1 THỰC CHIẾN\n30 PHÚT CÙNG TRỢ GIẢNG', {
      x: 0.55, y: 1.15, w: 4.1, h: 1.4,
      fontFace: 'Arial', fontSize: 23, bold: true, color: 'FFFFFF',
    });
    s4.addText(
      'Bài mẫu: Sự rơi tự do (Vật lí 10)\n\n"In a vacuum, with no air resistance, g ≈ 9.8 m/s².\nTeacher, does a 5-kg iron ball fall faster than a 1-kg ball?"',
      {
        x: 0.55, y: 2.8, w: 4.1, h: 3.4,
        fontFace: 'Arial', fontSize: 15, italic: true, color: 'BAE6FD',
      }
    );
    s4.addText('PHẢN HỒI GIÁO VIÊN THẬT', {
      x: 8.85, y: 1.5, w: 3.9, h: 0.4,
      fontFace: 'Arial', fontSize: 13, bold: true, color: 'FCD34D',
    });
    s4.addText(
      '"Tập thử trên app và trao đổi 30 phút qua Zoom với các em học sinh giúp tôi tự tin, chủ động hơn hẳn khi đứng lớp."',
      {
        x: 8.85, y: 2.05, w: 3.9, h: 3.2,
        fontFace: 'Arial', fontSize: 16, color: 'F8FAFC',
      }
    );

    // Slide 6: Mô hình bền vững, 40 buổi/tháng & Tài trợ 10 suất Pro vùng khó
    const s5 = pptx.addSlide();
    const bg5 = getImgById(5);
    if (bg5) s5.background = { data: bg5 };
    s5.addText('CẢNH 09–10 (1:42 – 2:06)', {
      x: 0.55, y: 1.95, w: 4.8, h: 0.35,
      fontFace: 'Arial', fontSize: 12, bold: true, color: 'FCD34D',
    });
    s5.addText('MÔ HÌNH BỀN VỮNG\n& TÁC ĐỘNG XÃ HỘI', {
      x: 0.55, y: 2.35, w: 4.8, h: 1.25,
      fontFace: 'Arial', fontSize: 25, bold: true, color: 'FFFFFF',
    });
    s5.addText(
      [
        { text: 'FREE (0đ) · PRO (249k/năm) · Zoom 80k/buổi · B2B 50k/TK/th', options: { breakLine: true, bullet: true } },
        { text: 'Học bổng HS 50k/buổi 30p (~100k/giờ) · Trần 40 buổi/tháng', options: { breakLine: true, bullet: true } },
        { text: 'Tài trợ 10 suất Pro cho giáo viên vùng khó khăn của thành phố', options: { bullet: true } },
      ],
      {
        x: 0.55, y: 3.75, w: 4.8, h: 3.1,
        fontFace: 'Arial', fontSize: 15.5, color: 'E2E8F0', paraSpaceAfter: 14,
      }
    );

    // Slide 7: Kiểm chứng 3 khối Lớp 10 – 11 – 12 & Slogan kết
    const s6 = pptx.addSlide();
    const bg6 = getImgById(6);
    if (bg6) s6.background = { data: bg6 };
    s6.addShape(pptx.ShapeType.rect, {
      x: 0, y: 0, w: 13.333, h: 0.95,
      fill: { color: '0F2342', transparency: 15 },
    });
    s6.addText('CẢNH 11–13 (2:06 – 2:45) · KIỂM CHỨNG ĐỐI CHỨNG 3 KHỐI VẬT LÍ THPT', {
      x: 0.5, y: 0.22, w: 12.3, h: 0.5,
      fontFace: 'Arial', fontSize: 20, bold: true, color: 'FFFFFF', align: 'center',
    });
    s6.addText('LỚP 10: Định luật II Newton & Rơi tự do', {
      x: 0.45, y: 1.05, w: 3.9, h: 0.45,
      fontFace: 'Arial', fontSize: 14, bold: true, color: 'FCD34D', align: 'center',
    });
    s6.addText('LỚP 11: Dao động & Sóng cơ', {
      x: 4.7, y: 1.05, w: 3.9, h: 0.45,
      fontFace: 'Arial', fontSize: 14, bold: true, color: '38BDF8', align: 'center',
    });
    s6.addText('LỚP 12: Nhiệt động lực học & Từ trường', {
      x: 8.95, y: 1.05, w: 3.9, h: 0.45,
      fontFace: 'Arial', fontSize: 14, bold: true, color: 'FDBA74', align: 'center',
    });

    // Slide 8: Kê khai AI bắt buộc (05 giây cuối · Phụ lục 02)
    const s7 = pptx.addSlide();
    s7.background = { color: '0F2342' };
    s7.addText('BẮT BUỘC PHỤ LỤC 02 (QĐ 3342/QĐ-BGDĐT) · GIỮ TĨNH 05 GIÂY CUỐI (2:45 – 2:50)', {
      x: 0.7, y: 0.55, w: 11.9, h: 0.4,
      fontFace: 'Arial', fontSize: 13, bold: true, color: '34D399',
    });
    s7.addText('KÊ KHAI MINH BẠCH SỬ DỤNG TRÍ TUỆ NHÂN TẠO (AI)', {
      x: 0.7, y: 1.05, w: 11.9, h: 0.7,
      fontFace: 'Arial', fontSize: 28, bold: true, color: 'FFFFFF',
    });
    s7.addText(
      [
        {
          text: '1. Phần nhóm 5 học sinh THPT Quang Trung – Đống Đa trực tiếp thực hiện: Lên ý tưởng, khảo sát thực tế, thiết kế quy trình luyện giảng song ngữ, đối chiếu kiến thức Vật lí – tiếng Anh, biên soạn giáo án Zoom, dẫn dắt tập giảng 1-1 và tự quay dựng video.',
          options: { breakLine: true },
        },
        {
          text: '2. Phần công cụ AI hỗ trợ có kiểm soát: Hỗ trợ lập trình nguyên mẫu giao diện web, gợi ý chuyển đổi giáo án song ngữ 2 cột và hỗ trợ đọc mẫu / phân tích phát âm (đều do giáo viên cố vấn & nhóm rà soát trước khi sử dụng).',
          options: { breakLine: true },
        },
        {
          text: '3. Cam kết trung thực: Toàn bộ hình ảnh, cảnh demo sản phẩm và trải nghiệm giáo viên đều được ghi hình thực tế tại Trường THPT Quang Trung – Đống Đa, Hà Nội.',
        },
      ],
      {
        x: 0.7, y: 2.05, w: 11.9, h: 4.5,
        fontFace: 'Arial', fontSize: 18, color: 'E2E8F0', paraSpaceAfter: 22,
      }
    );
    s7.addText('PHY-ENGLISH · Practice before teaching! Luyện trước khi dạy – Tự tin khi đứng lớp!', {
      x: 0.7, y: 6.7, w: 11.9, h: 0.45,
      fontFace: 'Arial', fontSize: 14, bold: true, color: 'FCD34D', align: 'center',
    });

    const pptxBuffer = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Slide_PowerPoint_Quay_Video_3p_PHY_ENGLISH.pptx"'
    );
    res.setHeader('Content-Length', String(pptxBuffer.length));
    res.send(pptxBuffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất file PowerPoint (.pptx): ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.get('/api/export/poster-team-png', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const filePath = path.resolve(process.cwd(), 'public/assets/poster-phy-english-team.png');
    if (!existsSync(filePath)) {
      res.status(404).json({ error: 'Không tìm thấy tệp ảnh Poster.' });
      return;
    }
    const imgBuffer = readFileSync(filePath);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Poster_PHY_ENGLISH_5HS_GVHD.png"'
    );
    res.setHeader('Content-Length', String(imgBuffer.length));
    res.send(imgBuffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể tải ảnh Poster PNG: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

app.post('/api/export/poster-editable-pptx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const str = (v: unknown, fallback: string, maxLen = 600): string => {
      if (typeof v !== 'string') return fallback;
      const cleaned = v.trim();
      return cleaned ? cleaned.slice(0, maxLen) : fallback;
    };
    const strArr = (v: unknown, fallback: string[], maxItems = 6): string[] => {
      if (!Array.isArray(v)) return fallback;
      const items = v
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 300))
        .slice(0, maxItems);
      return items.length > 0 ? items : fallback;
    };
    const safeDataImage = (v: unknown): string | null => {
      if (typeof v !== 'string') return null;
      if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(v.trim())) {
        return v.trim();
      }
      return null;
    };

    const themeKey = str(body.theme, 'royal-blue', 30);
    const palette =
      themeKey === 'academic-navy'
        ? { header: '0D2B52', accent: '164E78', bodyBg: 'F4F7FA', footer: '091931', ribbon: 'F59E0B' }
        : themeKey === 'stem-teal'
          ? { header: '094454', accent: '0E6B74', bodyBg: 'EFFCFB', footer: '062633', ribbon: 'FBBF24' }
          : { header: '103C8A', accent: '0E4FA8', bodyBg: 'EDF5FF', footer: '091E46', ribbon: 'FACC15' };

    const isLandscape = body.orientation !== 'portrait';
    const PptxCtor = (PptxGenJS as unknown as { default?: typeof PptxGenJS }).default || PptxGenJS;
    const pptx = new PptxCtor();
    if (isLandscape) {
      pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in (Exact 16:9 Slide Widescreen)
    } else {
      pptx.defineLayout({ name: 'POSTER_EDITABLE_A1', width: 11.69, height: 16.54 });
      pptx.layout = 'POSTER_EDITABLE_A1';
    }
    pptx.author = 'PHY-ENGLISH · Trường THPT Quang Trung – Đống Đa, Hà Nội';
    pptx.title = isLandscape
      ? 'POSTER NẰM NGANG 16:9 (CHUẨN SLIDE) · PHY-ENGLISH · SV_STARTUP IX'
      : 'POSTER CHỈNH SỬA ĐƯỢC · PHY-ENGLISH · SV_STARTUP IX';

    const s = pptx.addSlide();
    s.background = { color: palette.bodyBg };

    if (isLandscape) {
      const problems = strArr(body.problems, [
        'Giáo viên Vật lí mất nhiều giờ tự chuyển giáo án song ngữ, dễ lệch thuật ngữ.',
        'Khó đọc công thức, kí hiệu Hy Lạp (α, ω, Φ) và thiếu công cụ luyện chuyên biệt.',
        'Ít môi trường an toàn để tập giảng thử trước khi đứng lớp.',
      ]);
      const solutions = strArr(body.solutions, [
        'Ứng dụng AI hỗ trợ toàn diện từ soạn giáo án song ngữ đến tập giảng.',
        'Chuẩn hóa ngữ liệu Vật lí GDPT 2018 kèm giọng đọc mẫu và mô phỏng theo bài.',
        'Học sinh giỏi tiếng Anh đồng hành, trở thành trợ giảng cho thầy cô.',
      ]);
      const rawCards = Array.isArray(body.productCards) ? body.productCards : [];
      const defaultCards = [
        { title: 'Xưởng giáo án song ngữ', desc: 'Chuyển Word/PDF sang 2 cột Việt–Anh giữ bố cục, xuất Word, Kho 3 lớp riêng tư.' },
        { title: 'Phòng luyện phản xạ 5 khu', desc: 'Đọc công thức 2 lớp, giọng mẫu AI, chấm phát âm & tập giảng thử 25–30p/bài.' },
        { title: 'Mô phỏng Vật lí theo bài', desc: '5 mô phỏng mẫu (Rơi tự do, lực, đồ thị, lò xo, từ thông) & tự sinh đồ thị theo giáo án.' },
        { title: 'Ôn cấp tốc & Dịch SOS', desc: 'Ôn nhanh 3–5–10p trước giờ dạy, dịch chuẩn lớp học + IPA, Sổ tay lỗi sai & Phiếu PDF.' },
        { title: 'Góc Trợ giảng Zoom 1-1', desc: 'Tập giảng thử 30p qua Zoom cùng 5 HS IELTS 7.0–8.0; sửa phát âm & đóng vai HS hỏi đáp.' },
      ];
      const cards = defaultCards.map((def, idx) => {
        const c = rawCards[idx] as { title?: unknown; desc?: unknown } | undefined;
        return { title: str(c?.title, def.title, 120), desc: str(c?.desc, def.desc, 260) };
      });
      const rawSteps = Array.isArray(body.innovationSteps) ? body.innovationSteps : [];
      const defaultSteps = [
        { title: 'AI', desc: 'Tự luyện 24/7' },
        { title: 'Học sinh', desc: 'Ngôn ngữ & phản xạ' },
        { title: 'Giáo viên', desc: 'Làm chủ chuyên môn' },
      ];
      const businessLines = strArr(body.businessLines, [
        'FREE: 0đ (trải nghiệm cơ bản)',
        'PRO: 249.000đ/năm',
        'PRO+: 179.000đ/tháng (2 buổi Zoom)',
        'Gói trường học: 50.000đ/tài khoản/tháng',
      ]);
      const impactLines = strArr(body.impactLines, [
        'Tài trợ 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố (~1.200 HS).',
        'Mục tiêu Năm 1: 15 trường B2B & 66 GV cá nhân; tạo việc làm tri thức cho HS giỏi.',
      ]);
      const rawMembers = Array.isArray(body.members) ? body.members : [];
      const defaultMembers = [
        { name: 'Phạm Nam Khánh', badge: 'IELTS 7.0 · HSG Lí' },
        { name: 'Nguyễn Nhã Thái An', badge: 'IELTS 8.0' },
        { name: 'Lê Minh Anh', badge: 'IELTS 7.5' },
        { name: 'Trần Hà Quang Minh', badge: 'IELTS 7.5' },
        { name: 'Lê Huy Phong', badge: 'IELTS 7.0 · SAT 1510' },
      ];
      const members = defaultMembers.map((def, i) => {
        const m = rawMembers[i] as { name?: unknown; badge?: unknown } | undefined;
        return { name: str(m?.name, def.name, 80), badge: str(m?.badge, def.badge, 80) };
      });

      // 1. TOP HERO STRIP (1.18 in)
      s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 1.18, fill: { color: palette.header } });

      // School box (left)
      s.addShape(pptx.ShapeType.roundRect, { x: 0.25, y: 0.2, w: 2.35, h: 0.76, fill: { color: 'FFFFFF' }, rectRadius: 0.08 });
      s.addText(
        [
          { text: str(body.schoolLine1, 'Trường THPT Quang Trung – Đống Đa'), options: { bold: true, fontSize: 9.5, color: '0B234A', breakLine: true } },
          { text: str(body.schoolLine2, 'Hà Nội'), options: { bold: true, fontSize: 9, color: '1E40AF' } },
        ],
        { x: 0.34, y: 0.24, w: 2.18, h: 0.68, fontFace: 'Arial', valign: 'middle' }
      );

      // Center Brand + Slogan + Subtitle
      s.addText(
        `${str(body.competitionLine1, 'DỰ ÁN KHỞI NGHIỆP')}  ·  ${str(body.competitionLine2, 'SV_STARTUP LẦN THỨ IX')}`,
        { x: 2.75, y: 0.07, w: 7.83, h: 0.24, fontFace: 'Arial', fontSize: 9.5, bold: true, color: 'FDE047', align: 'center' }
      );
      s.addText(str(body.brandTitle, 'PHY-ENGLISH'), {
        x: 2.8,
        y: 0.28,
        w: 3.45,
        h: 0.5,
        fontFace: 'Arial',
        fontSize: 29,
        bold: true,
        color: 'FFFFFF',
        align: 'right',
        valign: 'middle',
      });
      s.addShape(pptx.ShapeType.roundRect, { x: 6.38, y: 0.34, w: 4.05, h: 0.38, fill: { color: palette.ribbon }, rectRadius: 0.19 });
      s.addText(str(body.slogan, '“Luyện trước khi dạy – Tự tin khi đứng lớp”'), {
        x: 6.44,
        y: 0.36,
        w: 3.93,
        h: 0.34,
        fontFace: 'Arial',
        fontSize: 10,
        bold: true,
        italic: true,
        color: '0B1F44',
        align: 'center',
        valign: 'middle',
      });
      s.addText(
        str(
          body.brandSubtitle,
          'Hệ thống huấn luyện và hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng ứng dụng AI kết hợp học sinh trợ giảng'
        ),
        { x: 2.75, y: 0.8, w: 7.83, h: 0.32, fontFace: 'Arial', fontSize: 10.2, bold: true, color: 'F1F5F9', align: 'center', valign: 'middle' }
      );

      // Field box (right)
      s.addShape(pptx.ShapeType.roundRect, { x: 10.73, y: 0.2, w: 2.35, h: 0.76, fill: { color: 'FFFFFF' }, rectRadius: 0.08 });
      s.addText(
        [
          { text: str(body.fieldLabel, 'Lĩnh vực dự thi:'), options: { bold: true, fontSize: 8.8, color: '475569', breakLine: true } },
          { text: str(body.fieldValue, 'Kinh doanh tạo tác động xã hội'), options: { bold: true, fontSize: 9.5, color: '0B234A' } },
        ],
        { x: 10.8, y: 0.24, w: 2.2, h: 0.68, fontFace: 'Arial', align: 'right', valign: 'middle' }
      );

      // 2. COLUMN 1 (LEFT: x=0.25, w=3.12): VẤN ĐỀ + GIẢI PHÁP
      s.addShape(pptx.ShapeType.roundRect, { x: 0.25, y: 1.32, w: 3.12, h: 2.6, fill: { color: 'FFFFFF' }, line: { color: 'BFDBFE', pt: 1 }, rectRadius: 0.1 });
      s.addText(str(body.problemsTitle, 'Vấn đề'), { x: 0.38, y: 1.4, w: 2.86, h: 0.3, fontFace: 'Arial', fontSize: 13.5, bold: true, color: 'B91C1C' });
      s.addText(
        problems.map((line, i) => ({ text: `✕  ${line}`, options: { breakLine: i < problems.length - 1 } })),
        { x: 0.38, y: 1.76, w: 2.86, h: 2.08, fontFace: 'Arial', fontSize: 10, color: '1E293B', paraSpaceAfter: 6, valign: 'top' }
      );

      s.addShape(pptx.ShapeType.roundRect, { x: 0.25, y: 4.05, w: 3.12, h: 2.6, fill: { color: 'FFFFFF' }, line: { color: 'BFDBFE', pt: 1 }, rectRadius: 0.1 });
      s.addText(str(body.solutionsTitle, 'Giải pháp'), { x: 0.38, y: 4.13, w: 2.86, h: 0.3, fontFace: 'Arial', fontSize: 13.5, bold: true, color: '047857' });
      s.addText(
        solutions.map((line, i) => ({ text: `✓  ${line}`, options: { breakLine: i < solutions.length - 1 } })),
        { x: 0.38, y: 4.49, w: 2.86, h: 2.08, fontFace: 'Arial', fontSize: 10, color: '1E293B', paraSpaceAfter: 6, valign: 'top' }
      );

      // 3. COLUMN 2 (CENTER: x=3.52, w=5.32): TEAM PHOTO + LAPTOP + 5 PRODUCT CARDS + REVERSE MENTORING
      const customTeamPhoto = safeDataImage(body.teamPhotoDataUrl);
      let teamImgData: string | null = customTeamPhoto;
      if (!teamImgData) {
        const defaultPhotoPath = path.resolve(process.cwd(), 'src/assets/images/poster_team_group_photo.jpg');
        if (existsSync(defaultPhotoPath)) {
          teamImgData = `data:image/jpeg;base64,${readFileSync(defaultPhotoPath).toString('base64')}`;
        }
      }
      s.addShape(pptx.ShapeType.roundRect, { x: 3.52, y: 1.32, w: 2.58, h: 1.44, fill: { color: 'FFFFFF' }, line: { color: 'FFFFFF', pt: 2 }, rectRadius: 0.1 });
      if (teamImgData) {
        s.addImage({ data: teamImgData, x: 3.56, y: 1.36, w: 2.5, h: 1.36, sizing: { type: 'cover', w: 2.5, h: 1.36 } });
      }

      const customScreenPhoto = safeDataImage(body.screenPhotoDataUrl);
      s.addShape(pptx.ShapeType.roundRect, { x: 6.24, y: 1.32, w: 2.6, h: 1.44, fill: { color: '0F2342' }, line: { color: '1E293B', pt: 2 }, rectRadius: 0.1 });
      if (customScreenPhoto) {
        s.addImage({ data: customScreenPhoto, x: 6.31, y: 1.39, w: 2.46, h: 1.3, sizing: { type: 'cover', w: 2.46, h: 1.3 } });
      } else {
        s.addShape(pptx.ShapeType.rect, { x: 6.31, y: 1.39, w: 2.46, h: 1.3, fill: { color: 'EAF4FF' } });
        s.addText(
          [
            { text: str(body.laptopTitle, 'Newton’s Second Law'), options: { bold: true, fontSize: 10.5, color: '0B234A', breakLine: true } },
            { text: str(body.laptopSubtitle, '(Định luật II Newton)'), options: { bold: true, fontSize: 8.5, color: '334155', breakLine: true } },
            { text: str(body.laptopFormula, 'F = m · a'), options: { bold: true, italic: true, fontSize: 18, color: '0B234A', breakLine: true } },
            { text: str(body.laptopCaption, 'Giáo án 2 cột · Đọc mẫu 0s · Mô phỏng theo bài'), options: { bold: true, fontSize: 7.5, color: palette.accent } },
          ],
          { x: 6.35, y: 1.43, w: 2.38, h: 1.22, fontFace: 'Arial', align: 'center', valign: 'middle' }
        );
      }

      // Sản phẩm chính container (5 cards: 2 + 2 + 1 full-width)
      s.addShape(pptx.ShapeType.roundRect, { x: 3.52, y: 2.88, w: 5.32, h: 2.74, fill: { color: 'FFFFFF' }, line: { color: 'BFDBFE', pt: 1 }, rectRadius: 0.1 });
      s.addText(str(body.productsTitle, 'Sản phẩm chính'), { x: 3.64, y: 2.94, w: 3.2, h: 0.26, fontFace: 'Arial', fontSize: 12.5, bold: true, color: '0B234A' });
      s.addText('Quy trình khép kín 5 phân khu', { x: 6.4, y: 2.95, w: 2.32, h: 0.24, fontFace: 'Arial', fontSize: 8.5, bold: true, color: '64748B', align: 'right' });

      cards.forEach((card, idx) => {
        const isLast = idx === 4;
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = isLast ? 3.64 : 3.64 + col * 2.58;
        const cy = 3.26 + row * 0.77;
        const cw = isLast ? 5.08 : 2.5;
        const ch = 0.7;
        const titleColor = idx === 3 ? 'B45309' : idx === 4 ? '6D28D9' : palette.accent;
        s.addShape(pptx.ShapeType.roundRect, { x: cx, y: cy, w: cw, h: ch, fill: { color: 'F8FAFC' }, line: { color: 'DBEAFE', pt: 0.9 }, rectRadius: 0.08 });
        s.addText(
          [
            { text: card.title, options: { bold: true, fontSize: 9.5, color: titleColor, breakLine: true } },
            { text: card.desc, options: { fontSize: 8.2, color: '334155' } },
          ],
          { x: cx + 0.08, y: cy + 0.04, w: cw - 0.16, h: ch - 0.08, fontFace: 'Arial', valign: 'middle' }
        );
      });

      // Điểm sáng tạo strip (y=5.72, h=0.93)
      s.addShape(pptx.ShapeType.roundRect, { x: 3.52, y: 5.72, w: 5.32, h: 0.93, fill: { color: 'FFFFFF' }, line: { color: 'FCD34D', pt: 1.1 }, rectRadius: 0.1 });
      s.addShape(pptx.ShapeType.roundRect, { x: 3.62, y: 5.79, w: 5.12, h: 0.25, fill: { color: palette.ribbon }, rectRadius: 0.06 });
      s.addText(
        `${str(body.innovationLabel, 'Điểm sáng tạo:')}  ${str(body.innovationTitle, 'Mô hình “Trợ giảng ngược – Reverse Mentoring”')}`,
        { x: 3.66, y: 5.8, w: 5.04, h: 0.23, fontFace: 'Arial', fontSize: 9.5, bold: true, color: '0B1F44', align: 'center', valign: 'middle' }
      );
      defaultSteps.forEach((def, idx) => {
        const st = rawSteps[idx] as { title?: unknown; desc?: unknown } | undefined;
        const sx = 3.62 + idx * 1.29;
        s.addShape(pptx.ShapeType.roundRect, { x: sx, y: 6.1, w: 1.14, h: 0.48, fill: { color: 'F8FAFC' }, line: { color: 'DBEAFE', pt: 0.8 }, rectRadius: 0.06 });
        s.addText(
          [
            { text: str(st?.title, def.title, 40), options: { bold: true, fontSize: 9, color: '0B234A', breakLine: true } },
            { text: str(st?.desc, def.desc, 80), options: { fontSize: 7.2, color: '475569' } },
          ],
          { x: sx + 0.03, y: 6.12, w: 1.08, h: 0.44, fontFace: 'Arial', align: 'center', valign: 'middle' }
        );
        s.addText(idx < 2 ? '+' : '→', { x: sx + 1.14, y: 6.2, w: 0.15, h: 0.28, fontFace: 'Arial', fontSize: 10.5, bold: true, color: palette.accent, align: 'center' });
      });
      s.addShape(pptx.ShapeType.roundRect, { x: 7.49, y: 6.1, w: 1.25, h: 0.48, fill: { color: palette.ribbon }, rectRadius: 0.06 });
      s.addText(str(body.innovationResult, 'Tự tin giảng dạy Vật lí song ngữ'), {
        x: 7.52,
        y: 6.12,
        w: 1.19,
        h: 0.44,
        fontFace: 'Arial',
        fontSize: 8.5,
        bold: true,
        color: '0B1F44',
        align: 'center',
        valign: 'middle',
      });

      // 4. COLUMN 3 (RIGHT: x=8.99, w=4.09): KHÁCH HÀNG + MÔ HÌNH KD + TÁC ĐỘNG XH + ĐỘI NGŨ
      // Khách hàng + Mô hình KD
      s.addShape(pptx.ShapeType.roundRect, { x: 8.99, y: 1.32, w: 1.72, h: 1.75, fill: { color: 'FFFFFF' }, line: { color: 'BFDBFE', pt: 1 }, rectRadius: 0.1 });
      s.addText(str(body.customerTitle, 'Khách hàng'), { x: 9.09, y: 1.4, w: 1.52, h: 0.26, fontFace: 'Arial', fontSize: 11.5, bold: true, color: '0B234A' });
      s.addText(
        str(body.customerText, 'Tổ Vật lí/Trường THPT (B2B), giáo viên Vật lí cá nhân (B2C) & giáo viên vùng khó khăn của thành phố.'),
        { x: 9.09, y: 1.7, w: 1.52, h: 1.28, fontFace: 'Arial', fontSize: 8.8, color: '1E293B', valign: 'top' }
      );

      s.addShape(pptx.ShapeType.roundRect, { x: 10.83, y: 1.32, w: 2.25, h: 1.75, fill: { color: 'FFFFFF' }, line: { color: 'BFDBFE', pt: 1 }, rectRadius: 0.1 });
      s.addText(str(body.businessTitle, 'Mô hình kinh doanh'), { x: 10.93, y: 1.4, w: 2.05, h: 0.26, fontFace: 'Arial', fontSize: 11.5, bold: true, color: '0B234A' });
      s.addText(
        businessLines.map((line, i) => ({ text: `▸ ${line}`, options: { breakLine: i < businessLines.length - 1 } })),
        { x: 10.93, y: 1.7, w: 2.05, h: 1.28, fontFace: 'Arial', fontSize: 8.5, bold: true, color: '1E293B', paraSpaceAfter: 4, valign: 'top' }
      );

      // Tác động xã hội
      s.addShape(pptx.ShapeType.roundRect, { x: 8.99, y: 3.19, w: 4.09, h: 1.45, fill: { color: 'FFFFFF' }, line: { color: 'A7F3D0', pt: 1.1 }, rectRadius: 0.1 });
      s.addText(str(body.impactTitle, 'Tác động xã hội'), { x: 9.11, y: 3.27, w: 3.85, h: 0.26, fontFace: 'Arial', fontSize: 12, bold: true, color: '065F46' });
      s.addText(
        impactLines.map((line, i) => ({ text: `▸ ${line}`, options: { breakLine: i < impactLines.length - 1 } })),
        { x: 9.11, y: 3.57, w: 3.85, h: 0.98, fontFace: 'Arial', fontSize: 9.2, color: '1E293B', paraSpaceAfter: 5, valign: 'top' }
      );

      // Đội ngũ & GVHD
      s.addShape(pptx.ShapeType.roundRect, { x: 8.99, y: 4.76, w: 4.09, h: 1.89, fill: { color: 'FFFFFF' }, line: { color: 'BFDBFE', pt: 1 }, rectRadius: 0.1 });
      s.addText(str(body.teamTitle, 'Đội ngũ'), { x: 9.11, y: 4.83, w: 1.4, h: 0.26, fontFace: 'Arial', fontSize: 12, bold: true, color: '0B234A' });
      s.addText(str(body.mentorLine, 'GVHD: ThS. Nguyễn Thị Huệ'), { x: 10.4, y: 4.84, w: 2.56, h: 0.24, fontFace: 'Arial', fontSize: 9.5, bold: true, color: palette.accent, align: 'right' });
      s.addText(
        members.map((m, i) => ({ text: `▸ ${m.name}  (${m.badge})`, options: { breakLine: i < members.length - 1 } })),
        { x: 9.11, y: 5.15, w: 3.85, h: 1.42, fontFace: 'Arial', fontSize: 9.3, bold: true, color: '1E293B', paraSpaceAfter: 4, valign: 'top' }
      );

      // 5. BOTTOM QR & AI DISCLOSURE STRIP (y=6.78, h=0.72)
      const showQrAndAiBar = body.showQrAndAiBar !== false;
      if (showQrAndAiBar) {
        s.addShape(pptx.ShapeType.rect, { x: 0, y: 6.78, w: 13.333, h: 0.72, fill: { color: palette.footer } });
        s.addShape(pptx.ShapeType.rect, { x: 0, y: 6.78, w: 13.333, h: 0.035, fill: { color: 'F59E0B' } });
        s.addText(
          str(
            body.aiDisclosure,
            'KÊ KHAI SỬ DỤNG AI (QĐ 3342/QĐ-BGDĐT): Nhóm 05 HS THPT Quang Trung – Đống Đa trực tiếp xây dựng ý tưởng, lộ trình luyện giảng 5 khu, đối chiếu kiến thức Vật lí – tiếng Anh và tổ chức thử nghiệm dưới sự cố vấn của ThS. Nguyễn Thị Huệ. AI hỗ trợ có kiểm soát lập trình nguyên mẫu web, gợi ý song ngữ và luyện phát âm.'
          ),
          { x: 0.25, y: 6.84, w: 9.75, h: 0.62, fontFace: 'Arial', fontSize: 7.8, color: 'E2E8F0', valign: 'middle' }
        );
        const qrUrl = str(body.qrUrl, 'https://phy-english-1.ai.studio', 300);
        s.addText(
          [
            { text: 'DÙNG THỬ NGAY', options: { bold: true, fontSize: 8.5, color: 'FDE047', breakLine: true } },
            { text: qrUrl.replace(/^https?:\/\//, ''), options: { fontSize: 7.5, color: '7DD3FC' } },
          ],
          { x: 10.15, y: 6.86, w: 2.35, h: 0.58, fontFace: 'Arial', align: 'right', valign: 'middle' }
        );
        try {
          const qrDataUrl = await QRCode.toDataURL(qrUrl, {
            width: 300,
            margin: 1,
            errorCorrectionLevel: 'M',
            color: { dark: '#0B234A', light: '#FFFFFF' },
          });
          s.addShape(pptx.ShapeType.roundRect, { x: 12.58, y: 6.84, w: 0.58, h: 0.58, fill: { color: 'FFFFFF' }, rectRadius: 0.05 });
          s.addImage({ data: qrDataUrl, x: 12.61, y: 6.87, w: 0.52, h: 0.52 });
        } catch {
          // Ignore QR generation error
        }
      }
    } else {
    // 1. HEADER BANNER (PORTRAIT A1)
    s.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 11.69,
      h: 3.15,
      fill: { color: palette.header },
    });

    // Top-left school box
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.4,
      y: 0.25,
      w: 3.25,
      h: 0.72,
      fill: { color: 'FFFFFF' },
      rectRadius: 0.08,
    });
    s.addText(
      [
        { text: str(body.schoolLine1, 'Trường THPT Quang Trung – Đống Đa'), options: { bold: true, fontSize: 11.5, color: '0B234A', breakLine: true } },
        { text: str(body.schoolLine2, 'Hà Nội'), options: { bold: true, fontSize: 10.5, color: '1E40AF' } },
      ],
      { x: 0.52, y: 0.3, w: 3.05, h: 0.62, fontFace: 'Arial', valign: 'middle' }
    );

    // Top-center competition badge
    s.addText(
      [
        { text: str(body.competitionLine1, 'DỰ ÁN KHỞI NGHIỆP'), options: { bold: true, fontSize: 11.5, color: 'E0F2FE', breakLine: true } },
        { text: str(body.competitionLine2, 'SV_STARTUP LẦN THỨ IX'), options: { bold: true, fontSize: 15, color: 'FDE047' } },
      ],
      { x: 3.75, y: 0.24, w: 4.19, h: 0.72, fontFace: 'Arial', align: 'center', valign: 'middle' }
    );

    // Top-right field box
    s.addShape(pptx.ShapeType.roundRect, {
      x: 8.04,
      y: 0.25,
      w: 3.25,
      h: 0.72,
      fill: { color: 'FFFFFF' },
      rectRadius: 0.08,
    });
    s.addText(
      [
        { text: str(body.fieldLabel, 'Lĩnh vực dự thi:'), options: { bold: true, fontSize: 10, color: '475569', breakLine: true } },
        { text: str(body.fieldValue, 'Kinh doanh tạo tác động xã hội'), options: { bold: true, fontSize: 11.5, color: '0B234A' } },
      ],
      { x: 8.14, y: 0.3, w: 3.05, h: 0.62, fontFace: 'Arial', align: 'right', valign: 'middle' }
    );

    // Brand Title + Subtitle + Slogan Ribbon
    s.addText(str(body.brandTitle, 'PHY-ENGLISH'), {
      x: 0.6,
      y: 1.05,
      w: 10.49,
      h: 0.78,
      fontFace: 'Arial',
      fontSize: 44,
      bold: true,
      color: 'FFFFFF',
      align: 'center',
    });
    s.addText(
      str(
        body.brandSubtitle,
        'Hệ thống huấn luyện và hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng ứng dụng AI kết hợp học sinh trợ giảng'
      ),
      {
        x: 0.9,
        y: 1.85,
        w: 9.89,
        h: 0.55,
        fontFace: 'Arial',
        fontSize: 14,
        bold: true,
        color: 'F1F5F9',
        align: 'center',
      }
    );
    s.addShape(pptx.ShapeType.roundRect, {
      x: 2.35,
      y: 2.48,
      w: 6.99,
      h: 0.48,
      fill: { color: palette.ribbon },
      rectRadius: 0.24,
    });
    s.addText(str(body.slogan, '“Luyện trước khi dạy – Tự tin khi đứng lớp”'), {
      x: 2.45,
      y: 2.52,
      w: 6.79,
      h: 0.4,
      fontFace: 'Arial',
      fontSize: 15,
      bold: true,
      italic: true,
      color: '0B1F44',
      align: 'center',
      valign: 'middle',
    });

    // 2. ROW 2: VẤN ĐỀ + TEAM PHOTO + GIẢI PHÁP
    const problems = strArr(body.problems, [
      'Giáo viên Vật lí mất nhiều giờ tự chuyển giáo án song ngữ, dễ lệch thuật ngữ.',
      'Khó đọc công thức, kí hiệu Hy Lạp (α, ω, Φ) và thiếu công cụ luyện chuyên biệt.',
      'Ít môi trường an toàn để tập giảng thử trước khi đứng lớp.',
    ]);
    const solutions = strArr(body.solutions, [
      'Ứng dụng AI hỗ trợ toàn diện từ soạn giáo án song ngữ đến tập giảng.',
      'Chuẩn hóa ngữ liệu Vật lí GDPT 2018 kèm giọng đọc mẫu và mô phỏng theo bài.',
      'Học sinh giỏi tiếng Anh đồng hành, trở thành trợ giảng cho thầy cô.',
    ]);

    // Vấn đề Card
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.4,
      y: 3.4,
      w: 3.48,
      h: 2.65,
      fill: { color: 'FFFFFF' },
      line: { color: 'BFDBFE', pt: 1.2 },
      rectRadius: 0.12,
    });
    s.addText(str(body.problemsTitle, 'Vấn đề'), {
      x: 0.56,
      y: 3.52,
      w: 3.16,
      h: 0.36,
      fontFace: 'Arial',
      fontSize: 16,
      bold: true,
      color: 'B91C1C',
    });
    s.addText(
      problems.map((line, i) => ({
        text: `✕  ${line}`,
        options: { breakLine: i < problems.length - 1 },
      })),
      {
        x: 0.56,
        y: 3.94,
        w: 3.16,
        h: 2.0,
        fontFace: 'Arial',
        fontSize: 11.2,
        color: '1E293B',
        paraSpaceAfter: 8,
        valign: 'top',
      }
    );

    // Center Team Photo
    const customTeamPhoto = safeDataImage(body.teamPhotoDataUrl);
    let teamImgData: string | null = customTeamPhoto;
    if (!teamImgData) {
      const defaultPhotoPath = path.resolve(process.cwd(), 'src/assets/images/poster_team_group_photo.jpg');
      if (existsSync(defaultPhotoPath)) {
        teamImgData = `data:image/jpeg;base64,${readFileSync(defaultPhotoPath).toString('base64')}`;
      }
    }
    s.addShape(pptx.ShapeType.roundRect, {
      x: 4.08,
      y: 3.4,
      w: 3.53,
      h: 2.65,
      fill: { color: 'FFFFFF' },
      line: { color: 'FFFFFF', pt: 3 },
      rectRadius: 0.12,
    });
    if (teamImgData) {
      s.addImage({
        data: teamImgData,
        x: 4.14,
        y: 3.46,
        w: 3.41,
        h: 2.53,
        sizing: { type: 'cover', w: 3.41, h: 2.53 },
      });
    }

    // Giải pháp Card
    s.addShape(pptx.ShapeType.roundRect, {
      x: 7.81,
      y: 3.4,
      w: 3.48,
      h: 2.65,
      fill: { color: 'FFFFFF' },
      line: { color: 'BFDBFE', pt: 1.2 },
      rectRadius: 0.12,
    });
    s.addText(str(body.solutionsTitle, 'Giải pháp'), {
      x: 7.97,
      y: 3.52,
      w: 3.16,
      h: 0.36,
      fontFace: 'Arial',
      fontSize: 16,
      bold: true,
      color: '047857',
    });
    s.addText(
      solutions.map((line, i) => ({
        text: `✓  ${line}`,
        options: { breakLine: i < solutions.length - 1 },
      })),
      {
        x: 7.97,
        y: 3.94,
        w: 3.16,
        h: 2.0,
        fontFace: 'Arial',
        fontSize: 11.2,
        color: '1E293B',
        paraSpaceAfter: 8,
        valign: 'top',
      }
    );

    // 3. ROW 3: SẢN PHẨM CHÍNH (5 CARDS + LAPTOP CENTER)
    s.addShape(pptx.ShapeType.roundRect, {
      x: 4.35,
      y: 6.26,
      w: 3.0,
      h: 0.44,
      fill: { color: 'FFFFFF' },
      line: { color: '93C5FD', pt: 1.2 },
      rectRadius: 0.1,
    });
    s.addText(str(body.productsTitle, 'Sản phẩm chính'), {
      x: 4.4,
      y: 6.29,
      w: 2.9,
      h: 0.38,
      fontFace: 'Arial',
      fontSize: 16,
      bold: true,
      color: '0B234A',
      align: 'center',
      valign: 'middle',
    });

    const rawCards = Array.isArray(body.productCards) ? body.productCards : [];
    const defaultCards = [
      { title: 'Xưởng giáo án song ngữ', desc: 'Chuyển Word/PDF sang 2 cột Việt–Anh giữ bố cục, xuất Word, Kho 3 lớp riêng tư.' },
      { title: 'Phòng luyện phản xạ 5 khu', desc: 'Đọc công thức 2 lớp, giọng mẫu AI, chấm phát âm & tập giảng thử 25–30p/bài.' },
      { title: 'Mô phỏng Vật lí theo bài', desc: '5 mô phỏng mẫu (Rơi tự do, lực, đồ thị, lò xo, từ thông) & tự sinh đồ thị theo giáo án.' },
      { title: 'Ôn cấp tốc & Dịch SOS', desc: 'Ôn nhanh 3–5–10p trước giờ dạy, dịch chuẩn lớp học + IPA, Sổ tay lỗi sai & Phiếu PDF.' },
      { title: 'Góc Trợ giảng Zoom 1-1', desc: 'Tập giảng thử 30p qua Zoom cùng 5 HS IELTS 7.0–8.0; sửa phát âm & đóng vai HS hỏi đáp.' },
    ];
    const cards = defaultCards.map((def, idx) => {
      const c = rawCards[idx] as { title?: unknown; desc?: unknown } | undefined;
      return {
        title: str(c?.title, def.title, 120),
        desc: str(c?.desc, def.desc, 260),
      };
    });

    // Left 3 cards
    cards.slice(0, 3).forEach((card, idx) => {
      const cy = 6.86 + idx * 1.07;
      s.addShape(pptx.ShapeType.roundRect, {
        x: 0.4,
        y: cy,
        w: 3.48,
        h: 0.96,
        fill: { color: 'FFFFFF' },
        line: { color: 'BFDBFE', pt: 1.1 },
        rectRadius: 0.1,
      });
      s.addText(
        [
          { text: card.title, options: { bold: true, fontSize: 11.5, color: palette.accent, breakLine: true } },
          { text: card.desc, options: { fontSize: 9.8, color: '334155' } },
        ],
        { x: 0.54, y: cy + 0.06, w: 3.2, h: 0.84, fontFace: 'Arial', valign: 'middle' }
      );
    });

    // Center Laptop Frame
    const customScreenPhoto = safeDataImage(body.screenPhotoDataUrl);
    s.addShape(pptx.ShapeType.roundRect, {
      x: 4.08,
      y: 7.02,
      w: 3.53,
      h: 2.55,
      fill: { color: '0F2342' },
      line: { color: '1E293B', pt: 3 },
      rectRadius: 0.12,
    });
    if (customScreenPhoto) {
      s.addImage({
        data: customScreenPhoto,
        x: 4.18,
        y: 7.12,
        w: 3.33,
        h: 2.35,
        sizing: { type: 'cover', w: 3.33, h: 2.35 },
      });
    } else {
      s.addShape(pptx.ShapeType.rect, {
        x: 4.18,
        y: 7.12,
        w: 3.33,
        h: 2.35,
        fill: { color: 'EAF4FF' },
      });
      s.addText(
        [
          { text: str(body.laptopTitle, 'Newton’s Second Law'), options: { bold: true, fontSize: 14, color: '0B234A', breakLine: true } },
          { text: str(body.laptopSubtitle, '(Định luật II Newton)'), options: { bold: true, fontSize: 10.5, color: '334155', breakLine: true } },
          { text: `\n${str(body.laptopFormula, 'F = m · a')}\n`, options: { bold: true, italic: true, fontSize: 26, color: '0B234A', breakLine: true } },
          { text: str(body.laptopCaption, 'Giáo án 2 cột · Đọc mẫu 0s · Mô phỏng theo bài'), options: { bold: true, fontSize: 9.2, color: palette.accent } },
        ],
        { x: 4.25, y: 7.22, w: 3.19, h: 2.15, fontFace: 'Arial', align: 'center', valign: 'middle' }
      );
    }
    s.addShape(pptx.ShapeType.rect, {
      x: 4.24,
      y: 9.6,
      w: 3.21,
      h: 0.14,
      fill: { color: '94A3B8' },
    });

    // Right 2 cards
    cards.slice(3, 5).forEach((card, offset) => {
      const cy = 7.06 + offset * 1.48;
      s.addShape(pptx.ShapeType.roundRect, {
        x: 7.81,
        y: cy,
        w: 3.48,
        h: 1.32,
        fill: { color: 'FFFFFF' },
        line: { color: 'BFDBFE', pt: 1.1 },
        rectRadius: 0.1,
      });
      s.addText(
        [
          { text: card.title, options: { bold: true, fontSize: 12, color: offset === 0 ? 'B45309' : '6D28D9', breakLine: true } },
          { text: card.desc, options: { fontSize: 10.2, color: '334155' } },
        ],
        { x: 7.95, y: cy + 0.08, w: 3.2, h: 1.16, fontFace: 'Arial', valign: 'middle' }
      );
    });

    // 4. ĐIỂM SÁNG TẠO: TRỢ GIẢNG NGƯỢC
    s.addShape(pptx.ShapeType.roundRect, {
      x: 0.4,
      y: 10.18,
      w: 10.89,
      h: 0.46,
      fill: { color: palette.ribbon },
      rectRadius: 0.1,
    });
    s.addText(
      `${str(body.innovationLabel, 'Điểm sáng tạo:')}  ${str(body.innovationTitle, 'Mô hình “Trợ giảng ngược – Reverse Mentoring”')}`,
      {
        x: 0.5,
        y: 10.22,
        w: 10.69,
        h: 0.38,
        fontFace: 'Arial',
        fontSize: 14,
        bold: true,
        color: '0B1F44',
        align: 'center',
        valign: 'middle',
      }
    );

    const rawSteps = Array.isArray(body.innovationSteps) ? body.innovationSteps : [];
    const defaultSteps = [
      { title: 'AI', desc: 'Hỗ trợ tự luyện 24/7' },
      { title: 'Học sinh', desc: 'Đồng hành ngôn ngữ, phát âm, phản xạ' },
      { title: 'Giáo viên', desc: 'Làm chủ chuyên môn Vật lí và sư phạm' },
    ];
    defaultSteps.forEach((def, idx) => {
      const st = rawSteps[idx] as { title?: unknown; desc?: unknown } | undefined;
      const sx = 0.4 + idx * 2.78;
      s.addShape(pptx.ShapeType.roundRect, {
        x: sx,
        y: 10.8,
        w: 2.5,
        h: 1.0,
        fill: { color: 'FFFFFF' },
        line: { color: 'BFDBFE', pt: 1.1 },
        rectRadius: 0.1,
      });
      s.addText(
        [
          { text: str(st?.title, def.title, 60), options: { bold: true, fontSize: 13, color: '0B234A', breakLine: true } },
          { text: str(st?.desc, def.desc, 140), options: { fontSize: 10, color: '475569' } },
        ],
        { x: sx + 0.12, y: 10.86, w: 2.26, h: 0.88, fontFace: 'Arial', align: 'center', valign: 'middle' }
      );
      s.addText(idx < 2 ? '+' : '→', {
        x: sx + 2.5,
        y: 11.06,
        w: 0.28,
        h: 0.45,
        fontFace: 'Arial',
        fontSize: 18,
        bold: true,
        color: palette.accent,
        align: 'center',
      });
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: 8.74,
      y: 10.8,
      w: 2.55,
      h: 1.0,
      fill: { color: palette.ribbon },
      rectRadius: 0.1,
    });
    s.addText(str(body.innovationResult, 'Tự tin giảng dạy Vật lí song ngữ'), {
      x: 8.84,
      y: 10.86,
      w: 2.35,
      h: 0.88,
      fontFace: 'Arial',
      fontSize: 13,
      bold: true,
      color: '0B1F44',
      align: 'center',
      valign: 'middle',
    });

    // 5. BOTTOM 4 CARDS
    const cardW = 2.6;
    const cardGap = 0.163;
    const bottomY = 12.04;
    const bottomH = 2.86;

    const businessLines = strArr(body.businessLines, [
      'FREE: 0đ (trải nghiệm cơ bản)',
      'PRO: 249.000đ/năm',
      'PRO+: 179.000đ/tháng (2 buổi Zoom)',
      'Gói trường học: 50.000đ/tài khoản/tháng',
    ]);
    const impactLines = strArr(body.impactLines, [
      'Tài trợ 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố (~1.200 HS).',
      'Mục tiêu Năm 1: 15 trường B2B & 66 GV cá nhân; tạo việc làm tri thức cho HS giỏi.',
    ]);
    const rawMembers = Array.isArray(body.members) ? body.members : [];
    const defaultMembers = [
      { name: 'Phạm Nam Khánh', badge: 'IELTS 7.0 · HSG Lí' },
      { name: 'Nguyễn Nhã Thái An', badge: 'IELTS 8.0' },
      { name: 'Lê Minh Anh', badge: 'IELTS 7.5' },
      { name: 'Trần Hà Quang Minh', badge: 'IELTS 7.5' },
      { name: 'Lê Huy Phong', badge: 'IELTS 7.0 · SAT 1510' },
    ];
    const members = defaultMembers.map((def, i) => {
      const m = rawMembers[i] as { name?: unknown; badge?: unknown } | undefined;
      return { name: str(m?.name, def.name, 80), badge: str(m?.badge, def.badge, 80) };
    });

    // Card 1: Khách hàng
    const x1 = 0.4;
    s.addShape(pptx.ShapeType.roundRect, {
      x: x1,
      y: bottomY,
      w: cardW,
      h: bottomH,
      fill: { color: 'FFFFFF' },
      line: { color: 'BFDBFE', pt: 1.1 },
      rectRadius: 0.1,
    });
    s.addText(str(body.customerTitle, 'Khách hàng'), {
      x: x1 + 0.14,
      y: bottomY + 0.12,
      w: cardW - 0.28,
      h: 0.34,
      fontFace: 'Arial',
      fontSize: 13.5,
      bold: true,
      color: '0B234A',
    });
    s.addText(
      str(
        body.customerText,
        'Tổ Vật lí/Trường THPT (B2B), giáo viên Vật lí cá nhân (B2C) & giáo viên vùng khó khăn của thành phố.'
      ),
      {
        x: x1 + 0.14,
        y: bottomY + 0.54,
        w: cardW - 0.28,
        h: bottomH - 0.68,
        fontFace: 'Arial',
        fontSize: 11,
        color: '1E293B',
        valign: 'top',
      }
    );

    // Card 2: Mô hình kinh doanh
    const x2 = x1 + cardW + cardGap;
    s.addShape(pptx.ShapeType.roundRect, {
      x: x2,
      y: bottomY,
      w: cardW,
      h: bottomH,
      fill: { color: 'FFFFFF' },
      line: { color: 'BFDBFE', pt: 1.1 },
      rectRadius: 0.1,
    });
    s.addText(str(body.businessTitle, 'Mô hình kinh doanh'), {
      x: x2 + 0.14,
      y: bottomY + 0.12,
      w: cardW - 0.28,
      h: 0.34,
      fontFace: 'Arial',
      fontSize: 13.5,
      bold: true,
      color: '0B234A',
    });
    s.addText(
      businessLines.map((line, i) => ({
        text: `▸ ${line}`,
        options: { breakLine: i < businessLines.length - 1 },
      })),
      {
        x: x2 + 0.14,
        y: bottomY + 0.54,
        w: cardW - 0.28,
        h: bottomH - 0.66,
        fontFace: 'Arial',
        fontSize: 10.2,
        bold: true,
        color: '1E293B',
        paraSpaceAfter: 6,
        valign: 'top',
      }
    );

    // Card 3: Tác động xã hội
    const x3 = x2 + cardW + cardGap;
    s.addShape(pptx.ShapeType.roundRect, {
      x: x3,
      y: bottomY,
      w: cardW,
      h: bottomH,
      fill: { color: 'FFFFFF' },
      line: { color: 'A7F3D0', pt: 1.2 },
      rectRadius: 0.1,
    });
    s.addText(str(body.impactTitle, 'Tác động xã hội'), {
      x: x3 + 0.14,
      y: bottomY + 0.12,
      w: cardW - 0.28,
      h: 0.34,
      fontFace: 'Arial',
      fontSize: 13.5,
      bold: true,
      color: '065F46',
    });
    s.addText(
      impactLines.map((line, i) => ({
        text: `▸ ${line}`,
        options: { breakLine: i < impactLines.length - 1 },
      })),
      {
        x: x3 + 0.14,
        y: bottomY + 0.54,
        w: cardW - 0.28,
        h: bottomH - 0.66,
        fontFace: 'Arial',
        fontSize: 10.2,
        color: '1E293B',
        paraSpaceAfter: 8,
        valign: 'top',
      }
    );

    // Card 4: Đội ngũ
    const x4 = x3 + cardW + cardGap;
    s.addShape(pptx.ShapeType.roundRect, {
      x: x4,
      y: bottomY,
      w: cardW,
      h: bottomH,
      fill: { color: 'FFFFFF' },
      line: { color: 'BFDBFE', pt: 1.1 },
      rectRadius: 0.1,
    });
    s.addText(str(body.teamTitle, 'Đội ngũ'), {
      x: x4 + 0.14,
      y: bottomY + 0.12,
      w: cardW - 0.28,
      h: 0.34,
      fontFace: 'Arial',
      fontSize: 13.5,
      bold: true,
      color: '0B234A',
    });
    s.addText(
      [
        { text: str(body.mentorLine, 'GVHD: ThS. Nguyễn Thị Huệ'), options: { bold: true, fontSize: 10, color: '0B234A', breakLine: true } },
        ...members.map((m, i) => ({
          text: `▸ ${m.name} (${m.badge})`,
          options: { fontSize: 9.2, color: '1E293B', breakLine: i < members.length - 1 },
        })),
      ],
      {
        x: x4 + 0.12,
        y: bottomY + 0.5,
        w: cardW - 0.24,
        h: bottomH - 0.6,
        fontFace: 'Arial',
        paraSpaceAfter: 4,
        valign: 'top',
      }
    );

    // 6. FOOTER QR + AI DISCLOSURE
    const showQrAndAiBar = body.showQrAndAiBar !== false;
    if (showQrAndAiBar) {
      s.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 15.1,
        w: 11.69,
        h: 1.44,
        fill: { color: palette.footer },
      });
      s.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 15.1,
        w: 11.69,
        h: 0.06,
        fill: { color: 'F59E0B' },
      });
      s.addText(
        str(
          body.aiDisclosure,
          'KÊ KHAI SỬ DỤNG AI (QĐ 3342/QĐ-BGDĐT): Nhóm 05 HS THPT Quang Trung – Đống Đa trực tiếp xây dựng ý tưởng, lộ trình luyện giảng 5 khu, đối chiếu kiến thức Vật lí – tiếng Anh và tổ chức thử nghiệm dưới sự cố vấn của ThS. Nguyễn Thị Huệ. AI hỗ trợ có kiểm soát lập trình nguyên mẫu web, gợi ý song ngữ và luyện phát âm.'
        ),
        {
          x: 0.4,
          y: 15.25,
          w: 7.7,
          h: 1.15,
          fontFace: 'Arial',
          fontSize: 9.2,
          color: 'E2E8F0',
          valign: 'middle',
        }
      );

      const qrUrl = str(body.qrUrl, 'https://phy-english-1.ai.studio', 300);
      s.addText(
        [
          { text: 'DÙNG THỬ NGAY', options: { bold: true, fontSize: 10.5, color: 'FDE047', breakLine: true } },
          { text: str(body.qrCaption, 'Quét mã trải nghiệm web chạy thật'), options: { fontSize: 9, color: 'E2E8F0', breakLine: true } },
          { text: qrUrl.replace(/^https?:\/\//, ''), options: { fontSize: 8.5, color: '7DD3FC' } },
        ],
        {
          x: 8.2,
          y: 15.28,
          w: 1.9,
          h: 1.05,
          fontFace: 'Arial',
          align: 'right',
          valign: 'middle',
        }
      );
      try {
        const qrDataUrl = await QRCode.toDataURL(qrUrl, {
          width: 320,
          margin: 1,
          errorCorrectionLevel: 'M',
          color: { dark: '#0B234A', light: '#FFFFFF' },
        });
        s.addShape(pptx.ShapeType.roundRect, {
          x: 10.22,
          y: 15.24,
          w: 1.1,
          h: 1.1,
          fill: { color: 'FFFFFF' },
          rectRadius: 0.08,
        });
        s.addImage({ data: qrDataUrl, x: 10.28, y: 15.3, w: 0.98, h: 0.98 });
      } catch {
        // Ignore QR generation error
      }
    }
    }

    const arrayBuffer = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${
        isLandscape
          ? 'Poster_Ngang_16x9_Slide_PHY_ENGLISH_SV_STARTUP_IX.pptx'
          : 'Poster_Dung_A1_PHY_ENGLISH_SV_STARTUP_IX.pptx'
      }"`
    );
    res.setHeader('Content-Length', String(arrayBuffer.length));
    res.send(arrayBuffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể tạo file Poster PowerPoint chỉnh sửa được: ${
        err instanceof Error ? err.message : String(err)
      }`,
    });
  }
});

app.post('/api/export/solution-slide-pptx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const str = (v: unknown, fallback = '', max = 420): string =>
      typeof v === 'string' ? v.replace(/\r/g, '').trim().slice(0, max) : fallback;

    const themeKey = str(body.theme, 'academic-light', 32);
    const palette =
      themeKey === 'navy-keynote'
        ? {
            bg: '0A1628',
            headerBg: '0D213F',
            headerText: 'FFFFFF',
            eyebrow: 'FCD34D',
            accentBar: 'F59E0B',
            cardBg: '112240',
            cardBorder: '233F66',
            cardTitle: 'FFFFFF',
            cardBody: 'CBD5E1',
            stepNumBg: 'F59E0B',
            stepNumText: '0B1F3A',
            stepTag: '7DD3FC',
            diffBg: '132B4C',
            diffBorder: '2B4C7E',
            diffText: 'FFFFFF',
            diffMuted: 'CBD5E1',
            metricBg: '0B1B33',
            metricText: 'FCD34D',
            footerBg: '07101E',
            footerText: '94A3B8',
            captionBg: '10233F',
            captionText: 'CBD5E1',
          }
        : themeKey === 'royal-blue'
        ? {
            bg: 'EFF6FF',
            headerBg: '0C4A6E',
            headerText: 'FFFFFF',
            eyebrow: 'BAE6FD',
            accentBar: '38BDF8',
            cardBg: 'FFFFFF',
            cardBorder: 'BAE6FD',
            cardTitle: '0C4A6E',
            cardBody: '334155',
            stepNumBg: '0284C7',
            stepNumText: 'FFFFFF',
            stepTag: '0369A1',
            diffBg: '0C4A6E',
            diffBorder: '0284C7',
            diffText: 'FFFFFF',
            diffMuted: 'E0F2FE',
            metricBg: '082F49',
            metricText: 'FDE047',
            footerBg: 'DBEAFE',
            footerText: '0C4A6E',
            captionBg: 'E0F2FE',
            captionText: '0C4A6E',
          }
        : {
            bg: 'F4F7FB',
            headerBg: '0B1F3A',
            headerText: 'FFFFFF',
            eyebrow: 'FCD34D',
            accentBar: 'F59E0B',
            cardBg: 'FFFFFF',
            cardBorder: 'D6E2F0',
            cardTitle: '0B1F3A',
            cardBody: '334155',
            stepNumBg: '0E4D7A',
            stepNumText: 'FFFFFF',
            stepTag: 'B45309',
            diffBg: '0B1F3A',
            diffBorder: '1E3A5F',
            diffText: 'FFFFFF',
            diffMuted: 'CBD5E1',
            metricBg: '122B4E',
            metricText: 'FCD34D',
            footerBg: 'E6EEF8',
            footerText: '334155',
            captionBg: 'E2E8F0',
            captionText: '1E293B',
          };

    const PptxCtor = (PptxGenJS as unknown as { default?: typeof PptxGenJS }).default || PptxGenJS;
    const pptx = new PptxCtor();
    pptx.layout = 'LAYOUT_WIDE'; // 13.333 × 7.5 in (exact 16:9 widescreen slide)
    pptx.author = 'PHY-ENGLISH · Trường THPT Quang Trung – Đống Đa, Hà Nội';
    pptx.subject = 'Slide Giải pháp chỉnh sửa được · SV_STARTUP lần thứ IX';
    pptx.title = 'SLIDE GIẢI PHÁP PHY-ENGLISH (16:9)';

    const s = pptx.addSlide();
    s.background = { color: palette.bg };

    // 1. HEADER BAR (0 .. 1.38 in)
    s.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.333,
      h: 1.36,
      fill: { color: palette.headerBg },
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 1.36,
      w: 13.333,
      h: 0.055,
      fill: { color: palette.accentBar },
    });

    s.addText(str(body.eyebrow, 'PHẦN 02 · GIẢI PHÁP & SẢN PHẨM CỐT LÕI', 140), {
      x: 0.45,
      y: 0.14,
      w: 8.6,
      h: 0.24,
      fontFace: 'Arial',
      fontSize: 10,
      bold: true,
      color: palette.eyebrow,
    });
    s.addText(str(body.title, 'GIẢI PHÁP PHY-ENGLISH: QUY TRÌNH LUYỆN GIẢNG 4 BƯỚC KHÉP KÍN', 180), {
      x: 0.45,
      y: 0.37,
      w: 8.9,
      h: 0.46,
      fontFace: 'Arial',
      fontSize: 18.5,
      bold: true,
      color: palette.headerText,
    });
    s.addText(
      str(
        body.subtitle,
        'Tổ chức lại quy trình chuẩn bị & tập giảng Vật lí song ngữ ngay từ chính giáo án thầy cô sắp dạy — không cần mua thêm thiết bị.',
        260
      ),
      {
        x: 0.45,
        y: 0.84,
        w: 8.9,
        h: 0.44,
        fontFace: 'Arial',
        fontSize: 10.2,
        color: 'E2E8F0',
      }
    );

    // Right brand box inside header
    s.addShape(pptx.ShapeType.roundRect, {
      x: 9.55,
      y: 0.2,
      w: 3.35,
      h: 0.96,
      fill: { color: '132B4C' },
      line: { color: '335785', width: 1 },
      rectRadius: 0.08,
    });
    s.addText(str(body.brandTag, 'PHY-ENGLISH · SV_STARTUP IX', 90), {
      x: 9.68,
      y: 0.28,
      w: 3.1,
      h: 0.28,
      fontFace: 'Arial',
      fontSize: 10.5,
      bold: true,
      color: palette.eyebrow,
      align: 'right',
    });
    s.addText(str(body.slogan, '“Luyện trước khi dạy – Tự tin khi đứng lớp”', 120), {
      x: 9.68,
      y: 0.58,
      w: 3.1,
      h: 0.48,
      fontFace: 'Arial',
      fontSize: 10,
      italic: true,
      color: 'FFFFFF',
      align: 'right',
    });

    // 2. LEFT COLUMN: 4-STEP PIPELINE (2×2 editable cards, x: 0.42 .. 8.32, y: 1.62 .. 6.84)
    const rawSteps = Array.isArray(body.steps) ? body.steps : [];
    const defaultSteps = [
      {
        num: '01',
        tag: 'SOẠN & CHUẨN HÓA',
        title: 'Xưởng giáo án song ngữ 2 cột & Kho 3 lớp',
        desc: 'Tải file Word/PDF tiếng Việt để chuyển sang bảng song ngữ 2 cột giữ nguyên bố cục, bấm nghe từng câu 0 giây, xuất Word (.docx) và tách riêng 3 lớp kho bảo vệ bản quyền giáo viên.',
      },
      {
        num: '02',
        tag: 'TỰ LUYỆN 25–30 PHÚT',
        title: 'Phòng luyện phản xạ 5 khu & Mô phỏng theo bài',
        desc: 'Đọc công thức 2 lớp (chữ Hy Lạp, đơn vị SI), giọng đọc mẫu đã lọc kí hiệu IPA, AI chấm phát âm 5 tiêu chí cùng 5 mô phỏng mẫu & tự sinh đồ thị tương tác theo từng giáo án.',
      },
      {
        num: '03',
        tag: 'TRƯỚC GIỜ LÊN LỚP',
        title: 'Ôn cấp tốc 3–5–10 phút, Dịch SOS & Sổ lỗi sai',
        desc: 'Chế độ “Tôi sắp lên lớp” chỉ lọc 3–5 từ/câu hay vấp nhất để ôn giờ ra chơi; dịch nhanh chuẩn văn phong đứng lớp kèm IPA, kho câu SOS xử lí tình huống và xuất Phiếu tiến bộ PDF.',
      },
      {
        num: '04',
        tag: 'ĐỒNG HÀNH THỰC CHIẾN',
        title: 'Góc Trợ giảng ngược (Reverse Mentoring) Zoom 1-1',
        desc: 'Đặt lịch tập giảng thử 30 phút qua Zoom cùng 05 học sinh THPT (IELTS 7.0–8.0) để sửa phát âm và đóng vai học sinh hỏi đáp; thầy cô tự chọn chia sẻ Sổ lỗi sai trước buổi học.',
      },
    ];

    const stepW = 3.84;
    const stepH = 2.48;
    const stepGapX = 0.22;
    const stepGapY = 0.22;

    for (let i = 0; i < 4; i++) {
      const item = (rawSteps[i] && typeof rawSteps[i] === 'object'
        ? rawSteps[i]
        : defaultSteps[i]) as Record<string, unknown>;
      const col = i % 2;
      const row = Math.floor(i / 2);
      const sx = 0.42 + col * (stepW + stepGapX);
      const sy = 1.62 + row * (stepH + stepGapY);

      s.addShape(pptx.ShapeType.roundRect, {
        x: sx,
        y: sy,
        w: stepW,
        h: stepH,
        fill: { color: palette.cardBg },
        line: { color: palette.cardBorder, width: 1.2 },
        rectRadius: 0.1,
      });

      // Step number badge
      s.addShape(pptx.ShapeType.roundRect, {
        x: sx + 0.16,
        y: sy + 0.16,
        w: 0.46,
        h: 0.36,
        fill: { color: palette.stepNumBg },
        rectRadius: 0.06,
      });
      s.addText(str(item.num, defaultSteps[i].num, 6), {
        x: sx + 0.16,
        y: sy + 0.16,
        w: 0.46,
        h: 0.36,
        fontFace: 'Arial',
        fontSize: 12,
        bold: true,
        color: palette.stepNumText,
        align: 'center',
        valign: 'middle',
      });

      // Step tag
      s.addText(str(item.tag, defaultSteps[i].tag, 60), {
        x: sx + 0.72,
        y: sy + 0.21,
        w: stepW - 0.86,
        h: 0.26,
        fontFace: 'Arial',
        fontSize: 8.8,
        bold: true,
        color: palette.stepTag,
      });

      // Step title
      s.addText(str(item.title, defaultSteps[i].title, 120), {
        x: sx + 0.16,
        y: sy + 0.62,
        w: stepW - 0.32,
        h: 0.56,
        fontFace: 'Arial',
        fontSize: 12.2,
        bold: true,
        color: palette.cardTitle,
        valign: 'top',
      });

      // Step description
      s.addText(str(item.desc, defaultSteps[i].desc, 380), {
        x: sx + 0.16,
        y: sy + 1.2,
        w: stepW - 0.32,
        h: 1.16,
        fontFace: 'Arial',
        fontSize: 9.6,
        color: palette.cardBody,
        valign: 'top',
      });
    }

    // 3. RIGHT COLUMN: VISUAL FRAME + REVERSE MENTORING CARD (x: 8.54 .. 12.91, w: 4.37)
    const rightX = 8.54;
    const rightW = 4.37;

    // 3a. Visual Frame (y: 1.62 .. 3.92, h: 2.30)
    s.addShape(pptx.ShapeType.roundRect, {
      x: rightX,
      y: 1.62,
      w: rightW,
      h: 2.32,
      fill: { color: palette.cardBg },
      line: { color: palette.cardBorder, width: 1.2 },
      rectRadius: 0.1,
    });

    const rawVisual = typeof body.visualImageDataUrl === 'string' ? body.visualImageDataUrl.trim() : '';
    const isValidDataImage = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(rawVisual);
    if (isValidDataImage) {
      s.addImage({
        data: rawVisual,
        x: rightX + 0.1,
        y: 1.7,
        w: rightW - 0.2,
        h: 1.82,
        sizing: { type: 'cover', w: rightW - 0.2, h: 1.82 },
      });
    } else {
      const defaultBuf = resolvePptImageBuffer('ppt_slide_bilingual_app_1797594800551.jpg');
      if (defaultBuf) {
        s.addImage({
          data: `data:image/jpeg;base64,${defaultBuf.toString('base64')}`,
          x: rightX + 0.1,
          y: 1.7,
          w: rightW - 0.2,
          h: 1.82,
          sizing: { type: 'cover', w: rightW - 0.2, h: 1.82 },
        });
      }
    }

    s.addShape(pptx.ShapeType.rect, {
      x: rightX + 0.1,
      y: 3.56,
      w: rightW - 0.2,
      h: 0.3,
      fill: { color: palette.captionBg },
    });
    s.addText(str(body.visualCaption, 'Giao diện web chạy thực tế · phy-english-1.ai.studio', 120), {
      x: rightX + 0.16,
      y: 3.57,
      w: rightW - 0.32,
      h: 0.28,
      fontFace: 'Arial',
      fontSize: 8.6,
      bold: true,
      color: palette.captionText,
      align: 'center',
      valign: 'middle',
    });

    // 3b. Differentiator Card (y: 4.10 .. 6.80, h: 2.70)
    s.addShape(pptx.ShapeType.roundRect, {
      x: rightX,
      y: 4.1,
      w: rightW,
      h: 2.7,
      fill: { color: palette.diffBg },
      line: { color: palette.diffBorder, width: 1.2 },
      rectRadius: 0.1,
    });

    s.addText(str(body.diffLabel, 'ĐIỂM KHÁC BIỆT CỐT LÕI', 80), {
      x: rightX + 0.18,
      y: 4.2,
      w: rightW - 0.36,
      h: 0.22,
      fontFace: 'Arial',
      fontSize: 8.5,
      bold: true,
      color: palette.eyebrow,
    });
    s.addText(str(body.diffTitle, 'Mô hình “Trợ giảng ngược – Reverse Mentoring”', 120), {
      x: rightX + 0.18,
      y: 4.42,
      w: rightW - 0.36,
      h: 0.34,
      fontFace: 'Arial',
      fontSize: 11.8,
      bold: true,
      color: palette.diffText,
    });

    const rawPillars = Array.isArray(body.pillars) ? body.pillars : [];
    const defaultPillars = [
      {
        role: 'AI hỗ trợ tự luyện 24/7',
        detail: 'Chuyển giáo án 2 cột, lọc sạch IPA, đọc đúng đơn vị SI và chấm phát âm 5 tiêu chí.',
      },
      {
        role: '05 HS IELTS 7.0–8.0 đồng hành',
        detail: 'Chỉ góp ý phát âm, ngữ điệu và đóng vai học sinh đặt câu hỏi bất ngờ qua Zoom 1-1.',
      },
      {
        role: 'Giáo viên làm chủ chuyên môn',
        detail: 'Hoàn toàn giữ quyền quyết định kiến thức Vật lí, phương pháp sư phạm và dữ liệu bài dạy.',
      },
    ];

    let py = 4.82;
    for (let i = 0; i < 3; i++) {
      const p = (rawPillars[i] && typeof rawPillars[i] === 'object'
        ? rawPillars[i]
        : defaultPillars[i]) as Record<string, unknown>;
      s.addText(
        [
          {
            text: `▸ ${str(p.role, defaultPillars[i].role, 80)}: `,
            options: { bold: true, color: palette.eyebrow, fontSize: 9.2 },
          },
          {
            text: str(p.detail, defaultPillars[i].detail, 180),
            options: { color: palette.diffMuted, fontSize: 8.8 },
          },
        ],
        {
          x: rightX + 0.18,
          y: py,
          w: rightW - 0.36,
          h: 0.46,
          fontFace: 'Arial',
          valign: 'top',
        }
      );
      py += 0.47;
    }

    // Highlight Metric pill bar at bottom of differentiator card
    s.addShape(pptx.ShapeType.roundRect, {
      x: rightX + 0.16,
      y: 6.28,
      w: rightW - 0.32,
      h: 0.4,
      fill: { color: palette.metricBg },
      line: { color: palette.accentBar, width: 1 },
      rectRadius: 0.06,
    });
    s.addText(
      str(
        body.highlightMetric,
        'Tiết kiệm 70–80% chi phí so với gia sư 1-1 · Trọn 01 bài chỉ 25–30 phút',
        150
      ),
      {
        x: rightX + 0.22,
        y: 6.3,
        w: rightW - 0.44,
        h: 0.36,
        fontFace: 'Arial',
        fontSize: 8.6,
        bold: true,
        color: palette.metricText,
        align: 'center',
        valign: 'middle',
      }
    );

    // 4. FOOTER BAR (y: 7.00 .. 7.50)
    s.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 7.0,
      w: 13.333,
      h: 0.5,
      fill: { color: palette.footerBg },
    });
    s.addText(str(body.footerLeft, 'Trường THPT Quang Trung – Đống Đa, Hà Nội · GVHD: ThS. Nguyễn Thị Huệ', 140), {
      x: 0.45,
      y: 7.08,
      w: 8.2,
      h: 0.34,
      fontFace: 'Arial',
      fontSize: 9.2,
      bold: true,
      color: palette.footerText,
      valign: 'middle',
    });
    s.addText(str(body.footerRight, 'phy-english-1.ai.studio · Slide Giải pháp', 100), {
      x: 8.8,
      y: 7.08,
      w: 4.1,
      h: 0.34,
      fontFace: 'Arial',
      fontSize: 9.2,
      bold: true,
      color: palette.footerText,
      align: 'right',
      valign: 'middle',
    });

    const arrayBuffer = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Slide_Giai_Phap_Sua_Duoc_16x9_PHY_ENGLISH.pptx"'
    );
    res.setHeader('Content-Length', String(arrayBuffer.length));
    res.send(arrayBuffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể tạo file PowerPoint Slide Giải pháp: ${
        err instanceof Error ? err.message : String(err)
      }`,
    });
  }
});

app.post('/api/export/impact-slide-pptx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const str = (v: unknown, fallback = '', max = 420): string =>
      typeof v === 'string' ? v.replace(/\r/g, '').trim().slice(0, max) : fallback;

    const themeKey = str(body.theme, 'emerald-academic', 32);
    const palette =
      themeKey === 'navy-keynote'
        ? {
            bg: '0A1628',
            headerBg: '0D213F',
            headerText: 'FFFFFF',
            eyebrow: 'FCD34D',
            accentBar: 'F59E0B',
            metricBg: '112240',
            metricBorder: '284B7A',
            metricValue: '6EE7B7',
            metricLabel: 'FFFFFF',
            metricSub: '94A3B8',
            cardBg: '112240',
            cardBorder: '233F66',
            cardTitle: 'FFFFFF',
            cardBody: 'CBD5E1',
            numBg: 'F59E0B',
            numText: '0B1F3A',
            catColor: '7DD3FC',
            measureBg: '132B4C',
            measureBorder: 'F59E0B',
            measureText: 'FFFFFF',
            measureMuted: 'CBD5E1',
            visionBg: '0B1B33',
            captionBg: '0D1E38',
            captionText: 'CBD5E1',
            footerBg: '07101E',
            footerText: '94A3B8',
          }
        : themeKey === 'ocean-clean'
        ? {
            bg: 'F4F7FB',
            headerBg: '0C4A6E',
            headerText: 'FFFFFF',
            eyebrow: 'BAE6FD',
            accentBar: '38BDF8',
            metricBg: 'FFFFFF',
            metricBorder: 'BAE6FD',
            metricValue: '0369A1',
            metricLabel: '0C4A6E',
            metricSub: '475569',
            cardBg: 'FFFFFF',
            cardBorder: 'CBE3F6',
            cardTitle: '0C4A6E',
            cardBody: '334155',
            numBg: '0284C7',
            numText: 'FFFFFF',
            catColor: '0369A1',
            measureBg: '0C4A6E',
            measureBorder: '38BDF8',
            measureText: 'FFFFFF',
            measureMuted: 'E0F2FE',
            visionBg: '082F49',
            captionBg: 'E2EFFA',
            captionText: '0C4A6E',
            footerBg: 'E2EFFA',
            footerText: '0C4A6E',
          }
        : {
            bg: 'F4F8F6',
            headerBg: '0B253A',
            headerText: 'FFFFFF',
            eyebrow: '6EE7B7',
            accentBar: '10B981',
            metricBg: 'FFFFFF',
            metricBorder: 'C7E2D6',
            metricValue: '047857',
            metricLabel: '0B253A',
            metricSub: '475569',
            cardBg: 'FFFFFF',
            cardBorder: 'D2E4DC',
            cardTitle: '0B253A',
            cardBody: '334155',
            numBg: '047857',
            numText: 'FFFFFF',
            catColor: '047857',
            measureBg: '0B253A',
            measureBorder: '10B981',
            measureText: 'FFFFFF',
            measureMuted: 'CBD5E1',
            visionBg: '10324E',
            captionBg: 'EBF3F0',
            captionText: '1E293B',
            footerBg: 'E4EFEA',
            footerText: '1E293B',
          };

    const PptxCtor = (PptxGenJS as unknown as { default?: typeof PptxGenJS }).default || PptxGenJS;
    const pptx = new PptxCtor();
    pptx.layout = 'LAYOUT_WIDE'; // 13.333 × 7.5 in (16:9)
    pptx.author = 'PHY-ENGLISH · Trường THPT Quang Trung – Đống Đa, Hà Nội';
    pptx.subject = 'Slide Tác động xã hội chỉnh sửa được · SV_STARTUP lần thứ IX';
    pptx.title = 'SLIDE TÁC ĐỘNG XÃ HỘI PHY-ENGLISH (16:9)';

    const s = pptx.addSlide();
    s.background = { color: palette.bg };

    // 1. HEADER BAR
    s.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.333,
      h: 1.24,
      fill: { color: palette.headerBg },
    });
    s.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 1.24,
      w: 13.333,
      h: 0.05,
      fill: { color: palette.accentBar },
    });

    s.addText(
      str(body.eyebrow, 'PHẦN 06 · TÁC ĐỘNG XÃ HỘI, KINH TẾ, MÔI TRƯỜNG & PHÁT TRIỂN BỀN VỮNG', 160),
      {
        x: 0.42,
        y: 0.12,
        w: 8.8,
        h: 0.22,
        fontFace: 'Arial',
        fontSize: 9.5,
        bold: true,
        color: palette.eyebrow,
      }
    );
    s.addText(
      str(body.title, 'TÁC ĐỘNG XÃ HỘI BỀN VỮNG: LAN TỎA VẬT LÍ SONG NGỮ ĐẾN MỌI LỚP HỌC', 180),
      {
        x: 0.42,
        y: 0.34,
        w: 9.1,
        h: 0.44,
        fontFace: 'Arial',
        fontSize: 17.5,
        bold: true,
        color: palette.headerText,
      }
    );
    s.addText(
      str(
        body.subtitle,
        'Lĩnh vực Kinh doanh tạo tác động xã hội — giúp giáo viên tự tin đứng lớp, học sinh công lập tiếp cận khoa học bằng tiếng Anh và đồng hành cùng giáo viên vùng khó khăn.',
        260
      ),
      {
        x: 0.42,
        y: 0.78,
        w: 9.0,
        h: 0.4,
        fontFace: 'Arial',
        fontSize: 9.6,
        color: 'E2E8F0',
      }
    );

    s.addShape(pptx.ShapeType.roundRect, {
      x: 9.6,
      y: 0.18,
      w: 3.3,
      h: 0.88,
      fill: { color: '132B4C' },
      line: { color: '335785', width: 1 },
      rectRadius: 0.08,
    });
    s.addText(str(body.brandTag, 'PHY-ENGLISH · SV_STARTUP IX', 90), {
      x: 9.72,
      y: 0.25,
      w: 3.06,
      h: 0.26,
      fontFace: 'Arial',
      fontSize: 10,
      bold: true,
      color: palette.eyebrow,
      align: 'right',
    });
    s.addText(str(body.fieldTag, 'Kinh doanh tạo tác động xã hội · Đề án 2371', 110), {
      x: 9.72,
      y: 0.54,
      w: 3.06,
      h: 0.42,
      fontFace: 'Arial',
      fontSize: 9.5,
      color: 'FFFFFF',
      align: 'right',
    });

    // 2. KPI STRIP (4 cards across full width, y: 1.44 .. 2.50)
    const defaultMetrics = [
      {
        value: '10 suất Pro',
        label: 'Tài trợ GV vùng khó khăn',
        sub: 'Miễn phí 100% cho GV vùng khó của thành phố (~1.200 HS hưởng lợi)',
      },
      {
        value: '~120 HS/năm',
        label: 'Tác động từ mỗi thầy cô',
        sub: '3 lớp công lập × 40 HS tiếp cận Vật lí song ngữ, không tăng học phí',
      },
      {
        value: '70–80%',
        label: 'Chi phí thầy cô tiết kiệm',
        sub: 'So với thuê gia sư 1-1 · Gói PRO 249k/năm · B2B 50k/TK/tháng',
      },
      {
        value: '50.000đ / 30p',
        label: 'Học bổng HS–SV trợ giảng',
        sub: '≈ 100k/giờ làm online trong sạch + chứng nhận hoạt động cộng đồng',
      },
    ];
    const rawMetrics = Array.isArray(body.metrics) ? body.metrics : [];
    const mW = 2.98;
    const mGap = 0.19;
    for (let i = 0; i < 4; i++) {
      const m = (rawMetrics[i] && typeof rawMetrics[i] === 'object'
        ? rawMetrics[i]
        : defaultMetrics[i]) as Record<string, unknown>;
      const mx = 0.42 + i * (mW + mGap);
      s.addShape(pptx.ShapeType.roundRect, {
        x: mx,
        y: 1.44,
        w: mW,
        h: 1.04,
        fill: { color: palette.metricBg },
        line: { color: palette.metricBorder, width: 1.2 },
        rectRadius: 0.08,
      });
      s.addText(str(m.value, defaultMetrics[i].value, 40), {
        x: mx + 0.14,
        y: 1.5,
        w: mW - 0.28,
        h: 0.34,
        fontFace: 'Arial',
        fontSize: 16.5,
        bold: true,
        color: palette.metricValue,
      });
      s.addText(str(m.label, defaultMetrics[i].label, 80), {
        x: mx + 0.14,
        y: 1.84,
        w: mW - 0.28,
        h: 0.22,
        fontFace: 'Arial',
        fontSize: 9.8,
        bold: true,
        color: palette.metricLabel,
      });
      s.addText(str(m.sub, defaultMetrics[i].sub, 140), {
        x: mx + 0.14,
        y: 2.06,
        w: mW - 0.28,
        h: 0.36,
        fontFace: 'Arial',
        fontSize: 8.2,
        color: palette.metricSub,
        valign: 'top',
      });
    }

    // 3. LEFT 3 IMPACT PILLARS (x: 0.42 .. 8.58, y: 2.66 .. 6.86)
    const defaultPillars = [
      {
        num: '01',
        category: 'XÃ HỘI & CÔNG BẰNG GIÁO DỤC',
        title: 'Thu hẹp khoảng cách song ngữ & Gắn kết thầy – trò',
        points: [
          'Tài trợ 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố, đưa Vật lí song ngữ tới ~1.200 học sinh.',
          'Mỗi giáo viên công lập tự tin đứng lớp giúp ~120 học sinh/năm tiếp cận khoa học bằng tiếng Anh ngay tại trường mình.',
          'Mô hình Trợ giảng ngược nuôi dưỡng sự thấu hiểu và gắn kết hai chiều giữa thầy cô và học sinh THPT.',
        ],
      },
      {
        num: '02',
        category: 'KINH TẾ & PHÁT TRIỂN BỀN VỮNG',
        title: 'Tự chủ tài chính & Tạo công việc tri thức cho giới trẻ',
        points: [
          'Tự hòa vốn từ Tháng 6 (5 trường B2B + 24 PRO + 6 PRO+); doanh thu dự kiến Năm 1 đạt 68,3 triệu đồng, tái đầu tư mở rộng Hóa – Sinh.',
          'Trả thù lao minh bạch 50.000đ/buổi Zoom 30p + thưởng rà giáo án, kết nối ≥ 30 học sinh – sinh viên giỏi ngoại ngữ.',
          'Giữ trần 40 buổi Zoom/tháng (5 HS × tối đa 2 buổi/tuần) để bảo đảm việc học và dành dư công suất cho vùng khó.',
        ],
      },
      {
        num: '03',
        category: 'MÔI TRƯỜNG & SỐ HÓA XANH',
        title: 'Giảm in ấn giấy nháp & Hạn chế phát thải CO₂',
        points: [
          'Số hóa trọn bộ Giáo án song ngữ 2 cột, Kho bài giảng 3 lớp, Sổ tay lỗi sai và Phiếu tiến bộ PDF ngay trên web.',
          'Giảm đáng kể lượng giấy in/photo giáo án nháp và tài liệu tập giảng mỗi học kỳ cho tổ bộ môn Vật lí.',
          'Tập giảng 1-1 hoàn toàn trực tuyến qua Zoom, giảm di chuyển ra trung tâm, tiết kiệm xăng xe và khí thải CO₂.',
        ],
      },
    ];
    const rawPillars = Array.isArray(body.pillars) ? body.pillars : [];
    const pW = 2.62;
    const pGap = 0.16;
    for (let i = 0; i < 3; i++) {
      const pl = (rawPillars[i] && typeof rawPillars[i] === 'object'
        ? rawPillars[i]
        : defaultPillars[i]) as Record<string, unknown>;
      const px = 0.42 + i * (pW + pGap);
      const py = 2.66;
      const pH = 4.18;

      s.addShape(pptx.ShapeType.roundRect, {
        x: px,
        y: py,
        w: pW,
        h: pH,
        fill: { color: palette.cardBg },
        line: { color: palette.cardBorder, width: 1.2 },
        rectRadius: 0.09,
      });

      s.addShape(pptx.ShapeType.roundRect, {
        x: px + 0.14,
        y: py + 0.14,
        w: 0.4,
        h: 0.32,
        fill: { color: palette.numBg },
        rectRadius: 0.05,
      });
      s.addText(str(pl.num, defaultPillars[i].num, 6), {
        x: px + 0.14,
        y: py + 0.14,
        w: 0.4,
        h: 0.32,
        fontFace: 'Arial',
        fontSize: 10.5,
        bold: true,
        color: palette.numText,
        align: 'center',
        valign: 'middle',
      });
      s.addText(str(pl.category, defaultPillars[i].category, 60), {
        x: px + 0.6,
        y: py + 0.15,
        w: pW - 0.72,
        h: 0.3,
        fontFace: 'Arial',
        fontSize: 7.8,
        bold: true,
        color: palette.catColor,
        valign: 'middle',
      });

      s.addText(str(pl.title, defaultPillars[i].title, 120), {
        x: px + 0.14,
        y: py + 0.56,
        w: pW - 0.28,
        h: 0.54,
        fontFace: 'Arial',
        fontSize: 10.8,
        bold: true,
        color: palette.cardTitle,
        valign: 'top',
      });

      const pts = Array.isArray(pl.points)
        ? pl.points.map((x, idx) => str(x, defaultPillars[i].points[idx] || '', 260))
        : defaultPillars[i].points;

      const textRuns = pts.flatMap((pt, idx) => [
        { text: '▸ ', options: { bold: true, color: palette.catColor, fontSize: 9 } },
        {
          text: pt,
          options: { color: palette.cardBody, fontSize: 8.8, breakLine: idx < pts.length - 1 },
        },
      ]);

      s.addText(textRuns, {
        x: px + 0.14,
        y: py + 1.16,
        w: pW - 0.28,
        h: 2.9,
        fontFace: 'Arial',
        valign: 'top',
        paraSpaceAfter: 6,
      });
    }

    // 4. RIGHT COLUMN: VISUAL + ON-APP MEASUREMENT (x: 8.78 .. 12.91, w: 4.13)
    const rightX = 8.78;
    const rightW = 4.13;

    // 4a. Visual Frame (y: 2.66 .. 4.30, h: 1.64)
    s.addShape(pptx.ShapeType.roundRect, {
      x: rightX,
      y: 2.66,
      w: rightW,
      h: 1.64,
      fill: { color: palette.cardBg },
      line: { color: palette.cardBorder, width: 1.2 },
      rectRadius: 0.09,
    });

    const rawVisual = typeof body.visualImageDataUrl === 'string' ? body.visualImageDataUrl.trim() : '';
    const isValidDataImage = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(rawVisual);
    if (isValidDataImage) {
      s.addImage({
        data: rawVisual,
        x: rightX + 0.08,
        y: 2.72,
        w: rightW - 0.16,
        h: 1.24,
        sizing: { type: 'cover', w: rightW - 0.16, h: 1.24 },
      });
    } else {
      const defaultBuf = resolvePptImageBuffer('ppt_slide_impact_model_1797594804189.jpg');
      if (defaultBuf) {
        s.addImage({
          data: `data:image/jpeg;base64,${defaultBuf.toString('base64')}`,
          x: rightX + 0.08,
          y: 2.72,
          w: rightW - 0.16,
          h: 1.24,
          sizing: { type: 'cover', w: rightW - 0.16, h: 1.24 },
        });
      }
    }

    s.addShape(pptx.ShapeType.rect, {
      x: rightX + 0.08,
      y: 3.98,
      w: rightW - 0.16,
      h: 0.26,
      fill: { color: palette.captionBg },
    });
    s.addText(
      str(body.visualCaption, 'Mô hình tự chủ tài chính gắn kết tài trợ 10 suất Pro vùng khó khăn', 120),
      {
        x: rightX + 0.12,
        y: 3.99,
        w: rightW - 0.24,
        h: 0.24,
        fontFace: 'Arial',
        fontSize: 7.8,
        bold: true,
        color: palette.captionText,
        align: 'center',
        valign: 'middle',
      }
    );

    // 4b. Measurement & Vision Card (y: 4.42 .. 6.84, h: 2.42)
    s.addShape(pptx.ShapeType.roundRect, {
      x: rightX,
      y: 4.42,
      w: rightW,
      h: 2.42,
      fill: { color: palette.measureBg },
      line: { color: palette.measureBorder, width: 1.2 },
      rectRadius: 0.09,
    });

    s.addText(str(body.measureLabel, 'ĐO LƯỜNG MINH BẠCH TRÊN ỨNG DỤNG', 90), {
      x: rightX + 0.16,
      y: 4.5,
      w: rightW - 0.32,
      h: 0.2,
      fontFace: 'Arial',
      fontSize: 8,
      bold: true,
      color: palette.eyebrow,
    });
    s.addText(str(body.measureTitle, '5 chỉ số kiểm chứng tác động thực tế', 100), {
      x: rightX + 0.16,
      y: 4.7,
      w: rightW - 0.32,
      h: 0.26,
      fontFace: 'Arial',
      fontSize: 11,
      bold: true,
      color: palette.measureText,
    });

    const defaultMeasures = [
      'Thời gian soạn giáo án song ngữ rút ngắn trước & sau khi dùng web.',
      'Số giáo án và phiếu tiến bộ đã số hóa (quy đổi lượng giấy in tiết kiệm).',
      'Số buổi Zoom 1-1 hoàn thành thực tế & số lượt học sinh trợ giảng tham gia.',
      'Số giáo viên vùng khó khăn nhận 10 suất Pro tài trợ và duy trì đứng lớp.',
      'Điểm tự tin đứng lớp song ngữ do chính giáo viên tự chấm (thang 1–10).',
    ];
    const measureItems = Array.isArray(body.measureItems)
      ? body.measureItems.slice(0, 5).map((x, idx) => str(x, defaultMeasures[idx] || '', 160))
      : defaultMeasures;

    const measureRuns = measureItems.flatMap((it, idx) => [
      { text: `${idx + 1}. `, options: { bold: true, color: palette.eyebrow, fontSize: 8.2 } },
      {
        text: it,
        options: {
          color: palette.measureMuted,
          fontSize: 8.1,
          breakLine: idx < measureItems.length - 1,
        },
      },
    ]);
    s.addText(measureRuns, {
      x: rightX + 0.16,
      y: 4.98,
      w: rightW - 0.32,
      h: 1.28,
      fontFace: 'Arial',
      valign: 'top',
      paraSpaceAfter: 2.5,
    });

    s.addShape(pptx.ShapeType.roundRect, {
      x: rightX + 0.14,
      y: 6.28,
      w: rightW - 0.28,
      h: 0.46,
      fill: { color: palette.visionBg },
      line: { color: palette.accentBar, width: 1 },
      rectRadius: 0.06,
    });
    s.addText(
      str(
        body.visionBanner,
        'Tầm nhìn: Phát triển thành “Trung tâm Trợ giảng trẻ kết hợp Nền tảng AI” mở rộng sang Hóa – Sinh và kết nối CLB sinh viên Sư phạm – KHTN – Ngoại ngữ.',
        200
      ),
      {
        x: rightX + 0.2,
        y: 6.3,
        w: rightW - 0.4,
        h: 0.42,
        fontFace: 'Arial',
        fontSize: 7.8,
        bold: true,
        color: palette.eyebrow,
        valign: 'middle',
      }
    );

    // 5. FOOTER BAR
    s.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 7.02,
      w: 13.333,
      h: 0.48,
      fill: { color: palette.footerBg },
    });
    s.addText(
      str(body.footerLeft, 'Trường THPT Quang Trung – Đống Đa, Hà Nội · GVHD: ThS. Nguyễn Thị Huệ', 140),
      {
        x: 0.42,
        y: 7.09,
        w: 8.2,
        h: 0.34,
        fontFace: 'Arial',
        fontSize: 9.2,
        bold: true,
        color: palette.footerText,
        valign: 'middle',
      }
    );
    s.addText(str(body.footerRight, 'phy-english-1.ai.studio · Slide Tác động xã hội', 100), {
      x: 8.8,
      y: 7.09,
      w: 4.1,
      h: 0.34,
      fontFace: 'Arial',
      fontSize: 9.2,
      bold: true,
      color: palette.footerText,
      align: 'right',
      valign: 'middle',
    });

    const arrayBuffer = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Slide_Tac_Dong_Xa_Hoi_Sua_Duoc_16x9_PHY_ENGLISH.pptx"'
    );
    res.setHeader('Content-Length', String(arrayBuffer.length));
    res.send(arrayBuffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể tạo file PowerPoint Slide Tác động xã hội: ${
        err instanceof Error ? err.message : String(err)
      }`,
    });
  }
});

app.get('/api/export/poster-a1-pptx', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const authCheck = await verifyAdminOrMentorRequest(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ error: authCheck.error });
      return;
    }
    const PptxCtor = (PptxGenJS as unknown as { default?: typeof PptxGenJS }).default || PptxGenJS;
    const pptx = new PptxCtor();
    // Exact A-series vertical poster ratio (1:sqrt(2), scalable cleanly to A1/A2/A3/A4 print)
    pptx.defineLayout({ name: 'POSTER_A_PORTRAIT', width: 11.69, height: 16.54 });
    pptx.layout = 'POSTER_A_PORTRAIT';
    pptx.author = 'PHY-ENGLISH · Trường THPT Quang Trung – Đống Đa, Hà Nội';
    pptx.subject = 'Poster Dự thi Vòng Chung kết Quốc gia · SV_STARTUP lần thứ IX';
    pptx.title = 'POSTER DỰ ÁN PHY-ENGLISH · VÒNG QUỐC GIA SV_STARTUP IX';

    const rawAppUrl =
      typeof req.query.appUrl === 'string' && req.query.appUrl.trim()
        ? req.query.appUrl.trim()
        : 'https://phy-english-1.ai.studio';
    const rawEvidenceUrl =
      typeof req.query.evidenceUrl === 'string' && req.query.evidenceUrl.trim()
        ? req.query.evidenceUrl.trim()
        : rawAppUrl;

    const appQrDataUrl = await QRCode.toDataURL(rawAppUrl, {
      width: 360,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B2545', light: '#FFFFFF' },
    });
    const evidenceQrDataUrl = await QRCode.toDataURL(rawEvidenceUrl, {
      width: 360,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B2545', light: '#FFFFFF' },
    });

    const heroBuf = resolvePptImageBuffer('poster_hero_national_1797597643947.jpg');
    const mentorBuf = resolvePptImageBuffer('ppt_slide_reverse_mentoring_1797594799182.jpg');

    const slide = pptx.addSlide();
    slide.background = { color: 'FFFFFF' };

    // 1. HERO MASTHEAD (Oxford Navy)
    slide.addShape(pptx.ShapeType.rect, {
      x: 0, y: 0, w: 11.69, h: 2.55,
      fill: { color: '0B2240' },
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: 0, y: 2.5, w: 11.69, h: 0.07,
      fill: { color: 'F59E0B' },
    });
    slide.addText('BỘ GD&ĐT · VÒNG QUỐC GIA SV_STARTUP LẦN THỨ IX · KHỐI THPT (QĐ 3342/QĐ-BGDĐT)', {
      x: 0.45, y: 0.2, w: 7.4, h: 0.3,
      fontFace: 'Arial', fontSize: 10.5, bold: true, color: 'FCD34D',
    });
    slide.addText('KINH DOANH TẠO TÁC ĐỘNG XÃ HỘI', {
      x: 7.9, y: 0.2, w: 3.35, h: 0.3,
      fontFace: 'Arial', fontSize: 10.5, bold: true, color: 'BAE6FD', align: 'right',
    });
    slide.addText('PHY-ENGLISH', {
      x: 0.45, y: 0.55, w: 7.2, h: 0.85,
      fontFace: 'Arial', fontSize: 44, bold: true, color: 'FFFFFF',
    });
    slide.addText(
      'Hệ thống huấn luyện giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp học sinh trợ giảng',
      {
        x: 0.45, y: 1.4, w: 7.2, h: 0.58,
        fontFace: 'Arial', fontSize: 14.5, bold: true, color: 'F1F5F9',
      }
    );
    slide.addText('“Practice before teaching – Luyện trước khi dạy, tự tin khi đứng lớp”', {
      x: 0.45, y: 2.02, w: 7.2, h: 0.35,
      fontFace: 'Arial', fontSize: 12.5, bold: true, italic: true, color: 'FCD34D',
    });

    // Team Info Card on Right of Masthead
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 7.85, y: 0.62, w: 3.4, h: 1.65,
      fill: { color: '13335A' },
      line: { color: '3B82F6', pt: 0.8 },
    });
    slide.addText(
      [
        { text: 'THPT Quang Trung – Đống Đa, Hà Nội\n', options: { bold: true, color: 'FCD34D', fontSize: 11 } },
        { text: '05 HS (IELTS 7.0–8.0): ', options: { bold: true, color: 'FFFFFF', fontSize: 9.8 } },
        {
          text: 'Phạm Nam Khánh (TN), Nguyễn Nhã Thái An, Lê Minh Anh, Trần Hà Quang Minh, Lê Huy Phong\n',
          options: { color: 'E2E8F0', fontSize: 9.5 },
        },
        { text: 'Cố vấn chuyên môn: ', options: { color: 'BAE6FD', fontSize: 9.8 } },
        { text: 'ThS. Nguyễn Thị Huệ', options: { bold: true, color: 'FFFFFF', fontSize: 10 } },
      ],
      { x: 7.98, y: 0.72, w: 3.15, h: 1.48, fontFace: 'Arial' }
    );

    // 2. THREE PILLARS BAR
    slide.addShape(pptx.ShapeType.rect, {
      x: 0, y: 2.57, w: 11.69, h: 0.86,
      fill: { color: 'F8FAFC' },
      line: { color: 'CBD5E1', pt: 0.75 },
    });
    const pillars = [
      { x: 0.4, c: 'B45309', k: '01 · GIÁO ÁN SONG NGỮ VẬT LÍ', v: 'Giáo án 2 cột căn dòng · Đọc công thức & IPA · Mô phỏng tự sinh theo bài' },
      { x: 4.15, c: '0E4D7A', k: '02 · TỰ LUYỆN PHẢN XẠ 0 GIÂY', v: 'Bấm từng câu / bôi đen đọc ngay · Sổ tay lỗi sai · Xuất Word chuẩn' },
      { x: 7.9, c: '047857', k: '03 · TRỢ GIẢNG NGƯỢC (HS ↔ GV)', v: '5 HS IELTS 7.0–8.0 kèm Zoom 1-1 · GV thẩm định chuyên môn Vật lí' },
    ];
    for (const p of pillars) {
      slide.addText(p.k, {
        x: p.x, y: 2.66, w: 3.45, h: 0.24,
        fontFace: 'Arial', fontSize: 9.5, bold: true, color: p.c,
      });
      slide.addText(p.v, {
        x: p.x, y: 2.92, w: 3.45, h: 0.44,
        fontFace: 'Arial', fontSize: 10.5, bold: true, color: '0F172A',
      });
    }

    // 3. BLOCK 01 (TOP-LEFT): BÀI TOÁN & HÌNH TRUNG TÂM
    slide.addText('01  BÀI TOÁN THỰC TIỄN & CĂN CỨ PHÁP LÝ', {
      x: 0.45, y: 3.65, w: 5.25, h: 0.35,
      fontFace: 'Arial', fontSize: 14, bold: true, color: '0B2545',
    });
    slide.addShape(pptx.ShapeType.rect, { x: 0.45, y: 4.02, w: 5.25, h: 0.03, fill: { color: '0B2545' } });
    slide.addText('KL 91-KL/TW · QĐ 2371/QĐ-TTg (2025) · CV 8151/BGDĐT-ĐANN', {
      x: 0.45, y: 4.1, w: 5.25, h: 0.25,
      fontFace: 'Arial', fontSize: 10, bold: true, color: '0E4D7A',
    });
    if (heroBuf) {
      slide.addImage({
        data: `image/jpeg;base64,${heroBuf.toString('base64')}`,
        x: 0.45, y: 4.4, w: 5.25, h: 2.65,
      });
    }
    slide.addText(
      [
        { text: 'Mất nhiều giờ soạn bài: ', options: { bold: true, color: '0B2545' } },
        { text: 'Tự chuyển giáo án tiếng Việt sang giáo án song ngữ dễ lệch thuật ngữ.\n', options: { color: '1E293B' } },
        { text: 'Đặc thù công thức Vật lí: ', options: { bold: true, color: '0B2545' } },
        { text: 'Lúng túng đọc công thức (F = ma, h = ½gt², Φ = BS cosα) và kí hiệu Hy Lạp.\n', options: { color: '1E293B' } },
        { text: 'Thiếu môi trường tập giảng an toàn: ', options: { bold: true, color: '0B2545' } },
        { text: 'Ngại đứng lớp song ngữ ngay; học kèm 1-1 bên ngoài tốn kém.', options: { color: '1E293B' } },
      ],
      { x: 0.45, y: 7.15, w: 5.25, h: 1.55, fontFace: 'Arial', fontSize: 10.8, paraSpaceAfter: 6 }
    );

    // 4. BLOCK 02 (TOP-RIGHT): GIẢI PHÁP KHÉP KÍN 4 BƯỚC
    slide.addText('02  GIẢI PHÁP PHY-ENGLISH & QUY TRÌNH 4 BƯỚC', {
      x: 6.0, y: 3.65, w: 5.25, h: 0.35,
      fontFace: 'Arial', fontSize: 14, bold: true, color: '0B2545',
    });
    slide.addShape(pptx.ShapeType.rect, { x: 6.0, y: 4.02, w: 5.25, h: 0.03, fill: { color: '0B2545' } });
    const steps = [
      { n: '01 →', t: 'Giáo án song ngữ', s: '2 cột căn dòng · Xuất Word' },
      { n: '02 →', t: 'Luyện 5 khu', s: 'Lộ trình khép kín · Mô phỏng theo bài' },
      { n: '03 →', t: 'Ôn 3–10 phút', s: 'Sổ lỗi sai · Lọc 3–5 lỗi ưu tiên' },
      { n: '04 ✓', t: 'Zoom 1-1 30p', s: '5 HS IELTS kèm phản xạ' },
    ];
    steps.forEach((st, idx) => {
      const sx = 6.0 + idx * 1.33;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: sx, y: 4.15, w: 1.25, h: 1.05,
        fill: { color: 'F8FAFC' },
        line: { color: 'CBD5E1', pt: 0.75 },
      });
      slide.addText(st.n, { x: sx + 0.06, y: 4.2, w: 1.13, h: 0.24, fontFace: 'Arial', fontSize: 10, bold: true, color: 'D97706', align: 'center' });
      slide.addText(st.t, { x: sx + 0.06, y: 4.46, w: 1.13, h: 0.26, fontFace: 'Arial', fontSize: 9.5, bold: true, color: '0B2545', align: 'center' });
      slide.addText(st.s, { x: sx + 0.06, y: 4.74, w: 1.13, h: 0.4, fontFace: 'Arial', fontSize: 8.5, color: '475569', align: 'center' });
    });

    slide.addShape(pptx.ShapeType.roundRect, {
      x: 6.0, y: 5.35, w: 5.25, h: 2.35,
      fill: { color: 'F8FAFC' },
      line: { color: 'CBD5E1', pt: 0.75 },
    });
    slide.addText('ĐIỂM KHÁC BIỆT ĐÃ CHẠY THỰC TẾ TRÊN WEB MVP:', {
      x: 6.18, y: 5.48, w: 4.9, h: 0.28,
      fontFace: 'Arial', fontSize: 10.5, bold: true, color: '0E4D7A',
    });
    slide.addText(
      [
        { text: 'Chuyển giáo án tiếng Việt sẵn có sang 2 cột Việt–Anh khớp dòng, bấm bất kỳ câu nào hoặc bôi đen cụm từ khó là đọc mẫu ngay kèm IPA.', options: { breakLine: true, bullet: true } },
        { text: 'Xuất file Word (.docx) giáo án song ngữ giữ nguyên cấu trúc bảng biểu bài dạy.', options: { breakLine: true, bullet: true } },
        { text: 'Phòng luyện phản xạ 5 khu vực khép kín, Sổ tay lỗi sai & Mô phỏng động tự sinh theo giáo án.', options: { breakLine: true, bullet: true } },
        { text: 'Giáo án mẫu Zoom 30p bài Sự rơi tự do (Free Fall) có kịch bản song ngữ cho trợ giảng.', options: { bullet: true } },
      ],
      { x: 6.18, y: 5.8, w: 4.9, h: 1.82, fontFace: 'Arial', fontSize: 10.2, color: '1E293B', paraSpaceAfter: 6 }
    );

    slide.addShape(pptx.ShapeType.roundRect, {
      x: 6.0, y: 7.82, w: 5.25, h: 0.88,
      fill: { color: 'ECFDF5' },
      line: { color: '6EE7B7', pt: 0.9 },
    });
    slide.addText(
      'MÔ HÌNH TRỢ GIẢNG NGƯỢC (REVERSE MENTORING)\nHS IELTS 7.0–8.0 hỗ trợ phát âm & phản xạ · Giáo viên giữ toàn quyền thẩm định chuyên môn Vật lí',
      { x: 6.15, y: 7.92, w: 4.95, h: 0.7, fontFace: 'Arial', fontSize: 10.2, bold: true, color: '065F46' }
    );

    // 5. BLOCK 03 (BOTTOM-LEFT): KIỂM CHỨNG ĐỐI CHỨNG 3 KHỐI
    slide.addText('03  KIỂM CHỨNG 3 KHỐI & LỘ TRÌNH NÂNG CẤP', {
      x: 0.45, y: 8.95, w: 5.25, h: 0.35,
      fontFace: 'Arial', fontSize: 14, bold: true, color: '0B2545',
    });
    slide.addShape(pptx.ShapeType.rect, { x: 0.45, y: 9.32, w: 5.25, h: 0.03, fill: { color: '0B2545' } });
    slide.addTable(
      [
        [
          { text: 'Khối', options: { bold: true, color: 'FFFFFF', fill: { color: '0B2545' } } },
          { text: 'Bài kiểm chứng đại diện', options: { bold: true, color: 'FFFFFF', fill: { color: '0B2545' } } },
          { text: 'Trọng tâm công thức', options: { bold: true, color: 'FFFFFF', fill: { color: '0B2545' } } },
        ],
        [
          { text: 'Lớp 10', options: { bold: true, color: '0E4D7A' } },
          { text: 'Định luật II Newton & Rơi tự do' },
          { text: 'F = m·a · h = ½gt²' },
        ],
        [
          { text: 'Lớp 11', options: { bold: true, color: '0E4D7A', fill: { color: 'F8FAFC' } } },
          { text: 'Dao động điều hòa & Sóng cơ', options: { fill: { color: 'F8FAFC' } } },
          { text: 'x = A·cos(ωt+φ) · λ', options: { fill: { color: 'F8FAFC' } } },
        ],
        [
          { text: 'Lớp 12', options: { bold: true, color: '0E4D7A' } },
          { text: 'Nhiệt động lực học & Từ trường' },
          { text: 'ΔU = A + Q · Φ = BS·cosα' },
        ],
      ],
      {
        x: 0.45, y: 9.48, w: 5.25, colW: [0.95, 2.5, 1.8],
        fontFace: 'Arial', fontSize: 10, border: { type: 'solid', color: 'CBD5E1', pt: 0.6 },
        valign: 'middle', rowH: 0.42,
      }
    );
    slide.addText(
      'Đo đối chứng trước–sau trên cùng tiết dạy (GV Vật lí & GV Tiếng Anh thẩm định độc lập). Không phóng đại số liệu khi chưa có kết quả đo thực tế.',
      { x: 0.45, y: 11.3, w: 5.25, h: 0.55, fontFace: 'Arial', fontSize: 10, italic: true, color: '334155' }
    );
    slide.addText(
      '4 Năng lực nâng cấp:  (1) Chấm năng lực giảng Vật lí · (2) Luyện xử lí quan niệm sai HS · (3) Chuẩn hóa Trợ giảng ngược · (4) Hồ sơ tiến bộ Trước–Sau.',
      { x: 0.45, y: 11.9, w: 5.25, h: 0.72, fontFace: 'Arial', fontSize: 10.2, bold: true, color: '0F172A' }
    );

    // 6. BLOCK 04 (BOTTOM-RIGHT): MÔ HÌNH BỀN VỮNG, 40 BUỔI/THÁNG & TÀI TRỢ 10 SUẤT PRO VÙNG KHÓ
    slide.addText('04  TÀI CHÍNH, CÔNG SUẤT & TÁC ĐỘNG XÃ HỘI', {
      x: 6.0, y: 8.95, w: 5.25, h: 0.35,
      fontFace: 'Arial', fontSize: 14, bold: true, color: '0B2545',
    });
    slide.addShape(pptx.ShapeType.rect, { x: 6.0, y: 9.32, w: 5.25, h: 0.03, fill: { color: '0B2545' } });

    const kpis = [
      { x: 6.0, big: 'Tháng 6', sub: 'Điểm hòa vốn', note: '5 B2B + 30 GV', bg: 'F8FAFC', c: '0B2545' },
      { x: 7.78, big: '80k', sub: 'Zoom / buổi / người', note: 'B2B 50k/TK · HS 50k/b', bg: 'FEF3C7', c: 'B45309' },
      { x: 9.56, big: '10 Pro', sub: 'Tài trợ vùng khó', note: 'GV vùng khó TP', bg: 'ECFDF5', c: '047857' },
    ];
    for (const k of kpis) {
      slide.addShape(pptx.ShapeType.roundRect, {
        x: k.x, y: 9.48, w: 1.68, h: 1.15,
        fill: { color: k.bg }, line: { color: 'CBD5E1', pt: 0.75 },
      });
      slide.addText(k.big, { x: k.x, y: 9.56, w: 1.68, h: 0.42, fontFace: 'Arial', fontSize: 20, bold: true, color: k.c, align: 'center' });
      slide.addText(k.sub, { x: k.x, y: 10.02, w: 1.68, h: 0.25, fontFace: 'Arial', fontSize: 9.2, bold: true, color: '0F172A', align: 'center' });
      slide.addText(k.note, { x: k.x, y: 10.28, w: 1.68, h: 0.24, fontFace: 'Arial', fontSize: 8.2, color: '475569', align: 'center' });
    }

    // Capacity Bar Visual
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 6.0, y: 10.8, w: 5.25, h: 1.15,
      fill: { color: 'FFFFFF' }, line: { color: 'CBD5E1', pt: 0.75 },
    });
    slide.addText('Quản trị công suất thật: 40 buổi Zoom/tháng (Dư 13 buổi dự phòng)', {
      x: 6.15, y: 10.88, w: 4.95, h: 0.26, fontFace: 'Arial', fontSize: 10, bold: true, color: '0B2545',
    });
    slide.addShape(pptx.ShapeType.rect, { x: 6.15, y: 11.2, w: 1.48, h: 0.34, fill: { color: '0E4D7A' } });
    slide.addText('PRO+ (12)', { x: 6.15, y: 11.22, w: 1.48, h: 0.3, fontFace: 'Arial', fontSize: 8.5, bold: true, color: 'FFFFFF', align: 'center' });
    slide.addShape(pptx.ShapeType.rect, { x: 7.63, y: 11.2, w: 1.86, h: 0.34, fill: { color: 'D97706' } });
    slide.addText('B2B (15)', { x: 7.63, y: 11.22, w: 1.86, h: 0.3, fontFace: 'Arial', fontSize: 8.5, bold: true, color: 'FFFFFF', align: 'center' });
    slide.addShape(pptx.ShapeType.rect, { x: 9.49, y: 11.2, w: 1.61, h: 0.34, fill: { color: '059669' } });
    slide.addText('Dư 13 (Vùng khó)', { x: 9.49, y: 11.22, w: 1.61, h: 0.3, fontFace: 'Arial', fontSize: 8.2, bold: true, color: 'FFFFFF', align: 'center' });
    slide.addText('PRO 249k/năm · Zoom 80k/buổi · B2B 50k/TK/th · Vốn 5tr · Định phí 2,4tr/th', {
      x: 6.15, y: 11.6, w: 4.95, h: 0.28, fontFace: 'Arial', fontSize: 8.4, color: '475569',
    });

    // 3-phase strip
    const phases = [
      { x: 6.0, k: 'T1–T3', v: 'Thí điểm & Đối chứng', bg: 'F1F5F9', c: '0E4D7A' },
      { x: 7.78, k: 'T4–T6', v: 'Hòa vốn · Tuyển CLB', bg: 'FEF3C7', c: 'B45309' },
      { x: 9.56, k: 'T7–T12', v: '15 trường · +19,8tr', bg: 'ECFDF5', c: '047857' },
    ];
    for (const ph of phases) {
      slide.addShape(pptx.ShapeType.roundRect, { x: ph.x, y: 12.08, w: 1.68, h: 0.56, fill: { color: ph.bg } });
      slide.addText(`${ph.k}\n${ph.v}`, {
        x: ph.x, y: 12.12, w: 1.68, h: 0.48, fontFace: 'Arial', fontSize: 9.2, bold: true, color: ph.c, align: 'center',
      });
    }

    // 7. QR + MENTORING FOOTER BANNER
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 12.92, w: 11.69, h: 0.06, fill: { color: 'F59E0B' } });
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 12.98, w: 11.69, h: 2.42, fill: { color: '0B2240' } });

    // Left QR: Live App
    slide.addShape(pptx.ShapeType.roundRect, { x: 0.45, y: 13.25, w: 1.65, h: 1.65, fill: { color: 'FFFFFF' } });
    slide.addImage({ data: appQrDataUrl, x: 0.53, y: 13.33, w: 1.49, h: 1.49 });
    slide.addText('QUÉT DÙNG THỬ\nMở Web App MVP thật', {
      x: 2.2, y: 13.45, w: 1.75, h: 1.2, fontFace: 'Arial', fontSize: 10.5, bold: true, color: 'FCD34D',
    });

    // Center Mentoring Photo + Quote
    if (mentorBuf) {
      slide.addImage({
        data: `image/jpeg;base64,${mentorBuf.toString('base64')}`,
        x: 4.05, y: 13.25, w: 2.25, h: 1.4,
      });
    }
    slide.addText(
      '“Công nghệ không thay thế người thầy — học sinh và AI cùng tiếp thêm tự tin trên bục giảng song ngữ.”\n1 GV tự tin → lan tỏa ~120 HS / năm',
      { x: 6.45, y: 13.3, w: 3.15, h: 1.5, fontFace: 'Arial', fontSize: 10.5, italic: true, color: 'FFFFFF' }
    );

    // Right QR: Evidence
    slide.addShape(pptx.ShapeType.roundRect, { x: 9.68, y: 13.25, w: 1.55, h: 1.55, fill: { color: 'FFFFFF' } });
    slide.addImage({ data: evidenceQrDataUrl, x: 9.75, y: 13.32, w: 1.41, h: 1.41 });
    slide.addText('HỒ SƠ MINH CHỨNG', {
      x: 9.55, y: 14.88, w: 1.8, h: 0.28, fontFace: 'Arial', fontSize: 9, bold: true, color: 'FCD34D', align: 'center',
    });

    // 8. MANDATORY AI DISCLOSURE FOOTER (Phụ lục 02 · QĐ 3342/QĐ-BGDĐT)
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 15.4, w: 11.69, h: 1.14, fill: { color: '071529' } });
    slide.addText(
      'KÊ KHAI MINH BẠCH SỬ DỤNG AI (ĐIỂM E KHOẢN 2 MỤC II THỂ LỆ SV_STARTUP IX – QĐ 3342/QĐ-BGDĐT):  Nhóm 05 học sinh THPT Quang Trung – Đống Đa trực tiếp xây dựng ý tưởng, quy trình luyện giảng song ngữ, đối chiếu kiến thức Vật lí – tiếng Anh, biên soạn giáo án Zoom 30p và tổ chức thử nghiệm dưới sự cố vấn của ThS. Nguyễn Thị Huệ. Công cụ AI chỉ hỗ trợ có kiểm soát việc lập trình nguyên mẫu web, gợi ý chuyển đổi giáo án song ngữ và hỗ trợ luyện phát âm (có kiểm duyệt chuyên môn trước khi dùng).',
      { x: 0.45, y: 15.5, w: 10.8, h: 0.95, fontFace: 'Arial', fontSize: 8.8, color: 'CBD5E1' }
    );

    const pptxBuffer = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="Poster_A1_Vong_Quoc_Gia_PHY_ENGLISH_SV_STARTUP_IX.pptx"'
    );
    res.setHeader('Content-Length', String(pptxBuffer.length));
    res.send(pptxBuffer);
  } catch (err) {
    res.status(500).json({
      error: `Không thể xuất Poster A1 PowerPoint: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

// Ensure all /api errors (including body-parser/multer errors) return clean JSON instead of HTML
app.use('/api', (err: unknown, _req: Request, res: Response, _next: express.NextFunction) => {
  const errCode =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  const status =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : errCode === 'LIMIT_FILE_SIZE'
        ? 413
        : 500;
  if (status === 413 || errCode === 'LIMIT_FILE_SIZE') {
    res.status(413).json({
      error: 'Tệp tải lên vượt quá dung lượng cho phép (tối đa 25 MB). Thầy/cô vui lòng nén nhẹ tệp hoặc tách bớt hình ảnh rồi thử lại.',
      code: 'PAYLOAD_TOO_LARGE',
    });
    return;
  }
  res.status(status).json({
    error: 'Yêu cầu tới máy chủ gặp sự cố tạm thời. Thầy/cô vui lòng thử lại.',
    code: 'API_ERROR',
  });
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        index: false,
        etag: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PHY-ENGLISH server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

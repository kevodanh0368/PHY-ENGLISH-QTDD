import { parseApiJson } from './apiClient';
import { stripPhoneticsAndIpa } from './speechRubric';

export type TtsMode = 'instant' | 'studio';

export interface VoiceOption {
  id: string;
  label: string;
  accent: 'en-GB' | 'en-US';
  gender: 'female' | 'male';
  description: string;
}

export const SUPPORTED_VOICES: VoiceOption[] = [
  {
    id: 'en-GB-female',
    label: 'Giọng nữ Anh – Anh (Ấm áp · Mặc định)',
    accent: 'en-GB',
    gender: 'female',
    description: 'Ấm áp, mềm mại chuẩn bản xứ Anh – Anh như giáo viên thật, dễ nghe và rõ thuật ngữ Vật lí.',
  },
  {
    id: 'en-US-female',
    label: 'Giọng nữ Anh – Mỹ (Mượt tự nhiên)',
    accent: 'en-US',
    gender: 'female',
    description: 'Rất mượt, dịu tai và tự nhiên như người bản xứ Mỹ, cực dễ bắt nhịp luyện nói đuổi.',
  },
  {
    id: 'en-GB-male',
    label: 'Giọng nam Anh – Anh (Trầm ấm)',
    accent: 'en-GB',
    gender: 'male',
    description: 'Trầm ấm, truyền cảm, mượt mà chuẩn Anh – Anh, rất dễ nghe khi phát biểu định luật.',
  },
  {
    id: 'en-US-male',
    label: 'Giọng nam Anh – Mỹ (Thân thiện)',
    accent: 'en-US',
    gender: 'male',
    description: 'Thân thiện, tự nhiên, ngữ điệu bản xứ Mỹ mượt mà và sinh động khi đứng lớp.',
  },
];

export const PLAYBACK_SPEEDS = [0.75, 0.85, 1, 1.15, 1.25] as const;

const TTS_MODE_STORAGE_KEY = 'phy_english_tts_mode_v4';
const PCM_SAMPLE_RATE = 24000;
const BASE_TTS_SPEED = 1.0;

export function getTtsMode(): TtsMode {
  try {
    const saved = localStorage.getItem(TTS_MODE_STORAGE_KEY);
    if (saved === 'studio' || saved === 'instant') return saved;
  } catch {
    // ignore storage errors
  }
  return 'studio';
}

export function setTtsMode(mode: TtsMode): void {
  try {
    localStorage.setItem(TTS_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

// Pre-warm browser SpeechSynthesis voices so the very first tap starts in 0ms
let cachedBrowserVoices: SpeechSynthesisVoice[] = [];
function refreshBrowserVoices(): SpeechSynthesisVoice[] {
  try {
    if (typeof window === 'undefined' || !window.speechSynthesis) return [];
    const voices = window.speechSynthesis.getVoices();
    if (Array.isArray(voices) && voices.length > 0) cachedBrowserVoices = voices;
  } catch {
    // Ignore restricted WebView SpeechSynthesis errors
  }
  return cachedBrowserVoices;
}

try {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    refreshBrowserVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      refreshBrowserVoices();
    });
  }
} catch {
  // Ignore restricted WebView SpeechSynthesis errors
}

function pickBestBrowserVoice(voiceId: string): SpeechSynthesisVoice | null {
  const voices = refreshBrowserVoices();
  if (voices.length === 0) return null;

  const preset = SUPPORTED_VOICES.find((v) => v.id === voiceId) || SUPPORTED_VOICES[0];
  const targetLang = preset.accent.toLowerCase(); // 'en-gb' | 'en-us'
  const wantFemale = preset.gender === 'female';

  const femaleHints = ['female', 'sonia', 'libby', 'hazel', 'martha', 'serena', 'samantha', 'aria', 'jenny', 'zira', 'karen', 'susan', 'kate', 'victoria'];
  const maleHints = ['male', 'ryan', 'george', 'daniel', 'arthur', 'guy', 'david', 'mark', 'alex', 'oliver'];

  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (englishVoices.length === 0) return null;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;

  for (const v of englishVoices) {
    const lang = v.lang.toLowerCase();
    const name = v.name.toLowerCase();
    let score = 0;

    if (lang === targetLang || lang.startsWith(targetLang)) score += 40;
    else if (lang.startsWith('en')) score += 10;

    // Prioritize high-clarity neural/natural voices on Edge, Chrome, macOS, Windows
    if (name.includes('natural') || name.includes('neural')) score += 35;
    if (name.includes('google')) score += 28;
    if (name.includes('enhanced') || name.includes('premium')) score += 25;
    if (name.includes('microsoft')) score += 14;

    const isFemaleMatch = femaleHints.some((h) => name.includes(h));
    const isMaleMatch = maleHints.some((h) => name.includes(h));
    if (wantFemale && isFemaleMatch) score += 20;
    if (!wantFemale && isMaleMatch) score += 20;
    if (wantFemale && isMaleMatch && !isFemaleMatch) score -= 12;
    if (!wantFemale && isFemaleMatch && !isMaleMatch) score -= 12;

    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }

  return best;
}

// Strip inline IPA phonetic notations (/.../, (/.../), [...IPA...]) and stress-syllable hyphens
// so TTS only pronounces the actual English word/sentence rather than reading symbols or "slash".
export function sanitizeTextForSpeech(text: string): string {
  return stripPhoneticsAndIpa(text);
}

function splitForSpeechSynthesis(text: string): string[] {
  const normalized = sanitizeTextForSpeech(text);
  if (normalized.length <= 220) return [normalized];
  const parts = normalized.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [normalized];
  const chunks: string[] = [];
  let current = '';
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (current && current.length + trimmed.length + 1 > 220) {
      chunks.push(current);
      current = trimmed;
    } else {
      current = current ? `${current} ${trimmed}` : trimmed;
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [normalized];
}

// In-memory cache for generated WAV audio URLs (0ms replay on repeat clicks)
const audioCache = new Map<string, string>();

let activeAudioElement: HTMLAudioElement | null = null;
let activeStreamAbort: AbortController | null = null;
let activeAudioCtx: AudioContext | null = null;
let activeSources: AudioBufferSourceNode[] = [];
let activeOnEnd: (() => void) | null = null;
let speechSessionCounter = 0;
let studioQuotaCooldownUntil = 0;

function buildWavFromPcm16(pcmChunks: Uint8Array[], sampleRate = PCM_SAMPLE_RATE): Blob {
  let totalLength = 0;
  for (const chunk of pcmChunks) totalLength += chunk.byteLength;
  const dataLength = totalLength - (totalLength % 2);
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLength, true);

  const out = new Uint8Array(buffer, 44);
  let offset = 0;
  for (const chunk of pcmChunks) {
    const remaining = dataLength - offset;
    if (remaining <= 0) break;
    const slice = chunk.byteLength > remaining ? chunk.subarray(0, remaining) : chunk;
    out.set(slice, offset);
    offset += slice.byteLength;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function stopActiveSpeech() {
  speechSessionCounter += 1;

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }

  if (activeStreamAbort) {
    activeStreamAbort.abort();
    activeStreamAbort = null;
  }
  for (const src of activeSources) {
    try {
      src.onended = null;
      src.stop();
    } catch {
      // already stopped
    }
  }
  activeSources = [];
  if (activeAudioCtx && activeAudioCtx.state !== 'closed') {
    activeAudioCtx.close().catch(() => undefined);
    activeAudioCtx = null;
  }
  if (activeAudioElement) {
    activeAudioElement.onended = null;
    activeAudioElement.onerror = null;
    activeAudioElement.pause();
    activeAudioElement.currentTime = 0;
    activeAudioElement = null;
  }
  if (activeOnEnd) {
    const cb = activeOnEnd;
    activeOnEnd = null;
    cb();
  }
}

function speakInstantWithBrowser(options: {
  text: string;
  voiceId: string;
  speed: number;
  sessionId: number;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve(false);
  }

  const synth = window.speechSynthesis;
  const preset = SUPPORTED_VOICES.find((v) => v.id === options.voiceId) || SUPPORTED_VOICES[0];
  const chosenVoice = pickBestBrowserVoice(options.voiceId);
  const chunks = splitForSpeechSynthesis(options.text);

  return new Promise<boolean>((resolve) => {
    try {
      synth.cancel();
      activeOnEnd = options.onEnd || null;
      let started = false;
      let settled = false;

      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (speechSessionCounter === options.sessionId) {
          activeOnEnd = null;
          options.onEnd?.();
        }
        resolve(ok);
      };

      const speakChunkAt = (idx: number) => {
        if (speechSessionCounter !== options.sessionId) {
          finish(true);
          return;
        }
        if (idx >= chunks.length) {
          finish(true);
          return;
        }
        const utter = new SpeechSynthesisUtterance(chunks[idx]);
        if (chosenVoice) {
          utter.voice = chosenVoice;
          utter.lang = chosenVoice.lang;
        } else {
          utter.lang = preset.accent;
        }
        utter.rate = Math.max(0.5, Math.min(1.5, options.speed));
        utter.pitch = 1;

        utter.onstart = () => {
          if (!started && speechSessionCounter === options.sessionId) {
            started = true;
            options.onStart?.();
          }
        };
        utter.onend = () => {
          speakChunkAt(idx + 1);
        };
        utter.onerror = (ev) => {
          if (ev.error === 'canceled' || ev.error === 'interrupted') {
            finish(true);
            return;
          }
          finish(started);
        };

        // Trigger onStart right away so UI reflects immediate playback without flicker
        if (!started && idx === 0) {
          started = true;
          options.onStart?.();
        }
        synth.speak(utter);
      };

      speakChunkAt(0);
    } catch {
      resolve(false);
    }
  });
}

function playCachedAudioUrl(
  audioUrl: string,
  speed: number,
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const audio = new Audio(audioUrl);
    audio.playbackRate = speed;
    if ('preservesPitch' in audio) {
      (audio as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = true;
    }
    activeAudioElement = audio;
    activeOnEnd = onEnd || null;
    onStart?.();

    const finish = () => {
      if (activeAudioElement === audio) activeAudioElement = null;
      activeOnEnd = null;
      onEnd?.();
    };

    audio.onended = () => {
      finish();
      resolve();
    };
    audio.onerror = () => {
      finish();
      reject(new Error('Trình duyệt không thể phát tệp âm thanh từ dịch vụ giọng nói.'));
    };

    audio.play().catch((err) => {
      finish();
      reject(
        new Error(
          err instanceof Error
            ? `Không thể phát âm thanh: ${err.message}`
            : 'Không thể phát âm thanh trên thiết bị này.'
        )
      );
    });
  });
}

// Disabled aggressive hover prefetch because hovering across multiple sentences in a lesson plan
// bursts simultaneous TTS requests and triggers Gemini 429 rate-limit backoff delays.
export function prefetchGeminiTTS(_options: {
  text: string;
  voiceId?: string;
  speed?: number;
  studentPersona?: string;
}): void {
  // Intentionally no-op: single-click streaming starts in ~0.5s when API concurrency is kept clean.
}

async function fetchUnaryFallbackWav(options: {
  text: string;
  voiceId: string;
  speed: number;
  studentPersona?: string;
  cacheKey: string;
}): Promise<string> {
  const response = await fetch('/api/ai/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: options.text,
      voiceId: options.voiceId,
      speed: BASE_TTS_SPEED,
      studentPersona: options.studentPersona,
    }),
  });

  const data = await parseApiJson<{
    audioBase64?: string;
    mimeType?: string;
  }>(
    response,
    'Chức năng giọng đọc AI tự nhiên hiện chưa khả dụng. Vui lòng thử lại sau giây lát.'
  );

  if (!data.audioBase64) {
    throw new Error(
      'Chức năng giọng đọc AI tự nhiên hiện chưa khả dụng. Vui lòng thử lại sau giây lát.'
    );
  }

  const binary = atob(data.audioBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
  const audioUrl = URL.createObjectURL(blob);
  audioCache.set(options.cacheKey, audioUrl);
  return audioUrl;
}

export async function speakWithGeminiTTS(options: {
  text: string;
  voiceId?: string;
  speed?: number;
  studentPersona?: string;
  modeOverride?: TtsMode;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<void> {
  const cleanText = sanitizeTextForSpeech(options.text);
  if (!cleanText) return;

  stopActiveSpeech();
  const sessionId = speechSessionCounter;

  const voiceId = options.voiceId || 'en-GB-female';
  const speed = Math.max(0.65, Math.min(1.35, options.speed || BASE_TTS_SPEED));
  const rateRatio = Math.max(0.65, Math.min(1.4, speed / BASE_TTS_SPEED));
  const mode = options.modeOverride || getTtsMode();
  // Speed-independent cache key: clicking "Nghe chuẩn" then "Đọc chậm" replays in 0ms!
  const cacheKey = `${voiceId}::${options.studentPersona || ''}::${cleanText}`;

  // 1. Instant 0ms replay if already cached (adjusts playbackRate with preserved pitch)
  const cachedUrl = audioCache.get(cacheKey);
  if (cachedUrl) {
    return playCachedAudioUrl(cachedUrl, rateRatio, options.onStart, options.onEnd);
  }

  // 2. Only use device SpeechSynthesis immediately if user explicitly selected 'instant' offline mode
  if (mode === 'instant') {
    const playedInstantly = await speakInstantWithBrowser({
      text: cleanText,
      voiceId,
      speed,
      sessionId,
      onStart: options.onStart,
      onEnd: options.onEnd,
    });
    if (playedInstantly) {
      return;
    }
  }

  // 3. Human-like Gemini 3.8 AI Studio voice
  // Use live PCM streaming ONLY when rateRatio ≈ 1.0 (native pitch, zero pitch distortion);
  // for non-1.0 speeds (e.g. slow read 0.7× or 1.0×), use complete 24kHz WAV via <audio> with preservesPitch=true!
  const isNativeStreamPitch = Math.abs(rateRatio - 1) < 0.04;
  const AudioCtxClass =
    typeof window !== 'undefined'
      ? window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined;

  if (AudioCtxClass && isNativeStreamPitch && Date.now() >= studioQuotaCooldownUntil) {
    const abortController = new AbortController();
    activeStreamAbort = abortController;
    activeOnEnd = options.onEnd || null;

    let firstAudioReceived = false;
    const firstByteTimer = window.setTimeout(() => {
      if (!firstAudioReceived) {
        abortController.abort();
      }
    }, 6500);

    try {
      const response = await fetch('/api/ai/tts-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          voiceId,
          speed: BASE_TTS_SPEED,
          studentPersona: options.studentPersona,
        }),
        signal: abortController.signal,
      });

      if (response.status === 429) {
        studioQuotaCooldownUntil = Date.now() + 25_000;
        throw new Error('STREAM_QUOTA');
      }

      if (!response.ok || !response.body) {
        throw new Error('STREAM_UNAVAILABLE');
      }

      const ctx = new AudioCtxClass({ sampleRate: PCM_SAMPLE_RATE });
      activeAudioCtx = ctx;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const reader = response.body.getReader();
      const allPcmChunks: Uint8Array[] = [];
      let leftoverByte: number | null = null;
      let pendingBytes: Uint8Array[] = [];
      let pendingLen = 0;
      let nextStartTime = 0;
      let startedPlayback = false;
      let lastSource: AudioBufferSourceNode | null = null;

      const flushPendingPcm = () => {
        if (pendingLen < 2) return;
        const combined = new Uint8Array(pendingLen + (leftoverByte !== null ? 1 : 0));
        let writeOffset = 0;
        if (leftoverByte !== null) {
          combined[0] = leftoverByte;
          writeOffset = 1;
          leftoverByte = null;
        }
        for (const piece of pendingBytes) {
          combined.set(piece, writeOffset);
          writeOffset += piece.byteLength;
        }
        pendingBytes = [];
        pendingLen = 0;

        const evenLen = combined.byteLength - (combined.byteLength % 2);
        if (combined.byteLength % 2 === 1) {
          leftoverByte = combined[combined.byteLength - 1];
        }
        if (evenLen <= 0) return;

        const sampleCount = evenLen / 2;
        const view = new DataView(combined.buffer, combined.byteOffset, evenLen);
        const audioBuffer = ctx.createBuffer(1, sampleCount, PCM_SAMPLE_RATE);
        const channelData = audioBuffer.getChannelData(0);
        for (let i = 0; i < sampleCount; i++) {
          channelData[i] = view.getInt16(i * 2, true) / 32768;
        }

        const now = ctx.currentTime;
        const hadGap = nextStartTime === 0 || now > nextStartTime + 0.006;
        if (hadGap) {
          const rampSamples = Math.min(96, sampleCount);
          for (let i = 0; i < rampSamples; i++) {
            channelData[i] *= i / rampSamples;
          }
        }

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.playbackRate.value = 1;
        source.connect(ctx.destination);

        const scheduleAt =
          nextStartTime === 0
            ? now + 0.03
            : Math.max(now + 0.008, nextStartTime);
        source.start(scheduleAt);
        nextStartTime = scheduleAt + audioBuffer.duration;
        activeSources.push(source);
        lastSource = source;

        if (!startedPlayback) {
          startedPlayback = true;
          options.onStart?.();
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.byteLength > 0) {
          if (!firstAudioReceived) {
            firstAudioReceived = true;
            window.clearTimeout(firstByteTimer);
          }
          allPcmChunks.push(value);
          pendingBytes.push(value);
          pendingLen += value.byteLength;
          // Snappy jitter-free slices (~160ms initial buffer, then ~256ms continuous slices)
          const flushThreshold = startedPlayback ? 12288 : 7680;
          if (pendingLen >= flushThreshold) {
            flushPendingPcm();
          }
        }
      }

      window.clearTimeout(firstByteTimer);
      flushPendingPcm();

      if (allPcmChunks.length === 0) {
        throw new Error('STREAM_EMPTY');
      }

      const wavBlob = buildWavFromPcm16(allPcmChunks, PCM_SAMPLE_RATE);
      audioCache.set(cacheKey, URL.createObjectURL(wavBlob));

      await new Promise<void>((resolve) => {
        if (!lastSource) {
          resolve();
          return;
        }
        const remainingMs = Math.max(0, (nextStartTime - ctx.currentTime) * 1000) + 120;
        let settled = false;
        const donePlaying = () => {
          if (settled) return;
          settled = true;
          resolve();
        };
        lastSource.onended = donePlaying;
        window.setTimeout(donePlaying, remainingMs + 600);
      });

      if (activeStreamAbort === abortController) {
        activeStreamAbort = null;
        activeSources = [];
        if (activeAudioCtx === ctx) {
          activeAudioCtx = null;
          ctx.close().catch(() => undefined);
        }
        activeOnEnd = null;
        options.onEnd?.();
      }
      return;
    } catch {
      window.clearTimeout(firstByteTimer);
      const userCancelled = speechSessionCounter !== sessionId;
      if (activeAudioCtx) {
        activeAudioCtx.close().catch(() => undefined);
        activeAudioCtx = null;
      }
      activeSources = [];
      if (activeStreamAbort === abortController) {
        activeStreamAbort = null;
      }
      if (userCancelled) {
        return;
      }
      // Fall through cleanly to Step 4 (complete Studio 24kHz WAV via /api/ai/tts) before ever using browser voice!
    }
  }

  // 4. Studio 24kHz WAV playback via <audio> (preservesPitch=true, zero clicks, zero pitch shift at any speed!)
  try {
    const studioWavUrl = await fetchUnaryFallbackWav({
      text: cleanText,
      voiceId,
      speed: BASE_TTS_SPEED,
      studentPersona: options.studentPersona,
      cacheKey,
    });
    if (speechSessionCounter !== sessionId) return;
    return await playCachedAudioUrl(studioWavUrl, rateRatio, options.onStart, options.onEnd);
  } catch {
    if (speechSessionCounter !== sessionId) return;
    // 5. Last-resort offline fallback only if both Studio AI endpoints are temporarily unavailable
    const fallbackOk = await speakInstantWithBrowser({
      text: cleanText,
      voiceId,
      speed,
      sessionId,
      onStart: options.onStart,
      onEnd: options.onEnd,
    });
    if (fallbackOk) {
      return;
    }
    throw new Error('Không thể phát giọng đọc lúc này. Thầy/cô vui lòng thử lại sau giây lát.');
  }
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Không thể đọc dữ liệu ghi âm.'));
    reader.readAsDataURL(blob);
  });
}

export function getPreferredAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return 'audio/webm';
}

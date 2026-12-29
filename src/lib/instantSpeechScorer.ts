import type { SpeechEvaluationResult } from '../types/phyEnglish';
import { evaluatePhysicsSpeechRubric } from './speechRubric';

export interface BrowserSpeechRecognizer {
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export function isBrowserSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function createBrowserSpeechRecognizer(options: {
  lang: string;
  onUpdate: (transcript: string, avgConfidence: number, isFinal: boolean) => void;
}): BrowserSpeechRecognizer | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;

  try {
    const rec = new Ctor();
    rec.lang = options.lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const parts: string[] = [];
      let confSum = 0;
      let confCount = 0;
      let allFinal = true;

      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const alt = res?.[0];
        if (!alt?.transcript) continue;
        parts.push(alt.transcript.trim());
        if (typeof alt.confidence === 'number' && alt.confidence > 0) {
          confSum += alt.confidence;
          confCount += 1;
        }
        if (!res.isFinal) allFinal = false;
      }

      const combined = parts.join(' ').replace(/\s+/g, ' ').trim();
      const avgConf = confCount > 0 ? confSum / confCount : 0.85;
      options.onUpdate(combined, avgConf, allFinal);
    };

    rec.onerror = () => {
      // Non-fatal: MediaRecorder still captures audio for AI evaluation
    };

    return {
      start: () => {
        try {
          rec.start();
        } catch {
          // ignore if already started
        }
      },
      stop: () => {
        try {
          rec.stop();
        } catch {
          // ignore
        }
      },
      abort: () => {
        try {
          rec.abort();
        } catch {
          // ignore
        }
      },
    };
  } catch {
    return null;
  }
}

/**
 * Computes an instant (0ms) score using the exact same calibrated PHY-ENGLISH 100-point rubric
 * as the server-side AI scorer so there are no jarring score jumps between stages.
 */
export function computeInstantSpeechEvaluation(options: {
  targetText: string;
  spokenTranscript: string;
  durationSec: number;
  recognitionConfidence: number;
}): SpeechEvaluationResult | null {
  const spoken = options.spokenTranscript.trim();
  if (!spoken) return null;

  const evaluated = evaluatePhysicsSpeechRubric({
    transcript: spoken,
    targetText: options.targetText,
    durationSec: options.durationSec,
    recognitionConfidence: options.recognitionConfidence,
    source: 'instant',
  });

  return evaluated.overallScore === null ? null : evaluated;
}

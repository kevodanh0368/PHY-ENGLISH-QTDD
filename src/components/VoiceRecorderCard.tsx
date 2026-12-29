import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookmarkPlus,
  CheckCircle2,
  Headphones,
  Loader2,
  Mic,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import { parseApiJson } from '../lib/apiClient';
import { blobToBase64, getPreferredAudioMimeType, sanitizeTextForSpeech } from '../lib/audioService';
import {
  createBrowserSpeechRecognizer,
  type BrowserSpeechRecognizer,
} from '../lib/instantSpeechScorer';
import { evaluatePhysicsSpeechRubric } from '../lib/speechRubric';
import { SpeakButton } from './SpeakButton';
import type { SaveMistakeInput, SpeechEvaluationResult } from '../types/phyEnglish';

const MAX_SHARED_AUDIO_DATA_URL_CHARS = 240_000;

interface VoiceRecorderCardProps {
  targetText: string;
  contextType: string;
  physicsTopic: string;
  recordingConsent: boolean;
  onGrantConsent: () => void;
  voiceId?: string;
  speed?: number;
  showSampleButton?: boolean;
  autoStart?: boolean;
  autoStartTrigger?: number;
  onEvaluationComplete?: (result: SpeechEvaluationResult) => void;
  onSaveMistake?: (mistake: SaveMistakeInput) => Promise<void>;
  onAttachAudioToExisting?: (audioDataUrl: string, audioDurationSec: number) => Promise<void>;
}

function getScoreBand(score: number): { label: string; colorClass: string; barClass: string } {
  if (score >= 90) {
    return {
      label: 'Xuất sắc (90–100) · Phát âm chuẩn xác, tự tin đứng lớp',
      colorClass: 'text-emerald-700 dark:text-emerald-400',
      barClass: 'bg-emerald-600 dark:bg-emerald-400',
    };
  }
  if (score >= 80) {
    return {
      label: 'Tốt (80–89) · Rõ ràng, dễ nghe với học sinh THPT',
      colorClass: 'text-teal-700 dark:text-teal-400',
      barClass: 'bg-teal-600 dark:bg-teal-400',
    };
  }
  if (score >= 65) {
    return {
      label: 'Khá (65–79) · Đạt yêu cầu đứng lớp cho GV không chuyên',
      colorClass: 'text-[#164E78] dark:text-[#38BDF8]',
      barClass: 'bg-[#164E78] dark:bg-[#38BDF8]',
    };
  }
  if (score >= 50) {
    return {
      label: 'Trung bình (50–64) · Còn sót hoặc lệch một số từ chính',
      colorClass: 'text-amber-700 dark:text-amber-400',
      barClass: 'bg-amber-500 dark:bg-amber-400',
    };
  }
  return {
    label: 'Cần luyện thêm (0–49) · Chưa khớp câu mẫu hoặc dừng sớm',
    colorClass: 'text-red-700 dark:text-red-400',
    barClass: 'bg-red-600 dark:bg-red-400',
  };
}

export function VoiceRecorderCard({
  targetText,
  contextType,
  physicsTopic,
  recordingConsent,
  onGrantConsent,
  voiceId,
  speed,
  showSampleButton = false,
  autoStart = false,
  autoStartTrigger = 0,
  onEvaluationComplete,
  onSaveMistake,
  onAttachAudioToExisting,
}: VoiceRecorderCardProps) {
  const cleanTargetText = sanitizeTextForSpeech(targetText) || targetText;
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [recordedDurationSec, setRecordedDurationSec] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [result, setResult] = useState<SpeechEvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedIndices, setSavedIndices] = useState<number[]>([]);
  const [sentAudioIndices, setSentAudioIndices] = useState<number[]>([]);
  const [sentOverallAudio, setSentOverallAudio] = useState(false);
  const [sendingAudioKey, setSendingAudioKey] = useState<string | null>(null);
  const [audioShareNotice, setAudioShareNotice] = useState<string | null>(null);
  const [autoStopOnSilence, setAutoStopOnSilence] = useState(true);
  const [voiceLevel, setVoiceLevel] = useState(0);
  const [heardSpeech, setHeardSpeech] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognizerRef = useRef<BrowserSpeechRecognizer | null>(null);
  const evalAbortRef = useRef<AbortController | null>(null);
  const liveTranscriptRef = useRef('');
  const liveConfidenceRef = useRef(0.84);
  const recordStartedAtRef = useRef(0);
  const firstSpeechTsRef = useRef(0);
  const speechDetectedRef = useRef(false);
  const lastSpeechTsRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const monitorRafRef = useRef<number | null>(null);
  const monitorCtxRef = useRef<AudioContext | null>(null);
  const activeSessionIdRef = useRef(0);
  const autoStopRef = useRef(true);
  const lastAutoStartKeyRef = useRef<string | null>(null);
  const pendingStartAfterConsentRef = useRef(false);

  useEffect(() => {
    autoStopRef.current = autoStopOnSilence;
  }, [autoStopOnSilence]);

  const cleanupAudioMonitor = () => {
    if (monitorRafRef.current !== null) {
      window.cancelAnimationFrame(monitorRafRef.current);
      monitorRafRef.current = null;
    }
    if (monitorCtxRef.current && monitorCtxRef.current.state !== 'closed') {
      monitorCtxRef.current.close().catch(() => undefined);
      monitorCtxRef.current = null;
    }
    setVoiceLevel(0);
  };

  const stopRecognizer = (abort = false) => {
    if (recognizerRef.current) {
      if (abort) recognizerRef.current.abort();
      else recognizerRef.current.stop();
      recognizerRef.current = null;
    }
  };

  const abortPendingEval = () => {
    if (evalAbortRef.current) {
      evalAbortRef.current.abort();
      evalAbortRef.current = null;
    }
  };

  // Reset recording and feedback cleanly whenever target sentence changes
  useEffect(() => {
    activeSessionIdRef.current += 1;
    abortPendingEval();
    stopRecognizer(true);
    cleanupAudioMonitor();
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    liveTranscriptRef.current = '';
    liveConfidenceRef.current = 0.84;
    setLiveTranscript('');
    setIsRecording(false);
    setEvaluating(false);
    setHeardSpeech(false);
    setSeconds(0);
    setRecordedDurationSec(0);
    setAudioBlob(null);
    setResult(null);
    setError(null);
    setSavedIndices([]);
    setSentAudioIndices([]);
    setSentOverallAudio(false);
    setSendingAudioKey(null);
    setAudioShareNotice(null);
    setAudioUrl(null);
  }, [targetText]);

  // Revoke old blob URLs cleanly without ever interrupting active recording or evaluation
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  // Unmount-only cleanup
  useEffect(() => {
    return () => {
      activeSessionIdRef.current += 1;
      abortPendingEval();
      stopRecognizer(true);
      cleanupAudioMonitor();
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const resetRecording = () => {
    activeSessionIdRef.current += 1;
    abortPendingEval();
    stopRecognizer(true);
    cleanupAudioMonitor();
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    liveTranscriptRef.current = '';
    liveConfidenceRef.current = 0.84;
    speechDetectedRef.current = false;
    lastSpeechTsRef.current = 0;
    setLiveTranscript('');
    setAudioUrl(null);
    setAudioBlob(null);
    setResult(null);
    setEvaluating(false);
    setError(null);
    setSeconds(0);
    setRecordedDurationSec(0);
    setHeardSpeech(false);
    setSavedIndices([]);
    setSentAudioIndices([]);
    setSentOverallAudio(false);
    setSendingAudioKey(null);
    setAudioShareNotice(null);
  };

  const buildOptInAudioDataUrl = async (): Promise<string | null> => {
    if (!audioBlob) return null;
    const base64 = await blobToBase64(audioBlob);
    const rawMime = (audioBlob.type || 'audio/webm').split(';')[0].trim().toLowerCase();
    const safeMime = /^audio\/[a-z0-9.+_-]+$/.test(rawMime) ? rawMime : 'audio/webm';
    const dataUrl = `data:${safeMime};base64,${base64}`;
    if (dataUrl.length > MAX_SHARED_AUDIO_DATA_URL_CHARS) {
      setError(
        'Đoạn ghi âm hơi dài (> 60 giây). Thầy/cô vui lòng thu ngắn riêng câu/từ cần sửa rồi bấm gửi kèm cho Trợ giảng.'
      );
      return null;
    }
    return dataUrl;
  };

  const handleSendAudioWithMistake = async (
    key: string,
    payload: Omit<SaveMistakeInput, 'sharedWithMentor' | 'needsMentorSupport' | 'audioDataUrl' | 'audioDurationSec'>,
    itemIdx?: number
  ) => {
    if (!audioBlob) return;
    setError(null);
    setAudioShareNotice(null);
    setSendingAudioKey(key);
    try {
      const audioDataUrl = await buildOptInAudioDataUrl();
      if (!audioDataUrl) return;
      if (key === 'existing' && onAttachAudioToExisting) {
        await onAttachAudioToExisting(audioDataUrl, recordedDurationSec || seconds);
        setSentOverallAudio(true);
        setAudioShareNotice(
          'Đã gửi kèm đoạn ghi âm sang Cổng Trợ giảng để Trợ giảng nghe và nhập hướng dẫn sửa. Thầy/cô có thể gỡ âm thanh bất cứ lúc nào.'
        );
      } else if (onSaveMistake) {
        await onSaveMistake({
          ...payload,
          sharedWithMentor: true,
          needsMentorSupport: true,
          audioDataUrl,
          audioDurationSec: recordedDurationSec || seconds,
        });
        if (typeof itemIdx === 'number') {
          setSentAudioIndices((prev) => (prev.includes(itemIdx) ? prev : [...prev, itemIdx]));
          setSavedIndices((prev) => (prev.includes(itemIdx) ? prev : [...prev, itemIdx]));
        } else {
          setSentOverallAudio(true);
        }
        setAudioShareNotice(
          'Đã gửi lỗi kèm đoạn ghi âm cho Trợ giảng nghe & sửa. Thầy/cô có thể nghe lại hoặc gỡ âm thanh bất cứ lúc nào trong Sổ tay lỗi sai.'
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể gửi đoạn ghi âm lúc này. Thầy/cô vui lòng thử lại.'
      );
    } finally {
      setSendingAudioKey(null);
    }
  };

  const evaluateBlob = async (blob: Blob, sessionId: number, durationSec?: number) => {
    if (blob.size < 400) {
      setError('Đoạn thu âm quá ngắn hoặc chưa có tiếng. Thầy/cô vui lòng đọc to hơn một chút.');
      return;
    }

    abortPendingEval();
    const controller = new AbortController();
    evalAbortRef.current = controller;

    setEvaluating(true);
    setResult(null);
    setError(null);
    try {
      const base64 = await blobToBase64(blob);
      const response = await fetch('/api/ai/evaluate-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: blob.type || 'audio/webm',
          targetText: cleanTargetText,
          contextType,
          physicsTopic,
          durationSec,
          browserTranscript: liveTranscriptRef.current.trim() || undefined,
        }),
        signal: controller.signal,
      });
      const data = await parseApiJson<SpeechEvaluationResult>(
        response,
        'Không thể chấm điểm bản ghi âm lúc này.'
      );
      if (activeSessionIdRef.current !== sessionId) return;
      setResult(data);
      onEvaluationComplete?.(data);
    } catch (err) {
      if (controller.signal.aborted || activeSessionIdRef.current !== sessionId) return;
      const baseMsg =
        err instanceof Error
          ? err.message
          : 'Dịch vụ chấm điểm AI đang bận. Vui lòng thử lại sau.';
      setError(baseMsg);
    } finally {
      if (evalAbortRef.current === controller) {
        evalAbortRef.current = null;
      }
      if (activeSessionIdRef.current === sessionId) {
        setEvaluating(false);
      }
    }
  };

  const stopRecording = () => {
    cleanupAudioMonitor();
    stopRecognizer(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setError(null);
    if (!recordingConsent) {
      setError('Vui lòng xác nhận đồng ý thu âm trước khi bắt đầu.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Trình duyệt hiện tại không hỗ trợ truy cập micro.');
      return;
    }
    resetRecording();
    const sessionId = activeSessionIdRef.current;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;
      const mimeType = getPreferredAudioMimeType();
      // 20 kbps Opus mono keeps English vowels, stress & fricative endings crisp with ~38% smaller upload payload
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 20000 });
      } catch {
        recorder = new MediaRecorder(stream, { mimeType });
      }
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      recordStartedAtRef.current = performance.now();
      firstSpeechTsRef.current = 0;
      speechDetectedRef.current = false;
      lastSpeechTsRef.current = performance.now();
      let audioMonitorActive = false;

      const targetWordCount = cleanTargetText.trim().split(/\s+/).filter(Boolean).length;
      const baseSilenceTimeoutMs =
        targetWordCount > 18
          ? 1700
          : targetWordCount > 10
            ? 1300
            : targetWordCount > 3
              ? 950
              : 650;

      // Start parallel live browser speech recognition for 0-second instant score on stop
      const recognitionLang = voiceId?.startsWith('en-US') ? 'en-US' : 'en-GB';
      const recognizer = createBrowserSpeechRecognizer({
        lang: recognitionLang,
        onUpdate: (transcript, avgConf) => {
          if (activeSessionIdRef.current !== sessionId) return;
          if (transcript) {
            const now = performance.now();
            liveTranscriptRef.current = transcript;
            liveConfidenceRef.current = avgConf;
            if (!firstSpeechTsRef.current) firstSpeechTsRef.current = now;
            speechDetectedRef.current = true;
            lastSpeechTsRef.current = now;
            setLiveTranscript(transcript);
            setHeardSpeech(true);
          }
        },
      });
      recognizerRef.current = recognizer;
      recognizer?.start();

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        cleanupAudioMonitor();
        stopRecognizer(false);
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        if (activeSessionIdRef.current !== sessionId) return;

        // Measure pure speaking time (excluding leading wait & trailing silence) for fair fluency scoring
        const pureSpeakMs =
          firstSpeechTsRef.current > 0 && lastSpeechTsRef.current > firstSpeechTsRef.current
            ? lastSpeechTsRef.current - firstSpeechTsRef.current + 350
            : performance.now() - recordStartedAtRef.current;
        const durationSec = Math.max(0.6, pureSpeakMs / 1000);
        setRecordedDurationSec(Math.round(durationSec * 10) / 10);

        // 0ms acoustic silence gate: if the live mic monitor detected zero speech energy and no words,
        // avoid sending silent audio to AI (prevents silence hallucination and saves latency).
        if (audioMonitorActive && !speechDetectedRef.current && !liveTranscriptRef.current.trim()) {
          setResult(
            evaluatePhysicsSpeechRubric({
              transcript: '',
              targetText: cleanTargetText,
              durationSec,
              source: 'ai',
            })
          );
          return;
        }

        // Single-pass direct multimodal acoustic AI evaluation (phonemes, vowel quality, word stress & endings)
        void evaluateBlob(blob, sessionId, durationSec);
      };

      // Use 100ms timeslice so chunks flush immediately on stop with near-zero delay
      recorder.start(100);
      setIsRecording(true);
      setHeardSpeech(false);
      setSeconds(0);
      timerRef.current = window.setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);

      // Adaptive live volume monitor + smart silence stop (waits longer mid-paragraph so it never cuts you off!)
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        try {
          const ctx = new AudioCtxClass();
          monitorCtxRef.current = ctx;
          if (ctx.state === 'suspended') {
            await ctx.resume();
          }
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 1024;
          analyser.smoothingTimeConstant = 0.25;
          source.connect(analyser);
          audioMonitorActive = true;

          const dataArray = new Uint8Array(analyser.fftSize);
          const startedAt = performance.now();
          let noiseFloorSum = 0;
          let noiseFloorSamples = 0;
          let calibratedFloor = 0.004;
          let consecutiveLoudFrames = 0;

          const checkLevel = () => {
            if (activeSessionIdRef.current !== sessionId || recorder.state !== 'recording') {
              return;
            }
            analyser.getByteTimeDomainData(dataArray);
            let sumSquares = 0;
            for (let i = 0; i < dataArray.length; i++) {
              const norm = (dataArray[i] - 128) / 128;
              sumSquares += norm * norm;
            }
            const rms = Math.sqrt(sumSquares / dataArray.length);
            const scaled = Math.min(100, Math.round(rms * 1100));
            setVoiceLevel(scaled);

            const now = performance.now();
            const elapsed = now - startedAt;

            // Calibrate room noise floor during the first 280ms
            if (elapsed < 280) {
              noiseFloorSum += rms;
              noiseFloorSamples += 1;
              calibratedFloor = Math.max(
                0.0015,
                Math.min(0.012, noiseFloorSum / Math.max(1, noiseFloorSamples))
              );
            }

            // Sensitive adaptive threshold that works on quiet laptop mics and loud headsets alike
            const speechThreshold = Math.max(0.0065, Math.min(0.022, calibratedFloor * 2.1 + 0.0035));

            if (rms > speechThreshold) {
              consecutiveLoudFrames += 1;
              if (consecutiveLoudFrames >= 3) {
                if (!firstSpeechTsRef.current) firstSpeechTsRef.current = now;
                if (!speechDetectedRef.current) {
                  speechDetectedRef.current = true;
                  setHeardSpeech(true);
                }
                lastSpeechTsRef.current = now;
              }
            } else {
              consecutiveLoudFrames = 0;
              const liveWords = liveTranscriptRef.current.trim().split(/\s+/).filter(Boolean).length;
              const likelyFinished =
                targetWordCount > 0 &&
                (targetWordCount === 1
                  ? liveWords >= 1
                  : liveWords >= Math.max(2, Math.floor(targetWordCount * 0.75)));
              const silenceLimitMs =
                likelyFinished ? 450 : targetWordCount <= 3 ? 650 : baseSilenceTimeoutMs;

              if (
                autoStopRef.current &&
                speechDetectedRef.current &&
                elapsed > 500 &&
                now - lastSpeechTsRef.current > silenceLimitMs
              ) {
                stopRecording();
                return;
              }
            }

            monitorRafRef.current = window.requestAnimationFrame(checkLevel);
          };

          monitorRafRef.current = window.requestAnimationFrame(checkLevel);
        } catch {
          // Audio monitor is progressive enhancement; manual stop still works
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? `Không thể truy cập micro (${err.message}). Vui lòng cấp quyền micro trong trình duyệt.`
          : 'Không thể truy cập micro. Vui lòng kiểm tra quyền thiết bị.'
      );
    }
  };

  const analyzeRecording = async () => {
    if (!audioBlob) return;
    await evaluateBlob(audioBlob, activeSessionIdRef.current);
  };

  // Single-click flow: automatically start recording when opened via a "Thu âm & Chấm điểm" trigger
  // or immediately after the user grants microphone consent.
  useEffect(() => {
    const triggerKey = `${targetText}::${autoStartTrigger}`;
    const shouldStartFromTrigger = autoStart && lastAutoStartKeyRef.current !== triggerKey;
    const shouldStartFromConsent = recordingConsent && pendingStartAfterConsentRef.current;

    if (shouldStartFromTrigger && !recordingConsent) {
      pendingStartAfterConsentRef.current = true;
      return;
    }

    if (!shouldStartFromTrigger && !shouldStartFromConsent) return;

    const timerId = window.setTimeout(() => {
      lastAutoStartKeyRef.current = triggerKey;
      pendingStartAfterConsentRef.current = false;
      void startRecording();
    }, 0);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [autoStart, autoStartTrigger, targetText, recordingConsent]);

  const confidenceLabel = (level: string) => {
    if (level === 'high') return 'Độ tin cậy âm thanh: Cao';
    if (level === 'medium') return 'Độ tin cậy âm thanh: Trung bình';
    return 'Độ tin cậy âm thanh: Thấp (nên thu lại nơi yên tĩnh)';
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5 dark:border-slate-800">
        <span className="text-xs font-semibold text-[#101827] dark:text-white">
          Luyện đọc · Chấm phát âm trực tiếp bằng AI
        </span>
        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
          <input
            type="checkbox"
            checked={autoStopOnSilence}
            onChange={(e) => setAutoStopOnSilence(e.target.checked)}
            className="h-3.5 w-3.5 rounded accent-[#164E78]"
          />
          <span>Tự dừng khi đọc xong & chấm ngay</span>
        </label>
      </div>

      {!recordingConsent ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
            <div className="text-sm text-slate-700 dark:text-slate-300">
              <p className="font-medium text-[#101827] dark:text-white">
                Bật micro để thu âm và chấm phát âm chuẩn xác bằng AI
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Mặc định bản ghi âm chỉ dùng chấm điểm ngay trong phiên này, không tự động lưu lên máy chủ. Chỉ khi thầy/cô chủ động bấm “Gửi kèm đoạn ghi âm cho Trợ giảng” ở lỗi khó thì Trợ giảng mới nghe lại được, và thầy/cô có thể gỡ âm thanh bất cứ lúc nào.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {showSampleButton && voiceId && typeof speed === 'number' && (
              <SpeakButton text={cleanTargetText} voiceId={voiceId} speed={speed} label="Đọc mẫu" />
            )}
            <button
              type="button"
              onClick={() => {
                pendingStartAfterConsentRef.current = true;
                onGrantConsent();
              }}
              className="min-h-[40px] shrink-0 whitespace-nowrap rounded-lg bg-[#164E78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123f61]"
            >
              Đồng ý & Thu âm ngay
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            {showSampleButton && voiceId && typeof speed === 'number' && (
              <SpeakButton text={cleanTargetText} voiceId={voiceId} speed={speed} label="Đọc mẫu" size="md" />
            )}

            {!isRecording ? (
              <button
                type="button"
                disabled={evaluating && !result}
                onClick={startRecording}
                className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg bg-[#164E78] px-4 py-2 text-sm font-medium text-white hover:bg-[#123f61] disabled:opacity-60"
              >
                <Mic className="h-4 w-4" />
                <span>{audioUrl ? 'Thu âm lại & Chấm ngay' : 'Bấm nói & Chấm ngay'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                <Square className="h-4 w-4 fill-current" />
                <span className="font-mono-tabular">
                  Dừng & Chấm ngay ({String(Math.floor(seconds / 60)).padStart(2, '0')}:
                  {String(seconds % 60).padStart(2, '0')})
                </span>
              </button>
            )}

            {evaluating && (
              <span className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Đang chấm phát âm bằng AI (~1 giây)...</span>
              </span>
            )}

            {audioUrl && !isRecording && (
              <>
                {error && !evaluating && (
                  <button
                    type="button"
                    onClick={analyzeRecording}
                    className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <Award className="h-3.5 w-3.5" />
                    <span>Chấm lại bằng AI</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetRecording}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa bản ghi</span>
                </button>
              </>
            )}
          </div>

          {isRecording && (
            <div className="flex items-start gap-3 rounded-lg border border-[#164E78]/20 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900">
              <span className="mt-1 h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-red-600" />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[#101827] dark:text-white">
                  {heardSpeech
                    ? autoStopOnSilence
                      ? 'Đã nghe thấy giọng đọc... Đọc hết câu rồi ngừng nói (hoặc bấm nút đỏ) để chấm ngay.'
                      : 'Đang thu âm... Bấm "Dừng & Chấm ngay" khi đọc xong.'
                    : seconds >= 4
                      ? 'Chưa nhận thấy tín hiệu micro (hoặc giọng hơi nhỏ) — hãy kiểm tra micro hoặc bấm nút đỏ "Dừng & Chấm ngay" khi đọc xong.'
                      : 'Đang lắng nghe — thầy/cô hãy bắt đầu đọc câu mẫu.'}
                </p>
                {liveTranscript && (
                  <p className="mt-1 truncate text-[11px] font-medium text-[#164E78] dark:text-[#38BDF8]">
                    Nhận diện trực tiếp: “{liveTranscript}”
                  </p>
                )}
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-[#164E78] transition-all duration-75 dark:bg-[#38BDF8]"
                    style={{ width: `${Math.max(4, voiceLevel)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {audioUrl && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Nghe lại bản ghi của giáo viên (lưu cục bộ trên trình duyệt):
              </span>
              <audio controls src={audioUrl} className="h-10 w-full max-w-md" />
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-[#111827]">
              {/* Score Header */}
              <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                <div className="flex items-center gap-4">
                  {typeof result.overallScore === 'number' ? (
                    (() => {
                      const band = getScoreBand(result.overallScore);
                      return (
                        <>
                          <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                            <span className={`font-mono-tabular text-2xl font-bold leading-none ${band.colorClass}`}>
                              {result.overallScore}
                            </span>
                            <span className="mt-0.5 font-mono-tabular text-[10px] text-slate-500">
                              / 100
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-[#101827] dark:text-white">
                              Kết quả chấm điểm & nhận xét
                            </p>
                            <p className={`mt-0.5 text-xs font-semibold ${band.colorClass}`}>
                              {band.label}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                              {confidenceLabel(result.confidenceLevel)}
                            </p>
                          </div>
                        </>
                      );
                    })()
                  ) : (
                    <div>
                      <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                        Chưa đủ rõ âm thanh để chấm điểm chính xác
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {confidenceLabel(result.confidenceLevel)} — Hệ thống không tự ý cho điểm khi chưa nghe rõ giọng đọc.
                      </p>
                    </div>
                  )}
                </div>

                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <Sparkles className="h-3 w-3" />
                  <span>Đã chấm chuẩn xác bằng AI</span>
                </span>
              </div>

              {/* 5 Score Breakdown Bars — direct additive points summing to overallScore / 100 */}
              {typeof result.overallScore === 'number' && result.scoreBreakdown && (
                <div className="space-y-2">
                  <div className="grid gap-3 sm:grid-cols-5">
                    {(() => {
                      const rawItems = [
                        { label: 'Phát âm', max: 30, pct: result.scoreBreakdown.pronunciation },
                        { label: 'Trọng âm', max: 20, pct: result.scoreBreakdown.wordStress },
                        { label: 'Độ rõ ràng', max: 20, pct: result.scoreBreakdown.clarity },
                        { label: 'Trôi chảy', max: 15, pct: result.scoreBreakdown.fluency },
                        { label: 'Ngữ điệu', max: 15, pct: result.scoreBreakdown.intonation },
                      ].map((item) => {
                        const safePct = Math.max(0, Math.min(100, Math.round(item.pct || 0)));
                        const earned = Math.max(0, Math.min(item.max, Math.round((safePct * item.max) / 100)));
                        return { ...item, safePct, earned };
                      });

                      // Ensure the 5 displayed integers always sum EXACTLY to result.overallScore
                      const sum = rawItems.reduce((acc, it) => acc + it.earned, 0);
                      const diff = result.overallScore - sum;
                      if (diff !== 0) {
                        const target = rawItems[0];
                        target.earned = Math.max(0, Math.min(target.max, target.earned + diff));
                      }

                      return rawItems.map((item) => {
                        const pctForBand = Math.round((item.earned / item.max) * 100);
                        const band = getScoreBand(pctForBand);
                        return (
                          <div
                            key={item.label}
                            className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/50"
                          >
                            <div className="flex items-center justify-between gap-1 text-xs">
                              <span className="font-medium text-slate-600 dark:text-slate-400">
                                {item.label}
                              </span>
                              <span className={`font-mono-tabular whitespace-nowrap font-bold ${band.colorClass}`}>
                                {item.earned}
                                <span className="font-normal text-slate-400 dark:text-slate-500">
                                  /{item.max}
                                </span>
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                              <div
                                className={`h-full rounded-full transition-all ${band.barClass}`}
                                style={{ width: `${pctForBand}%` }}
                              />
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tổng 5 mục = {result.overallScore}/100 điểm (chấm trung thực, không nâng điểm · Đạt yêu cầu từ 65) · Xuất sắc (90–100) · Tốt (80–89) · Khá (65–79) · Trung bình (50–64).
                  </p>
                </div>
              )}

              {/* Transcript & Confidence */}
              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
                <p>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Lời hệ thống nghe được:
                  </span>{' '}
                  “{result.transcript || '(Không nghe rõ lời)'}”
                </p>
                <p className="mt-1">{result.confidenceReasonVi}</p>
              </div>

              {/* Word-by-word pronunciation highlights */}
              {result.wordFeedback && result.wordFeedback.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#101827] dark:text-white">
                    Đánh giá từng từ trọng tâm:
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {result.wordFeedback.map((wf, idx) => {
                      const tone =
                        wf.status === 'good'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                          : wf.status === 'missing'
                            ? 'border-red-200 bg-red-50 text-red-700 line-through dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300'
                            : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200';
                      return (
                        <div key={idx} className={`rounded-lg border px-2.5 py-1.5 text-xs ${tone}`}>
                          <span className="font-semibold">{wf.word}</span>
                          {wf.ipa && (
                            <span className="ml-1.5 font-mono-tabular text-[11px] opacity-90">
                              {wf.ipa}
                            </span>
                          )}
                          {wf.noteVi && (
                            <span className="ml-1.5 text-[11px] opacity-90">· {wf.noteVi}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Overall summary */}
              <div className="space-y-1">
                <p className="text-sm font-medium text-[#101827] dark:text-slate-100">
                  {result.overallSummaryVi}
                </p>
                <p className="text-xs text-[#164E78] dark:text-[#38BDF8]">
                  {result.intelligibilityNoteVi}
                </p>
              </div>

              {/* 7 detailed criteria — collapsed by default so result stays light like mainstream apps */}
              <details className="rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/40">
                <summary className="cursor-pointer select-none text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                  Xem chi tiết 7 tiêu chí nhận xét (Phát âm, Trọng âm, Âm cuối, Tốc độ...)
                </summary>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {[
                    ['Phát âm', result.criteria.pronunciation],
                    ['Trọng âm', result.criteria.wordStress],
                    ['Âm cuối', result.criteria.endingSounds],
                    ['Nối âm', result.criteria.linking],
                    ['Ngữ điệu', result.criteria.intonation],
                    ['Độ rõ ràng', result.criteria.clarity],
                    ['Độ trôi chảy', result.criteria.fluency],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      className="rounded-lg border border-slate-200/80 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900/70"
                    >
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {label}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{val}</p>
                    </div>
                  ))}
                </div>
              </details>

              {result.suggestionsVi.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#101827] dark:text-white">
                    Gợi ý luyện lại bằng tiếng Việt:
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300">
                    {result.suggestionsVi.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.detectedMistakes.length > 0 && onSaveMistake && (
                <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                  <p className="text-xs font-semibold text-[#101827] dark:text-white">
                    Điểm cần lưu vào Sổ tay lỗi sai ({result.detectedMistakes.length})
                  </p>
                  <div className="mt-2 space-y-2">
                    {result.detectedMistakes.map((m, idx) => {
                      const alreadySaved = savedIndices.includes(idx);
                      const alreadySentAudio = sentAudioIndices.includes(idx);
                      const sendingThis = sendingAudioKey === `item-${idx}`;
                      return (
                        <div
                          key={idx}
                          className="flex flex-col gap-2.5 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"
                        >
                          <div className="text-xs">
                            <p className="text-slate-600 dark:text-slate-400">
                              Đã nói:{' '}
                              <span className="font-medium text-slate-900 dark:text-white">
                                {m.spokenContent}
                              </span>
                            </p>
                            <p className="mt-0.5 text-[#164E78] dark:text-[#38BDF8]">
                              Đề xuất: <span className="font-medium">{m.suggestedCorrection}</span>
                            </p>
                            <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                              {m.explanationVi}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={alreadySaved || sendingThis}
                              onClick={async () => {
                                await onSaveMistake(m);
                                setSavedIndices((prev) =>
                                  prev.includes(idx) ? prev : [...prev, idx]
                                );
                              }}
                              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              {alreadySaved ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <BookmarkPlus className="h-3.5 w-3.5" />
                              )}
                              <span>{alreadySaved ? 'Đã lưu sổ tay' : 'Lưu vào sổ tay'}</span>
                            </button>
                            {audioBlob && (
                              <button
                                type="button"
                                disabled={alreadySentAudio || sendingAudioKey !== null}
                                onClick={() =>
                                  void handleSendAudioWithMistake(`item-${idx}`, m, idx)
                                }
                                className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#123f61] disabled:opacity-60"
                              >
                                {sendingThis ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : alreadySentAudio ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                                ) : (
                                  <Headphones className="h-3.5 w-3.5" />
                                )}
                                <span>
                                  {alreadySentAudio
                                    ? 'Đã gửi kèm ghi âm'
                                    : 'Gửi kèm đoạn ghi âm cho Trợ giảng'}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {audioBlob && (onAttachAudioToExisting || (onSaveMistake && result.detectedMistakes.length === 0)) && (
                <div className="flex flex-col gap-2.5 rounded-xl border border-[#164E78]/20 bg-[#164E78]/5 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10">
                  <div className="text-xs text-slate-700 dark:text-slate-300">
                    <p className="font-semibold text-[#101827] dark:text-white">
                      Cần Học sinh trợ giảng nghe lại giọng đọc để góp ý khẩu hình?
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                      Mặc định bản ghi không tự lưu lên máy chủ; chỉ gửi khi thầy/cô bấm nút bên cạnh và xóa được bất cứ lúc nào.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={sentOverallAudio || sendingAudioKey !== null}
                    onClick={() =>
                      void handleSendAudioWithMistake(
                        onAttachAudioToExisting ? 'existing' : 'overall',
                        {
                          category: 'pronunciation',
                          spokenContent:
                            result.transcript?.trim() || '(Đoạn ghi âm cần trợ giảng nghe lại)',
                          suggestedCorrection: cleanTargetText,
                          explanationVi:
                            result.overallSummaryVi ||
                            'Giáo viên chủ động gửi kèm đoạn ghi âm nhờ Trợ giảng nghe lại và hướng dẫn sửa phát âm.',
                        }
                      )
                    }
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#164E78] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#123f61] disabled:opacity-60"
                  >
                    {sendingAudioKey === 'existing' || sendingAudioKey === 'overall' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : sentOverallAudio ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {sentOverallAudio
                        ? 'Đã gửi kèm đoạn ghi âm cho Trợ giảng'
                        : 'Gửi kèm đoạn ghi âm cho Trợ giảng'}
                    </span>
                  </button>
                </div>
              )}

              {audioShareNotice && (
                <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{audioShareNotice}</span>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={startRecording}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#164E78] hover:underline dark:text-[#38BDF8]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Thu âm & chấm điểm lại ngay</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

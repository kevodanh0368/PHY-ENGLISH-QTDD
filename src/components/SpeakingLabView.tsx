import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Send,
  Square,
  StopCircle,
  UserCheck,
} from 'lucide-react';
import { fetchUserReadingMarks, saveUserReadingMarks } from '../lib/firestoreStore';
import { getLessonConfusablePairs } from '../lib/lessonTopicSync';
import { parseApiJson } from '../lib/apiClient';
import {
  blobToBase64,
  getPreferredAudioMimeType,
  PLAYBACK_SPEEDS,
  speakWithGeminiTTS,
} from '../lib/audioService';
import {
  InteractiveLessonReader,
  isDefaultSpeakableSentence,
} from './InteractiveLessonReader';
import { LESSON_REVIEW_SELECT_TAG, LessonReviewBadge } from './LessonReviewBadge';
import { MathFormula } from './MathFormula';
import { SentencePhonetics } from './SentencePhonetics';
import { SpeakButton } from './SpeakButton';
import { VoiceRecorderCard } from './VoiceRecorderCard';
import type { ActivityType, LessonPlan, MistakeCategory } from '../types/phyEnglish';

interface SpeakingLabViewProps {
  lessons: LessonPlan[];
  activeLesson: LessonPlan;
  initialZone?: LabZone;
  preferredSectionId?: string;
  voiceId: string;
  speed: number;
  recordingConsent: boolean;
  isAuthenticated?: boolean;
  currentUserId?: string;
  onSelectLesson: (lesson: LessonPlan) => void;
  onRequestSignIn?: () => void;
  onNotify?: (text: string, type?: 'info' | 'error') => void;
  onGrantConsent: () => void;
  onSaveMistake: (mistake: {
    category: MistakeCategory;
    spokenContent: string;
    suggestedCorrection: string;
    explanationVi: string;
  }) => Promise<void>;
  onLogPractice: (
    activityType: ActivityType,
    durationMinutes: number,
    itemsPracticed: number,
    summaryVi: string,
    score?: number
  ) => void;
}

export type LabZone =
  | 'lesson-sentences'
  | 'pronunciation'
  | 'terms'
  | 'formulas'
  | 'phrases'
  | 'student-qa'
  | 'simulate-class';

interface QAMessage {
  role: 'student' | 'teacher';
  text: string;
  translationVi?: string;
  hintsEn?: string[];
  evaluation?: {
    understoodQuestionVi: string;
    physicsAccuracyVi: string;
    terminologyVi: string;
    grammarClarityVi: string;
    reflexAndSuitabilityVi: string;
    modelAnswerEn: string;
    detectedMistakes: Array<{
      category: MistakeCategory;
      spokenContent: string;
      suggestedCorrection: string;
      explanationVi: string;
    }>;
  };
}

interface SimTurn {
  speaker: string;
  role: 'teacher' | 'student';
  text: string;
  translationVi?: string;
  feedbackVi?: string;
}

interface SimReport {
  summaryVi: string;
  strengthsVi: string[];
  areasToImproveVi: string[];
  recommendedNextDrillsVi: string[];
  detectedMistakes: Array<{
    category: MistakeCategory;
    spokenContent: string;
    suggestedCorrection: string;
    explanationVi: string;
  }>;
}

// Confusable terminology pairs are resolved dynamically per activeLesson via getLessonConfusablePairs()

// Split long paragraphs into short, bite-sized sentences (~6–14 words) just like popular speaking apps
function splitIntoPracticeChunks(text: string): string[] {
  const raw = text
    .replace(/([.!?])\s+/g, '$1§SPLIT§')
    .split('§SPLIT§')
    .map((s) => s.trim())
    .filter(Boolean);
  if (raw.length <= 1) return raw;
  const merged: string[] = [];
  for (const sentence of raw) {
    const words = sentence.split(/\s+/).length;
    if (
      merged.length > 0 &&
      words <= 4 &&
      merged[merged.length - 1].split(/\s+/).length + words <= 12
    ) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${sentence}`;
    } else {
      merged.push(sentence);
    }
  }
  return merged;
}

export function SpeakingLabView({
  lessons,
  activeLesson,
  initialZone,
  preferredSectionId,
  voiceId,
  speed,
  recordingConsent,
  isAuthenticated = false,
  currentUserId,
  onSelectLesson,
  onRequestSignIn,
  onNotify,
  onGrantConsent,
  onSaveMistake,
  onLogPractice,
}: SpeakingLabViewProps) {
  const [zone, setZone] = useState<LabZone>(initialZone || 'terms');

  useEffect(() => {
    if (initialZone) {
      setZone(initialZone);
    }
  }, [initialZone]);

  const findInitialBilingualSectionIdx = (
    sections: LessonPlan['bilingualSections'],
    preferId?: string
  ) => {
    if (preferId) {
      const matched = sections.findIndex((sec) => sec.id === preferId);
      if (matched >= 0) return matched;
    }
    const idx = sections.findIndex((sec) => {
      const enLines = sec.contentEn.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const viLines = sec.contentVi.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      return enLines.some((enLine, i) => isDefaultSpeakableSentence(enLine, viLines[i] || ''));
    });
    return idx >= 0 ? idx : 0;
  };

  // Selected indices & approachable defaults for non-specialist teachers
  const [selectedBilingualSecIdx, setSelectedBilingualSecIdx] = useState(() =>
    findInitialBilingualSectionIdx(activeLesson.bilingualSections || [], preferredSectionId)
  );

  // Per-lesson saved reading marks (localStorage + Firestore cloud sync when logged in)
  const marksStorageKey = `phy_english_lesson_reading_marks_v1::${activeLesson.id}`;
  const [addedMarks, setAddedMarks] = useState<string[]>([]);
  const [removedMarks, setRemovedMarks] = useState<string[]>([]);
  const [hasUnsavedMarks, setHasUnsavedMarks] = useState(false);
  const [savingMarks, setSavingMarks] = useState(false);
  const [marksSavedLabel, setMarksSavedLabel] = useState<string>('');
  const marksAutoSaveTimerRef = useRef<number | null>(null);
  const marksLatestRef = useRef<{ added: string[]; removed: string[] }>({
    added: [],
    removed: [],
  });

  useEffect(() => {
    if (marksAutoSaveTimerRef.current !== null) {
      window.clearTimeout(marksAutoSaveTimerRef.current);
      marksAutoSaveTimerRef.current = null;
    }
    let cancelled = false;
    let localAdded: string[] = [];
    let localRemoved: string[] = [];
    let localDirty = false;
    let hadLocal = false;

    try {
      const raw = localStorage.getItem(marksStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          added?: unknown;
          removed?: unknown;
          dirty?: unknown;
        };
        localAdded = Array.isArray(parsed.added)
          ? parsed.added.filter((v): v is string => typeof v === 'string')
          : [];
        localRemoved = Array.isArray(parsed.removed)
          ? parsed.removed.filter((v): v is string => typeof v === 'string')
          : [];
        localDirty = parsed.dirty === true;
        hadLocal = true;
      }
    } catch {
      // ignore storage errors
    }

    marksLatestRef.current = { added: localAdded, removed: localRemoved };
    setAddedMarks(localAdded);
    setRemovedMarks(localRemoved);
    setHasUnsavedMarks(localDirty);
    setMarksSavedLabel(
      hadLocal && !localDirty
        ? isAuthenticated
          ? 'Đã lưu trên tài khoản'
          : 'Đã lưu trên máy này'
        : ''
    );

    if (isAuthenticated && currentUserId) {
      fetchUserReadingMarks(currentUserId, activeLesson.id)
        .then((remote) => {
          if (cancelled) return;
          if (remote && !localDirty) {
            marksLatestRef.current = { added: remote.added, removed: remote.removed };
            setAddedMarks(remote.added);
            setRemovedMarks(remote.removed);
            setHasUnsavedMarks(false);
            setMarksSavedLabel('Đã đồng bộ tài khoản');
            try {
              localStorage.setItem(
                marksStorageKey,
                JSON.stringify({
                  added: remote.added,
                  removed: remote.removed,
                  dirty: false,
                })
              );
            } catch {
              // ignore
            }
          }
        })
        .catch(() => {
          // Keep local marks cleanly if offline
        });
    }

    return () => {
      cancelled = true;
    };
  }, [activeLesson.id, marksStorageKey, isAuthenticated, currentUserId]);

  useEffect(() => {
    return () => {
      if (marksAutoSaveTimerRef.current !== null) {
        window.clearTimeout(marksAutoSaveTimerRef.current);
      }
    };
  }, []);

  const persistReadingMarksToCloud = async (
    nextAdded: string[],
    nextRemoved: string[],
    showConfirmToast: boolean
  ) => {
    if (marksAutoSaveTimerRef.current !== null) {
      window.clearTimeout(marksAutoSaveTimerRef.current);
      marksAutoSaveTimerRef.current = null;
    }
    setSavingMarks(true);
    try {
      try {
        localStorage.setItem(
          marksStorageKey,
          JSON.stringify({ added: nextAdded, removed: nextRemoved, dirty: false })
        );
      } catch {
        // ignore
      }

      if (isAuthenticated && currentUserId) {
        await saveUserReadingMarks(currentUserId, activeLesson.id, nextAdded, nextRemoved);
        setHasUnsavedMarks(false);
        setMarksSavedLabel('Đã lưu trên tài khoản');
        if (showConfirmToast) {
          onNotify?.(
            'Đã lưu danh sách câu cần đọc lên tài khoản. Lần sau mở lại (kể cả trên máy khác) hệ thống sẽ tự giữ nguyên!'
          );
        }
      } else {
        setHasUnsavedMarks(false);
        setMarksSavedLabel('Đã lưu trên máy này');
        if (showConfirmToast) {
          onNotify?.(
            'Đã lưu danh sách câu cần đọc trên trình duyệt này cho lần sau. Đăng nhập Google nếu muốn đồng bộ sang máy khác.'
          );
        }
      }
    } catch (err) {
      if (showConfirmToast) {
        onNotify?.(
          err instanceof Error
            ? `Đã lưu tạm trên máy, nhưng chưa đồng bộ đám mây: ${err.message}`
            : 'Đã lưu tạm trên trình duyệt này.',
          'error'
        );
      }
    } finally {
      setSavingMarks(false);
    }
  };

  const handleUpdateReadingMarks = (nextAdded: string[], nextRemoved: string[]) => {
    marksLatestRef.current = { added: nextAdded, removed: nextRemoved };
    setAddedMarks(nextAdded);
    setRemovedMarks(nextRemoved);
    setHasUnsavedMarks(true);
    setMarksSavedLabel('');

    try {
      localStorage.setItem(
        marksStorageKey,
        JSON.stringify({
          added: nextAdded,
          removed: nextRemoved,
          dirty: isAuthenticated,
        })
      );
    } catch {
      // ignore
    }

    if (marksAutoSaveTimerRef.current !== null) {
      window.clearTimeout(marksAutoSaveTimerRef.current);
      marksAutoSaveTimerRef.current = null;
    }

    // Auto-sync gently to Firestore after 2s idle when logged in so teachers never lose picks even if they forget to click Save
    if (isAuthenticated && currentUserId) {
      marksAutoSaveTimerRef.current = window.setTimeout(() => {
        marksAutoSaveTimerRef.current = null;
        void persistReadingMarksToCloud(
          marksLatestRef.current.added,
          marksLatestRef.current.removed,
          false
        );
      }, 2000);
    }
  };

  const handleManualSaveMarks = async () => {
    await persistReadingMarksToCloud(
      marksLatestRef.current.added,
      marksLatestRef.current.removed,
      true
    );
  };

  const [selectedScriptIdx, setSelectedScriptIdx] = useState(0);
  const [scriptChunkIdx, setScriptChunkIdx] = useState<number>(0); // 0..n-1 = short sentence, -1 = full paragraph
  const [selectedTermIdx, setSelectedTermIdx] = useState(0);
  const [termPracticeMode, setTermPracticeMode] = useState<'term' | 'example'>('term');
  const [selectedFormulaIdx, setSelectedFormulaIdx] = useState(0);
  const [formulaPracticeMode, setFormulaPracticeMode] = useState<'math' | 'meaning' | 'both'>('math');
  const [selectedPhraseIdx, setSelectedPhraseIdx] = useState(0);
  const [shadowSpeed, setShadowSpeed] = useState<number>(speed);

  useEffect(() => {
    setShadowSpeed(speed);
  }, [speed]);

  // Zone 9: Student Unexpected Q&A (relaxed defaults: struggling/basic, no countdown pressure)
  const [qaPersona, setQaPersona] = useState<
    'struggling' | 'average' | 'advanced' | 'critical' | 'strong_english'
  >('struggling');
  const [qaDifficulty, setQaDifficulty] = useState<'basic' | 'intermediate' | 'advanced'>('basic');
  const [qaTimerEnabled, setQaTimerEnabled] = useState(false);
  const [qaCountdown, setQaCountdown] = useState(60);
  const [qaMessages, setQaMessages] = useState<QAMessage[]>([]);
  const [qaInput, setQaInput] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaError, setQaError] = useState<string | null>(null);
  const [showTranslationIndices, setShowTranslationIndices] = useState<number[]>([]);
  const [qaRecording, setQaRecording] = useState(false);
  const qaRecorderRef = useRef<MediaRecorder | null>(null);
  const qaChunksRef = useRef<Blob[]>([]);

  // Zone 10: Simulated Teaching with AI (5-min approachable default)
  const [simDuration, setSimDuration] = useState<5 | 10 | 15 | 45>(5);
  const [simFeedbackTiming, setSimFeedbackTiming] = useState<
    'immediate' | 'per_section' | 'end_only'
  >('per_section');
  const [simActive, setSimActive] = useState(false);
  const [simSecondsLeft, setSimSecondsLeft] = useState(300);
  const [simTurns, setSimTurns] = useState<SimTurn[]>([]);
  const [simInput, setSimInput] = useState('');
  const [simLoading, setSimLoading] = useState(false);
  const [simReport, setSimReport] = useState<SimReport | null>(null);
  const [simError, setSimError] = useState<string | null>(null);
  const [simRecording, setSimRecording] = useState(false);
  const simRecorderRef = useRef<MediaRecorder | null>(null);
  const simChunksRef = useRef<Blob[]>([]);

  // Reset ALL zone states cleanly when activeLesson changes so no previous-lesson content bleeds over
  useEffect(() => {
    setSelectedBilingualSecIdx(
      findInitialBilingualSectionIdx(activeLesson.bilingualSections || [], preferredSectionId)
    );
    setSelectedScriptIdx(0);
    setScriptChunkIdx(0);
    setSelectedTermIdx(0);
    setSelectedFormulaIdx(0);
    setSelectedPhraseIdx(0);
    setQaMessages([]);
    setQaInput('');
    setQaError(null);
    setShowTranslationIndices([]);
    setSimActive(false);
    setSimTurns([]);
    setSimInput('');
    setSimReport(null);
    setSimError(null);
  }, [activeLesson.id, preferredSectionId]);

  // Reset short sentence selection when switching script paragraph
  useEffect(() => {
    setScriptChunkIdx(0);
  }, [selectedScriptIdx]);

  // QA countdown timer
  useEffect(() => {
    if (!qaTimerEnabled || qaMessages.length === 0 || qaLoading) return;
    const last = qaMessages[qaMessages.length - 1];
    if (last.role !== 'student') return;
    const id = window.setInterval(() => {
      setQaCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [qaTimerEnabled, qaMessages, qaLoading]);

  // Simulation countdown timer
  useEffect(() => {
    if (!simActive) return;
    const id = window.setInterval(() => {
      setSimSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [simActive]);

  const scriptLines = activeLesson.teachingScript.length
    ? activeLesson.teachingScript
    : [
        {
          id: 'default-scr',
          stage: 'Mở bài',
          vietnameseCue: 'Giới thiệu bài học',
          englishSpeech: `Good morning, class. Today we will study ${activeLesson.title}.`,
          deliveryTipVi: 'Nói chậm rãi, rõ ràng.',
        },
      ];
  const currentScript = scriptLines[Math.min(selectedScriptIdx, scriptLines.length - 1)];

  const terms = activeLesson.terms;
  const currentTerm = terms[Math.min(selectedTermIdx, Math.max(0, terms.length - 1))];

  const formulas = activeLesson.formulas;
  const currentFormula = formulas[Math.min(selectedFormulaIdx, Math.max(0, formulas.length - 1))];

  const bilingualSections = activeLesson.bilingualSections;
  const currentBilingualSection =
    bilingualSections[Math.min(selectedBilingualSecIdx, Math.max(0, bilingualSections.length - 1))];

  const phrases = activeLesson.classroomPhrases;
  const currentPhrase = phrases[Math.min(selectedPhraseIdx, Math.max(0, phrases.length - 1))];

  const confusablePairs = getLessonConfusablePairs(activeLesson);

  const lessonSummaryText = activeLesson.bilingualSections
    .map((s) => `${s.headingVi}: ${s.contentVi}`)
    .join('\n')
    .slice(0, 2600);

  // Zone 9 handlers
  const startStudentQA = async () => {
    setQaError(null);
    setQaLoading(true);
    setQaMessages([]);
    setShowTranslationIndices([]);
    try {
      const res = await fetch('/api/ai/student-qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonTitle: activeLesson.title,
          lessonSummary: lessonSummaryText,
          studentPersona: qaPersona,
          difficulty: qaDifficulty,
          history: [],
        }),
      });
      const data = await parseApiJson<{
        nextStudentQuestionEn?: string;
        nextStudentQuestionVi?: string;
        hintsEn?: string[];
      }>(res, 'Không thể khởi tạo câu hỏi từ học sinh AI.');
      if (!data.nextStudentQuestionEn) {
        throw new Error('Không thể khởi tạo câu hỏi từ học sinh AI.');
      }
      setQaMessages([
        {
          role: 'student',
          text: data.nextStudentQuestionEn,
          translationVi: data.nextStudentQuestionVi,
          hintsEn: data.hintsEn,
        },
      ]);
      setQaCountdown(60);
      // Automatically read student question aloud with distinct student voice
      speakWithGeminiTTS({
        text: data.nextStudentQuestionEn,
        voiceId,
        speed,
        studentPersona: qaPersona,
      }).catch(() => {});
    } catch (err) {
      setQaError(err instanceof Error ? err.message : 'Lỗi kết nối phòng hỏi đáp.');
    } finally {
      setQaLoading(false);
    }
  };

  const submitTeacherQAReply = async (payload: {
    text?: string;
    audioBase64?: string;
    audioMime?: string;
  }) => {
    setQaError(null);
    setQaLoading(true);
    const responseSeconds = qaTimerEnabled ? Math.max(1, 60 - qaCountdown) : undefined;
    try {
      const historyPayload = qaMessages.map((m) => ({ role: m.role, text: m.text }));
      const res = await fetch('/api/ai/student-qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonTitle: activeLesson.title,
          lessonSummary: lessonSummaryText,
          studentPersona: qaPersona,
          difficulty: qaDifficulty,
          history: historyPayload,
          teacherReplyText: payload.text,
          teacherAudioBase64: payload.audioBase64,
          teacherAudioMime: payload.audioMime,
          responseSeconds,
        }),
      });
      const data = await parseApiJson<{
        teacherTranscript?: string;
        nextStudentQuestionEn?: string;
        nextStudentQuestionVi?: string;
        hintsEn?: string[];
        evaluation?: QAMessage['evaluation'];
      }>(res, 'Không nhận được phản hồi đánh giá từ AI.');
      if (!data.nextStudentQuestionEn) {
        throw new Error('Không nhận được phản hồi đánh giá từ AI.');
      }

      const teacherShownText = payload.text || data.teacherTranscript || '(Trả lời bằng giọng nói)';
      setQaMessages((prev) => [
        ...prev,
        {
          role: 'teacher',
          text: teacherShownText,
          evaluation: data.evaluation,
        },
        {
          role: 'student',
          text: data.nextStudentQuestionEn!,
          translationVi: data.nextStudentQuestionVi,
          hintsEn: data.hintsEn,
        },
      ]);
      setQaInput('');
      setQaCountdown(60);
      onLogPractice('student_qa', 2, 1, `Luyện phản xạ hỏi đáp bài ${activeLesson.title}`);

      speakWithGeminiTTS({
        text: data.nextStudentQuestionEn,
        voiceId,
        speed,
        studentPersona: qaPersona,
      }).catch(() => {});
    } catch (err) {
      setQaError(err instanceof Error ? err.message : 'Lỗi gửi câu trả lời.');
    } finally {
      setQaLoading(false);
    }
  };

  const toggleQaVoiceReply = async () => {
    if (!recordingConsent) {
      onGrantConsent();
      return;
    }
    if (qaRecording && qaRecorderRef.current) {
      qaRecorderRef.current.stop();
      setQaRecording(false);
      return;
    }
    setQaError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getPreferredAudioMimeType();
      const rec = new MediaRecorder(stream, { mimeType });
      qaRecorderRef.current = rec;
      qaChunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) qaChunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(qaChunksRef.current, { type: mimeType });
        const base64 = await blobToBase64(blob);
        await submitTeacherQAReply({ audioBase64: base64, audioMime: mimeType });
      };
      rec.start();
      setQaRecording(true);
    } catch (err) {
      setQaError(err instanceof Error ? err.message : 'Không thể mở micro.');
    }
  };

  // Zone 10 handlers
  const startSimulation = () => {
    setSimError(null);
    setSimReport(null);
    setSimTurns([
      {
        speaker: 'Lớp học mô phỏng',
        role: 'student',
        text: `Good morning, Teacher! We are ready for "${activeLesson.title}". Please begin whenever you are ready.`,
        translationVi: 'Chào cô/thầy! Lớp em đã sẵn sàng cho bài học. Cô/thầy có thể bắt đầu giảng ạ.',
      },
    ]);
    setSimSecondsLeft(simDuration * 60);
    setSimActive(true);
  };

  const sendSimSegment = async (payload: {
    text?: string;
    audioBase64?: string;
    audioMime?: string;
  }) => {
    setSimError(null);
    setSimLoading(true);
    try {
      const res = await fetch('/api/ai/simulate-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'turn',
          lessonTitle: activeLesson.title,
          lessonSummary: lessonSummaryText,
          durationMinutes: simDuration,
          feedbackTiming: simFeedbackTiming,
          transcriptHistory: simTurns.map((t) => ({ speaker: t.speaker, text: t.text })),
          teacherSegmentText: payload.text,
          teacherAudioBase64: payload.audioBase64,
          teacherAudioMime: payload.audioMime,
        }),
      });
      const data = await parseApiJson<{
        teacherTranscript?: string;
        studentName?: string;
        studentPersona?: string;
        studentReactionEn?: string;
        studentReactionVi?: string;
        instantFeedbackVi?: string;
      }>(res, 'Không nhận được phản hồi lớp học mô phỏng.');
      if (!data.studentReactionEn) {
        throw new Error('Không nhận được phản hồi lớp học mô phỏng.');
      }

      setSimTurns((prev) => [
        ...prev,
        {
          speaker: 'Giáo viên',
          role: 'teacher',
          text: payload.text || data.teacherTranscript || '(Lời giảng bằng giọng nói)',
          feedbackVi: data.instantFeedbackVi || undefined,
        },
        {
          speaker: data.studentName || 'Học sinh',
          role: 'student',
          text: data.studentReactionEn!,
          translationVi: data.studentReactionVi,
        },
      ]);
      setSimInput('');
      speakWithGeminiTTS({
        text: data.studentReactionEn,
        voiceId,
        speed,
        studentPersona: data.studentPersona || 'average',
      }).catch(() => {});
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Lỗi kết nối buổi tập giảng.');
    } finally {
      setSimLoading(false);
    }
  };

  const toggleSimVoice = async () => {
    if (!recordingConsent) {
      onGrantConsent();
      return;
    }
    if (simRecording && simRecorderRef.current) {
      simRecorderRef.current.stop();
      setSimRecording(false);
      return;
    }
    setSimError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = getPreferredAudioMimeType();
      const rec = new MediaRecorder(stream, { mimeType });
      simRecorderRef.current = rec;
      simChunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) simChunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(simChunksRef.current, { type: mimeType });
        const base64 = await blobToBase64(blob);
        await sendSimSegment({ audioBase64: base64, audioMime: mimeType });
      };
      rec.start();
      setSimRecording(true);
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Không thể mở micro.');
    }
  };

  const finishSimulation = async () => {
    setSimActive(false);
    setSimLoading(true);
    setSimError(null);
    try {
      const res = await fetch('/api/ai/simulate-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'finish',
          lessonTitle: activeLesson.title,
          durationMinutes: simDuration,
          transcriptHistory: simTurns.map((t) => ({ speaker: t.speaker, text: t.text })),
        }),
      });
      const data = await parseApiJson<SimReport>(
        res,
        'Không tạo được báo cáo tập giảng.'
      );
      setSimReport(data);
      const elapsedMins = Math.max(1, Math.round((simDuration * 60 - simSecondsLeft) / 60) || 1);
      onLogPractice(
        'simulation',
        elapsedMins,
        simTurns.filter((t) => t.role === 'teacher').length,
        `Tập giảng mô phỏng bài ${activeLesson.title}`
      );
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Lỗi tạo báo cáo.');
    } finally {
      setSimLoading(false);
    }
  };

  const primaryZones: Array<{
    step: number;
    id: 'foundation' | 'classroom' | 'qa-reflex' | 'lesson-reading' | 'ai-simulation';
    title: string;
    durationLabel: string;
    goalVi: string;
    subZones: Array<{ id: LabZone; label: string }>;
  }> = [
    {
      step: 1,
      id: 'foundation',
      title: 'Từ khóa & Công thức',
      durationLabel: '~5 phút',
      goalVi: 'Chuẩn hóa thuật ngữ trọng tâm, cặp từ dễ nhầm & đọc công thức 2 lớp (kèm chấm phát âm AI ngay tại chỗ).',
      subZones: [
        { id: 'terms', label: '1a. Thuật ngữ & Cặp từ dễ nhầm' },
        { id: 'formulas', label: '1b. Đọc công thức 2 lớp & Đơn vị SI' },
      ],
    },
    {
      step: 2,
      id: 'classroom',
      title: 'Điều hành lớp học',
      durationLabel: '~3 phút',
      goalVi: 'Làm chủ nhịp tiết học với các câu khẩu lệnh ngắn gọn, dùng lặp lại ở mọi tiết dạy.',
      subZones: [{ id: 'phrases', label: '2. Câu giao tiếp & Khẩu lệnh đứng lớp' }],
    },
    {
      step: 3,
      id: 'qa-reflex',
      title: 'Phản xạ Hỏi – Đáp',
      durationLabel: '~5 phút',
      goalVi: 'Xóa nỗi sợ đứng hình khi học sinh bất ngờ giơ tay đặt câu hỏi ngoài kịch bản soạn sẵn.',
      subZones: [{ id: 'student-qa', label: '3. Học sinh AI hỏi bất ngờ' }],
    },
    {
      step: 4,
      id: 'lesson-reading',
      title: 'Luyện đọc giáo án',
      durationLabel: '~7 phút',
      goalVi: 'Luyện phát âm từng câu giáo án song ngữ 2 cột và lời dẫn đứng lớp (kèm chỉnh tốc độ chậm & đọc theo cụm nói đuổi).',
      subZones: [
        { id: 'lesson-sentences', label: '4a. Phát âm từng câu giáo án 2 cột' },
        { id: 'pronunciation', label: '4b. Lời dẫn đứng lớp & Nói đuổi' },
      ],
    },
    {
      step: 5,
      id: 'ai-simulation',
      title: 'Tập giảng giả lập với AI',
      durationLabel: '~5–10 phút',
      goalVi: 'Đứng lớp mô phỏng toàn bài trước lớp học ảo AI theo thời lượng 5–45 phút và nhận báo cáo phản hồi sư phạm.',
      subZones: [{ id: 'simulate-class', label: '5. Tập giảng giả lập với AI' }],
    },
  ];

  const activePrimaryIndex = Math.max(
    0,
    primaryZones.findIndex((pz) => pz.subZones.some((sz) => sz.id === zone))
  );
  const activePrimaryZone = primaryZones[activePrimaryIndex];
  const nextPrimaryZone =
    activePrimaryIndex < primaryZones.length - 1 ? primaryZones[activePrimaryIndex + 1] : null;

  return (
    <div className="space-y-6">
      {/* Header & Lesson Selector */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold text-[#101827] dark:text-white">
            Phòng luyện phản xạ – Lộ trình 5 khu vực khép kín
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Đi trọn 5 bước (~20–25 phút/bài) trích trực tiếp từ giáo án thầy/cô đang chuẩn bị. Nghe mẫu & chấm phát âm AI tích hợp sẵn trong từng khu.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 lg:items-end">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Bài đang luyện:</span>
            <select
              value={activeLesson.id}
              onChange={(e) => {
                const found = lessons.find((l) => l.id === e.target.value);
                if (found) onSelectLesson(found);
              }}
              className="min-h-[40px] max-w-xs rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {LESSON_REVIEW_SELECT_TAG[l.reviewStatus]} Vật lí {l.grade} – {l.title} {l.isDemo ? '(Ví dụ)' : ''}
                </option>
              ))}
            </select>
          </div>
          <LessonReviewBadge lesson={activeLesson} variant="compact" />
        </div>
      </div>

      {/* 5-Zone Closed-Loop Pedagogical Stepper */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {primaryZones.map((pz) => {
            const isActive = pz.id === activePrimaryZone.id;
            return (
              <button
                key={pz.id}
                type="button"
                onClick={() => {
                  if (!isActive) setZone(pz.subZones[0].id);
                }}
                className={`flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                  isActive
                    ? 'border-[#164E78] bg-[#164E78] text-white shadow-sm dark:border-[#38BDF8] dark:bg-[#164E78]'
                    : 'border-slate-200 bg-white text-[#101827] hover:border-[#164E78]/40 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-200 dark:hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#164E78]/10 text-[#164E78] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]'
                    }`}
                  >
                    {pz.step}
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      isActive ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {pz.durationLabel}
                  </span>
                </div>
                <p className="mt-2 text-xs font-semibold leading-snug">{pz.title}</p>
                {pz.subZones.length > 1 && (
                  <p
                    className={`mt-1 text-[11px] ${
                      isActive ? 'text-sky-100/90' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {pz.subZones.length} nội dung luyện
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Zone Goal Bar + Contextual Sub-Tabs */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#111827]">
          <div className="space-y-2">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              <strong className="text-[#164E78] dark:text-[#38BDF8]">
                Khu {activePrimaryZone.step} – {activePrimaryZone.title}:
              </strong>{' '}
              {activePrimaryZone.goalVi}
            </p>
            {activePrimaryZone.subZones.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {activePrimaryZone.subZones.map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => setZone(sz.id)}
                    className={`min-h-[34px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      zone === sz.id
                        ? 'bg-[#164E78] text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          {nextPrimaryZone && (
            <button
              type="button"
              onClick={() => setZone(nextPrimaryZone.subZones[0].id)}
              className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-lg border border-[#164E78]/25 bg-[#164E78]/[0.06] px-3 py-1.5 text-xs font-semibold text-[#164E78] transition-colors hover:bg-[#164E78]/12 dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
            >
              Khu {nextPrimaryZone.step}: {nextPrimaryZone.title} →
            </button>
          )}
        </div>
      </div>

      {/* ZONE 4A: SENTENCE-BY-SENTENCE PRONUNCIATION FROM 2-COLUMN BILINGUAL LESSON PLAN */}
      {zone === 'lesson-sentences' && currentBilingualSection && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
          {/* Compact 1-line Section Switcher Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0 font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                Mục {selectedBilingualSecIdx + 1}/{bilingualSections.length}
              </span>
              <select
                aria-label="Chọn mục giáo án 2 cột để luyện phát âm từng câu"
                value={selectedBilingualSecIdx}
                onChange={(e) => setSelectedBilingualSecIdx(Number(e.target.value))}
                className="min-h-[38px] min-w-0 flex-1 max-w-lg rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {bilingualSections.map((sec, idx) => (
                  <option key={sec.id} value={idx}>
                    {idx + 1}. {sec.headingVi}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={selectedBilingualSecIdx <= 0}
                onClick={() => setSelectedBilingualSecIdx((prev) => Math.max(0, prev - 1))}
                className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                ← Mục trước
              </button>
              <button
                type="button"
                disabled={selectedBilingualSecIdx >= bilingualSections.length - 1}
                onClick={() =>
                  setSelectedBilingualSecIdx((prev) =>
                    Math.min(bilingualSections.length - 1, prev + 1)
                  )
                }
                className="inline-flex min-h-[36px] items-center rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#123f61] disabled:opacity-40"
              >
                Mục tiếp →
              </button>
            </div>
          </div>

          <p className="rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
            Hệ thống tự gắn <strong>biểu tượng loa</strong> cho <strong>câu hỏi & câu giảng bài</strong> (ẩn ở đề mục và câu dẫn hoạt động cho gọn mắt). Thầy/cô bấm vào câu bất kỳ để tự thêm/bỏ câu cần đọc, sau đó bấm <strong>Lưu câu đã chọn</strong> để lần sau mở lại vẫn giữ nguyên. Mọi chỉnh sửa ở mục <em>Giáo án của tôi</em> cũng tự động cập nhật sang đây.
          </p>

          <InteractiveLessonReader
            key={`${activeLesson.id}-${currentBilingualSection.id}`}
            lessonId={activeLesson.id}
            mode="practice"
            sectionId={currentBilingualSection.id}
            headingVi={currentBilingualSection.headingVi}
            headingEn={currentBilingualSection.headingEn}
            lessonTitle={activeLesson.title}
            contentVi={currentBilingualSection.contentVi}
            contentEn={currentBilingualSection.contentEn}
            voiceId={voiceId}
            speed={speed}
            recordingConsent={recordingConsent}
            isAuthenticated={isAuthenticated}
            addedMarks={addedMarks}
            removedMarks={removedMarks}
            hasUnsavedMarks={hasUnsavedMarks}
            savingMarks={savingMarks}
            marksSavedLabel={marksSavedLabel}
            onUpdateMarks={handleUpdateReadingMarks}
            onSaveMarks={handleManualSaveMarks}
            onRequestSignIn={onRequestSignIn}
            onGrantConsent={onGrantConsent}
            onSaveMistake={onSaveMistake}
            onPracticeLogged={(score) =>
              onLogPractice(
                'pronunciation',
                1,
                1,
                `Luyện từng câu giáo án: ${currentBilingualSection.headingVi}`,
                score
              )
            }
          />
        </div>
      )}

      {/* ZONE 4B: CLASSROOM DELIVERY SCRIPT & SHADOWING (Merged & compact 1-line switcher) */}
      {zone === 'pronunciation' && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
          {/* Compact 1-line Script Stage Switcher Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0 font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                Đoạn {selectedScriptIdx + 1}/{scriptLines.length}
              </span>
              <select
                aria-label="Chọn đoạn lời dẫn đứng lớp"
                value={selectedScriptIdx}
                onChange={(e) => setSelectedScriptIdx(Number(e.target.value))}
                className="min-h-[38px] min-w-0 flex-1 max-w-md rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {scriptLines.map((s, idx) => (
                  <option key={s.id} value={idx}>
                    {idx + 1}. {s.stage} — {s.englishSpeech.slice(0, 56)}
                    {s.englishSpeech.length > 56 ? '…' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={selectedScriptIdx <= 0}
                onClick={() => setSelectedScriptIdx((prev) => Math.max(0, prev - 1))}
                className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                ← Đoạn trước
              </button>
              <button
                type="button"
                disabled={selectedScriptIdx >= scriptLines.length - 1}
                onClick={() =>
                  setSelectedScriptIdx((prev) => Math.min(scriptLines.length - 1, prev + 1))
                }
                className="inline-flex min-h-[36px] items-center rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#123f61] disabled:opacity-40"
              >
                Đoạn tiếp →
              </button>
            </div>
          </div>

          {(() => {
            const chunks = splitIntoPracticeChunks(currentScript.englishSpeech);
            const hasMultipleChunks = chunks.length > 1;
            const safeChunkIdx =
              scriptChunkIdx >= 0 && scriptChunkIdx < chunks.length ? scriptChunkIdx : -1;
            const activeSpeechText =
              hasMultipleChunks && safeChunkIdx >= 0
                ? chunks[safeChunkIdx]
                : currentScript.englishSpeech;
            const shadowPhrases = activeSpeechText
              .split(/[,.;]/)
              .map((c) => c.trim())
              .filter((c) => c.length > 4);

            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                    Giai đoạn: {currentScript.stage}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-slate-500">Tốc độ nói đuổi:</span>
                    {PLAYBACK_SPEEDS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setShadowSpeed(s)}
                        className={`min-h-[32px] rounded-md px-2 py-1 font-mono-tabular text-xs font-medium ${
                          shadowSpeed === s
                            ? 'bg-[#164E78] text-white'
                            : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {s.toString().replace('.', ',')}×
                      </button>
                    ))}
                  </div>
                </div>

                {hasMultipleChunks && (
                  <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-50 p-2 dark:bg-slate-900/60">
                    <span className="px-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Luyện từng câu ngắn cho nhẹ:
                    </span>
                    {chunks.map((_, cIdx) => (
                      <button
                        key={cIdx}
                        type="button"
                        onClick={() => setScriptChunkIdx(cIdx)}
                        className={`min-h-[30px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                          safeChunkIdx === cIdx
                            ? 'bg-[#164E78] text-white'
                            : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        Câu {cIdx + 1}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setScriptChunkIdx(-1)}
                      className={`min-h-[30px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                        safeChunkIdx === -1
                          ? 'bg-[#101827] text-white dark:bg-[#38BDF8] dark:text-[#101827]'
                          : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      Đọc cả đoạn
                    </button>
                  </div>
                )}

                <div className="space-y-3 rounded-xl bg-slate-50 p-4 sm:p-5 dark:bg-slate-900/70">
                  <p className="text-lg font-medium leading-relaxed text-[#101827] dark:text-white">
                    “{activeSpeechText}”
                  </p>
                  <SentencePhonetics
                    text={activeSpeechText}
                    ipa={safeChunkIdx === -1 || !hasMultipleChunks ? currentScript.ipa : undefined}
                  />
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <SpeakButton
                      text={activeSpeechText}
                      voiceId={voiceId}
                      speed={shadowSpeed}
                      label="Đọc mẫu cả câu"
                      size="md"
                    />
                    {shadowPhrases.length > 1 &&
                      shadowPhrases.map((chunk, cIdx) => (
                        <SpeakButton
                          key={cIdx}
                          text={chunk}
                          voiceId={voiceId}
                          speed={Math.min(shadowSpeed, 0.75)}
                          label={`Đọc cụm ${cIdx + 1}`}
                        />
                      ))}
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Gợi ý tiếng Việt: {currentScript.vietnameseCue} · {currentScript.deliveryTipVi}
                </p>
                <VoiceRecorderCard
                  targetText={activeSpeechText}
                  contextType="Luyện lời dẫn đứng lớp & nói đuổi (Shadowing)"
                  physicsTopic={activeLesson.title}
                  voiceId={voiceId}
                  speed={shadowSpeed}
                  recordingConsent={recordingConsent}
                  onGrantConsent={onGrantConsent}
                  onSaveMistake={onSaveMistake}
                  onEvaluationComplete={(res) =>
                    onLogPractice(
                      'pronunciation',
                      2,
                      1,
                      `Luyện lời dẫn & nói đuổi: ${currentScript.stage}`,
                      res.overallScore ?? undefined
                    )
                  }
                />
              </>
            );
          })()}
        </div>
      )}

      {/* ZONE 2: PHYSICS TERMS (Direct practice view without bulky top list) */}
      {zone === 'terms' && currentTerm && (
        <div className="space-y-6">
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
            {/* Compact 1-line Term Switcher Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="shrink-0 font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                  Từ {selectedTermIdx + 1}/{terms.length}
                </span>
                <select
                  aria-label="Chọn thuật ngữ luyện tập"
                  value={selectedTermIdx}
                  onChange={(e) => setSelectedTermIdx(Number(e.target.value))}
                  className="min-h-[38px] min-w-0 flex-1 max-w-md rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {terms.map((t, idx) => (
                    <option key={t.id} value={idx}>
                      {idx + 1}. {t.termEn} — {t.meaningVi}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={selectedTermIdx <= 0}
                  onClick={() => setSelectedTermIdx((prev) => Math.max(0, prev - 1))}
                  className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  ← Từ trước
                </button>
                <button
                  type="button"
                  disabled={selectedTermIdx >= terms.length - 1}
                  onClick={() =>
                    setSelectedTermIdx((prev) => Math.min(terms.length - 1, prev + 1))
                  }
                  className="inline-flex min-h-[36px] items-center rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#123f61] disabled:opacity-40"
                >
                  Từ tiếp →
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-[#101827] dark:text-white">
                  {currentTerm.termEn}
                </h2>
                <p className="mt-1 font-mono-tabular text-sm text-[#164E78] dark:text-[#38BDF8]">
                  {currentTerm.ipa} · {currentTerm.meaningVi}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <SpeakButton text={currentTerm.termEn} voiceId={voiceId} speed={speed} label="Đọc mẫu từ" size="md" />
                <SpeakButton text={currentTerm.exampleEn} voiceId={voiceId} speed={speed} label="Đọc mẫu ví dụ" />
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <p className="text-slate-800 dark:text-slate-200">
                <span className="font-semibold">Định nghĩa tiếng Anh:</span> {currentTerm.definitionEn}
              </p>
              <p className="text-slate-700 dark:text-slate-300">
                <span className="font-semibold">Ví dụ trong bài học:</span> “{currentTerm.exampleEn}”
              </p>
              <SentencePhonetics text={currentTerm.exampleEn} />
              <p className="text-slate-700 dark:text-slate-300">
                <span className="font-semibold">Hướng dẫn phát âm:</span> {currentTerm.pronunciationGuideVi}
              </p>
              {currentTerm.confusableNoteVi && (
                <p className="text-amber-700 dark:text-amber-400">
                  <span className="font-semibold">Phân biệt dễ nhầm:</span> {currentTerm.confusableNoteVi}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Chọn mức luyện nói:</span>
              <button
                type="button"
                onClick={() => setTermPracticeMode('term')}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium ${
                  termPracticeMode === 'term'
                    ? 'bg-[#164E78] text-white'
                    : 'border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Chỉ đọc thuật ngữ (Khuyên dùng)
              </button>
              <button
                type="button"
                onClick={() => setTermPracticeMode('example')}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium ${
                  termPracticeMode === 'example'
                    ? 'bg-[#164E78] text-white'
                    : 'border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Đọc cả câu ví dụ
              </button>
            </div>

            <VoiceRecorderCard
              targetText={termPracticeMode === 'term' ? currentTerm.termEn : currentTerm.exampleEn}
              contextType="Luyện phát âm thuật ngữ Vật lí"
              physicsTopic={activeLesson.title}
              voiceId={voiceId}
              speed={speed}
              recordingConsent={recordingConsent}
              onGrantConsent={onGrantConsent}
              onSaveMistake={onSaveMistake}
              onEvaluationComplete={(res) =>
                onLogPractice(
                  'term',
                  1,
                  1,
                  `Luyện thuật ngữ ${currentTerm.termEn}`,
                  res.overallScore ?? undefined
                )
              }
            />
          </div>

          {/* Confusable Physics Pairs Reference */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
              Phân biệt các cặp thuật ngữ Vật lí dễ nhầm lẫn
            </h3>
            <div className="mt-3 grid gap-4 md:grid-cols-3">
              {confusablePairs.map((cp) => (
                <div key={cp.pair} className="border-t border-slate-100 pt-3 dark:border-slate-800">
                  <p className="text-sm font-semibold text-[#164E78] dark:text-[#38BDF8]">{cp.pair}</p>
                  <p className="mt-0.5 text-xs font-medium text-[#101827] dark:text-white">{cp.vi}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{cp.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ZONE 3: FORMULA READING (Direct practice view without bulky top list) */}
      {zone === 'formulas' && currentFormula && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
          {/* Compact 1-line Formula Switcher Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0 font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                Công thức {selectedFormulaIdx + 1}/{formulas.length}
              </span>
              <select
                aria-label="Chọn công thức luyện đọc"
                value={selectedFormulaIdx}
                onChange={(e) => setSelectedFormulaIdx(Number(e.target.value))}
                className="min-h-[38px] min-w-0 flex-1 max-w-md rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {formulas.map((f, idx) => (
                  <option key={f.id} value={idx}>
                    {idx + 1}. {f.titleVi}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={selectedFormulaIdx <= 0}
                onClick={() => setSelectedFormulaIdx((prev) => Math.max(0, prev - 1))}
                className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                ← Trước
              </button>
              <button
                type="button"
                disabled={selectedFormulaIdx >= formulas.length - 1}
                onClick={() =>
                  setSelectedFormulaIdx((prev) => Math.min(formulas.length - 1, prev + 1))
                }
                className="inline-flex min-h-[36px] items-center rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#123f61] disabled:opacity-40"
              >
                Tiếp →
              </button>
            </div>
          </div>

          <h2 className="text-lg font-semibold text-[#101827] dark:text-white">
            {currentFormula.titleVi}
          </h2>
          <div className="rounded-xl bg-slate-50 p-5 text-center text-lg dark:bg-slate-900">
            <MathFormula latex={currentFormula.latex} displayMode />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2.5 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                1. Đọc biểu thức toán học
              </p>
              <p className="text-sm font-medium text-[#101827] dark:text-white">
                {currentFormula.mathReading}
              </p>
              <SentencePhonetics
                text={currentFormula.mathReading}
                ipa={currentFormula.mathReadingIpa}
              />
              <SpeakButton text={currentFormula.mathReading} voiceId={voiceId} speed={speed} label="Đọc mẫu toán học" />
            </div>
            <div className="space-y-2.5 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                2. Diễn đạt ý nghĩa Vật lí
              </p>
              <p className="text-sm font-medium text-[#101827] dark:text-white">
                {currentFormula.physicsMeaning}
              </p>
              <SentencePhonetics
                text={currentFormula.physicsMeaning}
                ipa={currentFormula.physicsMeaningIpa}
              />
              <SpeakButton text={currentFormula.physicsMeaning} voiceId={voiceId} speed={speed} label="Đọc mẫu ý nghĩa Vật lí" />
            </div>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Ghi chú kí hiệu & đơn vị: {currentFormula.unitsNoteVi}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Chọn phần luyện đọc:</span>
            {[
              { id: 'math' as const, label: '1. Chỉ đọc biểu thức (Ngắn)' },
              { id: 'meaning' as const, label: '2. Diễn đạt ý nghĩa Vật lí' },
              { id: 'both' as const, label: 'Đọc cả hai' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setFormulaPracticeMode(m.id)}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium ${
                  formulaPracticeMode === m.id
                    ? 'bg-[#164E78] text-white'
                    : 'border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <VoiceRecorderCard
            targetText={
              formulaPracticeMode === 'math'
                ? currentFormula.mathReading
                : formulaPracticeMode === 'meaning'
                  ? currentFormula.physicsMeaning
                  : `${currentFormula.mathReading} ${currentFormula.physicsMeaning}`
            }
            contextType="Luyện đọc công thức Vật lí"
            physicsTopic={activeLesson.title}
            voiceId={voiceId}
            speed={speed}
            recordingConsent={recordingConsent}
            onGrantConsent={onGrantConsent}
            onSaveMistake={onSaveMistake}
            onEvaluationComplete={(res) =>
              onLogPractice(
                'formula',
                2,
                1,
                `Luyện đọc công thức: ${currentFormula.titleVi}`,
                res.overallScore ?? undefined
              )
            }
          />
        </div>
      )}

      {/* ZONE 7: CLASSROOM PHRASES (Direct practice view without bulky top list) */}
      {zone === 'phrases' && currentPhrase && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111827]">
          {/* Compact 1-line Phrase Switcher Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0 font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                Câu {selectedPhraseIdx + 1}/{phrases.length}
              </span>
              <select
                aria-label="Chọn câu giao tiếp đứng lớp"
                value={selectedPhraseIdx}
                onChange={(e) => setSelectedPhraseIdx(Number(e.target.value))}
                className="min-h-[38px] min-w-0 flex-1 max-w-md rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {phrases.map((p, idx) => (
                  <option key={p.id} value={idx}>
                    {idx + 1}. {p.category} — {p.english}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={selectedPhraseIdx <= 0}
                onClick={() => setSelectedPhraseIdx((prev) => Math.max(0, prev - 1))}
                className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                ← Câu trước
              </button>
              <button
                type="button"
                disabled={selectedPhraseIdx >= phrases.length - 1}
                onClick={() =>
                  setSelectedPhraseIdx((prev) => Math.min(phrases.length - 1, prev + 1))
                }
                className="inline-flex min-h-[36px] items-center rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#123f61] disabled:opacity-40"
              >
                Câu tiếp →
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
              {currentPhrase.category}
            </span>
            <SpeakButton text={currentPhrase.english} voiceId={voiceId} speed={speed} label="Đọc mẫu" size="md" />
          </div>
          <p className="text-lg font-medium text-[#101827] dark:text-white">
            “{currentPhrase.english}”
          </p>
          <SentencePhonetics text={currentPhrase.english} ipa={currentPhrase.ipa} />
          <p className="text-sm text-slate-600 dark:text-slate-400">{currentPhrase.vietnamese}</p>
          <VoiceRecorderCard
            targetText={currentPhrase.english}
            contextType={`Luyện giao tiếp đứng lớp – ${currentPhrase.category}`}
            physicsTopic={activeLesson.title}
            voiceId={voiceId}
            speed={speed}
            recordingConsent={recordingConsent}
            onGrantConsent={onGrantConsent}
            onSaveMistake={onSaveMistake}
            onEvaluationComplete={(res) =>
              onLogPractice(
                'classroom_phrase',
                1,
                1,
                `Luyện giao tiếp: ${currentPhrase.category}`,
                res.overallScore ?? undefined
              )
            }
          />
        </div>
      )}

      {/* ZONE 9: UNEXPECTED STUDENT Q&A */}
      {zone === 'student-qa' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Kiểu học sinh đặt câu hỏi
                </label>
                <select
                  value={qaPersona}
                  onChange={(e) => setQaPersona(e.target.value as typeof qaPersona)}
                  className="mt-1.5 w-full min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="struggling">Học sinh chưa hiểu bài</option>
                  <option value="average">Học sinh khá</option>
                  <option value="advanced">Học sinh giỏi Vật lí</option>
                  <option value="critical">Học sinh hay phản biện</option>
                  <option value="strong_english">Học sinh giỏi tiếng Anh</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Mức độ hỗ trợ
                </label>
                <select
                  value={qaDifficulty}
                  onChange={(e) => setQaDifficulty(e.target.value as typeof qaDifficulty)}
                  className="mt-1.5 w-full min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="basic">Cơ bản (Hiện bản dịch & gợi ý)</option>
                  <option value="intermediate">Trung cấp (Ẩn dịch, bật khi cần)</option>
                  <option value="advanced">Nâng cao (Hội thoại tự nhiên tiếp nối)</option>
                </select>
              </div>
              <div className="flex flex-col justify-between">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={qaTimerEnabled}
                    onChange={(e) => setQaTimerEnabled(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#164E78]"
                  />
                  <span>Bật đồng hồ thử thách phản xạ (60 giây)</span>
                </label>
                <button
                  type="button"
                  disabled={qaLoading}
                  onClick={startStudentQA}
                  className="mt-2 inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#164E78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123f61] disabled:opacity-60"
                >
                  {qaLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  <span>{qaMessages.length ? 'Tạo tình huống hỏi mới' : 'Bắt đầu học sinh đặt câu hỏi'}</span>
                </button>
              </div>
            </div>
            {qaError && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{qaError}</p>}
          </div>

          {qaMessages.length > 0 && (
            <div className="space-y-4">
              {qaTimerEnabled && (
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-[#111827]">
                  <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                    <Clock className="h-4 w-4 text-[#164E78] dark:text-[#38BDF8]" />
                    <span>Đồng hồ phản xạ cho lượt trả lời hiện tại</span>
                  </span>
                  <span className="font-mono-tabular text-sm font-semibold text-[#164E78] dark:text-[#38BDF8]">
                    00:{String(qaCountdown).padStart(2, '0')}
                  </span>
                </div>
              )}

              {qaMessages.map((msg, idx) => {
                const showTrans =
                  qaDifficulty === 'basic' || showTranslationIndices.includes(idx);
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border p-5 ${
                      msg.role === 'student'
                        ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]'
                        : 'border-[#164E78]/25 bg-[#164E78]/5 dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                        {msg.role === 'student' ? 'Học sinh trong lớp' : 'Câu trả lời của giáo viên'}
                      </span>
                      {msg.role === 'student' && (
                        <div className="flex items-center gap-2">
                          <SpeakButton
                            text={msg.text}
                            voiceId={voiceId}
                            speed={speed}
                            studentPersona={qaPersona}
                            label="Nghe học sinh hỏi"
                          />
                          {qaDifficulty !== 'basic' && msg.translationVi && (
                            <button
                              type="button"
                              onClick={() =>
                                setShowTranslationIndices((prev) =>
                                  prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
                                )
                              }
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
                            >
                              {showTrans ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              <span>{showTrans ? 'Ẩn dịch' : 'Xem dịch'}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <p className="mt-2 text-base font-medium text-[#101827] dark:text-white">
                      {msg.text}
                    </p>
                    {msg.role === 'student' && showTrans && msg.translationVi && (
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                        Dịch nghĩa: {msg.translationVi}
                      </p>
                    )}
                    {msg.role === 'student' && showTrans && msg.hintsEn && msg.hintsEn.length > 0 && (
                      <div className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-semibold">Gợi ý mở đầu:</span> {msg.hintsEn.join(' | ')}
                      </div>
                    )}

                    {msg.evaluation && (
                      <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-[#111827]">
                        <p className="font-semibold text-[#101827] dark:text-white">
                          Đánh giá phản xạ đứng lớp
                        </p>
                        <p><span className="font-medium">Hiểu câu hỏi:</span> {msg.evaluation.understoodQuestionVi}</p>
                        <p><span className="font-medium">Chính xác Vật lí:</span> {msg.evaluation.physicsAccuracyVi}</p>
                        <p><span className="font-medium">Thuật ngữ:</span> {msg.evaluation.terminologyVi}</p>
                        <p><span className="font-medium">Ngữ pháp & rõ ràng:</span> {msg.evaluation.grammarClarityVi}</p>
                        <p><span className="font-medium">Phản xạ & phù hợp HS:</span> {msg.evaluation.reflexAndSuitabilityVi}</p>
                        <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                          <p className="font-semibold text-[#164E78] dark:text-[#38BDF8]">
                            Gợi ý câu trả lời tự nhiên:
                          </p>
                          <p className="mt-0.5 text-sm text-[#101827] dark:text-white">
                            {msg.evaluation.modelAnswerEn}
                          </p>
                          <div className="mt-2">
                            <SpeakButton text={msg.evaluation.modelAnswerEn} voiceId={voiceId} speed={speed} label="Nghe câu mẫu" />
                          </div>
                        </div>
                        {msg.evaluation.detectedMistakes.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                            {msg.evaluation.detectedMistakes.map((m, mIdx) => (
                              <button
                                key={mIdx}
                                type="button"
                                onClick={() => onSaveMistake(m)}
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#164E78] hover:bg-slate-50 dark:border-slate-700 dark:text-[#38BDF8]"
                              >
                                + Lưu lỗi “{m.suggestedCorrection.slice(0, 32)}...” vào sổ tay
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Reply Controls */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
                <textarea
                  rows={2}
                  value={qaInput}
                  onChange={(e) => setQaInput(e.target.value)}
                  placeholder="Nhập câu trả lời tiếng Anh của thầy/cô hoặc nhấn nút Thu âm trả lời trực tiếp..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-[#101827] focus:border-[#164E78] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={qaLoading}
                    onClick={toggleQaVoiceReply}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white ${
                      qaRecording ? 'bg-red-600 hover:bg-red-700' : 'bg-[#101827] hover:bg-slate-800 dark:bg-[#38BDF8] dark:text-[#101827]'
                    }`}
                  >
                    {qaRecording ? <Square className="h-3.5 w-3.5 fill-current" /> : <Mic className="h-4 w-4" />}
                    <span>{qaRecording ? 'Dừng & Gửi câu trả lời giọng nói' : 'Trả lời bằng giọng nói'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={qaLoading || !qaInput.trim()}
                    onClick={() => submitTeacherQAReply({ text: qaInput.trim() })}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#164E78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123f61] disabled:opacity-50"
                  >
                    {qaLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    <span>Gửi câu trả lời</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ZONE 10: SIMULATED TEACHING WITH AI */}
      {zone === 'simulate-class' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Thời lượng buổi tập giảng
                </label>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {([5, 10, 15, 45] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      disabled={simActive}
                      onClick={() => setSimDuration(d)}
                      className={`min-h-[38px] rounded-lg border font-mono-tabular text-xs font-semibold ${
                        simDuration === d
                          ? 'border-[#164E78] bg-[#164E78] text-white'
                          : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {d}p
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Thời điểm AI góp ý sửa lỗi
                </label>
                <select
                  disabled={simActive}
                  value={simFeedbackTiming}
                  onChange={(e) => setSimFeedbackTiming(e.target.value as typeof simFeedbackTiming)}
                  className="mt-1.5 w-full min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="immediate">Sửa ngay sau từng lượt</option>
                  <option value="per_section">Sửa sau từng phần trọng tâm</option>
                  <option value="end_only">Chỉ nhận xét sau khi kết thúc buổi tập giảng</option>
                </select>
              </div>
              <div className="flex items-end gap-2">
                {!simActive ? (
                  <button
                    type="button"
                    onClick={startSimulation}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#164E78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123f61]"
                  >
                    <Play className="h-4 w-4" />
                    <span>Bắt đầu lớp học mô phỏng</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={simLoading}
                    onClick={finishSimulation}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <StopCircle className="h-4 w-4" />
                    <span>Kết thúc & Tạo báo cáo</span>
                  </button>
                )}
              </div>
            </div>
            {simError && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{simError}</p>}
          </div>

          {simActive && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-[#111827]">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Lớp học Vật lí {activeLesson.grade} đang diễn ra · {activeLesson.title}
                </span>
                <span className="font-mono-tabular text-sm font-semibold text-[#164E78] dark:text-[#38BDF8]">
                  {String(Math.floor(simSecondsLeft / 60)).padStart(2, '0')}:
                  {String(simSecondsLeft % 60).padStart(2, '0')}
                </span>
              </div>

              <div className="space-y-3">
                {simTurns.map((t, idx) => (
                  <div
                    key={idx}
                    className={`rounded-2xl border p-4 ${
                      t.role === 'teacher'
                        ? 'border-[#164E78]/25 bg-[#164E78]/5 dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                        {t.speaker}
                      </span>
                      {t.role === 'student' && (
                        <SpeakButton text={t.text} voiceId={voiceId} speed={speed} studentPersona="average" label="Nghe HS" />
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-[#101827] dark:text-white">{t.text}</p>
                    {t.translationVi && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t.translationVi}</p>
                    )}
                    {t.feedbackVi && (
                      <p className="mt-2 rounded-lg bg-white p-2.5 text-xs text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                        <span className="font-semibold text-[#164E78] dark:text-[#38BDF8]">Góp ý nhanh: </span>
                        {t.feedbackVi}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
                <textarea
                  rows={2}
                  value={simInput}
                  onChange={(e) => setSimInput(e.target.value)}
                  placeholder="Nói trực tiếp đoạn bài giảng bằng micro hoặc nhập lời giảng tiếng Anh của thầy/cô..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={simLoading}
                    onClick={toggleSimVoice}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white ${
                      simRecording ? 'bg-red-600' : 'bg-[#101827] dark:bg-[#38BDF8] dark:text-[#101827]'
                    }`}
                  >
                    {simRecording ? <Square className="h-3.5 w-3.5 fill-current" /> : <Mic className="h-4 w-4" />}
                    <span>{simRecording ? 'Dừng & Gửi lời giảng' : 'Giảng bằng giọng nói'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={simLoading || !simInput.trim()}
                    onClick={() => sendSimSegment({ text: simInput.trim() })}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#164E78] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    {simLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    <span>Gửi đoạn giảng</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {simReport && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-semibold text-[#101827] dark:text-white">
                  <UserCheck className="h-5 w-5 text-[#164E78] dark:text-[#38BDF8]" />
                  <span>Báo cáo sau buổi tập giảng mô phỏng</span>
                </h3>
                <button
                  type="button"
                  onClick={startSimulation}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#164E78] hover:underline dark:text-[#38BDF8]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Tập giảng lại</span>
                </button>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300">{simReport.summaryVi}</p>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Điểm làm tốt</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                    {simReport.strengthsVi.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">Điểm cần cải thiện</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                    {simReport.areasToImproveVi.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">Đề xuất luyện tiếp</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-300">
                    {simReport.recommendedNextDrillsVi.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              </div>
              {simReport.detectedMistakes.length > 0 && (
                <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                  <p className="text-xs font-semibold text-[#101827] dark:text-white">
                    Lưu nhanh lỗi phát hiện vào Sổ tay lỗi sai:
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {simReport.detectedMistakes.map((m, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onSaveMistake(m)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#164E78] hover:bg-slate-50 dark:border-slate-700 dark:text-[#38BDF8]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Lưu: {m.suggestedCorrection.slice(0, 45)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

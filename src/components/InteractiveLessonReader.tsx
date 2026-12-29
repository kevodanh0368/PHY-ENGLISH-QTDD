import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Cloud,
  Filter,
  Loader2,
  Mic,
  RotateCcw,
  Save,
  Square,
  Volume2,
} from 'lucide-react';
import {
  prefetchGeminiTTS,
  speakWithGeminiTTS,
  stopActiveSpeech,
} from '../lib/audioService';
import { SentencePhonetics } from './SentencePhonetics';
import { VoiceRecorderCard } from './VoiceRecorderCard';
import type { MistakeCategory } from '../types/phyEnglish';

interface InteractiveLessonReaderProps {
  lessonId?: string;
  sectionId: string;
  headingVi: string;
  headingEn: string;
  lessonTitle: string;
  contentVi: string;
  contentEn: string;
  mode?: 'document' | 'practice';
  voiceId: string;
  speed: number;
  recordingConsent: boolean;
  isAuthenticated?: boolean;
  addedMarks?: string[];
  removedMarks?: string[];
  hasUnsavedMarks?: boolean;
  savingMarks?: boolean;
  marksSavedLabel?: string;
  onUpdateMarks?: (nextAdded: string[], nextRemoved: string[]) => void;
  onSaveMarks?: () => Promise<void>;
  onRequestSignIn?: () => void;
  onGrantConsent: () => void;
  onSaveMistake: (mistake: {
    category: MistakeCategory;
    spokenContent: string;
    suggestedCorrection: string;
    explanationVi: string;
  }) => Promise<void>;
  onPracticeLogged?: (score?: number) => void;
}

interface SentenceUnit {
  id: string;
  text: string;
  normKey: string;
}

interface AlignedBilingualRow {
  id: string;
  viLines: string[];
  enSentences: SentenceUnit[];
}

export function normalizeSentenceKey(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 360);
}

export function isDefaultSpeakableSentence(enText: string, viRowText = ''): boolean {
  const en = enText.trim();
  const vi = viRowText.trim();
  if (!en || en.length < 3) return false;

  // Always exclude pure headings / administrative outline labels (e.g. "1. Knowledge:", "a) Objective", "Step 1:")
  if (
    /^([IVX]+\.|[0-9]+\.|[a-d]\))\s*(mục tiêu|kiến thức|kĩ năng|kỹ năng|năng lực|phẩm chất|thiết bị|học liệu|nội dung|sản phẩm|tổ chức thực hiện|tiến trình|hoạt động|bước\s*\d|learning objectives?|objectives?|knowledge|skills?|competenc|qualit|equipment|materials?|content|product|organization|procedure|implementation|step\s*\d|activity\s*\d)/i.test(
      en
    ) ||
    /^([IVX]+\.|[0-9]+\.|[a-d]\))\s*(mục tiêu|kiến thức|kĩ năng|kỹ năng|năng lực|phẩm chất|thiết bị|học liệu|nội dung|sản phẩm|tổ chức thực hiện|bước\s*\d)/i.test(
      vi
    )
  ) {
    return false;
  }

  // Exclude 5512 bullet objectives ("• State the definitions...", "• Identify...", "• Define...", "• Describe...")
  if (
    /^[•\-–]\s*(nêu được|hiểu được|xác định được|định nghĩa được|mô tả được|phát biểu và vận dụng được|viết và đọc đúng|vận dụng được|trình bày được)/i.test(
      vi
    )
  ) {
    return false;
  }

  // Exclude procedural activity-orientation narrative ("GV chiếu...", "GV chia lớp...", "HS thảo luận...", "The teacher shows/divides/organizes/reminds/guides/pairs/draws/moves/drops/asks students to observe...")
  const isProceduralVi =
    /^(gv|giáo viên|hs|học sinh|bước\s*\d|chuyển giao nhiệm vụ|thực hiện nhiệm vụ|báo cáo|đánh giá)\b/i.test(
      vi
    );
  const isProceduralEn =
    /^(the teacher\s+(shows?|divides?|organizes?|reminds?|guides?|pairs?|draws?|moves?|drops?|asks? students to|invites?|observes?|checks?|displays?|presents?|distributes?|hands out|writes? on the board|summarizes?)|teacher\s+(shows?|divides?|organizes?|guides?|asks?)|students?\s+(work|discuss|observe|record|write|present|share|complete|listen|answer|perform|carry out)|step\s*\d)/i.test(
      en
    );

  // Explicit questions and direct classroom speech/lecture cues ALWAYS count as speakable
  const isExplicitQuestionOrLecture =
    en.endsWith('?') ||
    /^(question(\s*\d+)?|key question|practice question|lecture|key lecture|conclusion|equations?|practice problem|solution summary|summary|faraday|lenz|remember|please\b|look at\b|let us\b|let's\b|now\b|today\b|good morning|good afternoon|hello|what\b|why\b|how\b|when\b|which\b|where\b|can we\b|can you\b|is it\b|do you\b|does\b|if i\b|if we\b|calculate\b|find\b|determine\b|compare\b|explain\b|state\b)/i.test(
      en
    ) ||
    /^(câu hỏi|lời giảng|kết luận|đề bài|định luật|công thức|đáp án|chốt kiến thức|nhận xét|lưu ý)/i.test(
      vi
    ) ||
    /[“"].+[”"]/.test(en);

  if (isExplicitQuestionOrLecture) return true;
  if (isProceduralVi || isProceduralEn) return false;

  // Default for remaining physics definitions / laws / explanations (e.g. "Free fall is...", "• A > 0 is the amplitude...")
  return en.length >= 12;
}

function splitSentences(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const protectedText = trimmed
    .replace(/\b(e\.g|i\.e|vs|Dr|Mr|Ms|Mrs|Prof|Fig|Eq|No|approx|etc|VD|GV|HS|SGK|THPT|ThS|TS|PGS|GS)\./gi, '$1§DOT§')
    .replace(/(\d)\.(\d)/g, '$1§DOT§$2')
    .replace(/^(\d+|[a-zA-Z])\.\s+/g, '$1§DOT§ ');

  const parts = protectedText
    .replace(/([.!?])\s+(?=[A-ZÀ-Ỹ0-9"“(\-•])/g, '$1§SPLIT§')
    .split('§SPLIT§')
    .map((part) => part.replace(/§DOT§/g, '.').trim())
    .filter(Boolean);

  return parts.length > 0 ? parts : [trimmed];
}

function makeSentenceUnit(id: string, text: string): SentenceUnit {
  return {
    id,
    text,
    normKey: normalizeSentenceKey(text),
  };
}

function buildAlignedRows(
  contentVi: string,
  contentEn: string,
  sectionId: string
): AlignedBilingualRow[] {
  const viLines = contentVi
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const enLines = contentEn
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (viLines.length === 0 && enLines.length === 0) {
    return [];
  }

  // Case 1: Single block on both sides — align sentence-by-sentence if counts match!
  if (viLines.length === 1 && enLines.length === 1) {
    const viSents = splitSentences(viLines[0]);
    const enSents = splitSentences(enLines[0]);

    if (viSents.length > 1 && viSents.length === enSents.length) {
      return viSents.map((viSent, idx) => ({
        id: `${sectionId}-row-${idx}`,
        viLines: [viSent],
        enSentences: [makeSentenceUnit(`${sectionId}-row-${idx}-s0`, enSents[idx])],
      }));
    }

    return [
      {
        id: `${sectionId}-row-0`,
        viLines: [viLines[0]],
        enSentences: enSents.map((text, sIdx) =>
          makeSentenceUnit(`${sectionId}-row-0-s${sIdx}`, text)
        ),
      },
    ];
  }

  // Case 2: Exact matching line counts — 1-to-1 row pairing (and split sub-sentences inside if needed)
  if (viLines.length === enLines.length) {
    return viLines.map((viLine, idx) => {
      const enSents = splitSentences(enLines[idx]);
      return {
        id: `${sectionId}-row-${idx}`,
        viLines: [viLine],
        enSentences: enSents.map((text, sIdx) =>
          makeSentenceUnit(`${sectionId}-row-${idx}-s${sIdx}`, text)
        ),
      };
    });
  }

  // Case 3: Different line counts — proportionally group the longer side so every row pairs Vi <-> En cleanly
  if (viLines.length === 0) {
    return enLines.map((enLine, idx) => ({
      id: `${sectionId}-row-${idx}`,
      viLines: [],
      enSentences: splitSentences(enLine).map((text, sIdx) =>
        makeSentenceUnit(`${sectionId}-row-${idx}-s${sIdx}`, text)
      ),
    }));
  }

  if (enLines.length === 0) {
    return viLines.map((viLine, idx) => ({
      id: `${sectionId}-row-${idx}`,
      viLines: [viLine],
      enSentences: [],
    }));
  }

  const rowCount = Math.min(viLines.length, enLines.length);
  const rows: AlignedBilingualRow[] = [];

  for (let i = 0; i < rowCount; i++) {
    const viStart = Math.floor((i * viLines.length) / rowCount);
    const viEnd = Math.floor(((i + 1) * viLines.length) / rowCount);
    const enStart = Math.floor((i * enLines.length) / rowCount);
    const enEnd = Math.floor(((i + 1) * enLines.length) / rowCount);

    const rowViLines = viLines.slice(viStart, Math.max(viStart + 1, viEnd));
    const rowEnSlice = enLines.slice(enStart, Math.max(enStart + 1, enEnd));

    const enSentences: SentenceUnit[] = [];
    rowEnSlice.forEach((line, lIdx) => {
      splitSentences(line).forEach((text, sIdx) => {
        enSentences.push(
          makeSentenceUnit(`${sectionId}-row-${i}-l${lIdx}-s${sIdx}`, text)
        );
      });
    });

    rows.push({
      id: `${sectionId}-row-${i}`,
      viLines: rowViLines,
      enSentences,
    });
  }

  return rows;
}

export function InteractiveLessonReader({
  lessonId,
  sectionId,
  headingVi,
  headingEn,
  lessonTitle,
  contentVi,
  contentEn,
  mode = 'practice',
  voiceId,
  speed,
  recordingConsent,
  isAuthenticated = false,
  addedMarks,
  removedMarks,
  hasUnsavedMarks = false,
  savingMarks = false,
  marksSavedLabel,
  onUpdateMarks,
  onSaveMarks,
  onRequestSignIn,
  onGrantConsent,
  onSaveMistake,
  onPracticeLogged,
}: InteractiveLessonReaderProps) {
  const rows = useMemo(
    () => buildAlignedRows(contentVi, contentEn, sectionId),
    [contentVi, contentEn, sectionId]
  );

  // Smart default: auto-mark classroom questions & direct lecture explanations; leave headings & procedural orientation unmarked
  const defaultMarkedIds = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((row) => {
      const viCombined = row.viLines.join(' ');
      row.enSentences.forEach((sent) => {
        if (isDefaultSpeakableSentence(sent.text, viCombined)) {
          set.add(sent.id);
        }
      });
    });
    return set;
  }, [rows]);

  const fallbackStorageKey = useMemo(
    () => `phy_english_marked_sentences_v2::${lessonId || lessonTitle}::${sectionId}`,
    [lessonId, lessonTitle, sectionId]
  );

  const isControlledMarks = Boolean(onUpdateMarks && addedMarks !== undefined && removedMarks !== undefined);

  const [localDelta, setLocalDelta] = useState<{ added: string[]; removed: string[] }>(() => {
    if (mode !== 'practice' || isControlledMarks) return { added: [], removed: [] };
    try {
      const saved = localStorage.getItem(fallbackStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as { added?: unknown; removed?: unknown };
        return {
          added: Array.isArray(parsed.added)
            ? parsed.added.filter((v): v is string => typeof v === 'string')
            : [],
          removed: Array.isArray(parsed.removed)
            ? parsed.removed.filter((v): v is string => typeof v === 'string')
            : [],
        };
      }
    } catch {
      // ignore storage errors
    }
    return { added: [], removed: [] };
  });

  const [localJustSaved, setLocalJustSaved] = useState(false);

  useEffect(() => {
    if (mode !== 'practice' || isControlledMarks) return;
    try {
      const saved = localStorage.getItem(fallbackStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as { added?: unknown; removed?: unknown };
        setLocalDelta({
          added: Array.isArray(parsed.added)
            ? parsed.added.filter((v): v is string => typeof v === 'string')
            : [],
          removed: Array.isArray(parsed.removed)
            ? parsed.removed.filter((v): v is string => typeof v === 'string')
            : [],
        });
        return;
      }
    } catch {
      // ignore
    }
    setLocalDelta({ added: [], removed: [] });
  }, [fallbackStorageKey, isControlledMarks, mode]);

  const activeAddedSet = useMemo(
    () => new Set(isControlledMarks ? addedMarks : localDelta.added),
    [isControlledMarks, addedMarks, localDelta.added]
  );
  const activeRemovedSet = useMemo(
    () => new Set(isControlledMarks ? removedMarks : localDelta.removed),
    [isControlledMarks, removedMarks, localDelta.removed]
  );

  const allSentences = useMemo(
    () => rows.flatMap((row) => row.enSentences),
    [rows]
  );

  const markedIds = useMemo(() => {
    const set = new Set<string>();
    allSentences.forEach((sent) => {
      if (activeAddedSet.has(sent.normKey)) {
        set.add(sent.id);
      } else if (activeRemovedSet.has(sent.normKey)) {
        // explicitly unmarked by teacher
      } else if (defaultMarkedIds.has(sent.id)) {
        set.add(sent.id);
      }
    });
    return set;
  }, [allSentences, activeAddedSet, activeRemovedSet, defaultMarkedIds]);

  const hasCustomMarksInSection = useMemo(
    () =>
      allSentences.some(
        (sent) => activeAddedSet.has(sent.normKey) || activeRemovedSet.has(sent.normKey)
      ),
    [allSentences, activeAddedSet, activeRemovedSet]
  );

  const [onlyMarkedView, setOnlyMarkedView] = useState(false);

  const commitDelta = (nextAdded: Set<string>, nextRemoved: Set<string>) => {
    const addedArr = Array.from(nextAdded);
    const removedArr = Array.from(nextRemoved);
    if (isControlledMarks && onUpdateMarks) {
      onUpdateMarks(addedArr, removedArr);
    } else {
      setLocalDelta({ added: addedArr, removed: removedArr });
      try {
        localStorage.setItem(
          fallbackStorageKey,
          JSON.stringify({ added: addedArr, removed: removedArr })
        );
      } catch {
        // ignore
      }
    }
  };

  const toggleMarkSentence = (sent: SentenceUnit) => {
    const nextAdded = new Set(activeAddedSet);
    const nextRemoved = new Set(activeRemovedSet);
    const currentlyMarked = markedIds.has(sent.id);
    const isDefaultMarked = defaultMarkedIds.has(sent.id);

    if (currentlyMarked) {
      // Unmark it
      nextAdded.delete(sent.normKey);
      if (isDefaultMarked) {
        nextRemoved.add(sent.normKey);
      } else {
        nextRemoved.delete(sent.normKey);
      }
      if (selectedSentence?.sentenceId === sent.id) {
        setSelectedSentence(null);
        setPracticeSentenceId(null);
      }
    } else {
      // Mark it
      nextRemoved.delete(sent.normKey);
      if (!isDefaultMarked) {
        nextAdded.add(sent.normKey);
      } else {
        nextAdded.delete(sent.normKey);
      }
    }

    commitDelta(nextAdded, nextRemoved);
  };

  const resetSectionToDefault = () => {
    const nextAdded = new Set(activeAddedSet);
    const nextRemoved = new Set(activeRemovedSet);
    allSentences.forEach((sent) => {
      nextAdded.delete(sent.normKey);
      nextRemoved.delete(sent.normKey);
    });
    setOnlyMarkedView(false);
    commitDelta(nextAdded, nextRemoved);
  };

  const clearAllInSection = () => {
    const nextAdded = new Set(activeAddedSet);
    const nextRemoved = new Set(activeRemovedSet);
    allSentences.forEach((sent) => {
      nextAdded.delete(sent.normKey);
      if (defaultMarkedIds.has(sent.id)) {
        nextRemoved.add(sent.normKey);
      }
    });
    setOnlyMarkedView(false);
    setSelectedSentence(null);
    setPracticeSentenceId(null);
    commitDelta(nextAdded, nextRemoved);
  };

  const handleExplicitSaveClick = async () => {
    if (onSaveMarks) {
      await onSaveMarks();
      setLocalJustSaved(true);
      window.setTimeout(() => setLocalJustSaved(false), 2400);
      return;
    }
    try {
      localStorage.setItem(
        fallbackStorageKey,
        JSON.stringify({
          added: Array.from(activeAddedSet),
          removed: Array.from(activeRemovedSet),
        })
      );
      setLocalJustSaved(true);
      window.setTimeout(() => setLocalJustSaved(false), 2400);
    } catch {
      // ignore
    }
  };

  const markedSentences = useMemo(
    () => allSentences.filter((s) => markedIds.has(s.id)),
    [allSentences, markedIds]
  );

  const [selectedSentence, setSelectedSentence] = useState<{
    rowId: string;
    sentenceId: string;
    text: string;
  } | null>(null);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [practiceSentenceId, setPracticeSentenceId] = useState<string | null>(null);
  const [selectedPhrase, setSelectedPhrase] = useState<string>('');
  const [audioError, setAudioError] = useState<string | null>(null);

  if (mode === 'document') {
    return (
      <div className="space-y-2.5">
        {/* Aligned Headings Row */}
        <div className="grid gap-3 border-b border-slate-100 pb-2.5 md:grid-cols-2 md:gap-5 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
            {headingVi}
          </h3>
          <h3 className="text-sm font-semibold text-[#164E78] md:border-l md:border-slate-100 md:pl-5 dark:text-[#38BDF8] dark:md:border-slate-800">
            {headingEn}
          </h3>
        </div>

        {/* Pure Print-Ready Strictly Aligned Bilingual Pairs */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {rows.map((row) => (
            <div key={row.id} className="py-2 first:pt-0.5 last:pb-0">
              <div className="grid gap-3 md:grid-cols-2 md:gap-5">
                <div className="space-y-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {row.viLines.map((viLine, vIdx) => (
                    <p key={`${row.id}-vi-${vIdx}`} className="py-0.5">
                      {viLine}
                    </p>
                  ))}
                </div>
                <div className="space-y-1.5 border-t border-slate-100 pt-2 text-sm leading-relaxed text-slate-800 md:border-t-0 md:border-l md:border-slate-100 md:pt-0 md:pl-5 dark:border-slate-800 dark:text-slate-200">
                  <p className="py-0.5">
                    {row.enSentences.map((s) => s.text).join(' ')}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const playSnippet = async (key: string, text: string, customSpeed?: number) => {
    setAudioError(null);
    if (playingKey === key) {
      stopActiveSpeech();
      setPlayingKey(null);
      return;
    }
    if (loadingKey === key) return;

    stopActiveSpeech();
    setPlayingKey(null);
    setLoadingKey(key);

    try {
      await speakWithGeminiTTS({
        text,
        voiceId,
        speed: customSpeed ?? speed,
        onStart: () => {
          setLoadingKey(null);
          setPlayingKey(key);
        },
        onEnd: () => {
          setLoadingKey((prev) => (prev === key ? null : prev));
          setPlayingKey((prev) => (prev === key ? null : prev));
        },
      });
    } catch (err) {
      setLoadingKey(null);
      setPlayingKey(null);
      setAudioError(
        err instanceof Error ? err.message : 'Không thể phát giọng đọc mẫu cho câu này.'
      );
    }
  };

  const handleMouseUpSelection = () => {
    const sel = window.getSelection()?.toString().trim() || '';
    if (sel.length >= 2 && sel.length <= 180) {
      setSelectedPhrase(sel);
    }
  };

  const slowSpeed = Math.max(0.7, Number((speed * 0.82).toFixed(2)));

  const visibleRows = onlyMarkedView
    ? rows.filter((row) => row.enSentences.some((s) => markedIds.has(s.id)))
    : rows;

  const markedSpeechText = markedSentences.map((s) => s.text).join(' ');

  return (
    <div className="space-y-3" onMouseUp={handleMouseUpSelection}>
      {/* Compact Teacher Marking & Playback Control Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-slate-50/90 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-[#101827] dark:text-slate-100">
            Câu cần luyện đọc:{' '}
            <strong className="font-mono-tabular text-[#164E78] dark:text-[#38BDF8]">
              {markedSentences.length}/{allSentences.length}
            </strong>
          </span>
          <button
            type="button"
            disabled={markedSentences.length === 0}
            onClick={() => setOnlyMarkedView((v) => !v)}
            className={`inline-flex min-h-[30px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-40 ${
              onlyMarkedView
                ? 'border-[#164E78] bg-[#164E78] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#101827]'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            <Filter className="h-3 w-3" />
            <span>{onlyMarkedView ? 'Đang lọc câu cần đọc' : 'Chỉ hiện câu cần đọc'}</span>
          </button>
          {marksSavedLabel && !hasUnsavedMarks && !savingMarks && (
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400">
              {isAuthenticated ? <Cloud className="h-3 w-3" /> : <Check className="h-3 w-3" />}
              <span>{marksSavedLabel}</span>
            </span>
          )}
          {!isAuthenticated && onRequestSignIn && (
            <button
              type="button"
              onClick={onRequestSignIn}
              className="text-[11px] font-medium text-[#164E78] underline hover:opacity-80 dark:text-[#38BDF8]"
            >
              Đăng nhập để đồng bộ mọi máy
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={savingMarks}
            onClick={() => void handleExplicitSaveClick()}
            title={
              isAuthenticated
                ? 'Lưu danh sách câu cần đọc lên tài khoản Google để lần sau mở lại vẫn giữ nguyên'
                : 'Lưu danh sách câu cần đọc trên trình duyệt này cho lần sau'
            }
            className={`inline-flex min-h-[30px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:opacity-60 ${
              hasUnsavedMarks
                ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
                : localJustSaved
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-emerald-600/35 bg-white text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-950/30'
            }`}
          >
            {savingMarks ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : localJustSaved && !hasUnsavedMarks ? (
              <Check className="h-3 w-3" />
            ) : (
              <Save className="h-3 w-3" />
            )}
            <span>
              {savingMarks
                ? 'Đang lưu...'
                : localJustSaved && !hasUnsavedMarks
                  ? 'Đã lưu cho lần sau'
                  : 'Lưu câu đã chọn'}
            </span>
          </button>
          {markedSpeechText && (
            <button
              type="button"
              onClick={() => playSnippet(`${sectionId}-marked-all`, markedSpeechText)}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-[#164E78] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#123f61]"
            >
              {loadingKey === `${sectionId}-marked-all` ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : playingKey === `${sectionId}-marked-all` ? (
                <Square className="h-3 w-3 fill-current" />
              ) : (
                <Volume2 className="h-3 w-3" />
              )}
              <span>
                {playingKey === `${sectionId}-marked-all`
                  ? 'Dừng đọc'
                  : `Nghe ${markedSentences.length} câu đã chọn`}
              </span>
            </button>
          )}
          {hasCustomMarksInSection && (
            <button
              type="button"
              onClick={resetSectionToDefault}
              title="Khôi phục tự động chọn câu hỏi & câu giảng"
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Mặc định</span>
            </button>
          )}
          {markedSentences.length > 0 && (
            <button
              type="button"
              onClick={clearAllInSection}
              className="rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              Bỏ chọn hết
            </button>
          )}
        </div>
      </div>

      {/* Aligned Headings Row — Clean headings with NO speaker clutter */}
      <div className="grid gap-3 border-b border-slate-100 pb-2.5 md:grid-cols-2 md:gap-5 dark:border-slate-800">
        <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
          {headingVi}
        </h3>
        <h3 className="text-sm font-semibold text-[#164E78] md:border-l md:border-slate-100 md:pl-5 dark:text-[#38BDF8] dark:md:border-slate-800">
          {headingEn}
        </h3>
      </div>

      {/* Compact Selection Reader Bar when teacher highlights any English word/phrase */}
      {selectedPhrase && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/90 px-3 py-2 text-xs dark:border-sky-800/60 dark:bg-sky-950/40">
          <div className="min-w-0 flex-1">
            <span className="font-medium text-sky-900 dark:text-sky-200">
              Cụm vừa chọn:{' '}
            </span>
            <span className="font-semibold text-[#164E78] dark:text-[#38BDF8]">
              “{selectedPhrase.length > 70 ? `${selectedPhrase.slice(0, 67)}...` : selectedPhrase}”
            </span>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => playSnippet('selection-normal', selectedPhrase)}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-[#164E78] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#123f61]"
            >
              {loadingKey === 'selection-normal' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : playingKey === 'selection-normal' ? (
                <Square className="h-3 w-3 fill-current" />
              ) : (
                <Volume2 className="h-3 w-3" />
              )}
              <span>{playingKey === 'selection-normal' ? 'Dừng' : 'Đọc cụm này'}</span>
            </button>
            <button
              type="button"
              onClick={() => playSnippet('selection-slow', selectedPhrase, slowSpeed)}
              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-sky-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#164E78] hover:bg-sky-50 dark:border-sky-700 dark:bg-slate-900 dark:text-[#38BDF8]"
            >
              {loadingKey === 'selection-slow' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : playingKey === 'selection-slow' ? (
                <Square className="h-3 w-3 fill-current" />
              ) : (
                <Volume2 className="h-3 w-3" />
              )}
              <span>Đọc chậm</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedPhrase('')}
              className="rounded-md px-1.5 py-1 text-[11px] text-slate-500 hover:text-slate-800 dark:text-slate-400"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Row-by-Row Strictly Aligned Bilingual Pairs */}
      {visibleRows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
          Chưa có câu nào được đánh dấu cần đọc trong mục này. Hãy tắt bộ lọc hoặc bấm vào câu tiếng Anh thầy/cô muốn luyện đọc để đánh dấu.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {visibleRows.map((row) => {
            const isRowSelected = selectedSentence?.rowId === row.id;
            const visibleSentences = onlyMarkedView
              ? row.enSentences.filter((s) => markedIds.has(s.id))
              : row.enSentences;

            return (
              <div key={row.id} className="py-2 first:pt-0.5 last:pb-0">
                <div
                  className={`grid gap-3 rounded-xl px-1.5 py-1.5 transition-colors md:grid-cols-2 md:gap-5 ${
                    isRowSelected
                      ? 'bg-[#164E78]/[0.04] dark:bg-[#38BDF8]/[0.06]'
                      : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                  }`}
                >
                  {/* Left Column: Corresponding Vietnamese */}
                  <div className="space-y-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {row.viLines.map((viLine, vIdx) => (
                      <p key={`${row.id}-vi-${vIdx}`} className="py-0.5">
                        {viLine}
                      </p>
                    ))}
                  </div>

                  {/* Right Column: Speaker icon ONLY on marked (question / lecture / teacher-chosen) sentences */}
                  <div className="space-y-1.5 border-t border-slate-100 pt-2 text-sm leading-relaxed text-slate-800 md:border-t-0 md:border-l md:border-slate-100 md:pt-0 md:pl-5 dark:border-slate-800 dark:text-slate-200">
                    {visibleSentences.map((sent) => {
                      const isMarked = markedIds.has(sent.id);
                      const isPlaying =
                        playingKey === `${sent.id}-normal` || playingKey === `${sent.id}-slow`;
                      const isLoading =
                        loadingKey === `${sent.id}-normal` || loadingKey === `${sent.id}-slow`;
                      const isSentActive = selectedSentence?.sentenceId === sent.id;

                      if (!isMarked) {
                        return (
                          <div
                            key={sent.id}
                            className="group flex items-start gap-2 rounded-lg px-1.5 py-0.5 text-slate-500 transition-colors hover:bg-slate-100/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200"
                          >
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={() => {
                                const sel = window.getSelection()?.toString().trim() || '';
                                if (sel.length >= 2) return;
                                toggleMarkSentence(sent);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  toggleMarkSentence(sent);
                                }
                              }}
                              title="Câu dẫn / đề mục (không gắn loa) — bấm để đánh dấu nếu muốn luyện đọc câu này"
                              className="flex-1 cursor-pointer select-text"
                            >
                              {sent.text}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleMarkSentence(sent)}
                              title="Đánh dấu câu này là câu cần đọc"
                              aria-label={`Đánh dấu câu cần đọc: ${sent.text}`}
                              className="no-print mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-300 opacity-50 transition-all group-hover:opacity-100 hover:bg-white hover:text-[#164E78] dark:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-[#38BDF8]"
                            >
                              <Bookmark className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={sent.id}
                          onMouseEnter={() => {
                            if (sent.text.length >= 3) {
                              prefetchGeminiTTS({ text: sent.text, voiceId, speed });
                            }
                          }}
                          className={`group flex items-start gap-2 rounded-lg border-l-2 px-2 py-1 transition-colors ${
                            isPlaying
                              ? 'border-[#164E78] bg-[#164E78]/12 text-[#101827] ring-1 ring-[#164E78]/30 dark:border-[#38BDF8] dark:bg-[#38BDF8]/18 dark:text-white dark:ring-[#38BDF8]/35'
                              : isSentActive
                                ? 'border-[#164E78] bg-white text-[#101827] shadow-2xs dark:border-[#38BDF8] dark:bg-slate-900 dark:text-white'
                                : 'border-[#164E78]/45 bg-[#164E78]/[0.03] text-[#101827] hover:bg-[#164E78]/[0.07] dark:border-[#38BDF8]/50 dark:bg-[#38BDF8]/[0.05] dark:text-slate-100 dark:hover:bg-[#38BDF8]/[0.1]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSentence({
                                rowId: row.id,
                                sentenceId: sent.id,
                                text: sent.text,
                              });
                              playSnippet(`${sent.id}-normal`, sent.text);
                            }}
                            title="Bấm để nghe AI đọc câu này"
                            aria-label={`Nghe AI đọc câu: ${sent.text}`}
                            className={`no-print mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                              isPlaying
                                ? 'border-[#164E78] bg-[#164E78] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#101827]'
                                : 'border-[#164E78]/30 bg-white text-[#164E78] hover:border-[#164E78] hover:bg-[#164E78] hover:text-white dark:border-[#38BDF8]/40 dark:bg-slate-900 dark:text-[#38BDF8] dark:hover:border-[#38BDF8]'
                            }`}
                          >
                            {isLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : isPlaying ? (
                              <Square className="h-3 w-3 fill-current" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>

                          <span
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              const sel = window.getSelection()?.toString().trim() || '';
                              if (sel.length >= 2) return;
                              setSelectedSentence({
                                rowId: row.id,
                                sentenceId: sent.id,
                                text: sent.text,
                              });
                              playSnippet(`${sent.id}-normal`, sent.text);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedSentence({
                                  rowId: row.id,
                                  sentenceId: sent.id,
                                  text: sent.text,
                                });
                                playSnippet(`${sent.id}-normal`, sent.text);
                              }
                            }}
                            className="flex-1 cursor-pointer select-text font-medium"
                          >
                            {sent.text}
                          </span>

                          <button
                            type="button"
                            onClick={() => toggleMarkSentence(sent)}
                            title="Bỏ đánh dấu câu này (ẩn biểu tượng loa)"
                            aria-label={`Bỏ đánh dấu câu: ${sent.text}`}
                            className="no-print mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#164E78]/70 opacity-60 transition-all group-hover:opacity-100 hover:bg-white hover:text-slate-700 dark:text-[#38BDF8]/70 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            <BookmarkCheck className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

              {/* Full-Width Practice Bar Directly Underneath This Row — Keeps All Next Rows Aligned! */}
              {isRowSelected && selectedSentence && (
                <div className="no-print mt-2 space-y-2.5 rounded-xl border border-[#164E78]/25 bg-[#164E78]/[0.04] p-3 dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/[0.07]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#164E78] dark:text-[#38BDF8]">
                      Nghe mẫu & Tập đọc câu đang chọn
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          playSnippet(`${selectedSentence.sentenceId}-normal`, selectedSentence.text)
                        }
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#164E78] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#123f61]"
                      >
                        {loadingKey === `${selectedSentence.sentenceId}-normal` ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : playingKey === `${selectedSentence.sentenceId}-normal` ? (
                          <Square className="h-3 w-3 fill-current" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {playingKey === `${selectedSentence.sentenceId}-normal`
                            ? 'Dừng'
                            : 'Nghe chuẩn'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          playSnippet(
                            `${selectedSentence.sentenceId}-slow`,
                            selectedSentence.text,
                            slowSpeed
                          )
                        }
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#164E78]/35 bg-white px-2.5 py-1 text-xs font-medium text-[#164E78] hover:bg-[#164E78]/5 dark:border-[#38BDF8]/40 dark:bg-slate-900 dark:text-[#38BDF8]"
                      >
                        {loadingKey === `${selectedSentence.sentenceId}-slow` ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : playingKey === `${selectedSentence.sentenceId}-slow` ? (
                          <Square className="h-3 w-3 fill-current" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {playingKey === `${selectedSentence.sentenceId}-slow`
                            ? 'Dừng'
                            : `Đọc chậm (${slowSpeed}×)`}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setPracticeSentenceId((prev) =>
                            prev === selectedSentence.sentenceId
                              ? null
                              : selectedSentence.sentenceId
                          )
                        }
                        className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                          practiceSentenceId === selectedSentence.sentenceId
                            ? 'bg-emerald-700 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        <Mic className="h-3.5 w-3.5" />
                        <span>
                          {practiceSentenceId === selectedSentence.sentenceId
                            ? 'Ẩn thu âm'
                            : 'Đọc theo & Chấm câu này'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSentence(null);
                          setPracticeSentenceId(null);
                        }}
                        className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-white/70 hover:text-slate-800 dark:text-slate-400"
                      >
                        Đóng
                      </button>
                    </div>
                  </div>

                  <SentencePhonetics text={selectedSentence.text} />

                  {practiceSentenceId === selectedSentence.sentenceId && (
                    <VoiceRecorderCard
                      targetText={selectedSentence.text}
                      contextType={`Tập đọc từng câu giáo án · ${headingVi}`}
                      physicsTopic={lessonTitle}
                      voiceId={voiceId}
                      speed={speed}
                      autoStart
                      recordingConsent={recordingConsent}
                      onGrantConsent={onGrantConsent}
                      onSaveMistake={onSaveMistake}
                      onEvaluationComplete={(res) =>
                        onPracticeLogged?.(res.overallScore ?? undefined)
                      }
                    />
                  )}
                </div>
              )}
              </div>
            );
          })}
        </div>
      )}

      {audioError && (
        <p className="text-xs text-red-600 dark:text-red-400">{audioError}</p>
      )}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Download,
  Edit3,
  FileCheck2,
  FilePlus2,
  FileText,
  Globe,
  Loader2,
  Lock,
  Mic,
  Printer,
  RefreshCw,
  Save,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { parseApiJson } from '../lib/apiClient';
import { fileToBase64, tryExtractLessonTextLocally } from '../lib/clientFileExtractor';
import {
  InteractiveLessonReader,
  isDefaultSpeakableSentence,
} from './InteractiveLessonReader';
import { LESSON_REVIEW_SELECT_TAG, LessonReviewBadge } from './LessonReviewBadge';
import { MathFormula } from './MathFormula';
import { SentencePhonetics } from './SentencePhonetics';
import { SpeakButton } from './SpeakButton';
import type {
  BilingualSection,
  EnglishLevel,
  LessonPlan,
  MistakeCategory,
  ReviewStatus,
  TeachingScriptLine,
  UserRole,
} from '../types/phyEnglish';

interface LessonStudioViewProps {
  lessons: LessonPlan[];
  activeLesson: LessonPlan;
  voiceId: string;
  speed: number;
  isAuthenticated: boolean;
  currentUserId?: string;
  canModerate?: boolean;
  userRole?: UserRole;
  reviewerName?: string;
  recordingConsent: boolean;
  startInCreateMode?: boolean;
  onSelectLesson: (lesson: LessonPlan) => void;
  onSaveNewLesson: (
    plan: Omit<LessonPlan, 'id' | 'ownerId' | 'ownerName' | 'createdAt' | 'updatedAt' | 'isDemo'>
  ) => Promise<LessonPlan | null>;
  onUpdateLesson: (planId: string, updates: Partial<LessonPlan>) => Promise<void>;
  onDeleteLesson: (planId: string) => Promise<void>;
  onPracticeLesson: (lesson: LessonPlan, targetZone?: 'terms' | 'lesson-sentences') => void;
  onSectionEdited?: (lessonId: string, sectionId: string) => void;
  onGrantConsent: () => void;
  onSaveMistake: (mistake: {
    category: MistakeCategory;
    spokenContent: string;
    suggestedCorrection: string;
    explanationVi: string;
  }) => Promise<void>;
  onRequestSignIn: () => void;
}

function normalizeMatchTokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9à-ỹ\s]/gi, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

function syncTeachingScriptWithEditedSection(
  currentScript: TeachingScriptLine[],
  oldSection: BilingualSection,
  newSection: BilingualSection
): TeachingScriptLine[] {
  const enLines = newSection.contentEn
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const viLines = newSection.contentVi
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const speakableEn: string[] = [];
  const speakableVi: string[] = [];
  enLines.forEach((enLine, idx) => {
    const viLine = viLines[idx] || '';
    if (isDefaultSpeakableSentence(enLine, viLine)) {
      speakableEn.push(enLine);
      if (viLine) speakableVi.push(viLine);
    }
  });

  const syncedEnglish = (
    speakableEn.length > 0 ? speakableEn : enLines
  )
    .join(' ')
    .trim();
  const syncedViCue = (
    speakableVi.length > 0 ? speakableVi : viLines
  )
    .join(' ')
    .trim()
    .slice(0, 260);

  if (!syncedEnglish) return currentScript;

  const syncId = `scr-sync-${newSection.id}`;
  const existingIdxBySyncId = currentScript.findIndex((line) => line.id === syncId);
  if (existingIdxBySyncId >= 0) {
    return currentScript.map((line, idx) =>
      idx === existingIdxBySyncId
        ? {
            ...line,
            stage: newSection.headingVi,
            vietnameseCue: syncedViCue || newSection.headingVi,
            englishSpeech: syncedEnglish,
            ipa: undefined,
          }
        : line
    );
  }

  // Try matching an existing script entry by stage similarity or word overlap with the old section
  const oldEnTokens = normalizeMatchTokens(oldSection.contentEn);
  const oldHeadingNorm = oldSection.headingVi.toLowerCase();
  let bestIdx = -1;
  let bestScore = 0;

  currentScript.forEach((line, idx) => {
    const stageNorm = line.stage.toLowerCase().trim();
    let score = 0;
    if (
      stageNorm.length >= 4 &&
      (oldHeadingNorm.includes(stageNorm) || stageNorm.includes(oldHeadingNorm))
    ) {
      score += 0.55;
    }
    const lineTokens = normalizeMatchTokens(line.englishSpeech);
    if (lineTokens.size > 0 && oldEnTokens.size > 0) {
      let overlap = 0;
      lineTokens.forEach((tok) => {
        if (oldEnTokens.has(tok)) overlap += 1;
      });
      score += overlap / Math.min(lineTokens.size, oldEnTokens.size);
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  if (bestIdx >= 0 && bestScore >= 0.42) {
    return currentScript.map((line, idx) =>
      idx === bestIdx
        ? {
            ...line,
            vietnameseCue: syncedViCue || line.vietnameseCue,
            englishSpeech: syncedEnglish,
            ipa: undefined,
          }
        : line
    );
  }

  // Otherwise append a dedicated synced script entry for this edited section
  return [
    ...currentScript,
    {
      id: syncId,
      stage: newSection.headingVi.slice(0, 80),
      vietnameseCue: syncedViCue || newSection.headingVi,
      englishSpeech: syncedEnglish,
      deliveryTipVi: 'Đọc rõ ràng, nhấn trọng âm các từ khóa Vật lí trong đoạn vừa chỉnh sửa.',
    },
  ];
}

const REVIEW_STATUS_LABEL: Record<ReviewStatus, string> = {
  ai_draft: 'AI tạo bản nháp (chưa đối chiếu)',
  pending_review: 'Chờ học sinh trợ giảng kiểm duyệt đối chiếu bản gốc',
  mentor_reviewed: 'Đã được Trợ giảng kiểm duyệt đối chiếu với giáo án gốc giáo viên gửi',
  teacher_verified: 'Đã được Trợ giảng đối chiếu bản gốc & Giáo viên xác nhận chuyên môn',
};

const TEXTBOOKS = [
  'Kết nối tri thức với cuộc sống',
  'Chân trời sáng tạo',
  'Cánh diều',
  'Chương trình song ngữ / Tài liệu nhà trường',
];

export function LessonStudioView({
  lessons,
  activeLesson,
  voiceId,
  speed,
  isAuthenticated,
  currentUserId,
  canModerate = false,
  userRole,
  reviewerName,
  recordingConsent,
  startInCreateMode = false,
  onSelectLesson,
  onSaveNewLesson,
  onUpdateLesson,
  onDeleteLesson,
  onPracticeLesson,
  onSectionEdited,
  onGrantConsent,
  onSaveMistake,
  onRequestSignIn,
}: LessonStudioViewProps) {
  const [mode, setMode] = useState<'view' | 'community' | 'create'>(
    startInCreateMode ? 'create' : 'view'
  );
  useEffect(() => {
    if (startInCreateMode) {
      setMode('create');
    }
  }, [startInCreateMode]);
  const [activeTab, setActiveTab] = useState<'bilingual' | 'reference' | 'script'>('bilingual');

  // Creation form state
  const [grade, setGrade] = useState<'10' | '11' | '12'>('10');
  const [textbook, setTextbook] = useState(TEXTBOOKS[0]);
  const [lessonTitle, setLessonTitle] = useState('');
  const [periods, setPeriods] = useState(2);
  const [englishLevel, setEnglishLevel] = useState<EnglishLevel>('basic');
  const [englishRatio, setEnglishRatio] = useState(60);
  const [sourceText, setSourceText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Edit / Copy / Export states
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editDraftHeadingVi, setEditDraftHeadingVi] = useState('');
  const [editDraftHeadingEn, setEditDraftHeadingEn] = useState('');
  const [editDraftVi, setEditDraftVi] = useState('');
  const [editDraftEn, setEditDraftEn] = useState('');
  const [autoSyncEn, setAutoSyncEn] = useState(true);
  const [translatingSection, setTranslatingSection] = useState(false);
  const [sectionSyncStatus, setSectionSyncStatus] = useState<'idle' | 'pending' | 'syncing' | 'synced' | 'error'>('idle');
  const [sectionSyncError, setSectionSyncError] = useState<string | null>(null);
  const lastSyncedViRef = useRef<{ headingVi: string; contentVi: string }>({
    headingVi: '',
    contentVi: '',
  });
  const syncAbortRef = useRef<AbortController | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const inFlightSyncRef = useRef<{
    sectionId: string;
    headingVi: string;
    contentVi: string;
    promise: Promise<{ headingEn: string; contentEn: string } | null>;
  } | null>(null);
  const [quickSyncingSectionId, setQuickSyncingSectionId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [reconverting, setReconverting] = useState(false);
  const [showSourceText, setShowSourceText] = useState(false);
  const [quickReviewNote, setQuickReviewNote] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [replacingLesson, setReplacingLesson] = useState<LessonPlan | null>(null);
  const [publishAsProject, setPublishAsProject] = useState(false);
  const [shareToCommunityOnCreate, setShareToCommunityOnCreate] = useState(false);
  const [communityGradeFilter, setCommunityGradeFilter] = useState<'all' | '10' | '11' | '12'>('all');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isLessonOwnedByCurrentUser = (lesson: LessonPlan) => {
    if (lesson.isDemo) return false;
    if (lesson.id.startsWith('session_')) return true;
    return Boolean(currentUserId && lesson.ownerId === currentUserId);
  };
  const isProjectPublishedLesson = (lesson: LessonPlan) =>
    Boolean(lesson.isDemo || lesson.publishedByProject);
  const isCommunitySharedLesson = (lesson: LessonPlan) =>
    !lesson.isDemo && !lesson.publishedByProject && Boolean(lesson.sharedToCommunity);
  const canManageLesson = (lesson: LessonPlan) =>
    !lesson.isDemo && (isLessonOwnedByCurrentUser(lesson) || userRole === 'admin');

  const userUploadedLessons = lessons.filter((l) => canManageLesson(l));
  const ownPrivateLessons = lessons.filter(
    (l) => !l.isDemo && !l.publishedByProject && !l.sharedToCommunity && isLessonOwnedByCurrentUser(l)
  );
  const projectTeamLessons = lessons.filter((l) => isProjectPublishedLesson(l));
  const communitySharedLessons = lessons.filter((l) => isCommunitySharedLesson(l));
  const filteredCommunityLessons =
    communityGradeFilter === 'all'
      ? communitySharedLessons
      : communitySharedLessons.filter((l) => l.grade === communityGradeFilter);
  const canManageActiveLesson = canManageLesson(activeLesson);
  const canEditBilingualSections = canManageActiveLesson || Boolean(activeLesson.isDemo);
  const canToggleProjectPublish =
    canModerate && canManageActiveLesson && isAuthenticated && !activeLesson.id.startsWith('session_');
  const canToggleCommunityShare =
    canManageActiveLesson &&
    isAuthenticated &&
    !activeLesson.id.startsWith('session_') &&
    !activeLesson.publishedByProject;

  const startReplaceLesson = (lesson: LessonPlan) => {
    setReplacingLesson(lesson);
    setGrade(lesson.grade);
    setTextbook(lesson.textbook || TEXTBOOKS[0]);
    setLessonTitle('');
    setSourceText('');
    setUploadedFileName(null);
    setError(null);
    setNotice(null);
    setConfirmDeleteId(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setMode('create');
  };

  const handleConfirmDeleteLesson = async (planId: string) => {
    setDeletingId(planId);
    setError(null);
    try {
      await onDeleteLesson(planId);
      setConfirmDeleteId(null);
      setNotice('Đã gỡ bỏ giáo án thành công. Thầy/cô có thể tải lên giáo án mới bất cứ lúc nào.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gỡ bỏ giáo án.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleFileUpload = async (file: File) => {
    setError(null);
    setNotice(null);
    if (file.size > 25 * 1024 * 1024) {
      setError(
        `Tệp "${file.name}" nặng ${(file.size / (1024 * 1024)).toFixed(1)} MB, vượt quá giới hạn 25 MB. Thầy/cô vui lòng chọn tệp nhẹ hơn hoặc dán trực tiếp nội dung vào ô bên dưới.`
      );
      return;
    }
    setExtracting(true);
    try {
      // 1. Try instant local extraction in browser first (DOCX, PPTX, TXT, MD, RTF, simple DOC)
      //    — zero network upload needed, immune to proxy/multipart issues!
      const localText = await tryExtractLessonTextLocally(file).catch(() => null);
      if (localText && localText.length >= 10) {
        setSourceText(localText);
        setUploadedFileName(file.name);
        if (!lessonTitle.trim()) {
          setLessonTitle(file.name.replace(/\.[^.]+$/, ''));
        }
        setNotice(
          `Đã đọc ngay ${localText.length.toLocaleString('vi-VN')} kí tự từ tệp "${file.name}". Thầy/cô kiểm tra lại rồi bấm "Chuyển đổi sang giáo án song ngữ".`
        );
        return;
      }

      // 2. For PDF, images, or complex binary files, upload via JSON base64 (proxy-proof)
      //    with automatic fallback to multipart FormData.
      let data: { text?: string; fileName?: string };
      try {
        const dataBase64 = await fileToBase64(file);
        const res = await fetch('/api/lesson-plans/extract-base64', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            dataBase64,
          }),
        });
        data = await parseApiJson<{ text?: string; fileName?: string }>(
          res,
          'Không thể đọc nội dung tệp giáo án.'
        );
      } catch (base64Err) {
        // Fallback to multipart only on transport/payload errors, not explicit format errors
        const msg = base64Err instanceof Error ? base64Err.message : '';
        if (msg.includes('chưa được hỗ trợ') || msg.includes('mã hóa nhị phân')) {
          throw base64Err;
        }
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/lesson-plans/extract', {
          method: 'POST',
          body: formData,
        });
        data = await parseApiJson<{ text?: string; fileName?: string }>(
          res,
          msg || 'Không thể đọc nội dung tệp giáo án.'
        );
      }

      if (!data.text) {
        throw new Error('Không thể đọc nội dung tệp giáo án.');
      }
      setSourceText(data.text);
      setUploadedFileName(data.fileName || file.name);
      if (!lessonTitle.trim()) {
        setLessonTitle((data.fileName || file.name).replace(/\.[^.]+$/, ''));
      }
      setNotice(
        `Đã trích xuất thành công ${data.text.length.toLocaleString('vi-VN')} kí tự từ tệp "${data.fileName || file.name}". Thầy/cô kiểm tra lại rồi bấm "Chuyển đổi sang giáo án song ngữ".`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi đọc tệp giáo án.');
    } finally {
      setExtracting(false);
    }
  };

  const handleConvertLesson = async () => {
    setError(null);
    setNotice(null);
    if (!lessonTitle.trim()) {
      setError('Vui lòng nhập tên bài học.');
      return;
    }
    if (sourceText.trim().length < 20) {
      setError('Vui lòng tải lên tệp giáo án hoặc dán nội dung giáo án tiếng Việt (tối thiểu 20 kí tự).');
      return;
    }

    setConverting(true);
    try {
      const res = await fetch('/api/ai/convert-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceText,
          grade,
          textbook,
          lessonTitle: lessonTitle.trim(),
          periods,
          englishLevel,
          englishRatio,
        }),
      });
      const data = await parseApiJson<Partial<LessonPlan>>(
        res,
        'Chuyển đổi giáo án song ngữ không thành công.'
      );

      const newPlanPayload: Omit<
        LessonPlan,
        'id' | 'ownerId' | 'ownerName' | 'createdAt' | 'updatedAt' | 'isDemo'
      > = {
        title: lessonTitle.trim(),
        grade,
        textbook,
        periods,
        englishLevel,
        englishRatio,
        sourceText,
        reviewStatus: 'ai_draft',
        sharedForReview: false,
        publishedByProject: Boolean(canModerate && publishAsProject),
        sharedToCommunity: Boolean(
          isAuthenticated && !publishAsProject && shareToCommunityOnCreate
        ),
        bilingualSections: data.bilingualSections || [],
        teachingScript: data.teachingScript || [],
        terms: data.terms || [],
        formulas: data.formulas || [],
        laws: data.laws || [],
        classroomPhrases: data.classroomPhrases || [],
        studentQuestions: data.studentQuestions || [],
        practiceRoadmap: data.practiceRoadmap || [],
        verificationFlags: data.verificationFlags || [],
      };

      const saved = await onSaveNewLesson(newPlanPayload);
      if (saved) {
        const oldToReplace = replacingLesson;
        if (oldToReplace && oldToReplace.id !== saved.id) {
          try {
            await onDeleteLesson(oldToReplace.id);
          } catch {
            // Keep new lesson active even if old delete fails
          }
          setReplacingLesson(null);
        }
        onSelectLesson(saved);
        setMode('view');
        setActiveTab('bilingual');
        setNotice(
          oldToReplace
            ? `Đã thay thế giáo án cũ (“${oldToReplace.title}”) bằng giáo án mới thành công.`
            : isAuthenticated
              ? 'Đã chuyển đổi và lưu giáo án song ngữ vào tài khoản của thầy/cô.'
              : 'Đã chuyển đổi giáo án song ngữ trong phiên hiện tại. Đăng nhập Google để lưu lâu dài lên đám mây.'
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối khi chuyển đổi giáo án.');
    } finally {
      setConverting(false);
    }
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setError('Trình duyệt không cho phép sao chép tự động.');
    }
  };

  const handleExportDocx = async () => {
    setExportingDocx(true);
    setError(null);
    try {
      const res = await fetch('/api/lesson-plans/export-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: activeLesson.title,
          grade: activeLesson.grade,
          textbook: activeLesson.textbook,
          periods: activeLesson.periods,
          ownerName: activeLesson.ownerName,
          reviewStatus: activeLesson.reviewStatus,
          reviewedBy: activeLesson.reviewedBy,
          reviewNotes: activeLesson.reviewNotes,
          bilingualSections: activeLesson.bilingualSections,
          teachingScript: activeLesson.teachingScript,
          terms: activeLesson.terms,
          formulas: activeLesson.formulas,
          laws: activeLesson.laws,
        }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || 'Không thể xuất file Word.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `PHY-ENGLISH-${activeLesson.title.slice(0, 40)}.docx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xuất file Word thất bại.');
    } finally {
      setExportingDocx(false);
    }
  };

  const translateEditedSection = useCallback(
    async (
      section: BilingualSection,
      headingViInput: string,
      contentViInput: string,
      currentHeadingEn: string,
      currentContentEn: string
    ): Promise<{ headingEn: string; contentEn: string } | null> => {
      if (!contentViInput.trim()) return null;

      // Reuse existing in-flight request if it's already translating this exact text
      if (
        inFlightSyncRef.current &&
        inFlightSyncRef.current.sectionId === section.id &&
        inFlightSyncRef.current.headingVi === headingViInput &&
        inFlightSyncRef.current.contentVi === contentViInput
      ) {
        return inFlightSyncRef.current.promise;
      }

      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      syncAbortRef.current?.abort();
      const controller = new AbortController();
      syncAbortRef.current = controller;

      setTranslatingSection(true);
      setSectionSyncStatus('syncing');
      setSectionSyncError(null);

      const runPromise = (async (): Promise<{ headingEn: string; contentEn: string } | null> => {
        try {
          const res = await fetch('/api/ai/translate-section', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              headingVi: headingViInput,
              contentVi: contentViInput,
              previousHeadingVi: section.headingVi,
              previousHeadingEn: currentHeadingEn || section.headingEn,
              previousContentVi: section.contentVi,
              previousContentEn: currentContentEn || section.contentEn,
              grade: activeLesson.grade,
              textbook: activeLesson.textbook,
              lessonTitle: activeLesson.title,
              englishLevel: activeLesson.englishLevel,
            }),
          });

          const data = await parseApiJson<{ headingEn?: string; contentEn?: string }>(
            res,
            'Không thể tự động dịch lại cột tiếng Anh.'
          );

          if (controller.signal.aborted) return null;

          const nextHeadingEn = (data.headingEn || currentHeadingEn || section.headingEn).trim();
          const nextContentEn = (data.contentEn || currentContentEn).trim();
          setEditDraftHeadingEn(nextHeadingEn);
          setEditDraftEn(nextContentEn);
          lastSyncedViRef.current = {
            headingVi: headingViInput,
            contentVi: contentViInput,
          };
          setSectionSyncStatus('synced');
          return { headingEn: nextHeadingEn, contentEn: nextContentEn };
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            return null;
          }
          setSectionSyncStatus('error');
          setSectionSyncError(
            err instanceof Error ? err.message : 'Không thể tự động dịch cột tiếng Anh.'
          );
          return null;
        } finally {
          if (syncAbortRef.current === controller) {
            setTranslatingSection(false);
            inFlightSyncRef.current = null;
          }
        }
      })();

      inFlightSyncRef.current = {
        sectionId: section.id,
        headingVi: headingViInput,
        contentVi: contentViInput,
        promise: runPromise,
      };

      return runPromise;
    },
    [activeLesson.englishLevel, activeLesson.grade, activeLesson.textbook, activeLesson.title]
  );

  // One-click re-sync of an already-saved section directly from read view
  const handleQuickResyncSection = async (section: BilingualSection) => {
    setQuickSyncingSectionId(section.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/ai/translate-section', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headingVi: section.headingVi,
          contentVi: section.contentVi,
          previousHeadingVi: section.headingVi,
          previousHeadingEn: section.headingEn,
          previousContentVi: section.contentVi,
          previousContentEn: section.contentEn,
          grade: activeLesson.grade,
          textbook: activeLesson.textbook,
          lessonTitle: activeLesson.title,
          englishLevel: activeLesson.englishLevel,
        }),
      });
      const data = await parseApiJson<{ headingEn?: string; contentEn?: string }>(
        res,
        'Không thể dịch đồng bộ mục này.'
      );
      const nextSection: BilingualSection = {
        ...section,
        headingEn: (data.headingEn || section.headingEn).trim(),
        contentEn: (data.contentEn || section.contentEn).trim(),
      };
      const updated = activeLesson.bilingualSections.map((s) =>
        s.id === section.id ? nextSection : s
      );
      const syncedScript = syncTeachingScriptWithEditedSection(
        activeLesson.teachingScript || [],
        section,
        nextSection
      );
      await onUpdateLesson(activeLesson.id, {
        bilingualSections: updated,
        teachingScript: syncedScript,
      });
      onSectionEdited?.(activeLesson.id, section.id);
      setNotice(
        `Đã dịch đồng bộ cột tiếng Anh và cập nhật sang mục Luyện đọc giáo án cho "${section.headingVi}".`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể dịch đồng bộ mục này.');
    } finally {
      setQuickSyncingSectionId(null);
    }
  };

  // Debounced auto-translation whenever the teacher edits the Vietnamese heading or content
  useEffect(() => {
    if (!editingSectionId || !autoSyncEn) return;
    const section = activeLesson.bilingualSections.find((s) => s.id === editingSectionId);
    if (!section) return;

    const hasViChanged =
      editDraftHeadingVi !== lastSyncedViRef.current.headingVi ||
      editDraftVi !== lastSyncedViRef.current.contentVi;
    if (!hasViChanged || !editDraftVi.trim()) return;

    setSectionSyncStatus('pending');
    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(() => {
      syncTimerRef.current = null;
      void translateEditedSection(
        section,
        editDraftHeadingVi,
        editDraftVi,
        editDraftHeadingEn,
        editDraftEn
      );
    }, 750);

    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
    };
  }, [
    editingSectionId,
    autoSyncEn,
    editDraftHeadingVi,
    editDraftVi,
    activeLesson.bilingualSections,
    translateEditedSection,
    // Intentionally omit editDraftHeadingEn / editDraftEn so manual English tweaks don't re-trigger translation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ]);

  // Cancel in-flight translation when switching lesson or closing editor
  useEffect(() => {
    if (!editingSectionId) {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      syncAbortRef.current?.abort();
      inFlightSyncRef.current = null;
      setTranslatingSection(false);
      setSectionSyncStatus('idle');
      setSectionSyncError(null);
    }
  }, [editingSectionId]);

  useEffect(() => {
    setEditingSectionId(null);
  }, [activeLesson.id]);

  const handleSaveSectionEdit = async (section: BilingualSection, skipAutoSync = false) => {
    setSavingUpdate(true);
    setError(null);
    try {
      let finalHeadingEn = editDraftHeadingEn;
      let finalContentEn = editDraftEn;

      const hasUnsyncedViChanges =
        !skipAutoSync &&
        autoSyncEn &&
        editDraftVi.trim().length > 0 &&
        (editDraftHeadingVi !== lastSyncedViRef.current.headingVi ||
          editDraftVi !== lastSyncedViRef.current.contentVi);

      if (hasUnsyncedViChanges) {
        const translated = await translateEditedSection(
          section,
          editDraftHeadingVi,
          editDraftVi,
          editDraftHeadingEn,
          editDraftEn
        );
        if (!translated) {
          // Do NOT silently close & save stale untranslated English — keep editor open so teacher sees the error and can retry
          return false;
        }
        finalHeadingEn = translated.headingEn;
        finalContentEn = translated.contentEn;
      }

      const nextSection: BilingualSection = {
        ...section,
        headingVi: editDraftHeadingVi.trim() || section.headingVi,
        headingEn: finalHeadingEn.trim() || section.headingEn,
        contentVi: editDraftVi,
        contentEn: finalContentEn,
      };
      const updated = activeLesson.bilingualSections.map((s) =>
        s.id === section.id ? nextSection : s
      );
      const syncedScript = syncTeachingScriptWithEditedSection(
        activeLesson.teachingScript || [],
        section,
        nextSection
      );
      await onUpdateLesson(activeLesson.id, {
        bilingualSections: updated,
        teachingScript: syncedScript,
      });
      onSectionEdited?.(activeLesson.id, section.id);
      setEditingSectionId(null);
      setNotice(
        activeLesson.isDemo
          ? 'Đã lưu chỉnh sửa, đồng bộ song ngữ Việt – Anh và tự động cập nhật sang mục Luyện đọc giáo án.'
          : 'Đã lưu chỉnh sửa, đồng bộ song ngữ Việt – Anh và cập nhật ngay sang mục Luyện đọc giáo án.'
      );
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu chỉnh sửa.');
      return false;
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleGoToPractice = async (targetZone?: 'terms' | 'lesson-sentences') => {
    if (editingSectionId) {
      const openSec = activeLesson.bilingualSections.find((s) => s.id === editingSectionId);
      if (openSec) {
        const savedOk = await handleSaveSectionEdit(openSec);
        if (!savedOk) return;
      }
    }
    onPracticeLesson(activeLesson, targetZone);
  };

  const handleReconvertFullLesson = async () => {
    if (activeLesson.isDemo || !activeLesson.sourceText?.trim()) return;
    setError(null);
    setNotice(null);
    setReconverting(true);
    try {
      const res = await fetch('/api/ai/convert-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceText: activeLesson.sourceText,
          grade: activeLesson.grade,
          textbook: activeLesson.textbook,
          lessonTitle: activeLesson.title,
          periods: activeLesson.periods,
          englishLevel: activeLesson.englishLevel,
          englishRatio: activeLesson.englishRatio,
        }),
      });
      const data = await parseApiJson<Partial<LessonPlan>>(
        res,
        'Không thể chuyển đổi lại toàn văn giáo án.'
      );
      await onUpdateLesson(activeLesson.id, {
        bilingualSections: data.bilingualSections || activeLesson.bilingualSections,
        teachingScript: data.teachingScript || activeLesson.teachingScript,
        terms: data.terms || activeLesson.terms,
        formulas: data.formulas || activeLesson.formulas,
        laws: data.laws || activeLesson.laws,
        classroomPhrases: data.classroomPhrases || activeLesson.classroomPhrases,
        studentQuestions: data.studentQuestions || activeLesson.studentQuestions,
        practiceRoadmap: data.practiceRoadmap || activeLesson.practiceRoadmap,
        verificationFlags: data.verificationFlags || [],
      });
      setNotice(
        `Đã chuyển đổi lại toàn văn giáo án đầy đủ (${(data.bilingualSections || []).length} mục song ngữ 2 cột).`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Lỗi khi chuyển đổi lại toàn văn giáo án.'
      );
    } finally {
      setReconverting(false);
    }
  };

  const handleSubmitForMentorReview = async () => {
    if (!isAuthenticated) {
      onRequestSignIn();
      return;
    }
    if (activeLesson.isDemo) {
      setNotice('Hãy tạo giáo án của riêng thầy/cô trước khi gửi cho học sinh trợ giảng kiểm duyệt.');
      return;
    }
    setSavingUpdate(true);
    try {
      await onUpdateLesson(activeLesson.id, {
        sharedForReview: true,
        reviewStatus: 'pending_review',
      });
      setNotice('Đã gửi giáo án vào hàng chờ kiểm duyệt đối chiếu bản gốc của đội ngũ 5 học sinh trợ giảng.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không gửi được yêu cầu kiểm duyệt.');
    } finally {
      setSavingUpdate(false);
    }
  };

  const canStampDirectly =
    !activeLesson.isDemo &&
    canModerate &&
    (userRole === 'admin' || activeLesson.sharedForReview);

  const handleDirectModeratorStamp = async (nextStatus: 'mentor_reviewed' | 'teacher_verified') => {
    if (!canStampDirectly) return;
    setError(null);
    setNotice(null);
    setSavingUpdate(true);
    try {
      const roleLabel =
        userRole === 'guiding_teacher'
          ? 'Giáo viên hướng dẫn'
          : userRole === 'admin'
            ? 'Quản trị viên · Trợ giảng'
            : 'Học sinh trợ giảng';
      const note =
        quickReviewNote.trim() ||
        `Đã kiểm duyệt đối chiếu trực tiếp với giáo án gốc giáo viên gửi (${(activeLesson.sourceText || '').length.toLocaleString('vi-VN')} kí tự, ${activeLesson.bilingualSections.length} mục song ngữ).`;
      await onUpdateLesson(activeLesson.id, {
        sharedForReview: true,
        reviewStatus: nextStatus,
        reviewedBy: `${reviewerName || 'Trợ giảng PHY-ENGLISH'} (${roleLabel})`,
        reviewNotes: note,
      });
      setQuickReviewNote('');
      setNotice(
        nextStatus === 'teacher_verified'
          ? 'Đã gắn mác Trợ giảng đối chiếu bản gốc & Giáo viên xác nhận chuyên môn cho giáo án này.'
          : 'Đã gắn mác Trợ giảng kiểm duyệt đối chiếu với giáo án gốc giáo viên gửi.'
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể gắn mác kiểm duyệt cho giáo án.'
      );
    } finally {
      setSavingUpdate(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Mode Switch */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold text-[#101827] dark:text-white">
            Giáo án song ngữ của tôi
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Mỗi giáo viên chỉ xem được giáo án riêng của mình, các bài do nhóm dự án PHY-ENGLISH phát hành và các giáo án đồng nghiệp tự nguyện chia sẻ lên Kho dùng chung.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('view')}
            className={`min-h-[42px] whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              mode === 'view'
                ? 'bg-[#101827] text-white dark:bg-white dark:text-[#101827]'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Xem giáo án ({lessons.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('community')}
            className={`inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              mode === 'community'
                ? 'bg-emerald-700 text-white'
                : 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Kho dùng chung ({communitySharedLessons.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('create');
              setError(null);
            }}
            className={`inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              mode === 'create'
                ? 'bg-[#164E78] text-white'
                : 'bg-[#164E78] text-white hover:bg-[#123f61]'
            }`}
          >
            <FilePlus2 className="h-4 w-4" />
            <span>+ Tải tệp / Tạo giáo án mới</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {mode === 'create' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Upload & Paste Panel */}
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#111827]">
            {replacingLesson && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                <span>
                  Đang thay thế giáo án: <strong>Vật lí {replacingLesson.grade} – {replacingLesson.title}</strong>. Sau khi chuyển đổi xong giáo án mới, bản cũ sẽ tự động được gỡ bỏ.
                </span>
                <button
                  type="button"
                  onClick={() => setReplacingLesson(null)}
                  className="font-semibold underline hover:opacity-80"
                >
                  Hủy chế độ thay thế
                </button>
              </div>
            )}
            <div>
              <h2 className="text-base font-semibold text-[#101827] dark:text-white">
                1. Tải lên hoặc dán giáo án tiếng Việt
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Hỗ trợ Word (<strong>.docx, .doc</strong>), PowerPoint (<strong>.pptx</strong>), <strong>.pdf</strong>, ảnh chụp (<strong>.png, .jpg</strong>) và văn bản (<strong>.txt, .rtf</strong>) tối đa 25 MB. AI giữ nguyên mục tiêu, tiến trình bài dạy, công thức và kí hiệu Vật lí.
              </p>
            </div>

            <div className="space-y-2.5">
              <div
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingFile(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isDraggingFile) setIsDraggingFile(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (e.currentTarget === e.target) setIsDraggingFile(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingFile(false);
                  if (extracting) return;
                  const droppedFile = e.dataTransfer.files?.[0];
                  if (droppedFile) {
                    void handleFileUpload(droppedFile);
                  }
                }}
                className={`relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
                  isDraggingFile
                    ? 'border-[#164E78] bg-[#164E78]/15 dark:border-[#38BDF8] dark:bg-[#38BDF8]/20'
                    : 'border-[#164E78]/45 bg-[#164E78]/5 hover:border-[#164E78] hover:bg-[#164E78]/10 dark:border-[#38BDF8]/45 dark:bg-[#38BDF8]/10 dark:hover:bg-[#38BDF8]/15'
                } ${extracting ? 'pointer-events-none opacity-65' : ''}`}
              >
                <input
                  id="lesson-file-upload-input"
                  ref={fileInputRef}
                  type="file"
                  disabled={extracting}
                  title="Chọn tệp giáo án từ máy tính"
                  accept=".docx,.doc,.pdf,.pptx,.txt,.rtf,.md,.png,.jpg,.jpeg,.webp,image/*"
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                  onClick={(e) => {
                    e.currentTarget.value = '';
                  }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFileUpload(file);
                  }}
                />
                {extracting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin text-[#164E78] dark:text-[#38BDF8]" />
                    <span className="text-sm font-semibold text-[#164E78] dark:text-[#38BDF8]">
                      Đang trích xuất nội dung từ tệp giáo án...
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="h-5 w-5 text-[#164E78] dark:text-[#38BDF8]" />
                    <span className="text-sm font-semibold text-[#164E78] dark:text-[#38BDF8]">
                      {isDraggingFile
                        ? 'Thả tệp giáo án vào đây ngay'
                        : uploadedFileName
                          ? 'Kéo thả tệp khác vào đây hoặc bấm để chọn tệp'
                          : 'Bấm vào đây để chọn tệp hoặc kéo thả tệp giáo án vào'}
                    </span>
                    <span className="text-xs text-slate-600 dark:text-slate-400">
                      DOCX · DOC · PPTX · PDF · Ảnh chụp (.png, .jpg) · TXT · RTF (tối đa 25 MB)
                    </span>
                  </>
                )}
              </div>

              {uploadedFileName && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900/70">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                    <FileText className="h-3.5 w-3.5 text-[#164E78] dark:text-[#38BDF8]" />
                    {uploadedFileName}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadedFileName(null);
                      setSourceText('');
                      setLessonTitle('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Gỡ tệp này</span>
                  </button>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[#101827] dark:text-slate-200">
                Nội dung giáo án tiếng Việt
              </label>
              <textarea
                rows={13}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDrop={(e) => {
                  const droppedFile = e.dataTransfer.files?.[0];
                  if (droppedFile) {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDraggingFile(false);
                    if (!extracting) void handleFileUpload(droppedFile);
                  }
                }}
                placeholder="Kéo thả tệp giáo án vào khung trên hoặc dán trực tiếp nội dung giáo án tiếng Việt tại đây (mục tiêu, hoạt động khởi động, hình thành kiến thức, công thức, thí nghiệm, luyện tập)..."
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-[#101827] focus:border-[#164E78] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-[#38BDF8]"
              />
            </div>
          </div>

          {/* Configuration Panel */}
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-base font-semibold text-[#101827] dark:text-white">
              2. Thiết lập lớp học & Mức độ song ngữ
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Tên bài học
                </label>
                <input
                  type="text"
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="VD: Bài 14: Định luật 1 Newton"
                  className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#101827] focus:border-[#164E78] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Khối lớp
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value as '10' | '11' | '12')}
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="10">Vật lí 10</option>
                    <option value="11">Vật lí 11</option>
                    <option value="12">Vật lí 12</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Số tiết
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={periods}
                    onChange={(e) => setPeriods(Number(e.target.value) || 1)}
                    className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-mono-tabular text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Bộ sách giáo khoa
                </label>
                <select
                  value={textbook}
                  onChange={(e) => setTextbook(e.target.value)}
                  className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {TEXTBOOKS.map((tb) => (
                    <option key={tb} value={tb}>
                      {tb}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Trình độ tiếng Anh mong muốn
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {[
                    { id: 'basic' as const, label: 'Cơ bản', hint: 'Câu ngắn, dễ nói' },
                    { id: 'intermediate' as const, label: 'Trung cấp', hint: 'Tự nhiên' },
                    { id: 'advanced' as const, label: 'Nâng cao', hint: 'Học thuật' },
                  ].map((lv) => (
                    <button
                      key={lv.id}
                      type="button"
                      onClick={() => setEnglishLevel(lv.id)}
                      className={`rounded-lg border p-2.5 text-left transition-colors ${
                        englishLevel === lv.id
                          ? 'border-[#164E78] bg-[#164E78]/8 text-[#164E78] dark:border-[#38BDF8] dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <p className="text-xs font-semibold">{lv.label}</p>
                      <p className="mt-0.5 text-[11px] opacity-80">{lv.hint}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs">
                  <label className="font-medium text-slate-700 dark:text-slate-300">
                    Tỉ lệ sử dụng tiếng Anh trong tiết dạy
                  </label>
                  <span className="font-mono-tabular font-semibold text-[#164E78] dark:text-[#38BDF8]">
                    {englishRatio}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={englishRatio}
                  onChange={(e) => setEnglishRatio(Number(e.target.value))}
                  className="mt-2 w-full accent-[#164E78] dark:accent-[#38BDF8]"
                />
                <div className="mt-1 flex justify-between text-[11px] text-slate-500 font-mono-tabular">
                  <span>10% (Làm quen)</span>
                  <span>50% (Song ngữ)</span>
                  <span>100% (Toàn phần)</span>
                </div>
              </div>
              {isAuthenticated && !publishAsProject && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-[#101827] dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={shareToCommunityOnCreate}
                    onChange={(e) => setShareToCommunityOnCreate(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-emerald-700"
                  />
                  <span>
                    <strong>Tự nguyện chia sẻ lên Kho giáo án dùng chung</strong> — Đồng nghiệp giáo viên Vật lí khác có thể xem và tập luyện từ giáo án này (không thể sửa hay xóa bài của thầy/cô; thầy/cô có thể thu hồi về riêng tư bất cứ lúc nào).
                  </span>
                </label>
              )}
              {canModerate && isAuthenticated && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#164E78]/25 bg-[#164E78]/5 p-3 text-xs text-[#101827] dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={publishAsProject}
                    onChange={(e) => {
                      setPublishAsProject(e.target.checked);
                      if (e.target.checked) setShareToCommunityOnCreate(false);
                    }}
                    className="mt-0.5 h-4 w-4 rounded accent-[#164E78]"
                  />
                  <span>
                    <strong>Phát hành làm bài của nhóm dự án PHY-ENGLISH</strong> — Khi bật, mọi giáo viên truy cập ứng dụng đều có thể xem và luyện tập bài này (chỉ quản trị viên/trợ giảng mới sửa hoặc gỡ được).
                  </span>
                </label>
              )}
            </div>

            <button
              type="button"
              disabled={converting}
              onClick={handleConvertLesson}
              className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#164E78] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#123f61] disabled:opacity-60"
            >
              {converting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>AI đang chuyển đổi giáo án & đồng bộ ngữ liệu luyện nói...</span>
                </>
              ) : (
                <span>Chuyển đổi giáo án song ngữ bằng AI</span>
              )}
            </button>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Hệ thống tạo bộ hồ sơ dạy học 3 phần gọn gàng (Giáo án 2 cột chuẩn 5512 để in/nộp · Phụ lục tra cứu thuật ngữ – công thức – định luật · Kịch bản lời dẫn) và tự động nạp toàn bộ dữ liệu sang Phòng luyện phản xạ 5 khu.
            </p>
          </div>
        </div>
      ) : mode === 'community' ? (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/50 dark:bg-emerald-950/30">
            <div>
              <h2 className="text-base font-semibold text-[#101827] dark:text-white">
                Kho giáo án dùng chung — Giáo viên tự nguyện chia sẻ ({communitySharedLessons.length})
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Tổng hợp các giáo án Vật lí song ngữ do quý thầy/cô tự nguyện bấm chia sẻ để đồng nghiệp cùng tham khảo và luyện giảng. Giáo án cá nhân mặc định luôn ở chế độ riêng tư và chỉ hiển thị ở đây khi tác giả chủ động bật chia sẻ.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              {(['all', '10', '11', '12'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setCommunityGradeFilter(g)}
                  className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium ${
                    communityGradeFilter === g
                      ? 'bg-emerald-700 text-white'
                      : 'border border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {g === 'all' ? 'Tất cả khối' : `Lớp ${g}`}
                </button>
              ))}
            </div>
          </div>

          {filteredCommunityLessons.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#111827]">
              <Users className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 text-sm font-medium text-[#101827] dark:text-white">
                {communityGradeFilter === 'all'
                  ? 'Chưa có giáo án nào được chia sẻ lên Kho dùng chung.'
                  : `Chưa có giáo án Vật lí ${communityGradeFilter} nào trong Kho dùng chung.`}
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                Thầy/cô có thể tự nguyện đóng góp giáo án song ngữ của mình bằng cách bấm nút <strong>Chia sẻ kho dùng chung</strong> trên bài của mình, hoặc tạo bài mới và đánh dấu tùy chọn chia sẻ.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setMode('view')}
                  className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  Quay lại Giáo án của tôi
                </button>
                <button
                  type="button"
                  onClick={() => setMode('create')}
                  className="min-h-[40px] rounded-lg bg-[#164E78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123f61]"
                >
                  + Tạo & Chia sẻ giáo án đầu tiên
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredCommunityLessons.map((plan) => {
                const isMine = isLessonOwnedByCurrentUser(plan);
                return (
                  <div
                    key={plan.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          Vật lí {plan.grade} · {plan.textbook}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          Chia sẻ bởi: <strong className="text-[#101827] dark:text-slate-200">{plan.ownerName || 'Giáo viên Vật lí'}</strong>
                          {isMine ? ' (Bạn)' : ''}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-[#101827] dark:text-white">
                        {plan.title}
                      </h3>
                      <div className="mt-2">
                        <LessonReviewBadge lesson={plan} variant="compact" />
                      </div>
                      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 font-mono-tabular dark:text-slate-400">
                        <span>{plan.periods} tiết</span>
                        <span>·</span>
                        <span>{plan.englishRatio}% tiếng Anh</span>
                        <span>·</span>
                        <span>{plan.terms.length} thuật ngữ</span>
                        <span>·</span>
                        <span>{plan.formulas.length} công thức</span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectLesson(plan);
                          setMode('view');
                        }}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#101827] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#164E78] dark:text-[#38BDF8]" />
                        <span>Xem chi tiết</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onPracticeLesson(plan)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#164E78] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#123f61]"
                      >
                        <Mic className="h-3.5 w-3.5" />
                        <span>Luyện bài này</span>
                      </button>
                      {canManageLesson(plan) && isAuthenticated && (
                        <button
                          type="button"
                          disabled={savingUpdate}
                          onClick={async () => {
                            setSavingUpdate(true);
                            setError(null);
                            try {
                              await onUpdateLesson(plan.id, { sharedToCommunity: false });
                              setNotice('Đã thu hồi giáo án khỏi Kho dùng chung về chế độ riêng tư.');
                            } catch (err) {
                              setError(
                                err instanceof Error ? err.message : 'Không thể thu hồi chia sẻ.'
                              );
                            } finally {
                              setSavingUpdate(false);
                            }
                          }}
                          className="ml-auto inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                        >
                          <Lock className="h-3 w-3" />
                          <span>Thu hồi về riêng tư</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Quick Management Bar for Teacher's Uploaded Lessons */}
          {userUploadedLessons.length > 0 && (
            <div className="no-print rounded-2xl border border-[#164E78]/20 bg-white p-4 dark:border-[#38BDF8]/25 dark:bg-[#111827]">
              <p className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                Giáo án thầy/cô đã đăng lên ({userUploadedLessons.length}) — Bấm để xem, chia sẻ, thay thế hoặc gỡ bỏ
              </p>
              <div className="mt-2.5 space-y-2">
                {userUploadedLessons.map((plan) => (
                  <div
                    key={plan.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                      activeLesson.id === plan.id
                        ? 'border-[#164E78] bg-[#164E78]/5 dark:border-[#38BDF8] dark:bg-[#38BDF8]/10'
                        : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectLesson(plan)}
                      className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-left font-medium text-[#101827] hover:underline dark:text-white"
                    >
                      <span>Vật lí {plan.grade} – {plan.title}</span>
                      {plan.publishedByProject ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-[#164E78] dark:bg-sky-950/60 dark:text-[#38BDF8]">
                          <Globe className="h-3 w-3" />
                          Bài nhóm dự án (Mọi GV xem được)
                        </span>
                      ) : plan.sharedToCommunity ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          <Users className="h-3 w-3" />
                          Đang chia sẻ Kho dùng chung
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          <Lock className="h-3 w-3" />
                          Riêng tư của tôi
                        </span>
                      )}
                    </button>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isAuthenticated && !plan.id.startsWith('session_') && !plan.publishedByProject && (
                        <button
                          type="button"
                          disabled={savingUpdate}
                          onClick={async () => {
                            setSavingUpdate(true);
                            setError(null);
                            try {
                              const nextVal = !plan.sharedToCommunity;
                              await onUpdateLesson(plan.id, { sharedToCommunity: nextVal });
                              setNotice(
                                nextVal
                                  ? 'Đã chia sẻ giáo án lên Kho dùng chung cộng đồng giáo viên.'
                                  : 'Đã thu hồi giáo án khỏi Kho dùng chung về chế độ riêng tư.'
                              );
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : 'Không thể cập nhật trạng thái chia sẻ.'
                              );
                            } finally {
                              setSavingUpdate(false);
                            }
                          }}
                          className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2.5 py-1 font-medium disabled:opacity-60 ${
                            plan.sharedToCommunity
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'border-emerald-300/70 bg-white text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800/70 dark:bg-slate-900 dark:text-emerald-400'
                          }`}
                        >
                          {plan.sharedToCommunity ? (
                            <>
                              <Lock className="h-3 w-3" />
                              <span>Thu hồi về riêng tư</span>
                            </>
                          ) : (
                            <>
                              <Share2 className="h-3 w-3" />
                              <span>Chia sẻ kho dùng chung</span>
                            </>
                          )}
                        </button>
                      )}
                      {canModerate && isAuthenticated && !plan.id.startsWith('session_') && (
                        <button
                          type="button"
                          disabled={savingUpdate}
                          onClick={async () => {
                            setSavingUpdate(true);
                            setError(null);
                            try {
                              const nextVal = !plan.publishedByProject;
                              await onUpdateLesson(plan.id, { publishedByProject: nextVal });
                              setNotice(
                                nextVal
                                  ? 'Đã phát hành giáo án này thành bài của nhóm dự án cho tất cả giáo viên.'
                                  : 'Đã thu hồi giáo án khỏi nhóm dự án.'
                              );
                            } catch (err) {
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : 'Không thể cập nhật quyền hiển thị giáo án.'
                              );
                            } finally {
                              setSavingUpdate(false);
                            }
                          }}
                          className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2.5 py-1 font-medium disabled:opacity-60 ${
                            plan.publishedByProject
                              ? 'border-sky-300 bg-sky-50 text-[#164E78] hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/40 dark:text-[#38BDF8]'
                              : 'border-[#164E78]/30 bg-white text-[#164E78] hover:bg-[#164E78]/5 dark:border-[#38BDF8]/40 dark:bg-slate-900 dark:text-[#38BDF8]'
                          }`}
                        >
                          {plan.publishedByProject ? (
                            <>
                              <Lock className="h-3 w-3" />
                              <span>Gỡ khỏi bài dự án</span>
                            </>
                          ) : (
                            <>
                              <Globe className="h-3 w-3" />
                              <span>Đăng bài nhóm dự án</span>
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startReplaceLesson(plan)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#164E78]/30 bg-white px-2.5 py-1 font-medium text-[#164E78] hover:bg-[#164E78]/5 dark:border-[#38BDF8]/40 dark:bg-slate-900 dark:text-[#38BDF8]"
                      >
                        <Upload className="h-3 w-3" />
                        <span>Thay giáo án khác</span>
                      </button>
                      {confirmDeleteId === plan.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={deletingId === plan.id}
                            onClick={() => handleConfirmDeleteLesson(plan.id)}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                          >
                            {deletingId === plan.id && <Loader2 className="h-3 w-3 animate-spin" />}
                            <span>Xác nhận gỡ</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[32px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(plan.id)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:bg-slate-900 dark:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Gỡ bỏ</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Lesson Selector Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Chọn giáo án:
              </label>
              <select
                value={activeLesson.id}
                onChange={(e) => {
                  const found = lessons.find((l) => l.id === e.target.value);
                  if (found) onSelectLesson(found);
                }}
                className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {ownPrivateLessons.length > 0 && (
                  <optgroup label={`1. Bài của tôi (${ownPrivateLessons.length} · Riêng tư)`}>
                    {ownPrivateLessons.map((l) => (
                      <option key={l.id} value={l.id}>
                        {LESSON_REVIEW_SELECT_TAG[l.reviewStatus]} [CỦA TÔI] Vật lí {l.grade} – {l.title}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label={`2. Bài của nhóm dự án PHY-ENGLISH (${projectTeamLessons.length})`}>
                  {projectTeamLessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      {LESSON_REVIEW_SELECT_TAG[l.reviewStatus]} [NHÓM DỰ ÁN] Vật lí {l.grade} – {l.title}
                    </option>
                  ))}
                </optgroup>
                {communitySharedLessons.length > 0 && (
                  <optgroup label={`3. Kho dùng chung – GV tự nguyện chia sẻ (${communitySharedLessons.length})`}>
                    {communitySharedLessons.map((l) => (
                      <option key={l.id} value={l.id}>
                        {LESSON_REVIEW_SELECT_TAG[l.reviewStatus]} [DÙNG CHUNG] Vật lí {l.grade} – {l.title}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 no-print">
              <button
                type="button"
                onClick={() => void handleGoToPractice()}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#164E78] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#123f61]"
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Luyện bài này ngay</span>
              </button>
              <button
                type="button"
                disabled={exportingDocx}
                onClick={handleExportDocx}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {exportingDocx ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>Xuất Word (.docx)</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>In / Lưu PDF</span>
              </button>
              {canManageActiveLesson && (
                <>
                  {canToggleCommunityShare && (
                    <button
                      type="button"
                      disabled={savingUpdate}
                      onClick={async () => {
                        setSavingUpdate(true);
                        setError(null);
                        try {
                          const nextVal = !activeLesson.sharedToCommunity;
                          await onUpdateLesson(activeLesson.id, { sharedToCommunity: nextVal });
                          setNotice(
                            nextVal
                              ? 'Đã chia sẻ giáo án lên Kho dùng chung để cộng đồng giáo viên cùng tham khảo.'
                              : 'Đã thu hồi giáo án khỏi Kho dùng chung về chế độ riêng tư.'
                          );
                        } catch (err) {
                          setError(
                            err instanceof Error
                              ? err.message
                              : 'Không thể cập nhật trạng thái chia sẻ.'
                          );
                        } finally {
                          setSavingUpdate(false);
                        }
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                    >
                      {activeLesson.sharedToCommunity ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>Thu hồi khỏi Kho dùng chung</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="h-3.5 w-3.5" />
                          <span>Chia sẻ lên Kho dùng chung</span>
                        </>
                      )}
                    </button>
                  )}
                  {canToggleProjectPublish && (
                    <button
                      type="button"
                      disabled={savingUpdate}
                      onClick={async () => {
                        setSavingUpdate(true);
                        setError(null);
                        try {
                          const nextVal = !activeLesson.publishedByProject;
                          await onUpdateLesson(activeLesson.id, { publishedByProject: nextVal });
                          setNotice(
                            nextVal
                              ? 'Đã phát hành giáo án thành bài của nhóm dự án cho tất cả giáo viên.'
                              : 'Đã thu hồi giáo án khỏi bài nhóm dự án.'
                          );
                        } catch (err) {
                          setError(
                            err instanceof Error
                              ? err.message
                              : 'Không thể cập nhật quyền hiển thị giáo án.'
                          );
                        } finally {
                          setSavingUpdate(false);
                        }
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-semibold text-[#164E78] hover:bg-sky-100 disabled:opacity-60 dark:border-sky-800 dark:bg-sky-950/40 dark:text-[#38BDF8]"
                    >
                      {activeLesson.publishedByProject ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>Gỡ khỏi bài dự án</span>
                        </>
                      ) : (
                        <>
                          <Globe className="h-3.5 w-3.5" />
                          <span>Đăng bài nhóm dự án</span>
                        </>
                      )}
                    </button>
                  )}
                  {activeLesson.sourceText && (
                    <button
                      type="button"
                      disabled={reconverting}
                      onClick={handleReconvertFullLesson}
                      className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
                    >
                      {reconverting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {reconverting ? 'Đang dịch toàn văn...' : 'Dịch lại toàn văn 100%'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={savingUpdate || activeLesson.sharedForReview}
                    onClick={handleSubmitForMentorReview}
                    className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#164E78]/30 px-3 py-2 text-xs font-medium text-[#164E78] hover:bg-[#164E78]/5 disabled:opacity-60 dark:border-[#38BDF8]/40 dark:text-[#38BDF8]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>
                      {activeLesson.sharedForReview ? 'Đã gửi trợ giảng' : 'Gửi trợ giảng chuẩn hóa'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startReplaceLesson(activeLesson)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#164E78]/30 bg-white px-3 py-2 text-xs font-medium text-[#164E78] hover:bg-[#164E78]/5 dark:border-[#38BDF8]/40 dark:bg-slate-900 dark:text-[#38BDF8]"
                    title="Gỡ bài hiện tại và tải lên giáo án mới thay thế"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Thay giáo án khác</span>
                  </button>
                  {confirmDeleteId === activeLesson.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deletingId === activeLesson.id}
                        onClick={() => handleConfirmDeleteLesson(activeLesson.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                      >
                        {deletingId === activeLesson.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>Xác nhận gỡ bỏ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[40px] rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeLesson.id)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
                      title="Gỡ bỏ giáo án này"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Gỡ bỏ giáo án</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Metadata Header */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              {isProjectPublishedLesson(activeLesson) ? (
                <>
                  <span className="font-semibold text-[#164E78] dark:text-[#38BDF8]">
                    BÀI CỦA NHÓM DỰ ÁN PHY-ENGLISH
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              ) : isCommunitySharedLesson(activeLesson) ? (
                <>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    KHO DÙNG CHUNG · CHIA SẺ BỞI {activeLesson.ownerName || 'GIÁO VIÊN VẬT LÍ'}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              ) : (
                <>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    BÀI RIÊNG CỦA TÔI
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>Vật lí {activeLesson.grade}</span>
              <span aria-hidden="true">·</span>
              <span>{activeLesson.textbook}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{activeLesson.periods} tiết</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{activeLesson.englishRatio}% tiếng Anh</span>
              <span aria-hidden="true">·</span>
              <span>Trạng thái: {REVIEW_STATUS_LABEL[activeLesson.reviewStatus]}</span>
            </div>
            <h2 className="mt-2 text-xl font-semibold text-[#101827] dark:text-white">
              {activeLesson.title}
            </h2>

            {/* Official TA Cross-Check Verification Stamp */}
            <LessonReviewBadge
              lesson={activeLesson}
              variant="banner"
              submittingReview={savingUpdate}
              onSubmitForReview={handleSubmitForMentorReview}
              onCompareOriginal={() => {
                setActiveTab('bilingual');
                setShowSourceText(true);
              }}
            />

            {/* Direct TA / Guiding Teacher Verification Bar (for authorized roles) */}
            {canStampDirectly && (
              <div className="no-print mt-4 rounded-xl border border-[#164E78]/25 bg-[#164E78]/5 p-4 dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10">
                <p className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                  Thao tác Trợ giảng / Cố vấn: Gắn mác kiểm duyệt đối chiếu với giáo án gốc giáo viên gửi
                </p>
                <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    value={quickReviewNote}
                    onChange={(e) => setQuickReviewNote(e.target.value)}
                    placeholder="Ghi chú đối chiếu bản gốc (VD: Đã đối chiếu đủ tiến trình bài dạy, công thức & thuật ngữ với giáo án gốc giáo viên gửi)..."
                    className="min-h-[38px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={savingUpdate}
                      onClick={() => handleDirectModeratorStamp('mentor_reviewed')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      <span>Gắn mác: Trợ giảng đã đối chiếu bản gốc</span>
                    </button>
                    {(userRole === 'guiding_teacher' || userRole === 'admin') && (
                      <button
                        type="button"
                        disabled={savingUpdate}
                        onClick={() => handleDirectModeratorStamp('teacher_verified')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Xác nhận chuyên môn Vật lí</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Automated Source-vs-Translation Fidelity Check */}
            {activeLesson.verificationFlags && activeLesson.verificationFlags.length > 0 ? (
              <div className="mt-4 rounded-xl border border-amber-300/70 bg-amber-50 p-4 dark:border-amber-700/50 dark:bg-amber-950/30">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                  <div className="space-y-2 text-xs">
                    <p className="font-semibold text-amber-900 dark:text-amber-200">
                      Đối chiếu tự động bản dịch tiếng Anh với bản gốc ({activeLesson.verificationFlags.length} điểm cần thầy/cô rà soát)
                    </p>
                    <p className="text-[11px] leading-relaxed text-amber-900/80 dark:text-amber-200/80">
                      Hệ thống tự động kiểm tra xem AI có dịch thiếu ý, lệch cặp thuật ngữ Vật lí dễ nhầm hay rơi mất số liệu/đơn vị SI so với bản gốc không. Kiến thức chuyên môn Vật lí trong giáo án gốc do giáo viên sử dụng dịch vụ tự chịu trách nhiệm.
                    </p>
                    {activeLesson.verificationFlags.map((flag, idx) => (
                      <div key={idx} className="space-y-0.5 border-t border-amber-200/70 pt-1.5 text-amber-900/90 dark:border-amber-800/50 dark:text-amber-100/90">
                        <p>
                          <span className="font-medium">Đoạn gốc:</span> “{flag.originalExcerpt}”
                        </p>
                        <p>{flag.concernVi}</p>
                        <p className="italic">{flag.suggestionVi}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              !activeLesson.isDemo && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/25 dark:text-emerald-200">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    <p className="leading-relaxed">
                      <strong>Đã đối chiếu tự động bản dịch với bản gốc:</strong> chưa phát hiện dịch thiếu dòng, rơi số liệu/đơn vị SI hay dịch nhầm các cặp thuật ngữ Vật lí dễ nhầm.{' '}
                      <span className="opacity-85">
                        (Kiến thức chuyên môn Vật lí trong giáo án gốc nạp vào do giáo viên tự chịu trách nhiệm.)
                      </span>
                    </p>
                  </div>
                </div>
              )
            )}
          </div>

          {/* 3 Structured Document Tabs — Separated from Speaking Lab 5-Zone Drills */}
          <div className="space-y-2.5 no-print">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex flex-1 gap-1.5 overflow-x-auto">
                {[
                  {
                    id: 'bilingual' as const,
                    label: `1. Giáo án 2 cột chuẩn 5512 (${activeLesson.bilingualSections.length})`,
                  },
                  {
                    id: 'reference' as const,
                    label: `2. Phụ lục tra cứu bài dạy (${activeLesson.terms.length + activeLesson.formulas.length + activeLesson.laws.length})`,
                  },
                  {
                    id: 'script' as const,
                    label: `3. Kịch bản lời dẫn & Sang luyện nói (${activeLesson.teachingScript.length})`,
                  },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                      activeTab === t.id
                        ? 'bg-[#164E78] text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#101827] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void handleGoToPractice()}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#164E78]/10 px-3.5 py-1.5 text-xs font-semibold text-[#164E78] transition-colors hover:bg-[#164E78]/20 dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]"
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Sang Phòng luyện phản xạ 5 khu</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="px-1 text-[11px] text-slate-500 dark:text-slate-400">
              <strong className="text-slate-700 dark:text-slate-300">Phân tách vai trò:</strong> Mục <em>Giáo án 2 cột</em> được trình bày sạch sẽ để rà soát, xuất Word (.docx) hoặc in nộp / mang lên lớp. Phần nghe đọc mẫu và luyện phát âm từng câu tương ứng được chuyển trọn sang <em>Phòng luyện phản xạ 5 khu</em>.
            </p>
          </div>

          {/* Tab 1: Bilingual Lesson Plan (5512 2-column authoring & audit) */}
          {activeTab === 'bilingual' && (
            <div className="space-y-4">
              {!activeLesson.isDemo &&
                activeLesson.sourceText &&
                activeLesson.sourceText.length > 500 &&
                activeLesson.bilingualSections.length <= 2 && (
                  <div className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-amber-700/60 dark:bg-amber-950/30">
                    <div className="text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                      <p className="font-semibold">
                        Giáo án này được tạo trước khi nâng cấp chế độ dịch toàn văn 100% nên mới hiển thị {activeLesson.bilingualSections.length} mục tóm tắt.
                      </p>
                      <p className="mt-0.5 opacity-90">
                        Bấm nút bên cạnh để hệ thống giữ nguyên và dịch đủ 100% tất cả các mục, hoạt động, câu hỏi và công thức từ tệp gốc ({activeLesson.sourceText.length.toLocaleString('vi-VN')} kí tự).
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={reconverting}
                      onClick={handleReconvertFullLesson}
                      className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#164E78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123f61] disabled:opacity-60"
                    >
                      {reconverting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      <span>{reconverting ? 'Đang dịch toàn văn...' : 'Dịch lại toàn văn 100%'}</span>
                    </button>
                  </div>
                )}

              {activeLesson.sourceText && (
                <div className="no-print flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-[#111827]">
                  <span className="text-slate-600 dark:text-slate-400">
                    Văn bản gốc tiếng Việt đã tải lên:{' '}
                    <strong className="font-mono-tabular text-[#101827] dark:text-white">
                      {activeLesson.sourceText.length.toLocaleString('vi-VN')} kí tự
                    </strong>{' '}
                    · Đã chia thành{' '}
                    <strong className="font-mono-tabular text-[#164E78] dark:text-[#38BDF8]">
                      {activeLesson.bilingualSections.length} mục song ngữ
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSourceText((v) => !v)}
                    className="font-medium text-[#164E78] hover:underline dark:text-[#38BDF8]"
                  >
                    {showSourceText ? 'Ẩn văn bản gốc' : 'Xem đối chiếu bản gốc'}
                  </button>
                </div>
              )}

              {showSourceText && activeLesson.sourceText && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Toàn văn giáo án tiếng Việt gốc đã trích xuất
                  </p>
                  <pre className="mt-2 max-h-80 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {activeLesson.sourceText}
                  </pre>
                </div>
              )}

              <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#164E78]/20 bg-[#164E78]/[0.04] px-4 py-2.5 text-xs text-[#101827] dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/[0.08] dark:text-slate-200">
                <span>
                  <strong>Bản in / nộp gọn sạch chuẩn 5512:</strong> Trình bày song song 2 cột Việt – Anh đầy đủ để giáo viên tải Word, in nộp hoặc mang lên lớp. Muốn luyện phát âm từng câu tiếng Anh tương ứng, chuyển sang khu luyện phản xạ.
                </span>
                <button
                  type="button"
                  onClick={() => void handleGoToPractice('lesson-sentences')}
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#123f61]"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>Luyện phát âm từng câu bài này</span>
                </button>
              </div>

              <div className="hidden grid-cols-2 gap-4 px-2 text-xs font-semibold text-slate-500 md:grid dark:text-slate-400">
                <span>CỘT TIẾNG VIỆT (GIÁO ÁN GỐC 100%)</span>
                <span>CỘT TIẾNG ANH (CHUYỂN ĐỔI SONG NGỮ 100%)</span>
              </div>
              {activeLesson.bilingualSections.map((sec) => {
                const isEditing = editingSectionId === sec.id;
                return (
                  <div
                    key={sec.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                      <span className="text-xs font-medium text-[#164E78] dark:text-[#38BDF8]">
                        {sec.sectionType}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 no-print">
                        <button
                          type="button"
                          onClick={() => handleCopy(`${sec.headingEn}\n${sec.contentEn}`, sec.id)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          {copiedId === sec.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copiedId === sec.id ? 'Đã chép' : 'Sao chép'}</span>
                        </button>
                        {!isEditing && canEditBilingualSections && (
                          <>
                            <button
                              type="button"
                              disabled={quickSyncingSectionId === sec.id}
                              onClick={() => void handleQuickResyncSection(sec)}
                              title="Dịch đồng bộ lại cột tiếng Anh theo cột tiếng Việt của mục này"
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#164E78]/25 bg-[#164E78]/[0.04] px-2.5 py-1.5 text-xs font-medium text-[#164E78] hover:bg-[#164E78]/10 disabled:opacity-50 dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                            >
                              {quickSyncingSectionId === sec.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RefreshCw className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {quickSyncingSectionId === sec.id ? 'Đang dịch...' : 'Dịch lại mục này'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSectionId(sec.id);
                                setEditDraftHeadingVi(sec.headingVi);
                                setEditDraftHeadingEn(sec.headingEn);
                                setEditDraftVi(sec.contentVi);
                                setEditDraftEn(sec.contentEn);
                                lastSyncedViRef.current = {
                                  headingVi: sec.headingVi,
                                  contentVi: sec.contentVi,
                                };
                                setSectionSyncStatus('idle');
                                setSectionSyncError(null);
                              }}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Sửa</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#164E78]/20 bg-[#164E78]/[0.04] px-3.5 py-2 text-xs dark:border-[#38BDF8]/25 dark:bg-[#38BDF8]/[0.07]">
                          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#101827] dark:text-slate-100">
                            <input
                              type="checkbox"
                              checked={autoSyncEn}
                              onChange={(e) => setAutoSyncEn(e.target.checked)}
                              className="h-4 w-4 rounded border-slate-300 text-[#164E78] focus:ring-[#164E78]"
                            />
                            <span>Tự động dịch sửa cột tiếng Anh khi sửa tiếng Việt</span>
                          </label>

                          <div className="flex flex-wrap items-center gap-2">
                            {sectionSyncStatus === 'pending' && (
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                Đang chờ ngừng gõ để tự động dịch...
                              </span>
                            )}
                            {sectionSyncStatus === 'syncing' && (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#164E78] dark:text-[#38BDF8]">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>Đang tự động dịch cột tiếng Anh...</span>
                              </span>
                            )}
                            {sectionSyncStatus === 'synced' && !translatingSection && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                <Check className="h-3.5 w-3.5" />
                                <span>Đã tự động cập nhật tiếng Anh</span>
                              </span>
                            )}
                            <button
                              type="button"
                              disabled={translatingSection || !editDraftVi.trim()}
                              onClick={() =>
                                void translateEditedSection(
                                  sec,
                                  editDraftHeadingVi,
                                  editDraftVi,
                                  editDraftHeadingEn,
                                  editDraftEn
                                )
                              }
                              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#164E78]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#164E78] hover:bg-[#164E78]/5 disabled:opacity-50 dark:border-[#38BDF8]/40 dark:bg-slate-900 dark:text-[#38BDF8]"
                            >
                              {translatingSection ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <RefreshCw className="h-3 w-3" />
                              )}
                              <span>Dịch lại ngay</span>
                            </button>
                          </div>
                        </div>

                        {sectionSyncError && (
                          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                            {sectionSyncError}
                          </p>
                        )}

                        <div className="grid gap-5 md:grid-cols-2">
                          <div>
                            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                              Tiêu đề tiếng Việt
                            </label>
                            <input
                              type="text"
                              value={editDraftHeadingVi}
                              onChange={(e) => setEditDraftHeadingVi(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-semibold text-[#101827] focus:border-[#164E78] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <label className="mt-2.5 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                              Nội dung tiếng Việt (sửa trực tiếp — cột phải tự dịch theo)
                            </label>
                            <textarea
                              rows={7}
                              value={editDraftVi}
                              onChange={(e) => setEditDraftVi(e.target.value)}
                              className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm leading-relaxed focus:border-[#164E78] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div className="border-t border-slate-100 pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-5 dark:border-slate-800">
                            <label className="text-[11px] font-semibold uppercase tracking-wide text-[#164E78] dark:text-[#38BDF8]">
                              Tiêu đề tiếng Anh (tự động đồng bộ)
                            </label>
                            <input
                              type="text"
                              value={editDraftHeadingEn}
                              onChange={(e) => setEditDraftHeadingEn(e.target.value)}
                              className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 text-sm font-semibold text-[#164E78] transition-opacity focus:border-[#164E78] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-[#38BDF8] ${
                                translatingSection ? 'border-[#164E78]/40 opacity-65' : 'border-slate-300'
                              }`}
                            />
                            <label className="mt-2.5 block text-[11px] font-semibold uppercase tracking-wide text-[#164E78] dark:text-[#38BDF8]">
                              Nội dung tiếng Anh (có thể chỉnh tay thêm nếu muốn)
                            </label>
                            <textarea
                              rows={7}
                              value={editDraftEn}
                              onChange={(e) => setEditDraftEn(e.target.value)}
                              className={`mt-1 w-full rounded-lg border p-2.5 text-sm leading-relaxed transition-opacity focus:border-[#164E78] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white ${
                                translatingSection ? 'border-[#164E78]/40 opacity-65' : 'border-slate-300'
                              }`}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <InteractiveLessonReader
                        mode="document"
                        sectionId={sec.id}
                        headingVi={sec.headingVi}
                        headingEn={sec.headingEn}
                        lessonTitle={activeLesson.title}
                        contentVi={sec.contentVi}
                        contentEn={sec.contentEn}
                        voiceId={voiceId}
                        speed={speed}
                        recordingConsent={recordingConsent}
                        onGrantConsent={onGrantConsent}
                        onSaveMistake={onSaveMistake}
                      />
                    )}

                    {isEditing && (
                      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                        {sectionSyncError && (
                          <button
                            type="button"
                            disabled={savingUpdate}
                            onClick={() => void handleSaveSectionEdit(sec, true)}
                            className="min-h-[38px] rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                          >
                            Lưu giữ nguyên cột tiếng Anh hiện tại
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            syncAbortRef.current?.abort();
                            setEditingSectionId(null);
                          }}
                          className="min-h-[38px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={savingUpdate}
                          onClick={() => void handleSaveSectionEdit(sec)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#164E78] px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-60"
                        >
                          {savingUpdate || translatingSection ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Save className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {savingUpdate
                              ? 'Đang đồng bộ & lưu...'
                              : 'Lưu đoạn này'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Tab 2: Compact Printable Reference Appendix (Terms · Formulas · Laws) */}
          {activeTab === 'reference' && (
            <div className="space-y-6">
              <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#111827]">
                <div className="flex items-start gap-2.5">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <strong>Phụ lục tra cứu gắn kèm giáo án:</strong> Tổng hợp gọn thuật ngữ, công thức SI và định luật chuẩn của bài để thầy/cô rà soát nhanh hoặc in kẹp vào sổ giáo án. Để luyện phát âm chấm điểm và đọc công thức 2 lớp, hãy vào <strong>Phòng luyện phản xạ (Khu 1)</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onPracticeLesson(activeLesson)}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg bg-[#164E78] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#123f61]"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>Luyện nói các mục này</span>
                </button>
              </div>

              {/* A. Bảng thuật ngữ trọng tâm */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
                    A. Bảng thuật ngữ Vật lí trọng tâm ({activeLesson.terms.length})
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bản tra cứu in kèm giáo án
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                        <th className="py-2 pr-3">Thuật ngữ (EN) & IPA</th>
                        <th className="px-3 py-2">Nghĩa tiếng Việt</th>
                        <th className="px-3 py-2">Định nghĩa ngắn & Lưu ý dễ nhầm</th>
                        <th className="py-2 pl-3 text-right no-print">Nghe nhanh</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {activeLesson.terms.map((term) => (
                        <tr key={term.id} className="align-top">
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-[#101827] dark:text-white">
                              {term.termEn}
                            </p>
                            <p className="mt-0.5 font-mono-tabular text-[11px] text-[#164E78] dark:text-[#38BDF8]">
                              {term.ipa}
                            </p>
                          </td>
                          <td className="px-3 py-3 font-medium text-slate-800 dark:text-slate-200">
                            {term.meaningVi}
                          </td>
                          <td className="px-3 py-3 space-y-1 text-slate-600 dark:text-slate-300">
                            <p className="leading-relaxed">{term.definitionEn}</p>
                            {term.confusableNoteVi && (
                              <p className="font-medium text-amber-700 dark:text-amber-400">
                                Lưu ý: {term.confusableNoteVi}
                              </p>
                            )}
                          </td>
                          <td className="py-3 pl-3 text-right no-print">
                            <SpeakButton text={term.termEn} voiceId={voiceId} speed={speed} label="Nghe" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* B. Bảng công thức & đơn vị SI */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
                    B. Bảng công thức & đơn vị SI ({activeLesson.formulas.length})
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Chuẩn hóa kí hiệu & cách đọc ngắn gọn
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeLesson.formulas.map((f) => (
                    <div
                      key={f.id}
                      className="grid gap-4 py-4 first:pt-1 last:pb-1 md:grid-cols-12 md:items-center"
                    >
                      <div className="md:col-span-4">
                        <p className="text-xs font-semibold text-[#101827] dark:text-white">
                          {f.titleVi}
                        </p>
                        <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-center text-[#101827] dark:bg-slate-900 dark:text-white">
                          <MathFormula latex={f.latex} displayMode />
                        </div>
                      </div>
                      <div className="space-y-1.5 text-xs md:col-span-6">
                        <p className="text-slate-700 dark:text-slate-200">
                          <span className="font-semibold text-slate-500 dark:text-slate-400">Đọc biểu thức: </span>
                          {f.mathReading}
                        </p>
                        <p className="text-slate-700 dark:text-slate-200">
                          <span className="font-semibold text-[#164E78] dark:text-[#38BDF8]">Ý nghĩa Vật lí: </span>
                          {f.physicsMeaning}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {f.unitsNoteVi}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5 md:col-span-2 md:justify-end no-print">
                        <SpeakButton text={f.mathReading} voiceId={voiceId} speed={speed} label="Nghe" />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* C. Tóm tắt định nghĩa & định luật chuẩn */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
                    C. Định nghĩa & Định luật chuẩn của bài ({activeLesson.laws.length})
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bản phát biểu chuẩn đứng lớp
                  </span>
                </div>
                <div className="space-y-4">
                  {activeLesson.laws.map((law) => (
                    <div
                      key={law.id}
                      className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/40"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-[#101827] dark:text-white">
                          {law.nameVi} · <span className="text-[#164E78] dark:text-[#38BDF8]">{law.nameEn}</span>
                        </h4>
                        <div className="flex items-center gap-2 no-print">
                          <SpeakButton text={law.levelClassroom} voiceId={voiceId} speed={speed} label="Nghe chuẩn lớp" />
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        <span className="font-semibold">Tiếng Việt: </span>
                        {law.statementVi}
                      </p>
                      <p className="text-xs leading-relaxed text-[#101827] dark:text-slate-100">
                        <span className="font-semibold text-[#164E78] dark:text-[#38BDF8]">Phát biểu đứng lớp (EN): </span>
                        “{law.levelClassroom}”
                      </p>
                      {law.formulaLatex?.trim() && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-4 py-2 dark:bg-slate-900">
                          <div className="flex-1 text-center">
                            <MathFormula latex={law.formulaLatex.trim()} displayMode />
                          </div>
                          {!activeLesson.isDemo && (
                            <button
                              type="button"
                              disabled={savingUpdate}
                              onClick={async () => {
                                setSavingUpdate(true);
                                try {
                                  const nextLaws = activeLesson.laws.map((item) =>
                                    item.id === law.id ? { ...item, formulaLatex: '' } : item
                                  );
                                  await onUpdateLesson(activeLesson.id, { laws: nextLaws });
                                  setNotice('Đã gỡ công thức khỏi mục định nghĩa/định luật này.');
                                } finally {
                                  setSavingUpdate(false);
                                }
                              }}
                              className="no-print inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-red-300 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              title="Gỡ công thức không phù hợp với định nghĩa này"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Gỡ công thức</span>
                            </button>
                          )}
                        </div>
                      )}
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Điều kiện áp dụng: {law.conditionsVi}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* Tab 3: Printable Classroom Script + Synced Bridge to Speaking Lab 5 Zones */}
          {activeTab === 'script' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  <strong>Kịch bản lời dẫn trên lớp (bản mang theo bục giảng):</strong> Sắp theo tiến trình từng hoạt động kèm ý định sư phạm, mẹo ngắt nhịp và phiên âm tra nhanh. Để luyện nói thu âm & chấm điểm AI, chuyển sang <strong>Phòng luyện phản xạ – Khu 4</strong>.
                </p>
                <div className="flex flex-wrap items-center gap-2 no-print">
                  <SpeakButton
                    text={activeLesson.teachingScript.map((s) => s.englishSpeech).join(' ')}
                    voiceId={voiceId}
                    speed={speed}
                    label="Nghe toàn bộ lời dẫn"
                    size="md"
                  />
                </div>
              </div>

              <div className="space-y-3">
                {activeLesson.teachingScript.map((line, idx) => (
                  <div
                    key={line.id}
                    className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                        0{idx + 1}. {line.stage}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 no-print">
                        <SpeakButton text={line.englishSpeech} voiceId={voiceId} speed={speed} label="Nghe mẫu" />
                        <button
                          type="button"
                          onClick={() => handleCopy(line.englishSpeech, `script-${line.id}`)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          {copiedId === `script-${line.id}` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedId === `script-${line.id}` ? 'Đã chép' : 'Chép câu'}</span>
                        </button>
                      </div>
                    </div>
                    <p className="text-base font-medium leading-relaxed text-[#101827] dark:text-white">
                      “{line.englishSpeech}”
                    </p>
                    <SentencePhonetics text={line.englishSpeech} ipa={line.ipa} />
                    <div className="grid gap-1.5 border-t border-slate-100 pt-2.5 text-xs sm:grid-cols-2 dark:border-slate-800">
                      <p className="text-slate-600 dark:text-slate-400">
                        <strong className="text-slate-700 dark:text-slate-300">Ý định sư phạm:</strong> {line.vietnameseCue}
                      </p>
                      <p className="text-[#164E78] dark:text-[#38BDF8]">
                        <strong>Mẹo ngắt nhịp & nhấn giọng:</strong> {line.deliveryTipVi}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bridge Card: Auto-Synced Speaking Lab 5 Zones (replaces redundant tabs 6, 7, 8) */}
              <div className="no-print rounded-2xl border border-[#164E78]/25 bg-[#164E78]/[0.04] p-6 dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/[0.08]">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#164E78] dark:text-[#38BDF8]">
                      Bước tiếp theo trong hành trình chuẩn bị bài
                    </p>
                    <h3 className="text-base font-semibold text-[#101827] dark:text-white">
                      Đã đồng bộ tự động toàn bộ bài luyện cho “{activeLesson.title}” sang Phòng luyện phản xạ 5 khu
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      Toàn bộ phần từ khóa – công thức 2 lớp, điều hành lớp học, hỏi đáp học sinh bất ngờ, luyện đọc giáo án 2 cột và tập giảng giả lập AI được gom gọn tại Phòng luyện phản xạ để thầy/cô luyện liền mạch ~20–25 phút.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleGoToPractice()}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#164E78] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#123f61]"
                  >
                    <Mic className="h-4 w-4" />
                    <span>Vào Phòng luyện phản xạ ngay</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                  {[
                    {
                      zone: 'Khu 1 · Từ khóa & Công thức',
                      detail: `${activeLesson.terms.length} thuật ngữ · ${activeLesson.formulas.length} công thức 2 lớp`,
                    },
                    {
                      zone: 'Khu 2 · Điều hành lớp',
                      detail: `${activeLesson.classroomPhrases.length} mẫu câu giao tiếp & phân nhóm`,
                    },
                    {
                      zone: 'Khu 3 · Hỏi – Đáp HS',
                      detail: `${activeLesson.studentQuestions.length} câu hỏi bất ngờ & phản xạ AI`,
                    },
                    {
                      zone: 'Khu 4 · Luyện đọc giáo án',
                      detail: `${activeLesson.bilingualSections.length} mục câu giáo án 2 cột · Lời dẫn đứng lớp & Nói đuổi`,
                    },
                    {
                      zone: 'Khu 5 · Tập giảng giả lập AI',
                      detail: 'Đứng lớp mô phỏng 5–45 phút & nhận báo cáo phản hồi AI',
                    },
                  ].map((item) => (
                    <div
                      key={item.zone}
                      className="rounded-xl border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-[#111827]"
                    >
                      <p className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                        {item.zone}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

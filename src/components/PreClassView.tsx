import { useState } from 'react';
import { CheckCircle2, Clock, Loader2, Mic, Play } from 'lucide-react';
import { parseApiJson } from '../lib/apiClient';
import { sanitizeTextForSpeech } from '../lib/audioService';
import { LESSON_REVIEW_SELECT_TAG, LessonReviewBadge } from './LessonReviewBadge';
import { SentencePhonetics } from './SentencePhonetics';
import { SpeakButton } from './SpeakButton';
import { VoiceRecorderCard } from './VoiceRecorderCard';
import type { LessonPlan, MistakeCategory, MistakeEntry } from '../types/phyEnglish';

interface PreClassViewProps {
  lessons: LessonPlan[];
  activeLesson: LessonPlan;
  mistakes: MistakeEntry[];
  voiceId: string;
  speed: number;
  recordingConsent: boolean;
  onSelectLesson: (lesson: LessonPlan) => void;
  onGrantConsent: () => void;
  onSaveMistake: (mistake: {
    category: MistakeCategory;
    spokenContent: string;
    suggestedCorrection: string;
    explanationVi: string;
  }) => Promise<void>;
  onLogPractice: (durationMinutes: number, itemsPracticed: number, summaryVi: string) => void;
}

interface PreClassPlan {
  headlineVi: string;
  confidenceReminderVi: string;
  blocks: Array<{
    minuteRange: string;
    titleVi: string;
    actionItems: Array<{
      englishPhrase: string;
      ipa?: string;
      vietnameseNote: string;
    }>;
  }>;
}

export function PreClassView({
  lessons,
  activeLesson,
  mistakes,
  voiceId,
  speed,
  recordingConsent,
  onSelectLesson,
  onGrantConsent,
  onSaveMistake,
  onLogPractice,
}: PreClassViewProps) {
  const [minutes, setMinutes] = useState<3 | 5 | 10>(5);
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<PreClassPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checkedKeys, setCheckedKeys] = useState<string[]>([]);
  const [practiceItemKey, setPracticeItemKey] = useState<string | null>(null);

  const activeMistakes = mistakes.filter((m) => m.status === 'needs_practice');
  const maxPriorityMistakes = minutes === 3 ? 3 : minutes === 5 ? 4 : 5;
  const lessonTitleLower = activeLesson.title.toLowerCase();
  const prioritizedMistakes = [...activeMistakes]
    .sort((a, b) => {
      const aMatch =
        a.lessonId === activeLesson.id || (a.lessonTitle || '').toLowerCase().includes(lessonTitleLower)
          ? 1
          : 0;
      const bMatch =
        b.lessonId === activeLesson.id || (b.lessonTitle || '').toLowerCase().includes(lessonTitleLower)
          ? 1
          : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      return (b.repeatCount || 1) - (a.repeatCount || 1);
    })
    .slice(0, maxPriorityMistakes);

  const handleGenerate = async () => {
    setError(null);
    setLoading(true);
    setCheckedKeys([]);
    try {
      const res = await fetch('/api/ai/preclass-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          minutes,
          lessonTitle: activeLesson.title,
          terms: activeLesson.terms.slice(0, 6).map((t) => ({ termEn: t.termEn, meaningVi: t.meaningVi })),
          formulas: activeLesson.formulas.slice(0, 3).map((f) => ({
            titleVi: f.titleVi,
            latex: f.latex,
            physicsMeaning: f.physicsMeaning,
          })),
          laws: activeLesson.laws.slice(0, 2).map((l) => ({ nameVi: l.nameVi, nameEn: l.nameEn })),
          mistakes: prioritizedMistakes.map((m) => ({
            category: m.category,
            spokenContent: m.spokenContent,
            suggestedCorrection: m.suggestedCorrection,
          })),
        }),
      });
      const data = await parseApiJson<PreClassPlan>(
        res,
        'Không thể tạo lộ trình ôn nhanh.'
      );
      setPlan(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ AI.');
    } finally {
      setLoading(false);
    }
  };

  const toggleCheck = (key: string) => {
    setCheckedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="text-2xl font-semibold text-[#101827] dark:text-white">
          Tôi sắp lên lớp – Ôn tập siêu tốc trước giờ dạy
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Dành cho 3–10 phút sát giờ vào tiết: tự lọc 3–5 lỗi ưu tiên nhất từ Sổ tay cùng từ khóa và công thức cốt lõi để thầy/cô nghe mẫu & nhẩm nhanh trên 1 màn hình.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Bài học sắp lên lớp
            </label>
            <select
              value={activeLesson.id}
              onChange={(e) => {
                const found = lessons.find((l) => l.id === e.target.value);
                if (found) onSelectLesson(found);
              }}
              className="mt-2 w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {LESSON_REVIEW_SELECT_TAG[l.reviewStatus]} Vật lí {l.grade} – {l.title} {l.isDemo ? '(Ví dụ)' : ''}
                </option>
              ))}
            </select>
            <div className="mt-2.5">
              <LessonReviewBadge lesson={activeLesson} variant="compact" />
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {activeMistakes.length > 0 ? (
                <>
                  Tự động lọc{' '}
                  <span className="font-mono-tabular font-semibold text-[#164E78] dark:text-[#38BDF8]">
                    {prioritizedMistakes.length} lỗi ưu tiên nhất
                  </span>{' '}
                  (trong {activeMistakes.length} lỗi ở Sổ tay) để ôn gọn trong {minutes} phút.
                </>
              ) : (
                'Sổ tay chưa có lỗi cần ôn — sẽ ưu tiên từ khóa và công thức đinh của bài.'
              )}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Thời gian còn lại trước khi vào tiết
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { m: 3 as const, hint: 'Trước cửa lớp' },
                  { m: 5 as const, hint: 'Ra chơi ngắn' },
                  { m: 10 as const, hint: 'Ra chơi giữa buổi' },
                ]
              ).map(({ m, hint }) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMinutes(m)}
                  className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border px-2 py-2 transition-colors ${
                    minutes === m
                      ? 'border-[#164E78] bg-[#164E78] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <span className="font-mono-tabular text-sm font-semibold">{m} phút</span>
                  <span
                    className={`mt-0.5 text-[10px] ${
                      minutes === m ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {hint}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <Clock className="h-4 w-4 text-[#164E78] dark:text-[#38BDF8]" />
            <span>Chia chặng siêu gọn theo từng phút, chỉ cần nghe mẫu & đánh dấu nhẩm lại.</span>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#164E78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#123f61] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang tạo lộ trình {minutes} phút...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                <span>Tạo lộ trình ôn ngay ({minutes} phút)</span>
              </>
            )}
          </button>
        </div>

        {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>

      {plan && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#164E78]/25 bg-[#164E78]/5 p-5 dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10">
            <h2 className="text-lg font-semibold text-[#101827] dark:text-white">
              {plan.headlineVi}
            </h2>
            <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">
              {plan.confidenceReminderVi}
            </p>
          </div>

          <div className="space-y-4">
            {plan.blocks.map((block, bIdx) => (
              <div
                key={bIdx}
                className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
              >
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <span className="font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                    {block.minuteRange}
                  </span>
                  <span aria-hidden="true">·</span>
                  <h3 className="text-base font-semibold text-[#101827] dark:text-white">
                    {block.titleVi}
                  </h3>
                </div>
                <div className="mt-3 space-y-3">
                  {block.actionItems.map((item, iIdx) => {
                    const key = `${bIdx}-${iIdx}`;
                    const checked = checkedKeys.includes(key);
                    const isPracticing = practiceItemKey === key;
                    const cleanPhrase = sanitizeTextForSpeech(item.englishPhrase) || item.englishPhrase;
                    const inlineIpaMatch = item.englishPhrase.match(/\/[^/\n]{2,}\//);
                    const resolvedItemIpa = item.ipa?.trim() || inlineIpaMatch?.[0];
                    return (
                      <div
                        key={key}
                        className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => toggleCheck(key)}
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                                checked
                                  ? 'border-emerald-600 bg-emerald-600 text-white'
                                  : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800'
                              }`}
                              aria-label="Đánh dấu đã ôn"
                            >
                              {checked && <CheckCircle2 className="h-3.5 w-3.5" />}
                            </button>
                            <div className="space-y-1.5">
                              <p
                                className={`text-sm font-medium ${
                                  checked
                                    ? 'text-slate-400 line-through'
                                    : 'text-[#101827] dark:text-white'
                                }`}
                              >
                                {cleanPhrase}
                              </p>
                              <SentencePhonetics text={cleanPhrase} ipa={resolvedItemIpa} />
                              <p className="text-xs text-slate-600 dark:text-slate-400">
                                {item.vietnameseNote}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <SpeakButton text={cleanPhrase} voiceId={voiceId} speed={speed} label="Đọc mẫu" />
                            <button
                              type="button"
                              onClick={() => setPracticeItemKey(isPracticing ? null : key)}
                              className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                                isPracticing
                                  ? 'bg-[#164E78] text-white'
                                  : 'bg-[#164E78]/10 text-[#164E78] hover:bg-[#164E78]/20 dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]'
                              }`}
                            >
                              <Mic className="h-3.5 w-3.5" />
                              <span>{isPracticing ? 'Ẩn chấm điểm' : 'Thu âm & Chấm điểm'}</span>
                            </button>
                          </div>
                        </div>
                        {isPracticing && (
                          <VoiceRecorderCard
                            targetText={cleanPhrase}
                            contextType={`Ôn khẩn cấp trước giờ lên lớp – ${block.titleVi}`}
                            physicsTopic={activeLesson.title}
                            voiceId={voiceId}
                            speed={speed}
                            autoStart
                            recordingConsent={recordingConsent}
                            onGrantConsent={onGrantConsent}
                            onSaveMistake={onSaveMistake}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                onLogPractice(
                  minutes,
                  checkedKeys.length || plan.blocks.length,
                  `Hoàn thành ôn siêu tốc ${minutes} phút trước giờ dạy bài ${activeLesson.title}`
                )
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Ghi nhận đã hoàn thành ôn trước giờ lên lớp</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

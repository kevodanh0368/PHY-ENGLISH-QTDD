import { useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Mic,
  Plus,
  Search,
} from 'lucide-react';
import { MathFormula } from './MathFormula';
import { SentencePhonetics } from './SentencePhonetics';
import { SpeakButton } from './SpeakButton';
import { VoiceRecorderCard } from './VoiceRecorderCard';
import type {
  CorpusItem,
  EnglishLevel,
  MistakeCategory,
  ReviewStatus,
} from '../types/phyEnglish';

const STATUS_LABELS: Record<ReviewStatus, string> = {
  ai_draft: 'AI tạo bản nháp',
  pending_review: 'Chờ kiểm duyệt',
  mentor_reviewed: 'Đã được trợ giảng kiểm duyệt',
  teacher_verified: 'Đã được giáo viên xác nhận chuyên môn',
};

const TYPE_LABELS: Record<CorpusItem['itemType'], string> = {
  term: 'Thuật ngữ',
  formula: 'Công thức',
  law: 'Định luật',
  script: 'Lời giảng',
  question: 'Câu hỏi',
  experiment: 'Thí nghiệm',
  graph: 'Đồ thị',
  phrase: 'Câu giao tiếp',
};

interface CorpusLibraryViewProps {
  items: CorpusItem[];
  voiceId: string;
  speed: number;
  isAuthenticated: boolean;
  recordingConsent: boolean;
  onGrantConsent: () => void;
  onSaveMistake: (mistake: {
    category: MistakeCategory;
    spokenContent: string;
    suggestedCorrection: string;
    explanationVi: string;
  }) => Promise<void>;
  onAddCorpusItem: (
    item: Omit<CorpusItem, 'id' | 'authorId' | 'createdAt' | 'updatedAt' | 'isDemo'>
  ) => Promise<void>;
  onRequestSignIn: () => void;
}

export function CorpusLibraryView({
  items,
  voiceId,
  speed,
  isAuthenticated,
  recordingConsent,
  onGrantConsent,
  onSaveMistake,
  onAddCorpusItem,
  onRequestSignIn,
}: CorpusLibraryViewProps) {
  const [gradeFilter, setGradeFilter] = useState<'all' | '10' | '11' | '12'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | CorpusItem['itemType']>('all');
  const [levelFilter, setLevelFilter] = useState<'all' | EnglishLevel>('all');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [openPracticeId, setOpenPracticeId] = useState<string | null>(null);

  // Add draft form
  const [grade, setGrade] = useState<'10' | '11' | '12'>('10');
  const [textbook, setTextbook] = useState('Kết nối tri thức với cuộc sống');
  const [lessonName, setLessonName] = useState('');
  const [itemType, setItemType] = useState<CorpusItem['itemType']>('term');
  const [englishLevel, setEnglishLevel] = useState<EnglishLevel>('basic');
  const [titleEn, setTitleEn] = useState('');
  const [titleVi, setTitleVi] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [formulaLatex, setFormulaLatex] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = items.filter((item) => {
    if (gradeFilter !== 'all' && item.grade !== gradeFilter) return false;
    if (typeFilter !== 'all' && item.itemType !== typeFilter) return false;
    if (levelFilter !== 'all' && item.englishLevel !== levelFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.titleEn.toLowerCase().includes(q) ||
      item.titleVi.toLowerCase().includes(q) ||
      item.lessonName.toLowerCase().includes(q)
    );
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequestSignIn();
      return;
    }
    if (!lessonName.trim() || !titleEn.trim() || !titleVi.trim()) return;
    setSaving(true);
    try {
      await onAddCorpusItem({
        grade,
        textbook,
        lessonName: lessonName.trim(),
        itemType,
        englishLevel,
        titleEn: titleEn.trim(),
        titleVi: titleVi.trim(),
        contentEn: contentEn.trim(),
        contentVi: '',
        formulaLatex: formulaLatex.trim(),
        status: 'pending_review',
      });
      setShowAdd(false);
      setLessonName('');
      setTitleEn('');
      setTitleVi('');
      setContentEn('');
      setFormulaLatex('');
      setNotice('Đã đóng góp học liệu ở trạng thái "Chờ kiểm duyệt". Trợ giảng và giáo viên cố vấn sẽ rà soát trước khi gắn nhãn xác nhận.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold text-[#101827] dark:text-white">
            Kho ngữ liệu Vật lí song ngữ (Lớp 10 – 11 – 12)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Mọi học liệu hiển thị minh bạch trạng thái kiểm duyệt thực tế; không gắn nhãn đã kiểm duyệt khi chưa có người rà soát.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#164E78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123f61]"
        >
          <Plus className="h-4 w-4" />
          <span>Đóng góp học liệu chờ kiểm duyệt</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
        >
          <h2 className="text-sm font-semibold text-[#101827] dark:text-white">
            Thêm học liệu mới vào hàng chờ kiểm duyệt
          </h2>
          <div className="grid gap-3 md:grid-cols-4">
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value as '10' | '11' | '12')}
              className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="10">Vật lí 10</option>
              <option value="11">Vật lí 11</option>
              <option value="12">Vật lí 12</option>
            </select>
            <select
              value={itemType}
              onChange={(e) => setItemType(e.target.value as CorpusItem['itemType'])}
              className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {(Object.keys(TYPE_LABELS) as CorpusItem['itemType'][]).map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABELS[t]}
                </option>
              ))}
            </select>
            <select
              value={englishLevel}
              onChange={(e) => setEnglishLevel(e.target.value as EnglishLevel)}
              className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="basic">Cơ bản</option>
              <option value="intermediate">Trung cấp</option>
              <option value="advanced">Nâng cao</option>
            </select>
            <input
              type="text"
              value={textbook}
              onChange={(e) => setTextbook(e.target.value)}
              placeholder="Bộ sách giáo khoa"
              className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <input
              type="text"
              required
              value={lessonName}
              onChange={(e) => setLessonName(e.target.value)}
              placeholder="Tên bài học"
              className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <input
              type="text"
              required
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder="Tiêu đề / Thuật ngữ tiếng Anh"
              className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <input
              type="text"
              required
              value={titleVi}
              onChange={(e) => setTitleVi(e.target.value)}
              placeholder="Nghĩa tiếng Việt"
              className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <input
              type="text"
              value={contentEn}
              onChange={(e) => setContentEn(e.target.value)}
              placeholder="Cách đọc / Định nghĩa tiếng Anh"
              className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={formulaLatex}
              onChange={(e) => setFormulaLatex(e.target.value)}
              placeholder="Công thức LaTeX (tùy chọn, VD: F = ma)"
              className="min-h-[40px] rounded-lg border border-slate-200 px-3 font-mono-tabular text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="min-h-[38px] rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#164E78] px-4 py-1.5 text-xs font-semibold text-white"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Gửi vào hàng chờ kiểm duyệt</span>
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm thuật ngữ, công thức, tên bài học..."
            className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-xs text-[#101827] dark:border-slate-700 dark:bg-[#111827] dark:text-white"
          />
        </div>
        <select
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value as 'all' | '10' | '11' | '12')}
          className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#111827] dark:text-white"
        >
          <option value="all">Tất cả khối (10–12)</option>
          <option value="10">Vật lí 10</option>
          <option value="11">Vật lí 11</option>
          <option value="12">Vật lí 12</option>
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | CorpusItem['itemType'])}
          className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#111827] dark:text-white"
        >
          <option value="all">Mọi loại học liệu</option>
          {(Object.keys(TYPE_LABELS) as CorpusItem['itemType'][]).map((t) => (
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value as 'all' | EnglishLevel)}
          className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-[#111827] dark:text-white"
        >
          <option value="all">Mọi trình độ</option>
          <option value="basic">Cơ bản</option>
          <option value="intermediate">Trung cấp</option>
          <option value="advanced">Nâng cao</option>
        </select>
      </div>

      {/* Items */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
          >
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                {item.isDemo && (
                  <>
                    <span className="font-semibold text-[#164E78] dark:text-[#38BDF8]">
                      DỮ LIỆU TRẢI NGHIỆM
                    </span>
                    <span>·</span>
                  </>
                )}
                <span>Vật lí {item.grade}</span>
                <span>·</span>
                <span>{TYPE_LABELS[item.itemType]}</span>
                <span>·</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {STATUS_LABELS[item.status]}
                </span>
              </div>
              <h3 className="mt-2 text-base font-semibold text-[#101827] dark:text-white">
                {item.titleEn}
              </h3>
              <p className="mt-0.5 text-xs text-[#164E78] dark:text-[#38BDF8]">
                {item.ipa ? `${item.ipa} · ` : ''}
                {item.titleVi}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {item.lessonName} · {item.textbook}
              </p>
              {item.formulaLatex && (
                <div className="my-2.5 rounded-lg bg-slate-50 p-2.5 text-center dark:bg-slate-900">
                  <MathFormula latex={item.formulaLatex} />
                </div>
              )}
              {item.contentEn && (
                <div className="mt-2">
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {item.contentEn}
                  </p>
                  <SentencePhonetics text={item.contentEn} />
                </div>
              )}
              {!item.contentEn && <SentencePhonetics text={item.titleEn} ipa={item.ipa} />}
              {item.contentVi && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.contentVi}</p>
              )}
              {item.reviewedBy && (
                <p className="mt-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  Người kiểm duyệt: {item.reviewedBy}
                </p>
              )}
            </div>
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                <SpeakButton
                  text={item.contentEn || item.titleEn}
                  voiceId={voiceId}
                  speed={speed}
                  label="Đọc mẫu"
                />
                <button
                  type="button"
                  onClick={() =>
                    setOpenPracticeId((prev) => (prev === item.id ? null : item.id))
                  }
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    openPracticeId === item.id
                      ? 'border-[#164E78] bg-[#164E78] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-[#164E78]/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>
                    {openPracticeId === item.id ? 'Ẩn chấm điểm' : 'Thu âm & Chấm điểm'}
                  </span>
                </button>
              </div>
              {openPracticeId === item.id && (
                <VoiceRecorderCard
                  targetText={item.contentEn || item.titleEn}
                  contextType={`Kho ngữ liệu (${TYPE_LABELS[item.itemType]})`}
                  physicsTopic={item.lessonName}
                  voiceId={voiceId}
                  speed={speed}
                  autoStart
                  recordingConsent={recordingConsent}
                  onGrantConsent={onGrantConsent}
                  onSaveMistake={onSaveMistake}
                />
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

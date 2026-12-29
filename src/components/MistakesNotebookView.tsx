import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Flag,
  Headphones,
  MessageSquareText,
  Mic,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { sanitizeTextForSpeech } from '../lib/audioService';
import { SentencePhonetics } from './SentencePhonetics';
import { SpeakButton } from './SpeakButton';
import { VoiceRecorderCard } from './VoiceRecorderCard';
import type { MistakeCategory, MistakeEntry, SaveMistakeInput } from '../types/phyEnglish';

interface MistakesNotebookViewProps {
  mistakes: MistakeEntry[];
  voiceId: string;
  speed: number;
  isAuthenticated: boolean;
  recordingConsent: boolean;
  onGrantConsent: () => void;
  onAddMistake: (mistake: SaveMistakeInput) => Promise<void>;
  onUpdateMistake: (
    id: string,
    updates: Partial<
      Pick<
        MistakeEntry,
        | 'status'
        | 'needsMentorSupport'
        | 'sharedWithMentor'
        | 'repeatCount'
        | 'audioDataUrl'
        | 'audioDurationSec'
      >
    >
  ) => Promise<void>;
  onDeleteMistake: (id: string) => Promise<void>;
  onRequestSignIn: () => void;
}

const CATEGORY_LABELS: Record<MistakeCategory, string> = {
  pronunciation: 'Phát âm',
  stress: 'Trọng âm',
  intonation: 'Ngữ điệu',
  grammar: 'Ngữ pháp',
  vocabulary: 'Từ vựng',
  terminology: 'Thuật ngữ Vật lí',
  formula: 'Đọc công thức',
  reflex: 'Phản xạ hỏi đáp',
  physics: 'Kiến thức chuyên môn',
};

export function MistakesNotebookView({
  mistakes,
  voiceId,
  speed,
  isAuthenticated,
  recordingConsent,
  onGrantConsent,
  onAddMistake,
  onUpdateMistake,
  onDeleteMistake,
  onRequestSignIn,
}: MistakesNotebookViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | MistakeCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'needs_practice' | 'improved'>('all');
  const [practicingId, setPracticingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Manual entry form
  const [newCategory, setNewCategory] = useState<MistakeCategory>('pronunciation');
  const [newSpoken, setNewSpoken] = useState('');
  const [newCorrection, setNewCorrection] = useState('');
  const [newExplanation, setNewExplanation] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = mistakes.filter((m) => {
    if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
    if (statusFilter !== 'all' && m.status !== statusFilter) return false;
    return true;
  });

  const handleExportReport = () => {
    const lines = [
      'SỔ TAY LỖI SAI THÔNG MINH – PHY-ENGLISH',
      `Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`,
      `Tổng số mục: ${filtered.length}`,
      '------------------------------------------------------------',
      ...filtered.map(
        (m, idx) =>
          `${idx + 1}. [${CATEGORY_LABELS[m.category]}] (${m.status === 'improved' ? 'Đã cải thiện' : 'Cần luyện thêm'})\n` +
          `   - Đã nói: ${m.spokenContent}\n` +
          `   - Đề xuất sửa: ${m.suggestedCorrection}\n` +
          `   - Giải thích: ${m.explanationVi}\n` +
          `   - Số lần lặp lại: ${m.repeatCount} | Cần trợ giảng: ${m.needsMentorSupport ? 'Có' : 'Không'}\n`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PHY-ENGLISH-So-tay-loi-sai.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddSubmit = async () => {
    if (!newSpoken.trim() || !newCorrection.trim()) return;
    await onAddMistake({
      category: newCategory,
      spokenContent: newSpoken.trim(),
      suggestedCorrection: newCorrection.trim(),
      explanationVi: newExplanation.trim() || 'Ghi chú thủ công bởi giáo viên.',
    });
    setNewSpoken('');
    setNewCorrection('');
    setNewExplanation('');
    setShowAddForm(false);
    setNotice('Đã thêm mục mới vào Sổ tay lỗi sai.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold text-[#101827] dark:text-white">
            Sổ tay lỗi sai thông minh
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Dữ liệu riêng tư của giáo viên. Hệ thống chỉ chia sẻ mục lỗi hoặc đoạn ghi âm khi thầy/cô chủ động bấm gửi cho Học sinh trợ giảng, và có thể gỡ bất cứ lúc nào.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất báo cáo (.txt)</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#164E78] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#123f61]"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm lỗi cần ghi nhớ</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {showAddForm && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-sm font-semibold text-[#101827] dark:text-white">
            Ghi chú lỗi mới vào sổ tay
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Phân loại lỗi
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as MistakeCategory)}
                className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {(Object.keys(CATEGORY_LABELS) as MistakeCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Nội dung đã nói / hay nhầm
              </label>
              <input
                type="text"
                value={newSpoken}
                onChange={(e) => setNewSpoken(e.target.value)}
                placeholder="VD: weight of 5 kilograms"
                className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Cách diễn đạt / phát âm đề xuất
              </label>
              <input
                type="text"
                value={newCorrection}
                onChange={(e) => setNewCorrection(e.target.value)}
                placeholder="VD: mass of 5 kilograms"
                className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Giải thích bằng tiếng Việt
              </label>
              <input
                type="text"
                value={newExplanation}
                onChange={(e) => setNewExplanation(e.target.value)}
                placeholder="VD: Kilogram là đơn vị khối lượng (mass)"
                className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[38px] rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleAddSubmit}
              className="min-h-[38px] rounded-lg bg-[#164E78] px-4 py-1.5 text-xs font-semibold text-white"
            >
              Lưu vào sổ tay
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium ${
              statusFilter === 'all'
                ? 'bg-[#101827] text-white dark:bg-white dark:text-[#101827]'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Tất cả ({mistakes.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('needs_practice')}
            className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium ${
              statusFilter === 'needs_practice'
                ? 'bg-[#164E78] text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Cần luyện thêm ({mistakes.filter((m) => m.status === 'needs_practice').length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('improved')}
            className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium ${
              statusFilter === 'improved'
                ? 'bg-emerald-700 text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Đã cải thiện ({mistakes.filter((m) => m.status === 'improved').length})
          </button>
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | MistakeCategory)}
          className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="all">Mọi nhóm lỗi (9 nhóm)</option>
          {(Object.keys(CATEGORY_LABELS) as MistakeCategory[]).map((cat) => (
            <option key={cat} value={cat}>
              {CATEGORY_LABELS[cat]}
            </option>
          ))}
        </select>
      </div>

      {/* Mistake List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-sm font-medium text-[#101827] dark:text-white">
            Chưa có mục lỗi nào khớp bộ lọc hiện tại.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Khi luyện nói trong Phòng luyện phản xạ, thầy/cô có thể lưu ngay lỗi phát hiện để theo dõi tại đây.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((m) => {
            const cleanTarget = sanitizeTextForSpeech(m.suggestedCorrection) || m.suggestedCorrection;
            const inlineIpaMatch = m.suggestedCorrection.match(/\/[^/\n]{2,}\//);
            const inlineIpa = inlineIpaMatch ? inlineIpaMatch[0] : undefined;
            return (
            <div
              key={m.id}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex flex-wrap items-center gap-2">
                  {m.isDemo && (
                    <>
                      <span className="font-semibold text-[#164E78] dark:text-[#38BDF8]">
                        DỮ LIỆU TRẢI NGHIỆM
                      </span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <span className="font-semibold text-[#101827] dark:text-slate-200">
                    {CATEGORY_LABELS[m.category]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">Lặp lại: {m.repeatCount} lần</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      m.status === 'improved'
                        ? 'font-medium text-emerald-700 dark:text-emerald-400'
                        : 'font-medium text-amber-700 dark:text-amber-400'
                    }
                  >
                    {m.status === 'improved' ? 'Đã cải thiện' : 'Cần luyện thêm'}
                  </span>
                </div>
                {!m.isDemo && (
                  <button
                    type="button"
                    onClick={() => onDeleteMistake(m.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    title="Xóa mục này"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Nội dung đã nói:</p>
                  <p className="mt-0.5 text-sm text-slate-800 dark:text-slate-200">{m.spokenContent}</p>
                </div>
                <div>
                  <p className="text-xs text-[#164E78] dark:text-[#38BDF8]">Đề xuất sửa chuẩn:</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#101827] dark:text-white">
                    {cleanTarget}
                  </p>
                  <SentencePhonetics text={cleanTarget} ipa={inlineIpa} />
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Giải thích: {m.explanationVi}
              </p>

              {m.audioDataUrl && (
                <div className="space-y-2 rounded-xl border border-[#164E78]/20 bg-[#164E78]/5 p-3 dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                      <Headphones className="h-3.5 w-3.5" />
                      <span>
                        Đoạn ghi âm đang gửi cho Trợ giảng
                        {m.audioDurationSec ? ` (~${Math.round(m.audioDurationSec)} giây)` : ''}
                      </span>
                    </span>
                    {!m.isDemo && (
                      <button
                        type="button"
                        onClick={async () => {
                          await onUpdateMistake(m.id, { audioDataUrl: '', audioDurationSec: 0 });
                          setNotice('Đã gỡ đoạn ghi âm khỏi máy chủ. Nội dung văn bản lỗi vẫn được giữ lại.');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:bg-slate-900 dark:text-red-300"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Gỡ đoạn ghi âm</span>
                      </button>
                    )}
                  </div>
                  <audio controls src={m.audioDataUrl} className="h-9 w-full max-w-md" />
                </div>
              )}

              {m.mentorCoachingNote && (
                <div className="space-y-1 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 dark:border-emerald-800/60 dark:bg-emerald-950/30">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                      <MessageSquareText className="h-3.5 w-3.5" />
                      <span>
                        Hướng dẫn sửa phát âm từ Trợ giảng ({m.mentorCoachedBy || 'Học sinh trợ giảng'})
                      </span>
                    </span>
                    {m.mentorCoachedAt && (
                      <span className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
                        {new Date(m.mentorCoachedAt).toLocaleDateString('vi-VN')}
                      </span>
                    )}
                  </div>
                  <p className="whitespace-pre-line text-xs leading-relaxed text-emerald-950 dark:text-emerald-100">
                    {m.mentorCoachingNote}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <SpeakButton text={cleanTarget} voiceId={voiceId} speed={speed} label="Đọc mẫu" />
                <button
                  type="button"
                  onClick={() => setPracticingId(practicingId === m.id ? null : m.id)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  <Mic className="h-3.5 w-3.5" />
                  <span>{practicingId === m.id ? 'Ẩn chấm điểm' : 'Thu âm & Chấm điểm'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (m.isDemo) {
                      setNotice('Mục minh họa không chỉnh sửa trực tiếp. Hãy đăng nhập và thêm mục của thầy/cô.');
                      return;
                    }
                    onUpdateMistake(m.id, {
                      status: m.status === 'improved' ? 'needs_practice' : 'improved',
                    });
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{m.status === 'improved' ? 'Đánh dấu cần ôn lại' : 'Đánh dấu đã cải thiện'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (m.isDemo) {
                      setNotice('Đăng nhập để đánh dấu cần trợ giảng hỗ trợ trên hồ sơ thật của thầy/cô.');
                      return;
                    }
                    onUpdateMistake(m.id, { needsMentorSupport: !m.needsMentorSupport });
                  }}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    m.needsMentorSupport
                      ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/40 dark:text-amber-300'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>{m.needsMentorSupport ? 'Cần trợ giảng sửa' : 'Gắn cờ nhờ trợ giảng'}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!isAuthenticated) {
                      onRequestSignIn();
                      return;
                    }
                    if (m.isDemo) {
                      setNotice('Mục mẫu chỉ mang tính minh họa và không chia sẻ lên hệ thống.');
                      return;
                    }
                    const nextShared = !m.sharedWithMentor;
                    await onUpdateMistake(m.id, { sharedWithMentor: nextShared });
                    if (!nextShared && m.audioDataUrl) {
                      setNotice('Đã tắt chia sẻ với Trợ giảng và tự động gỡ đoạn ghi âm kèm theo khỏi máy chủ.');
                    }
                  }}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    m.sharedWithMentor
                      ? 'border-[#164E78] bg-[#164E78]/10 text-[#164E78] dark:border-[#38BDF8] dark:text-[#38BDF8]'
                      : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>
                    {m.sharedWithMentor ? 'Đang chia sẻ với trợ giảng' : 'Chia sẻ cho trợ giảng'}
                  </span>
                </button>
              </div>

              {practicingId === m.id && (
                <div className="pt-2">
                  <VoiceRecorderCard
                    targetText={cleanTarget}
                    contextType={`Luyện khắc phục lỗi (${CATEGORY_LABELS[m.category]})`}
                    physicsTopic={m.lessonTitle || 'Vật lí THPT'}
                    voiceId={voiceId}
                    speed={speed}
                    autoStart
                    recordingConsent={recordingConsent}
                    onGrantConsent={onGrantConsent}
                    onAttachAudioToExisting={
                      !m.isDemo
                        ? async (audioDataUrl, audioDurationSec) => {
                            if (!isAuthenticated) {
                              onRequestSignIn();
                              return;
                            }
                            await onUpdateMistake(m.id, {
                              sharedWithMentor: true,
                              needsMentorSupport: true,
                              audioDataUrl,
                              audioDurationSec,
                            });
                            setNotice(
                              'Đã gửi kèm đoạn ghi âm cho Học sinh trợ giảng nghe và hướng dẫn sửa.'
                            );
                          }
                        : undefined
                    }
                  />
                </div>
              )}
            </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

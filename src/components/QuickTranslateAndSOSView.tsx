import { useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Copy,
  LifeBuoy,
  Loader2,
  Mic,
  Search,
  Send,
} from 'lucide-react';
import { ENGLISH_SOS_LIBRARY } from '../data/demoData';
import { parseApiJson } from '../lib/apiClient';
import { SentencePhonetics } from './SentencePhonetics';
import { SpeakButton } from './SpeakButton';
import { VoiceRecorderCard } from './VoiceRecorderCard';
import type { MistakeCategory } from '../types/phyEnglish';

interface QuickTranslateAndSOSViewProps {
  activeLessonTitle: string;
  voiceId: string;
  speed: number;
  recordingConsent: boolean;
  onGrantConsent: () => void;
  onSaveMistake: (mistake: {
    category: MistakeCategory;
    spokenContent: string;
    suggestedCorrection: string;
    explanationVi: string;
  }) => Promise<void>;
}

interface ClassroomTranslation {
  labelVi?: string;
  translationEn: string;
  ipa?: string;
  difficultWords: Array<{ word: string; ipa: string; noteVi: string }>;
  alternativesEn: string[];
}

export function QuickTranslateAndSOSView({
  activeLessonTitle,
  voiceId,
  speed,
  recordingConsent,
  onGrantConsent,
  onSaveMistake,
}: QuickTranslateAndSOSViewProps) {
  const [tab, setTab] = useState<'translate' | 'sos'>('translate');
  const [inputVi, setInputVi] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ClassroomTranslation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [practicingText, setPracticingText] = useState<string | null>(null);
  const [practiceNonce, setPracticeNonce] = useState(0);
  const [sosPracticeId, setSosPracticeId] = useState<string | null>(null);
  const [sosSearch, setSosSearch] = useState('');

  const handleTranslate = async () => {
    setError(null);
    if (!inputVi.trim()) {
      setError('Vui lòng nhập câu tiếng Việt thầy/cô muốn nói trên lớp.');
      return;
    }
    setLoading(true);
    setPracticingText(null);
    setIsSaved(false);
    try {
      const res = await fetch('/api/ai/quick-translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vietnameseText: inputVi.trim(),
          lessonContext: activeLessonTitle,
        }),
      });
      const data = await parseApiJson<{
        result?: ClassroomTranslation;
        versions?: ClassroomTranslation[];
      }>(res, 'Không thể dịch câu này lúc này.');
      const picked = data.result ?? data.versions?.[0] ?? null;
      if (!picked || !picked.translationEn) {
        throw new Error('Không thể dịch câu này lúc này.');
      }
      setResult(picked);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ dịch nhanh.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(key);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const filteredSOS = ENGLISH_SOS_LIBRARY.filter((item) => {
    const q = sosSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      item.situationVi.toLowerCase().includes(q) ||
      item.english.toLowerCase().includes(q) ||
      item.vietnamese.toLowerCase().includes(q)
    );
  });

  const samplePrompts = [
    'Các em hãy vẽ vectơ trọng lực hướng thẳng đứng xuống dưới.',
    'Nếu tăng góc giữa hai lực thì độ lớn hợp lực sẽ giảm đi.',
    'Nhóm nào đã đo xong lực kế thì ghi kết quả lên bảng nhé.',
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold text-[#101827] dark:text-white">
            Dịch nhanh đứng lớp & English SOS
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Dùng khi phát sinh câu tiếng Việt ngoài giáo án (dịch ngay 1 câu chuẩn đứng lớp kèm IPA để bật miệng nói tức thì) hoặc mở phao cứu hộ SOS đột xuất trên lớp.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#111827]">
          <button
            type="button"
            onClick={() => setTab('translate')}
            className={`min-h-[38px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-medium transition-colors ${
              tab === 'translate'
                ? 'bg-[#164E78] text-white'
                : 'text-slate-600 hover:text-[#101827] dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Dịch nhanh chuẩn đứng lớp
          </button>
          <button
            type="button"
            onClick={() => setTab('sos')}
            className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-medium transition-colors ${
              tab === 'sos'
                ? 'bg-[#164E78] text-white'
                : 'text-slate-600 hover:text-[#101827] dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <LifeBuoy className="h-3.5 w-3.5" />
            <span>English SOS đứng lớp</span>
          </button>
        </div>
      </div>

      {tab === 'translate' ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <label className="block text-sm font-semibold text-[#101827] dark:text-white">
              Nhập câu tiếng Việt cần nói trên lớp Vật lí
            </label>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Ngữ cảnh bài đang chọn: {activeLessonTitle}
            </p>
            <textarea
              rows={3}
              value={inputVi}
              onChange={(e) => setInputVi(e.target.value)}
              placeholder="Ví dụ: Hãy phân tích trọng lực thành hai thành phần song song và vuông góc với mặt phẳng nghiêng."
              className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm text-[#101827] focus:border-[#164E78] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {samplePrompts.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setInputVi(sp)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-xs text-slate-600 hover:border-[#164E78]/40 hover:text-[#164E78] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
                  >
                    “{sp.slice(0, 42)}...”
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={handleTranslate}
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#164E78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#123f61] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang dịch chuẩn đứng lớp...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Dịch chuẩn đứng lớp</span>
                  </>
                )}
              </button>
            </div>
            {error && (
              <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
            )}
          </div>

          {result && (
            <div className="rounded-2xl border border-[#164E78]/25 bg-white p-6 shadow-xs dark:border-[#38BDF8]/30 dark:bg-[#111827]">
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Main Classroom Sentence */}
                <div className="flex flex-col justify-between lg:col-span-7">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#164E78] dark:text-[#38BDF8]">
                      {result.labelVi || 'Câu tiếng Anh chuẩn đứng lớp'}
                    </p>
                    <p className="mt-3 text-xl font-semibold leading-relaxed text-[#101827] dark:text-white">
                      “{result.translationEn}”
                    </p>
                    <SentencePhonetics text={result.translationEn} ipa={result.ipa} className="mt-3" />
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <SpeakButton text={result.translationEn} voiceId={voiceId} speed={speed} label="Đọc mẫu" size="md" />
                    <button
                      type="button"
                      onClick={() => handleCopy(result.translationEn, 'classroom')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      {copiedId === 'classroom' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedId === 'classroom' ? 'Đã chép' : 'Sao chép'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isSaved}
                      onClick={async () => {
                        await onSaveMistake({
                          category: 'vocabulary',
                          spokenContent: inputVi.trim(),
                          suggestedCorrection: result.translationEn,
                          explanationVi: 'Lưu từ Góc dịch nhanh chuẩn đứng lớp.',
                        });
                        setIsSaved(true);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      <span>{isSaved ? 'Đã lưu sổ tay' : 'Lưu sổ tay'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPracticingText(result.translationEn);
                        setPracticeNonce((n) => n + 1);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#164E78]/10 px-3 py-1.5 text-xs font-semibold text-[#164E78] hover:bg-[#164E78]/20 dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>Thu âm & Chấm điểm</span>
                    </button>
                  </div>
                </div>

                {/* Difficult words & concise alternatives */}
                <div className="space-y-4 border-t border-slate-100 pt-4 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6 dark:border-slate-800">
                  {result.difficultWords.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Từ khó & mẹo phát âm nhanh:
                      </p>
                      <ul className="mt-2 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                        {result.difficultWords.map((w, i) => (
                          <li key={i} className="leading-relaxed">
                            <span className="font-semibold text-[#101827] dark:text-white">{w.word}</span>{' '}
                            <span className="font-mono-tabular text-[#164E78] dark:text-[#38BDF8]">
                              {w.ipa}
                            </span>{' '}
                            — {w.noteVi}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.alternativesEn.length > 0 && (
                    <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Cách nói thay thế gọn:
                      </p>
                      <ul className="mt-1.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                        {result.alternativesEn.map((alt, i) => (
                          <li key={i} className="leading-relaxed">• {alt}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {practicingText && (
            <div className="space-y-3 rounded-2xl border border-[#164E78]/30 bg-white p-5 dark:border-[#38BDF8]/40 dark:bg-[#111827]">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[#101827] dark:text-white">
                  Luyện nói ngay: “{practicingText}”
                </p>
                <SpeakButton text={practicingText} voiceId={voiceId} speed={speed} label="Nghe mẫu" />
              </div>
              <VoiceRecorderCard
                targetText={practicingText}
                contextType="Luyện nói từ Góc dịch nhanh"
                physicsTopic={activeLessonTitle}
                voiceId={voiceId}
                speed={speed}
                autoStart
                autoStartTrigger={practiceNonce}
                recordingConsent={recordingConsent}
                onGrantConsent={onGrantConsent}
                onSaveMistake={onSaveMistake}
              />
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="relative max-w-xl">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={sosSearch}
              onChange={(e) => setSosSearch(e.target.value)}
              placeholder="Tìm nhanh theo tình huống tiếng Việt (VD: nghe rõ, quá nhanh, suy nghĩ, vẽ sơ đồ, tiếng Việt...)"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm text-[#101827] focus:border-[#164E78] focus:outline-none dark:border-slate-700 dark:bg-[#111827] dark:text-white"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredSOS.map((item) => {
              const isPracticing = sosPracticeId === item.id;
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                      Tình huống: {item.situationVi}
                    </p>
                    <p className="mt-2 text-base font-semibold text-[#101827] dark:text-white">
                      “{item.english}”
                    </p>
                    <SentencePhonetics text={item.english} ipa={item.ipa} className="mt-2" />
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{item.vietnamese}</p>
                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                      Gợi ý sư phạm: {item.tipVi}
                    </p>
                  </div>
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <SpeakButton text={item.english} voiceId={voiceId} speed={speed} label="Đọc mẫu" />
                      <button
                        type="button"
                        onClick={() => setSosPracticeId(isPracticing ? null : item.id)}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          isPracticing
                            ? 'bg-[#164E78] text-white'
                            : 'bg-[#164E78]/10 text-[#164E78] hover:bg-[#164E78]/20 dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]'
                        }`}
                      >
                        <Mic className="h-3.5 w-3.5" />
                        <span>{isPracticing ? 'Ẩn chấm điểm' : 'Thu âm & Chấm điểm'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.english, item.id)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                      >
                        {copiedId === item.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copiedId === item.id ? 'Đã chép' : 'Sao chép'}</span>
                      </button>
                    </div>
                    {isPracticing && (
                      <VoiceRecorderCard
                        targetText={item.english}
                        contextType={`Luyện câu cứu trợ đứng lớp – ${item.situationVi}`}
                        physicsTopic={activeLessonTitle}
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
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

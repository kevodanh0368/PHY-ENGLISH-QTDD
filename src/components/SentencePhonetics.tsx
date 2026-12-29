import { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { parseApiJson } from '../lib/apiClient';
import { sanitizeTextForSpeech } from '../lib/audioService';

interface PhoneticWord {
  word: string;
  ipa: string;
  stressNoteVi: string;
}

interface PhoneticsPayload {
  ipa: string;
  keyWords?: PhoneticWord[];
}

// Client-side cache so repeated views of the same sentence are instantaneous
const phoneticsCache = new Map<string, PhoneticsPayload>();

interface SentencePhoneticsProps {
  text: string;
  ipa?: string;
  className?: string;
}

export function SentencePhonetics({ text, ipa, className = '' }: SentencePhoneticsProps) {
  const cleanText = sanitizeTextForSpeech(text) || text.trim();
  const [fetched, setFetched] = useState<PhoneticsPayload | null>(() =>
    cleanText ? phoneticsCache.get(cleanText) || null : null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    if (!cleanText) {
      setFetched(null);
      return;
    }
    setFetched(phoneticsCache.get(cleanText) || null);
  }, [cleanText]);

  const resolvedIpa = ipa?.trim() || fetched?.ipa?.trim() || '';

  const handleLoadPhonetics = async () => {
    if (!cleanText || loading) return;
    const cached = phoneticsCache.get(cleanText);
    if (cached) {
      setFetched(cached);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/phonetics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanText }),
      });
      const data = await parseApiJson<PhoneticsPayload>(
        res,
        'Không tạo được phiên âm IPA.'
      );
      if (!data.ipa) {
        throw new Error('Không tạo được phiên âm IPA.');
      }
      phoneticsCache.set(cleanText, data);
      setFetched(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được phiên âm IPA.');
    } finally {
      setLoading(false);
    }
  };

  if (resolvedIpa) {
    return (
      <div
        className={`rounded-lg border border-slate-200/80 bg-slate-50/80 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/60 ${className}`}
      >
        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          Phiên âm IPA
        </p>
        <p className="mt-0.5 font-mono-tabular text-xs leading-relaxed text-[#164E78] dark:text-[#38BDF8]">
          {resolvedIpa}
        </p>
        {fetched?.keyWords && fetched.keyWords.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-200/70 pt-1.5 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
            {fetched.keyWords.map((kw, i) => (
              <span key={i}>
                <strong className="text-[#101827] dark:text-slate-200">{kw.word}</strong>{' '}
                <span className="font-mono-tabular text-[#164E78] dark:text-[#38BDF8]">{kw.ipa}</span>{' '}
                ({kw.stressNoteVi})
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={handleLoadPhonetics}
        disabled={loading}
        className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#164E78] hover:border-[#164E78]/40 hover:bg-[#164E78]/5 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-[#38BDF8]"
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Sparkles className="h-3.5 w-3.5" />
        )}
        <span>{loading ? 'Đang tạo phiên âm IPA...' : 'Hiện phiên âm IPA'}</span>
      </button>
      {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
    </div>
  );
}

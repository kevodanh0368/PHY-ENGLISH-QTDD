import { useState } from 'react';
import { Loader2, Square, Volume2 } from 'lucide-react';
import {
  prefetchGeminiTTS,
  speakWithGeminiTTS,
  stopActiveSpeech,
} from '../lib/audioService';

interface SpeakButtonProps {
  text: string;
  voiceId: string;
  speed: number;
  studentPersona?: string;
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
  onError?: (msg: string) => void;
}

export function SpeakButton({
  text,
  voiceId,
  speed,
  studentPersona,
  label = 'Đọc mẫu',
  size = 'sm',
  className = '',
  onError,
}: SpeakButtonProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [localError, setLocalError] = useState<string | null>(null);

  const handlePrefetch = () => {
    if (status === 'idle' && text.trim()) {
      prefetchGeminiTTS({ text, voiceId, speed, studentPersona });
    }
  };

  const handleClick = async () => {
    setLocalError(null);
    if (status === 'playing') {
      stopActiveSpeech();
      setStatus('idle');
      return;
    }
    if (status === 'loading') return;

    setStatus('loading');
    try {
      await speakWithGeminiTTS({
        text,
        voiceId,
        speed,
        studentPersona,
        onStart: () => setStatus('playing'),
        onEnd: () => setStatus('idle'),
      });
    } catch (err) {
      setStatus('idle');
      const msg =
        err instanceof Error ? err.message : 'Chức năng giọng đọc AI hiện chưa khả dụng.';
      setLocalError(msg);
      onError?.(msg);
    }
  };

  const sizeClasses =
    size === 'md'
      ? 'min-h-[42px] px-4 py-2 text-sm gap-2'
      : 'min-h-[36px] px-3 py-1.5 text-xs gap-1.5';

  return (
    <div className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={handleClick}
        onMouseEnter={handlePrefetch}
        onFocus={handlePrefetch}
        className={`inline-flex items-center whitespace-nowrap shrink-0 rounded-lg border font-medium transition-colors ${sizeClasses} ${
          status === 'playing'
            ? 'border-[#164E78] bg-[#164E78] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#101827]'
            : 'border-slate-200 bg-white text-slate-700 hover:border-[#164E78]/40 hover:text-[#164E78] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-[#38BDF8]/50 dark:hover:text-[#38BDF8]'
        } ${className}`}
      >
        {status === 'loading' ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : status === 'playing' ? (
          <Square className="h-3.5 w-3.5 fill-current" />
        ) : (
          <Volume2 className="h-3.5 w-3.5" />
        )}
        <span>{status === 'loading' ? 'Đang tạo giọng...' : status === 'playing' ? 'Dừng' : label}</span>
      </button>
      {localError && (
        <span className="mt-1 max-w-xs text-xs text-red-600 dark:text-red-400">{localError}</span>
      )}
    </div>
  );
}

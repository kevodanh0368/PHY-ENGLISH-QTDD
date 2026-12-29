import { useEffect, useState } from 'react';
import { Volume2, X, Check, Loader2, Square, Zap, Sparkles } from 'lucide-react';
import {
  getTtsMode,
  PLAYBACK_SPEEDS,
  setTtsMode,
  SUPPORTED_VOICES,
  speakWithGeminiTTS,
  stopActiveSpeech,
  type TtsMode,
} from '../lib/audioService';

interface VoiceSettingsModalProps {
  open: boolean;
  onClose: () => void;
  selectedVoice: string;
  selectedSpeed: number;
  onSave: (voiceId: string, speed: number, ttsMode?: TtsMode) => void;
}

const SAMPLE_PREVIEW_TEXT =
  'Good morning, class. Today we will apply the parallelogram rule to find the resultant force.';

export function VoiceSettingsModal({
  open,
  onClose,
  selectedVoice,
  selectedSpeed,
  onSave,
}: VoiceSettingsModalProps) {
  const [voice, setVoice] = useState(selectedVoice);
  const [speed, setSpeed] = useState(selectedSpeed);
  const [ttsMode, setLocalTtsMode] = useState<TtsMode>(() => getTtsMode());
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setVoice(selectedVoice);
      setSpeed(selectedSpeed);
      setLocalTtsMode(getTtsMode());
      setLoadingVoiceId(null);
      setPlayingVoiceId(null);
      setError(null);
    }
  }, [open, selectedVoice, selectedSpeed]);

  if (!open) return null;

  const handlePreview = async (voiceId: string) => {
    setError(null);
    if (playingVoiceId === voiceId || loadingVoiceId === voiceId) {
      stopActiveSpeech();
      setLoadingVoiceId(null);
      setPlayingVoiceId(null);
      return;
    }
    setPlayingVoiceId(null);
    setLoadingVoiceId(voiceId);
    try {
      await speakWithGeminiTTS({
        text: SAMPLE_PREVIEW_TEXT,
        voiceId,
        speed,
        modeOverride: ttsMode,
        onStart: () => {
          setLoadingVoiceId(null);
          setPlayingVoiceId(voiceId);
        },
        onEnd: () => {
          setLoadingVoiceId(null);
          setPlayingVoiceId(null);
        },
      });
    } catch (err) {
      setLoadingVoiceId(null);
      setPlayingVoiceId(null);
      setError(err instanceof Error ? err.message : 'Không thể phát giọng mẫu lúc này.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Cấu hình giọng đọc và tốc độ phát"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-[#101827] dark:text-white">
              Giọng đọc mẫu & Tốc độ phát
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Hệ thống mặc định dùng <strong>Giọng bản xứ AI (Studio)</strong> ấm áp, mượt và tự nhiên như giáo viên thật, tự động lưu đệm để nghe lại ngay không độ trễ.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopActiveSpeech();
              onClose();
            }}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Playback Engine Mode Toggle */}
          <div>
            <label className="text-sm font-medium text-[#101827] dark:text-slate-200">
              Chế độ phát giọng đọc
            </label>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setLocalTtsMode('studio')}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  ttsMode === 'studio'
                    ? 'border-[#164E78] bg-[#164E78]/5 dark:border-[#38BDF8] dark:bg-[#38BDF8]/10'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#101827] dark:text-white">
                    <Sparkles className="h-4 w-4 text-[#164E78] dark:text-[#38BDF8]" />
                    <span>Giọng bản xứ AI tự nhiên (Mặc định)</span>
                  </span>
                  {ttsMode === 'studio' && (
                    <Check className="h-4 w-4 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Giọng phòng thu mượt mà, nối âm và nhấn ngữ điệu tự nhiên như người thật (giữ nguyên âm sắc ấm ở mọi tốc độ chậm/nhanh).
                </p>
              </button>

              <button
                type="button"
                onClick={() => setLocalTtsMode('instant')}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  ttsMode === 'instant'
                    ? 'border-[#164E78] bg-[#164E78]/5 dark:border-[#38BDF8] dark:bg-[#38BDF8]/10'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#101827] dark:text-white">
                    <Zap className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Giọng trên thiết bị (Ngoại tuyến)</span>
                  </span>
                  {ttsMode === 'instant' && (
                    <Check className="h-4 w-4 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Dùng giọng cài sẵn của trình duyệt/máy tính, không cần kết nối mạng (chất lượng giọng tùy thuộc hệ điều hành đang dùng).
                </p>
              </button>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-[#101827] dark:text-slate-200">
              Tốc độ đọc mẫu (mặc định tự nhiên: 1,0×)
            </label>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {PLAYBACK_SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`min-h-[40px] rounded-lg px-4 py-2 text-sm font-medium font-mono-tabular transition-colors ${
                    speed === s
                      ? 'bg-[#164E78] text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {s.toString().replace('.', ',')}×
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-[#101827] dark:text-slate-200">
              Chọn giọng đọc bản xứ
            </label>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
              {SUPPORTED_VOICES.map((v) => {
                const isSelected = voice === v.id;
                const isLoading = loadingVoiceId === v.id;
                const isPlaying = playingVoiceId === v.id;
                return (
                  <div
                    key={v.id}
                    onClick={() => setVoice(v.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setVoice(v.id);
                    }}
                    className={`rounded-xl border p-4 transition-colors ${
                      isSelected
                        ? 'border-[#164E78] bg-[#164E78]/5 dark:border-[#38BDF8] dark:bg-[#38BDF8]/10'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#101827] dark:text-white">
                          {v.label}
                        </p>
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          {v.description}
                        </p>
                      </div>
                      {isSelected && (
                        <Check className="h-4 w-4 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
                      )}
                    </div>
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePreview(v.id);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        {isPlaying ? (
                          <>
                            <Square className="h-3.5 w-3.5 fill-current" />
                            <span>Dừng nghe thử</span>
                          </>
                        ) : isLoading ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Đang tạo giọng...</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>Nghe thử giọng</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              stopActiveSpeech();
              onClose();
            }}
            className="min-h-[42px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => {
              stopActiveSpeech();
              setTtsMode(ttsMode);
              onSave(voice, speed, ttsMode);
              onClose();
            }}
            className="min-h-[42px] rounded-lg bg-[#164E78] px-5 py-2 text-sm font-medium text-white hover:bg-[#123f61]"
          >
            Lưu cấu hình giọng đọc
          </button>
        </div>
      </div>
    </div>
  );
}

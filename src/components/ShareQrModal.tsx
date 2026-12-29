import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Maximize2,
  QrCode,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';

const CUSTOM_URL_STORAGE_KEY = 'phy_english_custom_qr_url';
const QR_URL_CHANGED_EVENT = 'phy-english-qr-url-changed';

const OFFICIAL_PROJECT_NAME =
  'PHY-ENGLISH – Hệ thống hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp trợ giảng học sinh';

function getCurrentWindowOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

function isInternalPreviewHost(url: string): boolean {
  return /localhost|127\.0\.0\.1|ais-dev-|ais-pre-/i.test(url);
}

function readSavedPublicUrl(): string {
  try {
    return localStorage.getItem(CUSTOM_URL_STORAGE_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

function savePublicUrl(url: string) {
  try {
    const trimmed = url.trim();
    if (trimmed) {
      localStorage.setItem(CUSTOM_URL_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(CUSTOM_URL_STORAGE_KEY);
    }
    window.dispatchEvent(new Event(QR_URL_CHANGED_EVENT));
  } catch {
    // ignore storage errors
  }
}

function useResolvedQrUrl() {
  const [savedUrl, setSavedUrl] = useState<string>(() => readSavedPublicUrl());
  const currentOrigin = getCurrentWindowOrigin();

  useEffect(() => {
    const sync = () => setSavedUrl(readSavedPublicUrl());
    window.addEventListener(QR_URL_CHANGED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(QR_URL_CHANGED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Priority:
  // 1. User-saved public URL (e.g. after Publish / Share)
  // 2. Current live window.location.origin (auto-works immediately once published!)
  const activeUrl = savedUrl || currentOrigin;
  return { activeUrl, savedUrl, currentOrigin };
}

function useQrDataUrl(targetUrl: string, size = 320) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!targetUrl) {
      setDataUrl('');
      return;
    }
    QRCode.toDataURL(targetUrl, {
      width: size,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#101827',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [targetUrl, size]);

  return dataUrl;
}

async function downloadBrandedQrPng(targetUrl: string) {
  if (!targetUrl) return;
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, targetUrl, {
    width: 640,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#101827',
      light: '#FFFFFF',
    },
  });

  const outCanvas = document.createElement('canvas');
  const width = 820;
  const height = 1040;
  outCanvas.width = width;
  outCanvas.height = height;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#164E78';
  ctx.fillRect(0, 0, width, 168);

  ctx.fillStyle = '#BAE6FD';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SV_STARTUP LẦN THỨ IX · QUÉT MÃ TRẢI NGHIỆM TRỰC TIẾP', width / 2, 52);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('PHY-ENGLISH', width / 2, 102);

  ctx.fillStyle = '#E0F2FE';
  ctx.font = '18px sans-serif';
  ctx.fillText('Hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp trợ giảng học sinh', width / 2, 140);

  const qrSize = 620;
  const qrX = (width - qrSize) / 2;
  const qrY = 204;
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 3;
  ctx.strokeRect(qrX - 12, qrY - 12, qrSize + 24, qrSize + 24);
  ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

  ctx.fillStyle = '#101827';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Quét bằng Camera điện thoại hoặc Zalo để dùng thử ngay', width / 2, 888);

  ctx.fillStyle = '#475569';
  ctx.font = '18px sans-serif';
  ctx.fillText('Không cần cài đặt · Có sẵn giáo án ví dụ trải nghiệm 10–12 & Phòng luyện phản xạ', width / 2, 926);

  ctx.fillStyle = '#164E78';
  ctx.font = 'bold 15px sans-serif';
  const displayUrl = targetUrl.length > 74 ? `${targetUrl.slice(0, 71)}...` : targetUrl;
  ctx.fillText(displayUrl, width / 2, 972);

  ctx.fillStyle = '#64748B';
  ctx.font = 'italic 16px sans-serif';
  ctx.fillText('Trường THPT Quang Trung – Đống Đa, Hà Nội', width / 2, 1008);

  const link = document.createElement('a');
  link.href = outCanvas.toDataURL('image/png');
  link.download = 'Ma_QR_Trai_Nghiem_PHY_ENGLISH.png';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

interface InlineQrCardProps {
  onOpenLargeModal: () => void;
}

export function InlineQrCard({ onOpenLargeModal }: InlineQrCardProps) {
  const { activeUrl } = useResolvedQrUrl();
  const qrDataUrl = useQrDataUrl(activeUrl, 220);
  const [copiedType, setCopiedType] = useState<'link' | 'invite' | null>(null);
  const isPreviewLink = isInternalPreviewHost(activeUrl);

  const handleCopy = async (text: string, type: 'link' | 'invite') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2200);
    } catch {
      // Clipboard fallback ignored silently
    }
  };

  const zaloInviteText =
    `Kính mời Quý Thầy/Cô trải nghiệm dùng thử ${OFFICIAL_PROJECT_NAME}.\n` +
    `• Không cần cài đặt, mở trực tiếp trên trình duyệt.\n` +
    `• Có sẵn các giáo án ví dụ trải nghiệm thử lớp 10–12, chuyển đổi thử giáo án của thầy cô, Phòng luyện phản xạ và Mô phỏng Vật lí tương tác.\n` +
    `Link trải nghiệm ngay: ${activeUrl}`;

  return (
    <section className="rounded-2xl border border-[#164E78]/20 bg-white p-5 dark:border-[#38BDF8]/25 dark:bg-[#111827]">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onOpenLargeModal}
            className="group relative flex h-32 w-32 shrink-0 items-center justify-center self-center rounded-xl border border-slate-200 bg-white p-2 shadow-xs transition-transform hover:scale-[1.02] sm:self-auto"
            title="Bấm để phóng to hoặc cập nhật đường dẫn mã QR"
          >
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Mã QR trải nghiệm ứng dụng PHY-ENGLISH"
                className="h-full w-full object-contain"
              />
            ) : (
              <QrCode className="h-10 w-10 text-slate-400" />
            )}
          </button>

          <div className="min-w-0 space-y-1.5">
            <p className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
              Mã QR Trải nghiệm trực tiếp · Dành cho Ban Giám khảo & Giáo viên dùng thử
            </p>
            <h3 className="text-base font-semibold text-[#101827] dark:text-white">
              Quét mã bằng Camera hoặc Zalo để mở ứng dụng ngay trên điện thoại
            </h3>
            {isPreviewLink ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs leading-relaxed text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                <strong>Lưu ý quan trọng:</strong> Bạn đang mở ở đường dẫn xem trước nội bộ. Để Giám khảo và giáo viên quét được từ điện thoại bên ngoài, hãy bấm <strong>Publish / Share</strong> trên AI Studio để xuất bản công khai rồi dán link công khai vào nút <strong>Phóng to & Đổi link QR</strong> (hoặc mở thẳng app từ link đã xuất bản).
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Đường dẫn công khai sẵn sàng để quét từ mọi điện thoại không cần cài đặt. Có thể phóng to trình chiếu tại gian hàng, tải ảnh PNG in Poster hoặc sao chép lời mời gửi Zalo.
              </p>
            )}
            <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {activeUrl}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-stretch">
          <button
            type="button"
            onClick={onOpenLargeModal}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#164E78] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#123f61]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Phóng to & Đổi link QR</span>
          </button>
          <button
            type="button"
            onClick={() => downloadBrandedQrPng(activeUrl)}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-[#101827] transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5 text-[#164E78] dark:text-[#38BDF8]" />
            <span>Tải ảnh QR in Poster (.png)</span>
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleCopy(activeUrl, 'link')}
              className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {copiedType === 'link' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedType === 'link' ? 'Đã chép link' : 'Chép link'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopy(zaloInviteText, 'invite')}
              className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {copiedType === 'invite' ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Send className="h-3.5 w-3.5 text-[#164E78] dark:text-[#38BDF8]" />
              )}
              <span>{copiedType === 'invite' ? 'Đã chép lời mời' : 'Lời mời Zalo'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

interface ShareQrModalProps {
  open: boolean;
  onClose: () => void;
}

export function ShareQrModal({ open, onClose }: ShareQrModalProps) {
  const { activeUrl, savedUrl, currentOrigin } = useResolvedQrUrl();
  const [draftUrl, setDraftUrl] = useState(savedUrl || currentOrigin);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [copiedType, setCopiedType] = useState<'link' | 'invite' | null>(null);

  useEffect(() => {
    if (open) {
      setDraftUrl(savedUrl || currentOrigin);
      setUrlError(null);
      setSavedToast(false);
    }
  }, [open, savedUrl, currentOrigin]);

  const normalizedDraft = draftUrl.trim();
  const isDraftValidHttp = (() => {
    if (!normalizedDraft) return false;
    try {
      const parsed = new URL(normalizedDraft);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  })();

  const effectiveUrl = isDraftValidHttp ? normalizedDraft : activeUrl;
  const qrDataUrl = useQrDataUrl(effectiveUrl, 480);

  if (!open) return null;

  const isPreviewLink = isInternalPreviewHost(effectiveUrl);

  const handleSaveCustomUrl = () => {
    setUrlError(null);
    const trimmed = draftUrl.trim();
    if (!trimmed) {
      savePublicUrl('');
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2000);
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new Error('INVALID_PROTOCOL');
      }
      savePublicUrl(trimmed);
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 2000);
    } catch {
      setUrlError('Đường dẫn chưa hợp lệ. Vui lòng dán đủ link bắt đầu bằng https://...');
    }
  };

  const zaloInviteText =
    `Kính mời Quý Thầy/Cô trải nghiệm dùng thử ${OFFICIAL_PROJECT_NAME}.\n` +
    `• Không cần cài đặt, mở trực tiếp trên trình duyệt.\n` +
    `• Có sẵn các giáo án ví dụ trải nghiệm thử lớp 10–12, chuyển đổi thử giáo án của thầy cô, Phòng luyện phản xạ và Mô phỏng Vật lí tương tác.\n` +
    `Link trải nghiệm ngay: ${effectiveUrl}`;

  const handleCopy = async (text: string, type: 'link' | 'invite') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Mã QR trải nghiệm PHY-ENGLISH"
    >
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#111827]">
        <div className="flex items-start justify-between gap-3 bg-[#164E78] px-5 py-4 text-white">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-wide text-sky-200 uppercase">
              SV_STARTUP lần thứ IX · Quét mã trải nghiệm trực tiếp
            </p>
            <h2 className="mt-0.5 text-base font-bold leading-snug">
              {OFFICIAL_PROJECT_NAME}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
            aria-label="Đóng cửa sổ mã QR"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {isPreviewLink && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-semibold">Vì sao điện thoại ngoài có thể bị lỗi khi quét link xem trước?</p>
                <p className="mt-0.5">
                  Link nội bộ <code className="font-mono">ais-dev / ais-pre</code> của AI Studio chỉ mở được cho chủ sở hữu khi chưa xuất bản công khai. Hãy bấm <strong>Publish (Xuất bản)</strong> trên AI Studio để lấy link Cloud Run công khai rồi dán vào ô dưới để tạo mã QR hoạt động trên mọi điện thoại.
                </p>
              </div>
            </div>
          )}

          {/* Editable Public URL input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Đường dẫn gắn vào mã QR (dán link công khai sau khi Xuất bản / Publish):
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
                placeholder="https://ten-ung-dung-cua-ban.run.app"
                className="min-h-[38px] min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-mono text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleSaveCustomUrl}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#123f61]"
              >
                {savedToast ? <Check className="h-3.5 w-3.5" /> : null}
                <span>{savedToast ? 'Đã cập nhật' : 'Cập nhật QR'}</span>
              </button>
              {savedUrl && (
                <button
                  type="button"
                  onClick={() => {
                    savePublicUrl('');
                    setDraftUrl(currentOrigin);
                  }}
                  className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-lg border border-slate-200 px-2.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  title="Dùng lại link trang hiện tại"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {urlError && <p className="text-xs text-red-600 dark:text-red-400">{urlError}</p>}
          </div>

          {/* Large crisp white QR frame */}
          <div className="flex flex-col items-center">
            <div className="rounded-2xl border-2 border-[#164E78]/20 bg-white p-4 shadow-sm">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Mã QR mở ứng dụng PHY-ENGLISH"
                  className="h-60 w-60 object-contain sm:h-68 sm:w-68"
                />
              ) : (
                <div className="flex h-60 w-60 items-center justify-center text-slate-400">
                  <QrCode className="h-14 w-14" />
                </div>
              )}
            </div>
            <p className="mt-3 text-center text-xs font-medium text-[#101827] dark:text-white">
              Mở Camera điện thoại hoặc quét QR Zalo để trải nghiệm ngay (không cần cài app)
            </p>
            <div className="mt-1.5 flex max-w-full items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              <ExternalLink className="h-3 w-3 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
              <span className="truncate font-mono">{effectiveUrl}</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => downloadBrandedQrPng(effectiveUrl)}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#164E78] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#123f61]"
            >
              <Download className="h-4 w-4" />
              <span>Tải ảnh QR (.png)</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopy(effectiveUrl, 'link')}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#101827] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {copiedType === 'link' ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{copiedType === 'link' ? 'Đã sao chép!' : 'Sao chép Link'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopy(zaloInviteText, 'invite')}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              {copiedType === 'invite' ? (
                <Check className="h-4 w-4" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>{copiedType === 'invite' ? 'Đã chép lời mời!' : 'Chép lời mời Zalo'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

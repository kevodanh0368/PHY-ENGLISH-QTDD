import { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Loader2, Maximize2, Minimize2, Presentation } from 'lucide-react';
import pptSlideCoverHeroImg from '../assets/images/ppt_slide_cover_hero_1798387412693.jpg';

const PUBLIC_APP_URL = 'https://phy-english-1.ai.studio';

interface PresentationCoverSlideProps {
  onDownloadPptx?: () => void;
  onStatus?: (msg: string) => void;
  onError?: (msg: string) => void;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể tải ảnh nền trang bìa.'));
    img.src = src;
  });
}

async function renderCoverSlideFullHdPng(qrDataUrl: string): Promise<string> {
  const W = 1920;
  const H = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Trình duyệt không hỗ trợ xuất ảnh Canvas.');

  // Base deep navy canvas
  ctx.fillStyle = '#0B1B34';
  ctx.fillRect(0, 0, W, H);

  // Draw generated 16:9 scientific prism & wave backdrop
  try {
    const bg = await loadImage(pptSlideCoverHeroImg);
    const scale = Math.max(W / bg.width, H / bg.height);
    const dw = bg.width * scale;
    const dh = bg.height * scale;
    ctx.drawImage(bg, (W - dw) / 2, (H - dh) / 2, dw, dh);
  } catch {
    // Graceful deep navy fallback if image fails
  }

  // Measured left editorial contrast scrim so typography is always ultra-crisp
  const scrim = ctx.createLinearGradient(0, 0, W * 0.72, 0);
  scrim.addColorStop(0, 'rgba(7, 17, 34, 0.94)');
  scrim.addColorStop(0.62, 'rgba(7, 17, 34, 0.76)');
  scrim.addColorStop(1, 'rgba(7, 17, 34, 0.08)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, W, H);

  // Subtle top & bottom framing hairlines
  ctx.fillStyle = 'rgba(245, 184, 46, 0.85)';
  ctx.fillRect(96, 76, 128, 4);

  // Kicker metadata (clean unboxed text)
  ctx.fillStyle = '#F5B82E';
  ctx.font = '600 22px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText(
    'CUỘC THI SV_STARTUP LẦN THỨ IX   ·   KHỐI THPT   ·   KINH DOANH TẠO TÁC ĐỘNG XÃ HỘI',
    96,
    126
  );

  // Hero Display Wordmark
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 112px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('PHY-ENGLISH', 92, 268);

  // Subtitle (wrapped cleanly within left 60%)
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 36px "Be Vietnam Pro", Arial, sans-serif';
  const subtitleLines = wrapCanvasText(
    ctx,
    'Hệ thống huấn luyện và hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp học sinh trợ giảng',
    1020
  );
  let y = 342;
  for (const line of subtitleLines) {
    ctx.fillText(line, 96, y);
    y += 52;
  }

  // Bilingual Slogan
  ctx.fillStyle = '#7DD3FC';
  ctx.font = 'italic 500 28px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('“Practice before teaching — Luyện trước khi dạy, tự tin khi đứng lớp”', 96, y + 28);

  // Hairline structural divider
  const divY = y + 78;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, divY);
  ctx.lineTo(1060, divY);
  ctx.stroke();

  // School & Team attribution block
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 26px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('TRƯỜNG THPT QUANG TRUNG – ĐỐNG ĐA, HÀ NỘI', 96, divY + 56);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 23px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText(
    'Nhóm tác giả: Phạm Nam Khánh · Nguyễn Nhã Thái An · Lê Minh Anh · Trần Hà Quang Minh · Lê Huy Phong',
    96,
    divY + 102
  );

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 22px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('Giáo viên hướng dẫn: ThS. Nguyễn Thị Huệ   ·   Đội ngũ 05 HS IELTS 7.0 – 8.0', 96, divY + 144);

  // Bottom legal reference hairline
  ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
  ctx.font = '500 19px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText(
    'Căn cứ triển khai: Kết luận 91-KL/TW  ·  Quyết định 2371/QĐ-TTg  ·  Công văn 8151/BGDĐT-ĐANN',
    96,
    H - 64
  );

  // Bottom-right clean QR card
  if (qrDataUrl) {
    try {
      const qrImg = await loadImage(qrDataUrl);
      const cardW = 236;
      const cardH = 268;
      const cardX = W - cardW - 84;
      const cardY = H - cardH - 58;

      ctx.fillStyle = 'rgba(11, 27, 52, 0.86)';
      ctx.strokeStyle = 'rgba(245, 184, 46, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 16);
      ctx.fill();
      ctx.stroke();

      // White QR inner frame
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(cardX + 22, cardY + 18, 192, 192, 10);
      ctx.fill();
      ctx.drawImage(qrImg, cardX + 30, cardY + 26, 176, 176);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 16px "Be Vietnam Pro", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Quét trải nghiệm trực tiếp', cardX + cardW / 2, cardY + 234);

      ctx.fillStyle = '#7DD3FC';
      ctx.font = '500 14px "IBM Plex Mono", monospace';
      ctx.fillText('phy-english-1.ai.studio', cardX + cardW / 2, cardY + 255);
      ctx.textAlign = 'left';
    } catch {
      // Ignore QR error on canvas
    }
  }

  return canvas.toDataURL('image/png');
}

export function PresentationCoverSlide({
  onDownloadPptx,
  onStatus,
  onError,
}: PresentationCoverSlideProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(PUBLIC_APP_URL, {
      width: 280,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B1B34', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  const enterPresentationMode = useCallback(async () => {
    setIsFullscreen(true);
    try {
      const target = stageRef.current || document.documentElement;
      if (target && typeof target.requestFullscreen === 'function' && !document.fullscreenElement) {
        await target.requestFullscreen();
      }
    } catch {
      // Full-viewport overlay fallback already active when iframe blocks native fullscreen
    }
  }, []);

  const exitPresentationMode = useCallback(async () => {
    setIsFullscreen(false);
    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        await document.exitFullscreen();
      }
    } catch {
      // ignore
    }
  }, []);

  const handleDownloadFullHdPng = useCallback(async () => {
    setExportingPng(true);
    try {
      const pngUrl = await renderCoverSlideFullHdPng(qrDataUrl);
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = 'Trang_Dau_Trinh_Chieu_PHY_ENGLISH_16x9_FullHD.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      onStatus?.('Đã xuất ảnh Trang đầu trình chiếu 16:9 Full HD (1920×1080 PNG)!');
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Không thể xuất ảnh Trang đầu trình chiếu.');
    } finally {
      setExportingPng(false);
    }
  }, [qrDataUrl, onStatus, onError]);

  const slideCanvas = (fullscreenMode: boolean) => (
    <div
      className={`relative w-full overflow-hidden bg-[#0B1B34] text-white select-none ${
        fullscreenMode
          ? 'aspect-video max-h-screen max-w-[177.78vh] shadow-2xl'
          : 'aspect-video rounded-2xl border border-slate-700/70 shadow-lg'
      }`}
    >
      {/* Generated museum-grade physics optical prism & wave backdrop */}
      <img
        src={pptSlideCoverHeroImg}
        alt="Nền trình chiếu quang học và sóng Vật lí PHY-ENGLISH"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover"
      />

      {/* Measured left editorial contrast scrim */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(7,17,34,0.95) 0%, rgba(7,17,34,0.78) 54%, rgba(7,17,34,0.12) 100%)',
        }}
      />

      {/* Slide Content Grid */}
      <div className="relative z-10 flex h-full flex-col justify-between p-[5%]">
        {/* Top Competition Header */}
        <div className="max-w-[66%]">
          <div className="h-[3px] w-12 bg-[#F5B82E] sm:w-16" />
          <p className="mt-2.5 text-[9px] font-semibold tracking-[0.14em] text-[#F5B82E] uppercase sm:text-[11px] lg:text-xs">
            Cuộc thi SV_STARTUP lần thứ IX · Khối THPT · Kinh doanh tạo tác động xã hội
          </p>
        </div>

        {/* Center Hero Wordmark & Thesis */}
        <div className="my-auto max-w-[64%] py-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl xl:text-6xl">
            PHY-ENGLISH
          </h1>
          <p className="mt-2.5 text-balance text-xs font-semibold leading-snug text-slate-100 sm:mt-3 sm:text-base lg:text-lg xl:text-xl">
            Hệ thống huấn luyện và hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp học sinh trợ giảng
          </p>
          <p className="mt-2 text-[10px] font-medium italic text-sky-300 sm:mt-3 sm:text-xs lg:text-sm">
            “Practice before teaching — Luyện trước khi dạy, tự tin khi đứng lớp”
          </p>

          <div className="my-3 h-px w-full max-w-xl bg-slate-400/25 sm:my-4" />

          <div className="space-y-1 text-[9px] sm:text-[11px] lg:text-xs">
            <p className="font-bold tracking-wide text-white">
              TRƯỜNG THPT QUANG TRUNG – ĐỐNG ĐA, HÀ NỘI
            </p>
            <p className="text-slate-200">
              <span className="text-slate-400">Nhóm tác giả:</span> Phạm Nam Khánh · Nguyễn Nhã Thái An · Lê Minh Anh · Trần Hà Quang Minh · Lê Huy Phong
            </p>
            <p className="text-slate-300">
              <span className="text-slate-400">Giáo viên hướng dẫn:</span> ThS. Nguyễn Thị Huệ
              <span className="mx-1.5 text-slate-500">·</span>
              <span>Đội ngũ 05 học sinh IELTS 7.0 – 8.0</span>
            </p>
          </div>
        </div>

        {/* Bottom Legal Footer */}
        <div className="flex items-end justify-between gap-4">
          <p className="max-w-[66%] text-[8px] font-medium text-slate-400 sm:text-[10px] lg:text-[11px]">
            Căn cứ triển khai: Kết luận 91-KL/TW · Quyết định 2371/QĐ-TTg · Công văn 8151/BGDĐT-ĐANN
          </p>
        </div>

        {/* Bottom-Right Live QR Card */}
        {qrDataUrl && (
          <div className="absolute bottom-[5%] right-[4.5%] hidden flex-col items-center rounded-xl border border-[#F5B82E]/40 bg-[#0B1B34]/85 p-2 text-center backdrop-blur-xs sm:flex sm:p-2.5">
            <div className="rounded-lg bg-white p-1.5">
              <img
                src={qrDataUrl}
                alt="Mã QR trải nghiệm ứng dụng PHY-ENGLISH"
                className={fullscreenMode ? 'h-24 w-24 lg:h-28 lg:w-28' : 'h-16 w-16 lg:h-20 lg:w-20'}
              />
            </div>
            <span className="mt-1.5 text-[9px] font-semibold text-white lg:text-[10px]">
              Quét trải nghiệm web
            </span>
            <span className="font-mono-tabular text-[8px] text-sky-300 lg:text-[9px]">
              phy-english-1.ai.studio
            </span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold tracking-wide text-[#164E78] uppercase dark:text-sky-400">
            Slide 01 · Trang đầu trình chiếu trước khi thuyết trình (16:9 Widescreen)
          </p>
          <h3 className="mt-0.5 text-sm font-bold text-[#101827] sm:text-base dark:text-white">
            Trang bìa trình chiếu chính thức PHY-ENGLISH — SV_STARTUP lần thứ IX
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={enterPresentationMode}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0F2342] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#164E78] whitespace-nowrap shrink-0"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Trình chiếu toàn màn hình</span>
          </button>
          <button
            type="button"
            disabled={exportingPng}
            onClick={handleDownloadFullHdPng}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#101827] transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            {exportingPng ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            <span>Tải ảnh Trang đầu 1080p (.png)</span>
          </button>
          {onDownloadPptx && (
            <button
              type="button"
              onClick={onDownloadPptx}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-[#0F2342] transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
            >
              <Presentation className="h-3.5 w-3.5" />
              <span>Tải PowerPoint 8 slide (.pptx)</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline 16:9 Live Preview */}
      {slideCanvas(false)}

      <p className="text-xs text-slate-600 dark:text-slate-400">
        Mẹo sân khấu: Bấm <strong>Trình chiếu toàn màn hình</strong> để giữ màn hình chờ chuyên nghiệp trước khi bước lên thuyết trình, hoặc bấm <strong>Tải PowerPoint 8 slide (.pptx)</strong> — trang bìa này đã được đặt làm <strong>Slide 1</strong> đầu tiên của bộ trình chiếu.
      </p>

      {/* True Fullscreen Presentation Stage Overlay */}
      {isFullscreen && (
        <div
          ref={stageRef}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black p-2 sm:p-4"
        >
          {slideCanvas(true)}
          <button
            type="button"
            onClick={exitPresentationMode}
            className="fixed right-4 top-4 inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/65 px-3 py-2 text-xs font-semibold text-white backdrop-blur-xs transition-opacity hover:bg-black/90"
          >
            <Minimize2 className="h-4 w-4" />
            <span>Thoát trình chiếu (Esc)</span>
          </button>
        </div>
      )}
    </div>
  );
}

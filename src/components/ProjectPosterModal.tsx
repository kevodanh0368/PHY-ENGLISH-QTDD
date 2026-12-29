import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { toPng } from 'html-to-image';
import {
  Download,
  ImagePlus,
  Loader2,
  Maximize2,
  Minimize2,
  Presentation,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import posterHeroNationalImg from '../assets/images/poster_hero_national_1797597643947.jpg';
import mentoringIllustration from '../assets/images/ppt_slide_reverse_mentoring_1797594799182.jpg';
import { downloadProtectedExport } from '../lib/proposalDownload';
import { EditablePosterStudio } from './EditablePosterStudio';
import { EditableSolutionSlide } from './EditableSolutionSlide';
import { EditableImpactSlide } from './EditableImpactSlide';

const CUSTOM_URL_STORAGE_KEY = 'phy_english_custom_qr_url';
const EVIDENCE_URL_STORAGE_KEY = 'phy_english_poster_evidence_url';
const DEFAULT_LIVE_APP_URL = 'https://phy-english-1.ai.studio';

function readSavedAppUrl(): string {
  try {
    const saved = localStorage.getItem(CUSTOM_URL_STORAGE_KEY)?.trim();
    if (saved) return saved;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_LIVE_APP_URL;
}

function readSavedEvidenceUrl(): string {
  try {
    return localStorage.getItem(EVIDENCE_URL_STORAGE_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

interface ProjectPosterModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProjectPosterModal({ open, onClose }: ProjectPosterModalProps) {
  const posterRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [appUrl, setAppUrl] = useState<string>(() => readSavedAppUrl());
  const [evidenceUrl, setEvidenceUrl] = useState<string>(() => readSavedEvidenceUrl());
  const [appQrSrc, setAppQrSrc] = useState<string>('');
  const [evidenceQrSrc, setEvidenceQrSrc] = useState<string>('');
  const [customPhoto, setCustomPhoto] = useState<string | null>(null);
  const [posterMode, setPosterMode] = useState<'editable' | 'solution' | 'impact' | 'illustrated' | 'a1'>('editable');
  const [showCustomize, setShowCustomize] = useState(false);
  const [fitToScreen, setFitToScreen] = useState(true);
  const [exportingPng, setExportingPng] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setAppUrl(readSavedAppUrl());
      setEvidenceUrl(readSavedEvidenceUrl());
      setExportError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const targetApp = appUrl.trim() || 'https://phy-english.edu.vn';
    const targetEvidence = evidenceUrl.trim() || targetApp;

    QRCode.toDataURL(targetApp, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B2545', light: '#FFFFFF' },
    })
      .then((src) => {
        if (active) setAppQrSrc(src);
      })
      .catch(() => undefined);

    QRCode.toDataURL(targetEvidence, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B2545', light: '#FFFFFF' },
    })
      .then((src) => {
        if (active) setEvidenceQrSrc(src);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [open, appUrl, evidenceUrl]);

  if (!open) return null;

  const displayAppUrl =
    appUrl.trim().length > 34 ? `${appUrl.trim().slice(0, 31)}...` : appUrl.trim();

  const handleSaveUrls = () => {
    try {
      if (appUrl.trim()) localStorage.setItem(CUSTOM_URL_STORAGE_KEY, appUrl.trim());
      if (evidenceUrl.trim()) {
        localStorage.setItem(EVIDENCE_URL_STORAGE_KEY, evidenceUrl.trim());
      } else {
        localStorage.removeItem(EVIDENCE_URL_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
    setShowCustomize(false);
  };

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDownloadPng = async () => {
    if (!posterRef.current) return;
    setExportingPng(true);
    setExportError(null);
    const wasFitted = fitToScreen;
    if (wasFitted) {
      setFitToScreen(false);
      await new Promise((r) => window.setTimeout(r, 80));
    }
    try {
      const dataUrl = await toPng(posterRef.current, {
        cacheBust: true,
        pixelRatio: 2.2,
        width: 1120,
        backgroundColor: '#FFFFFF',
      });
      const link = document.createElement('a');
      link.download = 'Poster_Du_An_PHY_ENGLISH_SV_STARTUP_IX.png';
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? `Không thể xuất ảnh PNG tự động (${err.message}). Thầy/cô có thể dùng nút "In / Lưu PDF khổ lớn" kế bên.`
          : 'Không thể xuất ảnh PNG lúc này. Vui lòng dùng nút In / Lưu PDF.'
      );
    } finally {
      if (wasFitted) setFitToScreen(true);
      setExportingPng(false);
    }
  };

  const handlePrintPoster = () => {
    document.body.classList.add('printing-poster');
    const cleanup = () => {
      document.body.classList.remove('printing-poster');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 3000);
  };

  const flowSteps = [
    { num: '01', title: 'Giáo án song ngữ', sub: '2 cột căn dòng · Xuất Word' },
    { num: '02', title: 'Luyện 5 khu', sub: 'Lộ trình khép kín · Mô phỏng theo bài' },
    { num: '03', title: 'Ôn 3–10 phút', sub: 'Sổ lỗi sai · Lọc 3–5 lỗi ưu tiên' },
    { num: '04', title: 'Zoom 1-1 30p', sub: '5 HS IELTS kèm phản xạ' },
  ];

  const pptxPosterHref = `/api/export/poster-a1-pptx?appUrl=${encodeURIComponent(
    appUrl.trim() || DEFAULT_LIVE_APP_URL
  )}&evidenceUrl=${encodeURIComponent(
    evidenceUrl.trim() || appUrl.trim() || DEFAULT_LIVE_APP_URL
  )}`;

  return (
    <div
      className="poster-modal-root fixed inset-0 z-50 flex flex-col bg-[#0B1526]/90 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Poster triển lãm dự án PHY-ENGLISH SV_STARTUP lần thứ IX"
    >
      {/* Top Action Toolbar (Hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 bg-[#0B1526] px-4 py-3 text-white sm:px-6">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-bold sm:text-base">
            Poster Vòng Quốc gia SV_STARTUP IX · Khổ đứng chuẩn in A1 / A2 / A3
          </h2>
          <p className="text-xs text-slate-300">
            Đồng bộ QĐ 3342/QĐ-BGDĐT · Kèm file PowerPoint khổ đứng A1 (.pptx) chỉnh sửa trực tiếp &amp; Kê khai AI bắt buộc
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-600 bg-slate-900/90 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setPosterMode('editable')}
              className={`rounded-md px-2.5 py-1.5 font-semibold transition-colors whitespace-nowrap ${
                posterMode === 'editable'
                  ? 'bg-emerald-400 text-[#05241A]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Poster Tự chỉnh sửa
            </button>
            <button
              type="button"
              onClick={() => setPosterMode('solution')}
              className={`rounded-md px-2.5 py-1.5 font-semibold transition-colors whitespace-nowrap ${
                posterMode === 'solution'
                  ? 'bg-amber-400 text-[#0B1F3A]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Slide Giải pháp (Tự sửa)
            </button>
            <button
              type="button"
              onClick={() => setPosterMode('impact')}
              className={`rounded-md px-2.5 py-1.5 font-semibold transition-colors whitespace-nowrap ${
                posterMode === 'impact'
                  ? 'bg-teal-400 text-[#05241A]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Slide Tác động XH
            </button>
            <button
              type="button"
              onClick={() => setPosterMode('illustrated')}
              className={`rounded-md px-2.5 py-1.5 font-semibold transition-colors whitespace-nowrap ${
                posterMode === 'illustrated'
                  ? 'bg-[#38BDF8] text-[#0B2545]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Poster Đồ họa PNG
            </button>
            <button
              type="button"
              onClick={() => setPosterMode('a1')}
              className={`rounded-md px-2.5 py-1.5 font-semibold transition-colors whitespace-nowrap ${
                posterMode === 'a1'
                  ? 'bg-[#F59E0B] text-[#0B2545]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Poster A1 Chi tiết
            </button>
          </div>

          {posterMode !== 'editable' && posterMode !== 'solution' && posterMode !== 'impact' && (
            <>
              <button
                type="button"
                onClick={() => setFitToScreen((prev) => !prev)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                {fitToScreen ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
                <span>{fitToScreen ? 'Xem 100%' : 'Vừa màn hình'}</span>
              </button>

              {posterMode === 'illustrated' ? (
                <button
                  type="button"
                  onClick={() => {
                    void downloadProtectedExport(
                      '/api/export/poster-team-png',
                      'Poster_PHY_ENGLISH_5HS_GVHD.png',
                      'Poster PNG (5 HS & GVHD)'
                    ).catch((err) => {
                      console.error(err);
                    });
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-[#06241B] transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Tải Poster PNG (Đủ 5 HS &amp; GVHD)</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setShowCustomize((prev) => !prev)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Tùy chỉnh QR &amp; Ảnh</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      void downloadProtectedExport(
                        pptxPosterHref,
                        'Poster_A1_Vong_Quoc_Gia_PHY_ENGLISH_SV_STARTUP_IX.pptx',
                        'Poster A1 (.pptx)'
                      ).catch((err) => {
                        console.error(err);
                      });
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#F59E0B] px-3.5 py-1.5 text-xs font-bold text-[#0B2545] transition-colors hover:bg-[#FBBF24] whitespace-nowrap shrink-0"
                  >
                    <Presentation className="h-3.5 w-3.5" />
                    <span>Tải Poster A1 (.pptx sửa được)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    disabled={exportingPng}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-100 transition-colors hover:bg-emerald-500/30 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {exportingPng ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    <span>{exportingPng ? 'Đang xuất ảnh...' : 'Tải ảnh PNG in A1'}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handlePrintPoster}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-100 transition-colors hover:bg-sky-500/30 whitespace-nowrap shrink-0"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>In / Lưu PDF</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-slate-200 transition-colors hover:bg-slate-700"
            aria-label="Đóng xem Poster"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Optional Customization Drawer */}
      {posterMode === 'a1' && showCustomize && (
        <div className="no-print border-b border-slate-700 bg-[#132238] px-4 py-3 text-white sm:px-6">
          <div className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-300">
                Link Mã QR trải nghiệm chính (sau khi Publish):
              </label>
              <input
                type="url"
                value={appUrl}
                onChange={(e) => setAppUrl(e.target.value)}
                placeholder="https://ten-app-cua-ban.run.app"
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-300">
                Link Mã QR Minh chứng & Kiểm chứng (Google Drive):
              </label>
              <input
                type="url"
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder="Để trống sẽ dùng chung link ứng dụng"
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white"
              />
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadPhoto}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-500 bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
              >
                <ImagePlus className="h-3.5 w-3.5 text-amber-300" />
                <span>Tải ảnh thật của nhóm</span>
              </button>
              {customPhoto && (
                <button
                  type="button"
                  onClick={() => setCustomPhoto(null)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-600 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
                  title="Quay lại ảnh minh họa mặc định"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveUrls}
                className="inline-flex min-h-[34px] items-center rounded-lg bg-[#F59E0B] px-3 py-1.5 text-xs font-bold text-[#0B2545] hover:bg-[#FBBF24]"
              >
                Lưu link QR
              </button>
            </div>
          </div>
        </div>
      )}

      {exportError && (
        <div className="no-print bg-amber-500/20 px-4 py-2 text-center text-xs text-amber-200">
          {exportError}
        </div>
      )}

      {/* Scrollable Poster Stage */}
      {posterMode === 'editable' ? (
        <EditablePosterStudio
          fitToScreen={fitToScreen}
          onToggleFit={() => setFitToScreen((prev) => !prev)}
          onPrint={handlePrintPoster}
        />
      ) : posterMode === 'solution' ? (
        <div className="flex-1 overflow-auto bg-[#0D1A2D] p-4 sm:p-5">
          <div className="mx-auto max-w-[1520px]">
            <EditableSolutionSlide
              compact={false}
              onError={(msg) => setExportError(msg)}
            />
          </div>
        </div>
      ) : posterMode === 'impact' ? (
        <div className="flex-1 overflow-auto bg-[#0D1A2D] p-4 sm:p-5">
          <div className="mx-auto max-w-[1520px]">
            <EditableImpactSlide
              compact={false}
              onError={(msg) => setExportError(msg)}
            />
          </div>
        </div>
      ) : (
      <div className="poster-scroll-stage flex-1 overflow-auto p-4 sm:p-6">
        {posterMode === 'illustrated' ? (
          <div className="mx-auto flex flex-col items-center">
            <div
              className="overflow-hidden rounded-xl bg-white shadow-2xl"
              style={{
                width: fitToScreen ? 'min(100%, 760px)' : '1199px',
              }}
            >
              <img
                src="/assets/poster-phy-english-team.png?v=3"
                alt="Poster dự án PHY-ENGLISH SV_STARTUP lần thứ IX ghi rõ tên 5 học sinh và GVHD ThS. Nguyễn Thị Huệ"
                referrerPolicy="no-referrer"
                className="block h-auto w-full"
              />
            </div>
          </div>
        ) : (
        <div
          className="poster-scale-outer mx-auto transition-transform duration-200"
          style={{
            width: fitToScreen ? 'min(100%, 840px)' : '1120px',
          }}
        >
          <div
            className="poster-scale-wrapper"
            style={{
              width: '1120px',
              transform: fitToScreen ? 'scale(0.75)' : 'scale(1)',
              transformOrigin: 'top left',
              marginBottom: fitToScreen ? '-380px' : '0px',
            }}
          >
            {/* ================================================================ */}
            {/* ULTRA-SCANNABLE EXHIBITION POSTER (1120px × ~1560px A-Ratio)     */}
            {/* High-Impact Visuals · Large Type · 60% Less Text · Booth-Ready   */}
            {/* ================================================================ */}
            <div
              id="phy-english-poster-canvas"
              ref={posterRef}
              className="w-[1120px] overflow-hidden bg-[#FFFFFF] text-[#0F172A] shadow-2xl"
              style={{ fontFamily: "'Be Vietnam Pro', sans-serif" }}
            >
              {/* 1. HERO MASTHEAD (Bold, Scannable from 3 Meters Away) */}
              <div
                className="relative overflow-hidden px-10 pt-7 pb-7 text-[#FFFFFF]"
                style={{
                  background: 'linear-gradient(135deg, #091E3A 0%, #0F3560 60%, #164E78 100%)',
                }}
              >
                {/* Clean geometric physics orbit motif */}
                <svg
                  className="pointer-events-none absolute -top-8 -right-8 opacity-18"
                  width="340"
                  height="250"
                  viewBox="0 0 340 250"
                  aria-hidden="true"
                >
                  <ellipse cx="195" cy="125" rx="135" ry="45" fill="none" stroke="#FBBF24" strokeWidth="1.8" transform="rotate(-20 195 125)" />
                  <ellipse cx="195" cy="125" rx="135" ry="45" fill="none" stroke="#93C5FD" strokeWidth="1.8" transform="rotate(24 195 125)" />
                  <circle cx="195" cy="125" r="8" fill="#FBBF24" />
                  <circle cx="312" cy="100" r="4.5" fill="#FFFFFF" />
                </svg>

                {/* Top Competition Bar */}
                <div className="relative flex items-center justify-between border-b border-[#FFFFFF]/20 pb-3.5 text-[13px]">
                  <div className="flex items-center gap-3">
                    <svg width="32" height="32" viewBox="0 0 48 48" aria-hidden="true">
                      <circle cx="24" cy="24" r="21" fill="#C81E1E" stroke="#FBBF24" strokeWidth="2.5" />
                      <polygon
                        points="24,9 27.9,19.1 38.8,19.5 30.2,26.1 33.2,36.6 24,30.5 14.8,36.6 17.8,26.1 9.2,19.5 20.1,19.1"
                        fill="#FBBF24"
                      />
                    </svg>
                    <span className="font-extrabold tracking-wide text-[#FFFFFF]">
                      BỘ GD&amp;ĐT · VÒNG QUỐC GIA SV_STARTUP LẦN THỨ IX · KHỐI THPT (QĐ 3342/QĐ-BGDĐT)
                    </span>
                  </div>
                  <span className="font-bold tracking-wide text-[#FCD34D]">
                    KINH DOANH TẠO TÁC ĐỘNG XÃ HỘI
                  </span>
                </div>

                {/* Giant Title + Concise Team Strip */}
                <div className="relative mt-6 grid grid-cols-12 items-end gap-6">
                  <div className="col-span-8">
                    <h1 className="text-[64px] leading-none font-black tracking-tight text-[#FFFFFF]">
                      PHY-ENGLISH
                    </h1>
                    <p className="mt-3 text-[20px] leading-snug font-bold text-[#F1F5F9]">
                      Huấn luyện giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp học sinh trợ giảng
                    </p>
                    <p className="mt-2 text-[16px] font-bold italic text-[#FCD34D]">
                      “Practice before teaching – Luyện trước khi dạy, tự tin khi đứng lớp”
                    </p>
                  </div>

                  <div className="col-span-4 rounded-xl border border-[#FFFFFF]/20 bg-[#081931]/75 px-4 py-3.5 text-[12.5px] leading-relaxed">
                    <p className="font-extrabold text-[#FCD34D]">
                      THPT Quang Trung – Đống Đa, Hà Nội
                    </p>
                    <p className="mt-1 font-medium text-[#E2E8F0]">
                      <strong className="text-[#FFFFFF]">05 HS (IELTS 7.0–8.0):</strong> Phạm Nam Khánh (TN), Nguyễn Nhã Thái An, Lê Minh Anh, Trần Hà Quang Minh, Lê Huy Phong
                    </p>
                    <p className="mt-1.5 border-t border-[#FFFFFF]/15 pt-1.5 text-[#BAE6FD]">
                      GVHD: <strong className="text-[#FFFFFF]">ThS. Nguyễn Thị Huệ</strong>
                    </p>
                  </div>
                </div>
              </div>

              {/* 2. THREE PILLARS BAR (Ultra-Concise — 3 Keywords Each) */}
              <div className="grid grid-cols-3 border-b-2 border-[#E2E8F0] bg-[#F8FAFC]">
                <div className="border-r border-[#E2E8F0] px-7 py-4">
                  <p className="font-mono text-[12px] font-black tracking-wider text-[#B45309]">
                    01 · GIÁO ÁN SONG NGỮ VẬT LÍ
                  </p>
                  <p className="mt-1.5 text-[14px] font-bold text-[#0F172A]">
                    Giáo án 2 cột · Đọc công thức & kí hiệu · Mô phỏng tự sinh theo bài
                  </p>
                </div>
                <div className="border-r border-[#E2E8F0] px-7 py-4">
                  <p className="font-mono text-[12px] font-black tracking-wider text-[#0E4D7A]">
                    02 · HUẤN LUYỆN ĐỨNG LỚP
                  </p>
                  <p className="mt-1.5 text-[14px] font-bold text-[#0F172A]">
                    Lộ trình 5 khu khép kín · Giọng mẫu AI · Chấm nói 5 tiêu chí
                  </p>
                </div>
                <div className="px-7 py-4">
                  <p className="font-mono text-[12px] font-black tracking-wider text-[#047857]">
                    03 · TRỢ GIẢNG NGƯỢC (HS ↔ GV)
                  </p>
                  <p className="mt-1.5 text-[14px] font-bold text-[#0F172A]">
                    HS hỗ trợ phát âm qua Zoom · GV giữ quyền chuyên môn
                  </p>
                </div>
              </div>

              {/* 3. CLEAN 2×2 VISUAL GRID (Generous Whitespace, Big Type, Zero Walls of Text) */}
              <div className="grid grid-cols-12 gap-8 px-10 py-8">
                {/* ========== BLOCK 01 (TOP-LEFT): BÀI TOÁN & CĂN CỨ ========== */}
                <section className="col-span-6 flex flex-col">
                  <div className="flex items-baseline gap-2.5 border-b-2 border-[#0B2545] pb-2">
                    <span className="font-mono text-[18px] font-black text-[#D97706]">01</span>
                    <h2 className="text-[20px] font-black tracking-tight text-[#0B2545]">
                      Bài toán thực tiễn
                    </h2>
                  </div>

                  {/* Policy Line (Crisp 1-liner) */}
                  <p className="mt-3 text-[12.5px] font-bold text-[#0E4D7A]">
                    KL 91-KL/TW · QĐ 2371/QĐ-TTg (2025) · CV 8151/BGDĐT-ĐANN
                  </p>

                  {/* National-Round Hero Exhibition Artwork */}
                  <div className="mt-3 overflow-hidden rounded-xl border border-[#CBD5E1] bg-[#0B2240]">
                    <img
                      src={posterHeroNationalImg}
                      alt="Hệ sinh thái huấn luyện giáo viên Vật lí song ngữ PHY-ENGLISH"
                      referrerPolicy="no-referrer"
                      className="h-[215px] w-full object-cover"
                    />
                  </div>

                  {/* Just 3 Punchy Bullets */}
                  <div className="mt-4 space-y-2.5 text-[14px] leading-snug text-[#1E293B]">
                    <p>
                      <strong className="text-[#0B2545]">• Mất nhiều giờ soạn bài:</strong> Tự chuyển giáo án tiếng Việt sang giáo án song ngữ dễ lệch thuật ngữ.
                    </p>
                    <p>
                      <strong className="text-[#0B2545]">• Đặc thù Vật lí:</strong> Khó đọc công thức, kí hiệu Hy Lạp (<em>α, ω, Φ</em>) & cặp từ dễ nhầm.
                    </p>
                    <p>
                      <strong className="text-[#0B2545]">• Ngại đứng lớp:</strong> Thiếu môi trường tập giảng an toàn; học kèm 1-1 tốn kém.
                    </p>
                  </div>
                </section>

                {/* ========== BLOCK 02 (TOP-RIGHT): GIẢI PHÁP & QUY TRÌNH ========== */}
                <section className="col-span-6 flex flex-col">
                  <div className="flex items-baseline gap-2.5 border-b-2 border-[#0B2545] pb-2">
                    <span className="font-mono text-[18px] font-black text-[#D97706]">02</span>
                    <h2 className="text-[20px] font-black tracking-tight text-[#0B2545]">
                      Giải pháp PHY-ENGLISH (MVP)
                    </h2>
                  </div>

                  {/* Visual 4-Step Pipeline */}
                  <div className="mt-3.5 grid grid-cols-4 gap-2">
                    {flowSteps.map((s, idx) => (
                      <div
                        key={s.num}
                        className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-2.5 text-center"
                      >
                        <p className="font-mono text-[12px] font-black text-[#D97706]">
                          {s.num} {idx < 3 ? '→' : '✓'}
                        </p>
                        <p className="mt-1 text-[13px] font-extrabold text-[#0B2545]">{s.title}</p>
                        <p className="mt-0.5 text-[11px] leading-tight text-[#475569]">{s.sub}</p>
                      </div>
                    ))}
                  </div>

                  {/* Clean Visual App Preview Diagram (Replaces 200 words of text!) */}
                  <div className="mt-4 grid flex-1 grid-cols-2 gap-3">
                    {/* Mini Visual 1: Bilingual Lesson Split & 3 Vaults */}
                    <div className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] p-3.5">
                      <div>
                        <p className="text-[12px] font-extrabold text-[#0B2545]">
                          Giáo án song ngữ &amp; 3 Lớp Kho
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10.5px]">
                          <div className="rounded bg-[#F1F5F9] p-2 text-[#334155]">
                            <p className="font-bold text-[#0B2545]">Tiếng Việt</p>
                            <p className="mt-0.5">Định luật II Newton</p>
                            <p className="font-mono font-bold text-[#0E4D7A]">F = m·a</p>
                          </div>
                          <div className="rounded bg-[#EFF6FF] p-2 text-[#1E3A8A]">
                            <p className="font-bold text-[#0284C7]">English</p>
                            <p className="mt-0.5">Newton’s 2nd Law</p>
                            <p className="font-mono font-bold text-[#0284C7]">/ˈnjuː.tən/</p>
                          </div>
                        </div>
                      </div>
                      <p className="mt-2.5 text-[11.5px] font-semibold text-[#475569]">
                        Riêng tư mặc định · Kho dùng chung tự nguyện · Cảnh báo kiểm chứng
                      </p>
                    </div>

                    {/* Mini Visual 2: Interactive Physics Simulation + AI Voice */}
                    <div className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] p-3.5">
                      <div>
                        <p className="text-[12px] font-extrabold text-[#0B2545]">
                          Mô phỏng tự sinh theo bài & Giọng AI
                        </p>
                        {/* Clean Harmonic Wave + Vector SVG */}
                        <svg viewBox="0 0 180 68" className="mt-2 w-full rounded bg-[#F8FAFC]" aria-hidden="true">
                          <line x1="12" y1="34" x2="168" y2="34" stroke="#94A3B8" strokeWidth="1.2" />
                          <line x1="20" y1="8" x2="20" y2="60" stroke="#94A3B8" strokeWidth="1.2" />
                          <path
                            d="M 20 34 Q 38 8, 56 34 T 92 34 T 128 34 T 164 34"
                            fill="none"
                            stroke="#0284C7"
                            strokeWidth="2.8"
                          />
                          <circle cx="56" cy="34" r="3.5" fill="#D97706" />
                          <circle cx="92" cy="34" r="3.5" fill="#047857" />
                          <text x="115" y="18" fontSize="10" fontWeight="800" fill="#0B2545">
                            x = A·cos(ωt+φ)
                          </text>
                        </svg>
                      </div>
                      <p className="mt-2.5 text-[11.5px] font-semibold text-[#475569]">
                        Vectơ lực · Đồ thị d–t · Lò xo · Cảm ứng · Lọc sạch IPA
                      </p>
                    </div>
                  </div>

                  {/* Reverse Mentoring Highlight Line */}
                  <div className="mt-3 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-2.5 text-[13px] font-bold text-[#065F46]">
                    Góc Trợ giảng Zoom 1-1: HS sửa phát âm & phản xạ · GV thẩm định chuyên môn Vật lí
                  </div>
                </section>

                {/* ========== BLOCK 03 (BOTTOM-LEFT): KIỂM CHỨNG KHOA HỌC ========== */}
                <section className="col-span-6 flex flex-col">
                  <div className="flex items-baseline gap-2.5 border-b-2 border-[#0B2545] pb-2">
                    <span className="font-mono text-[18px] font-black text-[#D97706]">03</span>
                    <h2 className="text-[20px] font-black tracking-tight text-[#0B2545]">
                      Kiểm chứng đối chứng & Lộ trình nâng cấp
                    </h2>
                  </div>

                  {/* Ultra-Clean 3-Lesson Table */}
                  <div className="mt-3.5 overflow-hidden rounded-xl border border-[#CBD5E1]">
                    <table className="w-full border-collapse text-left text-[13px]">
                      <thead>
                        <tr className="bg-[#0B2545] text-[#FFFFFF]">
                          <th className="px-3 py-2 font-bold">Khối</th>
                          <th className="px-3 py-2 font-bold">Bài kiểm chứng</th>
                          <th className="px-3 py-2 font-bold">Công thức / Trọng tâm</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="bg-[#FFFFFF]">
                          <td className="border-t border-[#E2E8F0] px-3 py-2 font-extrabold text-[#0E4D7A]">Lớp 10</td>
                          <td className="border-t border-[#E2E8F0] px-3 py-2 font-bold">Định luật II Newton &amp; Rơi tự do</td>
                          <td className="border-t border-[#E2E8F0] px-3 py-2 font-mono text-[12px] text-[#334155]">F = m·a · h = ½gt²</td>
                        </tr>
                        <tr className="bg-[#F8FAFC]">
                          <td className="border-t border-[#E2E8F0] px-3 py-2 font-extrabold text-[#0E4D7A]">Lớp 11</td>
                          <td className="border-t border-[#E2E8F0] px-3 py-2 font-bold">Dao động điều hòa &amp; Sóng cơ</td>
                          <td className="border-t border-[#E2E8F0] px-3 py-2 font-mono text-[12px] text-[#334155]">x = A·cos(ωt+φ) · λ</td>
                        </tr>
                        <tr className="bg-[#FFFFFF]">
                          <td className="border-t border-[#E2E8F0] px-3 py-2 font-extrabold text-[#0E4D7A]">Lớp 12</td>
                          <td className="border-t border-[#E2E8F0] px-3 py-2 font-bold">Nhiệt động lực học &amp; Từ trường</td>
                          <td className="border-t border-[#E2E8F0] px-3 py-2 font-mono text-[12px] text-[#334155]">ΔU = A+Q · Φ = BS·cosα</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <p className="mt-2.5 text-[12.5px] font-semibold text-[#334155]">
                    Đối chứng cùng bài với <strong className="text-[#0B2545]">STEM English, AI-PhysicsBook, ELSA & ChatGPT</strong> (GV Vật lí & GV Tiếng Anh thẩm định độc lập).
                  </p>

                  {/* 4 Concise Next-Gen Features (1 line each!) */}
                  <div className="mt-3.5 grid flex-1 grid-cols-2 gap-2.5 text-[12.5px] font-bold text-[#0F172A]">
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
                      <span className="text-[#D97706]">1. </span>Chấm năng lực giảng dạy Vật lí
                    </div>
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
                      <span className="text-[#D97706]">2. </span>Luyện xử lí quan niệm sai HS
                    </div>
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
                      <span className="text-[#D97706]">3. </span>Chuẩn hóa Trợ giảng ngược
                    </div>
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
                      <span className="text-[#D97706]">4. </span>Hồ sơ năng lực Trước – Sau
                    </div>
                  </div>
                </section>

                {/* ========== BLOCK 04 (BOTTOM-RIGHT): TÀI CHÍNH, CÔNG SUẤT & TÁC ĐỘNG ========== */}
                <section className="col-span-6 flex flex-col">
                  <div className="flex items-baseline gap-2.5 border-b-2 border-[#0B2545] pb-2">
                    <span className="font-mono text-[18px] font-black text-[#D97706]">04</span>
                    <h2 className="text-[20px] font-black tracking-tight text-[#0B2545]">
                      Tài chính, Công suất & Tác động xã hội
                    </h2>
                  </div>

                  {/* 3 Giant High-Contrast KPI Numbers */}
                  <div className="mt-3.5 grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-center">
                      <p className="font-mono text-[26px] leading-none font-black text-[#0B2545] tabular-nums">
                        Tháng 6
                      </p>
                      <p className="mt-1.5 text-[12px] font-bold text-[#334155]">
                        Điểm hòa vốn
                      </p>
                      <p className="text-[11px] text-[#64748B]">5 B2B + 30 GV</p>
                    </div>
                    <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-center">
                      <p className="font-mono text-[26px] leading-none font-black text-[#D97706] tabular-nums">
                        80k
                      </p>
                      <p className="mt-1.5 text-[12px] font-bold text-[#334155]">
                        Zoom / buổi / người
                      </p>
                      <p className="text-[11px] text-[#64748B]">Trường 50k/TK · HS 50k/b</p>
                    </div>
                    <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-center">
                      <p className="font-mono text-[22px] leading-none font-black text-[#047857] tabular-nums">
                        10 suất Pro
                      </p>
                      <p className="mt-1.5 text-[12px] font-bold text-[#065F46]">
                        Tài trợ vùng khó
                      </p>
                      <p className="text-[11px] text-[#047857]">GV vùng khó của thành phố</p>
                    </div>
                  </div>

                  {/* Crisp Capacity Audit Bar (40 sessions/month) */}
                  <div className="mt-3.5 rounded-xl border border-[#CBD5E1] bg-[#FFFFFF] p-3.5">
                    <div className="flex items-baseline justify-between">
                      <p className="text-[13px] font-extrabold text-[#0B2545]">
                        Công suất 05 HS trợ giảng: 40 buổi / tháng
                      </p>
                      <span className="font-mono text-[12px] font-bold text-[#047857]">
                        Dư 13 buổi
                      </span>
                    </div>
                    <svg viewBox="0 0 420 50" className="mt-2 w-full" aria-hidden="true">
                      <rect x="0" y="2" width="420" height="24" rx="5" fill="#E2E8F0" />
                      {/* PRO+: 12/40 = 126 */}
                      <rect x="0" y="2" width="126" height="24" rx="5" fill="#0E4D7A" />
                      {/* B2B: 15/40 = 158 */}
                      <rect x="126" y="2" width="158" height="24" fill="#D97706" />
                      {/* Free/Reserve: 13/40 = 136 */}
                      <rect x="284" y="2" width="136" height="24" rx="5" fill="#059669" />

                      <text x="63" y="18" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#FFFFFF">
                        PRO+ (12)
                      </text>
                      <text x="205" y="18" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#FFFFFF">
                        B2B (15)
                      </text>
                      <text x="352" y="18" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">
                        Dư 13 (vùng khó)
                      </text>

                      <text x="0" y="43" fontSize="10" fontWeight="600" fill="#475569">
                        PRO 249k/năm · Zoom 80k/buổi · B2B 50k/TK/th · Vốn 5tr · ĐP 2,4tr/th
                      </text>
                    </svg>
                  </div>

                  {/* Compact 3-Phase Roadmap Strip */}
                  <div className="mt-3.5 grid grid-cols-3 gap-2 text-center text-[12px]">
                    <div className="rounded-lg bg-[#F1F5F9] px-2 py-2">
                      <p className="font-mono text-[11px] font-black text-[#0E4D7A]">T1–T3</p>
                      <p className="font-bold text-[#0F172A]">Thí điểm &amp; Đối chứng</p>
                    </div>
                    <div className="rounded-lg bg-[#FEF3C7] px-2 py-2">
                      <p className="font-mono text-[11px] font-black text-[#B45309]">T4–T6</p>
                      <p className="font-bold text-[#0F172A]">Hòa vốn · Tuyển CLB</p>
                    </div>
                    <div className="rounded-lg bg-[#ECFDF5] px-2 py-2">
                      <p className="font-mono text-[11px] font-black text-[#047857]">T7–T12</p>
                      <p className="font-bold text-[#0F172A]">15 trường · +19,8tr</p>
                    </div>
                  </div>
                </section>
              </div>

              {/* 4. LARGE SCANNABLE QR & REAL PHOTO FOOTER */}
              <div
                className="border-t-4 border-[#F59E0B] px-10 py-5 text-[#FFFFFF]"
                style={{
                  background: 'linear-gradient(90deg, #091E3A 0%, #10325A 50%, #091E3A 100%)',
                }}
              >
                <div className="flex items-center justify-between gap-6">
                  {/* Left: App Live QR */}
                  <div className="flex shrink-0 items-center gap-3.5">
                    <div className="rounded-xl bg-[#FFFFFF] p-2">
                      {appQrSrc ? (
                        <img
                          src={appQrSrc}
                          alt="Mã QR trải nghiệm ứng dụng PHY-ENGLISH"
                          className="h-[104px] w-[104px] object-contain"
                        />
                      ) : (
                        <div className="h-[104px] w-[104px] bg-[#F1F5F9]" />
                      )}
                    </div>
                    <div className="max-w-[165px]">
                      <p className="text-[13px] font-black text-[#FCD34D]">DÙNG THỬ NGAY</p>
                      <p className="mt-1 text-[12px] leading-snug text-[#E2E8F0]">
                        Quét QR mở bản web MVP trực tiếp
                      </p>
                      <p className="mt-1 truncate font-mono text-[10px] text-[#93C5FD]">
                        {displayAppUrl}
                      </p>
                    </div>
                  </div>

                  {/* Center: Large Mentoring Photo + Short Punchy Quote */}
                  <div className="flex flex-1 items-center gap-4 border-x border-[#FFFFFF]/20 px-6">
                    <div className="w-[186px] shrink-0 overflow-hidden rounded-xl border border-[#FFFFFF]/30 bg-[#FFFFFF]">
                      <img
                        src={customPhoto || mentoringIllustration}
                        alt="Tập giảng trực tuyến 1-1 giữa giáo viên Vật lí và học sinh trợ giảng"
                        referrerPolicy="no-referrer"
                        className="h-[108px] w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] leading-snug font-bold italic text-[#FFFFFF]">
                        “Công nghệ không thay thế người thầy — học sinh và AI cùng tiếp thêm tự tin trên bục giảng song ngữ.”
                      </p>
                      <p className="mt-2 text-[12px] font-semibold text-[#BAE6FD]">
                        1 GV tự tin → lan tỏa ~120 HS / năm · Chưa thu phí tự động giai đoạn dự thi
                      </p>
                    </div>
                  </div>

                  {/* Right: Evidence QR */}
                  <div className="flex shrink-0 items-center gap-3.5 text-right">
                    <div className="max-w-[130px]">
                      <p className="text-[13px] font-black text-[#FCD34D]">MINH CHỨNG</p>
                      <p className="mt-1 text-[12px] leading-snug text-[#E2E8F0]">
                        Hồ sơ kiểm chứng & phiếu khảo sát
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#FFFFFF] p-2">
                      {evidenceQrSrc ? (
                        <img
                          src={evidenceQrSrc}
                          alt="Mã QR hồ sơ minh chứng dự án PHY-ENGLISH"
                          className="h-[104px] w-[104px] object-contain"
                        />
                      ) : (
                        <div className="h-[104px] w-[104px] bg-[#F1F5F9]" />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 5. MANDATORY AI DISCLOSURE STRIP (Phụ lục 02 · QĐ 3342/QĐ-BGDĐT) */}
              <div className="bg-[#071529] px-10 py-3 text-[11px] leading-relaxed text-[#CBD5E1]">
                <strong className="text-[#34D399]">
                  KÊ KHAI MINH BẠCH SỬ DỤNG AI (Điểm e khoản 2 Mục II Thể lệ SV_STARTUP IX – QĐ 3342/QĐ-BGDĐT):
                </strong>{' '}
                Nhóm 05 học sinh THPT Quang Trung – Đống Đa trực tiếp xây dựng ý tưởng, quy trình luyện giảng song ngữ, đối chiếu kiến thức Vật lí – tiếng Anh, biên soạn giáo án Zoom 30p và tổ chức thử nghiệm dưới sự cố vấn của ThS. Nguyễn Thị Huệ. Công cụ AI chỉ hỗ trợ có kiểm soát lập trình nguyên mẫu web, gợi ý chuyển đổi giáo án song ngữ và hỗ trợ luyện phát âm (có kiểm duyệt chuyên môn trước khi dùng).
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
      )}
    </div>
  );
}

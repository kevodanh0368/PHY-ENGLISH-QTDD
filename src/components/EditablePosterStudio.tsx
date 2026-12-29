import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { toPng } from 'html-to-image';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  ImagePlus,
  Lightbulb,
  Loader2,
  Maximize2,
  Mic,
  Minimize2,
  Monitor,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PencilLine,
  Plus,
  Presentation,
  Printer,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import defaultTeamPhoto from '../assets/images/poster_team_group_photo.jpg';
import { getAuthBearerHeaders } from '../lib/proposalDownload';

export type PosterThemeId = 'royal-blue' | 'academic-navy' | 'stem-teal';
export type PosterOrientation = 'landscape' | 'portrait';

export interface EditablePosterProductCard {
  id: string;
  title: string;
  desc: string;
}

export interface EditablePosterMember {
  name: string;
  badge: string;
}

export interface EditablePosterStep {
  title: string;
  desc: string;
}

export interface EditablePosterData {
  orientation: PosterOrientation;
  theme: PosterThemeId;
  schoolLine1: string;
  schoolLine2: string;
  competitionLine1: string;
  competitionLine2: string;
  fieldLabel: string;
  fieldValue: string;
  brandTitle: string;
  brandSubtitle: string;
  slogan: string;
  problemsTitle: string;
  problems: string[];
  solutionsTitle: string;
  solutions: string[];
  productsTitle: string;
  productCards: EditablePosterProductCard[];
  laptopTitle: string;
  laptopSubtitle: string;
  laptopFormula: string;
  laptopCaption: string;
  innovationLabel: string;
  innovationTitle: string;
  innovationSteps: EditablePosterStep[];
  innovationResult: string;
  customerTitle: string;
  customerText: string;
  businessTitle: string;
  businessLines: string[];
  impactTitle: string;
  impactLines: string[];
  teamTitle: string;
  mentorLine: string;
  members: EditablePosterMember[];
  showQrAndAiBar: boolean;
  qrUrl: string;
  qrCaption: string;
  aiDisclosure: string;
  teamPhotoDataUrl: string | null;
  screenPhotoDataUrl: string | null;
}

const STORAGE_KEY = 'phy_english_editable_poster_data_v2';

export const DEFAULT_EDITABLE_POSTER: EditablePosterData = {
  orientation: 'landscape',
  theme: 'royal-blue',
  schoolLine1: 'Trường THPT Quang Trung – Đống Đa',
  schoolLine2: 'Hà Nội',
  competitionLine1: 'DỰ ÁN KHỞI NGHIỆP',
  competitionLine2: 'SV_STARTUP LẦN THỨ IX',
  fieldLabel: 'Lĩnh vực dự thi:',
  fieldValue: 'Kinh doanh tạo tác động xã hội',
  brandTitle: 'PHY-ENGLISH',
  brandSubtitle:
    'Hệ thống huấn luyện và hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng ứng dụng AI kết hợp học sinh trợ giảng',
  slogan: '“Luyện trước khi dạy – Tự tin khi đứng lớp”',
  problemsTitle: 'Vấn đề',
  problems: [
    'Giáo viên Vật lí mất nhiều giờ tự chuyển giáo án song ngữ, dễ lệch thuật ngữ.',
    'Khó đọc công thức, kí hiệu Hy Lạp (α, ω, Φ) và thiếu công cụ luyện chuyên biệt.',
    'Ít môi trường an toàn để tập giảng thử trước khi đứng lớp.',
  ],
  solutionsTitle: 'Giải pháp',
  solutions: [
    'Ứng dụng AI hỗ trợ toàn diện từ soạn giáo án song ngữ đến tập giảng.',
    'Chuẩn hóa ngữ liệu Vật lí GDPT 2018 kèm giọng đọc mẫu và mô phỏng theo bài.',
    'Học sinh giỏi tiếng Anh đồng hành, trở thành trợ giảng cho thầy cô.',
  ],
  productsTitle: 'Sản phẩm chính',
  productCards: [
    {
      id: 'lesson',
      title: 'Xưởng giáo án song ngữ',
      desc: 'Chuyển Word/PDF sang 2 cột Việt–Anh giữ bố cục, xuất Word, Kho 3 lớp riêng tư.',
    },
    {
      id: 'speaking',
      title: 'Phòng luyện phản xạ 5 khu',
      desc: 'Đọc công thức 2 lớp, giọng mẫu AI, chấm phát âm & tập giảng thử 25–30p/bài.',
    },
    {
      id: 'sim',
      title: 'Mô phỏng Vật lí theo bài',
      desc: '5 mô phỏng mẫu (Rơi tự do, lực, đồ thị, lò xo, từ thông) & tự sinh đồ thị theo giáo án.',
    },
    {
      id: 'sos',
      title: 'Ôn cấp tốc & Dịch SOS',
      desc: 'Ôn nhanh 3–5–10p trước giờ dạy, dịch chuẩn lớp học + IPA, Sổ tay lỗi sai & Phiếu PDF.',
    },
    {
      id: 'zoom',
      title: 'Góc Trợ giảng Zoom 1-1',
      desc: 'Tập giảng thử 30p qua Zoom cùng 5 HS IELTS 7.0–8.0; sửa phát âm & đóng vai HS hỏi đáp.',
    },
  ],
  laptopTitle: 'Newton’s Second Law',
  laptopSubtitle: '(Định luật II Newton)',
  laptopFormula: 'F = m · a',
  laptopCaption: 'Giáo án 2 cột · Đọc mẫu 0s · Mô phỏng động tự sinh theo bài',
  innovationLabel: 'Điểm sáng tạo:',
  innovationTitle: 'Mô hình “Trợ giảng ngược – Reverse Mentoring”',
  innovationSteps: [
    { title: 'AI', desc: 'Hỗ trợ tự luyện 24/7' },
    { title: 'Học sinh', desc: 'Đồng hành ngôn ngữ, phát âm, phản xạ' },
    { title: 'Giáo viên', desc: 'Làm chủ chuyên môn Vật lí và sư phạm' },
  ],
  innovationResult: 'Tự tin giảng dạy Vật lí song ngữ',
  customerTitle: 'Khách hàng',
  customerText:
    'Tổ Vật lí/Trường THPT (B2B), giáo viên Vật lí cá nhân (B2C) & giáo viên vùng khó khăn của thành phố.',
  businessTitle: 'Mô hình kinh doanh',
  businessLines: [
    'FREE: 0đ (trải nghiệm cơ bản)',
    'PRO: 249.000đ/năm',
    'PRO+: 179.000đ/tháng (2 buổi Zoom)',
    'Gói trường học: 50.000đ/tài khoản/tháng',
  ],
  impactTitle: 'Tác động xã hội',
  impactLines: [
    'Tài trợ 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố (~1.200 HS).',
    'Mục tiêu Năm 1: 15 trường B2B & 66 GV cá nhân; tạo việc làm tri thức cho HS giỏi.',
  ],
  teamTitle: 'Đội ngũ',
  mentorLine: 'GVHD: ThS. Nguyễn Thị Huệ',
  members: [
    { name: 'Phạm Nam Khánh', badge: 'IELTS 7.0 · HSG Lí' },
    { name: 'Nguyễn Nhã Thái An', badge: 'IELTS 8.0' },
    { name: 'Lê Minh Anh', badge: 'IELTS 7.5' },
    { name: 'Trần Hà Quang Minh', badge: 'IELTS 7.5' },
    { name: 'Lê Huy Phong', badge: 'IELTS 7.0 · SAT 1510' },
  ],
  showQrAndAiBar: true,
  qrUrl: 'https://phy-english-1.ai.studio',
  qrCaption: 'Quét mã trải nghiệm web chạy thật',
  aiDisclosure:
    'KÊ KHAI SỬ DỤNG AI (QĐ 3342/QĐ-BGDĐT): Nhóm 05 HS THPT Quang Trung – Đống Đa trực tiếp xây dựng ý tưởng, lộ trình luyện giảng 5 khu, đối chiếu kiến thức Vật lí – tiếng Anh và tổ chức thử nghiệm dưới sự cố vấn của ThS. Nguyễn Thị Huệ. Công cụ AI hỗ trợ có kiểm soát lập trình nguyên mẫu web, gợi ý song ngữ và luyện phát âm.',
  teamPhotoDataUrl: null,
  screenPhotoDataUrl: null,
};

const THEME_STYLES: Record<
  PosterThemeId,
  {
    name: string;
    swatch: string;
    headerGradient: string;
    pageBg: string;
    accentPrimary: string;
    accentDeep: string;
    accentSoft: string;
    ribbonBg: string;
    ribbonText: string;
    footerBg: string;
  }
> = {
  'royal-blue': {
    name: 'Xanh khoa học',
    swatch: '#1348A0',
    headerGradient: 'linear-gradient(135deg, #092052 0%, #1449A3 52%, #0C327A 100%)',
    pageBg: 'linear-gradient(180deg, #E8F3FF 0%, #F4F9FF 48%, #E4F0FF 100%)',
    accentPrimary: '#0E4FA8',
    accentDeep: '#0B234A',
    accentSoft: '#DBEAFE',
    ribbonBg: 'linear-gradient(90deg, #FDE047 0%, #FACC15 55%, #F59E0B 100%)',
    ribbonText: '#0B1F44',
    footerBg: '#091E46',
  },
  'academic-navy': {
    name: 'Navy học thuật',
    swatch: '#0F2747',
    headerGradient: 'linear-gradient(135deg, #08182E 0%, #10325C 55%, #164E78 100%)',
    pageBg: 'linear-gradient(180deg, #F1F5F9 0%, #FFFFFF 52%, #EEF2F7 100%)',
    accentPrimary: '#164E78',
    accentDeep: '#0B1F3A',
    accentSoft: '#E0F2FE',
    ribbonBg: 'linear-gradient(90deg, #FDE68A 0%, #F59E0B 100%)',
    ribbonText: '#0B1F3A',
    footerBg: '#091931',
  },
  'stem-teal': {
    name: 'Xanh ngọc STEM',
    swatch: '#0E5F6E',
    headerGradient: 'linear-gradient(135deg, #062C3B 0%, #0D596B 55%, #0A4052 100%)',
    pageBg: 'linear-gradient(180deg, #ECFEFF 0%, #F8FAFC 50%, #E6F7F7 100%)',
    accentPrimary: '#0E6B74',
    accentDeep: '#083344',
    accentSoft: '#CCFBF1',
    ribbonBg: 'linear-gradient(90deg, #FDE047 0%, #FBBF24 100%)',
    ribbonText: '#062C3B',
    footerBg: '#062633',
  },
};

function loadSavedPoster(): EditablePosterData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_EDITABLE_POSTER;
    const parsed = JSON.parse(raw) as Partial<EditablePosterData>;
    return {
      ...DEFAULT_EDITABLE_POSTER,
      ...parsed,
      problems:
        Array.isArray(parsed.problems) && parsed.problems.length > 0
          ? parsed.problems
          : DEFAULT_EDITABLE_POSTER.problems,
      solutions:
        Array.isArray(parsed.solutions) && parsed.solutions.length > 0
          ? parsed.solutions
          : DEFAULT_EDITABLE_POSTER.solutions,
      productCards:
        Array.isArray(parsed.productCards) && parsed.productCards.length === 5
          ? parsed.productCards
          : DEFAULT_EDITABLE_POSTER.productCards,
      innovationSteps:
        Array.isArray(parsed.innovationSteps) && parsed.innovationSteps.length === 3
          ? parsed.innovationSteps
          : DEFAULT_EDITABLE_POSTER.innovationSteps,
      businessLines:
        Array.isArray(parsed.businessLines) && parsed.businessLines.length > 0
          ? parsed.businessLines
          : DEFAULT_EDITABLE_POSTER.businessLines,
      impactLines:
        Array.isArray(parsed.impactLines) && parsed.impactLines.length > 0
          ? parsed.impactLines
          : DEFAULT_EDITABLE_POSTER.impactLines,
      members:
        Array.isArray(parsed.members) && parsed.members.length > 0
          ? parsed.members
          : DEFAULT_EDITABLE_POSTER.members,
    };
  } catch {
    return DEFAULT_EDITABLE_POSTER;
  }
}

interface InlineEditableProps {
  value: string;
  onChange: (next: string) => void;
  editable: boolean;
  className?: string;
  tag?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div';
  darkSurface?: boolean;
}

function InlineEditable({
  value,
  onChange,
  editable,
  className = '',
  tag = 'span',
  darkSurface = false,
}: InlineEditableProps) {
  const ref = useRef<HTMLElement | null>(null);
  const isFocusedRef = useRef(false);

  useEffect(() => {
    if (ref.current && !isFocusedRef.current && ref.current.innerText !== value) {
      ref.current.innerText = value;
    }
  }, [value]);

  const Tag = tag as 'span';

  return (
    <Tag
      ref={(node) => {
        ref.current = node;
      }}
      contentEditable={editable}
      suppressContentEditableWarning
      title={editable ? 'Bấm trực tiếp để sửa nội dung' : undefined}
      onFocus={() => {
        isFocusedRef.current = true;
      }}
      onBlur={(e) => {
        isFocusedRef.current = false;
        const next = e.currentTarget.innerText.replace(/\r/g, '').trim();
        if (next !== value) onChange(next);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.currentTarget.blur();
        }
      }}
      className={`${className} ${
        editable
          ? darkSurface
            ? 'cursor-text rounded px-0.5 transition-shadow hover:outline-1 hover:outline-dashed hover:outline-amber-300/80 focus:bg-white/10 focus:outline-2 focus:outline-solid focus:outline-amber-300'
            : 'cursor-text rounded px-0.5 transition-shadow hover:outline-1 hover:outline-dashed hover:outline-sky-500/70 focus:bg-sky-50/90 focus:outline-2 focus:outline-solid focus:outline-sky-600'
          : ''
      }`}
    >
      {value}
    </Tag>
  );
}

interface EditablePosterStudioProps {
  fitToScreen: boolean;
  onToggleFit: () => void;
  onPrint: () => void;
}

type EditorTab = 'header' | 'problem' | 'products' | 'innovation' | 'bottom';

export function EditablePosterStudio({
  fitToScreen,
  onToggleFit,
  onPrint,
}: EditablePosterStudioProps) {
  const [data, setData] = useState<EditablePosterData>(() => loadSavedPoster());
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [editorTab, setEditorTab] = useState<EditorTab>('products');
  const [qrSrc, setQrSrc] = useState<string>('');
  const [exportingPng, setExportingPng] = useState(false);
  const [exportingPptx, setExportingPptx] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const posterRef = useRef<HTMLDivElement>(null);
  const teamFileRef = useRef<HTMLInputElement>(null);
  const screenFileRef = useRef<HTMLInputElement>(null);

  // Persist edits automatically (skip giant uploaded photos if localStorage quota hits)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ ...data, teamPhotoDataUrl: null, screenPhotoDataUrl: null })
        );
      } catch {
        // ignore quota error
      }
    }
  }, [data]);

  // Live QR code generation
  useEffect(() => {
    let active = true;
    const url = data.qrUrl.trim() || 'https://phy-english-1.ai.studio';
    QRCode.toDataURL(url, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B234A', light: '#FFFFFF' },
    })
      .then((src) => {
        if (active) setQrSrc(src);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [data.qrUrl]);

  const theme = THEME_STYLES[data.theme] || THEME_STYLES['royal-blue'];
  const isCapturing = exportingPng;

  const updateField = <K extends keyof EditablePosterData>(
    key: K,
    value: EditablePosterData[K]
  ) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'teamPhotoDataUrl' | 'screenPhotoDataUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField(field, reader.result);
        setStatusMsg(
          field === 'teamPhotoDataUrl'
            ? 'Đã cập nhật ảnh nhóm trên Poster.'
            : 'Đã cập nhật ảnh màn hình sản phẩm trên laptop.'
        );
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleResetDefaults = () => {
    setData(DEFAULT_EDITABLE_POSTER);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setConfirmReset(false);
    setStatusMsg('Đã khôi phục nội dung Poster chuẩn theo bản thuyết minh mới nhất.');
    setErrorMsg(null);
  };

  const isLandscape = data.orientation !== 'portrait';

  const handleDownloadPng = async () => {
    if (!posterRef.current) return;
    setExportingPng(true);
    setErrorMsg(null);
    setStatusMsg(null);
    const wasFitted = fitToScreen;
    if (wasFitted) {
      onToggleFit();
      await new Promise((r) => window.setTimeout(r, 120));
    } else {
      await new Promise((r) => window.setTimeout(r, 60));
    }
    try {
      const dataUrl = await toPng(posterRef.current, {
        cacheBust: true,
        pixelRatio: isLandscape ? 1.8 : 2.4,
        width: isLandscape ? 1600 : 1120,
        ...(isLandscape ? { height: 900 } : {}),
        backgroundColor: '#FFFFFF',
      });
      const link = document.createElement('a');
      link.download = isLandscape
        ? 'Poster_Ngang_16x9_Slide_PHY_ENGLISH_SV_STARTUP_IX.png'
        : 'Poster_Dung_A1_PHY_ENGLISH_SV_STARTUP_IX.png';
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setStatusMsg(
        isLandscape
          ? 'Đã xuất ảnh Poster nằm ngang 16:9 chuẩn Slide (.png) siêu nét!'
          : 'Đã xuất ảnh Poster khổ đứng A1 (.png) siêu nét!'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Không thể xuất PNG (${err.message}). Hãy thử nút "Tải PowerPoint (.pptx)" hoặc "In / Lưu PDF".`
          : 'Không thể xuất ảnh PNG lúc này.'
      );
    } finally {
      if (wasFitted) onToggleFit();
      setExportingPng(false);
    }
  };

  const handleDownloadEditablePptx = async () => {
    setExportingPptx(true);
    setErrorMsg(null);
    setStatusMsg(
      isLandscape
        ? 'Đang tạo file PowerPoint nằm ngang 16:9 chỉnh sửa được mọi khung chữ (.pptx)...'
        : 'Đang tạo file PowerPoint khổ đứng A1 chỉnh sửa được mọi khung chữ (.pptx)...'
    );
    try {
      const headers = await getAuthBearerHeaders('Poster PowerPoint chỉnh sửa được');
      const res = await fetch('/api/export/poster-editable-pptx', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        let msg = 'Không thể tạo file PowerPoint lúc này.';
        try {
          const payload = (await res.json()) as { error?: string };
          if (payload?.error) msg = payload.error;
        } catch {
          // ignore
        }
        throw new Error(msg);
      }
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      try {
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = isLandscape
          ? 'Poster_Ngang_16x9_Slide_PHY_ENGLISH_SV_STARTUP_IX.pptx'
          : 'Poster_Dung_A1_PHY_ENGLISH_SV_STARTUP_IX.pptx';
        document.body.appendChild(link);
        link.click();
        link.remove();
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
      }
      setStatusMsg(
        isLandscape
          ? 'Đã tải xong file PowerPoint nằm ngang 16:9 (.pptx) — thả thẳng vào bộ slide thuyết trình hoặc mở PowerPoint chỉnh sửa tự do!'
          : 'Đã tải xong file PowerPoint khổ đứng A1 (.pptx) giữ nguyên toàn bộ chỉnh sửa của bạn!'
      );
    } catch (err) {
      setStatusMsg(null);
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải file PowerPoint.');
    } finally {
      setExportingPptx(false);
    }
  };

  const leftCards = data.productCards.slice(0, 3);
  const rightCards = data.productCards.slice(3, 5);
  const leftIcons = [FileText, Mic, Monitor];
  const rightIcons = [Zap, Users];

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Sub-toolbar for Editable Studio */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 bg-[#0F1E36] px-4 py-2.5 text-white sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-slate-700"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-3.5 w-3.5 text-sky-300" />
            ) : (
              <PanelLeftOpen className="h-3.5 w-3.5 text-sky-300" />
            )}
            <span>{sidebarOpen ? 'Ẩn bảng sửa' : 'Mở bảng sửa'}</span>
          </button>

          <div className="inline-flex rounded-lg border border-slate-600 bg-slate-900 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => updateField('orientation', 'landscape')}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                isLandscape
                  ? 'bg-sky-400 text-[#091E46]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Nằm ngang 16:9 (Slide)
            </button>
            <button
              type="button"
              onClick={() => updateField('orientation', 'portrait')}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                !isLandscape
                  ? 'bg-sky-400 text-[#091E46]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Khổ đứng A1
            </button>
          </div>

          <span className="hidden items-center gap-1.5 text-xs text-slate-300 xl:inline-flex">
            <PencilLine className="h-3.5 w-3.5 text-amber-300" />
            <span>Bấm trực tiếp lên chữ để sửa ngay</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleFit}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-700"
          >
            {fitToScreen ? <Maximize2 className="h-3.5 w-3.5" /> : <Minimize2 className="h-3.5 w-3.5" />}
            <span>{fitToScreen ? 'Xem 100%' : 'Vừa khung'}</span>
          </button>

          {confirmReset ? (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-950/80 px-2.5 py-1 text-xs">
              <span className="text-rose-200">Khôi phục gốc?</span>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="rounded bg-rose-500 px-2 py-0.5 font-bold text-white hover:bg-rose-400"
              >
                Đồng ý
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded bg-slate-700 px-2 py-0.5 text-slate-200 hover:bg-slate-600"
              >
                Hủy
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
              title="Khôi phục toàn bộ nội dung mặc định theo thuyết minh"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Về mặc định</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadEditablePptx}
            disabled={exportingPptx}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#F59E0B] px-3 py-1 text-xs font-bold text-[#0B1F44] transition-colors hover:bg-[#FBBF24] disabled:opacity-60"
          >
            {exportingPptx ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Presentation className="h-3.5 w-3.5" />
            )}
            <span>
              {exportingPptx
                ? 'Đang xuất PPTX...'
                : isLandscape
                  ? 'Tải PowerPoint 16:9 (.pptx)'
                  : 'Tải PowerPoint A1 (.pptx)'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={exportingPng}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1 text-xs font-bold text-[#05241A] transition-colors hover:bg-emerald-400 disabled:opacity-60"
          >
            {exportingPng ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>
              {exportingPng
                ? 'Đang xuất PNG...'
                : isLandscape
                  ? 'Tải ảnh PNG 16:9'
                  : 'Tải ảnh PNG A1'}
            </span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-sky-400/50 bg-sky-500/20 px-2.5 py-1 text-xs font-semibold text-sky-100 hover:bg-sky-500/30"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>In / PDF</span>
          </button>
        </div>
      </div>

      {/* Feedback banners */}
      {errorMsg && (
        <div className="no-print flex items-center justify-center gap-2 bg-rose-950/90 px-4 py-2 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && !errorMsg && (
        <div className="no-print flex items-center justify-center gap-2 bg-emerald-950/90 px-4 py-2 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Main Split Workspace: Left Sidebar Editor + Right Live Canvas */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT SIDEBAR EDITOR */}
        {sidebarOpen && (
          <aside className="no-print flex w-[340px] shrink-0 flex-col border-r border-slate-700 bg-[#0D1A2F] text-slate-100">
            {/* Section Tabs */}
            <div className="grid grid-cols-5 border-b border-slate-700 bg-[#091426] p-1 text-[11px] font-semibold">
              {[
                { id: 'header', label: 'Đầu & Ảnh' },
                { id: 'problem', label: 'VĐ & GP' },
                { id: 'products', label: 'Sản phẩm' },
                { id: 'innovation', label: 'Sáng tạo' },
                { id: 'bottom', label: 'Dưới & QR' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setEditorTab(t.id as EditorTab)}
                  className={`rounded-md py-2 text-center transition-colors ${
                    editorTab === t.id
                      ? 'bg-sky-500/25 text-sky-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Editor Form Controls */}
            <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
              {editorTab === 'header' && (
                <>
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 font-semibold text-amber-300">
                      <Palette className="h-3.5 w-3.5" />
                      <span>Bảng màu Poster</span>
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(Object.keys(THEME_STYLES) as PosterThemeId[]).map((tid) => (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => updateField('theme', tid)}
                          className={`flex flex-col items-center gap-1.5 rounded-lg border p-2 text-[11px] font-semibold transition-colors ${
                            data.theme === tid
                              ? 'border-amber-400 bg-slate-800 text-white'
                              : 'border-slate-700 bg-slate-900/60 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <span
                            className="h-4 w-10 rounded"
                            style={{ backgroundColor: THEME_STYLES[tid].swatch }}
                          />
                          <span>{THEME_STYLES[tid].name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Photo Uploads */}
                  <div className="space-y-2 rounded-xl border border-slate-700 bg-slate-900/70 p-3">
                    <p className="font-semibold text-sky-300">Ảnh trên Poster</p>
                    <input
                      ref={teamFileRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'teamPhotoDataUrl')}
                      className="hidden"
                    />
                    <input
                      ref={screenFileRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageUpload(e, 'screenPhotoDataUrl')}
                      className="hidden"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => teamFileRef.current?.click()}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-2.5 py-2 font-semibold text-white hover:bg-sky-500"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>Đổi ảnh nhóm</span>
                      </button>
                      {data.teamPhotoDataUrl && (
                        <button
                          type="button"
                          onClick={() => updateField('teamPhotoDataUrl', null)}
                          className="rounded-lg border border-slate-600 px-2.5 py-2 text-slate-300 hover:bg-slate-800"
                          title="Dùng lại ảnh nhóm mặc định"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => screenFileRef.current?.click()}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-2 font-semibold text-slate-100 hover:bg-slate-700"
                      >
                        <Monitor className="h-3.5 w-3.5 text-amber-300" />
                        <span>Tải ảnh chụp màn hình app</span>
                      </button>
                      {data.screenPhotoDataUrl && (
                        <button
                          type="button"
                          onClick={() => updateField('screenPhotoDataUrl', null)}
                          className="rounded-lg border border-slate-600 px-2.5 py-2 text-slate-300 hover:bg-slate-800"
                          title="Dùng lại minh họa F = ma mặc định"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-slate-300">Tên trường (dòng 1 &amp; dòng 2)</label>
                      <input
                        type="text"
                        value={data.schoolLine1}
                        onChange={(e) => updateField('schoolLine1', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                      />
                      <input
                        type="text"
                        value={data.schoolLine2}
                        onChange={(e) => updateField('schoolLine2', e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300">Tên cuộc thi (giữa)</label>
                      <input
                        type="text"
                        value={data.competitionLine1}
                        onChange={(e) => updateField('competitionLine1', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                      />
                      <input
                        type="text"
                        value={data.competitionLine2}
                        onChange={(e) => updateField('competitionLine2', e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300">Lĩnh vực dự thi</label>
                      <input
                        type="text"
                        value={data.fieldValue}
                        onChange={(e) => updateField('fieldValue', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300">Tên dự án lớn</label>
                      <input
                        type="text"
                        value={data.brandTitle}
                        onChange={(e) => updateField('brandTitle', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-bold text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300">Mô tả dưới tên dự án</label>
                      <textarea
                        rows={2}
                        value={data.brandSubtitle}
                        onChange={(e) => updateField('brandSubtitle', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300">Khẩu hiệu (Slogan)</label>
                      <input
                        type="text"
                        value={data.slogan}
                        onChange={(e) => updateField('slogan', e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                      />
                    </div>
                  </div>
                </>
              )}

              {editorTab === 'problem' && (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-rose-300">Cột Vấn đề</span>
                      <button
                        type="button"
                        onClick={() => updateField('problems', [...data.problems, 'Ý mới...'])}
                        className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] text-sky-300 hover:bg-slate-700"
                      >
                        <Plus className="h-3 w-3" /> Thêm ý
                      </button>
                    </div>
                    {data.problems.map((item, idx) => (
                      <div key={idx} className="flex gap-1.5">
                        <textarea
                          rows={2}
                          value={item}
                          onChange={(e) => {
                            const next = [...data.problems];
                            next[idx] = e.target.value;
                            updateField('problems', next);
                          }}
                          className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                        />
                        {data.problems.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'problems',
                                data.problems.filter((_, i) => i !== idx)
                              )
                            }
                            className="self-start rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 border-t border-slate-700 pt-4">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-emerald-300">Cột Giải pháp</span>
                      <button
                        type="button"
                        onClick={() => updateField('solutions', [...data.solutions, 'Ý mới...'])}
                        className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] text-sky-300 hover:bg-slate-700"
                      >
                        <Plus className="h-3 w-3" /> Thêm ý
                      </button>
                    </div>
                    {data.solutions.map((item, idx) => (
                      <div key={idx} className="flex gap-1.5">
                        <textarea
                          rows={2}
                          value={item}
                          onChange={(e) => {
                            const next = [...data.solutions];
                            next[idx] = e.target.value;
                            updateField('solutions', next);
                          }}
                          className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                        />
                        {data.solutions.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'solutions',
                                data.solutions.filter((_, i) => i !== idx)
                              )
                            }
                            className="self-start rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}

              {editorTab === 'products' && (
                <>
                  <div>
                    <label className="block font-semibold text-amber-300">Tiêu đề khu vực</label>
                    <input
                      type="text"
                      value={data.productsTitle}
                      onChange={(e) => updateField('productsTitle', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                    />
                  </div>
                  {data.productCards.map((card, idx) => (
                    <div
                      key={card.id}
                      className="space-y-1.5 rounded-xl border border-slate-700 bg-slate-900/60 p-3"
                    >
                      <p className="text-[11px] font-bold text-sky-300">
                        Ô {idx + 1} ({idx < 3 ? `Trái ${idx + 1}` : `Phải ${idx - 2}`})
                      </p>
                      <input
                        type="text"
                        value={card.title}
                        onChange={(e) => {
                          const next = [...data.productCards];
                          next[idx] = { ...next[idx], title: e.target.value };
                          updateField('productCards', next);
                        }}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-semibold text-white"
                      />
                      <textarea
                        rows={2}
                        value={card.desc}
                        onChange={(e) => {
                          const next = [...data.productCards];
                          next[idx] = { ...next[idx], desc: e.target.value };
                          updateField('productCards', next);
                        }}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-200"
                      />
                    </div>
                  ))}
                  <div className="space-y-1.5 rounded-xl border border-slate-700 bg-slate-900/60 p-3">
                    <p className="text-[11px] font-bold text-amber-300">Màn hình Laptop trung tâm</p>
                    <input
                      type="text"
                      value={data.laptopTitle}
                      onChange={(e) => updateField('laptopTitle', e.target.value)}
                      placeholder="Tiêu đề tiếng Anh"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                    />
                    <input
                      type="text"
                      value={data.laptopSubtitle}
                      onChange={(e) => updateField('laptopSubtitle', e.target.value)}
                      placeholder="Phụ đề tiếng Việt"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
                    />
                    <input
                      type="text"
                      value={data.laptopFormula}
                      onChange={(e) => updateField('laptopFormula', e.target.value)}
                      placeholder="Công thức hiển thị"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-white"
                    />
                  </div>
                </>
              )}

              {editorTab === 'innovation' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-slate-300">Nhãn nổi bật</label>
                    <input
                      type="text"
                      value={data.innovationTitle}
                      onChange={(e) => updateField('innovationTitle', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                    />
                  </div>
                  {data.innovationSteps.map((step, idx) => (
                    <div
                      key={idx}
                      className="space-y-1.5 rounded-xl border border-slate-700 bg-slate-900/60 p-3"
                    >
                      <p className="text-[11px] font-bold text-sky-300">Bước {idx + 1}</p>
                      <input
                        type="text"
                        value={step.title}
                        onChange={(e) => {
                          const next = [...data.innovationSteps];
                          next[idx] = { ...next[idx], title: e.target.value };
                          updateField('innovationSteps', next);
                        }}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-semibold text-white"
                      />
                      <input
                        type="text"
                        value={step.desc}
                        onChange={(e) => {
                          const next = [...data.innovationSteps];
                          next[idx] = { ...next[idx], desc: e.target.value };
                          updateField('innovationSteps', next);
                        }}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-200"
                      />
                    </div>
                  ))}
                  <div>
                    <label className="block text-slate-300">Kết quả đầu ra (ô vàng)</label>
                    <input
                      type="text"
                      value={data.innovationResult}
                      onChange={(e) => updateField('innovationResult', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-semibold text-amber-200"
                    />
                  </div>
                </div>
              )}

              {editorTab === 'bottom' && (
                <div className="space-y-4">
                  <div>
                    <label className="block font-semibold text-amber-300">1. Khách hàng</label>
                    <textarea
                      rows={3}
                      value={data.customerText}
                      onChange={(e) => updateField('customerText', e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-amber-300">2. Mô hình kinh doanh</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateField('businessLines', [...data.businessLines, 'Gói mới...'])
                        }
                        className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[11px] text-sky-300"
                      >
                        <Plus className="h-3 w-3" /> Thêm
                      </button>
                    </div>
                    {data.businessLines.map((line, idx) => (
                      <div key={idx} className="flex gap-1.5">
                        <input
                          type="text"
                          value={line}
                          onChange={(e) => {
                            const next = [...data.businessLines];
                            next[idx] = e.target.value;
                            updateField('businessLines', next);
                          }}
                          className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                        />
                        {data.businessLines.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'businessLines',
                                data.businessLines.filter((_, i) => i !== idx)
                              )
                            }
                            className="rounded p-1.5 text-slate-400 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5">
                    <span className="block font-semibold text-emerald-300">3. Tác động xã hội</span>
                    {data.impactLines.map((line, idx) => (
                      <textarea
                        key={idx}
                        rows={2}
                        value={line}
                        onChange={(e) => {
                          const next = [...data.impactLines];
                          next[idx] = e.target.value;
                          updateField('impactLines', next);
                        }}
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-white"
                      />
                    ))}
                  </div>

                  <div className="space-y-2 border-t border-slate-700 pt-3">
                    <span className="block font-semibold text-sky-300">4. Đội ngũ &amp; GVHD</span>
                    <input
                      type="text"
                      value={data.mentorLine}
                      onChange={(e) => updateField('mentorLine', e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-semibold text-white"
                    />
                    {data.members.map((m, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5">
                        <input
                          type="text"
                          value={m.name}
                          onChange={(e) => {
                            const next = [...data.members];
                            next[idx] = { ...next[idx], name: e.target.value };
                            updateField('members', next);
                          }}
                          className="col-span-7 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-white"
                        />
                        <input
                          type="text"
                          value={m.badge}
                          onChange={(e) => {
                            const next = [...data.members];
                            next[idx] = { ...next[idx], badge: e.target.value };
                            updateField('members', next);
                          }}
                          className="col-span-5 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-sky-200"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 border-t border-slate-700 pt-3">
                    <label className="flex items-center justify-between font-semibold text-emerald-300">
                      <span>Thanh QR &amp; Kê khai AI cuối Poster</span>
                      <input
                        type="checkbox"
                        checked={data.showQrAndAiBar}
                        onChange={(e) => updateField('showQrAndAiBar', e.target.checked)}
                        className="h-4 w-4 accent-emerald-500"
                      />
                    </label>
                    {data.showQrAndAiBar && (
                      <>
                        <input
                          type="url"
                          value={data.qrUrl}
                          onChange={(e) => updateField('qrUrl', e.target.value)}
                          placeholder="https://phy-english-1.ai.studio"
                          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-white"
                        />
                        <textarea
                          rows={3}
                          value={data.aiDisclosure}
                          onChange={(e) => updateField('aiDisclosure', e.target.value)}
                          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-200"
                        />
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* RIGHT LIVE EDITABLE POSTER CANVAS */}
        <div className="poster-scroll-stage flex-1 overflow-auto bg-[#0B1526] p-4 sm:p-6">
          {isLandscape ? (
            <div
              className="poster-scale-outer mx-auto transition-transform duration-200"
              style={{
                width: fitToScreen ? (sidebarOpen ? '928px' : '1152px') : '1600px',
              }}
            >
              <div
                className="poster-scale-wrapper"
                style={{
                  width: '1600px',
                  transform: fitToScreen ? (sidebarOpen ? 'scale(0.58)' : 'scale(0.72)') : 'scale(1)',
                  transformOrigin: 'top left',
                  marginBottom: fitToScreen ? (sidebarOpen ? '-378px' : '-252px') : '0px',
                }}
              >
                {/* ================================================================= */}
                {/* 16:9 WIDESCREEN LANDSCAPE EDITABLE POSTER (1600 × 900 · SLIDE)    */}
                {/* ================================================================= */}
                <div
                  id="phy-english-poster-canvas"
                  ref={posterRef}
                  className="relative flex h-[900px] w-[1600px] flex-col overflow-hidden text-[#0B234A] shadow-2xl"
                  style={{
                    fontFamily: "'Be Vietnam Pro', sans-serif",
                    background: theme.pageBg,
                  }}
                >
                  {/* 1. HERO WIDESCREEN HEADER (138px) */}
                  <div
                    className="relative flex shrink-0 items-center justify-between gap-5 overflow-hidden px-7 py-3.5 text-white"
                    style={{ background: theme.headerGradient }}
                  >
                    <svg
                      className="pointer-events-none absolute inset-0 h-full w-full opacity-22"
                      viewBox="0 0 1600 150"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <ellipse cx="330" cy="75" rx="64" ry="22" fill="none" stroke="#7DD3FC" strokeWidth="1.6" transform="rotate(-22 330 75)" />
                      <ellipse cx="330" cy="75" rx="64" ry="22" fill="none" stroke="#FDE047" strokeWidth="1.6" transform="rotate(24 330 75)" />
                      <polygon points="1240,26 1196,112 1284,112" fill="rgba(255,255,255,0.12)" stroke="#BAE6FD" strokeWidth="2" />
                      <path d="M 1290 88 Q 1335 45, 1380 88 T 1470 88 T 1560 88" fill="none" stroke="#93C5FD" strokeWidth="2.2" />
                    </svg>

                    {/* Left School Card */}
                    <div className="relative w-[275px] shrink-0 rounded-xl bg-white/95 px-4 py-2.5 text-[#0B234A] shadow-md">
                      <InlineEditable
                        tag="p"
                        editable={!isCapturing}
                        value={data.schoolLine1}
                        onChange={(v) => updateField('schoolLine1', v)}
                        className="text-[13.5px] leading-tight font-extrabold"
                      />
                      <InlineEditable
                        tag="p"
                        editable={!isCapturing}
                        value={data.schoolLine2}
                        onChange={(v) => updateField('schoolLine2', v)}
                        className="mt-0.5 text-[12.5px] font-bold text-[#1E40AF]"
                      />
                    </div>

                    {/* Center Brand + Subtitle + Slogan */}
                    <div className="relative min-w-0 flex-1 text-center">
                      <div className="flex items-center justify-center gap-2 text-[12px] font-extrabold tracking-[0.14em]">
                        <InlineEditable
                          tag="span"
                          darkSurface
                          editable={!isCapturing}
                          value={data.competitionLine1}
                          onChange={(v) => updateField('competitionLine1', v)}
                          className="text-[#E0F2FE]"
                        />
                        <span className="text-[#FDE047]">·</span>
                        <InlineEditable
                          tag="span"
                          darkSurface
                          editable={!isCapturing}
                          value={data.competitionLine2}
                          onChange={(v) => updateField('competitionLine2', v)}
                          className="text-[#FDE047]"
                        />
                      </div>

                      <div className="mt-0.5 flex items-center justify-center gap-3">
                        <svg width="38" height="38" viewBox="0 0 64 64" aria-hidden="true">
                          <ellipse cx="32" cy="32" rx="26" ry="11" fill="none" stroke="#67E8F9" strokeWidth="3.2" transform="rotate(-35 32 32)" />
                          <ellipse cx="32" cy="32" rx="26" ry="11" fill="none" stroke="#67E8F9" strokeWidth="3.2" transform="rotate(35 32 32)" />
                          <ellipse cx="32" cy="32" rx="26" ry="11" fill="none" stroke="#FFFFFF" strokeWidth="2.5" transform="rotate(90 32 32)" />
                          <circle cx="32" cy="32" r="5.5" fill="#FDE047" />
                        </svg>
                        <InlineEditable
                          tag="h1"
                          darkSurface
                          editable={!isCapturing}
                          value={data.brandTitle}
                          onChange={(v) => updateField('brandTitle', v)}
                          className="text-[42px] leading-none font-black tracking-tight text-white"
                        />
                        <div
                          className="ml-2 rounded-full px-5 py-1.5 shadow"
                          style={{ background: theme.ribbonBg, color: theme.ribbonText }}
                        >
                          <InlineEditable
                            tag="span"
                            editable={!isCapturing}
                            value={data.slogan}
                            onChange={(v) => updateField('slogan', v)}
                            className="text-[14.5px] font-black italic"
                          />
                        </div>
                      </div>

                      <InlineEditable
                        tag="p"
                        darkSurface
                        editable={!isCapturing}
                        value={data.brandSubtitle}
                        onChange={(v) => updateField('brandSubtitle', v)}
                        className="mt-1.5 text-[14.5px] leading-tight font-bold text-[#F1F5F9]"
                      />
                    </div>

                    {/* Right Competition Field Card */}
                    <div className="relative w-[275px] shrink-0 rounded-xl bg-white/95 px-4 py-2.5 text-right text-[#0B234A] shadow-md">
                      <InlineEditable
                        tag="p"
                        editable={!isCapturing}
                        value={data.fieldLabel}
                        onChange={(v) => updateField('fieldLabel', v)}
                        className="text-[12px] font-bold text-[#475569]"
                      />
                      <InlineEditable
                        tag="p"
                        editable={!isCapturing}
                        value={data.fieldValue}
                        onChange={(v) => updateField('fieldValue', v)}
                        className="mt-0.5 text-[13.5px] leading-tight font-extrabold text-[#0B234A]"
                      />
                    </div>
                  </div>

                  {/* 2. MAIN 3-COLUMN WIDESCREEN BODY */}
                  <div className="grid min-h-0 flex-1 grid-cols-12 gap-4 px-6 py-4">
                    {/* COLUMN 1 (3/12): VẤN ĐỀ + GIẢI PHÁP */}
                    <div className="col-span-3 flex min-h-0 flex-col gap-3.5">
                      {/* Vấn đề */}
                      <div className="flex flex-1 flex-col rounded-2xl border border-[#BFDBFE] bg-white/95 p-4 shadow-sm">
                        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
                            <Target className="h-4 w-4" />
                          </span>
                          <InlineEditable
                            tag="h2"
                            editable={!isCapturing}
                            value={data.problemsTitle}
                            onChange={(v) => updateField('problemsTitle', v)}
                            className="text-[18px] font-black text-[#0B234A]"
                          />
                        </div>
                        <ul className="mt-2.5 flex-1 space-y-2.5 text-[13.5px] leading-snug font-medium text-[#1E293B]">
                          {data.problems.map((prob, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white">
                                ✕
                              </span>
                              <InlineEditable
                                tag="span"
                                editable={!isCapturing}
                                value={prob}
                                onChange={(v) => {
                                  const next = [...data.problems];
                                  next[idx] = v;
                                  updateField('problems', next);
                                }}
                                className="flex-1"
                              />
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Giải pháp */}
                      <div className="flex flex-1 flex-col rounded-2xl border border-[#BFDBFE] bg-white/95 p-4 shadow-sm">
                        <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                            <Lightbulb className="h-4 w-4" />
                          </span>
                          <InlineEditable
                            tag="h2"
                            editable={!isCapturing}
                            value={data.solutionsTitle}
                            onChange={(v) => updateField('solutionsTitle', v)}
                            className="text-[18px] font-black text-[#0B234A]"
                          />
                        </div>
                        <ul className="mt-2.5 flex-1 space-y-2.5 text-[13.5px] leading-snug font-medium text-[#1E293B]">
                          {data.solutions.map((sol, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-black text-white">
                                ✓
                              </span>
                              <InlineEditable
                                tag="span"
                                editable={!isCapturing}
                                value={sol}
                                onChange={(v) => {
                                  const next = [...data.solutions];
                                  next[idx] = v;
                                  updateField('solutions', next);
                                }}
                                className="flex-1"
                              />
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* COLUMN 2 (5/12): ẢNH NHÓM + LAPTOP + 5 Ô SẢN PHẨM CHÍNH + TRỢ GIẢNG NGƯỢC */}
                    <div className="col-span-5 flex min-h-0 flex-col gap-3">
                      {/* Dual Visual Showcase Strip: Team Photo + App Laptop */}
                      <div className="grid grid-cols-12 gap-3">
                        <div className="relative col-span-6 overflow-hidden rounded-2xl border-2 border-white bg-[#0B234A] shadow-md">
                          <img
                            src={data.teamPhotoDataUrl || defaultTeamPhoto}
                            alt="Nhóm 5 học sinh và cô hướng dẫn dự án PHY-ENGLISH"
                            referrerPolicy="no-referrer"
                            className="h-[168px] w-full object-cover"
                          />
                          {!isCapturing && (
                            <button
                              type="button"
                              onClick={() => teamFileRef.current?.click()}
                              className="no-print absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-[#0B234A]/85 px-2 py-1 text-[10.5px] font-bold text-white hover:bg-[#0B234A]"
                            >
                              <ImagePlus className="h-3 w-3 text-amber-300" />
                              <span>Đổi ảnh nhóm</span>
                            </button>
                          )}
                        </div>

                        <div className="col-span-6 flex flex-col justify-center">
                          <div className="w-full rounded-xl border-4 border-[#1E293B] bg-[#0F2342] p-1.5 shadow-md">
                            <div className="relative overflow-hidden rounded bg-[#EAF4FF]">
                              {data.screenPhotoDataUrl ? (
                                <img
                                  src={data.screenPhotoDataUrl}
                                  alt="Ảnh màn hình ứng dụng PHY-ENGLISH"
                                  className="h-[146px] w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-[146px] flex-col">
                                  <div
                                    className="flex items-center justify-between px-2.5 py-1 text-[9.5px] font-extrabold text-white"
                                    style={{ backgroundColor: theme.accentDeep }}
                                  >
                                    <span>PHY-ENGLISH · LIVE MVP</span>
                                    <span className="text-[#FDE047]">AI · IPA</span>
                                  </div>
                                  <div className="flex flex-1 flex-col justify-between p-2.5 text-center">
                                    <div>
                                      <InlineEditable
                                        tag="p"
                                        editable={!isCapturing}
                                        value={data.laptopTitle}
                                        onChange={(v) => updateField('laptopTitle', v)}
                                        className="text-[14px] leading-tight font-black text-[#0B234A]"
                                      />
                                      <InlineEditable
                                        tag="p"
                                        editable={!isCapturing}
                                        value={data.laptopSubtitle}
                                        onChange={(v) => updateField('laptopSubtitle', v)}
                                        className="text-[11px] font-bold text-[#334155]"
                                      />
                                    </div>
                                    <InlineEditable
                                      tag="p"
                                      editable={!isCapturing}
                                      value={data.laptopFormula}
                                      onChange={(v) => updateField('laptopFormula', v)}
                                      className="font-mono text-[24px] leading-none font-black italic text-[#0B234A]"
                                    />
                                    <InlineEditable
                                      tag="p"
                                      editable={!isCapturing}
                                      value={data.laptopCaption}
                                      onChange={(v) => updateField('laptopCaption', v)}
                                      className="text-[10px] font-bold text-[#0E4FA8]"
                                    />
                                  </div>
                                </div>
                              )}
                              {!isCapturing && (
                                <button
                                  type="button"
                                  onClick={() => screenFileRef.current?.click()}
                                  className="no-print absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded bg-[#0B234A]/85 px-1.5 py-0.5 text-[10px] font-bold text-white"
                                >
                                  <ImagePlus className="h-2.5 w-2.5 text-amber-300" />
                                  <span>Đổi ảnh app</span>
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="mx-auto h-2 w-[88%] rounded-b-lg bg-[#94A3B8]" />
                        </div>
                      </div>

                      {/* 5 Product Cards (2 + 2 + 1 Wide) */}
                      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-[#BFDBFE] bg-white/85 p-3.5 shadow-sm">
                        <div className="mb-2.5 flex items-center justify-between border-b border-[#E2E8F0] pb-1.5">
                          <div className="flex items-center gap-2">
                            <Monitor className="h-4.5 w-4.5" style={{ color: theme.accentPrimary }} />
                            <InlineEditable
                              tag="h2"
                              editable={!isCapturing}
                              value={data.productsTitle}
                              onChange={(v) => updateField('productsTitle', v)}
                              className="text-[17px] font-black text-[#0B234A]"
                            />
                          </div>
                          <span className="text-[11px] font-bold text-[#475569]">
                            Quy trình khép kín 5 phân khu
                          </span>
                        </div>

                        <div className="grid flex-1 grid-cols-2 gap-2.5">
                          {data.productCards.map((card, idx) => {
                            const icons = [FileText, Mic, Monitor, Zap, Users];
                            const colors = [
                              theme.accentPrimary,
                              theme.accentPrimary,
                              '#0284C7',
                              '#D97706',
                              '#7C3AED',
                            ];
                            const IconComp = icons[idx] || FileText;
                            const isFullWidth = idx === 4;
                            return (
                              <div
                                key={card.id}
                                className={`flex items-start gap-2.5 rounded-xl border border-[#DBEAFE] bg-white p-2.5 shadow-2xs ${
                                  isFullWidth ? 'col-span-2' : ''
                                }`}
                              >
                                <span
                                  className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                                  style={{ backgroundColor: colors[idx] }}
                                >
                                  <IconComp className="h-4 w-4" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <InlineEditable
                                    tag="h3"
                                    editable={!isCapturing}
                                    value={card.title}
                                    onChange={(v) => {
                                      const next = [...data.productCards];
                                      next[idx] = { ...next[idx], title: v };
                                      updateField('productCards', next);
                                    }}
                                    className="text-[13.5px] leading-tight font-black text-[#0B234A]"
                                  />
                                  <InlineEditable
                                    tag="p"
                                    editable={!isCapturing}
                                    value={card.desc}
                                    onChange={(v) => {
                                      const next = [...data.productCards];
                                      next[idx] = { ...next[idx], desc: v };
                                      updateField('productCards', next);
                                    }}
                                    className="mt-0.5 text-[11.5px] leading-snug text-[#334155]"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Innovation Bar: Reverse Mentoring */}
                      <div className="rounded-2xl border border-[#FCD34D] bg-white/95 p-3 shadow-sm">
                        <div
                          className="flex items-center justify-center gap-1.5 rounded-lg px-3 py-1 text-center"
                          style={{ background: theme.ribbonBg, color: theme.ribbonText }}
                        >
                          <Sparkles className="h-4 w-4 shrink-0" />
                          <InlineEditable
                            tag="span"
                            editable={!isCapturing}
                            value={data.innovationLabel}
                            onChange={(v) => updateField('innovationLabel', v)}
                            className="text-[13.5px] font-black"
                          />
                          <InlineEditable
                            tag="span"
                            editable={!isCapturing}
                            value={data.innovationTitle}
                            onChange={(v) => updateField('innovationTitle', v)}
                            className="text-[13.5px] font-black italic"
                          />
                        </div>
                        <div className="mt-2 grid grid-cols-12 items-center gap-1.5">
                          {data.innovationSteps.map((step, idx) => (
                            <div key={idx} className="col-span-3 flex items-center gap-1">
                              <div className="flex-1 rounded-lg border border-[#DBEAFE] bg-[#F8FAFC] px-2 py-1.5 text-center">
                                <InlineEditable
                                  tag="p"
                                  editable={!isCapturing}
                                  value={step.title}
                                  onChange={(v) => {
                                    const next = [...data.innovationSteps];
                                    next[idx] = { ...next[idx], title: v };
                                    updateField('innovationSteps', next);
                                  }}
                                  className="text-[12.5px] font-black text-[#0B234A]"
                                />
                                <InlineEditable
                                  tag="p"
                                  editable={!isCapturing}
                                  value={step.desc}
                                  onChange={(v) => {
                                    const next = [...data.innovationSteps];
                                    next[idx] = { ...next[idx], desc: v };
                                    updateField('innovationSteps', next);
                                  }}
                                  className="mt-0.5 text-[10px] leading-tight text-[#475569]"
                                />
                              </div>
                              <span className="text-[14px] font-black text-[#0E4FA8]">
                                {idx < 2 ? '+' : '→'}
                              </span>
                            </div>
                          ))}
                          <div
                            className="col-span-3 flex h-full items-center justify-center rounded-lg px-2 py-1.5 text-center"
                            style={{ background: theme.ribbonBg, color: theme.ribbonText }}
                          >
                            <InlineEditable
                              tag="p"
                              editable={!isCapturing}
                              value={data.innovationResult}
                              onChange={(v) => updateField('innovationResult', v)}
                              className="text-[12px] leading-tight font-black"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* COLUMN 3 (4/12): KHÁCH HÀNG + MÔ HÌNH KINH DOANH + TÁC ĐỘNG XÃ HỘI + ĐỘI NGŨ */}
                    <div className="col-span-4 flex min-h-0 flex-col gap-3">
                      {/* Top Split: Khách hàng + Mô hình kinh doanh */}
                      <div className="grid grid-cols-12 gap-3">
                        <div className="col-span-5 flex flex-col rounded-2xl border border-[#BFDBFE] bg-white/95 p-3.5 shadow-sm">
                          <InlineEditable
                            tag="h3"
                            editable={!isCapturing}
                            value={data.customerTitle}
                            onChange={(v) => updateField('customerTitle', v)}
                            className="border-b border-[#E2E8F0] pb-1.5 text-[15.5px] font-black text-[#0B234A]"
                          />
                          <InlineEditable
                            tag="p"
                            editable={!isCapturing}
                            value={data.customerText}
                            onChange={(v) => updateField('customerText', v)}
                            className="mt-2 text-[12.5px] leading-snug font-medium text-[#1E293B]"
                          />
                        </div>

                        <div className="col-span-7 flex flex-col rounded-2xl border border-[#BFDBFE] bg-white/95 p-3.5 shadow-sm">
                          <InlineEditable
                            tag="h3"
                            editable={!isCapturing}
                            value={data.businessTitle}
                            onChange={(v) => updateField('businessTitle', v)}
                            className="border-b border-[#E2E8F0] pb-1.5 text-[15.5px] font-black text-[#0B234A]"
                          />
                          <ul className="mt-2 space-y-1.5 text-[12px] leading-snug font-semibold text-[#1E293B]">
                            {data.businessLines.map((line, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="text-[#0E4FA8]">▸</span>
                                <InlineEditable
                                  tag="span"
                                  editable={!isCapturing}
                                  value={line}
                                  onChange={(v) => {
                                    const next = [...data.businessLines];
                                    next[idx] = v;
                                    updateField('businessLines', next);
                                  }}
                                  className="flex-1"
                                />
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Middle Card: Tác động xã hội */}
                      <div className="rounded-2xl border border-[#A7F3D0] bg-white/95 p-4 shadow-sm">
                        <InlineEditable
                          tag="h3"
                          editable={!isCapturing}
                          value={data.impactTitle}
                          onChange={(v) => updateField('impactTitle', v)}
                          className="border-b border-[#E2E8F0] pb-1.5 text-[16px] font-black text-[#065F46]"
                        />
                        <ul className="mt-2.5 space-y-2 text-[13px] leading-snug font-medium text-[#1E293B]">
                          {data.impactLines.map((line, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="mt-0.5 text-emerald-600">▸</span>
                              <InlineEditable
                                tag="span"
                                editable={!isCapturing}
                                value={line}
                                onChange={(v) => {
                                  const next = [...data.impactLines];
                                  next[idx] = v;
                                  updateField('impactLines', next);
                                }}
                                className="flex-1"
                              />
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Bottom Card: Đội ngũ & GVHD */}
                      <div className="flex flex-1 flex-col rounded-2xl border border-[#BFDBFE] bg-white/95 p-4 shadow-sm">
                        <div className="flex items-baseline justify-between border-b border-[#E2E8F0] pb-1.5">
                          <InlineEditable
                            tag="h3"
                            editable={!isCapturing}
                            value={data.teamTitle}
                            onChange={(v) => updateField('teamTitle', v)}
                            className="text-[16px] font-black text-[#0B234A]"
                          />
                          <InlineEditable
                            tag="p"
                            editable={!isCapturing}
                            value={data.mentorLine}
                            onChange={(v) => updateField('mentorLine', v)}
                            className="text-[12.5px] font-extrabold text-[#0E4FA8]"
                          />
                        </div>
                        <ul className="mt-2.5 flex-1 space-y-1.5 text-[13px] leading-snug">
                          {data.members.map((m, idx) => (
                            <li key={idx} className="flex items-baseline justify-between gap-2 text-[#1E293B]">
                              <span className="flex items-baseline gap-1.5">
                                <span className="text-[#0E4FA8]">▸</span>
                                <InlineEditable
                                  tag="span"
                                  editable={!isCapturing}
                                  value={m.name}
                                  onChange={(v) => {
                                    const next = [...data.members];
                                    next[idx] = { ...next[idx], name: v };
                                    updateField('members', next);
                                  }}
                                  className="font-bold"
                                />
                              </span>
                              <span className="font-mono text-[11.5px] font-bold text-[#0284C7]">
                                <InlineEditable
                                  tag="span"
                                  editable={!isCapturing}
                                  value={m.badge}
                                  onChange={(v) => {
                                    const next = [...data.members];
                                    next[idx] = { ...next[idx], badge: v };
                                    updateField('members', next);
                                  }}
                                />
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* 3. BOTTOM QR & AI DISCLOSURE STRIP (84px) */}
                  {data.showQrAndAiBar && (
                    <div
                      className="flex shrink-0 items-center justify-between gap-6 border-t-2 border-[#F59E0B] px-7 py-2.5 text-white"
                      style={{ backgroundColor: theme.footerBg }}
                    >
                      <div className="min-w-0 flex-1">
                        <InlineEditable
                          tag="p"
                          darkSurface
                          editable={!isCapturing}
                          value={data.aiDisclosure}
                          onChange={(v) => updateField('aiDisclosure', v)}
                          className="text-[11px] leading-snug text-[#E2E8F0]"
                        />
                      </div>
                      <div className="flex shrink-0 items-center gap-3 border-l border-white/20 pl-5">
                        <div className="text-right">
                          <p className="text-[11.5px] font-black tracking-wide text-[#FDE047]">
                            DÙNG THỬ NGAY
                          </p>
                          <InlineEditable
                            tag="p"
                            darkSurface
                            editable={!isCapturing}
                            value={data.qrCaption}
                            onChange={(v) => updateField('qrCaption', v)}
                            className="text-[10.5px] text-[#E2E8F0]"
                          />
                          <p className="font-mono text-[10px] text-[#7DD3FC]">
                            {data.qrUrl.replace(/^https?:\/\//, '')}
                          </p>
                        </div>
                        <div className="rounded-lg bg-white p-1 shadow">
                          {qrSrc ? (
                            <img
                              src={qrSrc}
                              alt="Mã QR truy cập PHY-ENGLISH"
                              className="h-[60px] w-[60px] object-contain"
                            />
                          ) : (
                            <div className="h-[60px] w-[60px] bg-slate-100" />
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
          <div
            className="poster-scale-outer mx-auto transition-transform duration-200"
            style={{
              width: fitToScreen ? 'min(100%, 784px)' : '1120px',
            }}
          >
            <div
              className="poster-scale-wrapper"
              style={{
                width: '1120px',
                transform: fitToScreen ? 'scale(0.7)' : 'scale(1)',
                transformOrigin: 'top left',
                marginBottom: fitToScreen ? '-440px' : '0px',
              }}
            >
              {/* ================================================================= */}
              {/* LIVE EDITABLE EXHIBITION POSTER (1120px WIDE · PRINT READY A1/A2) */}
              {/* ================================================================= */}
              <div
                id="phy-english-poster-canvas"
                ref={posterRef}
                className="relative w-[1120px] overflow-hidden text-[#0B234A] shadow-2xl"
                style={{
                  fontFamily: "'Be Vietnam Pro', sans-serif",
                  background: theme.pageBg,
                }}
              >
                {/* 1. HERO HEADER */}
                <div
                  className="relative overflow-hidden px-9 pt-6 pb-8 text-white"
                  style={{ background: theme.headerGradient }}
                >
                  {/* Optical prism & orbital physics backdrop art */}
                  <svg
                    className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
                    viewBox="0 0 1120 310"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="prismBeam" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.9" />
                        <stop offset="45%" stopColor="#FACC15" stopOpacity="0.85" />
                        <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.85" />
                      </linearGradient>
                    </defs>
                    {/* Left orbital atom */}
                    <ellipse cx="110" cy="170" rx="68" ry="26" fill="none" stroke="#7DD3FC" strokeWidth="1.5" transform="rotate(-24 110 170)" />
                    <ellipse cx="110" cy="170" rx="68" ry="26" fill="none" stroke="#FDE047" strokeWidth="1.5" transform="rotate(28 110 170)" />
                    <circle cx="110" cy="170" r="10" fill="#38BDF8" opacity="0.7" />
                    <text x="110" y="246" textAnchor="middle" fill="#BAE6FD" fontSize="22" fontStyle="italic" fontWeight="700">
                      F = ma
                    </text>
                    {/* Right optical prism + dispersion + sine wave */}
                    <polygon points="945,105 900,192 990,192" fill="rgba(255,255,255,0.12)" stroke="#BAE6FD" strokeWidth="2.2" />
                    <line x1="840" y1="158" x2="922" y2="148" stroke="#FFFFFF" strokeWidth="2.2" opacity="0.85" />
                    <polygon points="968,145 1120,126 1120,174 975,162" fill="url(#prismBeam)" opacity="0.6" />
                    <path d="M 945 238 Q 975 205, 1005 238 T 1065 238 T 1120 238" fill="none" stroke="#93C5FD" strokeWidth="2.2" />
                  </svg>

                  {/* Top 3-part institutional header */}
                  <div className="relative flex items-start justify-between gap-4">
                    <div className="rounded-xl bg-white/95 px-4 py-2 text-[#0B234A] shadow-md">
                      <InlineEditable
                        tag="p"
                        editable={!isCapturing}
                        value={data.schoolLine1}
                        onChange={(v) => updateField('schoolLine1', v)}
                        className="text-[14px] leading-tight font-extrabold"
                      />
                      <InlineEditable
                        tag="p"
                        editable={!isCapturing}
                        value={data.schoolLine2}
                        onChange={(v) => updateField('schoolLine2', v)}
                        className="text-[13px] font-bold text-[#1E40AF]"
                      />
                    </div>

                    <div className="text-center">
                      <InlineEditable
                        tag="p"
                        darkSurface
                        editable={!isCapturing}
                        value={data.competitionLine1}
                        onChange={(v) => updateField('competitionLine1', v)}
                        className="text-[14px] font-bold tracking-[0.14em] text-[#E0F2FE]"
                      />
                      <InlineEditable
                        tag="p"
                        darkSurface
                        editable={!isCapturing}
                        value={data.competitionLine2}
                        onChange={(v) => updateField('competitionLine2', v)}
                        className="mt-0.5 text-[18px] font-black tracking-[0.06em] text-[#FDE047]"
                      />
                    </div>

                    <div className="rounded-xl bg-white/95 px-4 py-2 text-right text-[#0B234A] shadow-md">
                      <InlineEditable
                        tag="p"
                        editable={!isCapturing}
                        value={data.fieldLabel}
                        onChange={(v) => updateField('fieldLabel', v)}
                        className="text-[12px] font-bold text-[#475569]"
                      />
                      <InlineEditable
                        tag="p"
                        editable={!isCapturing}
                        value={data.fieldValue}
                        onChange={(v) => updateField('fieldValue', v)}
                        className="text-[14px] font-extrabold text-[#0B234A]"
                      />
                    </div>
                  </div>

                  {/* Center Brand Title & Subtitle */}
                  <div className="relative mt-5 text-center">
                    <div className="inline-flex items-center gap-4">
                      <svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true">
                        <ellipse cx="32" cy="32" rx="26" ry="11" fill="none" stroke="#67E8F9" strokeWidth="3" transform="rotate(-35 32 32)" />
                        <ellipse cx="32" cy="32" rx="26" ry="11" fill="none" stroke="#67E8F9" strokeWidth="3" transform="rotate(35 32 32)" />
                        <ellipse cx="32" cy="32" rx="26" ry="11" fill="none" stroke="#FFFFFF" strokeWidth="2.5" transform="rotate(90 32 32)" />
                        <circle cx="32" cy="32" r="5.5" fill="#FDE047" />
                      </svg>
                      <InlineEditable
                        tag="h1"
                        darkSurface
                        editable={!isCapturing}
                        value={data.brandTitle}
                        onChange={(v) => updateField('brandTitle', v)}
                        className="text-[64px] leading-none font-black tracking-tight text-white drop-shadow-sm"
                      />
                    </div>

                    <InlineEditable
                      tag="p"
                      darkSurface
                      editable={!isCapturing}
                      value={data.brandSubtitle}
                      onChange={(v) => updateField('brandSubtitle', v)}
                      className="mx-auto mt-3 max-w-[780px] text-[19px] leading-snug font-bold text-[#F1F5F9]"
                    />

                    {/* Golden Slogan Ribbon */}
                    <div className="mt-4 flex justify-center">
                      <div
                        className="rounded-full px-8 py-2 shadow-lg"
                        style={{ background: theme.ribbonBg, color: theme.ribbonText }}
                      >
                        <InlineEditable
                          tag="p"
                          editable={!isCapturing}
                          value={data.slogan}
                          onChange={(v) => updateField('slogan', v)}
                          className="text-[20px] font-black italic"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. VẤN ĐỀ + ẢNH NHÓM TRUNG TÂM + GIẢI PHÁP */}
                <div className="grid grid-cols-12 items-stretch gap-5 px-8 pt-6">
                  {/* Vấn đề */}
                  <div className="col-span-4 flex flex-col rounded-2xl border border-[#BFDBFE] bg-white/95 p-5 shadow-md">
                    <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] pb-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                        <Target className="h-5 w-5" />
                      </span>
                      <InlineEditable
                        tag="h2"
                        editable={!isCapturing}
                        value={data.problemsTitle}
                        onChange={(v) => updateField('problemsTitle', v)}
                        className="text-[21px] font-black text-[#0B234A]"
                      />
                    </div>
                    <ul className="mt-3.5 flex-1 space-y-2.5 text-[14.5px] leading-snug font-medium text-[#1E293B]">
                      {data.problems.map((prob, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500 text-[11px] font-black text-white">
                            ✕
                          </span>
                          <InlineEditable
                            tag="span"
                            editable={!isCapturing}
                            value={prob}
                            onChange={(v) => {
                              const next = [...data.problems];
                              next[idx] = v;
                              updateField('problems', next);
                            }}
                            className="flex-1"
                          />
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Center Group Photo */}
                  <div className="col-span-4 flex flex-col justify-center">
                    <div className="group relative overflow-hidden rounded-2xl border-4 border-white bg-[#0B234A] shadow-xl">
                      <img
                        src={data.teamPhotoDataUrl || defaultTeamPhoto}
                        alt="Nhóm 5 học sinh và cô hướng dẫn dự án PHY-ENGLISH"
                        referrerPolicy="no-referrer"
                        className="h-[246px] w-full object-cover"
                      />
                      {!isCapturing && (
                        <button
                          type="button"
                          onClick={() => teamFileRef.current?.click()}
                          className="no-print absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#0B234A]/85 px-2.5 py-1.5 text-[11px] font-bold text-white opacity-90 shadow backdrop-blur-xs transition-opacity hover:opacity-100"
                        >
                          <ImagePlus className="h-3.5 w-3.5 text-amber-300" />
                          <span>Đổi ảnh nhóm</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Giải pháp */}
                  <div className="col-span-4 flex flex-col rounded-2xl border border-[#BFDBFE] bg-white/95 p-5 shadow-md">
                    <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] pb-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                        <Lightbulb className="h-5 w-5" />
                      </span>
                      <InlineEditable
                        tag="h2"
                        editable={!isCapturing}
                        value={data.solutionsTitle}
                        onChange={(v) => updateField('solutionsTitle', v)}
                        className="text-[21px] font-black text-[#0B234A]"
                      />
                    </div>
                    <ul className="mt-3.5 flex-1 space-y-2.5 text-[14.5px] leading-snug font-medium text-[#1E293B]">
                      {data.solutions.map((sol, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-[11px] font-black text-white">
                            ✓
                          </span>
                          <InlineEditable
                            tag="span"
                            editable={!isCapturing}
                            value={sol}
                            onChange={(v) => {
                              const next = [...data.solutions];
                              next[idx] = v;
                              updateField('solutions', next);
                            }}
                            className="flex-1"
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 3. SẢN PHẨM CHÍNH (5 Ô + LAPTOP TRUNG TÂM) */}
                <div className="px-8 pt-6">
                  <div className="mb-4 flex items-center justify-center">
                    <div className="inline-flex items-center gap-2.5 rounded-xl border border-[#93C5FD] bg-white px-6 py-2 shadow-sm">
                      <Monitor className="h-5 w-5" style={{ color: theme.accentPrimary }} />
                      <InlineEditable
                        tag="h2"
                        editable={!isCapturing}
                        value={data.productsTitle}
                        onChange={(v) => updateField('productsTitle', v)}
                        className="text-[21px] font-black text-[#0B234A]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-12 items-center gap-5">
                    {/* Left 3 Feature Cards */}
                    <div className="col-span-4 space-y-3">
                      {leftCards.map((card, idx) => {
                        const IconComp = leftIcons[idx] || FileText;
                        return (
                          <div
                            key={card.id}
                            className="flex items-start gap-3 rounded-2xl border border-[#BFDBFE] bg-white/95 p-3.5 shadow-sm"
                          >
                            <span
                              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                              style={{ backgroundColor: theme.accentPrimary }}
                            >
                              <IconComp className="h-5 w-5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <InlineEditable
                                tag="h3"
                                editable={!isCapturing}
                                value={card.title}
                                onChange={(v) => {
                                  const next = [...data.productCards];
                                  next[idx] = { ...next[idx], title: v };
                                  updateField('productCards', next);
                                }}
                                className="text-[15px] leading-tight font-black text-[#0B234A]"
                              />
                              <InlineEditable
                                tag="p"
                                editable={!isCapturing}
                                value={card.desc}
                                onChange={(v) => {
                                  const next = [...data.productCards];
                                  next[idx] = { ...next[idx], desc: v };
                                  updateField('productCards', next);
                                }}
                                className="mt-1 text-[12.5px] leading-snug text-[#334155]"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Center Laptop Screen Showcase */}
                    <div className="col-span-4 flex flex-col items-center">
                      <div className="w-full rounded-2xl border-[6px] border-[#1E293B] bg-[#0F2342] p-2 shadow-xl">
                        <div className="relative overflow-hidden rounded-lg bg-[#EAF4FF]">
                          {data.screenPhotoDataUrl ? (
                            <img
                              src={data.screenPhotoDataUrl}
                              alt="Ảnh màn hình ứng dụng PHY-ENGLISH"
                              className="h-[218px] w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-[218px] flex-col">
                              <div
                                className="flex items-center justify-between px-3 py-1.5 text-[11px] font-extrabold text-white"
                                style={{ backgroundColor: theme.accentDeep }}
                              >
                                <span>PHY-ENGLISH · LIVE MVP</span>
                                <span className="text-[#FDE047]">AI · IPA · 1080p</span>
                              </div>
                              <div className="flex flex-1 flex-col justify-between p-3.5">
                                <div>
                                  <InlineEditable
                                    tag="p"
                                    editable={!isCapturing}
                                    value={data.laptopTitle}
                                    onChange={(v) => updateField('laptopTitle', v)}
                                    className="text-[18px] font-black text-[#0B234A]"
                                  />
                                  <InlineEditable
                                    tag="p"
                                    editable={!isCapturing}
                                    value={data.laptopSubtitle}
                                    onChange={(v) => updateField('laptopSubtitle', v)}
                                    className="text-[12.5px] font-bold text-[#334155]"
                                  />
                                </div>
                                <div className="my-2 rounded-xl border border-[#BFDBFE] bg-white px-4 py-3 text-center shadow-xs">
                                  <InlineEditable
                                    tag="p"
                                    editable={!isCapturing}
                                    value={data.laptopFormula}
                                    onChange={(v) => updateField('laptopFormula', v)}
                                    className="font-mono text-[32px] leading-none font-black italic text-[#0B234A]"
                                  />
                                  <div className="mt-2 flex items-center justify-center gap-2 text-[11px] font-semibold text-[#0E4FA8]">
                                    <span>Vectơ lực</span>
                                    <span>·</span>
                                    <span>Đồ thị v–t</span>
                                    <span>·</span>
                                    <span>Đọc chuẩn SI</span>
                                  </div>
                                </div>
                                <InlineEditable
                                  tag="p"
                                  editable={!isCapturing}
                                  value={data.laptopCaption}
                                  onChange={(v) => updateField('laptopCaption', v)}
                                  className="text-center text-[11px] font-bold text-[#0E4FA8]"
                                />
                              </div>
                            </div>
                          )}
                          {!isCapturing && (
                            <button
                              type="button"
                              onClick={() => screenFileRef.current?.click()}
                              className="no-print absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-[#0B234A]/85 px-2 py-1 text-[10.5px] font-bold text-white hover:bg-[#0B234A]"
                            >
                              <ImagePlus className="h-3 w-3 text-amber-300" />
                              <span>Đổi ảnh màn hình</span>
                            </button>
                          )}
                        </div>
                      </div>
                      {/* Laptop Base */}
                      <div className="h-3.5 w-[92%] rounded-b-xl bg-gradient-to-b from-[#CBD5E1] to-[#94A3B8] shadow" />
                    </div>

                    {/* Right 2 Feature Cards */}
                    <div className="col-span-4 space-y-4">
                      {rightCards.map((card, offset) => {
                        const idx = offset + 3;
                        const IconComp = rightIcons[offset] || Zap;
                        const iconBg = offset === 0 ? '#F59E0B' : '#7C3AED';
                        return (
                          <div
                            key={card.id}
                            className="flex items-start gap-3 rounded-2xl border border-[#BFDBFE] bg-white/95 p-4 shadow-sm"
                          >
                            <span
                              className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                              style={{ backgroundColor: iconBg }}
                            >
                              <IconComp className="h-5 w-5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <InlineEditable
                                tag="h3"
                                editable={!isCapturing}
                                value={card.title}
                                onChange={(v) => {
                                  const next = [...data.productCards];
                                  next[idx] = { ...next[idx], title: v };
                                  updateField('productCards', next);
                                }}
                                className="text-[15.5px] leading-tight font-black text-[#0B234A]"
                              />
                              <InlineEditable
                                tag="p"
                                editable={!isCapturing}
                                value={card.desc}
                                onChange={(v) => {
                                  const next = [...data.productCards];
                                  next[idx] = { ...next[idx], desc: v };
                                  updateField('productCards', next);
                                }}
                                className="mt-1.5 text-[13px] leading-snug text-[#334155]"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 4. ĐIỂM SÁNG TẠO: MÔ HÌNH TRỢ GIẢNG NGƯỢC */}
                <div className="px-8 pt-6">
                  <div
                    className="flex items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-center shadow-sm"
                    style={{ background: theme.ribbonBg, color: theme.ribbonText }}
                  >
                    <Sparkles className="h-5 w-5 shrink-0" />
                    <InlineEditable
                      tag="span"
                      editable={!isCapturing}
                      value={data.innovationLabel}
                      onChange={(v) => updateField('innovationLabel', v)}
                      className="text-[18px] font-black"
                    />
                    <InlineEditable
                      tag="span"
                      editable={!isCapturing}
                      value={data.innovationTitle}
                      onChange={(v) => updateField('innovationTitle', v)}
                      className="text-[18px] font-black italic"
                    />
                  </div>

                  <div className="mt-3.5 grid grid-cols-12 items-center gap-3">
                    {data.innovationSteps.map((step, idx) => {
                      const stepIcons = [Sparkles, GraduationCap, BookOpen];
                      const stepColors = ['#0284C7', '#7C3AED', '#059669'];
                      const StepIcon = stepIcons[idx] || Sparkles;
                      return (
                        <div key={idx} className="col-span-3 flex items-center gap-2">
                          <div className="flex flex-1 items-center gap-3 rounded-2xl border border-[#BFDBFE] bg-white px-4 py-3.5 shadow-sm">
                            <span
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                              style={{ backgroundColor: stepColors[idx] }}
                            >
                              <StepIcon className="h-5 w-5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <InlineEditable
                                tag="p"
                                editable={!isCapturing}
                                value={step.title}
                                onChange={(v) => {
                                  const next = [...data.innovationSteps];
                                  next[idx] = { ...next[idx], title: v };
                                  updateField('innovationSteps', next);
                                }}
                                className="text-[16px] leading-tight font-black text-[#0B234A]"
                              />
                              <InlineEditable
                                tag="p"
                                editable={!isCapturing}
                                value={step.desc}
                                onChange={(v) => {
                                  const next = [...data.innovationSteps];
                                  next[idx] = { ...next[idx], desc: v };
                                  updateField('innovationSteps', next);
                                }}
                                className="mt-0.5 text-[12px] leading-tight text-[#475569]"
                              />
                            </div>
                          </div>
                          <span className="text-[22px] font-black text-[#0E4FA8]">
                            {idx < 2 ? '+' : '→'}
                          </span>
                        </div>
                      );
                    })}

                    <div
                      className="col-span-3 flex h-full items-center justify-center rounded-2xl px-4 py-3.5 text-center shadow-md"
                      style={{ background: theme.ribbonBg, color: theme.ribbonText }}
                    >
                      <InlineEditable
                        tag="p"
                        editable={!isCapturing}
                        value={data.innovationResult}
                        onChange={(v) => updateField('innovationResult', v)}
                        className="text-[16px] leading-snug font-black"
                      />
                    </div>
                  </div>
                </div>

                {/* 5. 4 Ô DƯỚI CÙNG: KHÁCH HÀNG · MÔ HÌNH KINH DOANH · TÁC ĐỘNG XÃ HỘI · ĐỘI NGŨ */}
                <div className="grid grid-cols-12 gap-4 px-8 pt-6 pb-6">
                  {/* Card 1: Khách hàng */}
                  <div className="col-span-3 flex flex-col rounded-2xl border border-[#BFDBFE] bg-white/95 p-4 shadow-sm">
                    <InlineEditable
                      tag="h3"
                      editable={!isCapturing}
                      value={data.customerTitle}
                      onChange={(v) => updateField('customerTitle', v)}
                      className="border-b border-[#E2E8F0] pb-2 text-[17px] font-black text-[#0B234A]"
                    />
                    <InlineEditable
                      tag="p"
                      editable={!isCapturing}
                      value={data.customerText}
                      onChange={(v) => updateField('customerText', v)}
                      className="mt-3 text-[13.5px] leading-relaxed font-medium text-[#1E293B]"
                    />
                  </div>

                  {/* Card 2: Mô hình kinh doanh */}
                  <div className="col-span-3 flex flex-col rounded-2xl border border-[#BFDBFE] bg-white/95 p-4 shadow-sm">
                    <InlineEditable
                      tag="h3"
                      editable={!isCapturing}
                      value={data.businessTitle}
                      onChange={(v) => updateField('businessTitle', v)}
                      className="border-b border-[#E2E8F0] pb-2 text-[17px] font-black text-[#0B234A]"
                    />
                    <ul className="mt-2.5 space-y-1.5 text-[12.5px] leading-snug font-semibold text-[#1E293B]">
                      {data.businessLines.map((line, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="mt-0.5 text-[#0E4FA8]">▸</span>
                          <InlineEditable
                            tag="span"
                            editable={!isCapturing}
                            value={line}
                            onChange={(v) => {
                              const next = [...data.businessLines];
                              next[idx] = v;
                              updateField('businessLines', next);
                            }}
                            className="flex-1"
                          />
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Card 3: Tác động xã hội */}
                  <div className="col-span-3 flex flex-col rounded-2xl border border-[#A7F3D0] bg-white/95 p-4 shadow-sm">
                    <InlineEditable
                      tag="h3"
                      editable={!isCapturing}
                      value={data.impactTitle}
                      onChange={(v) => updateField('impactTitle', v)}
                      className="border-b border-[#E2E8F0] pb-2 text-[17px] font-black text-[#065F46]"
                    />
                    <ul className="mt-2.5 space-y-2 text-[12.5px] leading-snug font-medium text-[#1E293B]">
                      {data.impactLines.map((line, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="mt-0.5 text-emerald-600">▸</span>
                          <InlineEditable
                            tag="span"
                            editable={!isCapturing}
                            value={line}
                            onChange={(v) => {
                              const next = [...data.impactLines];
                              next[idx] = v;
                              updateField('impactLines', next);
                            }}
                            className="flex-1"
                          />
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Card 4: Đội ngũ */}
                  <div className="col-span-3 flex flex-col rounded-2xl border border-[#BFDBFE] bg-white/95 p-4 shadow-sm">
                    <InlineEditable
                      tag="h3"
                      editable={!isCapturing}
                      value={data.teamTitle}
                      onChange={(v) => updateField('teamTitle', v)}
                      className="border-b border-[#E2E8F0] pb-2 text-[17px] font-black text-[#0B234A]"
                    />
                    <InlineEditable
                      tag="p"
                      editable={!isCapturing}
                      value={data.mentorLine}
                      onChange={(v) => updateField('mentorLine', v)}
                      className="mt-2 text-[12.5px] font-extrabold text-[#0B234A]"
                    />
                    <ul className="mt-1.5 space-y-1 text-[11.5px] leading-tight">
                      {data.members.map((m, idx) => (
                        <li key={idx} className="flex items-baseline gap-1 text-[#1E293B]">
                          <span className="text-[#0E4FA8]">▸</span>
                          <InlineEditable
                            tag="span"
                            editable={!isCapturing}
                            value={m.name}
                            onChange={(v) => {
                              const next = [...data.members];
                              next[idx] = { ...next[idx], name: v };
                              updateField('members', next);
                            }}
                            className="font-bold"
                          />
                          <span className="font-semibold text-[#0284C7]">
                            (
                            <InlineEditable
                              tag="span"
                              editable={!isCapturing}
                              value={m.badge}
                              onChange={(v) => {
                                const next = [...data.members];
                                next[idx] = { ...next[idx], badge: v };
                                updateField('members', next);
                              }}
                            />
                            )
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 6. OPTIONAL QR CODE & MANDATORY AI DISCLOSURE FOOTER */}
                {data.showQrAndAiBar && (
                  <div
                    className="flex items-center justify-between gap-6 border-t-4 border-[#F59E0B] px-8 py-4 text-white"
                    style={{ backgroundColor: theme.footerBg }}
                  >
                    <div className="min-w-0 flex-1">
                      <InlineEditable
                        tag="p"
                        darkSurface
                        editable={!isCapturing}
                        value={data.aiDisclosure}
                        onChange={(v) => updateField('aiDisclosure', v)}
                        className="text-[11.5px] leading-relaxed text-[#E2E8F0]"
                      />
                    </div>
                    <div className="flex shrink-0 items-center gap-3.5 border-l border-white/20 pl-5">
                      <div className="text-right">
                        <p className="text-[12px] font-black tracking-wide text-[#FDE047]">
                          DÙNG THỬ NGAY
                        </p>
                        <InlineEditable
                          tag="p"
                          darkSurface
                          editable={!isCapturing}
                          value={data.qrCaption}
                          onChange={(v) => updateField('qrCaption', v)}
                          className="mt-0.5 text-[11px] text-[#E2E8F0]"
                        />
                        <p className="mt-0.5 font-mono text-[10.5px] text-[#7DD3FC]">
                          {data.qrUrl.replace(/^https?:\/\//, '')}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white p-1.5 shadow">
                        {qrSrc ? (
                          <img
                            src={qrSrc}
                            alt="Mã QR truy cập PHY-ENGLISH"
                            className="h-[82px] w-[82px] object-contain"
                          />
                        ) : (
                          <div className="h-[82px] w-[82px] bg-slate-100" />
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          )}
        </div>
      </div>
    </div>
  );
}

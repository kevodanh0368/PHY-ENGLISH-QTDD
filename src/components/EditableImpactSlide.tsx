import { useCallback, useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Download,
  HeartHandshake,
  ImagePlus,
  Leaf,
  Loader2,
  Maximize2,
  Minimize2,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PencilLine,
  Presentation,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import defaultImpactArt from '../assets/images/ppt_slide_impact_model_1797594804189.jpg';
import { getAuthBearerHeaders } from '../lib/proposalDownload';

export type ImpactSlideTheme = 'emerald-academic' | 'navy-keynote' | 'ocean-clean';

export interface ImpactMetricItem {
  value: string;
  label: string;
  sub: string;
}

export interface ImpactPillarItem {
  num: string;
  category: string;
  title: string;
  points: string[];
}

export interface EditableImpactSlideData {
  theme: ImpactSlideTheme;
  eyebrow: string;
  title: string;
  subtitle: string;
  brandTag: string;
  fieldTag: string;
  metrics: ImpactMetricItem[];
  pillars: ImpactPillarItem[];
  visualCaption: string;
  visualImageDataUrl: string | null;
  measureLabel: string;
  measureTitle: string;
  measureItems: string[];
  visionBanner: string;
  footerLeft: string;
  footerRight: string;
}

const STORAGE_KEY = 'phy_english_editable_impact_slide_v1';

export const DEFAULT_IMPACT_SLIDE: EditableImpactSlideData = {
  theme: 'emerald-academic',
  eyebrow: 'PHẦN 06 · TÁC ĐỘNG XÃ HỘI, KINH TẾ, MÔI TRƯỜNG & PHÁT TRIỂN BỀN VỮNG',
  title: 'TÁC ĐỘNG XÃ HỘI BỀN VỮNG: LAN TỎA VẬT LÍ SONG NGỮ ĐẾN MỌI LỚP HỌC',
  subtitle:
    'Lĩnh vực Kinh doanh tạo tác động xã hội — giúp giáo viên tự tin đứng lớp, học sinh công lập tiếp cận khoa học bằng tiếng Anh và đồng hành cùng giáo viên vùng khó khăn.',
  brandTag: 'PHY-ENGLISH · SV_STARTUP IX',
  fieldTag: 'Kinh doanh tạo tác động xã hội · Đề án 2371',
  metrics: [
    {
      value: '10 suất Pro',
      label: 'Tài trợ GV vùng khó khăn',
      sub: 'Miễn phí 100% cho GV vùng khó của thành phố (~1.200 HS hưởng lợi)',
    },
    {
      value: '~120 HS/năm',
      label: 'Tác động từ mỗi thầy cô',
      sub: '3 lớp công lập × 40 HS tiếp cận Vật lí song ngữ, không tăng học phí',
    },
    {
      value: '70–80%',
      label: 'Chi phí thầy cô tiết kiệm',
      sub: 'So với thuê gia sư 1-1 · Gói PRO 249k/năm · B2B 50k/TK/tháng',
    },
    {
      value: '50.000đ / 30p',
      label: 'Học bổng HS–SV trợ giảng',
      sub: '≈ 100k/giờ làm online trong sạch + chứng nhận hoạt động cộng đồng',
    },
  ],
  pillars: [
    {
      num: '01',
      category: 'XÃ HỘI & CÔNG BẰNG GIÁO DỤC',
      title: 'Thu hẹp khoảng cách song ngữ & Gắn kết thầy – trò',
      points: [
        'Tài trợ 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố, đưa Vật lí song ngữ tới ~1.200 học sinh.',
        'Mỗi giáo viên công lập tự tin đứng lớp giúp ~120 học sinh/năm tiếp cận khoa học bằng tiếng Anh ngay tại trường mình.',
        'Mô hình Trợ giảng ngược nuôi dưỡng sự thấu hiểu và gắn kết hai chiều giữa thầy cô và học sinh THPT.',
      ],
    },
    {
      num: '02',
      category: 'KINH TẾ & PHÁT TRIỂN BỀN VỮNG',
      title: 'Tự chủ tài chính & Tạo công việc tri thức cho giới trẻ',
      points: [
        'Tự hòa vốn từ Tháng 6 (5 trường B2B + 24 PRO + 6 PRO+); doanh thu dự kiến Năm 1 đạt 68,3 triệu đồng, tái đầu tư mở rộng Hóa – Sinh.',
        'Trả thù lao minh bạch 50.000đ/buổi Zoom 30p + thưởng rà giáo án, kết nối ≥ 30 học sinh – sinh viên giỏi ngoại ngữ.',
        'Giữ trần 40 buổi Zoom/tháng (5 HS × tối đa 2 buổi/tuần) để bảo đảm việc học và dành dư công suất cho vùng khó.',
      ],
    },
    {
      num: '03',
      category: 'MÔI TRƯỜNG & SỐ HÓA XANH',
      title: 'Giảm in ấn giấy nháp & Hạn chế phát thải CO₂',
      points: [
        'Số hóa trọn bộ Giáo án song ngữ 2 cột, Kho bài giảng 3 lớp, Sổ tay lỗi sai và Phiếu tiến bộ PDF ngay trên web.',
        'Giảm đáng kể lượng giấy in/photo giáo án nháp và tài liệu tập giảng mỗi học kỳ cho tổ bộ môn Vật lí.',
        'Tập giảng 1-1 hoàn toàn trực tuyến qua Zoom, giảm di chuyển ra trung tâm, tiết kiệm xăng xe và khí thải CO₂.',
      ],
    },
  ],
  visualCaption: 'Mô hình tự chủ tài chính gắn kết tài trợ 10 suất Pro vùng khó khăn',
  visualImageDataUrl: null,
  measureLabel: 'ĐO LƯỜNG MINH BẠCH TRÊN ỨNG DỤNG',
  measureTitle: '5 chỉ số kiểm chứng tác động thực tế',
  measureItems: [
    'Thời gian soạn giáo án song ngữ rút ngắn trước & sau khi dùng web.',
    'Số giáo án và phiếu tiến bộ đã số hóa (quy đổi lượng giấy in tiết kiệm).',
    'Số buổi Zoom 1-1 hoàn thành thực tế & số lượt học sinh trợ giảng tham gia.',
    'Số giáo viên vùng khó khăn nhận 10 suất Pro tài trợ và duy trì đứng lớp.',
    'Điểm tự tin đứng lớp song ngữ do chính giáo viên tự chấm (thang 1–10).',
  ],
  visionBanner:
    'Tầm nhìn: Phát triển thành “Trung tâm Trợ giảng trẻ kết hợp Nền tảng AI” mở rộng sang Hóa – Sinh và kết nối CLB sinh viên Sư phạm – KHTN – Ngoại ngữ.',
  footerLeft: 'Trường THPT Quang Trung – Đống Đa, Hà Nội · GVHD: ThS. Nguyễn Thị Huệ',
  footerRight: 'phy-english-1.ai.studio · Slide Tác động xã hội',
};

const THEME_CONFIG: Record<
  ImpactSlideTheme,
  {
    name: string;
    swatch: string;
    canvasBg: string;
    headerBg: string;
    headerText: string;
    eyebrowColor: string;
    accentBar: string;
    cardBg: string;
    cardBorder: string;
    cardTitle: string;
    cardBody: string;
    metricBg: string;
    metricBorder: string;
    metricValue: string;
    metricLabel: string;
    metricSub: string;
    numBg: string;
    numText: string;
    catColor: string;
    measureBg: string;
    measureText: string;
    measureMuted: string;
    footerBg: string;
    footerText: string;
    isDark: boolean;
  }
> = {
  'emerald-academic': {
    name: 'Xanh bền vững',
    swatch: '#064E3B',
    canvasBg: '#F4F8F6',
    headerBg: '#0B253A',
    headerText: '#FFFFFF',
    eyebrowColor: '#6EE7B7',
    accentBar: '#10B981',
    cardBg: '#FFFFFF',
    cardBorder: '#D2E4DC',
    cardTitle: '#0B253A',
    cardBody: '#334155',
    metricBg: '#FFFFFF',
    metricBorder: '#C7E2D6',
    metricValue: '#047857',
    metricLabel: '#0B253A',
    metricSub: '#475569',
    numBg: '#047857',
    numText: '#FFFFFF',
    catColor: '#047857',
    measureBg: '#0B253A',
    measureText: '#FFFFFF',
    measureMuted: '#CBD5E1',
    footerBg: '#E4EFEA',
    footerText: '#1E293B',
    isDark: false,
  },
  'navy-keynote': {
    name: 'Navy sân khấu',
    swatch: '#0A1628',
    canvasBg: '#0A1628',
    headerBg: '#0D213F',
    headerText: '#FFFFFF',
    eyebrowColor: '#FCD34D',
    accentBar: '#F59E0B',
    cardBg: '#112240',
    cardBorder: '#233F66',
    cardTitle: '#FFFFFF',
    cardBody: '#CBD5E1',
    metricBg: '#112240',
    metricBorder: '#284B7A',
    metricValue: '#6EE7B7',
    metricLabel: '#FFFFFF',
    metricSub: '#94A3B8',
    numBg: '#F59E0B',
    numText: '#0B1F3A',
    catColor: '#7DD3FC',
    measureBg: '#132B4C',
    measureText: '#FFFFFF',
    measureMuted: '#CBD5E1',
    footerBg: '#07101E',
    footerText: '#94A3B8',
    isDark: true,
  },
  'ocean-clean': {
    name: 'Sáng học thuật',
    swatch: '#F8FAFC',
    canvasBg: '#F4F7FB',
    headerBg: '#0C4A6E',
    headerText: '#FFFFFF',
    eyebrowColor: '#BAE6FD',
    accentBar: '#38BDF8',
    cardBg: '#FFFFFF',
    cardBorder: '#CBE3F6',
    cardTitle: '#0C4A6E',
    cardBody: '#334155',
    metricBg: '#FFFFFF',
    metricBorder: '#BAE6FD',
    metricValue: '#0369A1',
    metricLabel: '#0C4A6E',
    metricSub: '#475569',
    numBg: '#0284C7',
    numText: '#FFFFFF',
    catColor: '#0369A1',
    measureBg: '#0C4A6E',
    measureText: '#FFFFFF',
    measureMuted: '#E0F2FE',
    footerBg: '#E2EFFA',
    footerText: '#0C4A6E',
    isDark: false,
  },
};

function loadSavedImpactSlide(): EditableImpactSlideData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_IMPACT_SLIDE;
    const parsed = JSON.parse(raw) as Partial<EditableImpactSlideData>;
    return {
      ...DEFAULT_IMPACT_SLIDE,
      ...parsed,
      metrics:
        Array.isArray(parsed.metrics) && parsed.metrics.length === 4
          ? parsed.metrics
          : DEFAULT_IMPACT_SLIDE.metrics,
      pillars:
        Array.isArray(parsed.pillars) && parsed.pillars.length === 3
          ? parsed.pillars
          : DEFAULT_IMPACT_SLIDE.pillars,
      measureItems:
        Array.isArray(parsed.measureItems) && parsed.measureItems.length >= 3
          ? parsed.measureItems
          : DEFAULT_IMPACT_SLIDE.measureItems,
    };
  } catch {
    return DEFAULT_IMPACT_SLIDE;
  }
}

interface InlineEditProps {
  value: string;
  onChange: (next: string) => void;
  editable: boolean;
  className?: string;
  tag?: 'span' | 'p' | 'h1' | 'h2' | 'h3';
  darkSurface?: boolean;
}

function InlineEdit({
  value,
  onChange,
  editable,
  className = '',
  tag = 'span',
  darkSurface = false,
}: InlineEditProps) {
  const ref = useRef<HTMLElement | null>(null);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (ref.current && !focusedRef.current && ref.current.innerText !== value) {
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
        focusedRef.current = true;
      }}
      onBlur={(e) => {
        focusedRef.current = false;
        const next = e.currentTarget.innerText.replace(/\r/g, '').trim();
        if (next !== value) onChange(next);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') e.currentTarget.blur();
      }}
      className={`${className} ${
        editable
          ? darkSurface
            ? 'cursor-text rounded px-0.5 transition-shadow hover:outline-1 hover:outline-dashed hover:outline-emerald-300/80 focus:bg-white/10 focus:outline-2 focus:outline-solid focus:outline-emerald-300'
            : 'cursor-text rounded px-0.5 transition-shadow hover:outline-1 hover:outline-dashed hover:outline-emerald-600/75 focus:bg-emerald-50 focus:outline-2 focus:outline-solid focus:outline-emerald-600'
          : ''
      }`}
    >
      {value}
    </Tag>
  );
}

interface EditableImpactSlideProps {
  compact?: boolean;
  onStatus?: (msg: string) => void;
  onError?: (msg: string) => void;
}

export function EditableImpactSlide({
  compact = false,
  onStatus,
  onError,
}: EditableImpactSlideProps) {
  const [data, setData] = useState<EditableImpactSlideData>(() => loadSavedImpactSlide());
  const [sidebarOpen, setSidebarOpen] = useState(!compact);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [exportingPptx, setExportingPptx] = useState(false);
  const [localStatus, setLocalStatus] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const slideRef = useRef<HTMLDivElement>(null);
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ ...data, visualImageDataUrl: null })
        );
      } catch {
        // ignore quota errors
      }
    }
  }, [data]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const notifyStatus = useCallback(
    (msg: string) => {
      setLocalError(null);
      setLocalStatus(msg);
      onStatus?.(msg);
    },
    [onStatus]
  );

  const notifyError = useCallback(
    (msg: string) => {
      setLocalStatus(null);
      setLocalError(msg);
      onError?.(msg);
    },
    [onError]
  );

  const updateField = <K extends keyof EditableImpactSlideData>(
    key: K,
    value: EditableImpactSlideData[K]
  ) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField('visualImageDataUrl', reader.result);
        notifyStatus('Đã cập nhật ảnh minh họa trên Slide Tác động xã hội.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleReset = () => {
    setData(DEFAULT_IMPACT_SLIDE);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setConfirmReset(false);
    notifyStatus('Đã khôi phục nội dung Slide Tác động xã hội chuẩn theo thuyết minh.');
  };

  const handleDownloadPng = async () => {
    if (!slideRef.current) return;
    setExportingPng(true);
    setLocalError(null);
    await new Promise((r) => window.setTimeout(r, 80));
    try {
      const dataUrl = await toPng(slideRef.current, {
        cacheBust: true,
        pixelRatio: 1.8,
        width: 1600,
        height: 900,
        backgroundColor: '#0B253A',
      });
      const link = document.createElement('a');
      link.download = 'Slide_Tac_Dong_Xa_Hoi_PHY_ENGLISH_16x9_FullHD.png';
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      notifyStatus('Đã tải xong ảnh Slide Tác động xã hội 16:9 siêu nét (.png)!');
    } catch (err) {
      notifyError(
        err instanceof Error
          ? `Không thể xuất ảnh PNG (${err.message}). Hãy thử nút Tải PowerPoint (.pptx).`
          : 'Không thể xuất ảnh PNG lúc này.'
      );
    } finally {
      setExportingPng(false);
    }
  };

  const handleDownloadPptx = async () => {
    setExportingPptx(true);
    setLocalError(null);
    notifyStatus('Đang tạo file PowerPoint Slide Tác động xã hội 16:9 chỉnh sửa được (.pptx)...');
    try {
      const headers = await getAuthBearerHeaders('Slide Tác động xã hội PowerPoint (.pptx)');
      const res = await fetch('/api/export/impact-slide-pptx', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        let msg = 'Không thể tạo file PowerPoint Slide Tác động xã hội.';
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
        link.download = 'Slide_Tac_Dong_Xa_Hoi_Sua_Duoc_16x9_PHY_ENGLISH.pptx';
        document.body.appendChild(link);
        link.click();
        link.remove();
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
      }
      notifyStatus(
        'Đã tải xong Slide Tác động xã hội PowerPoint 16:9 (.pptx) — mở bằng PowerPoint để sửa từng khung chữ & ghép thẳng vào bài thuyết trình!'
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Không thể tải file PowerPoint.');
    } finally {
      setExportingPptx(false);
    }
  };

  const [stageWidth, setStageWidth] = useState(1120);
  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setStageWidth(Math.max(540, entry.contentRect.width - 36));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [sidebarOpen]);

  const theme = THEME_CONFIG[data.theme] || THEME_CONFIG['emerald-academic'];
  const visualSrc = data.visualImageDataUrl || defaultImpactArt;
  const pillarIcons = [HeartHandshake, TrendingUp, Leaf];

  const previewScale = Math.min(1, stageWidth / 1600);
  const previewOuterW = Math.round(1600 * previewScale);
  const previewNegMargin = Math.round(-900 * (1 - previewScale));

  const renderSlideCanvas = (editable: boolean) => (
    <div
      ref={editable ? slideRef : undefined}
      className="relative flex flex-col overflow-hidden select-none"
      style={{
        width: '1600px',
        height: '900px',
        backgroundColor: theme.canvasBg,
        fontFamily: "'Plus Jakarta Sans', 'Manrope', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* 1. TOP HEADER BAR */}
      <div
        className="relative flex items-center justify-between gap-6 px-12 py-6"
        style={{
          backgroundColor: theme.headerBg,
          borderBottom: `6px solid ${theme.accentBar}`,
        }}
      >
        <div className="min-w-0 flex-1">
          <div style={{ color: theme.eyebrowColor }}>
            <InlineEdit
              tag="p"
              editable={editable}
              darkSurface
              value={data.eyebrow}
              onChange={(v) => updateField('eyebrow', v)}
              className="text-[13px] font-bold tracking-[0.14em]"
            />
          </div>
          <div className="mt-1.5" style={{ color: theme.headerText }}>
            <InlineEdit
              tag="h1"
              editable={editable}
              darkSurface
              value={data.title}
              onChange={(v) => updateField('title', v)}
              className="text-[28px] leading-[1.2] font-extrabold tracking-tight"
            />
          </div>
          <div className="mt-1.5 text-[14.5px] leading-snug text-slate-200/95">
            <InlineEdit
              tag="p"
              editable={editable}
              darkSurface
              value={data.subtitle}
              onChange={(v) => updateField('subtitle', v)}
            />
          </div>
        </div>

        <div className="w-[330px] shrink-0 rounded-xl border border-white/15 bg-white/8 px-5 py-3.5 text-right">
          <div style={{ color: theme.eyebrowColor }}>
            <InlineEdit
              tag="p"
              editable={editable}
              darkSurface
              value={data.brandTag}
              onChange={(v) => updateField('brandTag', v)}
              className="text-[13px] font-extrabold tracking-wider"
            />
          </div>
          <div className="mt-1 text-[13.5px] font-medium text-white/95">
            <InlineEdit
              tag="p"
              editable={editable}
              darkSurface
              value={data.fieldTag}
              onChange={(v) => updateField('fieldTag', v)}
            />
          </div>
        </div>
      </div>

      {/* 2. KPI IMPACT STRIP (4 tabular-numeral cards) */}
      <div className="grid grid-cols-4 gap-4 px-12 pt-5">
        {data.metrics.map((m, idx) => (
          <div
            key={idx}
            className="rounded-xl px-5 py-3.5"
            style={{
              backgroundColor: theme.metricBg,
              border: `1.5px solid ${theme.metricBorder}`,
            }}
          >
            <div
              className="font-mono text-[27px] leading-none font-extrabold tracking-tight tabular-nums"
              style={{ color: theme.metricValue }}
            >
              <InlineEdit
                editable={editable}
                darkSurface={theme.isDark}
                value={m.value}
                onChange={(v) => {
                  const next = [...data.metrics];
                  next[idx] = { ...next[idx], value: v };
                  updateField('metrics', next);
                }}
              />
            </div>
            <div
              className="mt-1.5 text-[14px] font-bold"
              style={{ color: theme.metricLabel }}
            >
              <InlineEdit
                editable={editable}
                darkSurface={theme.isDark}
                value={m.label}
                onChange={(v) => {
                  const next = [...data.metrics];
                  next[idx] = { ...next[idx], label: v };
                  updateField('metrics', next);
                }}
              />
            </div>
            <div
              className="mt-1 text-[12px] leading-snug"
              style={{ color: theme.metricSub }}
            >
              <InlineEdit
                editable={editable}
                darkSurface={theme.isDark}
                value={m.sub}
                onChange={(v) => {
                  const next = [...data.metrics];
                  next[idx] = { ...next[idx], sub: v };
                  updateField('metrics', next);
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* 3. MAIN CONTENT: LEFT 3 IMPACT PILLARS + RIGHT PROOF & VISUAL */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-5 px-12 pt-4 pb-4">
        {/* Left 8 cols: 3 Impact Pillars */}
        <div className="col-span-8 grid grid-cols-3 gap-4">
          {data.pillars.map((pillar, idx) => {
            const Icon = pillarIcons[idx] || HeartHandshake;
            return (
              <div
                key={idx}
                className="flex flex-col rounded-xl p-5"
                style={{
                  backgroundColor: theme.cardBg,
                  border: `1.5px solid ${theme.cardBorder}`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="inline-flex h-8 w-10 items-center justify-center rounded-lg font-mono text-[14px] font-extrabold tabular-nums"
                      style={{ backgroundColor: theme.numBg, color: theme.numText }}
                    >
                      <InlineEdit
                        editable={editable}
                        darkSurface={!theme.isDark}
                        value={pillar.num}
                        onChange={(v) => {
                          const next = [...data.pillars];
                          next[idx] = { ...next[idx], num: v };
                          updateField('pillars', next);
                        }}
                      />
                    </span>
                    <span
                      className="text-[11px] font-extrabold tracking-wide"
                      style={{ color: theme.catColor }}
                    >
                      <InlineEdit
                        editable={editable}
                        darkSurface={theme.isDark}
                        value={pillar.category}
                        onChange={(v) => {
                          const next = [...data.pillars];
                          next[idx] = { ...next[idx], category: v };
                          updateField('pillars', next);
                        }}
                      />
                    </span>
                  </div>
                  <Icon
                    className="h-5 w-5 shrink-0 opacity-75"
                    style={{ color: theme.catColor }}
                  />
                </div>

                <div
                  className="mt-3 text-[16.5px] leading-snug font-extrabold"
                  style={{ color: theme.cardTitle }}
                >
                  <InlineEdit
                    tag="h3"
                    editable={editable}
                    darkSurface={theme.isDark}
                    value={pillar.title}
                    onChange={(v) => {
                      const next = [...data.pillars];
                      next[idx] = { ...next[idx], title: v };
                      updateField('pillars', next);
                    }}
                  />
                </div>

                <ul
                  className="mt-3 flex-1 space-y-2.5 text-[13px] leading-[1.48]"
                  style={{ color: theme.cardBody }}
                >
                  {pillar.points.map((pt, pIdx) => (
                    <li key={pIdx} className="flex items-start gap-2">
                      <span
                        className="mt-0.5 font-bold"
                        style={{ color: theme.catColor }}
                        aria-hidden="true"
                      >
                        ▸
                      </span>
                      <InlineEdit
                        editable={editable}
                        darkSurface={theme.isDark}
                        value={pt}
                        onChange={(v) => {
                          const next = [...data.pillars];
                          const nextPts = [...next[idx].points];
                          nextPts[pIdx] = v;
                          next[idx] = { ...next[idx], points: nextPts };
                          updateField('pillars', next);
                        }}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Right 4 cols: Visual + On-App Impact Measurement */}
        <div className="col-span-4 flex flex-col gap-3.5">
          {/* Top Visual Frame */}
          <div
            className="overflow-hidden rounded-xl"
            style={{
              backgroundColor: theme.cardBg,
              border: `1.5px solid ${theme.cardBorder}`,
            }}
          >
            <div className="relative h-[168px] w-full overflow-hidden bg-slate-900">
              <img
                src={visualSrc}
                alt="Minh họa tác động xã hội và tài trợ 10 suất Pro vùng khó khăn PHY-ENGLISH"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              {editable && (
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs transition-colors hover:bg-slate-900"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Đổi ảnh</span>
                </button>
              )}
            </div>
            <div
              className="px-3.5 py-2 text-center text-[12px] font-semibold"
              style={{
                backgroundColor: theme.isDark ? '#0D1E38' : '#EBF3F0',
                color: theme.isDark ? '#CBD5E1' : '#1E293B',
              }}
            >
              <InlineEdit
                editable={editable}
                darkSurface={theme.isDark}
                value={data.visualCaption}
                onChange={(v) => updateField('visualCaption', v)}
              />
            </div>
          </div>

          {/* Bottom Measurement Card */}
          <div
            className="flex flex-1 flex-col justify-between rounded-xl p-4"
            style={{
              backgroundColor: theme.measureBg,
              color: theme.measureText,
              border: `1.5px solid ${theme.accentBar}66`,
            }}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-extrabold tracking-[0.12em]"
                  style={{ color: theme.eyebrowColor }}
                >
                  <InlineEdit
                    editable={editable}
                    darkSurface
                    value={data.measureLabel}
                    onChange={(v) => updateField('measureLabel', v)}
                  />
                </span>
                <BarChart3
                  className="h-4 w-4 shrink-0"
                  style={{ color: theme.eyebrowColor }}
                />
              </div>

              <div className="mt-1 text-[15.5px] font-extrabold text-white">
                <InlineEdit
                  tag="h3"
                  editable={editable}
                  darkSurface
                  value={data.measureTitle}
                  onChange={(v) => updateField('measureTitle', v)}
                />
              </div>

              <ul
                className="mt-2.5 space-y-1.5 text-[12.2px] leading-[1.38]"
                style={{ color: theme.measureMuted }}
              >
                {data.measureItems.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span
                      className="font-mono font-bold tabular-nums"
                      style={{ color: theme.eyebrowColor }}
                    >
                      {idx + 1}.
                    </span>
                    <InlineEdit
                      editable={editable}
                      darkSurface
                      value={item}
                      onChange={(v) => {
                        const next = [...data.measureItems];
                        next[idx] = v;
                        updateField('measureItems', next);
                      }}
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="mt-3 rounded-lg px-3 py-2 text-[11.5px] leading-snug font-semibold"
              style={{
                backgroundColor: 'rgba(255,255,255,0.08)',
                border: `1px solid ${theme.accentBar}88`,
                color: theme.eyebrowColor,
              }}
            >
              <InlineEdit
                editable={editable}
                darkSurface
                value={data.visionBanner}
                onChange={(v) => updateField('visionBanner', v)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4. FOOTER BAR */}
      <div
        className="flex items-center justify-between px-12 py-3 text-[13px] font-semibold"
        style={{ backgroundColor: theme.footerBg, color: theme.footerText }}
      >
        <InlineEdit
          editable={editable}
          darkSurface={theme.isDark}
          value={data.footerLeft}
          onChange={(v) => updateField('footerLeft', v)}
        />
        <InlineEdit
          editable={editable}
          darkSurface={theme.isDark}
          value={data.footerRight}
          onChange={(v) => updateField('footerRight', v)}
        />
      </div>
    </div>
  );

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#0A1424] shadow-2xl">
      <input
        ref={imgInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
      />

      {/* Top Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 bg-[#0E1E36] px-4 py-2.5 text-white">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-slate-700"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <PanelLeftOpen className="h-3.5 w-3.5 text-emerald-300" />
            )}
            <span>{sidebarOpen ? 'Ẩn bảng sửa' : 'Mở bảng sửa'}</span>
          </button>

          <span className="hidden items-center gap-1.5 text-xs text-slate-300 lg:inline-flex">
            <PencilLine className="h-3.5 w-3.5 text-emerald-300" />
            <span>Slide Tác động xã hội 16:9 · Bấm trực tiếp vào bất kỳ chữ hoặc con số nào để sửa</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-slate-700"
          >
            <Maximize2 className="h-3.5 w-3.5 text-amber-300" />
            <span>Trình chiếu</span>
          </button>

          {confirmReset ? (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-950/80 px-2.5 py-1 text-xs">
              <span className="text-rose-200">Khôi phục?</span>
              <button
                type="button"
                onClick={handleReset}
                className="rounded bg-rose-500 px-2 py-0.5 font-bold text-white hover:bg-rose-400"
              >
                Đồng ý
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded bg-slate-700 px-2 py-0.5 text-slate-200"
              >
                Hủy
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Về mặc định</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadPptx}
            disabled={exportingPptx}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#F59E0B] px-3 py-1 text-xs font-bold text-[#0B1F44] whitespace-nowrap shrink-0 hover:bg-[#FBBF24] disabled:opacity-60"
          >
            {exportingPptx ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Presentation className="h-3.5 w-3.5" />
            )}
            <span>{exportingPptx ? 'Đang xuất...' : 'Tải PowerPoint sửa được (.pptx)'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={exportingPng}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1 text-xs font-bold text-[#05241A] whitespace-nowrap shrink-0 hover:bg-emerald-400 disabled:opacity-60"
          >
            {exportingPng ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>{exportingPng ? 'Đang xuất...' : 'Tải ảnh 16:9 (.png)'}</span>
          </button>
        </div>
      </div>

      {/* Feedback banners */}
      {localError && (
        <div className="flex items-center justify-center gap-2 bg-rose-950/90 px-4 py-2 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{localError}</span>
        </div>
      )}
      {localStatus && !localError && (
        <div className="flex items-center justify-center gap-2 bg-emerald-950/90 px-4 py-2 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{localStatus}</span>
        </div>
      )}

      {/* Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {sidebarOpen && (
          <aside className="max-h-[78vh] w-[330px] shrink-0 space-y-4 overflow-y-auto border-r border-slate-700 bg-[#0D1A2F] p-4 text-xs text-slate-100">
            {/* Theme Selector */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 font-semibold text-emerald-300">
                <Palette className="h-3.5 w-3.5" />
                <span>Phong cách màu Slide</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(THEME_CONFIG) as ImpactSlideTheme[]).map((tid) => (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => updateField('theme', tid)}
                    className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-[11px] font-semibold ${
                      data.theme === tid
                        ? 'border-emerald-400 bg-slate-800 text-white'
                        : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span
                      className="h-4 w-10 rounded border border-slate-500/40"
                      style={{ backgroundColor: THEME_CONFIG[tid].swatch }}
                    />
                    <span>{THEME_CONFIG[tid].name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Header texts */}
            <div className="space-y-2 rounded-xl border border-slate-700 bg-slate-900/60 p-3">
              <p className="font-semibold text-sky-300">Tiêu đề Slide</p>
              <input
                type="text"
                value={data.eyebrow}
                onChange={(e) => updateField('eyebrow', e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white"
              />
              <textarea
                rows={2}
                value={data.title}
                onChange={(e) => updateField('title', e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-bold text-white"
              />
              <textarea
                rows={2}
                value={data.subtitle}
                onChange={(e) => updateField('subtitle', e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-200"
              />
            </div>

            {/* 4 Key Metrics */}
            <div className="space-y-2">
              <p className="font-semibold text-emerald-300">4 Con số tác động nổi bật</p>
              {data.metrics.map((m, idx) => (
                <div
                  key={idx}
                  className="space-y-1.5 rounded-xl border border-slate-700 bg-slate-900/60 p-2.5"
                >
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={m.value}
                      onChange={(e) => {
                        const next = [...data.metrics];
                        next[idx] = { ...next[idx], value: e.target.value };
                        updateField('metrics', next);
                      }}
                      className="w-28 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono font-bold text-emerald-300"
                    />
                    <input
                      type="text"
                      value={m.label}
                      onChange={(e) => {
                        const next = [...data.metrics];
                        next[idx] = { ...next[idx], label: e.target.value };
                        updateField('metrics', next);
                      }}
                      className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-semibold text-white"
                    />
                  </div>
                  <input
                    type="text"
                    value={m.sub}
                    onChange={(e) => {
                      const next = [...data.metrics];
                      next[idx] = { ...next[idx], sub: e.target.value };
                      updateField('metrics', next);
                    }}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-300"
                  />
                </div>
              ))}
            </div>

            {/* 3 Pillars */}
            <div className="space-y-2.5">
              <p className="font-semibold text-amber-300">3 Trụ cột (Xã hội · Kinh tế · Môi trường)</p>
              {data.pillars.map((pl, idx) => (
                <div
                  key={idx}
                  className="space-y-1.5 rounded-xl border border-slate-700 bg-slate-900/60 p-3"
                >
                  <input
                    type="text"
                    value={pl.category}
                    onChange={(e) => {
                      const next = [...data.pillars];
                      next[idx] = { ...next[idx], category: e.target.value };
                      updateField('pillars', next);
                    }}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px] text-emerald-300"
                  />
                  <input
                    type="text"
                    value={pl.title}
                    onChange={(e) => {
                      const next = [...data.pillars];
                      next[idx] = { ...next[idx], title: e.target.value };
                      updateField('pillars', next);
                    }}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-semibold text-white"
                  />
                  {pl.points.map((pt, pIdx) => (
                    <textarea
                      key={pIdx}
                      rows={2}
                      value={pt}
                      onChange={(e) => {
                        const next = [...data.pillars];
                        const pts = [...next[idx].points];
                        pts[pIdx] = e.target.value;
                        next[idx] = { ...next[idx], points: pts };
                        updateField('pillars', next);
                      }}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                    />
                  ))}
                </div>
              ))}
            </div>

            {/* Visual & Measurement */}
            <div className="space-y-2 rounded-xl border border-slate-700 bg-slate-900/60 p-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-emerald-300">Ảnh &amp; Đo lường hiệu quả</span>
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                >
                  <ImagePlus className="h-3 w-3" /> Đổi ảnh
                </button>
              </div>
              <input
                type="text"
                value={data.visualCaption}
                onChange={(e) => updateField('visualCaption', e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
              />
              <input
                type="text"
                value={data.measureTitle}
                onChange={(e) => updateField('measureTitle', e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-semibold text-white"
              />
              {data.measureItems.map((it, idx) => (
                <input
                  key={idx}
                  type="text"
                  value={it}
                  onChange={(e) => {
                    const next = [...data.measureItems];
                    next[idx] = e.target.value;
                    updateField('measureItems', next);
                  }}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                />
              ))}
              <textarea
                rows={2}
                value={data.visionBanner}
                onChange={(e) => updateField('visionBanner', e.target.value)}
                className="w-full rounded border border-emerald-500/40 bg-slate-950 px-2 py-1 font-semibold text-emerald-300"
              />
            </div>
          </aside>
        )}

        {/* Right Live 16:9 Slide Stage */}
        <div ref={stageWrapRef} className="flex-1 overflow-auto bg-[#081221] p-4 sm:p-6">
          <div
            className="mx-auto transition-transform duration-200"
            style={{ width: `${previewOuterW}px` }}
          >
            <div
              style={{
                width: '1600px',
                transform: `scale(${previewScale})`,
                transformOrigin: 'top left',
                marginBottom: `${previewNegMargin}px`,
              }}
            >
              {renderSlideCanvas(true)}
            </div>
          </div>
        </div>
      </div>

      {/* True Fullscreen Stage Projection Overlay */}
      {isFullscreen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black p-3">
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="fixed top-4 right-4 z-[110] inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm hover:bg-white/25"
          >
            <Minimize2 className="h-4 w-4" />
            <span>Thoát trình chiếu (Esc)</span>
          </button>
          <div className="flex max-h-full max-w-full items-center justify-center overflow-hidden">
            <div
              style={{
                width: '1600px',
                height: '900px',
                transform: `scale(${Math.min(
                  (window.innerWidth - 24) / 1600,
                  (window.innerHeight - 24) / 900
                )})`,
                transformOrigin: 'center center',
              }}
            >
              {renderSlideCanvas(false)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

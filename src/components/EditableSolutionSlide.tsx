import { useCallback, useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  ImagePlus,
  Loader2,
  Maximize2,
  Mic,
  Minimize2,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PencilLine,
  Presentation,
  RotateCcw,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import defaultSolutionArt from '../assets/images/ppt_slide_bilingual_app_1797594800551.jpg';
import { getAuthBearerHeaders } from '../lib/proposalDownload';

export type SolutionSlideTheme = 'academic-light' | 'navy-keynote' | 'royal-blue';

export interface SolutionStepItem {
  num: string;
  tag: string;
  title: string;
  desc: string;
}

export interface SolutionPillarItem {
  role: string;
  detail: string;
}

export interface EditableSolutionSlideData {
  theme: SolutionSlideTheme;
  eyebrow: string;
  title: string;
  subtitle: string;
  brandTag: string;
  slogan: string;
  steps: SolutionStepItem[];
  visualCaption: string;
  visualImageDataUrl: string | null;
  diffLabel: string;
  diffTitle: string;
  pillars: SolutionPillarItem[];
  highlightMetric: string;
  footerLeft: string;
  footerRight: string;
}

const STORAGE_KEY = 'phy_english_editable_solution_slide_v1';

export const DEFAULT_SOLUTION_SLIDE: EditableSolutionSlideData = {
  theme: 'academic-light',
  eyebrow: 'PHẦN 02 · GIẢI PHÁP & SẢN PHẨM CỐT LÕI',
  title: 'GIẢI PHÁP PHY-ENGLISH: QUY TRÌNH LUYỆN GIẢNG 4 BƯỚC KHÉP KÍN',
  subtitle:
    'Tổ chức lại quy trình chuẩn bị & tập giảng Vật lí song ngữ ngay từ chính giáo án thầy cô sắp dạy — không cần mua thêm thiết bị.',
  brandTag: 'PHY-ENGLISH · SV_STARTUP IX',
  slogan: '“Luyện trước khi dạy – Tự tin khi đứng lớp”',
  steps: [
    {
      num: '01',
      tag: 'SOẠN & CHUẨN HÓA',
      title: 'Xưởng giáo án song ngữ 2 cột & Kho 3 lớp',
      desc: 'Tải file Word/PDF tiếng Việt để chuyển sang bảng song ngữ 2 cột giữ nguyên bố cục, bấm nghe từng câu 0 giây, xuất Word (.docx) và tách riêng 3 lớp kho bảo vệ bản quyền giáo viên.',
    },
    {
      num: '02',
      tag: 'TỰ LUYỆN 25–30 PHÚT',
      title: 'Phòng luyện phản xạ 5 khu & Mô phỏng theo bài',
      desc: 'Đọc công thức 2 lớp (chữ Hy Lạp, đơn vị SI), giọng đọc mẫu đã lọc kí hiệu IPA, AI chấm phát âm 5 tiêu chí cùng 5 mô phỏng mẫu & tự sinh đồ thị tương tác theo từng giáo án.',
    },
    {
      num: '03',
      tag: 'TRƯỚC GIỜ LÊN LỚP',
      title: 'Ôn cấp tốc 3–5–10 phút, Dịch SOS & Sổ lỗi sai',
      desc: 'Chế độ “Tôi sắp lên lớp” chỉ lọc 3–5 từ/câu hay vấp nhất để ôn giờ ra chơi; dịch nhanh chuẩn văn phong đứng lớp kèm IPA, kho câu SOS xử lí tình huống và xuất Phiếu tiến bộ PDF.',
    },
    {
      num: '04',
      tag: 'ĐỒNG HÀNH THỰC CHIẾN',
      title: 'Góc Trợ giảng ngược (Reverse Mentoring) Zoom 1-1',
      desc: 'Đặt lịch tập giảng thử 30 phút qua Zoom cùng 05 học sinh THPT (IELTS 7.0–8.0) để sửa phát âm và đóng vai học sinh hỏi đáp; thầy cô tự chọn chia sẻ Sổ lỗi sai trước buổi học.',
    },
  ],
  visualCaption: 'Giao diện web chạy thực tế · phy-english-1.ai.studio',
  visualImageDataUrl: null,
  diffLabel: 'ĐIỂM KHÁC BIỆT CỐT LÕI',
  diffTitle: 'Mô hình “Trợ giảng ngược – Reverse Mentoring”',
  pillars: [
    {
      role: 'AI hỗ trợ tự luyện 24/7',
      detail: 'Chuyển giáo án 2 cột, lọc sạch IPA, đọc đúng đơn vị SI và chấm phát âm 5 tiêu chí.',
    },
    {
      role: '05 HS IELTS 7.0–8.0 đồng hành',
      detail: 'Chỉ góp ý phát âm, ngữ điệu và đóng vai học sinh đặt câu hỏi bất ngờ qua Zoom 1-1.',
    },
    {
      role: 'Giáo viên làm chủ chuyên môn',
      detail: 'Hoàn toàn giữ quyền quyết định kiến thức Vật lí, phương pháp sư phạm và dữ liệu bài dạy.',
    },
  ],
  highlightMetric: 'Tiết kiệm 70–80% chi phí so với gia sư 1-1 · Trọn 01 bài chỉ 25–30 phút',
  footerLeft: 'Trường THPT Quang Trung – Đống Đa, Hà Nội · GVHD: ThS. Nguyễn Thị Huệ',
  footerRight: 'phy-english-1.ai.studio · Slide Giải pháp',
};

const THEME_CONFIG: Record<
  SolutionSlideTheme,
  {
    name: string;
    swatch: string;
    canvasBg: string;
    headerBg: string;
    headerText: string;
    eyebrowColor: string;
    cardBg: string;
    cardBorder: string;
    cardTitle: string;
    cardBody: string;
    stepNumBg: string;
    stepNumText: string;
    stepTagColor: string;
    diffBg: string;
    diffText: string;
    diffMuted: string;
    footerBg: string;
    footerText: string;
    isDark: boolean;
  }
> = {
  'academic-light': {
    name: 'Sáng học thuật',
    swatch: '#F8FAFC',
    canvasBg: '#F4F7FB',
    headerBg: '#0B1F3A',
    headerText: '#FFFFFF',
    eyebrowColor: '#FCD34D',
    cardBg: '#FFFFFF',
    cardBorder: '#D6E2F0',
    cardTitle: '#0B1F3A',
    cardBody: '#334155',
    stepNumBg: '#0E4D7A',
    stepNumText: '#FFFFFF',
    stepTagColor: '#B45309',
    diffBg: '#0B1F3A',
    diffText: '#FFFFFF',
    diffMuted: '#CBD5E1',
    footerBg: '#E6EEF8',
    footerText: '#334155',
    isDark: false,
  },
  'navy-keynote': {
    name: 'Navy sân khấu',
    swatch: '#0B1B34',
    canvasBg: 'linear-gradient(135deg, #09182F 0%, #102B52 55%, #081529 100%)',
    headerBg: '#071326',
    headerText: '#FFFFFF',
    eyebrowColor: '#FCD34D',
    cardBg: 'rgba(255,255,255,0.06)',
    cardBorder: 'rgba(148,163,184,0.24)',
    cardTitle: '#FFFFFF',
    cardBody: '#CBD5E1',
    stepNumBg: '#D9A441',
    stepNumText: '#09182F',
    stepTagColor: '#7DD3FC',
    diffBg: 'rgba(14,77,122,0.55)',
    diffText: '#FFFFFF',
    diffMuted: '#E2E8F0',
    footerBg: '#061122',
    footerText: '#94A3B8',
    isDark: true,
  },
  'royal-blue': {
    name: 'Xanh khoa học',
    swatch: '#1348A0',
    canvasBg: 'linear-gradient(180deg, #EAF4FF 0%, #F8FBFF 100%)',
    headerBg: 'linear-gradient(135deg, #0B2A6B 0%, #144CA8 100%)',
    headerText: '#FFFFFF',
    eyebrowColor: '#FDE047',
    cardBg: '#FFFFFF',
    cardBorder: '#BFDBFE',
    cardTitle: '#0B234A',
    cardBody: '#334155',
    stepNumBg: '#144CA8',
    stepNumText: '#FFFFFF',
    stepTagColor: '#0E4FA8',
    diffBg: '#0D2E6E',
    diffText: '#FFFFFF',
    diffMuted: '#DBEAFE',
    footerBg: '#DCEBFF',
    footerText: '#1E3A5F',
    isDark: false,
  },
};

function loadSavedSolutionSlide(): EditableSolutionSlideData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SOLUTION_SLIDE;
    const parsed = JSON.parse(raw) as Partial<EditableSolutionSlideData>;
    return {
      ...DEFAULT_SOLUTION_SLIDE,
      ...parsed,
      steps:
        Array.isArray(parsed.steps) && parsed.steps.length === 4
          ? parsed.steps
          : DEFAULT_SOLUTION_SLIDE.steps,
      pillars:
        Array.isArray(parsed.pillars) && parsed.pillars.length === 3
          ? parsed.pillars
          : DEFAULT_SOLUTION_SLIDE.pillars,
    };
  } catch {
    return DEFAULT_SOLUTION_SLIDE;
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
            ? 'cursor-text rounded px-0.5 transition-shadow hover:outline-1 hover:outline-dashed hover:outline-amber-300/80 focus:bg-white/10 focus:outline-2 focus:outline-solid focus:outline-amber-300'
            : 'cursor-text rounded px-0.5 transition-shadow hover:outline-1 hover:outline-dashed hover:outline-sky-500/75 focus:bg-sky-50 focus:outline-2 focus:outline-solid focus:outline-sky-600'
          : ''
      }`}
    >
      {value}
    </Tag>
  );
}

interface EditableSolutionSlideProps {
  compact?: boolean;
  onStatus?: (msg: string) => void;
  onError?: (msg: string) => void;
}

export function EditableSolutionSlide({
  compact = false,
  onStatus,
  onError,
}: EditableSolutionSlideProps) {
  const [data, setData] = useState<EditableSolutionSlideData>(() => loadSavedSolutionSlide());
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

  const updateField = <K extends keyof EditableSolutionSlideData>(
    key: K,
    value: EditableSolutionSlideData[K]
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
        notifyStatus('Đã cập nhật ảnh minh họa trên Slide Giải pháp.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleReset = () => {
    setData(DEFAULT_SOLUTION_SLIDE);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setConfirmReset(false);
    notifyStatus('Đã khôi phục nội dung Slide Giải pháp chuẩn theo thuyết minh.');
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
        backgroundColor: '#0B1F3A',
      });
      const link = document.createElement('a');
      link.download = 'Slide_Giai_Phap_PHY_ENGLISH_16x9_FullHD.png';
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      notifyStatus('Đã tải xong ảnh Slide Giải pháp 16:9 siêu nét (.png)!');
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
    notifyStatus('Đang tạo file PowerPoint Slide Giải pháp 16:9 chỉnh sửa được (.pptx)...');
    try {
      const headers = await getAuthBearerHeaders('Slide Giải pháp PowerPoint (.pptx)');
      const res = await fetch('/api/export/solution-slide-pptx', {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        let msg = 'Không thể tạo file PowerPoint Slide Giải pháp.';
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
        link.download = 'Slide_Giai_Phap_Sua_Duoc_16x9_PHY_ENGLISH.pptx';
        document.body.appendChild(link);
        link.click();
        link.remove();
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
      }
      notifyStatus(
        'Đã tải xong Slide Giải pháp PowerPoint 16:9 (.pptx) — mở bằng PowerPoint để sửa từng khung chữ & ghép thẳng vào bài thuyết trình!'
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Không thể tải file PowerPoint.');
    } finally {
      setExportingPptx(false);
    }
  };

  const t = THEME_CONFIG[data.theme] || THEME_CONFIG['academic-light'];
  const isCapturing = exportingPng || isFullscreen;
  const stepIcons = [FileText, Mic, Zap, Users];
  const pillarIcons = [Sparkles, GraduationCap, BookOpen];

  const renderSlideCanvas = (attachRef: boolean) => (
    <div
      ref={attachRef ? slideRef : undefined}
      className="relative flex h-[900px] w-[1600px] flex-col overflow-hidden shadow-2xl"
      style={{
        fontFamily: "'Be Vietnam Pro', sans-serif",
        background: t.canvasBg,
      }}
    >
      {/* TOP HEADER BAR (128px) */}
      <div
        className="relative flex shrink-0 items-center justify-between gap-6 border-b-[3px] border-[#D9A441] px-12 py-5"
        style={{ background: t.headerBg, color: t.headerText }}
      >
        <div className="min-w-0 flex-1">
          <InlineEdit
            tag="p"
            darkSurface
            editable={!isCapturing}
            value={data.eyebrow}
            onChange={(v) => updateField('eyebrow', v)}
            className="font-mono text-[13px] font-bold tracking-[0.18em] uppercase"
          />
          <InlineEdit
            tag="h1"
            darkSurface
            editable={!isCapturing}
            value={data.title}
            onChange={(v) => updateField('title', v)}
            className="mt-1.5 text-[30px] leading-tight font-black tracking-tight text-white"
          />
          <InlineEdit
            tag="p"
            darkSurface
            editable={!isCapturing}
            value={data.subtitle}
            onChange={(v) => updateField('subtitle', v)}
            className="mt-1 text-[14.5px] font-medium text-[#CBD5E1]"
          />
        </div>

        <div className="shrink-0 border-l border-white/20 pl-6 text-right">
          <InlineEdit
            tag="p"
            darkSurface
            editable={!isCapturing}
            value={data.brandTag}
            onChange={(v) => updateField('brandTag', v)}
            className="font-mono text-[14px] font-extrabold tracking-[0.08em] text-[#FCD34D]"
          />
          <InlineEdit
            tag="p"
            darkSurface
            editable={!isCapturing}
            value={data.slogan}
            onChange={(v) => updateField('slogan', v)}
            className="mt-1 text-[14px] font-semibold italic text-[#E2E8F0]"
          />
        </div>
      </div>

      {/* MAIN 2-ZONE STAGE (716px) */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-7 px-12 py-7">
        {/* LEFT 8 COLS: 4-STEP PIPELINE (2×2 ARCHITECTURAL GRID) */}
        <div className="col-span-8 grid grid-cols-2 gap-5">
          {data.steps.map((step, idx) => {
            const StepIcon = stepIcons[idx] || FileText;
            return (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-2xl border p-6 shadow-sm"
                style={{
                  background: t.cardBg,
                  borderColor: t.cardBorder,
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-[18px] font-black shadow-xs"
                        style={{
                          backgroundColor: t.stepNumBg,
                          color: t.stepNumText,
                        }}
                      >
                        {step.num}
                      </span>
                      <InlineEdit
                        tag="p"
                        darkSurface={t.isDark}
                        editable={!isCapturing}
                        value={step.tag}
                        onChange={(v) => {
                          const next = [...data.steps];
                          next[idx] = { ...next[idx], tag: v };
                          updateField('steps', next);
                        }}
                        className="font-mono text-[12px] font-extrabold tracking-[0.12em]"
                      />
                    </div>
                    <StepIcon
                      className="h-6 w-6 shrink-0 opacity-65"
                      style={{ color: t.stepTagColor }}
                    />
                  </div>

                  <InlineEdit
                    tag="h2"
                    darkSurface={t.isDark}
                    editable={!isCapturing}
                    value={step.title}
                    onChange={(v) => {
                      const next = [...data.steps];
                      next[idx] = { ...next[idx], title: v };
                      updateField('steps', next);
                    }}
                    className="mt-4 text-[21px] leading-snug font-black"
                  />

                  <InlineEdit
                    tag="p"
                    darkSurface={t.isDark}
                    editable={!isCapturing}
                    value={step.desc}
                    onChange={(v) => {
                      const next = [...data.steps];
                      next[idx] = { ...next[idx], desc: v };
                      updateField('steps', next);
                    }}
                    className="mt-2.5 text-[15px] leading-relaxed font-medium"
                  />
                </div>

                {/* Subtle bottom progress bar cue */}
                <div className="mt-4 flex items-center gap-2 pt-2">
                  <span
                    className="h-1 flex-1 rounded-full"
                    style={{
                      backgroundColor: t.isDark ? 'rgba(217,164,65,0.4)' : '#DBEAFE',
                    }}
                  />
                  <span
                    className="font-mono text-[11px] font-bold"
                    style={{ color: t.stepTagColor }}
                  >
                    Bước {step.num}/04
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* RIGHT 4 COLS: LIVE VISUAL + REVERSE MENTORING CALLOUT */}
        <div className="col-span-4 flex flex-col gap-5">
          {/* Visual Frame */}
          <div
            className="relative overflow-hidden rounded-2xl border shadow-md"
            style={{
              borderColor: t.cardBorder,
              backgroundColor: '#0B1F3A',
            }}
          >
            <img
              src={data.visualImageDataUrl || defaultSolutionArt}
              alt="Minh họa giao diện PHY-ENGLISH"
              referrerPolicy="no-referrer"
              className="h-[238px] w-full object-cover"
            />
            <div className="flex items-center justify-between bg-[#071529]/92 px-4 py-2 text-white">
              <InlineEdit
                tag="p"
                darkSurface
                editable={!isCapturing}
                value={data.visualCaption}
                onChange={(v) => updateField('visualCaption', v)}
                className="text-[12px] font-semibold text-[#BAE6FD]"
              />
              {!isCapturing && (
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="no-print inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-[#0B1F3A] hover:bg-amber-300"
                >
                  <ImagePlus className="h-3 w-3" />
                  <span>Đổi ảnh</span>
                </button>
              )}
            </div>
          </div>

          {/* Core Differentiator Card */}
          <div
            className="flex flex-1 flex-col justify-between rounded-2xl border border-[#D9A441]/55 p-6 shadow-md"
            style={{ background: t.diffBg, color: t.diffText }}
          >
            <div>
              <InlineEdit
                tag="p"
                darkSurface
                editable={!isCapturing}
                value={data.diffLabel}
                onChange={(v) => updateField('diffLabel', v)}
                className="font-mono text-[11.5px] font-extrabold tracking-[0.16em] text-[#FCD34D]"
              />
              <InlineEdit
                tag="h3"
                darkSurface
                editable={!isCapturing}
                value={data.diffTitle}
                onChange={(v) => updateField('diffTitle', v)}
                className="mt-1 text-[20px] leading-snug font-black text-white"
              />

              <div className="mt-4 space-y-3.5">
                {data.pillars.map((pil, idx) => {
                  const PIcon = pillarIcons[idx] || Sparkles;
                  return (
                    <div key={idx} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/12 text-[#FCD34D]">
                        <PIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <InlineEdit
                          tag="p"
                          darkSurface
                          editable={!isCapturing}
                          value={pil.role}
                          onChange={(v) => {
                            const next = [...data.pillars];
                            next[idx] = { ...next[idx], role: v };
                            updateField('pillars', next);
                          }}
                          className="text-[14.5px] font-extrabold text-white"
                        />
                        <InlineEdit
                          tag="p"
                          darkSurface
                          editable={!isCapturing}
                          value={pil.detail}
                          onChange={(v) => {
                            const next = [...data.pillars];
                            next[idx] = { ...next[idx], detail: v };
                            updateField('pillars', next);
                          }}
                          className="mt-0.5 text-[12.5px] leading-snug text-[#CBD5E1]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-[#D9A441] px-4 py-2.5 text-center text-[#0B1F3A]">
              <InlineEdit
                tag="p"
                editable={!isCapturing}
                value={data.highlightMetric}
                onChange={(v) => updateField('highlightMetric', v)}
                className="text-[13px] leading-snug font-black"
              />
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER BAR (56px) */}
      <div
        className="flex shrink-0 items-center justify-between px-12 py-3 text-[13px] font-semibold"
        style={{ background: t.footerBg, color: t.footerText }}
      >
        <InlineEdit
          tag="p"
          darkSurface={t.isDark}
          editable={!isCapturing}
          value={data.footerLeft}
          onChange={(v) => updateField('footerLeft', v)}
        />
        <InlineEdit
          tag="p"
          darkSurface={t.isDark}
          editable={!isCapturing}
          value={data.footerRight}
          onChange={(v) => updateField('footerRight', v)}
          className="font-mono font-bold"
        />
      </div>
    </div>
  );

  const previewScale = sidebarOpen ? 0.56 : 0.72;
  const previewOuterW = Math.round(1600 * previewScale);
  const previewNegMargin = -Math.round(900 * (1 - previewScale));

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#0B1526] dark:border-slate-800">
      <input
        ref={imgInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
      />

      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 bg-[#0F1E36] px-4 py-2.5 text-white">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-700"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-3.5 w-3.5 text-sky-300" />
            ) : (
              <PanelLeftOpen className="h-3.5 w-3.5 text-sky-300" />
            )}
            <span>{sidebarOpen ? 'Ẩn bảng sửa' : 'Mở bảng sửa'}</span>
          </button>

          <span className="hidden items-center gap-1.5 text-xs text-slate-300 lg:inline-flex">
            <PencilLine className="h-3.5 w-3.5 text-amber-300" />
            <span>Slide Giải pháp 16:9 · Bấm trực tiếp vào bất kỳ chữ nào để sửa ngay</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1 text-xs font-semibold text-white hover:bg-slate-700"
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
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Về mặc định</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadPptx}
            disabled={exportingPptx}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#F59E0B] px-3 py-1 text-xs font-bold text-[#0B1F44] hover:bg-[#FBBF24] disabled:opacity-60"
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
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1 text-xs font-bold text-[#05241A] hover:bg-emerald-400 disabled:opacity-60"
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
          <aside className="w-[330px] shrink-0 space-y-4 overflow-y-auto border-r border-slate-700 bg-[#0D1A2F] p-4 text-xs text-slate-100">
            {/* Theme Selector */}
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 font-semibold text-amber-300">
                <Palette className="h-3.5 w-3.5" />
                <span>Phong cách màu Slide</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(THEME_CONFIG) as SolutionSlideTheme[]).map((tid) => (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => updateField('theme', tid)}
                    className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-[11px] font-semibold ${
                      data.theme === tid
                        ? 'border-amber-400 bg-slate-800 text-white'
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

            {/* 4 Steps */}
            <div className="space-y-2.5">
              <p className="font-semibold text-amber-300">4 Bước giải pháp</p>
              {data.steps.map((st, idx) => (
                <div
                  key={idx}
                  className="space-y-1.5 rounded-xl border border-slate-700 bg-slate-900/60 p-3"
                >
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={st.num}
                      onChange={(e) => {
                        const next = [...data.steps];
                        next[idx] = { ...next[idx], num: e.target.value };
                        updateField('steps', next);
                      }}
                      className="w-12 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-center font-mono font-bold text-amber-300"
                    />
                    <input
                      type="text"
                      value={st.tag}
                      onChange={(e) => {
                        const next = [...data.steps];
                        next[idx] = { ...next[idx], tag: e.target.value };
                        updateField('steps', next);
                      }}
                      className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px] text-sky-300"
                    />
                  </div>
                  <input
                    type="text"
                    value={st.title}
                    onChange={(e) => {
                      const next = [...data.steps];
                      next[idx] = { ...next[idx], title: e.target.value };
                      updateField('steps', next);
                    }}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-semibold text-white"
                  />
                  <textarea
                    rows={3}
                    value={st.desc}
                    onChange={(e) => {
                      const next = [...data.steps];
                      next[idx] = { ...next[idx], desc: e.target.value };
                      updateField('steps', next);
                    }}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-200"
                  />
                </div>
              ))}
            </div>

            {/* Visual & Reverse Mentoring */}
            <div className="space-y-2 rounded-xl border border-slate-700 bg-slate-900/60 p-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-emerald-300">Ảnh &amp; Điểm khác biệt</span>
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded bg-sky-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-sky-500"
                >
                  <ImagePlus className="h-3 w-3" /> Đổi ảnh
                </button>
              </div>
              <input
                type="text"
                value={data.diffTitle}
                onChange={(e) => updateField('diffTitle', e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-semibold text-white"
              />
              {data.pillars.map((p, idx) => (
                <div key={idx} className="space-y-1 border-t border-slate-800 pt-2">
                  <input
                    type="text"
                    value={p.role}
                    onChange={(e) => {
                      const next = [...data.pillars];
                      next[idx] = { ...next[idx], role: e.target.value };
                      updateField('pillars', next);
                    }}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-semibold text-amber-200"
                  />
                  <textarea
                    rows={2}
                    value={p.detail}
                    onChange={(e) => {
                      const next = [...data.pillars];
                      next[idx] = { ...next[idx], detail: e.target.value };
                      updateField('pillars', next);
                    }}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
                  />
                </div>
              ))}
              <input
                type="text"
                value={data.highlightMetric}
                onChange={(e) => updateField('highlightMetric', e.target.value)}
                className="w-full rounded-lg border border-amber-500/40 bg-slate-950 px-2.5 py-1.5 font-semibold text-amber-300"
              />
            </div>
          </aside>
        )}

        {/* Right Live 16:9 Slide Stage */}
        <div
          ref={stageWrapRef}
          className="flex-1 overflow-auto bg-[#081221] p-4 sm:p-6"
        >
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

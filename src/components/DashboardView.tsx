import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookMarked,
  BookOpen,
  CalendarClock,
  Clock,
  FileDown,
  FilePlus2,
  Film,
  GraduationCap,
  HeartHandshake,
  Image as ImageIcon,
  Languages,
  Layers,
  Loader2,
  Mic,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { downloadProposalDocx, downloadProtectedExport } from '../lib/proposalDownload';
import { LESSON_REVIEW_SELECT_TAG, LessonReviewBadge } from './LessonReviewBadge';
import { InlineQrCard } from './ShareQrModal';
import type {
  AppSection,
  LessonPlan,
  MistakeEntry,
  ZoomBooking,
} from '../types/phyEnglish';

interface DashboardViewProps {
  teacherGreetingName: string;
  activeLesson: LessonPlan;
  lessons: LessonPlan[];
  mistakes: MistakeEntry[];
  bookings: ZoomBooking[];
  showOnboarding: boolean;
  canDownloadProposal?: boolean;
  onDismissOnboarding: () => void;
  onNavigate: (section: AppSection) => void;
  onSelectLesson: (lesson: LessonPlan) => void;
  onOpenNewLesson: () => void;
  onOpenQrModal: () => void;
  onOpenPosterModal?: () => void;
  onOpenVideoModal?: () => void;
  onNotify?: (message: string, type?: 'info' | 'error') => void;
}

const BOOKING_STATUS_VI: Record<string, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  completed: 'Đã hoàn thành',
  rescheduled: 'Đã đổi lịch',
  cancelled: 'Đã hủy',
};

export function DashboardView({
  teacherGreetingName,
  activeLesson,
  lessons,
  mistakes,
  bookings,
  showOnboarding,
  canDownloadProposal = false,
  onDismissOnboarding,
  onNavigate,
  onSelectLesson,
  onOpenNewLesson,
  onOpenQrModal,
  onOpenPosterModal,
  onOpenVideoModal,
  onNotify,
}: DashboardViewProps) {
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const handleProtectedDownload = async (
    key: string,
    endpoint: string,
    filename: string,
    label: string
  ) => {
    setDownloadingKey(key);
    try {
      if (endpoint === '/api/export/proposal-docx') {
        await downloadProposalDocx();
      } else {
        await downloadProtectedExport(endpoint, filename, label);
      }
      onNotify?.(`Đang tải ${label} (.docx).`);
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : `Không thể tải ${label}.`,
        'error'
      );
    } finally {
      setDownloadingKey(null);
    }
  };

  const needsPracticeMistakes = mistakes.filter((m) => m.status === 'needs_practice');
  const upcomingBooking = bookings.find(
    (b) => b.status === 'confirmed' || b.status === 'pending'
  );

  const featureDirectory: Array<{
    id: AppSection;
    title: string;
    subtitle: string;
    icon: typeof BookOpen;
    group: 'core' | 'support';
  }> = [
    {
      id: 'lesson-studio',
      title: 'Giáo án của tôi',
      subtitle: 'Tải DOCX/PDF/TXT, chuyển đổi song ngữ hai cột & xuất file',
      icon: BookOpen,
      group: 'core',
    },
    {
      id: 'speaking-lab',
      title: 'Phòng luyện phản xạ',
      subtitle: 'Ở nhà (~20–25p): lộ trình 5 khu khép kín từ từ khóa, điều hành lớp, luyện đọc giáo án đến tập giảng AI',
      icon: Mic,
      group: 'core',
    },
    {
      id: 'mistakes',
      title: 'Sổ tay lỗi sai',
      subtitle: 'Gom lỗi phát âm, công thức, thuật ngữ từ lúc luyện & gửi ghi âm nhờ trợ giảng sửa',
      icon: BookMarked,
      group: 'core',
    },
    {
      id: 'pre-class',
      title: 'Tôi sắp lên lớp',
      subtitle: 'Sát giờ dạy (3–10p): tự lọc 3–5 lỗi ưu tiên & công thức đinh để nghe nhẩm gọn 1 màn hình',
      icon: Clock,
      group: 'core',
    },
    {
      id: 'quick-translate',
      title: 'Dịch nhanh & SOS',
      subtitle: 'Ngoài giáo án & trên lớp: dịch tức thì câu Vật lí chuẩn đứng lớp kèm IPA + phao SOS đột xuất',
      icon: Languages,
      group: 'core',
    },
    {
      id: 'zoom-mentors',
      title: 'Tập giảng với học sinh',
      subtitle: 'Đặt lịch tập giảng 30 phút qua Zoom cùng 5 học sinh IELTS 7.0–8.0',
      icon: Users,
      group: 'support',
    },
    ...(canDownloadProposal
      ? [
          {
            id: 'mentor-workspace' as AppSection,
            title: 'Không gian Trợ giảng & Phân quyền',
            subtitle: 'Dành cho Admin cấp quyền 5 HS trợ giảng, duyệt giáo án & nhận lịch Zoom',
            icon: GraduationCap,
            group: 'support' as const,
          },
        ]
      : []),
    {
      id: 'corpus',
      title: 'Kho ngữ liệu Vật lí',
      subtitle: 'Thuật ngữ, công thức, định luật lớp 10–12 rõ trạng thái kiểm duyệt',
      icon: Layers,
      group: 'support',
    },
    {
      id: 'progress',
      title: 'Tiến bộ của tôi',
      subtitle: 'Biểu đồ thời gian luyện tập thực tế & tự đánh giá độ tự tin trước–sau',
      icon: TrendingUp,
      group: 'support',
    },
    {
      id: 'packages',
      title: 'Khóa học và dịch vụ',
      subtitle: 'Ba gói FREE, PRO, PRO+ và mô hình đồng hành AI + học sinh trợ giảng',
      icon: Award,
      group: 'support',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Personalized Greeting Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#164E78] dark:text-[#38BDF8]">
            PHY-ENGLISH – Hệ thống hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp trợ giảng học sinh
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#101827] sm:text-3xl dark:text-white [text-wrap:balance]">
            Xin chào {teacherGreetingName}! Hôm nay thầy/cô muốn chuẩn bị cho tiết dạy nào?
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('pre-class')}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#164E78]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[#164E78] transition-colors hover:bg-[#164E78] hover:text-white dark:border-[#38BDF8]/40 dark:bg-[#111827] dark:text-[#38BDF8] dark:hover:bg-[#38BDF8] dark:hover:text-[#101827]"
        >
          <Clock className="h-4 w-4" />
          <span>Tôi sắp lên lớp (3–10p)</span>
        </button>
      </div>

      {/* Dominant Focal Anchor Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#101827] text-white">
        <img
          src="/src/assets/images/hero_physics_acoustics_1797397410052.jpg"
          alt="Minh họa sóng âm và quỹ đạo vật lí PHY-ENGLISH"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-right opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#101827] via-[#101827]/92 to-[#164E78]/35" />

        <div className="relative z-10 max-w-2xl px-6 py-8 sm:px-9 sm:py-10">
          <p className="text-xs font-medium text-[#38BDF8]">
            Dự án SV_STARTUP lần thứ IX · Luyện trước khi dạy – Tự tin khi đứng lớp
          </p>
          <h2 className="mt-2.5 text-2xl font-bold leading-tight tracking-tight text-white sm:text-4xl [text-wrap:balance]">
            Từ giáo án tiếng Việt đến lớp học song ngữ
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Tải lên giáo án Vật lí sẵn có để tự động tạo lời giảng, thuật ngữ, cách đọc công thức, câu hỏi phản xạ và đặt lịch tập giảng 1-1 cùng học sinh IELTS 7.0–8.0 trước khi lên lớp.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenNewLesson}
              className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#38BDF8] px-5 py-2.5 text-sm font-semibold text-[#101827] transition-colors hover:bg-[#7DD3FC]"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>+ Tạo giáo án song ngữ</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('speaking-lab')}
              className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/15"
            >
              <Mic className="h-4 w-4" />
              <span>Vào phòng luyện phản xạ</span>
            </button>
            {onOpenPosterModal && (
              <button
                type="button"
                onClick={onOpenPosterModal}
                className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-amber-300/50 bg-amber-400/20 px-4 py-2.5 text-sm font-medium text-amber-100 backdrop-blur-xs transition-colors hover:bg-amber-400/30"
              >
                <ImageIcon className="h-4 w-4" />
                <span>Xem & Tải Poster dự án</span>
              </button>
            )}
            {onOpenVideoModal && (
              <button
                type="button"
                onClick={onOpenVideoModal}
                className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-rose-300/50 bg-rose-500/20 px-4 py-2.5 text-sm font-medium text-rose-100 backdrop-blur-xs transition-colors hover:bg-rose-500/30"
              >
                <Film className="h-4 w-4" />
                <span>Quay Video 3p Quốc gia</span>
              </button>
            )}
            {canDownloadProposal && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    handleProtectedDownload(
                      'proposal',
                      '/api/export/proposal-docx',
                      'Thuyet_Minh_Du_An_PHY_ENGLISH_SV_STARTUP_IX.docx',
                      'Bản thuyết minh dự án'
                    )
                  }
                  disabled={downloadingKey !== null}
                  className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2.5 text-sm font-medium text-emerald-100 backdrop-blur-xs transition-colors hover:bg-emerald-500/30 disabled:opacity-60"
                >
                  {downloadingKey === 'proposal' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}
                  <span>
                    {downloadingKey === 'proposal' ? 'Đang tạo file...' : 'Tải Bản thuyết minh (.docx)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleProtectedDownload(
                      'evidence-pack',
                      '/api/export/evidence-docx',
                      'Bo_Minh_Chung_Phu_Luc_PHY_ENGLISH_SV_STARTUP_IX.docx',
                      'Bộ Minh chứng & Phụ lục (MC-01 → MC-12)'
                    )
                  }
                  disabled={downloadingKey !== null}
                  className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-sky-300/50 bg-sky-500/20 px-4 py-2.5 text-sm font-medium text-sky-100 backdrop-blur-xs transition-colors hover:bg-sky-500/30 disabled:opacity-60"
                >
                  {downloadingKey === 'evidence-pack' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}
                  <span>
                    {downloadingKey === 'evidence-pack'
                      ? 'Đang tạo file...'
                      : 'Tải Bộ Minh chứng & Phụ lục (.docx)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleProtectedDownload(
                      'judge-qa',
                      '/api/export/judge-qa-docx',
                      'Cam_Nang_Hoi_Dap_Giam_Khao_PHY_ENGLISH_SV_STARTUP_IX.docx',
                      'Cẩm nang Hỏi đáp Giám khảo (8 tình huống)'
                    )
                  }
                  disabled={downloadingKey !== null}
                  className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-violet-300/50 bg-violet-500/20 px-4 py-2.5 text-sm font-medium text-violet-100 backdrop-blur-xs transition-colors hover:bg-violet-500/30 disabled:opacity-60"
                >
                  {downloadingKey === 'judge-qa' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}
                  <span>
                    {downloadingKey === 'judge-qa'
                      ? 'Đang tạo file...'
                      : 'Tải Cẩm nang Hỏi đáp BGK (.docx)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleProtectedDownload(
                      'cluster-pitch',
                      '/api/export/cluster-pitch-docx',
                      'Kich_Ban_Thuyet_Trinh_10_Phut_Va_Hoi_Dap_Cap_Cum_PHY_ENGLISH.docx',
                      'Kịch bản Thuyết trình 10p & Hỏi đáp'
                    )
                  }
                  disabled={downloadingKey !== null}
                  className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-amber-300/50 bg-amber-500/20 px-4 py-2.5 text-sm font-medium text-amber-100 backdrop-blur-xs transition-colors hover:bg-amber-500/30 disabled:opacity-60"
                >
                  {downloadingKey === 'cluster-pitch' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}
                  <span>Tải Kịch bản Thuyết trình 10p (.docx)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleProtectedDownload(
                      'video-pitch',
                      '/api/export/video-pitch-10m-docx',
                      'Kich_Ban_Quay_Dung_Video_Thuyet_Trinh_10_Phut_PHY_ENGLISH.docx',
                      'Kịch bản Quay Video 10p'
                    )
                  }
                  disabled={downloadingKey !== null}
                  className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-emerald-300/50 bg-emerald-500/20 px-4 py-2.5 text-sm font-medium text-emerald-100 backdrop-blur-xs transition-colors hover:bg-emerald-500/30 disabled:opacity-60"
                >
                  {downloadingKey === 'video-pitch' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}
                  <span>Tải Kịch bản Quay Video 10p (.docx)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleProtectedDownload(
                      'survey-pack',
                      '/api/export/survey-pack-docx',
                      'Bo_3_Phieu_Khao_Sat_Va_Pilot_Test_PHY_ENGLISH.docx',
                      'Bộ 3 Phiếu Khảo Sát'
                    )
                  }
                  disabled={downloadingKey !== null}
                  className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-sky-300/50 bg-sky-500/20 px-4 py-2.5 text-sm font-medium text-sky-100 backdrop-blur-xs transition-colors hover:bg-sky-500/30 disabled:opacity-60"
                >
                  {downloadingKey === 'survey-pack' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4" />
                  )}
                  <span>Tải Bộ 3 Phiếu Khảo Sát (.docx)</span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Live Scannable QR Code for Judges & Teachers */}
      <InlineQrCard onOpenLargeModal={onOpenQrModal} />

      {/* First-time Onboarding & 3-Minute Live Demo Guide (Non-modal, dismissible) */}
      {showOnboarding && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[#101827] dark:text-white">
                Lộ trình trải nghiệm nhanh 3 phút (Dành cho Giáo viên & Ban Giám khảo)
              </h3>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Hệ thống đưa sẵn các giáo án ví dụ trải nghiệm thử (demo) cho Vật lí 10, 11 và 12 (CT GDPT 2018) để thầy cô dùng thử tính năng ngay lập tức.
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissOnboarding}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Ẩn hướng dẫn"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {[
              {
                step: '01. Chuyển đổi giáo án song ngữ',
                desc: 'Tải file Word/PDF/TXT giáo án của chính thầy cô hoặc mở nhanh giáo án ví dụ trải nghiệm thử lớp 10–12 song ngữ hai cột giữ nguyên công thức KaTeX.',
                actionLabel: 'Mở xưởng giáo án',
                target: 'lesson-studio' as AppSection,
              },
              {
                step: '02. Luyện nói (~1s) & Mô phỏng 10–12',
                desc: 'Chấm điểm phát âm đúng năng lực trên thang 100 minh bạch, luyện mô phỏng động con lắc lò xo, từ thông & hỏi đáp HS AI.',
                actionLabel: 'Vào phòng luyện ngay',
                target: 'speaking-lab' as AppSection,
              },
              {
                step: '03. Tập giảng Zoom & Hồ sơ SV_STARTUP IX',
                desc: 'Đặt lịch Zoom 1-1 với 5 học sinh IELTS 7.0–8.0 và xem mô hình kinh doanh tạo tác động xã hội (Kết luận 91-KL/TW).',
                actionLabel: 'Xem hồ sơ tác động',
                target: 'social-impact' as AppSection,
              },
            ].map((item) => (
              <div
                key={item.step}
                className="flex flex-col justify-between border-t border-slate-200 pt-3 dark:border-slate-800"
              >
                <div>
                  <p className="text-sm font-semibold text-[#164E78] dark:text-[#38BDF8]">
                    {item.step}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(item.target)}
                  className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#164E78] hover:underline dark:text-[#38BDF8]"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Priority Active Teaching Status (3 clean columns, no clutter) */}
      <section className="grid gap-5 lg:grid-cols-3">
        {/* Active Lesson */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Bài học đang luyện ·{' '}
                {activeLesson.isDemo || activeLesson.publishedByProject
                  ? 'Bài của nhóm dự án'
                  : activeLesson.sharedToCommunity
                    ? 'Kho dùng chung (GV chia sẻ)'
                    : 'Giáo án của tôi'}
              </p>
              <div className="flex items-center gap-1">
                {(['10', '11', '12'] as const).map((g) => {
                  const gradeLesson = lessons.find((l) => l.grade === g);
                  if (!gradeLesson) return null;
                  const isCurrent = activeLesson.grade === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => onSelectLesson(gradeLesson)}
                      className={`min-h-[26px] rounded-md px-2 py-0.5 font-mono-tabular text-[11px] font-semibold transition-colors ${
                        isCurrent
                          ? 'bg-[#164E78] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      Lớp {g}
                    </button>
                  );
                })}
              </div>
            </div>
            <h3 className="mt-2 text-base font-semibold text-[#101827] dark:text-white">
              {activeLesson.title}
            </h3>
            <div className="mt-2">
              <LessonReviewBadge lesson={activeLesson} variant="compact" />
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              Vật lí {activeLesson.grade} · {activeLesson.textbook} · {activeLesson.periods} tiết · {activeLesson.englishRatio}% tiếng Anh
            </p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 font-mono-tabular dark:text-slate-400">
              <span>{activeLesson.terms.length} thuật ngữ</span>
              <span>·</span>
              <span>{activeLesson.formulas.length} công thức</span>
              <span>·</span>
              <span>{activeLesson.studentQuestions.length} câu hỏi HS</span>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('speaking-lab')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#164E78] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#123f61]"
            >
              <span>Luyện bài này</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('lesson-studio')}
              className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Mở giáo án
            </button>
          </div>
        </div>

        {/* Upcoming Zoom Mentoring */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Lịch trợ giảng Zoom sắp tới
            </p>
            {upcomingBooking ? (
              <>
                <h3 className="mt-1.5 text-base font-semibold text-[#101827] dark:text-white">
                  {upcomingBooking.mentorName}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {upcomingBooking.lessonTitle}
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs text-slate-700 font-mono-tabular dark:text-slate-300">
                  <CalendarClock className="h-4 w-4 text-[#164E78] dark:text-[#38BDF8]" />
                  <span>
                    {upcomingBooking.scheduledDate} · {upcomingBooking.scheduledTime} ({upcomingBooking.durationMinutes} phút)
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  Trạng thái: {BOOKING_STATUS_VI[upcomingBooking.status] || upcomingBooking.status}
                  {upcomingBooking.isDemo ? ' · Minh họa quy trình' : ''}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Chưa có lịch tập giảng trực tiếp nào. Thầy/cô có thể đặt buổi 30 phút cùng 5 học sinh trợ giảng.
              </p>
            )}
          </div>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => onNavigate('zoom-mentors')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-[#164E78] hover:bg-slate-50 dark:border-slate-700 dark:text-[#38BDF8] dark:hover:bg-slate-800"
            >
              <span>Quản lí & Đặt lịch Zoom</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Mistake Review */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Nội dung cần ôn tập từ Sổ tay lỗi sai
            </p>
            <h3 className="mt-1.5 text-base font-semibold text-[#101827] dark:text-white font-mono-tabular">
              {needsPracticeMistakes.length} điểm cần luyện thêm
            </h3>
            {needsPracticeMistakes.length > 0 ? (
              <ul className="mt-2.5 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                {needsPracticeMistakes.slice(0, 2).map((m) => (
                  <li key={m.id} className="truncate">
                    • {m.suggestedCorrection}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                Chưa có lỗi nào cần ôn. Các lỗi phát hiện trong lúc luyện nói sẽ được tổng hợp tại đây.
              </p>
            )}
          </div>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => onNavigate('mistakes')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <span>Mở sổ tay lỗi sai</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Core Modules (Prioritized Group 1) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#101827] dark:text-white">
            Chuẩn bị & Luyện tập giảng dạy
          </h2>
          {lessons.length > 1 && (
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>Chuyển bài nhanh:</span>
              <select
                value={activeLesson.id}
                onChange={(e) => {
                  const found = lessons.find((l) => l.id === e.target.value);
                  if (found) onSelectLesson(found);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {LESSON_REVIEW_SELECT_TAG[l.reviewStatus]} {l.title} {l.isDemo ? '(Mẫu)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {featureDirectory
            .filter((f) => f.group === 'core')
            .map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#164E78]/40 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-[#38BDF8]/50"
                >
                  <div>
                    <Icon className="h-5 w-5 text-[#164E78] dark:text-[#38BDF8]" />
                    <h3 className="mt-3 text-sm font-semibold text-[#101827] group-hover:text-[#164E78] dark:text-white dark:group-hover:text-[#38BDF8]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.subtitle}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#164E78] dark:text-[#38BDF8]">
                    Mở chức năng <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
        </div>
      </section>

      {/* Support, Library & Growth (Group 2) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#101827] dark:text-white">
            Đồng hành cùng học sinh, Kho ngữ liệu & Phát triển
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('social-impact')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#164E78] hover:underline dark:text-[#38BDF8]"
          >
            <HeartHandshake className="h-4 w-4" />
            <span>Giá trị tác động xã hội SV_STARTUP IX</span>
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {featureDirectory
            .filter((f) => f.group === 'support')
            .map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-[#164E78]/40 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-[#38BDF8]/50"
                >
                  <div>
                    <Icon className="h-5 w-5 text-slate-700 group-hover:text-[#164E78] dark:text-slate-300 dark:group-hover:text-[#38BDF8]" />
                    <h3 className="mt-3 text-sm font-semibold text-[#101827] group-hover:text-[#164E78] dark:text-white dark:group-hover:text-[#38BDF8]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.subtitle}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-slate-600 group-hover:text-[#164E78] dark:text-slate-400 dark:group-hover:text-[#38BDF8]">
                    Xem chi tiết <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
        </div>
      </section>
    </div>
  );
}

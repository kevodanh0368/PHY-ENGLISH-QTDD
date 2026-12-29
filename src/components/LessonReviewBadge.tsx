import { CheckCircle2, Clock, FileCheck2, ShieldCheck, Sparkles } from 'lucide-react';
import type { LessonPlan, ReviewStatus } from '../types/phyEnglish';

interface LessonReviewBadgeProps {
  lesson: Pick<
    LessonPlan,
    'reviewStatus' | 'reviewedBy' | 'reviewNotes' | 'sourceText' | 'isDemo' | 'sharedForReview'
  >;
  variant?: 'compact' | 'banner';
  onCompareOriginal?: () => void;
  onSubmitForReview?: () => void;
  submittingReview?: boolean;
}

export const LESSON_REVIEW_SHORT_LABEL: Record<ReviewStatus, string> = {
  ai_draft: 'Bản nháp AI · Chưa đối chiếu',
  pending_review: 'Chờ trợ giảng đối chiếu bản gốc',
  mentor_reviewed: 'Đã được Trợ giảng kiểm duyệt đối chiếu bản gốc',
  teacher_verified: 'Trợ giảng đã đối chiếu & GV xác nhận chuyên môn',
};

export const LESSON_REVIEW_SELECT_TAG: Record<ReviewStatus, string> = {
  ai_draft: '[Bản nháp AI]',
  pending_review: '[Chờ trợ giảng duyệt]',
  mentor_reviewed: '[Trợ giảng đã kiểm duyệt đối chiếu]',
  teacher_verified: '[Đã đối chiếu & Xác nhận CM]',
};

export function LessonReviewBadge({
  lesson,
  variant = 'compact',
  onCompareOriginal,
  onSubmitForReview,
  submittingReview = false,
}: LessonReviewBadgeProps) {
  const { reviewStatus, reviewedBy, reviewNotes, sourceText, isDemo, sharedForReview } = lesson;

  if (variant === 'compact') {
    if (reviewStatus === 'teacher_verified') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-200">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>Đã trợ giảng đối chiếu bản gốc & GV xác nhận</span>
        </span>
      );
    }

    if (reviewStatus === 'mentor_reviewed') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-teal-300 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-900 dark:border-teal-700/70 dark:bg-teal-950/60 dark:text-teal-200">
          <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
          <span>Đã được Trợ giảng kiểm duyệt đối chiếu giáo án gốc</span>
        </span>
      );
    }

    if (reviewStatus === 'pending_review') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200">
          <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>Đang chờ Trợ giảng kiểm duyệt đối chiếu bản gốc</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
        <span>Bản nháp AI · Chưa qua Trợ giảng đối chiếu</span>
      </span>
    );
  }

  // Banner variant (official verification stamp for Lesson Studio & Print)
  if (reviewStatus === 'mentor_reviewed' || reviewStatus === 'teacher_verified') {
    const isTopTier = reviewStatus === 'teacher_verified';
    return (
      <div
        className={`mt-4 rounded-xl border p-4 ${
          isTopTier
            ? 'border-emerald-300 bg-emerald-50/90 dark:border-emerald-700/70 dark:bg-emerald-950/35'
            : 'border-teal-300 bg-teal-50/90 dark:border-teal-700/70 dark:bg-teal-950/35'
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                isTopTier
                  ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                  : 'bg-teal-700 text-white dark:bg-teal-600'
              }`}
            >
              {isTopTier ? (
                <ShieldCheck className="h-5 w-5" />
              ) : (
                <FileCheck2 className="h-5 w-5" />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase ${
                    isTopTier
                      ? 'bg-emerald-700 text-white'
                      : 'bg-teal-700 text-white'
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  <span>
                    {isTopTier
                      ? 'ĐÃ ĐỐI CHIẾU BẢN GỐC & XÁC NHẬN CHUYÊN MÔN'
                      : 'ĐÃ ĐƯỢC TRỢ GIẢNG KIỂM DUYỆT ĐỐI CHIẾU BẢN GỐC'}
                  </span>
                </span>
                {isDemo && (
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    (Minh họa quy trình kiểm duyệt)
                  </span>
                )}
              </div>
              <p
                className={`text-xs font-semibold ${
                  isTopTier
                    ? 'text-emerald-950 dark:text-emerald-100'
                    : 'text-teal-950 dark:text-teal-100'
                }`}
              >
                {isTopTier
                  ? 'Giáo án song ngữ này đã được Trợ giảng đối chiếu với giáo án gốc giáo viên gửi và Giáo viên hướng dẫn xác nhận độ chính xác Vật lí.'
                  : 'Giáo án song ngữ này đã được Trợ giảng kiểm duyệt, đối chiếu đầy đủ tiến trình, thuật ngữ và công thức với giáo án gốc mà giáo viên gửi.'}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700 dark:text-slate-300">
                <span>
                  <strong className="font-semibold">Người kiểm duyệt:</strong>{' '}
                  {reviewedBy || 'Đội ngũ Học sinh Trợ giảng PHY-ENGLISH'}
                </span>
                {sourceText && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      Đối chiếu từ bản gốc ({sourceText.length.toLocaleString('vi-VN')} kí tự)
                    </span>
                  </>
                )}
              </div>
              {reviewNotes && (
                <p className="pt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  <strong className="font-semibold">Ghi chú đối chiếu:</strong> {reviewNotes}
                </p>
              )}
            </div>
          </div>

          {sourceText && onCompareOriginal && (
            <button
              type="button"
              onClick={onCompareOriginal}
              className={`no-print inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                isTopTier
                  ? 'border-emerald-400 bg-white text-emerald-900 hover:bg-emerald-100 dark:border-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-200'
                  : 'border-teal-400 bg-white text-teal-900 hover:bg-teal-100 dark:border-teal-600 dark:bg-teal-950/70 dark:text-teal-200'
              }`}
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              <span>Đối chiếu bản gốc</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (reviewStatus === 'pending_review') {
    return (
      <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50/90 p-4 dark:border-amber-700/60 dark:bg-amber-950/35">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-600 text-white">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wide text-amber-950 uppercase dark:text-amber-100">
                Đang chờ Trợ giảng kiểm duyệt đối chiếu bản gốc
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                Giáo án đã được chuyển vào hàng chờ của đội ngũ 5 học sinh trợ giảng để đối chiếu trực tiếp với giáo án gốc giáo viên gửi. Khi hoàn tất, mác xác nhận sẽ tự động hiển thị tại đây.
              </p>
            </div>
          </div>
          {sourceText && onCompareOriginal && (
            <button
              type="button"
              onClick={onCompareOriginal}
              className="no-print inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 dark:border-amber-600 dark:bg-amber-950/70 dark:text-amber-100"
            >
              <span>Xem bản gốc đã gửi</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // ai_draft
  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-700/80 dark:bg-slate-900/60">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-200">
              Bản nháp AI · Chưa được Trợ giảng kiểm duyệt đối chiếu bản gốc
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Nội dung song ngữ hiện mới do AI chuyển đổi. Thầy/cô có thể gửi giáo án này sang đội ngũ Học sinh Trợ giảng để đối chiếu với giáo án gốc và gắn mác kiểm duyệt chuẩn hóa.
            </p>
          </div>
        </div>
        {!isDemo && !sharedForReview && onSubmitForReview && (
          <button
            type="button"
            disabled={submittingReview}
            onClick={onSubmitForReview}
            className="no-print inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#164E78] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#123f61] disabled:opacity-60"
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            <span>{submittingReview ? 'Đang gửi...' : 'Gửi Trợ giảng đối chiếu bản gốc'}</span>
          </button>
        )}
      </div>
    </div>
  );
}

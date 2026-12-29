import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Columns2,
  FileCheck2,
  FileDown,
  Film,
  Headphones,
  Image as ImageIcon,
  Loader2,
  MessageSquareText,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { GUIDING_TEACHER } from '../data/demoData';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import {
  downloadProposalDocx,
  downloadProtectedExport,
  getAuthBearerHeaders,
} from '../lib/proposalDownload';
import {
  fetchAllBookingsForMentors,
  fetchAllCorpusItemsForMentors,
  fetchAllLessonPlansForAdmin,
  fetchAllUsersForAdmin,
  fetchSharedLessonPlansForMentors,
  fetchSharedMistakesForMentors,
  saveMentorMistakeCoaching,
  updateCorpusItemDoc,
  updateLessonPlanDoc,
  updateUserRoleByAdmin,
  updateZoomBookingDoc,
} from '../lib/firestoreStore';
import { LessonReviewBadge } from './LessonReviewBadge';
import type {
  BookingStatus,
  CorpusItem,
  LessonPlan,
  MistakeEntry,
  ReviewStatus,
  UserProfile,
  UserRole,
  ZoomBooking,
} from '../types/phyEnglish';

interface MentorWorkspaceViewProps {
  profile: UserProfile | null;
  authEmail?: string | null;
  authDisplayName?: string | null;
  allLessons?: LessonPlan[];
  corpusItems: CorpusItem[];
  onRefreshCorpus: () => Promise<void>;
  onLessonReviewed?: (planId: string, updates: Partial<LessonPlan>) => void;
  onRequestSignIn?: () => void;
  onOpenPosterModal?: () => void;
  onOpenVideoModal?: () => void;
}

const MODERATION_CHECKLIST = [
  'Đã đối chiếu đúng & đủ nội dung với giáo án gốc giáo viên gửi',
  'Đã kiểm tra độ chính xác kiến thức Vật lí',
  'Đã kiểm tra công thức, kí hiệu & đơn vị',
  'Đã kiểm tra chuẩn thuật ngữ tiếng Anh chuyên ngành',
  'Đã kiểm tra ngữ pháp sư phạm',
  'Đã kiểm tra ngắt nghỉ & ngữ điệu tự nhiên',
  'Đã kiểm tra mức độ phù hợp trình độ giáo viên',
];

const FIVE_STUDENT_LAYERS = [
  {
    name: 'Phạm Nam Khánh',
    cred: 'IELTS 7.0 · HSG Lí',
    layer: 'Lớp 1: Kiến thức Vật lí & Đối chiếu bản gốc',
  },
  {
    name: 'Nguyễn Nhã Thái An',
    cred: 'IELTS 8.0',
    layer: 'Lớp 2: Ngữ pháp sư phạm & Căn dòng 2 cột',
  },
  {
    name: 'Lê Minh Anh',
    cred: 'IELTS 7.5',
    layer: 'Lớp 3: Nghe sửa phát âm GV & Cẩm nang IPA',
  },
  {
    name: 'Trần Hà Quang Minh',
    cred: 'IELTS 7.5',
    layer: 'Lớp 4: Phản xạ lớp học & Tình huống SOS',
  },
  {
    name: 'Lê Huy Phong',
    cred: 'IELTS 7.0 · SAT 1510',
    layer: 'Lớp 5: Công thức, Kí hiệu, Đơn vị SI & Minh chứng',
  },
];

const ERROR_CATEGORIES = [
  'Kiến thức Vật lí',
  'Ngữ pháp / 2 cột',
  'Thuật ngữ / IPA',
  'Phản xạ / SOS',
  'Công thức / Đơn vị SI',
];

interface EvidenceErrorItem {
  id: string;
  location: string;
  category: string;
  aiOriginal: string;
  issueReason: string;
  correctedText: string;
  reviewerName: string;
}

const EVIDENCE_STORAGE_KEY = 'phy_english_5hs_evidence_logs_v1';

function createEmptyErrorRow(index = 0): EvidenceErrorItem {
  return {
    id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${index}`,
    location: '',
    category: ERROR_CATEGORIES[index % ERROR_CATEGORIES.length],
    aiOriginal: '',
    issueReason: '',
    correctedText: '',
    reviewerName: FIVE_STUDENT_LAYERS[index % FIVE_STUDENT_LAYERS.length].name,
  };
}

export function MentorWorkspaceView({
  profile,
  authEmail,
  authDisplayName,
  allLessons = [],
  corpusItems,
  onRefreshCorpus,
  onLessonReviewed,
  onRequestSignIn,
  onOpenPosterModal,
  onOpenVideoModal,
}: MentorWorkspaceViewProps) {
  const effectiveEmail = (profile?.email || authEmail || '').trim();
  const effectiveName = profile?.displayName || authDisplayName || 'Quản trị viên';
  const isAdmin =
    profile?.role === 'admin' ||
    effectiveEmail.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
  const isAuthorized =
    Boolean(isAdmin) ||
    Boolean(profile && ['mentor', 'guiding_teacher', 'admin'].includes(profile.role));

  const [tab, setTab] = useState<'bookings' | 'lessons' | 'corpus' | 'mistakes' | 'roles'>(
    isAdmin ? 'lessons' : 'lessons'
  );
  const [loading, setLoading] = useState(false);
  const [bookings, setBookings] = useState<ZoomBooking[]>([]);
  const [sharedLessons, setSharedLessons] = useState<LessonPlan[]>([]);
  const [adminLessons, setAdminLessons] = useState<LessonPlan[]>([]);
  const [sharedMistakes, setSharedMistakes] = useState<MistakeEntry[]>([]);
  const [mentorCorpusItems, setMentorCorpusItems] = useState<CorpusItem[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [updatingRoleUid, setUpdatingRoleUid] = useState<string | null>(null);
  const [downloadingProposal, setDownloadingProposal] = useState(false);
  const [assigningAll, setAssigningAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Booking editor state
  const [zoomDrafts, setZoomDrafts] = useState<Record<string, string>>({});
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});
  const [nextPlanDrafts, setNextPlanDrafts] = useState<Record<string, string>>({});
  const [mistakeCoachingDrafts, setMistakeCoachingDrafts] = useState<Record<string, string>>({});
  const [savingCoachingId, setSavingCoachingId] = useState<string | null>(null);

  // Review checklist, 5-student sign-off & multi-lesson error-fix evidence log state
  const [checkedCriteria, setCheckedCriteria] = useState<string[]>([MODERATION_CHECKLIST[0]]);
  const [checkedStudents, setCheckedStudents] = useState<string[]>(
    FIVE_STUDENT_LAYERS.map((s) => s.name)
  );
  const [reviewNoteDrafts, setReviewNoteDrafts] = useState<Record<string, string>>({});
  const [expandedCompareId, setExpandedCompareId] = useState<string | null>(null);

  // Combined deduplicated list of ALL lessons available to assign & check (uploaded + shared + built-in sample)
  const workspaceLessons = useMemo<LessonPlan[]>(() => {
    const seen = new Set<string>();
    const merged: LessonPlan[] = [];
    for (const item of [...adminLessons, ...sharedLessons, ...allLessons]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
    return merged;
  }, [adminLessons, sharedLessons, allLessons]);

  const [activeEvidenceLessonId, setActiveEvidenceLessonId] = useState<string>('');
  const [errorsByLesson, setErrorsByLesson] = useState<Record<string, EvidenceErrorItem[]>>(() => {
    try {
      const saved = localStorage.getItem(EVIDENCE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, EvidenceErrorItem[]>;
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore storage read error
    }
    return {};
  });
  const [evidenceLessonTitle, setEvidenceLessonTitle] = useState('');
  const [evidenceGrade, setEvidenceGrade] = useState('10');
  const [evidenceTeacher, setEvidenceTeacher] = useState('');
  const [exportingEvidence, setExportingEvidence] = useState(false);
  const [exportingPack, setExportingPack] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(EVIDENCE_STORAGE_KEY, JSON.stringify(errorsByLesson));
    } catch {
      // ignore storage write error
    }
  }, [errorsByLesson]);

  useEffect(() => {
    if (workspaceLessons.length === 0) return;
    const exists = workspaceLessons.some((l) => l.id === activeEvidenceLessonId);
    if (!exists) {
      const first = workspaceLessons[0];
      setActiveEvidenceLessonId(first.id);
      setEvidenceLessonTitle(first.title);
      setEvidenceGrade(first.grade);
      setEvidenceTeacher(first.isDemo ? 'Tổ Vật lí – THPT Quang Trung' : first.ownerName || '');
    }
  }, [workspaceLessons, activeEvidenceLessonId]);

  const activeEvidenceKey = activeEvidenceLessonId || '__custom__';
  const evidenceErrors = useMemo<EvidenceErrorItem[]>(() => {
    const rows = errorsByLesson[activeEvidenceKey];
    return rows && rows.length > 0 ? rows : [createEmptyErrorRow(0)];
  }, [errorsByLesson, activeEvidenceKey]);

  const selectEvidenceLesson = (plan: LessonPlan) => {
    setActiveEvidenceLessonId(plan.id);
    setEvidenceLessonTitle(plan.title);
    setEvidenceGrade(plan.grade);
    setEvidenceTeacher(plan.isDemo ? 'Tổ Vật lí – THPT Quang Trung' : plan.ownerName || '');
  };

  const countFilledErrors = (lessonId: string) => {
    const rows = errorsByLesson[lessonId] || [];
    return rows.filter(
      (r) =>
        r.location.trim() ||
        r.aiOriginal.trim() ||
        r.issueReason.trim() ||
        r.correctedText.trim()
    ).length;
  };

  const loadWorkspaceData = async () => {
    if (!isAuthorized) return;
    setLoading(true);
    setError(null);
    try {
      const [bList, lList, mList, cList, adminList] = await Promise.all([
        fetchAllBookingsForMentors().catch(() => [] as ZoomBooking[]),
        fetchSharedLessonPlansForMentors().catch(() => [] as LessonPlan[]),
        fetchSharedMistakesForMentors().catch(() => [] as MistakeEntry[]),
        fetchAllCorpusItemsForMentors().catch(() => [] as CorpusItem[]),
        isAdmin ? fetchAllLessonPlansForAdmin().catch(() => [] as LessonPlan[]) : Promise.resolve([] as LessonPlan[]),
      ]);
      setBookings(bList);
      setSharedLessons(lList);
      setAdminLessons(adminList);
      setSharedMistakes(mList);
      setMentorCorpusItems(cList);

      if (isAdmin) {
        try {
          const uList = await fetchAllUsersForAdmin();
          setAllUsers(uList);
        } catch (userErr) {
          setAllUsers([]);
          setError(
            `Không thể tải danh sách tài khoản phân quyền: ${userErr instanceof Error ? userErr.message : 'Lỗi kết nối Firestore'}`
          );
        }
      } else {
        setAllUsers([]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể tải dữ liệu Mentor Workspace.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthorized) {
      loadWorkspaceData();
    }
  }, [isAuthorized, isAdmin]);

  if ((!profile && !effectiveEmail) || !isAuthorized) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-2.5">
            <h1 className="text-lg font-semibold text-[#101827] dark:text-white">
              Khu vực phân quyền riêng cho Học sinh trợ giảng, Giáo viên hướng dẫn & Quản trị viên
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Tài khoản hiện tại:{' '}
              <strong>
                {effectiveEmail
                  ? `${effectiveName} (${effectiveEmail}) · Vai trò: Giáo viên Vật lí`
                  : 'Chưa đăng nhập'}
              </strong>
              . Để mở tab <strong>Phân quyền Trợ giảng</strong>, thầy/cô cần đăng nhập bằng tài khoản Quản trị viên (<strong>{BOOTSTRAPPED_ADMIN_EMAIL}</strong>).
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
              <p className="font-semibold text-[#101827] dark:text-white">
                Cách mở quyền Trợ giảng / Cố vấn:
              </p>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4">
                <li>
                  Bấm nút bên dưới để đăng nhập đúng tài khoản quản trị (<strong>{BOOTSTRAPPED_ADMIN_EMAIL}</strong>).
                </li>
                <li>
                  Vào mục <strong>Trợ giảng &amp; Phân quyền</strong> → chọn tab <strong>Phân quyền Trợ giảng</strong> để cấp quyền <em>Học sinh trợ giảng</em> hoặc <em>Giáo viên hướng dẫn</em> cho các tài khoản khác.
                </li>
              </ol>
            </div>
            {onRequestSignIn && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onRequestSignIn}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#164E78] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#123f61]"
                >
                  <Users className="h-4 w-4" />
                  <span>
                    {effectiveEmail
                      ? 'Đổi sang tài khoản Google Quản trị viên'
                      : 'Đăng nhập Google để mở Phân quyền Trợ giảng'}
                  </span>
                </button>
              </div>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hoạt động trợ giảng của 5 học sinh luôn đặt dưới sự giám sát chuyên môn của {GUIDING_TEACHER.name}.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleChangeUserRole = async (targetUser: UserProfile, nextRole: UserRole) => {
    setError(null);
    setNotice(null);
    setUpdatingRoleUid(targetUser.uid);
    try {
      await updateUserRoleByAdmin(targetUser.uid, nextRole);
      setAllUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, role: nextRole } : u))
      );
      setNotice(`Đã cập nhật vai trò của ${targetUser.displayName} (${targetUser.email}) thành "${nextRole}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật phân quyền người dùng.');
    } finally {
      setUpdatingRoleUid(null);
    }
  };

  const handleUpdateBooking = async (booking: ZoomBooking, nextStatus: BookingStatus) => {
    setError(null);
    setNotice(null);
    try {
      await updateZoomBookingDoc(booking.id, {
        status: nextStatus,
        zoomLink: zoomDrafts[booking.id] ?? booking.zoomLink ?? '',
        mentorFeedback: feedbackDrafts[booking.id] ?? booking.mentorFeedback ?? '',
        nextPracticePlan: nextPlanDrafts[booking.id] ?? booking.nextPracticePlan ?? '',
      });
      setNotice('Đã cập nhật trạng thái lịch Zoom và lưu nhận xét.');
      await loadWorkspaceData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật lịch hẹn.');
    }
  };

  const handleAddEvidenceError = () => {
    setErrorsByLesson((prev) => {
      const current = prev[activeEvidenceKey]?.length
        ? prev[activeEvidenceKey]
        : [createEmptyErrorRow(0)];
      return {
        ...prev,
        [activeEvidenceKey]: [...current, createEmptyErrorRow(current.length)],
      };
    });
  };

  const handleUpdateEvidenceError = (
    id: string,
    field: keyof Omit<EvidenceErrorItem, 'id'>,
    value: string
  ) => {
    setErrorsByLesson((prev) => {
      const current = prev[activeEvidenceKey]?.length
        ? prev[activeEvidenceKey]
        : evidenceErrors;
      return {
        ...prev,
        [activeEvidenceKey]: current.map((row) =>
          row.id === id ? { ...row, [field]: value } : row
        ),
      };
    });
  };

  const handleRemoveEvidenceError = (id: string) => {
    setErrorsByLesson((prev) => {
      const current = prev[activeEvidenceKey] || evidenceErrors;
      if (current.length <= 1) return prev;
      return {
        ...prev,
        [activeEvidenceKey]: current.filter((r) => r.id !== id),
      };
    });
  };

  const handleAssignAllLessonsToFiveStudents = async () => {
    setAssigningAll(true);
    setError(null);
    setNotice(null);
    try {
      const realLessons = workspaceLessons.filter((l) => !l.isDemo);
      const assignmentNote =
        'Đã giao đồng kiểm tra 5 lớp cho đủ 05 HS (Nam Khánh: Kiến thức Lí · Thái An: Ngữ pháp 2 cột · Minh Anh: Thuật ngữ IPA · Quang Minh: Phản xạ SOS · Huy Phong: Công thức SI & Minh chứng).';
      let updatedCount = 0;
      for (const plan of realLessons) {
        const nextUpdates: Partial<LessonPlan> = {
          sharedForReview: true,
          reviewStatus: plan.reviewStatus === 'ai_draft' ? 'pending_review' : plan.reviewStatus,
          reviewNotes: plan.reviewNotes?.trim() ? plan.reviewNotes : assignmentNote,
        };
        await updateLessonPlanDoc(plan.id, nextUpdates);
        onLessonReviewed?.(plan.id, nextUpdates);
        updatedCount += 1;
      }
      await loadWorkspaceData();
      setNotice(
        updatedCount > 0
          ? `Đã giao đồng kiểm tra cả ${workspaceLessons.length} bài (đồng bộ ${updatedCount} giáo án thực trên đám mây + ${workspaceLessons.length - updatedCount} bài mẫu) cho đủ 05 học sinh! Các em đăng nhập là thấy ngay toàn bộ bài để rà soát và điền lỗi.`
          : `Đã kích hoạt danh mục đồng kiểm tra cả ${workspaceLessons.length} bài mẫu cho đủ 05 học sinh. Thầy/cô có thể bấm "Xuất Bộ Phiếu Cả ${workspaceLessons.length} Bài (.docx)" ngay bên cạnh.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể giao hàng loạt giáo án cho 5 học sinh.'
      );
    } finally {
      setAssigningAll(false);
    }
  };

  const handleExportMultiLessonPackDocx = async () => {
    setExportingPack(true);
    setError(null);
    try {
      const today = new Date().toLocaleDateString('vi-VN');
      const lessonsPayload = workspaceLessons.map((plan, idx) => {
        const rawRows = errorsByLesson[plan.id] || [];
        const filled = rawRows.filter(
          (r) =>
            r.location.trim() ||
            r.aiOriginal.trim() ||
            r.issueReason.trim() ||
            r.correctedText.trim()
        );
        return {
          evidenceCode: `MC-GA-${new Date().getFullYear()}-${String(idx + 1).padStart(2, '0')}`,
          lessonTitle: plan.title,
          grade: plan.grade,
          textbook: plan.textbook || 'Kết nối tri thức với cuộc sống',
          teacherName: plan.isDemo
            ? 'Tổ Vật lí – Trường THPT Quang Trung – Đống Đa'
            : plan.ownerName || evidenceTeacher.trim(),
          schoolName: 'Trường THPT Quang Trung – Đống Đa, Hà Nội',
          reviewDate: today,
          checkedReviewers: checkedStudents,
          errors: filled,
          generalNote: reviewNoteDrafts[plan.id] ?? plan.reviewNotes ?? '',
        };
      });
      const authHeaders = await getAuthBearerHeaders('Bộ Phiếu kiểm tra 4 bài');
      const res = await fetch('/api/export/lesson-review-pack-docx', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          assignedDate: today,
          lessons: lessonsPayload,
        }),
      });
      if (!res.ok) {
        throw new Error(`Máy chủ trả về lỗi ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Bo_Phieu_5HS_Kiem_Tra_Ca_${lessonsPayload.length || 4}_Bai_Giao_An_Song_Ngu.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setNotice(
        `Đã xuất Bộ Hồ sơ giao việc & Minh chứng sửa lỗi cho cả ${lessonsPayload.length || 4} bài (.docx) gồm Trang tổng hợp + ${lessonsPayload.length || 4} phiếu chi tiết tách trang.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể xuất Bộ Phiếu kiểm tra cả 4 bài (.docx).'
      );
    } finally {
      setExportingPack(false);
    }
  };

  const handleExportEvidenceDocx = async (targetPlan?: LessonPlan) => {
    setExportingEvidence(true);
    setError(null);
    try {
      const today = new Date().toLocaleDateString('vi-VN');
      const targetKey = targetPlan?.id || activeEvidenceKey;
      const targetRows = errorsByLesson[targetKey] || evidenceErrors;
      const filledErrors = targetRows.filter(
        (r) =>
          r.location.trim() ||
          r.aiOriginal.trim() ||
          r.issueReason.trim() ||
          r.correctedText.trim()
      );
      const authHeaders = await getAuthBearerHeaders('Phiếu minh chứng sửa lỗi');
      const res = await fetch('/api/export/lesson-review-evidence-docx', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          evidenceCode: `MC-GA-${new Date().getFullYear()}-${String(filledErrors.length || 1).padStart(2, '0')}`,
          lessonTitle: targetPlan?.title || evidenceLessonTitle.trim(),
          grade: targetPlan?.grade || evidenceGrade,
          textbook: targetPlan?.textbook || 'Kết nối tri thức với cuộc sống',
          teacherName: targetPlan
            ? targetPlan.isDemo
              ? 'Tổ Vật lí – Trường THPT Quang Trung – Đống Đa'
              : targetPlan.ownerName || evidenceTeacher.trim()
            : evidenceTeacher.trim(),
          schoolName: 'Trường THPT Quang Trung – Đống Đa, Hà Nội',
          reviewDate: today,
          checkedReviewers: checkedStudents,
          errors: filledErrors,
          generalNote: targetPlan
            ? reviewNoteDrafts[targetPlan.id] ?? targetPlan.reviewNotes ?? ''
            : '',
        }),
      });
      if (!res.ok) {
        throw new Error(`Máy chủ trả về lỗi ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Phieu_Minh_Chung_5HS_Sua_Loi_Giao_An_Song_Ngu.docx';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setNotice('Đã xuất Phiếu đồng kiểm tra & nhật ký sửa lỗi 5 học sinh (.docx) làm minh chứng.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể xuất Phiếu minh chứng sửa lỗi (.docx).'
      );
    } finally {
      setExportingEvidence(false);
    }
  };

  const handleApproveLesson = async (plan: LessonPlan, status: ReviewStatus) => {
    if (plan.isDemo) {
      setNotice(
        `Bài mẫu "${plan.title}" đã sẵn sàng để 5 học sinh nhập lỗi trực tiếp vào Phiếu minh chứng và xuất Word.`
      );
      return;
    }
    setError(null);
    setNotice(null);
    const roleLabel =
      profile?.role === 'guiding_teacher'
        ? 'Giáo viên hướng dẫn'
        : isAdmin
          ? 'Quản trị viên · Trợ giảng'
          : 'Học sinh trợ giảng';
    const filledErrorsCount = countFilledErrors(plan.id);
    const studentSummary =
      checkedStudents.length > 0
        ? `Đồng kiểm tra ${checkedStudents.length}/5 HS (${checkedStudents
            .map((n) => n.split(' ').slice(-2).join(' '))
            .join(', ')})`
        : `${effectiveName} (${roleLabel})`;
    const noteText =
      (reviewNoteDrafts[plan.id] || '').trim() ||
      `Đã đồng kiểm tra ${checkedStudents.length}/5 lớp học sinh đối chiếu giáo án gốc (${(plan.sourceText || '').length.toLocaleString('vi-VN')} kí tự), đạt ${checkedCriteria.length}/${MODERATION_CHECKLIST.length} tiêu chí${filledErrorsCount > 0 ? ` và ghi nhận sửa ${filledErrorsCount} lỗi vào Phiếu minh chứng` : ''}.`;
    const updates: Partial<LessonPlan> = {
      sharedForReview: true,
      reviewStatus: status,
      reviewedBy:
        status === 'teacher_verified'
          ? `${studentSummary} · GVHD xác nhận`
          : studentSummary,
      reviewNotes: noteText,
    };
    try {
      await updateLessonPlanDoc(plan.id, updates);
      onLessonReviewed?.(plan.id, updates);
      setNotice(
        status === 'teacher_verified'
          ? `Đã gắn mác xác nhận chuyên môn & đồng kiểm tra 5 HS cho giáo án "${plan.title}".`
          : `Đã gắn mác Đồng kiểm tra (${checkedStudents.length}/5 HS) đối chiếu bản gốc cho giáo án "${plan.title}".`
      );
      setReviewNoteDrafts((prev) => ({ ...prev, [plan.id]: '' }));
      await loadWorkspaceData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật kiểm duyệt giáo án.');
    }
  };

  const handleApproveCorpus = async (item: CorpusItem, status: ReviewStatus) => {
    if (item.isDemo) {
      setNotice('Học liệu mẫu hệ thống chỉ dùng để trải nghiệm.');
      return;
    }
    try {
      await updateCorpusItemDoc(item.id, {
        status,
        reviewedBy: `${effectiveName} (${profile?.role || (isAdmin ? 'admin' : 'mentor')})`,
        reviewChecklist: checkedCriteria,
      });
      setNotice(`Đã cập nhật trạng thái học liệu "${item.titleEn}".`);
      await onRefreshCorpus();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể kiểm duyệt học liệu.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-[#164E78] dark:text-[#38BDF8]">
            Mentor Workspace · Giám sát chuyên môn: {GUIDING_TEACHER.name}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[#101827] dark:text-white">
            Khu vực quản lí dành cho Học sinh trợ giảng & Cố vấn
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="font-mono-tabular text-xs text-slate-600 dark:text-slate-400">
            Lịch Zoom: {bookings.length} · Giáo án kiểm duyệt: {workspaceLessons.length} · Lỗi được chia sẻ: {sharedMistakes.length}
          </div>
          {onOpenPosterModal && (
            <button
              type="button"
              onClick={onOpenPosterModal}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-900/50"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>Xem & Tải Poster</span>
            </button>
          )}
          {onOpenVideoModal && (
            <button
              type="button"
              onClick={onOpenVideoModal}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-900 transition-colors hover:bg-rose-100 dark:border-rose-700/60 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-900/50"
            >
              <Film className="h-3.5 w-3.5" />
              <span>Quay Video 3p Quốc gia</span>
            </button>
          )}
          <button
            type="button"
            disabled={downloadingProposal}
            onClick={async () => {
              setDownloadingProposal(true);
              setError(null);
              try {
                await downloadProtectedExport(
                  '/api/export/zoom-free-fall-docx',
                  'Giao_An_Zoom_Tro_Giang_Su_Roi_Tu_Do_PHY_ENGLISH.docx',
                  'Giáo án Zoom – Sự rơi tự do'
                );
                setNotice('Đang tải Giáo án Zoom – Sự rơi tự do (.docx).');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Không thể tải Giáo án Zoom.');
              } finally {
                setDownloadingProposal(false);
              }
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Giáo án Zoom – Rơi tự do (.docx)</span>
          </button>
          <button
            type="button"
            disabled={downloadingProposal}
            onClick={async () => {
              setDownloadingProposal(true);
              setError(null);
              try {
                await downloadProtectedExport(
                  '/api/export/cluster-pitch-docx',
                  'Kich_Ban_Thuyet_Trinh_10_Phut_Va_Hoi_Dap_Cap_Cum_PHY_ENGLISH.docx',
                  'Kịch bản Thuyết trình 10p & Hỏi đáp'
                );
                setNotice('Đang tải Kịch bản Thuyết trình 10p & Hỏi đáp (.docx).');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Không thể tải Kịch bản Thuyết trình 10p.');
              } finally {
                setDownloadingProposal(false);
              }
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950 transition-colors hover:bg-amber-100 disabled:opacity-60 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-900/50"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Kịch bản Thuyết trình 10p (.docx)</span>
          </button>
          <button
            type="button"
            disabled={downloadingProposal}
            onClick={async () => {
              setDownloadingProposal(true);
              setError(null);
              try {
                await downloadProtectedExport(
                  '/api/export/video-pitch-10m-docx',
                  'Kich_Ban_Quay_Dung_Video_Thuyet_Trinh_10_Phut_PHY_ENGLISH.docx',
                  'Kịch bản Quay Video 10p'
                );
                setNotice('Đang tải Kịch bản Quay Video 10p (.docx).');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Không thể tải Kịch bản Quay Video 10p.');
              } finally {
                setDownloadingProposal(false);
              }
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-[#164E78] transition-colors hover:bg-sky-100 disabled:opacity-60 dark:border-sky-700/60 dark:bg-sky-950/40 dark:text-sky-200 dark:hover:bg-sky-900/50"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Kịch bản Quay Video 10p (.docx)</span>
          </button>
          <button
            type="button"
            disabled={downloadingProposal}
            onClick={async () => {
              setDownloadingProposal(true);
              setError(null);
              try {
                await downloadProtectedExport(
                  '/api/export/ipa-glossary-docx',
                  'Phieu_Nghe_Sua_Loi_Phat_Am_GV_Lop3_PHY_ENGLISH.docx',
                  'Phiếu nghe & sửa phát âm GV'
                );
                setNotice('Đang tải Phiếu nghe & sửa phát âm GV (.docx).');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Không thể tải Phiếu sửa phát âm GV.');
              } finally {
                setDownloadingProposal(false);
              }
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 transition-colors hover:bg-teal-100 disabled:opacity-60 dark:border-teal-700/60 dark:bg-teal-950/40 dark:text-teal-200 dark:hover:bg-teal-900/50"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Phiếu nghe &amp; sửa phát âm GV (.docx)</span>
          </button>
          <button
            type="button"
            disabled={downloadingProposal}
            onClick={async () => {
              setDownloadingProposal(true);
              setError(null);
              try {
                await downloadProtectedExport(
                  '/api/export/survey-pack-docx',
                  'Bo_3_Phieu_Khao_Sat_Va_Pilot_Test_PHY_ENGLISH.docx',
                  'Bộ 3 Phiếu Khảo Sát'
                );
                setNotice('Đang tải Bộ 3 Phiếu Khảo Sát (.docx).');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Không thể tải Bộ 3 Phiếu Khảo Sát.');
              } finally {
                setDownloadingProposal(false);
              }
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-900 transition-colors hover:bg-indigo-100 disabled:opacity-60 dark:border-indigo-700/60 dark:bg-indigo-950/40 dark:text-indigo-200 dark:hover:bg-indigo-900/50"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Bộ 3 Phiếu Khảo Sát (.docx)</span>
          </button>
          <button
            type="button"
            disabled={downloadingProposal}
            onClick={async () => {
              setDownloadingProposal(true);
              setError(null);
              try {
                await downloadProposalDocx();
                setNotice('Đang tải Bản thuyết minh dự án (.docx · Phụ lục 01).');
              } catch (err) {
                setError(
                  err instanceof Error ? err.message : 'Không thể tải Bản thuyết minh dự án.'
                );
              } finally {
                setDownloadingProposal(false);
              }
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#164E78] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#123f61] disabled:opacity-60"
          >
            {downloadingProposal ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileDown className="h-3.5 w-3.5" />
            )}
            <span>{downloadingProposal ? 'Đang tạo file...' : 'Tải Bản thuyết minh (.docx)'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-[#111827]">
        {[
          ...(isAdmin
            ? [{ id: 'roles' as const, label: `Phân quyền Trợ giảng (${allUsers.length})` }]
            : []),
          { id: 'lessons' as const, label: `Giáo án giao 5 HS kiểm tra (${workspaceLessons.length})` },
          { id: 'bookings' as const, label: `Lịch Zoom & Phiếu nhận xét (${bookings.length})` },
          {
            id: 'corpus' as const,
            label: `Chuẩn hóa Kho ngữ liệu (${(mentorCorpusItems.length > 0 ? mentorCorpusItems : corpusItems.filter((c) => !c.isDemo)).length})`,
          },
          { id: 'mistakes' as const, label: `Hồ sơ lỗi sai được chia sẻ (${sharedMistakes.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[38px] rounded-lg px-3.5 py-2 text-xs font-medium ${
              tab === t.id
                ? 'bg-[#164E78] text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Đang tải dữ liệu điều phối...</span>
        </div>
      ) : (
        <>
          {tab === 'bookings' && (
            <div className="space-y-4">
              {bookings.length === 0 ? (
                <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-[#111827]">
                  Chưa có yêu cầu tập giảng Zoom nào từ giáo viên.
                </p>
              ) : (
                bookings.map((b) => (
                  <div
                    key={b.id}
                    className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                          {b.status.toUpperCase()} · {b.scheduledDate} {b.scheduledTime} ({b.durationMinutes}p)
                        </p>
                        <h3 className="mt-1 text-base font-semibold text-[#101827] dark:text-white">
                          {b.teacherName} – {b.lessonTitle}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Trọng tâm: {b.focusTopics.join(' · ')} | Trợ giảng: {b.mentorName}
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                          Đường dẫn Zoom thủ công (khi chưa tích hợp Zoom API)
                        </label>
                        <input
                          type="url"
                          value={zoomDrafts[b.id] ?? b.zoomLink ?? ''}
                          onChange={(e) =>
                            setZoomDrafts((prev) => ({ ...prev, [b.id]: e.target.value }))
                          }
                          placeholder="https://zoom.us/j/..."
                          className="mt-1 w-full min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                          Nội dung giao luyện tiếp theo
                        </label>
                        <input
                          type="text"
                          value={nextPlanDrafts[b.id] ?? b.nextPracticePlan ?? ''}
                          onChange={(e) =>
                            setNextPlanDrafts((prev) => ({ ...prev, [b.id]: e.target.value }))
                          }
                          placeholder="VD: Luyện thêm 5 công thức đọc căn thức..."
                          className="mt-1 w-full min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                        Phiếu nhận xét sau buổi tập giảng
                      </label>
                      <textarea
                        rows={2}
                        value={feedbackDrafts[b.id] ?? b.mentorFeedback ?? ''}
                        onChange={(e) =>
                          setFeedbackDrafts((prev) => ({ ...prev, [b.id]: e.target.value }))
                        }
                        placeholder="Ghi nhận điểm mạnh, lỗi phát âm / trọng âm đã sửa và đề xuất luyện tập..."
                        className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateBooking(b, 'confirmed')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#164E78] px-3.5 py-1.5 text-xs font-semibold text-white"
                      >
                        <Video className="h-3.5 w-3.5" />
                        <span>Xác nhận lịch & Lưu link Zoom</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateBooking(b, 'completed')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Hoàn thành & Gửi phiếu nhận xét</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {(tab === 'lessons' || tab === 'corpus') && (
            <div className="space-y-4">
              {/* 5-Student Collaborative Lesson Review + Error-Fix Evidence Logger */}
              {tab === 'lessons' && (
                <div className="space-y-4 rounded-2xl border border-[#164E78]/25 bg-white p-5 dark:border-[#38BDF8]/30 dark:bg-[#111827]">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="flex items-center gap-2 text-sm font-semibold text-[#101827] dark:text-white">
                        <Users className="h-4 w-4 text-[#164E78] dark:text-[#38BDF8]" />
                        <span>
                          Giao đồng kiểm tra cả {workspaceLessons.length} bài cho 05 học sinh &amp; Lập Bộ Phiếu Minh chứng sửa lỗi
                        </span>
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Mỗi bạn phụ trách 01 lớp chuyên sâu xuyên suốt cả {workspaceLessons.length} bài; chuyển tab từng bài bên dưới để điền lỗi đã sửa (tự động lưu), sau đó xuất 1 file Word gồm Trang giao việc tổng hợp + đủ {workspaceLessons.length} phiếu chi tiết tách trang.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={handleAssignAllLessonsToFiveStudents}
                          disabled={assigningAll}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                        >
                          {assigningAll ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Send className="h-3.5 w-3.5" />
                          )}
                          <span>
                            Giao đồng kiểm tra cả {workspaceLessons.length} bài cho 05 HS
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleExportMultiLessonPackDocx}
                        disabled={exportingPack}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#123f61] disabled:opacity-60"
                      >
                        {exportingPack ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <FileDown className="h-3.5 w-3.5" />
                        )}
                        <span>
                          Xuất Bộ Phiếu Cả {workspaceLessons.length} Bài (.docx)
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportEvidenceDocx()}
                        disabled={exportingEvidence}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#164E78]/35 bg-[#164E78]/5 px-3 py-1.5 text-xs font-semibold text-[#164E78] hover:bg-[#164E78]/10 disabled:opacity-60 dark:border-[#38BDF8]/40 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                      >
                        {exportingEvidence ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <FileDown className="h-3.5 w-3.5" />
                        )}
                        <span>Xuất Phiếu 1 bài đang chọn</span>
                      </button>
                      <button
                        type="button"
                        disabled={downloadingProposal}
                        onClick={async () => {
                          setDownloadingProposal(true);
                          setError(null);
                          try {
                            await downloadProtectedExport(
                              '/api/export/lesson-review-pack-docx',
                              'Bo_Phieu_5HS_Kiem_Tra_Ca_4_Bai_Giao_An_Song_Ngu.docx',
                              'Bộ Mẫu Trống 4 Bài'
                            );
                            setNotice('Đang tải Bộ Mẫu Trống 4 Bài (.docx).');
                          } catch (err) {
                            setError(err instanceof Error ? err.message : 'Không thể tải Bộ Mẫu Trống 4 Bài.');
                          } finally {
                            setDownloadingProposal(false);
                          }
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#164E78] hover:text-[#164E78] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        <span>Tải Bộ Mẫu Trống 4 Bài (.docx)</span>
                      </button>
                    </div>
                  </div>

                  {/* Lesson Switcher Tabs for Multi-Lesson Evidence Logging */}
                  {workspaceLessons.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Chọn bài đang kiểm tra &amp; ghi nhật ký lỗi ({workspaceLessons.length} bài được giao cho cả 5 HS):
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {workspaceLessons.map((plan, idx) => {
                          const isSelected = plan.id === activeEvidenceLessonId;
                          const errCnt = countFilledErrors(plan.id);
                          return (
                            <button
                              key={plan.id}
                              type="button"
                              onClick={() => selectEvidenceLesson(plan)}
                              className={`flex flex-col items-start rounded-xl border p-2.5 text-left text-xs transition-colors ${
                                isSelected
                                  ? 'border-[#164E78] bg-[#164E78]/10 ring-1 ring-[#164E78]/30 dark:border-[#38BDF8] dark:bg-[#38BDF8]/15'
                                  : 'border-slate-200 bg-slate-50/70 hover:border-[#164E78]/40 dark:border-slate-800 dark:bg-slate-900/50'
                              }`}
                            >
                              <div className="flex w-full items-center justify-between gap-1">
                                <span className="font-mono-tabular text-[10px] font-bold text-[#164E78] dark:text-[#38BDF8]">
                                  BÀI {idx + 1}/{workspaceLessons.length} · LỚP {plan.grade}
                                </span>
                                <span
                                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                                    errCnt > 0
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                  }`}
                                >
                                  {errCnt} lỗi
                                </span>
                              </div>
                              <span className="mt-1 line-clamp-2 font-semibold text-[#101827] dark:text-white">
                                {plan.title}
                              </span>
                              <span className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                                {plan.isDemo
                                  ? 'Bài mẫu dự án · 5 HS rà soát'
                                  : plan.sharedForReview
                                    ? '✓ Đã giao 5 HS trên đám mây'
                                    : 'Chưa bật chia sẻ 5 HS'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 5 Student Checkboxes */}
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                    {FIVE_STUDENT_LAYERS.map((s) => {
                      const active = checkedStudents.includes(s.name);
                      return (
                        <label
                          key={s.name}
                          className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3 text-xs transition-colors ${
                            active
                              ? 'border-[#164E78]/40 bg-[#164E78]/5 dark:border-[#38BDF8]/40 dark:bg-[#38BDF8]/10'
                              : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={active}
                              onChange={() =>
                                setCheckedStudents((prev) =>
                                  prev.includes(s.name)
                                    ? prev.filter((n) => n !== s.name)
                                    : [...prev, s.name]
                                )
                              }
                              className="h-4 w-4 rounded accent-[#164E78]"
                            />
                            <span className="font-semibold text-[#101827] dark:text-white">
                              {s.name}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium text-[#0369A1] dark:text-[#38BDF8]">
                            {s.cred}
                          </span>
                          <span className="text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                            {s.layer}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  {/* Lesson Metadata for Evidence Sheet */}
                  <div className="grid gap-2.5 sm:grid-cols-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        Tên bài học đang nhập lỗi
                      </label>
                      <input
                        type="text"
                        value={evidenceLessonTitle}
                        onChange={(e) => setEvidenceLessonTitle(e.target.value)}
                        placeholder="VD: Bài 10: Sự rơi tự do"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        Khối lớp Vật lí
                      </label>
                      <select
                        value={evidenceGrade}
                        onChange={(e) => setEvidenceGrade(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      >
                        <option value="10">Vật lí 10</option>
                        <option value="11">Vật lí 11</option>
                        <option value="12">Vật lí 12</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        Giáo viên gửi giáo án gốc
                      </label>
                      <input
                        type="text"
                        value={evidenceTeacher}
                        onChange={(e) => setEvidenceTeacher(e.target.value)}
                        placeholder="VD: Cô Nguyễn Thị A"
                        className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Interactive Error-Fix Rows */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#101827] dark:text-white">
                        Nhật ký lỗi bản nháp AI đã phát hiện &amp; sửa ({evidenceErrors.length} dòng)
                      </p>
                      <button
                        type="button"
                        onClick={handleAddEvidenceError}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#164E78]/30 bg-[#164E78]/5 px-2.5 py-1 text-[11px] font-semibold text-[#164E78] hover:bg-[#164E78]/10 dark:border-[#38BDF8]/40 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Thêm dòng lỗi mới</span>
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {evidenceErrors.map((row, idx) => (
                        <div
                          key={row.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50"
                        >
                          <div className="grid gap-2 sm:grid-cols-12 text-xs">
                            <div className="sm:col-span-4">
                              <label className="block text-[10px] font-medium text-slate-500">
                                #{idx + 1} · Vị trí / Mục trong giáo án
                              </label>
                              <input
                                type="text"
                                value={row.location}
                                onChange={(e) =>
                                  handleUpdateEvidenceError(row.id, 'location', e.target.value)
                                }
                                placeholder="VD: Hoạt động 2 / Công thức #3"
                                className="mt-0.5 w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-medium text-slate-500">
                                Nhóm lỗi
                              </label>
                              <select
                                value={row.category}
                                onChange={(e) =>
                                  handleUpdateEvidenceError(row.id, 'category', e.target.value)
                                }
                                className="mt-0.5 w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              >
                                {ERROR_CATEGORIES.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {cat}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="sm:col-span-4">
                              <label className="block text-[10px] font-medium text-slate-500">
                                Học sinh phát hiện &amp; sửa
                              </label>
                              <select
                                value={row.reviewerName}
                                onChange={(e) =>
                                  handleUpdateEvidenceError(row.id, 'reviewerName', e.target.value)
                                }
                                className="mt-0.5 w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              >
                                {FIVE_STUDENT_LAYERS.map((s) => (
                                  <option key={s.name} value={s.name}>
                                    {s.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="flex items-end justify-end sm:col-span-1">
                              <button
                                type="button"
                                onClick={() => handleRemoveEvidenceError(row.id)}
                                disabled={evidenceErrors.length <= 1}
                                title="Xóa dòng lỗi này"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:border-red-300 hover:text-red-600 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="sm:col-span-4">
                              <label className="block text-[10px] font-medium text-slate-500">
                                Bản nháp AI tạo (Trước khi sửa)
                              </label>
                              <textarea
                                rows={2}
                                value={row.aiOriginal}
                                onChange={(e) =>
                                  handleUpdateEvidenceError(row.id, 'aiOriginal', e.target.value)
                                }
                                placeholder="Dán câu/thuật ngữ AI dịch chưa chuẩn..."
                                className="mt-0.5 w-full rounded-md border border-slate-200 bg-white p-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <label className="block text-[10px] font-medium text-slate-500">
                                Lỗi phát hiện &amp; Lí do cần sửa
                              </label>
                              <textarea
                                rows={2}
                                value={row.issueReason}
                                onChange={(e) =>
                                  handleUpdateEvidenceError(row.id, 'issueReason', e.target.value)
                                }
                                placeholder="VD: Thiếu điều kiện áp dụng / Sai trọng âm..."
                                className="mt-0.5 w-full rounded-md border border-slate-200 bg-white p-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <label className="block text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                                Bản đã sửa chuẩn (Sau khi sửa)
                              </label>
                              <textarea
                                rows={2}
                                value={row.correctedText}
                                onChange={(e) =>
                                  handleUpdateEvidenceError(row.id, 'correctedText', e.target.value)
                                }
                                placeholder="Ghi câu/công thức/IPA đã chuẩn hóa..."
                                className="mt-0.5 w-full rounded-md border border-emerald-200 bg-emerald-50/40 p-1.5 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-white"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 7-Point Quality Moderation Checklist */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#101827] dark:text-white">
                  <ClipboardCheck className="h-4 w-4 text-[#164E78] dark:text-[#38BDF8]" />
                  <span>Bộ tiêu chí kiểm duyệt 7 điểm của PHY-ENGLISH</span>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {MODERATION_CHECKLIST.map((item) => (
                    <label
                      key={item}
                      className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300"
                    >
                      <input
                        type="checkbox"
                        checked={checkedCriteria.includes(item)}
                        onChange={() =>
                          setCheckedCriteria((prev) =>
                            prev.includes(item)
                              ? prev.filter((c) => c !== item)
                              : [...prev, item]
                          )
                        }
                        className="h-4 w-4 rounded accent-[#164E78]"
                      />
                      <span>{item}</span>
                    </label>
                  ))}
                </div>
              </div>

              {tab === 'lessons' ? (
                workspaceLessons.length === 0 ? (
                  <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-[#111827]">
                    Hiện chưa có giáo án nào trong danh sách kiểm duyệt.
                  </p>
                ) : (
                  workspaceLessons.map((plan, planIdx) => {
                    const isCompareOpen = expandedCompareId === plan.id;
                    const errCountForPlan = countFilledErrors(plan.id);
                    return (
                      <div
                        key={plan.id}
                        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="space-y-1.5">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-mono-tabular font-bold text-[#164E78] dark:text-[#38BDF8]">
                                Bài {planIdx + 1}/{workspaceLessons.length}
                              </span>{' '}
                              · {plan.isDemo ? 'Giáo án mẫu dự án' : `Giáo viên: ${plan.ownerName || plan.ownerId}`} · Vật lí {plan.grade} · {plan.textbook} ·{' '}
                              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                {errCountForPlan} lỗi đã ghi minh chứng
                              </span>
                            </p>
                            <h3 className="text-base font-semibold text-[#101827] dark:text-white">
                              {plan.title}
                            </h3>
                            <LessonReviewBadge lesson={plan} variant="compact" />
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                selectEvidenceLesson(plan);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>Điền lỗi bài này</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCompareId((prev) => (prev === plan.id ? null : plan.id))
                              }
                              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-[#164E78]/30 bg-[#164E78]/5 px-3 py-1.5 text-xs font-semibold text-[#164E78] hover:bg-[#164E78]/10 dark:border-[#38BDF8]/40 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                            >
                              <Columns2 className="h-3.5 w-3.5" />
                              <span>
                                {isCompareOpen
                                  ? 'Thu gọn đối chiếu bản gốc'
                                  : 'Mở đối chiếu giáo án gốc'}
                              </span>
                            </button>
                          </div>
                        </div>

                        {isCompareOpen && (
                          <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 lg:grid-cols-2 dark:border-slate-800 dark:bg-slate-900/60">
                            <div>
                              <p className="text-xs font-semibold text-[#101827] dark:text-white">
                                Giáo án gốc tiếng Việt ({(plan.sourceText || '').length.toLocaleString('vi-VN')} kí tự)
                              </p>
                              <pre className="mt-2 max-h-80 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300">
                                {plan.sourceText || 'Nội dung gốc tương ứng các mục tiếng Việt ở cột đối chiếu bên phải.'}
                              </pre>
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                                Bản song ngữ đã chuyển đổi ({plan.bilingualSections.length} mục · {plan.terms.length} thuật ngữ · {plan.formulas.length} công thức)
                              </p>
                              <div className="mt-2 max-h-80 space-y-2.5 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-[#111827]">
                                {plan.bilingualSections.map((sec, idx) => (
                                  <div
                                    key={sec.id || idx}
                                    className="border-b border-slate-100 pb-2.5 last:border-b-0 last:pb-0 dark:border-slate-800"
                                  >
                                    <p className="font-semibold text-[#101827] dark:text-white">
                                      {idx + 1}. {sec.headingVi} / {sec.headingEn}
                                    </p>
                                    <p className="mt-1 whitespace-pre-line text-slate-600 dark:text-slate-400">
                                      {sec.contentVi}
                                    </p>
                                    <p className="mt-1 whitespace-pre-line text-[#164E78] dark:text-[#38BDF8]">
                                      {sec.contentEn}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        <textarea
                          rows={2}
                          value={reviewNoteDrafts[plan.id] ?? plan.reviewNotes ?? ''}
                          onChange={(e) =>
                            setReviewNoteDrafts((prev) => ({ ...prev, [plan.id]: e.target.value }))
                          }
                          placeholder="Ghi kết quả đối chiếu với giáo án gốc giáo viên gửi (ví dụ: Đã đối chiếu đủ tiến trình bài dạy, công thức và thuật ngữ)..."
                          className="w-full rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <div className="flex flex-wrap gap-2">
                          {!plan.isDemo && (
                            <button
                              type="button"
                              onClick={() => handleApproveLesson(plan, 'mentor_reviewed')}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                            >
                              <FileCheck2 className="h-3.5 w-3.5" />
                              <span>
                                Gắn mác: Đồng kiểm tra ({checkedStudents.length}/5 HS) đối chiếu bản gốc
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleExportEvidenceDocx(plan)}
                            disabled={exportingEvidence}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#164E78]/35 bg-[#164E78]/5 px-3 py-1.5 text-xs font-semibold text-[#164E78] hover:bg-[#164E78]/10 disabled:opacity-60 dark:border-[#38BDF8]/40 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]"
                          >
                            <FileDown className="h-3.5 w-3.5" />
                            <span>Xuất Phiếu Minh chứng (.docx) bài này</span>
                          </button>
                          {!plan.isDemo && (profile?.role === 'guiding_teacher' || isAdmin) && (
                            <button
                              type="button"
                              onClick={() => handleApproveLesson(plan, 'teacher_verified')}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Xác nhận chuyên môn Vật lí (GV hướng dẫn)</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )
              ) : (
                <div className="space-y-3">
                  {(mentorCorpusItems.length > 0
                    ? mentorCorpusItems
                    : corpusItems.filter((c) => !c.isDemo)
                  ).map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#111827]"
                      >
                        <div>
                          <p className="text-xs text-slate-500">
                            Vật lí {item.grade} · {item.lessonName} · Trạng thái: {item.status}
                          </p>
                          <p className="mt-1 text-sm font-semibold text-[#101827] dark:text-white">
                            {item.titleEn} — {item.titleVi}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await handleApproveCorpus(item, 'mentor_reviewed');
                              await loadWorkspaceData();
                            }}
                            className="min-h-[36px] rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Trợ giảng duyệt
                          </button>
                          {(profile?.role === 'guiding_teacher' || isAdmin) && (
                            <button
                              type="button"
                              onClick={async () => {
                                await handleApproveCorpus(item, 'teacher_verified');
                                await loadWorkspaceData();
                              }}
                              className="min-h-[36px] rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              GV xác nhận chuyên môn
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  {(mentorCorpusItems.length > 0
                    ? mentorCorpusItems
                    : corpusItems.filter((c) => !c.isDemo)
                  ).length === 0 && (
                    <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-[#111827]">
                      Chưa có học liệu người dùng đóng góp cần kiểm duyệt.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'mistakes' && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#111827]">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#101827] dark:text-white">
                    <Headphones className="h-4 w-4 text-[#164E78] dark:text-[#38BDF8]" />
                    <span>Nghe lỗi phát âm &amp; Nhập hướng dẫn sửa cho giáo viên (Lớp 3)</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Hiển thị {sharedMistakes.length} lỗi giáo viên đã bật chia sẻ (
                    <span className="font-semibold text-[#164E78] dark:text-[#38BDF8]">
                      {sharedMistakes.filter((item) => Boolean(item.audioDataUrl)).length} mục có kèm đoạn ghi âm
                    </span>
                    ). Trợ giảng bấm nghe trực tiếp giọng đọc giáo viên gửi và nhập mẹo khẩu hình/trọng âm — phản hồi hiện ngay trong Sổ tay lỗi sai của giáo viên.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadWorkspaceData}
                  disabled={loading}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Làm mới</span>
                </button>
              </div>

              {sharedMistakes.length === 0 ? (
                <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-[#111827]">
                  Chưa có mục lỗi nào được giáo viên chủ động chia sẻ hoặc gửi kèm đoạn ghi âm cho trợ giảng.
                </p>
              ) : (
                sharedMistakes.map((m) => {
                  const draftValue = mistakeCoachingDrafts[m.id] ?? m.mentorCoachingNote ?? '';
                  const isSavingThis = savingCoachingId === m.id;
                  return (
                    <div
                      key={m.id}
                      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs dark:border-slate-800 dark:bg-[#111827]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#101827] dark:text-white">
                            {m.ownerName || 'Giáo viên Vật lí'}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="font-semibold text-[#164E78] dark:text-[#38BDF8]">
                            {m.category} · {m.lessonTitle || 'Vật lí THPT'}
                          </span>
                          {m.needsMentorSupport && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">·</span>
                              <span className="font-medium text-amber-700 dark:text-amber-400">
                                Ưu tiên cần trợ giảng sửa
                              </span>
                            </>
                          )}
                        </div>
                        {m.audioDataUrl && (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-[#164E78]/30 bg-[#164E78]/10 px-2.5 py-1 text-[11px] font-semibold text-[#164E78] dark:border-[#38BDF8]/40 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]">
                            <Headphones className="h-3 w-3" />
                            <span>
                              Có ghi âm giáo viên gửi
                              {m.audioDurationSec ? ` (~${Math.round(m.audioDurationSec)}s)` : ''}
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="grid gap-3 md:grid-cols-2">
                        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60">
                          <p className="text-[11px] text-slate-500">Giáo viên đã nói:</p>
                          <p className="mt-0.5 text-sm text-slate-800 dark:text-slate-200">
                            {m.spokenContent}
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/60">
                          <p className="text-[11px] text-[#164E78] dark:text-[#38BDF8]">
                            Câu / Thuật ngữ chuẩn cần đạt:
                          </p>
                          <p className="mt-0.5 text-sm font-semibold text-[#101827] dark:text-white">
                            {m.suggestedCorrection}
                          </p>
                        </div>
                      </div>

                      {m.explanationVi && (
                        <p className="text-slate-600 dark:text-slate-400">
                          Nhận xét AI ban đầu: {m.explanationVi}
                        </p>
                      )}

                      {m.audioDataUrl ? (
                        <div className="space-y-2 rounded-xl border border-[#164E78]/20 bg-[#164E78]/5 p-3.5 dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10">
                          <p className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                            Đoạn ghi âm giáo viên chủ động gửi để trợ giảng nghe &amp; chẩn đoán lỗi:
                          </p>
                          <audio controls src={m.audioDataUrl} className="h-10 w-full max-w-lg" />
                        </div>
                      ) : (
                        <p className="text-[11px] italic text-slate-500 dark:text-slate-400">
                          Mục này giáo viên chỉ chia sẻ nội dung chữ (không đính kèm bản ghi âm).
                        </p>
                      )}

                      <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101827] dark:text-white">
                            <MessageSquareText className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Hướng dẫn sửa phát âm của Trợ giảng (gửi về Sổ tay giáo viên):</span>
                          </label>
                          {m.mentorCoachedBy && (
                            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                              Đã hướng dẫn bởi {m.mentorCoachedBy}
                              {m.mentorCoachedAt
                                ? ` · ${new Date(m.mentorCoachedAt).toLocaleDateString('vi-VN')}`
                                : ''}
                            </span>
                          )}
                        </div>
                        <textarea
                          rows={3}
                          value={draftValue}
                          onChange={(e) =>
                            setMistakeCoachingDrafts((prev) => ({
                              ...prev,
                              [m.id]: e.target.value,
                            }))
                          }
                          placeholder="VD: Thầy/cô đang nhấn nhầm âm đầu hoặc bỏ phụ âm cuối /s, t/. Mẹo sửa: tách âm tiết tiếng Việt dễ nhớ, đặt đầu lưỡi chạm chân răng rồi đọc chậm 0,85x 3 lần..."
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-[#101827] focus:border-[#164E78] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={isSavingThis || !draftValue.trim()}
                            onClick={async () => {
                              const note = draftValue.trim();
                              if (!note) return;
                              setError(null);
                              setSavingCoachingId(m.id);
                              try {
                                const saved = await saveMentorMistakeCoaching(
                                  m.id,
                                  note,
                                  effectiveName
                                );
                                setSharedMistakes((prev) =>
                                  prev.map((item) =>
                                    item.id === m.id ? { ...item, ...saved } : item
                                  )
                                );
                                setNotice(
                                  'Đã lưu hướng dẫn sửa phát âm. Giáo viên sẽ thấy ngay trong Sổ tay lỗi sai.'
                                );
                              } catch (err) {
                                setError(
                                  err instanceof Error
                                    ? err.message
                                    : 'Không thể lưu hướng dẫn sửa phát âm.'
                                );
                              } finally {
                                setSavingCoachingId(null);
                              }
                            }}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                          >
                            {isSavingThis ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Send className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {m.mentorCoachingNote
                                ? 'Cập nhật hướng dẫn sửa'
                                : 'Lưu hướng dẫn sửa cho giáo viên'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
          {tab === 'roles' && isAdmin && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#101827] dark:text-white">
                    <Users className="h-4 w-4 text-[#164E78] dark:text-[#38BDF8]" />
                    <span>Cấp quyền Học sinh trợ giảng &amp; Giáo viên hướng dẫn</span>
                  </div>
                  <button
                    type="button"
                    onClick={loadWorkspaceData}
                    disabled={loading}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>Làm mới danh sách</span>
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                  Mọi học sinh/giáo viên sau khi bấm <strong>Đăng nhập Google</strong> lần đầu sẽ xuất hiện ngay tại đây. Quản trị viên chọn vai trò <strong>Học sinh trợ giảng</strong> cho 5 học sinh sáng lập hoặc <strong>Giáo viên hướng dẫn</strong> cho cô cố vấn.
                </p>

                <div className="mt-4 space-y-2.5">
                  {allUsers.length === 0 ? (
                    <p className="text-xs text-slate-500">Chưa có tài khoản người dùng nào khác đăng nhập.</p>
                  ) : (
                    allUsers.map((u) => (
                      <div
                        key={u.uid}
                        className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#101827] dark:text-white">
                            {u.displayName}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {u.email}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={u.role}
                            disabled={
                              updatingRoleUid === u.uid ||
                              u.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
                            }
                            onChange={(e) =>
                              handleChangeUserRole(u, e.target.value as UserRole)
                            }
                            className="min-h-[38px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#101827] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          >
                            <option value="teacher">Giáo viên Vật lí</option>
                            <option value="mentor">Học sinh trợ giảng</option>
                            <option value="guiding_teacher">Giáo viên hướng dẫn</option>
                            <option value="admin">Quản trị viên</option>
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

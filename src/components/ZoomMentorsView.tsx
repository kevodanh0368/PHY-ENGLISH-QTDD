import { useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Video,
  XCircle,
} from 'lucide-react';
import { FOUNDING_STUDENTS, GUIDING_TEACHER } from '../data/demoData';
import type { LessonPlan, ZoomBooking } from '../types/phyEnglish';

interface ZoomMentorsViewProps {
  lessons: LessonPlan[];
  bookings: ZoomBooking[];
  teacherName: string;
  isAuthenticated: boolean;
  onCreateBooking: (
    booking: Omit<ZoomBooking, 'id' | 'teacherId' | 'status' | 'createdAt' | 'updatedAt' | 'isDemo'>
  ) => Promise<void>;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onRequestSignIn: () => void;
}

const FOCUS_OPTIONS = [
  'Sửa phát âm',
  'Sửa trọng âm',
  'Điều chỉnh ngữ điệu',
  'Luyện thuật ngữ',
  'Đọc công thức',
  'Phát biểu định luật',
  'Tập giảng',
  'Hỏi đáp bất ngờ',
  'Luyện xử lí tình huống',
];

const STATUS_LABEL_VI: Record<string, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  completed: 'Đã hoàn thành',
  rescheduled: 'Đã đổi lịch',
  cancelled: 'Đã hủy',
};

export function ZoomMentorsView({
  lessons,
  bookings,
  teacherName,
  isAuthenticated,
  onCreateBooking,
  onCancelBooking,
  onRequestSignIn,
}: ZoomMentorsViewProps) {
  const [selectedLessonId, setSelectedLessonId] = useState(lessons[0]?.id || '');
  const [selectedMentorId, setSelectedMentorId] = useState('auto');
  const [focusTopics, setFocusTopics] = useState<string[]>(['Sửa phát âm', 'Tập giảng']);
  const [scheduledDate, setScheduledDate] = useState('2026-12-22');
  const [scheduledTime, setScheduledTime] = useState('20:00');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [shareMistakeProfile, setShareMistakeProfile] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [uploadedAvatars, setUploadedAvatars] = useState<Record<string, string>>({});
  const [showFreeFallPlan, setShowFreeFallPlan] = useState(false);

  const toggleTopic = (topic: string) => {
    setFocusTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleAvatarUpload = (memberId: string, file: File) => {
    const url = URL.createObjectURL(file);
    setUploadedAvatars((prev) => ({ ...prev, [memberId]: url }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!isAuthenticated) {
      setError(
        'Thầy/cô cần đăng nhập tài khoản Google để hệ thống lưu yêu cầu đặt lịch thật vào cơ sở dữ liệu (không giả lập đặt lịch thành công).'
      );
      return;
    }

    if (focusTopics.length === 0) {
      setError('Vui lòng chọn ít nhất một nội dung cần trợ giảng hỗ trợ.');
      return;
    }

    const chosenLesson = lessons.find((l) => l.id === selectedLessonId) || lessons[0];
    const chosenMentor = FOUNDING_STUDENTS.find((s) => s.id === selectedMentorId);

    setSubmitting(true);
    try {
      await onCreateBooking({
        teacherName: teacherName || 'Giáo viên Vật lí',
        lessonId: chosenLesson?.id || '',
        lessonTitle: chosenLesson?.title || 'Giáo án Vật lí song ngữ',
        mentorId: chosenMentor ? chosenMentor.id : 'auto',
        mentorName: chosenMentor
          ? `${chosenMentor.name} (${chosenMentor.credential})`
          : 'Hệ thống điều phối 5 học sinh trợ giảng',
        focusTopics,
        scheduledDate,
        scheduledTime,
        durationMinutes,
        shareMistakeProfile,
        notes: notes.trim(),
      });
      setNotes('');
      setSuccessMsg(
        'Yêu cầu tập giảng Zoom đã được lưu thực tế với trạng thái "Chờ xác nhận". Trợ giảng sẽ xác nhận và cập nhật đường dẫn Zoom trong lịch hẹn.'
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể gửi yêu cầu đặt lịch lúc này. Vui lòng thử lại.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <p className="text-xs font-medium text-[#164E78] dark:text-[#38BDF8]">
          Điểm khác biệt cốt lõi · AI không thay thế con người
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-[#101827] dark:text-white">
          Phòng tập giảng trực tiếp qua Zoom cùng 5 học sinh trợ giảng
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Trực tiếp tập giảng, sửa phát âm, ngữ điệu và luyện hỏi đáp bất ngờ cùng đội ngũ 5 học sinh IELTS 7.0–8.0 Trường THPT Quang Trung – Đống Đa, dưới sự giám sát chuyên môn của {GUIDING_TEACHER.name}.
        </p>
      </div>

      {/* 30-Min Rehearsal Protocol */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#101827] dark:text-white">
            Quy trình chuẩn buổi tập giảng 30 phút (có thể tùy chỉnh thời lượng)
          </h2>
          <span className="font-mono-tabular text-xs font-medium text-[#164E78] dark:text-[#38BDF8]">
            5p → 10p → 10p → 5p
          </span>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { time: '05 phút đầu', title: 'Sửa lỗi trọng tâm', desc: 'Rà nhanh các thuật ngữ, công thức và lỗi từ Sổ tay lỗi sai giáo viên đã chia sẻ.' },
            { time: '10 phút tiếp', title: 'Giáo viên tập giảng', desc: 'Giáo viên trình bày đoạn bài giảng quan trọng như đang đứng lớp thật.' },
            { time: '10 phút tương tác', title: 'Học sinh hỏi đáp', desc: 'Học sinh trợ giảng đóng vai người học đặt câu hỏi bất ngờ và tương tác tự nhiên.' },
            { time: '05 phút cuối', title: 'Nhận xét & Giao bài', desc: 'Tổng hợp nhận xét phát âm, ngữ điệu và đề xuất nội dung ôn tiếp theo.' },
          ].map((step) => (
            <div key={step.title} className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <p className="font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                {step.time}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#101827] dark:text-white">
                {step.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Sample 30-Min Reverse Mentoring Zoom Plan: Free Fall (Vật lí 10) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Giáo án Zoom mẫu cho Học sinh trợ giảng · Reverse Mentoring</span>
            </p>
            <h2 className="text-base font-semibold text-[#101827] dark:text-white">
              Kịch bản 30 phút đồng hành bài: Sự rơi tự do (Free Fall · Vật lí 10)
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Gồm lời thoại mở đầu, 10 thuật ngữ lõi kèm IPA &amp; lỗi hay gặp, 4 công thức đọc chuẩn, khung 5 câu giảng mẫu, 2 tình huống đóng vai quan niệm sai và phiếu tổng kết 3 dòng.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFreeFallPlan((v) => !v)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-[#164E78] hover:bg-[#164E78]/5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {showFreeFallPlan ? (
                <>
                  <ChevronUp className="h-4 w-4" />
                  <span>Thu gọn kịch bản</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4" />
                  <span>Xem kịch bản trực tiếp</span>
                </>
              )}
            </button>
          </div>
        </div>

        {showFreeFallPlan && (
          <div className="mt-5 space-y-5 border-t border-slate-200 pt-5 text-xs dark:border-slate-800">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
              <strong>Nguyên tắc vàng Trợ giảng ngược:</strong> Học sinh không dạy lại kiến thức Vật lí mà chỉ đồng hành chỉnh phát âm thuật ngữ, cách đọc công thức, ngữ điệu đứng lớp và phản xạ hỏi–đáp tiếng Anh.
            </div>

            {/* 6-part timeline */}
            <div>
              <h3 className="mb-2 text-sm font-semibold text-[#101827] dark:text-white">
                1. Tiến trình 6 phần (30 phút)
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { t: '03p · Mở đầu', d: 'Chào thầy/cô, chốt trọng tâm (thí nghiệm ống Newton, công thức hay chạy cả bài), chia sẻ Tab Giáo án 2 cột.' },
                  { t: '07p · 10 thuật ngữ lõi', d: 'Đọc mẫu 2 lần (chậm + tự nhiên), thầy/cô lặp lại; khen trước, chỉ sửa 1–2 âm quan trọng nhất.' },
                  { t: '05p · 4 công thức', d: 'Luyện đọc miệng g ≈ 9,8 m/s², v = gt, h = ½gt², v² = 2gh; chú ý "point" & "meters per second squared".' },
                  { t: '08p · Tập giảng 3p', d: 'Tắt micro nghe thầy/cô giảng liền mạch 3 phút, sau đó góp ý theo công thức 2 khen – 1 chỉnh – 1 mẹo.' },
                  { t: '05p · Đóng vai HS hỏi', d: 'Đóng vai HS lớp 10 hỏi 2 quan niệm sai kinh điển để thầy/cô luyện phản xạ giải thích ngắn gọn.' },
                  { t: '02p · Phiếu tổng kết', d: 'Dán Phiếu tổng kết 3 dòng (điểm tốt – 3 từ cần ôn – 1 mẹo đứng lớp) vào Chat Zoom.' },
                ].map((item) => (
                  <div
                    key={item.t}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <p className="font-semibold text-[#164E78] dark:text-[#38BDF8]">{item.t}</p>
                    <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">{item.d}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 10 terms */}
            <div>
              <h3 className="mb-2 text-sm font-semibold text-[#101827] dark:text-white">
                2. Bảng 10 thuật ngữ lõi &amp; lỗi hay gặp
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Thuật ngữ</th>
                      <th className="px-3 py-2 font-semibold">IPA</th>
                      <th className="px-3 py-2 font-semibold">Nghĩa Vật lí</th>
                      <th className="px-3 py-2 font-semibold">Lưu ý chỉnh phát âm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {[
                      ['Free fall', '/friː fɔːl/', 'Sự rơi tự do', 'Kéo dài /iː/ ở free, tròn môi /ɔː/ ở fall'],
                      ['Gravity', '/ˈɡræv.ə.ti/', 'Trọng lực', 'Nhấn âm 1 GRA-vi-ty'],
                      ['Air resistance', '/eə rɪˈzɪs.təns/', 'Lực cản không khí', 'Nhấn âm 2 re-SIS-tance, bật /-s/ cuối'],
                      ['Vacuum', '/ˈvæk.juːm/', 'Chân không', 'Đọc VÁC-kiu-ầm (không đọc va-cum)'],
                      ['Acceleration', '/əkˌsel.əˈreɪ.ʃən/', 'Gia tốc', 'Nhấn âm 4 ac-ce-le-RA-tion'],
                      ['Constant', '/ˈkɒn.stənt/', 'Không đổi', 'Giữ rõ cụm /-st-/ và âm cuối /-t/'],
                      ['Velocity', '/vəˈlɒs.ə.ti/', 'Vận tốc', 'Nhấn âm 2 ve-LO-ci-ty'],
                      ['Feather', '/ˈfeð.ər/', 'Lông chim', 'Âm /ð/ đặt nhẹ đầu lưỡi giữa hai hàm răng'],
                      ['Simultaneously', '/ˌsɪm.əlˈteɪ.ni.əs.li/', 'Đồng thời', 'Có thể thay bằng cụm dễ hơn: "at the same time"'],
                      ['Vertically downwards', '/ˈvɜː.tɪ.kli ˈdaʊn.wədz/', 'Thẳng đứng hướng xuống', 'Nhấn VER-ti-cally, giữ /-z/ cuối'],
                    ].map(([term, ipa, vi, note]) => (
                      <tr key={term} className="bg-white dark:bg-[#111827]">
                        <td className="px-3 py-2 font-semibold text-[#101827] dark:text-white">{term}</td>
                        <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-300">{ipa}</td>
                        <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{vi}</td>
                        <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Formulas & Roleplays */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
                  3. Cách đọc 4 công thức &amp; đơn vị
                </h3>
                <ul className="mt-2 space-y-1.5 text-slate-700 dark:text-slate-300">
                  <li><strong>g ≈ 9,8 m/s²:</strong> &ldquo;g is approximately nine point eight meters per second squared.&rdquo;</li>
                  <li><strong>v = g · t:</strong> &ldquo;Velocity v equals g times t.&rdquo;</li>
                  <li><strong>h = ½gt²:</strong> &ldquo;Distance h equals one half g t squared.&rdquo;</li>
                  <li><strong>v² = 2gh:</strong> &ldquo;v squared equals two g h.&rdquo;</li>
                </ul>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
                  4. Hai tình huống đóng vai quan niệm sai
                </h3>
                <ul className="mt-2 space-y-2 text-slate-700 dark:text-slate-300">
                  <li>
                    <strong>HS hỏi 1 (Khối lượng):</strong> &ldquo;Does a 5-kg iron ball fall faster than a 1-kg ball?&rdquo;
                    <br />
                    <span className="text-emerald-700 dark:text-emerald-400">Gợi ý:</span> &ldquo;In a vacuum, with no air resistance, both have the same acceleration g, so they fall at the same rate.&rdquo;
                  </li>
                  <li>
                    <strong>HS hỏi 2 (Vận tốc hay gia tốc không đổi):</strong> &ldquo;During free fall, is the velocity constant?&rdquo;
                    <br />
                    <span className="text-emerald-700 dark:text-emerald-400">Gợi ý:</span> &ldquo;The acceleration g is constant, not the velocity. Velocity increases by about 9.8 m/s every second.&rdquo;
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Founding Team Cards (Monogram Avatars + Optional Real Photo Upload) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#101827] dark:text-white">
            Đội ngũ 5 học sinh trợ giảng & Giáo viên hướng dẫn
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Sử dụng ảnh đại diện chữ cái hoặc tải ảnh thật lên từ thiết bị
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FOUNDING_STUDENTS.map((m) => (
            <div
              key={m.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <div className="relative shrink-0">
                    {uploadedAvatars[m.id] ? (
                      <img
                        src={uploadedAvatars[m.id]}
                        alt={m.name}
                        className="h-12 w-12 rounded-xl object-cover"
                      />
                    ) : (
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl text-sm font-bold text-white ${m.accentTone}`}
                      >
                        {m.initials}
                      </div>
                    )}
                    <label
                      className="absolute -right-1.5 -bottom-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-xs hover:text-[#164E78] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      title="Tải ảnh thật lên"
                    >
                      <ImagePlus className="h-3 w-3" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleAvatarUpload(m.id, f);
                        }}
                      />
                    </label>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
                      {m.name}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-[#164E78] dark:text-[#38BDF8]">
                      {m.credential}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{m.roleTitle}</p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {m.responsibilities}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {m.specialties.join(' · ')}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMentorId(m.id)}
                  className="shrink-0 text-xs font-semibold text-[#164E78] hover:underline dark:text-[#38BDF8]"
                >
                  Chọn lịch
                </button>
              </div>
            </div>
          ))}

          {/* Guiding Teacher Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#164E78]/30 bg-[#164E78]/5 p-5 dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10">
            <div>
              <div className="flex items-start gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#101827] text-sm font-bold text-white">
                  {GUIDING_TEACHER.initials}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
                    {GUIDING_TEACHER.name}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-[#164E78] dark:text-[#38BDF8]">
                    {GUIDING_TEACHER.role}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {GUIDING_TEACHER.school}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {GUIDING_TEACHER.description}
              </p>
            </div>
            <p className="mt-4 border-t border-[#164E78]/15 pt-3 text-[11px] font-medium text-[#164E78] dark:border-[#38BDF8]/20 dark:text-[#38BDF8]">
              Giám sát chuyên môn toàn bộ hoạt động trợ giảng của học sinh
            </p>
          </div>
        </div>
      </section>

      {/* Real Booking Form + Existing Bookings */}
      <section className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6 dark:border-slate-800 dark:bg-[#111827]"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#101827] dark:text-white">
              Gửi yêu cầu đặt lịch tập giảng qua Zoom
            </h2>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={onRequestSignIn}
                className="text-xs font-semibold text-[#164E78] hover:underline dark:text-[#38BDF8]"
              >
                Đăng nhập để gửi lịch
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Chọn giáo án cần hỗ trợ
            </label>
            <select
              value={selectedLessonId}
              onChange={(e) => setSelectedLessonId(e.target.value)}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  Vật lí {l.grade} – {l.title} {l.isDemo ? '(Mẫu)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Chọn học sinh trợ giảng hoặc để hệ thống điều phối
            </label>
            <select
              value={selectedMentorId}
              onChange={(e) => setSelectedMentorId(e.target.value)}
              className="mt-1.5 w-full min-h-[42px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-[#101827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="auto">Hệ thống tự điều phối trợ giảng phù hợp nhất</option>
              {FOUNDING_STUDENTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.credential}) – {s.roleTitle}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Nội dung cần sửa trong buổi tập giảng
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {FOCUS_OPTIONS.map((topic) => {
                const active = focusTopics.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => toggleTopic(topic)}
                    className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#164E78] bg-[#164E78] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Ngày
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                required
                className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-200 px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Giờ
              </label>
              <input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                required
                className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-200 px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Thời lượng
              </label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-200 px-2.5 text-xs font-mono-tabular dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value={20}>20 phút</option>
                <option value={30}>30 phút (Chuẩn)</option>
                <option value={45}>45 phút</option>
                <option value={60}>60 phút</option>
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
            <input
              type="checkbox"
              checked={shareMistakeProfile}
              onChange={(e) => setShareMistakeProfile(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-[#164E78]"
            />
            <span className="text-slate-700 dark:text-slate-300">
              <strong className="font-semibold">Tôi đồng ý chia sẻ</strong> danh sách lỗi đã đánh dấu trong Sổ tay lỗi sai để học sinh trợ giảng chuẩn bị trước buổi Zoom.
            </span>
          </label>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Ghi chú thêm cho trợ giảng (tùy chọn)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="VD: Mong muốn tập trung vào phần giải thích mặt phẳng nghiêng và cách trả lời khi học sinh hỏi về góc 90 độ."
              className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#164E78] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#123f61] disabled:opacity-60"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Video className="h-4 w-4" />}
            <span>Gửi yêu cầu tập giảng qua Zoom</span>
          </button>
        </form>

        {/* Booking History & Status */}
        <div className="space-y-4 lg:col-span-6">
          <h2 className="text-base font-semibold text-[#101827] dark:text-white">
            Lịch tập giảng của thầy/cô ({bookings.length})
          </h2>
          {bookings.map((b) => (
            <div
              key={b.id}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#164E78] dark:text-[#38BDF8]">
                  {STATUS_LABEL_VI[b.status] || b.status}
                  {b.isDemo ? ' · DỮ LIỆU TRẢI NGHIỆM (Minh họa quy trình)' : ''}
                </span>
                <span className="flex items-center gap-1.5 font-mono-tabular text-slate-600 dark:text-slate-400">
                  <Calendar className="h-3.5 w-3.5" />
                  {b.scheduledDate} · <Clock className="h-3.5 w-3.5" /> {b.scheduledTime} ({b.durationMinutes}p)
                </span>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
                  {b.lessonTitle}
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  Trợ giảng: {b.mentorName}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Trọng tâm: {b.focusTopics.join(' · ')}
                </p>
              </div>

              {b.zoomLink && /^https?:\/\//i.test(b.zoomLink.trim()) ? (
                <a
                  href={b.zoomLink.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#164E78] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#123f61]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Mở phòng Zoom đã xác nhận</span>
                </a>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Đường dẫn Zoom sẽ hiển thị tại đây khi trợ giảng/quản trị viên xác nhận lịch.</span>
                </p>
              )}

              {b.mentorFeedback && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60">
                  <p className="font-semibold text-[#101827] dark:text-white">
                    Nhận xét sau buổi học:
                  </p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{b.mentorFeedback}</p>
                  {b.nextPracticePlan && (
                    <p className="mt-1.5 text-[#164E78] dark:text-[#38BDF8]">
                      Gợi ý luyện tiếp: {b.nextPracticePlan}
                    </p>
                  )}
                </div>
              )}

              {!b.isDemo && b.status !== 'completed' && b.status !== 'cancelled' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onCancelBooking(b.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline dark:text-red-400"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Hủy lịch hẹn</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

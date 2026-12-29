import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Check,
  CheckCircle2,
  Compass,
  FileDown,
  HeartHandshake,
  Loader2,
  Printer,
  Save,
  Scale,
  Settings2,
  TrendingUp,
} from 'lucide-react';
import { GUIDING_TEACHER } from '../data/demoData';
import { downloadProposalDocx, downloadProtectedExport } from '../lib/proposalDownload';
import type {
  ActivityType,
  LessonPlan,
  MistakeEntry,
  PlatformConfigData,
  PracticeLog,
  UserProfile,
  ZoomBooking,
} from '../types/phyEnglish';

const ACTIVITY_LABELS: Record<ActivityType, string> = {
  pronunciation: 'Phát âm',
  term: 'Thuật ngữ',
  formula: 'Công thức',
  law: 'Định luật',
  graph: 'Đồ thị',
  experiment: 'Thí nghiệm',
  classroom_phrase: 'Giao tiếp',
  shadowing: 'Nói đuổi',
  student_qa: 'Hỏi đáp HS',
  simulation: 'Tập giảng AI',
  preclass: 'Sắp lên lớp',
};

function extractLogScore(log: PracticeLog): number | null {
  if (typeof log.score === 'number' && Number.isFinite(log.score)) {
    return Math.min(100, Math.max(0, Math.round(log.score)));
  }
  const match = log.summaryVi?.match(/Điểm:\s*(\d{1,3})\s*\/\s*100/i);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? Math.min(100, Math.max(0, parsed)) : null;
}

interface ProgressDashboardViewProps {
  profile: UserProfile | null;
  lessons: LessonPlan[];
  mistakes: MistakeEntry[];
  bookings: ZoomBooking[];
  practiceLogs: PracticeLog[];
  isAuthenticated: boolean;
  onSaveSelfAssessment: (data: {
    confidenceBefore: number;
    confidenceAfter: number;
    prepMinutesBefore: number;
    prepMinutesAfter: number;
  }) => Promise<void>;
  onRequestSignIn: () => void;
}

export function ProgressDashboardView({
  profile,
  lessons,
  mistakes,
  bookings,
  practiceLogs,
  isAuthenticated,
  onSaveSelfAssessment,
  onRequestSignIn,
}: ProgressDashboardViewProps) {
  const [confBefore, setConfBefore] = useState(profile?.confidenceBefore || 4);
  const [confAfter, setConfAfter] = useState(profile?.confidenceAfter || 7);
  const [prepBefore, setPrepBefore] = useState(profile?.prepMinutesBefore || 180);
  const [prepAfter, setPrepAfter] = useState(profile?.prepMinutesAfter || 60);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const realLessonsCount = lessons.filter((l) => !l.isDemo).length;
  const realMistakes = mistakes.filter((m) => !m.isDemo);
  const improvedMistakesCount = realMistakes.filter((m) => m.status === 'improved').length;
  const totalMinutes = practiceLogs.reduce((acc, log) => acc + log.durationMinutes, 0);
  const termsPracticed = practiceLogs
    .filter((l) => l.activityType === 'term')
    .reduce((acc, l) => acc + l.itemsPracticed, 0);
  const formulasPracticed = practiceLogs
    .filter((l) => l.activityType === 'formula')
    .reduce((acc, l) => acc + l.itemsPracticed, 0);
  const qaSessions = practiceLogs.filter(
    (l) => l.activityType === 'student_qa' || l.activityType === 'simulation'
  ).length;
  const completedBookings = bookings.filter((b) => !b.isDemo && b.mentorFeedback);

  const scoredLogs = useMemo(() => {
    const withScore = practiceLogs
      .map((log) => ({ log, score: extractLogScore(log) }))
      .filter((item): item is { log: PracticeLog; score: number } => item.score !== null);
    // Reverse so oldest -> newest for chronological trend chart
    return [...withScore].reverse().slice(-15);
  }, [practiceLogs]);

  const averageScore = useMemo(() => {
    if (scoredLogs.length === 0) return null;
    const sum = scoredLogs.reduce((acc, item) => acc + item.score, 0);
    return Math.round(sum / scoredLogs.length);
  }, [scoredLogs]);

  const scoreTrendData = useMemo(
    () =>
      scoredLogs.map((item, idx) => ({
        attempt: `Lần ${idx + 1}`,
        score: item.score,
        skill: ACTIVITY_LABELS[item.log.activityType] || item.log.activityType,
      })),
    [scoredLogs]
  );

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of practiceLogs) {
      const label = ACTIVITY_LABELS[log.activityType] || log.activityType;
      map.set(label, (map.get(label) || 0) + log.durationMinutes);
    }
    return Array.from(map.entries()).map(([name, minutes]) => ({ name, minutes }));
  }, [practiceLogs]);

  const handleSaveAssessment = async () => {
    if (!isAuthenticated) {
      onRequestSignIn();
      return;
    }
    await onSaveSelfAssessment({
      confidenceBefore: confBefore,
      confidenceAfter: confAfter,
      prepMinutesBefore: prepBefore,
      prepMinutesAfter: prepAfter,
    });
    setSavedNotice('Đã lưu tự đánh giá mức độ tự tin và thời gian chuẩn bị bài.');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold text-[#101827] dark:text-white">
            Hồ sơ Tiến bộ cá nhân
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Toàn bộ thống kê dưới đây được tính trực tiếp từ lượt thu âm và luyện tập thực tế của thầy/cô — chấm đúng năng lực, không dữ liệu giả lập.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Printer className="h-4 w-4 text-[#164E78] dark:text-[#38BDF8]" />
          <span>In / Lưu PDF Phiếu tiến bộ</span>
        </button>
      </div>

      {!isAuthenticated && practiceLogs.length > 0 && (
        <div className="no-print rounded-xl border border-[#164E78]/25 bg-[#164E78]/5 px-4 py-3 text-xs text-slate-700 dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10 dark:text-slate-200">
          Đang hiển thị dữ liệu luyện tập thực tế trong phiên trên trình duyệt này. Đăng nhập Google để đồng bộ lâu dài lên đám mây.
        </div>
      )}

      {/* Real KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          {
            label: 'Điểm luyện nói TB',
            value: averageScore !== null ? `${averageScore}/100` : 'Chưa có',
            sub: scoredLogs.length > 0 ? `${scoredLogs.length} lượt chấm thực` : 'Thu âm để ghi nhận',
          },
          {
            label: 'Tổng thời gian luyện',
            value: `${totalMinutes} phút`,
            sub: `${practiceLogs.length} phiên đã lưu`,
          },
          {
            label: 'Giáo án đã tạo',
            value: `${realLessonsCount} bài`,
            sub: 'Kèm các giáo án ví dụ trải nghiệm 10–12',
          },
          {
            label: 'Thuật ngữ & Công thức',
            value: `${termsPracticed + formulasPracticed} lượt`,
            sub: `${termsPracticed} từ · ${formulasPracticed} công thức`,
          },
          {
            label: 'Lỗi đã khắc phục',
            value: `${improvedMistakesCount}/${realMistakes.length}`,
            sub: `${qaSessions} lượt hỏi đáp / tập giảng`,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#101827] dark:text-white">
              {kpi.value}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Real Score Progression Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#101827] dark:text-white">
              <TrendingUp className="h-4 w-4 text-[#164E78] dark:text-[#38BDF8]" />
              <span>Tiến trình điểm phát âm & trình bày (Thang 100 chuẩn hóa)</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Mốc 65/100 là mức Khá — đạt yêu cầu đứng lớp rõ ràng đối với giáo viên Vật lí không chuyên tiếng Anh.
            </p>
          </div>
          {averageScore !== null && (
            <span className="font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
              Trung bình {scoredLogs.length} lượt gần nhất: {averageScore}/100
            </span>
          )}
        </div>

        {scoreTrendData.length === 0 ? (
          <div className="mt-4 flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Chưa có lượt chấm điểm phát âm nào được ghi nhận
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              Vào Phòng luyện phản xạ và bấm thu âm một câu bất kì — biểu đồ tiến độ điểm số thực tế sẽ cập nhật ngay lập tức.
            </p>
          </div>
        ) : (
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={scoreTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" opacity={0.35} />
                <XAxis dataKey="attempt" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: unknown) => [`${value}/100`, 'Điểm thực tế']}
                  labelFormatter={(label, payload) => {
                    const skill = payload?.[0]?.payload?.skill;
                    return skill ? `${label} · ${skill}` : String(label);
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#164E78"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0284C7' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Real Time Distribution Chart + Self-Assessment */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-base font-semibold text-[#101827] dark:text-white">
            Phân bổ thời gian luyện tập thực tế theo kĩ năng (phút)
          </h2>
          {chartData.length === 0 ? (
            <div className="mt-6 flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Chưa có dữ liệu phiên luyện tập nào được ghi nhận
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Biểu đồ sẽ tự động cập nhật khi thầy/cô hoàn thành bài thu âm phát âm, đọc công thức, hỏi đáp phản xạ hoặc tập giảng trong Phòng luyện.
              </p>
            </div>
          ) : (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" opacity={0.35} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="minutes" name="Số phút" fill="#164E78" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Số phiên phản xạ hỏi đáp & tập giảng mô phỏng đã thực hiện:{' '}
            <strong className="font-mono-tabular">{qaSessions}</strong>
          </p>
        </div>

        {/* Confidence & Prep-Time Self-Assessment */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-[#111827]">
          <h2 className="text-base font-semibold text-[#101827] dark:text-white">
            Tự đánh giá sự tự tin & Thời gian soạn bài
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Ghi nhận thực tế trước và sau khi sử dụng PHY-ENGLISH (thang điểm tự tin 1–10).
          </p>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between">
                <span>Độ tự tin TRƯỚC khi luyện</span>
                <span className="font-mono-tabular font-semibold">{confBefore}/10</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={confBefore}
                onChange={(e) => setConfBefore(Number(e.target.value))}
                className="mt-1 w-full accent-slate-500"
              />
            </div>
            <div>
              <div className="flex justify-between">
                <span>Độ tự tin SAU khi luyện</span>
                <span className="font-mono-tabular font-semibold text-[#164E78] dark:text-[#38BDF8]">
                  {confAfter}/10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={confAfter}
                onChange={(e) => setConfAfter(Number(e.target.value))}
                className="mt-1 w-full accent-[#164E78]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-slate-600 dark:text-slate-400">
                  Soạn bài trước đây (phút)
                </label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={prepBefore}
                  onChange={(e) => setPrepBefore(Number(e.target.value))}
                  className="mt-1 w-full min-h-[38px] rounded-lg border border-slate-200 px-3 font-mono-tabular dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400">
                  Soạn bài với PHY-ENGLISH (phút)
                </label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={prepAfter}
                  onChange={(e) => setPrepAfter(Number(e.target.value))}
                  className="mt-1 w-full min-h-[38px] rounded-lg border border-slate-200 px-3 font-mono-tabular dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {savedNotice && (
            <p className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>{savedNotice}</span>
            </p>
          )}

          <button
            type="button"
            onClick={handleSaveAssessment}
            className="no-print inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#164E78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123f61]"
          >
            <Save className="h-4 w-4" />
            <span>{isAuthenticated ? 'Lưu tự đánh giá thực tế' : 'Đăng nhập để lưu tự đánh giá'}</span>
          </button>
        </div>
      </div>

      {/* Mentor Feedback History & Recent Logs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
            Lịch sử luyện tập gần đây ({practiceLogs.length})
          </h3>
          {practiceLogs.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">Chưa có lịch sử luyện tập nào được lưu.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100 text-xs dark:divide-slate-800">
              {practiceLogs.slice(0, 10).map((log) => {
                const sc = extractLogScore(log);
                return (
                  <li key={log.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[#101827] dark:text-white">
                        {ACTIVITY_LABELS[log.activityType]} · {log.summaryVi || log.lessonTitle}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 font-mono-tabular">
                      {sc !== null && (
                        <span
                          className={`font-semibold ${
                            sc >= 65
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {sc}/100
                        </span>
                      )}
                      <span className="text-slate-500">{log.durationMinutes}p</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
          <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
            Nhận xét từ học sinh trợ giảng ({completedBookings.length})
          </h3>
          {completedBookings.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              Chưa có phiếu nhận xét sau buổi Zoom nào. Sau khi hoàn thành buổi tập giảng với học sinh trợ giảng, nhận xét sẽ hiển thị tại đây.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {completedBookings.map((b) => (
                <div key={b.id} className="rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800">
                  <p className="font-semibold text-[#164E78] dark:text-[#38BDF8]">
                    {b.mentorName} · {b.lessonTitle}
                  </p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{b.mentorFeedback}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface PackagesViewProps {
  config: PlatformConfigData;
  isAdmin: boolean;
  onSaveConfig: (next: PlatformConfigData) => Promise<void>;
  onNavigateZoom: () => void;
}

export function PackagesView({
  config,
  isAdmin,
  onSaveConfig,
  onNavigateZoom,
}: PackagesViewProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<PlatformConfigData>(config);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSaveAdminConfig = async () => {
    await onSaveConfig(draft);
    setEditing(false);
    setNotice('Đã cập nhật cấu hình gói dịch vụ trong cơ sở dữ liệu.');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold text-[#101827] dark:text-white">
            Khóa học, Gói dịch vụ & Mô hình kinh doanh B2C / B2B Trường học
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Mô hình doanh nghiệp xã hội kết hợp AI tối ưu chi phí vận hành và đội ngũ 5 học sinh trợ giảng IELTS 7.0–8.0. Chưa kích hoạt thu phí tự động trong giai đoạn thi thử nghiệm.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setDraft(config);
              setEditing((v) => !v);
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Settings2 className="h-4 w-4" />
            <span>{editing ? 'Đóng cấu hình Admin' : 'Cấu hình giá & thời hạn (Admin)'}</span>
          </button>
        )}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      )}

      {editing && isAdmin && (
        <div className="space-y-4 rounded-2xl border border-[#164E78]/30 bg-white p-5 dark:border-[#38BDF8]/30 dark:bg-[#111827]">
          <h2 className="text-sm font-semibold text-[#101827] dark:text-white">
            Cấu hình quản trị viên cho 3 gói dịch vụ
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {draft.packages.map((pkg, idx) => (
              <div key={pkg.id} className="space-y-2 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800">
                <p className="font-semibold text-[#164E78] dark:text-[#38BDF8]">{pkg.name}</p>
                <input
                  type="text"
                  value={pkg.priceLabel}
                  onChange={(e) => {
                    const next = [...draft.packages];
                    next[idx] = { ...pkg, priceLabel: e.target.value };
                    setDraft({ ...draft, packages: next });
                  }}
                  placeholder="Mức phí dự kiến"
                  className="w-full min-h-[36px] rounded-lg border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={pkg.durationLabel}
                  onChange={(e) => {
                    const next = [...draft.packages];
                    next[idx] = { ...pkg, durationLabel: e.target.value };
                    setDraft({ ...draft, packages: next });
                  }}
                  placeholder="Thời hạn"
                  className="w-full min-h-[36px] rounded-lg border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={pkg.mentorSessionsLabel}
                  onChange={(e) => {
                    const next = [...draft.packages];
                    next[idx] = { ...pkg, mentorSessionsLabel: e.target.value };
                    setDraft({ ...draft, packages: next });
                  }}
                  placeholder="Số buổi hỗ trợ"
                  className="w-full min-h-[36px] rounded-lg border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveAdminConfig}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#164E78] px-4 py-2 text-xs font-semibold text-white"
            >
              <Save className="h-4 w-4" />
              <span>Lưu cấu hình gói dịch vụ</span>
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        {config.packages.map((pkg) => {
          const isProPlus = pkg.id === 'PRO+';
          return (
            <div
              key={pkg.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 ${
                isProPlus
                  ? 'border-[#164E78] bg-[#164E78]/5 dark:border-[#38BDF8] dark:bg-[#38BDF8]/10'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]'
              }`}
            >
              <div>
                <h2 className="text-lg font-semibold text-[#101827] dark:text-white">{pkg.name}</h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{pkg.subtitle}</p>
                <div className="mt-4 border-y border-slate-200 py-3 dark:border-slate-800">
                  <p className="text-sm font-semibold text-[#164E78] dark:text-[#38BDF8]">
                    {pkg.priceLabel}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {pkg.durationLabel} · {pkg.mentorSessionsLabel}
                  </p>
                </div>
                <ul className="mt-4 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                  {pkg.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6">
                {pkg.id === 'PRO+' ? (
                  <button
                    type="button"
                    onClick={onNavigateZoom}
                    className="min-h-[42px] w-full rounded-xl bg-[#164E78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123f61]"
                  >
                    Đặt lịch trải nghiệm cùng học sinh trợ giảng
                  </button>
                ) : (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
                    Thanh toán trực tuyến chưa kích hoạt trong giai đoạn thử nghiệm dự án.
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* B2B School & Social Enterprise Revenue Structure */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
        <h2 className="text-base font-semibold text-[#101827] dark:text-white">
          Cơ chế bền vững tài chính (B2C Giáo viên + B2B Tổ Vật lí / Trường THPT)
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3 text-xs leading-relaxed">
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="font-semibold text-[#164E78] dark:text-[#38BDF8]">1. Gói B2B Trường học: 50.000đ / tài khoản / tháng</p>
            <p className="mt-1.5 text-slate-600 dark:text-slate-400">
              Tính minh bạch theo số GV thực tế (tổ chuẩn 10 GV = <strong>6,0 triệu/năm</strong>), gồm tài khoản AI không giới hạn, Kho giáo án riêng của Tổ, báo cáo tiến bộ gửi BGH, <strong>01 buổi Zoom/tháng/trường</strong> và ưu đãi đặt thêm Zoom nhóm chỉ <strong>50.000đ/buổi/người</strong>.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="font-semibold text-[#164E78] dark:text-[#38BDF8]">2. Zoom 80k/buổi · Học bổng HS 50k/buổi 30p</p>
            <p className="mt-1.5 text-slate-600 dark:text-slate-400">
              Học phí Zoom cá nhân chỉ <strong>80.000đ/buổi/người</strong> (PRO+ 179.000đ/tháng gồm 02 buổi Zoom + AI), trong đó chi trực tiếp <strong>50.000đ/buổi 30p</strong> (~100.000đ/giờ online tại nhà + chứng nhận cộng đồng) để thu hút bền vững HS giỏi IELTS 7.0–8.5.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="font-semibold text-[#164E78] dark:text-[#38BDF8]">3. Tài trợ 10 suất Pro cho giáo viên vùng khó khăn của thành phố</p>
            <p className="mt-1.5 text-slate-600 dark:text-slate-400">
              Dự án trích nguồn vận hành để trao tặng trực tiếp <strong>10 suất gói Pro miễn phí</strong> (trọn 01 năm học tự luyện AI không giới hạn kèm hỗ trợ đồng hành) cho giáo viên Vật lí tại các trường vùng khó khăn, ngoại thành của thành phố.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SocialImpactViewProps {
  realLessonsCount: number;
  realBookingsCount: number;
  profile: UserProfile | null;
  config: PlatformConfigData;
  canDownloadProposal?: boolean;
  onNotify?: (message: string, type?: 'info' | 'error') => void;
}

const COMPETITIVE_MATRIX = [
  {
    criterion: 'Chuyển đổi giáo án song ngữ giữ nguyên kiến thức Vật lí & KaTeX',
    phyEnglish: 'Có sẵn, 2 cột + cảnh báo kiểm chứng',
    genericAi: 'Phải viết prompt thủ công, hay sai công thức',
    englishApp: 'Không hỗ trợ giáo án',
    tutor: 'Không có công cụ số hóa',
  },
  {
    criterion: 'Luyện đọc công thức, kí hiệu Hy Lạp (α, ω, Φ) & mô phỏng đồ thị',
    phyEnglish: 'Mô phỏng động tự sinh theo giáo án + IPA',
    genericAi: 'Chỉ đọc chữ, không có đồ thị tương tác',
    englishApp: 'Chỉ giao tiếp đời thường',
    tutor: 'Ít gia sư giỏi cả Vật lí THPT & IELTS',
  },
  {
    criterion: 'Chấm nói nhanh (~1 giây) theo chuẩn giáo viên không chuyên',
    phyEnglish: 'Có, tách câu ngắn & thang 100 minh bạch',
    genericAi: 'Không chấm từng âm tiết & trọng âm',
    englishApp: 'Chấm khắt khe giọng bản xứ',
    tutor: 'Chỉ sửa được trong giờ học cố định',
  },
  {
    criterion: 'Đồng hành người thật 1-1 & tạo giá trị cộng đồng học sinh',
    phyEnglish: '5 HS trợ giảng THPT (IELTS 7.0–8.0)',
    genericAi: 'Không có người đồng hành',
    englishApp: 'Không có người đồng hành',
    tutor: 'Chi phí cao (250–500k/buổi)',
  },
];

const LEAN_CANVAS = [
  {
    title: 'Vấn đề thực tế (Problem)',
    content:
      'Giáo viên Vật lí THPT không chuyên tiếng Anh ngại phát âm thuật ngữ/công thức, tốn 3–4 giờ tự dịch mỗi giáo án và thiếu môi trường tập giảng an toàn trước khi lên lớp theo lộ trình Kết luận 91-KL/TW.',
  },
  {
    title: 'Giải pháp đột phá (Solution)',
    content:
      'Nền tảng web AI + Học sinh trợ giảng: Chuyển giáo án tiếng Việt sang giáo án song ngữ → Phòng luyện phản xạ 5 khu vực khép kín (Từ khóa & Công thức, Điều hành lớp, Hỏi đáp HS AI, Luyện đọc giáo án, Tập giảng giả lập với AI) → Tập giảng Zoom 1-1 cùng học sinh IELTS 7.0–8.0.',
  },
  {
    title: 'Giá trị cốt lõi (UVP)',
    content:
      '“Luyện trước khi dạy – Tự tin khi đứng lớp”: Không ép giọng bản xứ, chấm đúng năng lực thực tế, rút ngắn thời gian chuẩn bị bài song ngữ xuống còn 45–60 phút.',
  },
  {
    title: 'Phân khúc khách hàng',
    content:
      'B2C: Giáo viên Vật lí THPT công lập & tư thục triển khai lớp song ngữ/STEM. B2B: Tổ Vật lí & Ban Giám hiệu các trường THPT trên toàn quốc.',
  },
  {
    title: 'Lợi thế khó sao chép',
    content:
      'Kho ngữ liệu Vật lí 10–12 chuẩn CT GDPT 2018 do giáo viên Vật lí kiểm duyệt + mạng lưới học sinh THPT giỏi tiếng Anh & Vật lí đóng vai học sinh tập giảng sát thực tế nhất.',
  },
  {
    title: 'Đo lường Tác động xã hội',
    content:
      'Mỗi giáo viên tự tin đứng lớp song ngữ giúp trực tiếp ~40–160 học sinh phổ thông tiếp cận Vật lí bằng tiếng Anh mỗi năm, thu hẹp khoảng cách giáo dục STEM giữa nội thành và ngoại thành.',
  },
];

export function SocialImpactView({
  realLessonsCount,
  realBookingsCount,
  profile,
  config,
  canDownloadProposal = false,
  onNotify,
}: SocialImpactViewProps) {
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const handleProtectedDocDownload = async (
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
      onNotify?.(`Đang tải ${label}.`);
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : `Không thể tải ${label}.`,
        'error'
      );
    } finally {
      setDownloadingKey(null);
    }
  };

  // Interactive pilot impact simulator for National Finals Judges
  const [simSchools, setSimSchools] = useState(10);
  const [simTeachersPerSchool, setSimTeachersPerSchool] = useState(5);
  const [simLessonsPerMonth, setSimLessonsPerMonth] = useState(4);

  const totalSimTeachers = simSchools * simTeachersPerSchool;
  const simHoursSavedPerYear = Math.round(totalSimTeachers * simLessonsPerMonth * 9 * 1.5); // 9 school months * 1.5h saved/lesson
  const simStudentsReached = totalSimTeachers * 120; // avg 3 classes x 40 students/teacher
  const simProPlusTeachers = Math.round(totalSimTeachers * 0.25);
  const simFreeScholarshipTeachers = 10;
  const simPaidStandardTeachers = Math.max(0, totalSimTeachers - simProPlusTeachers);
  const simEstimatedMonthlyRevenueM = ((totalSimTeachers * 0.7 * 50 + simProPlusTeachers * 179 + simPaidStandardTeachers * 20.75) / 1000).toFixed(1);
  const simMentorScholarshipM = ((simSchools * 50 + simProPlusTeachers * 100) / 1000).toFixed(1);
  const simEstimatedAiCostM = ((totalSimTeachers * 5) / 1000).toFixed(2);

  const confidenceDelta =
    profile?.confidenceBefore && profile?.confidenceAfter
      ? profile.confidenceAfter - profile.confidenceBefore
      : null;

  const prepSaved =
    profile?.prepMinutesBefore && profile?.prepMinutesAfter
      ? Math.max(0, profile.prepMinutesBefore - profile.prepMinutesAfter)
      : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#164E78] dark:text-[#38BDF8]">
            SV_STARTUP lần thứ IX · Vòng Chung kết Quốc gia · Kinh doanh tạo tác động xã hội (Khối THPT)
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[#101827] dark:text-white">
            PHY-ENGLISH – Hệ thống hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp trợ giảng học sinh
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Hồ sơ Mô hình Kinh doanh & Giá trị Tác động Xã hội · {GUIDING_TEACHER.school} · Hướng dẫn chuyên môn: {GUIDING_TEACHER.name} · Gắn trực tiếp với chủ trương <strong>Kết luận 91-KL/TW của Bộ Chính trị</strong> về từng bước đưa tiếng Anh trở thành ngôn ngữ thứ hai trong trường học.
          </p>
        </div>
        {canDownloadProposal && (
          <button
            type="button"
            onClick={() =>
              handleProtectedDocDownload(
                'proposal',
                '/api/export/proposal-docx',
                'Thuyet_Minh_Du_An_PHY_ENGLISH_SV_STARTUP_IX.docx',
                'Bản thuyết minh dự án (.docx · Phụ lục 01)'
              )
            }
            disabled={downloadingKey !== null}
            className="no-print inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#164E78] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#123f61] disabled:opacity-60"
          >
            {downloadingKey === 'proposal' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileDown className="h-4 w-4" />
            )}
            <span>
              {downloadingKey === 'proposal'
                ? 'Đang tạo file...'
                : 'Tải Bản thuyết minh (.docx · Phụ lục 01)'}
            </span>
          </button>
        )}
      </div>

      {/* Tài liệu hướng dẫn công khai cho Giáo viên & Kho hồ sơ nội bộ (Chỉ hiển thị cho Nhóm dự thi) */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
            {canDownloadProposal
              ? 'Kho tài liệu Word (.docx) nội bộ nhóm dự thi & Hướng dẫn giáo viên'
              : 'Tài liệu hướng dẫn sử dụng dành cho Giáo viên'}
          </p>
          {canDownloadProposal && (
            <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
              Bảo mật nội bộ · Chỉ hiển thị với Quản trị viên &amp; 5 HS Trợ giảng
            </span>
          )}
        </div>
        <div
          className={`mt-3 grid gap-2.5 sm:grid-cols-2 ${
            canDownloadProposal ? 'lg:grid-cols-4' : 'lg:grid-cols-2'
          }`}
        >
          <a
            href="/api/export/teacher-guide-docx"
            download="Huong_Dan_Su_Dung_PHY_ENGLISH_Cho_Giao_Vien.docx"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-[#164E78] hover:bg-[#164E78]/5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <FileDown className="h-4 w-4 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
            <span>Hướng dẫn GV từng bước (.docx)</span>
          </a>

          {canDownloadProposal && (
            <>
              <button
                type="button"
                onClick={() =>
                  handleProtectedDocDownload(
                    'proposal-card',
                    '/api/export/proposal-docx',
                    'Thuyet_Minh_Du_An_PHY_ENGLISH_SV_STARTUP_IX.docx',
                    'Bản thuyết minh dự án (Phụ lục 01)'
                  )
                }
                disabled={downloadingKey !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-[#164E78] hover:bg-[#164E78]/5 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {downloadingKey === 'proposal-card' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#164E78] dark:text-[#38BDF8]" />
                ) : (
                  <FileDown className="h-4 w-4 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
                )}
                <span>Bản thuyết minh (Nội bộ nhóm · Phụ lục 01)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleProtectedDocDownload(
                    'evidence-pack-card',
                    '/api/export/evidence-docx',
                    'Bo_Minh_Chung_Phu_Luc_PHY_ENGLISH_SV_STARTUP_IX.docx',
                    'Bộ Minh chứng & Phụ lục (MC-01 → MC-12)'
                  )
                }
                disabled={downloadingKey !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-[#164E78] hover:bg-[#164E78]/5 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {downloadingKey === 'evidence-pack-card' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#164E78] dark:text-[#38BDF8]" />
                ) : (
                  <FileDown className="h-4 w-4 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
                )}
                <span>Bộ Minh chứng &amp; Phụ lục (MC-01 → MC-12)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleProtectedDocDownload(
                    'judge-qa-card',
                    '/api/export/judge-qa-docx',
                    'Cam_Nang_Hoi_Dap_Giam_Khao_PHY_ENGLISH_SV_STARTUP_IX.docx',
                    'Cẩm nang Hỏi đáp Giám khảo (8 tình huống)'
                  )
                }
                disabled={downloadingKey !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-[#164E78] hover:bg-[#164E78]/5 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {downloadingKey === 'judge-qa-card' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#164E78] dark:text-[#38BDF8]" />
                ) : (
                  <FileDown className="h-4 w-4 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
                )}
                <span>Cẩm nang Hỏi đáp Ban Giám khảo (.docx)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleProtectedDocDownload(
                    'leaflet',
                    '/api/export/leaflet-docx',
                    'To_Roi_1_Trang_PHY_ENGLISH.docx',
                    'Tờ rơi 1 trang A4'
                  )
                }
                disabled={downloadingKey !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-[#164E78] hover:bg-[#164E78]/5 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {downloadingKey === 'leaflet' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#164E78] dark:text-[#38BDF8]" />
                ) : (
                  <FileDown className="h-4 w-4 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
                )}
                <span>Tờ rơi 1 trang A4 (gian hàng)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleProtectedDocDownload(
                    'video-script',
                    '/api/export/video-script-docx',
                    'Kich_Ban_Video_3_Phut_Phu_Luc_02_PHY_ENGLISH.docx',
                    'Kịch bản Video 3p (Phụ lục 02)'
                  )
                }
                disabled={downloadingKey !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-800 transition-colors hover:border-[#164E78] hover:bg-[#164E78]/5 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {downloadingKey === 'video-script' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#164E78] dark:text-[#38BDF8]" />
                ) : (
                  <FileDown className="h-4 w-4 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
                )}
                <span>Kịch bản Video 3p (Phụ lục 02)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleProtectedDocDownload(
                    'zoom-free-fall',
                    '/api/export/zoom-free-fall-docx',
                    'Giao_An_Zoom_Tro_Giang_Su_Roi_Tu_Do_PHY_ENGLISH.docx',
                    'Giáo án Zoom trợ giảng – Sự rơi tự do'
                  )
                }
                disabled={downloadingKey !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-left text-xs font-medium text-emerald-900 transition-colors hover:border-emerald-500 hover:bg-emerald-50 disabled:opacity-60 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200"
              >
                {downloadingKey === 'zoom-free-fall' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-700 dark:text-emerald-400" />
                ) : (
                  <FileDown className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                )}
                <span>Giáo án Zoom trợ giảng – Sự rơi tự do</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleProtectedDocDownload(
                    'review-evidence',
                    '/api/export/lesson-review-evidence-docx',
                    'Mau_Phieu_5HS_Kiem_Tra_Va_Sua_Loi_Giao_An_Song_Ngu.docx',
                    'Mẫu Phiếu 5 HS sửa lỗi (1 bài)'
                  )
                }
                disabled={downloadingKey !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-left text-xs font-medium text-[#164E78] transition-colors hover:border-[#164E78] hover:bg-sky-50 disabled:opacity-60 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-200"
              >
                {downloadingKey === 'review-evidence' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#164E78] dark:text-[#38BDF8]" />
                ) : (
                  <FileDown className="h-4 w-4 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
                )}
                <span>Mẫu Phiếu 5 HS sửa lỗi (1 bài)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleProtectedDocDownload(
                    'cluster-pitch',
                    '/api/export/cluster-pitch-docx',
                    'Kich_Ban_Thuyet_Trinh_10_Phut_Va_Hoi_Dap_Cap_Cum_PHY_ENGLISH.docx',
                    'Kịch bản Thuyết trình 10p & Hỏi đáp Cấp cụm'
                  )
                }
                disabled={downloadingKey !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-amber-300 bg-amber-50/80 px-3 py-2 text-left text-xs font-semibold text-amber-950 transition-colors hover:border-amber-500 hover:bg-amber-50 disabled:opacity-60 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200"
              >
                {downloadingKey === 'cluster-pitch' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-700 dark:text-amber-400" />
                ) : (
                  <FileDown className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                )}
                <span>Kịch bản Thuyết trình 10p &amp; Hỏi đáp Cấp cụm (.docx)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleProtectedDocDownload(
                    'video-pitch-10m',
                    '/api/export/video-pitch-10m-docx',
                    'Kich_Ban_Quay_Dung_Video_Thuyet_Trinh_10_Phut_PHY_ENGLISH.docx',
                    'Kịch bản Quay & Dựng Video 10p'
                  )
                }
                disabled={downloadingKey !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50/80 px-3 py-2 text-left text-xs font-semibold text-emerald-950 transition-colors hover:border-emerald-500 hover:bg-emerald-50 disabled:opacity-60 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200"
              >
                {downloadingKey === 'video-pitch-10m' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-700 dark:text-emerald-400" />
                ) : (
                  <FileDown className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                )}
                <span>Kịch bản Quay &amp; Dựng Video 10p (.docx)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleProtectedDocDownload(
                    'ipa-glossary',
                    '/api/export/ipa-glossary-docx',
                    'Phieu_Nghe_Sua_Loi_Phat_Am_GV_Lop3_PHY_ENGLISH.docx',
                    'Phiếu nghe & sửa lỗi phát âm GV (Minh Anh)'
                  )
                }
                disabled={downloadingKey !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-2 text-left text-xs font-medium text-teal-900 transition-colors hover:border-teal-500 hover:bg-teal-50 disabled:opacity-60 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-200"
              >
                {downloadingKey === 'ipa-glossary' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-teal-700 dark:text-teal-400" />
                ) : (
                  <FileDown className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                )}
                <span>Phiếu nghe &amp; sửa lỗi phát âm GV (Minh Anh)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleProtectedDocDownload(
                    'survey-pack',
                    '/api/export/survey-pack-docx',
                    'Bo_3_Phieu_Khao_Sat_Va_Pilot_Test_PHY_ENGLISH.docx',
                    'Bộ 3 Phiếu Khảo Sát (GV · HS · Pilot)'
                  )
                }
                disabled={downloadingKey !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-indigo-300 bg-indigo-50/80 px-3 py-2 text-left text-xs font-semibold text-indigo-950 transition-colors hover:border-indigo-500 hover:bg-indigo-50 disabled:opacity-60 dark:border-indigo-800/60 dark:bg-indigo-950/30 dark:text-indigo-200"
              >
                {downloadingKey === 'survey-pack' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-700 dark:text-indigo-400" />
                ) : (
                  <FileDown className="h-4 w-4 shrink-0 text-indigo-700 dark:text-indigo-400" />
                )}
                <span>Bộ 3 Phiếu Khảo Sát (GV · HS · Pilot .docx)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleProtectedDocDownload(
                    'review-pack',
                    '/api/export/lesson-review-pack-docx',
                    'Bo_Phieu_5HS_Kiem_Tra_Ca_4_Bai_Giao_An_Song_Ngu.docx',
                    'Bộ Phiếu 5 HS kiểm tra cả 4 bài'
                  )
                }
                disabled={downloadingKey !== null}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#164E78] bg-[#164E78] px-3 py-2 text-left text-xs font-semibold text-white transition-colors hover:bg-[#123f61] disabled:opacity-60"
              >
                {downloadingKey === 'review-pack' ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                ) : (
                  <FileDown className="h-4 w-4 shrink-0" />
                )}
                <span>Bộ Phiếu 5 HS kiểm tra cả 4 bài (.docx)</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mission Pillars */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          'Hỗ trợ giáo viên Vật lí THPT không chuyên tiếng Anh vượt qua rào cản phát âm và phản xạ đứng lớp.',
          'Tiết kiệm thời gian chuyển đổi giáo án tiếng Việt sang giáo án song ngữ hai cột nhưng vẫn giữ chuẩn kiến thức Vật lí.',
          'Nâng cao sự tự tin của giáo viên trước khi lên lớp thông qua môi trường tập giảng an toàn, không áp lực.',
          'Mở rộng cơ hội tiếp cận giáo dục STEM song ngữ cho học sinh phổ thông đại trà trên toàn quốc.',
          'Phát huy năng lực tiếng Anh (IELTS 7.0–8.0) và Vật lí của học sinh THPT trong vai trò trợ giảng có ích cho xã hội.',
          'Vận hành mô hình doanh nghiệp xã hội bền vững, tài trợ 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố.',
        ].map((mission, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
          >
            <p className="font-mono-tabular text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
              0{idx + 1}.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {mission}
            </p>
          </div>
        ))}
      </div>

      {/* Internal SV_STARTUP Strategy Blocks (Admin & 5 Student Mentors Only) */}
      {canDownloadProposal && (
        <>
      {/* Competitive Advantage Matrix */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-[#164E78] dark:text-[#38BDF8]" />
          <h2 className="text-base font-semibold text-[#101827] dark:text-white">
            Ma trận so sánh lợi thế cạnh tranh của PHY-ENGLISH
          </h2>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Tiêu chí sư phạm & công nghệ</th>
                <th className="rounded-t-lg bg-[#164E78]/10 px-3 py-2.5 font-semibold text-[#164E78] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]">
                  PHY-ENGLISH
                </th>
                <th className="px-3 py-2.5 font-medium">AI đa năng (ChatGPT)</th>
                <th className="px-3 py-2.5 font-medium">App tiếng Anh phổ thông</th>
                <th className="px-3 py-2.5 font-medium">Gia sư tiếng Anh ngoài</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {COMPETITIVE_MATRIX.map((row) => (
                <tr key={row.criterion}>
                  <td className="py-3 pr-4 font-medium text-[#101827] dark:text-white">
                    {row.criterion}
                  </td>
                  <td className="bg-[#164E78]/5 px-3 py-3 font-semibold text-[#164E78] dark:bg-[#38BDF8]/10 dark:text-[#38BDF8]">
                    {row.phyEnglish}
                  </td>
                  <td className="px-3 py-3 text-slate-600 dark:text-slate-400">{row.genericAi}</td>
                  <td className="px-3 py-3 text-slate-600 dark:text-slate-400">{row.englishApp}</td>
                  <td className="px-3 py-3 text-slate-600 dark:text-slate-400">{row.tutor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Social Lean Canvas */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-[#164E78] dark:text-[#38BDF8]" />
          <h2 className="text-base font-semibold text-[#101827] dark:text-white">
            Khung Mô hình Kinh doanh Tạo Tác động Xã hội (Social Lean Canvas)
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {LEAN_CANVAS.map((block) => (
            <div
              key={block.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
            >
              <h3 className="text-xs font-semibold text-[#164E78] dark:text-[#38BDF8]">
                {block.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {block.content}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Impact & Sustainability Simulator for Judges */}
      <section className="rounded-2xl border border-[#164E78]/25 bg-white p-6 dark:border-[#38BDF8]/30 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#101827] dark:text-white">
              Công cụ mô phỏng Tác động & Tính khả thi tài chính (Dành cho Ban Giám khảo & Hiệu trưởng)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Mô phỏng kế hoạch triển khai dự kiến theo quy mô trường học — hoàn toàn tách biệt với số liệu thực tế bên dưới.
            </p>
          </div>
          <span className="font-mono-tabular text-[11px] font-medium text-amber-700 dark:text-amber-400">
            Mô phỏng kế hoạch · Chưa phải doanh thu đã phát sinh
          </span>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 text-xs lg:col-span-5">
            <div>
              <div className="flex justify-between">
                <span>Số trường THPT tham gia triển khai</span>
                <span className="font-mono-tabular font-semibold">{simSchools} trường</span>
              </div>
              <input
                type="range"
                min={1}
                max={60}
                step={1}
                value={simSchools}
                onChange={(e) => setSimSchools(Number(e.target.value))}
                className="mt-1 w-full accent-[#164E78]"
              />
            </div>
            <div>
              <div className="flex justify-between">
                <span>Số giáo viên Vật lí / trường</span>
                <span className="font-mono-tabular font-semibold">{simTeachersPerSchool} giáo viên</span>
              </div>
              <input
                type="range"
                min={2}
                max={12}
                step={1}
                value={simTeachersPerSchool}
                onChange={(e) => setSimTeachersPerSchool(Number(e.target.value))}
                className="mt-1 w-full accent-[#0284C7]"
              />
            </div>
            <div>
              <div className="flex justify-between">
                <span>Số bài dạy song ngữ / GV / tháng</span>
                <span className="font-mono-tabular font-semibold">{simLessonsPerMonth} bài/tháng</span>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                step={1}
                value={simLessonsPerMonth}
                onChange={(e) => setSimLessonsPerMonth(Number(e.target.value))}
                className="mt-1 w-full accent-[#D97706]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
              <p className="text-[11px] text-slate-500">Tổng giáo viên & Suất Pro tài trợ vùng khó của thành phố</p>
              <p className="mt-1 font-mono-tabular text-xl font-bold text-[#101827] dark:text-white">
                {totalSimTeachers} GV <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">(+{simFreeScholarshipTeachers} suất Pro miễn phí)</span>
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
              <p className="text-[11px] text-slate-500">Học sinh THPT hưởng lợi gián tiếp / năm</p>
              <p className="mt-1 font-mono-tabular text-xl font-bold text-[#164E78] dark:text-[#38BDF8]">
                {simStudentsReached.toLocaleString('vi-VN')} học sinh
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
              <p className="text-[11px] text-slate-500">Tổng giờ soạn bài tiết kiệm cho giáo viên / năm học</p>
              <p className="mt-1 font-mono-tabular text-xl font-bold text-[#101827] dark:text-white">
                {simHoursSavedPerYear.toLocaleString('vi-VN')} giờ
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
              <p className="text-[11px] text-slate-500">Doanh thu dự kiến · Học bổng HS (50k/buổi 30p) · AI / tháng</p>
              <p className="mt-1 font-mono-tabular text-xl font-bold text-emerald-700 dark:text-emerald-400">
                ~{simEstimatedMonthlyRevenueM} trđ{' '}
                <span className="text-xs font-normal text-slate-500">
                  · HS ~{simMentorScholarshipM}tr · AI ~{simEstimatedAiCostM}tr
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Vision: Youth Teaching Assistant Center + AI Platform & 3-Phase Roadmap */}
      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#164E78] dark:text-[#38BDF8]">
            Tầm nhìn dài hạn & Mô hình mở rộng bền vững
          </p>
          <h2 className="mt-1 text-base font-semibold text-[#101827] dark:text-white">
            Trung tâm Trợ giảng trẻ kết hợp Nền tảng AI PHY-ENGLISH
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Hướng tới vận hành một trung tâm hoạt động thực tế gồm 2 động cơ bổ trợ: <strong>Nền tảng web AI PHY-ENGLISH</strong> là công cụ chuẩn hóa hàng ngày và kênh quảng bá tự nhiên tới các trường THPT toàn quốc; <strong>Trung tâm Trợ giảng trẻ</strong> thu hút, đào tạo và trả thù lao minh bạch cho học sinh giỏi & sinh viên có năng lực ngoại ngữ – chuyên môn trực tiếp đồng hành cùng giáo viên.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-3 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <p className="font-semibold text-[#164E78] dark:text-[#38BDF8]">
              1. Tuyển chọn & Đào tạo chuẩn hóa
            </p>
            <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
              Tuyển học sinh giỏi THPT và sinh viên ĐH Sư phạm, KHTN, Bách khoa, Ngoại ngữ đạt IELTS ≥ 7.0, vượt bài kiểm tra thuật ngữ Vật lí 10–12 và được tập huấn kỹ năng Trợ giảng ngược tôn trọng chuyên môn sư phạm của thầy/cô.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <p className="font-semibold text-[#164E78] dark:text-[#38BDF8]">
              2. Cơ chế trả thù lao & Chứng nhận
            </p>
            <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
              Trả thù lao minh bạch theo buổi tập giảng Zoom 1-1 (~100.000đ/giờ trực tuyến) và định mức kiểm duyệt giáo án, gắn đánh giá chất lượng từ giáo viên kèm chứng nhận đóng góp giáo dục cộng đồng.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <p className="font-semibold text-[#164E78] dark:text-[#38BDF8]">
              3. Quảng bá tới các trường toàn quốc
            </p>
            <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
              Mở gói dùng thử miễn phí ứng dụng kết hợp tặng 01 buổi chuyên đề/tập huấn mẫu trực tuyến (45–60 phút) cho Tổ Vật lí từng trường THPT để tạo trải nghiệm thực tế trước khi ký gói B2B theo học kỳ.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-[#101827] dark:text-white">
            Lộ trình triển khai & nhân rộng 3 giai đoạn (2026–2028)
          </h3>
          <div className="mt-3 grid gap-4 md:grid-cols-3 text-xs">
            {[
              {
                phase: 'Giai đoạn 1 · 2026 (Hạt nhân thí điểm)',
                title: 'Chuẩn hóa tại THPT Quang Trung – Đống Đa',
                desc: 'Triển khai thực tế cùng tổ Vật lí trường THPT Quang Trung và 5 học sinh trợ giảng sáng lập; ban hành bộ quy chuẩn tuyển chọn & đào tạo Trợ giảng trẻ.',
              },
              {
                phase: 'Giai đoạn 2 · 2027 (Thành lập mạng lưới Trung tâm)',
                title: 'Thu hút HS/SV tài năng & mở rộng cụm Hà Nội',
                desc: 'Tuyển chọn, đào tạo và trả thù lao 30+ học sinh giỏi và sinh viên ĐH Sư phạm/KHTN/Ngoại ngữ (IELTS ≥ 7.0); ký kết B2B với 10–15 trường THPT qua workshop mẫu trực tuyến.',
              },
              {
                phase: 'Giai đoạn 3 · 2028 (Phủ sóng toàn quốc)',
                title: 'Quảng bá toàn quốc, mở rộng KHTN & vùng khó',
                desc: 'Vận hành Trung tâm Trợ giảng trẻ kết hợp AI phục vụ các trường THPT cả nước; mở rộng sang Toán – Hóa – Sinh và duy trì chương trình tài trợ 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố.',
              },
            ].map((rm) => (
              <div key={rm.phase} className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <p className="font-mono-tabular text-[11px] font-semibold text-[#164E78] dark:text-[#38BDF8]">
                  {rm.phase}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#101827] dark:text-white">{rm.title}</p>
                <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-400">{rm.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
        </>
      )}

      {/* Transparent Comparison: Real Data vs Project Goals */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-[#164E78] dark:text-[#38BDF8]" />
            <h2 className="text-base font-semibold text-[#101827] dark:text-white">
              Chỉ số thực tế ghi nhận từ tài khoản hiện tại
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Chỉ hiển thị số liệu có căn cứ thực tế trong cơ sở dữ liệu, không trộn lẫn dữ liệu trải nghiệm.
          </p>
          <dl className="mt-4 divide-y divide-slate-100 text-sm dark:divide-slate-800">
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600 dark:text-slate-400">Giáo án song ngữ đã chuyển đổi</dt>
              <dd className="font-mono-tabular font-semibold text-[#101827] dark:text-white">
                {realLessonsCount} giáo án
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600 dark:text-slate-400">Buổi trợ giảng Zoom đã đặt</dt>
              <dd className="font-mono-tabular font-semibold text-[#101827] dark:text-white">
                {realBookingsCount} buổi
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600 dark:text-slate-400">Thời gian soạn bài tiết kiệm (tự khai báo)</dt>
              <dd className="font-mono-tabular font-semibold text-[#101827] dark:text-white">
                {prepSaved !== null ? `${prepSaved} phút / bài` : 'Chưa khai báo'}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600 dark:text-slate-400">Thay đổi độ tự tin trước → sau</dt>
              <dd className="font-mono-tabular font-semibold text-[#101827] dark:text-white">
                {confidenceDelta !== null
                  ? `${confidenceDelta >= 0 ? '+' : ''}${confidenceDelta} điểm (thang 10)`
                  : 'Chưa tự đánh giá'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900/50">
          <h2 className="text-base font-semibold text-[#101827] dark:text-white">
            Mục tiêu dự kiến giai đoạn triển khai thí điểm (chưa phải kết quả đã đạt)
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Mục tiêu định hướng của nhóm dự án SV_STARTUP lần thứ IX nhằm đo lường tác động khi mở rộng ra các trường THPT.
          </p>
          <dl className="mt-4 divide-y divide-slate-200/70 text-sm dark:divide-slate-800">
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600 dark:text-slate-400">Mục tiêu giáo viên được hỗ trợ</dt>
              <dd className="font-mono-tabular font-semibold text-[#164E78] dark:text-[#38BDF8]">
                {config.impactTargets.targetTeachers} giáo viên
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600 dark:text-slate-400">Mục tiêu giáo án được chuyển đổi</dt>
              <dd className="font-mono-tabular font-semibold text-[#164E78] dark:text-[#38BDF8]">
                {config.impactTargets.targetLessons} giáo án
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600 dark:text-slate-400">Mục tiêu buổi tập giảng trực tiếp</dt>
              <dd className="font-mono-tabular font-semibold text-[#164E78] dark:text-[#38BDF8]">
                {config.impactTargets.targetSessions} buổi Zoom
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600 dark:text-slate-400">Học sinh hưởng lợi gián tiếp (ước tính 40 HS/lớp)</dt>
              <dd className="font-mono-tabular font-semibold text-[#164E78] dark:text-[#38BDF8]">
                {config.impactTargets.targetStudentsReached.toLocaleString('vi-VN')} học sinh
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}

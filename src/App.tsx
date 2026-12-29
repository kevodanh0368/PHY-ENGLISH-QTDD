import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  Clock,
  FileText,
  HeartHandshake,
  HelpCircle,
  Home,
  Languages,
  Layers,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Mic,
  Moon,
  QrCode,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import { BrandMark } from './components/BrandMark';
import { CorpusLibraryView } from './components/CorpusAndExpertView';
import { DashboardView } from './components/DashboardView';
import { LessonStudioView } from './components/LessonStudioView';
import { MentorWorkspaceView } from './components/MentorWorkspaceView';
import { MistakesNotebookView } from './components/MistakesNotebookView';
import { PreClassView } from './components/PreClassView';
import {
  PackagesView,
  ProgressDashboardView,
  SocialImpactView,
} from './components/ProgressPackagesImpactView';
import { QuickTranslateAndSOSView } from './components/QuickTranslateAndSOSView';
import { ProjectPosterModal } from './components/ProjectPosterModal';
import { VideoStudioModal } from './components/VideoStudioModal';
import { ShareQrModal } from './components/ShareQrModal';
import { SpeakingLabView } from './components/SpeakingLabView';
import { VoiceSettingsModal } from './components/VoiceSettingsModal';
import { ZoomMentorsView } from './components/ZoomMentorsView';
import {
  DEFAULT_PLATFORM_CONFIG,
  DEMO_BOOKING_EXAMPLE,
  DEMO_CORPUS_ITEMS,
  DEMO_LESSON_PLAN_FREE_FALL,
  DEMO_LESSON_PLANS,
  DEMO_MISTAKES,
} from './data/demoData';
import { getTtsMode, SUPPORTED_VOICES, type TtsMode } from './lib/audioService';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  signInWithGooglePopup,
  signOutFirebase,
  testFirestoreConnection,
} from './lib/firebase';
import {
  createCorpusItemDoc,
  createLessonPlanDoc,
  createMistakeDoc,
  createPracticeLogDoc,
  createZoomBookingDoc,
  deleteAllUserOwnedData,
  deleteLessonPlanDoc,
  deleteMistakeDoc,
  ensureUserProfile,
  fetchCommunitySharedLessonPlans,
  fetchCorpusItems,
  fetchPlatformConfig,
  fetchProjectPublishedLessonPlans,
  fetchUserBookings,
  fetchUserCorpusItems,
  fetchUserLessonPlans,
  fetchUserMistakes,
  fetchUserPracticeLogs,
  savePlatformConfig,
  updateLessonPlanDoc,
  updateMistakeDoc,
  updateUserProfileFields,
  updateZoomBookingDoc,
} from './lib/firestoreStore';
import type {
  ActivityType,
  AppSection,
  CorpusItem,
  LessonPlan,
  MistakeCategory,
  MistakeEntry,
  PlatformConfigData,
  PracticeLog,
  UserProfile,
  ZoomBooking,
} from './types/phyEnglish';

interface NavItem {
  id: AppSection;
  label: string;
  shortLabel: string;
  icon: typeof Home;
  group: 'core' | 'companion' | 'admin';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Trang chủ', shortLabel: 'Trang chủ', icon: Home, group: 'core' },
  { id: 'lesson-studio', label: 'Giáo án của tôi', shortLabel: 'Giáo án', icon: FileText, group: 'core' },
  { id: 'speaking-lab', label: 'Phòng luyện phản xạ', shortLabel: 'Luyện nói', icon: Mic, group: 'core' },
  { id: 'quick-translate', label: 'Dịch nhanh & SOS', shortLabel: 'Dịch nhanh', icon: Languages, group: 'core' },
  { id: 'pre-class', label: 'Tôi sắp lên lớp', shortLabel: 'Sắp lên lớp', icon: Clock, group: 'core' },
  { id: 'mistakes', label: 'Sổ tay lỗi sai', shortLabel: 'Lỗi sai', icon: BookMarked, group: 'core' },
  { id: 'zoom-mentors', label: 'Tập giảng Zoom 1-1', shortLabel: 'Zoom', icon: Video, group: 'companion' },
  { id: 'mentor-workspace', label: 'Trợ giảng & Phân quyền', shortLabel: 'Trợ giảng', icon: Users, group: 'companion' },
  { id: 'corpus', label: 'Kho ngữ liệu chuẩn hóa', shortLabel: 'Ngữ liệu', icon: BookOpen, group: 'companion' },
  { id: 'progress', label: 'Tiến bộ của tôi', shortLabel: 'Tiến bộ', icon: BarChart3, group: 'companion' },
  { id: 'packages', label: 'Khóa học & Dịch vụ', shortLabel: 'Dịch vụ', icon: Layers, group: 'companion' },
  { id: 'social-impact', label: 'Tác động xã hội', shortLabel: 'Tác động', icon: HeartHandshake, group: 'companion' },
];

const SECTION_TITLE_MAP: Record<AppSection, string> = {
  dashboard: 'Tổng quan phòng tập giảng',
  'lesson-studio': 'Chuyển đổi & quản lí giáo án song ngữ',
  'speaking-lab': 'Phòng luyện phản xạ – Lộ trình 5 khu vực khép kín',
  'quick-translate': 'Dịch nhanh câu giảng & Thư viện SOS',
  'pre-class': 'Ôn khẩn cấp trước giờ lên lớp',
  mistakes: 'Sổ tay lỗi sai thông minh',
  'zoom-mentors': 'Tập giảng Zoom cùng 5 học sinh trợ giảng',
  corpus: 'Kho ngữ liệu Vật lí song ngữ',
  'expert-corner': 'Góc chuyên gia & Đồng hành chuyên môn',
  progress: 'Hồ sơ tiến bộ cá nhân',
  packages: 'Khóa học & Gói dịch vụ PHY-ENGLISH',
  'social-impact': 'Giá trị tác động xã hội · SV_STARTUP IX',
  'mentor-workspace': 'Không gian điều phối Trợ giảng & Kiểm duyệt',
};

export default function App() {
  const [section, setSection] = useState<AppSection>('dashboard');
  const [lessonCreateMode, setLessonCreateMode] = useState(false);
  const [speakingInitialZone, setSpeakingInitialZone] = useState<'terms' | 'lesson-sentences'>('terms');

  // Theme state (Light default, persisted in localStorage)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('phy_english_theme') === 'dark';
    } catch {
      return false;
    }
  });

  // Auth & profile state
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingAccountData, setDeletingAccountData] = useState(false);

  // Voice & local UX preferences
  const [voiceId, setVoiceId] = useState<string>(() => {
    try {
      return localStorage.getItem('phy_english_voice') || 'en-GB-female';
    } catch {
      return 'en-GB-female';
    }
  });
  const [speed, setSpeed] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('phy_english_speed_v2'));
      return saved >= 0.75 && saved <= 1.25 ? saved : 1;
    } catch {
      return 1;
    }
  });
  const [ttsMode, setTtsModeState] = useState<TtsMode>(() => getTtsMode());
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [recordingConsent, setRecordingConsent] = useState<boolean>(() => {
    try {
      return localStorage.getItem('phy_english_recording_consent') === 'true';
    } catch {
      return false;
    }
  });
  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('phy_english_onboarding_dismissed') === 'true';
    } catch {
      return false;
    }
  });

  // Mobile drawer, Guide modal, QR Share modal & Poster modal
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [posterModalOpen, setPosterModalOpen] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);

  // Domain data (real Firestore + clearly marked project sample items)
  const [userLessons, setUserLessons] = useState<LessonPlan[]>([]);
  const [projectLessons, setProjectLessons] = useState<LessonPlan[]>([]);
  const [communityLessons, setCommunityLessons] = useState<LessonPlan[]>([]);
  const [demoLessonOverrides, setDemoLessonOverrides] = useState<
    Record<string, Partial<LessonPlan>>
  >(() => {
    try {
      const raw = localStorage.getItem('phy_english_demo_overrides_v1');
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, Partial<LessonPlan>>) : {};
    } catch {
      return {};
    }
  });
  const [lastEditedSectionByLesson, setLastEditedSectionByLesson] = useState<
    Record<string, string>
  >({});
  const [activeLessonId, setActiveLessonId] = useState<string>(DEMO_LESSON_PLAN_FREE_FALL.id);
  const [userMistakes, setUserMistakes] = useState<MistakeEntry[]>([]);
  const [guestMistakes, setGuestMistakes] = useState<MistakeEntry[]>([]);
  const [userBookings, setUserBookings] = useState<ZoomBooking[]>([]);
  const [practiceLogs, setPracticeLogs] = useState<PracticeLog[]>([]);
  const [guestPracticeLogs, setGuestPracticeLogs] = useState<PracticeLog[]>(() => {
    try {
      const raw = localStorage.getItem('phy_english_guest_logs');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as PracticeLog[]).slice(0, 50) : [];
    } catch {
      return [];
    }
  });
  const [dbCorpusItems, setDbCorpusItems] = useState<CorpusItem[]>([]);
  const [userCorpusItems, setUserCorpusItems] = useState<CorpusItem[]>([]);
  const [platformConfig, setPlatformConfig] = useState<PlatformConfigData>(DEFAULT_PLATFORM_CONFIG);

  // Global status / error notifications
  const [toast, setToast] = useState<{ type: 'info' | 'error'; text: string } | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(typeof navigator !== 'undefined' ? !navigator.onLine : false);

  const showToast = useCallback((text: string, type: 'info' | 'error' = 'info') => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Apply dark mode class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('phy_english_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  // Online/offline listeners
  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Load public platform config, project-published lessons, community-shared lessons & project-verified corpus on boot
  const loadPublicData = useCallback(async () => {
    try {
      const [cfg, corpus, projLessons, commLessons] = await Promise.all([
        fetchPlatformConfig(),
        fetchCorpusItems().catch(() => [] as CorpusItem[]),
        fetchProjectPublishedLessonPlans().catch(() => [] as LessonPlan[]),
        fetchCommunitySharedLessonPlans().catch(() => [] as LessonPlan[]),
      ]);
      if (cfg && Array.isArray(cfg.packages) && cfg.packages.length > 0) {
        const mergedPackages = cfg.packages.map((pkg) => {
          const def = DEFAULT_PLATFORM_CONFIG.packages.find((d) => d.id === pkg.id);
          const hasLegacy30 =
            pkg.mentorSessionsLabel?.includes('30%') ||
            pkg.mentorSessionsLabel?.includes('Trích quỹ vùng khó') ||
            pkg.subtitle?.includes('30%') ||
            pkg.subtitle?.includes('tài trợ chéo') ||
            (Array.isArray(pkg.features) &&
              pkg.features.some((f) => f.includes('30%') || f.includes('tài trợ chéo')));
          if (
            def &&
            (!pkg.priceLabel ||
              pkg.priceLabel.includes('Đang cập nhật') ||
              pkg.priceLabel.includes('149.000đ') ||
              pkg.priceLabel.includes('399.000đ') ||
              hasLegacy30)
          ) {
            return {
              ...pkg,
              subtitle: pkg.id === 'FREE' || hasLegacy30 ? def.subtitle : pkg.subtitle,
              priceLabel: def.priceLabel,
              durationLabel: def.durationLabel,
              mentorSessionsLabel: def.mentorSessionsLabel,
              features: hasLegacy30 ? def.features : pkg.features,
            };
          }
          return pkg;
        });
        setPlatformConfig({ ...cfg, packages: mergedPackages });
      }
      setDbCorpusItems(corpus);
      setProjectLessons(projLessons);
      setCommunityLessons(commLessons);
    } catch {
      // Public fallback data stays active
    }
  }, []);

  useEffect(() => {
    testFirestoreConnection();
    loadPublicData();
  }, [loadPublicData]);

  // Load user-owned data when signed in
  const loadAuthenticatedUserData = useCallback(
    async (user: User) => {
      try {
        const userProf = await ensureUserProfile({
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
        });
        setProfile(userProf);
        if (userProf.preferredVoice) setVoiceId(userProf.preferredVoice);
        if (typeof userProf.preferredSpeed === 'number') {
          let hasExplicitV2Speed = false;
          try {
            hasExplicitV2Speed = Boolean(localStorage.getItem('phy_english_speed_v2'));
          } catch {
            hasExplicitV2Speed = false;
          }
          // Migrate old 0.85 default smoothly to crisp natural 1.0x unless the teacher explicitly chose 0.85 in v2
          const resolvedSpeed =
            !hasExplicitV2Speed && userProf.preferredSpeed === 0.85
              ? 1
              : Math.max(0.75, Math.min(1.25, userProf.preferredSpeed));
          setSpeed(resolvedSpeed);
        }
        if (typeof userProf.recordingConsent === 'boolean') {
          setRecordingConsent(userProf.recordingConsent);
        }
        if (typeof userProf.onboardingDismissed === 'boolean') {
          setOnboardingDismissed(userProf.onboardingDismissed);
        }

        const [lessons, mistakes, bookings, logs, myCorpus] = await Promise.all([
          fetchUserLessonPlans(user.uid),
          fetchUserMistakes(user.uid),
          fetchUserBookings(user.uid),
          fetchUserPracticeLogs(user.uid),
          fetchUserCorpusItems(user.uid).catch(() => [] as CorpusItem[]),
        ]);
        setUserLessons(lessons);
        setUserMistakes(mistakes);
        setUserBookings(bookings);
        setPracticeLogs(logs);
        setUserCorpusItems(myCorpus);

        if (lessons.length > 0) {
          setActiveLessonId((prev) =>
            prev === DEMO_LESSON_PLAN_FREE_FALL.id ? lessons[0].id : prev
          );
        }
      } catch (err) {
        console.error('Failed to load user workspace data:', err);
        showToast(
          'Không thể tải đầy đủ dữ liệu đám mây lúc này. Vui lòng kiểm tra kết nối mạng.',
          'error'
        );
      }
    },
    [showToast]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        await loadAuthenticatedUserData(user);
      } else {
        setProfile(null);
        setUserLessons([]);
        setUserMistakes([]);
        setUserBookings([]);
        setPracticeLogs([]);
        setUserCorpusItems([]);
        setActiveLessonId(DEMO_LESSON_PLAN_FREE_FALL.id);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [loadAuthenticatedUserData]);

  // Combined lists: strictly current teacher's own lessons + project lessons + voluntarily shared community lessons
  const allLessons = useMemo<LessonPlan[]>(() => {
    const seen = new Set<string>();
    const combined: LessonPlan[] = [];
    const mergedDemoLessons = DEMO_LESSON_PLANS.map((demo) =>
      demoLessonOverrides[demo.id] ? { ...demo, ...demoLessonOverrides[demo.id] } : demo
    );
    for (const item of [
      ...userLessons,
      ...projectLessons,
      ...communityLessons,
      ...mergedDemoLessons,
    ]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
    return combined;
  }, [userLessons, projectLessons, communityLessons, demoLessonOverrides]);

  const allPracticeLogs = useMemo<PracticeLog[]>(
    () => (authUser ? practiceLogs : guestPracticeLogs),
    [authUser, practiceLogs, guestPracticeLogs]
  );

  const activeLesson = useMemo<LessonPlan>(
    () => allLessons.find((l) => l.id === activeLessonId) || allLessons[0],
    [allLessons, activeLessonId]
  );

  const allMistakes = useMemo<MistakeEntry[]>(
    () => (authUser ? [...userMistakes, ...DEMO_MISTAKES] : [...guestMistakes, ...DEMO_MISTAKES]),
    [authUser, userMistakes, guestMistakes]
  );

  const allBookings = useMemo<ZoomBooking[]>(
    () => [...userBookings, DEMO_BOOKING_EXAMPLE],
    [userBookings]
  );

  const allCorpusItems = useMemo<CorpusItem[]>(() => {
    const seen = new Set<string>();
    const combined: CorpusItem[] = [];
    for (const item of [...userCorpusItems, ...dbCorpusItems, ...DEMO_CORPUS_ITEMS]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
    return combined;
  }, [userCorpusItems, dbCorpusItems]);

  const isAdmin =
    profile?.role === 'admin' ||
    authUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const isMentorOrHigher = useMemo(
    () =>
      Boolean(
        isAdmin ||
          (profile && ['mentor', 'guiding_teacher', 'admin'].includes(profile.role))
      ),
    [isAdmin, profile]
  );

  const activeVoicePreset = useMemo(
    () => SUPPORTED_VOICES.find((v) => v.id === voiceId) || SUPPORTED_VOICES[0],
    [voiceId]
  );

  const teacherGreetingName = useMemo(() => {
    if (profile?.displayName) return profile.displayName;
    if (authUser?.displayName) return authUser.displayName;
    return 'Thầy/Cô';
  }, [profile, authUser]);

  // Auth actions
  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithGooglePopup();
      showToast('Đăng nhập thành công. Dữ liệu giáo án, sổ tay lỗi và lịch Zoom đã được đồng bộ.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đăng nhập bị hủy hoặc gặp lỗi.';
      if (!msg.includes('popup-closed-by-user')) {
        showToast(`Không thể đăng nhập Google: ${msg}`, 'error');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    await signOutFirebase();
    showToast('Đã đăng xuất khỏi tài khoản.');
  };

  const handleDeletePersonalData = async () => {
    if (!authUser) return;
    setDeletingAccountData(true);
    try {
      await deleteAllUserOwnedData(authUser.uid);
      setDeleteConfirmOpen(false);
      setAccountMenuOpen(false);
      await signOutFirebase();
      showToast('Đã xóa toàn bộ giáo án, sổ tay lỗi sai, lịch sử luyện và hồ sơ cá nhân của thầy/cô.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Không thể xóa dữ liệu lúc này.',
        'error'
      );
    } finally {
      setDeletingAccountData(false);
    }
  };

  // Preferences handlers
  const handleSaveVoiceSettings = async (
    nextVoice: string,
    nextSpeed: number,
    nextMode?: TtsMode
  ) => {
    setVoiceId(nextVoice);
    setSpeed(nextSpeed);
    if (nextMode) setTtsModeState(nextMode);
    try {
      localStorage.setItem('phy_english_voice', nextVoice);
      localStorage.setItem('phy_english_speed_v2', String(nextSpeed));
    } catch {
      // ignore
    }
    if (authUser) {
      try {
        await updateUserProfileFields(authUser.uid, {
          preferredVoice: nextVoice,
          preferredSpeed: nextSpeed,
        });
      } catch {
        // non-blocking
      }
    }
    const speedLabel = `${nextSpeed.toString().replace('.', ',')}×`;
    showToast(
      nextMode === 'studio'
        ? `Đã lưu cài đặt: Giọng AI tự nhiên · Tốc độ ${speedLabel}.`
        : `Đã lưu cài đặt: Giọng trên thiết bị · Tốc độ ${speedLabel}.`
    );
  };

  const handleGrantConsent = async () => {
    setRecordingConsent(true);
    try {
      localStorage.setItem('phy_english_recording_consent', 'true');
    } catch {
      // ignore
    }
    if (authUser) {
      try {
        await updateUserProfileFields(authUser.uid, { recordingConsent: true });
      } catch {
        // non-blocking
      }
    }
  };

  const handleDismissOnboarding = async () => {
    setOnboardingDismissed(true);
    try {
      localStorage.setItem('phy_english_onboarding_dismissed', 'true');
    } catch {
      // ignore
    }
    if (authUser) {
      try {
        await updateUserProfileFields(authUser.uid, { onboardingDismissed: true });
      } catch {
        // non-blocking
      }
    }
  };

  // Domain mutations
  const handleSaveNewLesson = async (
    plan: Omit<LessonPlan, 'id' | 'ownerId' | 'ownerName' | 'createdAt' | 'updatedAt' | 'isDemo'>
  ): Promise<LessonPlan | null> => {
    if (!authUser) {
      // Allow immediate session preview clearly marked as temporary if not signed in
      const tempPlan: LessonPlan = {
        ...plan,
        id: `session_${Date.now()}`,
        ownerId: 'guest',
        ownerName: 'Phiên trải nghiệm tạm thời (chưa lưu đám mây)',
        isDemo: true,
      };
      setUserLessons((prev) => [tempPlan, ...prev]);
      setActiveLessonId(tempPlan.id);
      showToast(
        'Đã tạo giáo án trong phiên làm việc hiện tại. Hãy đăng nhập Google để lưu lâu dài trên đám mây.'
      );
      return tempPlan;
    }

    const safePlan = isMentorOrHigher ? plan : { ...plan, publishedByProject: false };
    const saved = await createLessonPlanDoc(authUser.uid, teacherGreetingName, safePlan);
    setUserLessons((prev) => [saved, ...prev]);
    if (saved.publishedByProject) {
      setProjectLessons((prev) => [saved, ...prev.filter((l) => l.id !== saved.id)]);
    }
    if (saved.sharedToCommunity) {
      setCommunityLessons((prev) => [saved, ...prev.filter((l) => l.id !== saved.id)]);
    }
    setActiveLessonId(saved.id);
    showToast(
      saved.publishedByProject
        ? 'Đã lưu và phát hành giáo án thành bài mẫu của nhóm dự án cho mọi giáo viên.'
        : saved.sharedToCommunity
          ? 'Đã lưu giáo án và chia sẻ lên Kho dùng chung cộng đồng giáo viên.'
          : 'Đã lưu giáo án song ngữ vào kho cá nhân (chỉ mình thầy/cô xem được).'
    );
    return saved;
  };

  const handleUpdateLesson = async (planId: string, updates: Partial<LessonPlan>) => {
    if (planId.startsWith('demo-') || planId.startsWith('demo_')) {
      setDemoLessonOverrides((prev) => {
        const next = {
          ...prev,
          [planId]: { ...(prev[planId] || {}), ...updates },
        };
        try {
          localStorage.setItem('phy_english_demo_overrides_v1', JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
      return;
    }
    if (!authUser || planId.startsWith('session_')) {
      setUserLessons((prev) =>
        prev.map((l) => (l.id === planId ? { ...l, ...updates } : l))
      );
      return;
    }
    await updateLessonPlanDoc(planId, updates);
    setUserLessons((prev) =>
      prev.map((l) => (l.id === planId ? { ...l, ...updates } : l))
    );
    setProjectLessons((prev) => {
      if (updates.publishedByProject === false) {
        return prev.filter((l) => l.id !== planId);
      }
      if (updates.publishedByProject === true) {
        const existingItem =
          prev.find((l) => l.id === planId) || userLessons.find((l) => l.id === planId);
        if (existingItem) {
          return [{ ...existingItem, ...updates }, ...prev.filter((l) => l.id !== planId)];
        }
      }
      return prev.map((l) => (l.id === planId ? { ...l, ...updates } : l));
    });
    setCommunityLessons((prev) => {
      if (updates.sharedToCommunity === false) {
        return prev.filter((l) => l.id !== planId);
      }
      if (updates.sharedToCommunity === true) {
        const existingItem =
          prev.find((l) => l.id === planId) || userLessons.find((l) => l.id === planId);
        if (existingItem) {
          return [{ ...existingItem, ...updates }, ...prev.filter((l) => l.id !== planId)];
        }
      }
      return prev.map((l) => (l.id === planId ? { ...l, ...updates } : l));
    });
  };

  const handleDeleteLesson = async (planId: string) => {
    try {
      if (authUser && !planId.startsWith('session_') && !planId.startsWith('demo_')) {
        await deleteLessonPlanDoc(planId);
      }
      setProjectLessons((prev) => prev.filter((l) => l.id !== planId));
      setCommunityLessons((prev) => prev.filter((l) => l.id !== planId));
      setUserLessons((prev) => {
        const remaining = prev.filter((l) => l.id !== planId);
        if (activeLessonId === planId) {
          setActiveLessonId(remaining[0]?.id ?? DEMO_LESSON_PLAN_FREE_FALL.id);
        }
        return remaining;
      });
      showToast('Đã gỡ bỏ giáo án.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể xóa giáo án.';
      showToast(`Chưa thể gỡ giáo án: ${msg}`, 'error');
    }
  };

  const handleAddMistake = async (mistake: {
    category: MistakeCategory;
    spokenContent: string;
    suggestedCorrection: string;
    explanationVi: string;
    needsMentorSupport?: boolean;
    sharedWithMentor?: boolean;
    audioDataUrl?: string;
    audioDurationSec?: number;
  }) => {
    const wantsAudioShare = Boolean(mistake.sharedWithMentor && mistake.audioDataUrl);
    if (!authUser) {
      const localEntry: MistakeEntry = {
        id: `guest_m_${Date.now()}`,
        ownerId: 'guest',
        ownerName: 'Giáo viên (phiên tạm)',
        lessonId: activeLesson.id,
        lessonTitle: activeLesson.title,
        category: mistake.category,
        spokenContent: mistake.spokenContent,
        suggestedCorrection: mistake.suggestedCorrection,
        explanationVi: mistake.explanationVi,
        repeatCount: 1,
        status: 'needs_practice',
        needsMentorSupport: Boolean(mistake.needsMentorSupport),
        sharedWithMentor: Boolean(mistake.sharedWithMentor),
        audioDataUrl: wantsAudioShare ? mistake.audioDataUrl : undefined,
        audioDurationSec: wantsAudioShare ? mistake.audioDurationSec : undefined,
      };
      setGuestMistakes((prev) => [localEntry, ...prev]);
      showToast(
        wantsAudioShare
          ? 'Đã lưu tạm kèm đoạn ghi âm trên trình duyệt. Hãy đăng nhập Google để gửi đoạn ghi âm lên Cổng Trợ giảng.'
          : 'Đã ghi vào Sổ tay phiên tạm. Đăng nhập Google để lưu cố định trên đám mây.'
      );
      return;
    }

    const created = await createMistakeDoc(authUser.uid, {
      ownerName: profile?.displayName || authUser.displayName || authUser.email || 'Giáo viên Vật lí',
      lessonId: activeLesson.id,
      lessonTitle: activeLesson.title,
      category: mistake.category,
      spokenContent: mistake.spokenContent,
      suggestedCorrection: mistake.suggestedCorrection,
      explanationVi: mistake.explanationVi,
      repeatCount: 1,
      status: 'needs_practice',
      needsMentorSupport: Boolean(mistake.needsMentorSupport),
      sharedWithMentor: Boolean(mistake.sharedWithMentor),
      audioDataUrl: wantsAudioShare ? mistake.audioDataUrl : undefined,
      audioDurationSec: wantsAudioShare ? mistake.audioDurationSec : undefined,
    });
    setUserMistakes((prev) => [created, ...prev]);
    showToast(
      wantsAudioShare
        ? 'Đã gửi lỗi kèm đoạn ghi âm sang Cổng Trợ giảng. Thầy/cô có thể gỡ âm thanh bất cứ lúc nào trong Sổ tay.'
        : 'Đã lưu lỗi vào Sổ tay lỗi sai thông minh.'
    );
  };

  const handleUpdateMistake = async (
    id: string,
    updates: Partial<
      Pick<
        MistakeEntry,
        | 'status'
        | 'needsMentorSupport'
        | 'sharedWithMentor'
        | 'repeatCount'
        | 'audioDataUrl'
        | 'audioDurationSec'
      >
    >
  ) => {
    const normalizedUpdates =
      updates.sharedWithMentor === false
        ? { ...updates, audioDataUrl: '', audioDurationSec: 0 }
        : updates;
    if (!authUser || id.startsWith('guest_')) {
      setGuestMistakes((prev) =>
        prev.map((m) => (m.id === id ? { ...m, ...normalizedUpdates } : m))
      );
      return;
    }
    await updateMistakeDoc(id, normalizedUpdates);
    setUserMistakes((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...normalizedUpdates } : m))
    );
  };

  const handleDeleteMistake = async (id: string) => {
    if (!authUser || id.startsWith('guest_')) {
      setGuestMistakes((prev) => prev.filter((m) => m.id !== id));
      return;
    }
    await deleteMistakeDoc(id);
    setUserMistakes((prev) => prev.filter((m) => m.id !== id));
  };

  const handleCreateBooking = async (
    booking: Omit<ZoomBooking, 'id' | 'teacherId' | 'status' | 'createdAt' | 'updatedAt' | 'isDemo'>
  ) => {
    if (!authUser) throw new Error('Vui lòng đăng nhập để đặt lịch Zoom.');
    const created = await createZoomBookingDoc(authUser.uid, booking);
    setUserBookings((prev) => [created, ...prev]);
    showToast('Đã gửi yêu cầu tập giảng Zoom. Trạng thái hiện tại: Chờ xác nhận.');
  };

  const handleCancelBooking = async (bookingId: string) => {
    await updateZoomBookingDoc(bookingId, { status: 'cancelled' });
    setUserBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
    );
    showToast('Đã cập nhật trạng thái hủy lịch hẹn.');
  };

  const handleLogPractice = useCallback(
    async (
      activityType: ActivityType,
      durationMinutes: number,
      itemsPracticed: number,
      summaryVi: string,
      score?: number
    ) => {
      const cleanScore =
        typeof score === 'number' && Number.isFinite(score)
          ? Math.min(100, Math.max(0, Math.round(score)))
          : undefined;
      const summaryWithScore =
        cleanScore !== undefined ? `${summaryVi} (Điểm: ${cleanScore}/100)` : summaryVi;

      if (!authUser) {
        const guestEntry: PracticeLog = {
          id: `guest_log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          ownerId: 'guest',
          lessonId: activeLesson.id,
          lessonTitle: activeLesson.title,
          activityType,
          durationMinutes,
          itemsPracticed,
          score: cleanScore,
          summaryVi: summaryWithScore,
          createdAt: new Date().toISOString(),
        };
        setGuestPracticeLogs((prev) => {
          const next = [guestEntry, ...prev].slice(0, 50);
          try {
            localStorage.setItem('phy_english_guest_logs', JSON.stringify(next));
          } catch {
            // ignore storage limits
          }
          return next;
        });
        return;
      }

      try {
        const created = await createPracticeLogDoc(authUser.uid, {
          lessonId: activeLesson.id,
          lessonTitle: activeLesson.title,
          activityType,
          durationMinutes,
          itemsPracticed,
          summaryVi: summaryWithScore,
        });
        setPracticeLogs((prev) => [{ ...created, score: cleanScore }, ...prev]);
      } catch {
        // Non-blocking analytics log
      }
    },
    [authUser, activeLesson]
  );

  const handleAddCorpusItem = async (
    item: Omit<CorpusItem, 'id' | 'authorId' | 'createdAt' | 'updatedAt' | 'isDemo'>
  ) => {
    if (!authUser) throw new Error('Vui lòng đăng nhập để đóng góp ngữ liệu.');
    const created = await createCorpusItemDoc(authUser.uid, item);
    setUserCorpusItems((prev) => [created, ...prev]);
    if (created.status === 'mentor_reviewed' || created.status === 'teacher_verified') {
      setDbCorpusItems((prev) => [created, ...prev]);
    }
    showToast('Đã lưu mục ngữ liệu của thầy/cô (chỉ hiển thị cho mọi giáo viên sau khi nhóm dự án kiểm duyệt).');
  };

  const handleSaveSelfAssessment = async (data: {
    confidenceBefore: number;
    confidenceAfter: number;
    prepMinutesBefore: number;
    prepMinutesAfter: number;
  }) => {
    if (!authUser) return;
    await updateUserProfileFields(authUser.uid, data);
    setProfile((prev) => (prev ? { ...prev, ...data } : prev));
    showToast('Đã lưu số liệu tự đánh giá thực tế.');
  };

  const handleSavePlatformConfig = async (next: PlatformConfigData) => {
    if (!authUser || !isAdmin) return;
    await savePlatformConfig(next, teacherGreetingName);
    setPlatformConfig(next);
    showToast('Đã cập nhật cấu hình gói dịch vụ.');
  };

  const navigateTo = (target: AppSection) => {
    setSection(target);
    setLessonCreateMode(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visibleNavItems = isMentorOrHigher
    ? NAV_ITEMS
    : NAV_ITEMS.filter((item) => item.id !== 'mentor-workspace');

  const coreNav = visibleNavItems.filter((i) => i.group === 'core');
  const companionNav = visibleNavItems.filter((i) => i.group === 'companion');
  const adminNav = visibleNavItems.filter((i) => i.group === 'admin');

  const mobilePrimaryTabs: NavItem[] = [
    NAV_ITEMS[0], // Trang chủ
    NAV_ITEMS[1], // Giáo án
    NAV_ITEMS[2], // Luyện nói
    NAV_ITEMS[3], // Dịch nhanh
  ];

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-[#101827] transition-colors dark:bg-[#0B1120] dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex dark:border-slate-800 dark:bg-[#101827]">
        <button
          type="button"
          onClick={() => navigateTo('dashboard')}
          className="flex w-full items-center gap-3 border-b border-slate-200 px-5 py-4 text-left transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
          title="Về Trang chủ PHY-ENGLISH"
        >
          <BrandMark size={38} />
          <div className="min-w-0">
            <p className="truncate text-base font-bold tracking-tight text-[#101827] dark:text-white">
              PHY-ENGLISH
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              Practice before teaching
            </p>
          </div>
        </button>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          <div>
            <p className="px-2.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Phòng tập giảng cá nhân
            </p>
            <div className="mt-1.5 space-y-0.5">
              {coreNav.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#164E78] text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-2.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Đồng hành & Cộng đồng
            </p>
            <div className="mt-1.5 space-y-0.5">
              {companionNav.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#164E78] text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {adminNav.length > 0 && (
            <div>
              <p className="px-2.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                Điều phối & Kiểm duyệt
              </p>
              <div className="mt-1.5 space-y-0.5">
                {adminNav.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#164E78] text-white'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </nav>

        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/70"
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span>Hướng dẫn sử dụng</span>
          </button>
          <p className="mt-2 px-3 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
            THPT Quang Trung – Đống Đa · SV_STARTUP IX
          </p>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Utility Bar (Single clean row, compact for mobile viewport rules) */}
        <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#101827]/95">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className="rounded-lg lg:hidden"
                aria-label="Về Trang chủ"
                title="Về Trang chủ"
              >
                <BrandMark size={30} />
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#101827] dark:text-white">
                  {SECTION_TITLE_MAP[section]}
                </p>
                <div className="hidden items-center gap-1.5 sm:flex">
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    Vật lí {activeLesson.grade} – {activeLesson.title}
                    {(activeLesson.reviewStatus === 'mentor_reviewed' ||
                      activeLesson.reviewStatus === 'teacher_verified') && (
                      <span className="ml-1.5 font-medium text-teal-700 dark:text-teal-300">
                        · Đã đối chiếu chuẩn
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#164E78]/30 bg-[#164E78]/8 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[#164E78] hover:bg-[#164E78] hover:text-white dark:border-[#38BDF8]/40 dark:bg-[#38BDF8]/10 dark:text-[#38BDF8] dark:hover:bg-[#38BDF8] dark:hover:text-[#101827]"
                title="Hiện mã QR cho Giám khảo & Giáo viên quét trải nghiệm"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>Mã QR</span>
              </button>

              <button
                type="button"
                onClick={() => setVoiceModalOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-[#101827] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                title="Cài đặt giọng đọc và tốc độ chuẩn"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#164E78] dark:text-[#38BDF8]" />
                <span className="hidden sm:inline">{activeVoicePreset.label}</span>
                <span className="text-slate-400 dark:text-slate-600">·</span>
                <span className="font-mono-tabular text-[11px] text-slate-600 dark:text-slate-300">
                  {speed}x · {ttsMode === 'studio' ? 'Bản xứ AI' : 'Trên máy'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Chuyển đổi giao diện sáng tối"
                title={darkMode ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {!authReady ? (
                <div className="flex h-9 items-center px-2">
                  <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                </div>
              ) : authUser ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((v) => !v)}
                    className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium whitespace-nowrap text-[#101827] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#164E78] text-[11px] font-bold text-white">
                      {teacherGreetingName.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="hidden max-w-[120px] truncate md:inline">
                      {teacherGreetingName}
                    </span>
                  </button>

                  {accountMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-[#111827]">
                      <div className="border-b border-slate-100 pb-2.5 dark:border-slate-800">
                        <p className="truncate text-sm font-semibold text-[#101827] dark:text-white">
                          {teacherGreetingName}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {authUser.email}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-[#164E78] dark:text-[#38BDF8]">
                          Vai trò:{' '}
                          {profile?.role === 'admin'
                            ? 'Quản trị viên'
                            : profile?.role === 'guiding_teacher'
                              ? 'Giáo viên hướng dẫn'
                              : profile?.role === 'mentor'
                                ? 'Học sinh trợ giảng'
                                : 'Giáo viên Vật lí'}
                        </p>
                      </div>
                      <div className="mt-2 space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            navigateTo('mentor-workspace');
                          }}
                          className="flex min-h-[38px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-medium text-[#164E78] hover:bg-slate-100 dark:text-[#38BDF8] dark:hover:bg-slate-800"
                        >
                          <Users className="h-3.5 w-3.5" />
                          <span>Không gian Trợ giảng & Phân quyền</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            setGuideOpen(true);
                          }}
                          className="flex min-h-[38px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                          <span>Hướng dẫn sử dụng</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            setDeleteConfirmOpen(true);
                          }}
                          className="flex min-h-[38px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Xóa toàn bộ dữ liệu cá nhân</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex min-h-[38px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Đăng xuất</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={authBusy}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white hover:bg-[#123f61] disabled:opacity-60"
                >
                  {authBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LogIn className="h-3.5 w-3.5" />
                  )}
                  <span>Đăng nhập</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Offline Banner */}
        {isOffline && (
          <div className="no-print border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
            Thiết bị đang mất kết nối mạng. Các tính năng AI, giọng đọc chuẩn và đồng bộ cơ sở dữ liệu tạm thời không khả dụng cho tới khi có mạng trở lại.
          </div>
        )}

        {/* Toast notification */}
        {toast && (
          <div className="no-print fixed right-4 bottom-20 z-50 max-w-md lg:bottom-6">
            <div
              className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs shadow-lg ${
                toast.type === 'error'
                  ? 'border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200'
                  : 'border-[#164E78]/25 bg-white text-[#101827] dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
              ) : (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#164E78] dark:text-[#38BDF8]" />
              )}
              <span className="leading-relaxed">{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="ml-2 text-slate-400 hover:text-slate-600"
                aria-label="Đóng thông báo"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:py-8 lg:pb-12">
          {section === 'dashboard' && (
            <DashboardView
              teacherGreetingName={teacherGreetingName}
              activeLesson={activeLesson}
              lessons={allLessons}
              mistakes={allMistakes}
              bookings={allBookings}
              showOnboarding={!onboardingDismissed}
              onDismissOnboarding={handleDismissOnboarding}
              onNavigate={navigateTo}
              onSelectLesson={(lesson) => {
                setActiveLessonId(lesson.id);
              }}
              onOpenNewLesson={() => {
                setSection('lesson-studio');
                setLessonCreateMode(true);
              }}
              onOpenQrModal={() => setQrModalOpen(true)}
              onOpenPosterModal={isMentorOrHigher ? () => setPosterModalOpen(true) : undefined}
              onOpenVideoModal={isMentorOrHigher ? () => setVideoModalOpen(true) : undefined}
              canDownloadProposal={isMentorOrHigher}
              onNotify={showToast}
            />
          )}

          {section === 'lesson-studio' && (
            <LessonStudioView
              lessons={allLessons}
              activeLesson={activeLesson}
              voiceId={voiceId}
              speed={speed}
              isAuthenticated={Boolean(authUser)}
              currentUserId={authUser?.uid}
              canModerate={isMentorOrHigher}
              userRole={profile?.role}
              reviewerName={teacherGreetingName}
              recordingConsent={recordingConsent}
              startInCreateMode={lessonCreateMode}
              onSelectLesson={(lesson) => setActiveLessonId(lesson.id)}
              onSaveNewLesson={handleSaveNewLesson}
              onUpdateLesson={handleUpdateLesson}
              onDeleteLesson={handleDeleteLesson}
              onPracticeLesson={(lesson, targetZone) => {
                setActiveLessonId(lesson.id);
                setSpeakingInitialZone(targetZone || 'terms');
                navigateTo('speaking-lab');
              }}
              onSectionEdited={(lessonId, sectionId) => {
                setLastEditedSectionByLesson((prev) => ({ ...prev, [lessonId]: sectionId }));
              }}
              onGrantConsent={handleGrantConsent}
              onSaveMistake={handleAddMistake}
              onRequestSignIn={handleSignIn}
            />
          )}

          {section === 'speaking-lab' && (
            <SpeakingLabView
              lessons={allLessons}
              activeLesson={activeLesson}
              initialZone={speakingInitialZone}
              preferredSectionId={lastEditedSectionByLesson[activeLesson.id]}
              voiceId={voiceId}
              speed={speed}
              recordingConsent={recordingConsent}
              isAuthenticated={Boolean(authUser)}
              currentUserId={authUser?.uid}
              onSelectLesson={(lesson) => setActiveLessonId(lesson.id)}
              onRequestSignIn={handleSignIn}
              onNotify={showToast}
              onGrantConsent={handleGrantConsent}
              onSaveMistake={handleAddMistake}
              onLogPractice={handleLogPractice}
            />
          )}

          {section === 'quick-translate' && (
            <QuickTranslateAndSOSView
              activeLessonTitle={activeLesson.title}
              voiceId={voiceId}
              speed={speed}
              recordingConsent={recordingConsent}
              onGrantConsent={handleGrantConsent}
              onSaveMistake={handleAddMistake}
            />
          )}

          {section === 'pre-class' && (
            <PreClassView
              lessons={allLessons}
              activeLesson={activeLesson}
              mistakes={allMistakes}
              voiceId={voiceId}
              speed={speed}
              recordingConsent={recordingConsent}
              onSelectLesson={(lesson) => setActiveLessonId(lesson.id)}
              onGrantConsent={handleGrantConsent}
              onSaveMistake={handleAddMistake}
              onLogPractice={(duration, items, summary) =>
                handleLogPractice('preclass', duration, items, summary)
              }
            />
          )}

          {section === 'mistakes' && (
            <MistakesNotebookView
              mistakes={allMistakes}
              voiceId={voiceId}
              speed={speed}
              isAuthenticated={Boolean(authUser)}
              recordingConsent={recordingConsent}
              onGrantConsent={handleGrantConsent}
              onAddMistake={handleAddMistake}
              onUpdateMistake={handleUpdateMistake}
              onDeleteMistake={handleDeleteMistake}
              onRequestSignIn={handleSignIn}
            />
          )}

          {section === 'zoom-mentors' && (
            <ZoomMentorsView
              lessons={allLessons}
              bookings={allBookings}
              teacherName={teacherGreetingName}
              isAuthenticated={Boolean(authUser)}
              onCreateBooking={handleCreateBooking}
              onCancelBooking={handleCancelBooking}
              onRequestSignIn={handleSignIn}
            />
          )}

          {section === 'corpus' && (
            <CorpusLibraryView
              items={allCorpusItems}
              voiceId={voiceId}
              speed={speed}
              isAuthenticated={Boolean(authUser)}
              recordingConsent={recordingConsent}
              onGrantConsent={handleGrantConsent}
              onSaveMistake={handleAddMistake}
              onAddCorpusItem={handleAddCorpusItem}
              onRequestSignIn={handleSignIn}
            />
          )}

          {section === 'progress' && (
            <ProgressDashboardView
              profile={profile}
              lessons={allLessons}
              mistakes={allMistakes}
              bookings={allBookings}
              practiceLogs={allPracticeLogs}
              isAuthenticated={Boolean(authUser)}
              onSaveSelfAssessment={handleSaveSelfAssessment}
              onRequestSignIn={handleSignIn}
            />
          )}

          {section === 'packages' && (
            <PackagesView
              config={platformConfig}
              isAdmin={isAdmin}
              onSaveConfig={handleSavePlatformConfig}
              onNavigateZoom={() => navigateTo('zoom-mentors')}
            />
          )}

          {section === 'social-impact' && (
            <SocialImpactView
              realLessonsCount={userLessons.filter((l) => !l.isDemo).length}
              realBookingsCount={userBookings.filter((b) => !b.isDemo).length}
              profile={profile}
              config={platformConfig}
              canDownloadProposal={isMentorOrHigher}
              onNotify={showToast}
            />
          )}

          {section === 'mentor-workspace' && (
            <MentorWorkspaceView
              profile={profile}
              authEmail={authUser?.email ?? null}
              authDisplayName={authUser?.displayName ?? null}
              allLessons={allLessons}
              corpusItems={allCorpusItems}
              onRefreshCorpus={loadPublicData}
              onLessonReviewed={(planId, updates) => {
                setUserLessons((prev) =>
                  prev.map((l) => (l.id === planId ? { ...l, ...updates } : l))
                );
              }}
              onRequestSignIn={handleSignIn}
              onOpenPosterModal={() => setPosterModalOpen(true)}
              onOpenVideoModal={() => setVideoModalOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (compact, touch-friendly >=44px) */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-sm lg:hidden dark:border-slate-800 dark:bg-[#101827]/95">
        <div className="grid grid-cols-5">
          {mobilePrimaryTabs.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium ${
                  active
                    ? 'text-[#164E78] dark:text-[#38BDF8]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium ${
              mobileMenuOpen
                ? 'text-[#164E78] dark:text-[#38BDF8]'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <Menu className="h-4 w-4" />
            <span>Thêm</span>
          </button>
        </div>
      </nav>

      {/* Mobile Full Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-[#101827]/60 backdrop-blur-xs lg:hidden">
          <div className="flex h-full w-80 max-w-[88vw] flex-col bg-white shadow-2xl dark:bg-[#101827]">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <BrandMark size={30} />
                <span className="text-sm font-bold text-[#101827] dark:text-white">
                  PHY-ENGLISH
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Đóng menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-1 overflow-y-auto p-3">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium ${
                      active
                        ? 'bg-[#164E78] text-white'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setGuideOpen(true);
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <HelpCircle className="h-4 w-4 shrink-0" />
                <span>Hướng dẫn sử dụng</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Voice Settings Modal */}
      <VoiceSettingsModal
        open={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        selectedVoice={voiceId}
        selectedSpeed={speed}
        onSave={handleSaveVoiceSettings}
      />

      {/* Quick User Guide Modal */}
      {guideOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#101827]/60 p-3 sm:p-4 backdrop-blur-xs"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#111827]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-base font-semibold text-[#101827] sm:text-lg dark:text-white">
                  Hướng dẫn sử dụng nhanh PHY-ENGLISH
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  PHY-ENGLISH – Hệ thống hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp trợ giảng học sinh
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="shrink-0 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#101827] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <ol className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex gap-3">
                <span className="font-mono-tabular font-bold text-[#164E78] dark:text-[#38BDF8]">01</span>
                <span>
                  <strong>Tải giáo án tiếng Việt:</strong> Vào mục <em>Giáo án của tôi</em>, tải tệp Word/PDF/TXT hoặc dán giáo án tiếng Việt sẵn có. Hệ thống tự tạo giáo án song ngữ, lời giảng, từ vựng, công thức, định luật và câu hỏi phản xạ.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono-tabular font-bold text-[#164E78] dark:text-[#38BDF8]">02</span>
                <span>
                  <strong>Lộ trình luyện phản xạ 5 khu vực khép kín:</strong> Vào <em>Phòng luyện phản xạ</em> đi trọn 5 bước: Từ khóa & Công thức 2 lớp → Điều hành lớp → Hỏi đáp bất ngờ → Luyện đọc giáo án → Tập giảng giả lập với AI.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono-tabular font-bold text-[#164E78] dark:text-[#38BDF8]">03</span>
                <span>
                  <strong>Ghi lỗi & Tập giảng Zoom 1-1:</strong> Lưu lỗi vào <em>Sổ tay lỗi sai</em> và đặt lịch Zoom 30 phút với đội ngũ 5 học sinh IELTS 7.0–8.0 Trường THPT Quang Trung – Đống Đa để sửa phát âm và ngữ điệu trực tiếp.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono-tabular font-bold text-[#164E78] dark:text-[#38BDF8]">04</span>
                <span>
                  <strong>Quyền riêng tư & Kiểm soát dữ liệu:</strong> Ghi âm chỉ thực hiện khi thầy/cô đồng ý; chỉ chia sẻ giáo án hoặc lỗi sai với trợ giảng khi thầy/cô bật nút cho phép; có thể xóa toàn bộ dữ liệu cá nhân bất kỳ lúc nào trong menu tài khoản.
                </span>
              </li>
            </ol>

            <div className="flex shrink-0 items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900/60">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Award className="h-4 w-4 text-[#164E78] dark:text-[#38BDF8]" />
                Dự án SV_STARTUP lần thứ IX
              </span>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="min-h-[40px] rounded-xl bg-[#164E78] px-4 py-2 text-xs font-semibold text-white hover:bg-[#123f61]"
              >
                Đã hiểu, về trang chủ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete All Personal Data Modal */}
      {deleteConfirmOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#101827]/60 p-4 backdrop-blur-xs"
          onClick={() => {
            if (!deletingAccountData) setDeleteConfirmOpen(false);
          }}
        >
          <div
            className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#111827]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold text-red-700 dark:text-red-400">
              Xác nhận xóa toàn bộ dữ liệu cá nhân
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Thao tác này sẽ xóa vĩnh viễn tất cả giáo án song ngữ, mục Sổ tay lỗi sai, lịch sử luyện tập và hồ sơ cá nhân thuộc tài khoản <strong>{authUser?.email}</strong>. Không thể khôi phục sau khi xóa.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                disabled={deletingAccountData}
                className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleDeletePersonalData}
                disabled={deletingAccountData}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deletingAccountData && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Xác nhận xóa vĩnh viễn</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shareable QR Code Modal for Judges & Teachers */}
      <ShareQrModal open={qrModalOpen} onClose={() => setQrModalOpen(false)} />

      {/* Print-ready Competition Poster & Video Studio Modals (Internal Team Only) */}
      {isMentorOrHigher && (
        <>
          <ProjectPosterModal open={posterModalOpen} onClose={() => setPosterModalOpen(false)} />
          <VideoStudioModal open={videoModalOpen} onClose={() => setVideoModalOpen(false)} />
        </>
      )}
    </div>
  );
}

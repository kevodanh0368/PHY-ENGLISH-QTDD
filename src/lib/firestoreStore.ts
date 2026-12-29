import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import type {
  CorpusItem,
  ExpertRequest,
  LessonPlan,
  MistakeEntry,
  PlatformConfigData,
  PracticeLog,
  UserProfile,
  ZoomBooking,
} from '../types/phyEnglish';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

function getTimestampMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof ts === 'object') {
    const record = ts as { toMillis?: () => number; seconds?: number };
    if (typeof record.toMillis === 'function') return record.toMillis();
    if (typeof record.seconds === 'number') return record.seconds * 1000;
  }
  return 0;
}

function sortByNewest<T extends { updatedAt?: unknown; createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const tA = getTimestampMillis(a.updatedAt ?? a.createdAt);
    const tB = getTimestampMillis(b.updatedAt ?? b.createdAt);
    return tB - tA;
  });
}

export async function ensureUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
}): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const isBootstrappedAdmin =
      (user.email || '').trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      if (isBootstrappedAdmin && existing.role !== 'admin') {
        try {
          await updateDoc(ref, { role: 'admin', updatedAt: serverTimestamp() });
          return { ...existing, role: 'admin' };
        } catch {
          return { ...existing, role: 'admin' };
        }
      }
      return existing;
    }
    const newProfile: UserProfile = {
      uid: user.uid,
      displayName: (user.displayName || 'Giáo viên Vật lí').slice(0, 120),
      email: (user.email || '').slice(0, 160),
      school: '',
      role: isBootstrappedAdmin ? 'admin' : 'teacher',
      preferredVoice: 'en-GB-female',
      preferredSpeed: 1,
      recordingConsent: false,
      onboardingDismissed: false,
    };
    await setDoc(ref, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchAllUsersForAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => d.data() as UserProfile)
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateUserRoleByAdmin(
  targetUid: string,
  role: UserProfile['role']
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateUserProfileFields(
  uid: string,
  fields: Partial<
    Pick<
      UserProfile,
      | 'displayName'
      | 'school'
      | 'preferredVoice'
      | 'preferredSpeed'
      | 'recordingConsent'
      | 'onboardingDismissed'
      | 'confidenceBefore'
      | 'confidenceAfter'
      | 'prepMinutesBefore'
      | 'prepMinutesAfter'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Lesson Plans
export async function fetchUserLessonPlans(uid: string): Promise<LessonPlan[]> {
  const path = 'lessonPlans';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(40)
    );
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonPlan, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchProjectPublishedLessonPlans(): Promise<LessonPlan[]> {
  const path = 'lessonPlans';
  try {
    const q = query(
      collection(db, path),
      where('publishedByProject', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonPlan, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchCommunitySharedLessonPlans(): Promise<LessonPlan[]> {
  const path = 'lessonPlans';
  try {
    const q = query(
      collection(db, path),
      where('sharedToCommunity', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonPlan, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchSharedLessonPlansForMentors(): Promise<LessonPlan[]> {
  const path = 'lessonPlans';
  try {
    const q = query(
      collection(db, path),
      where('sharedForReview', '==', true),
      limit(40)
    );
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonPlan, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllLessonPlansForAdmin(): Promise<LessonPlan[]> {
  const path = 'lessonPlans';
  try {
    const q = query(collection(db, path), limit(60));
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonPlan, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createLessonPlanDoc(
  uid: string,
  ownerName: string,
  plan: Omit<LessonPlan, 'id' | 'ownerId' | 'ownerName' | 'createdAt' | 'updatedAt' | 'isDemo'>
): Promise<LessonPlan> {
  const id = makeDocId('plan');
  const path = `lessonPlans/${id}`;
  const payload = {
    ownerId: uid,
    ownerName: ownerName.slice(0, 120),
    title: plan.title.slice(0, 200),
    grade: plan.grade,
    textbook: plan.textbook.slice(0, 120),
    periods: Math.min(10, Math.max(1, Number(plan.periods) || 1)),
    englishLevel: plan.englishLevel,
    englishRatio: Math.min(100, Math.max(10, Number(plan.englishRatio) || 50)),
    sourceText: (plan.sourceText || '').slice(0, 39000),
    reviewStatus: plan.reviewStatus === 'pending_review' ? 'pending_review' : 'ai_draft',
    sharedForReview: Boolean(plan.sharedForReview),
    publishedByProject: Boolean(plan.publishedByProject),
    sharedToCommunity: Boolean(plan.sharedToCommunity),
    bilingualSections: (plan.bilingualSections || []).slice(0, 60),
    teachingScript: (plan.teachingScript || []).slice(0, 80),
    terms: (plan.terms || []).slice(0, 100),
    formulas: (plan.formulas || []).slice(0, 50),
    laws: (plan.laws || []).slice(0, 40),
    classroomPhrases: (plan.classroomPhrases || []).slice(0, 60),
    studentQuestions: (plan.studentQuestions || []).slice(0, 50),
    practiceRoadmap: (plan.practiceRoadmap || []).slice(0, 20),
    verificationFlags: (plan.verificationFlags || []).slice(0, 40),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'lessonPlans', id), payload);
    return { id, ...payload } as LessonPlan;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateLessonPlanDoc(
  planId: string,
  updates: Partial<LessonPlan>
): Promise<void> {
  const path = `lessonPlans/${planId}`;
  try {
    const clean: Record<string, unknown> = { ...updates, updatedAt: serverTimestamp() };
    delete clean.id;
    delete clean.ownerId;
    delete clean.createdAt;
    delete clean.isDemo;
    await updateDoc(doc(db, 'lessonPlans', planId), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteLessonPlanDoc(planId: string): Promise<void> {
  const path = `lessonPlans/${planId}`;
  try {
    await deleteDoc(doc(db, 'lessonPlans', planId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Mistakes
export async function fetchUserMistakes(uid: string): Promise<MistakeEntry[]> {
  const path = 'mistakes';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MistakeEntry, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchSharedMistakesForMentors(): Promise<MistakeEntry[]> {
  const path = 'mistakes';
  try {
    const q = query(
      collection(db, path),
      where('sharedWithMentor', '==', true),
      limit(60)
    );
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MistakeEntry, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createMistakeDoc(
  uid: string,
  entry: Omit<MistakeEntry, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'isDemo'>
): Promise<MistakeEntry> {
  const id = makeDocId('mistake');
  const path = `mistakes/${id}`;
  const shared = Boolean(entry.sharedWithMentor);
  const validAudio =
    shared &&
    typeof entry.audioDataUrl === 'string' &&
    entry.audioDataUrl.startsWith('data:audio/') &&
    entry.audioDataUrl.length >= 64 &&
    entry.audioDataUrl.length <= 245000
      ? entry.audioDataUrl
      : '';

  const payload: Record<string, unknown> = {
    ownerId: uid,
    ownerName: (entry.ownerName || '').slice(0, 120),
    lessonId: (entry.lessonId || '').slice(0, 128),
    lessonTitle: (entry.lessonTitle || '').slice(0, 200),
    category: entry.category,
    spokenContent: entry.spokenContent.slice(0, 990),
    suggestedCorrection: entry.suggestedCorrection.slice(0, 990),
    explanationVi: (entry.explanationVi || '').slice(0, 1490),
    repeatCount: Math.max(1, Number(entry.repeatCount) || 1),
    status: entry.status || 'needs_practice',
    needsMentorSupport: Boolean(entry.needsMentorSupport),
    sharedWithMentor: shared,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (validAudio) {
    payload.audioDataUrl = validAudio;
    const dur = Number(entry.audioDurationSec);
    payload.audioDurationSec = Number.isFinite(dur)
      ? Math.max(0, Math.min(180, Math.round(dur * 10) / 10))
      : 0;
  }

  try {
    await setDoc(doc(db, 'mistakes', id), payload);
    return { id, ...payload } as MistakeEntry;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateMistakeDoc(
  mistakeId: string,
  updates: Partial<
    Pick<
      MistakeEntry,
      | 'suggestedCorrection'
      | 'explanationVi'
      | 'repeatCount'
      | 'status'
      | 'needsMentorSupport'
      | 'sharedWithMentor'
      | 'audioDataUrl'
      | 'audioDurationSec'
    >
  >
): Promise<void> {
  const path = `mistakes/${mistakeId}`;
  const sanitized: Record<string, unknown> = {
    ...updates,
    updatedAt: serverTimestamp(),
  };
  if (typeof sanitized.suggestedCorrection === 'string') {
    sanitized.suggestedCorrection = sanitized.suggestedCorrection.slice(0, 990);
  }
  if (typeof sanitized.explanationVi === 'string') {
    sanitized.explanationVi = sanitized.explanationVi.slice(0, 1490);
  }
  if (updates.sharedWithMentor === false) {
    // Privacy invariant: revoking mentor sharing always clears any attached audio clip from Firestore
    sanitized.audioDataUrl = '';
    sanitized.audioDurationSec = 0;
  } else if (typeof updates.audioDataUrl === 'string') {
    if (updates.audioDataUrl === '') {
      sanitized.audioDataUrl = '';
      sanitized.audioDurationSec = 0;
    } else if (
      updates.audioDataUrl.startsWith('data:audio/') &&
      updates.audioDataUrl.length >= 64 &&
      updates.audioDataUrl.length <= 245000
    ) {
      sanitized.audioDataUrl = updates.audioDataUrl;
      if (typeof updates.audioDurationSec === 'number') {
        sanitized.audioDurationSec = Math.max(
          0,
          Math.min(180, Math.round(updates.audioDurationSec * 10) / 10)
        );
      }
    } else {
      delete sanitized.audioDataUrl;
      delete sanitized.audioDurationSec;
    }
  }
  try {
    await updateDoc(doc(db, 'mistakes', mistakeId), sanitized);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveMentorMistakeCoaching(
  mistakeId: string,
  coachingNote: string,
  mentorName: string
): Promise<{ mentorCoachingNote: string; mentorCoachedBy: string; mentorCoachedAt: string }> {
  const path = `mistakes/${mistakeId}`;
  const payload = {
    mentorCoachingNote: coachingNote.trim().slice(0, 1990),
    mentorCoachedBy: (mentorName || 'Học sinh trợ giảng').trim().slice(0, 120),
    mentorCoachedAt: new Date().toISOString().slice(0, 40),
  };
  try {
    await updateDoc(doc(db, 'mistakes', mistakeId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteMistakeDoc(mistakeId: string): Promise<void> {
  const path = `mistakes/${mistakeId}`;
  try {
    await deleteDoc(doc(db, 'mistakes', mistakeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Zoom Bookings
export async function fetchUserBookings(uid: string): Promise<ZoomBooking[]> {
  const path = 'bookings';
  try {
    const q = query(
      collection(db, path),
      where('teacherId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ZoomBooking, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllBookingsForMentors(): Promise<ZoomBooking[]> {
  const path = 'bookings';
  try {
    const q = query(collection(db, path), limit(60));
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ZoomBooking, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createZoomBookingDoc(
  uid: string,
  booking: Omit<ZoomBooking, 'id' | 'teacherId' | 'status' | 'createdAt' | 'updatedAt' | 'isDemo'>
): Promise<ZoomBooking> {
  const id = makeDocId('booking');
  const path = `bookings/${id}`;
  const payload = {
    teacherId: uid,
    teacherName: booking.teacherName.slice(0, 120),
    lessonId: (booking.lessonId || '').slice(0, 128),
    lessonTitle: booking.lessonTitle.slice(0, 200),
    mentorId: booking.mentorId.slice(0, 64),
    mentorName: booking.mentorName.slice(0, 120),
    focusTopics: (booking.focusTopics.length ? booking.focusTopics : ['Tập giảng']).slice(0, 12),
    scheduledDate: booking.scheduledDate.slice(0, 40),
    scheduledTime: booking.scheduledTime.slice(0, 40),
    durationMinutes: Math.min(90, Math.max(15, Number(booking.durationMinutes) || 30)),
    shareMistakeProfile: Boolean(booking.shareMistakeProfile),
    notes: (booking.notes || '').slice(0, 1490),
    status: 'pending' as const,
    zoomLink: '',
    mentorFeedback: '',
    nextPracticePlan: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'bookings', id), payload);
    return { id, ...payload } as ZoomBooking;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateZoomBookingDoc(
  bookingId: string,
  updates: Partial<ZoomBooking>
): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    const clean: Record<string, unknown> = { ...updates, updatedAt: serverTimestamp() };
    delete clean.id;
    delete clean.teacherId;
    delete clean.createdAt;
    delete clean.isDemo;
    await updateDoc(doc(db, 'bookings', bookingId), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Practice Logs
export async function fetchUserPracticeLogs(uid: string): Promise<PracticeLog[]> {
  const path = 'practiceLogs';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PracticeLog, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createPracticeLogDoc(
  uid: string,
  log: Omit<PracticeLog, 'id' | 'ownerId' | 'createdAt'>
): Promise<PracticeLog> {
  const id = makeDocId('log');
  const path = `practiceLogs/${id}`;
  const payload = {
    ownerId: uid,
    lessonId: (log.lessonId || '').slice(0, 128),
    lessonTitle: (log.lessonTitle || '').slice(0, 200),
    activityType: log.activityType,
    durationMinutes: Math.min(180, Math.max(1, Math.round(log.durationMinutes) || 1)),
    itemsPracticed: Math.min(200, Math.max(0, Math.round(log.itemsPracticed) || 1)),
    summaryVi: (log.summaryVi || '').slice(0, 990),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'practiceLogs', id), payload);
    return { id, ...payload } as PracticeLog;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Corpus Items (Project-verified items visible to all teachers)
export async function fetchCorpusItems(): Promise<CorpusItem[]> {
  const path = 'corpusItems';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['mentor_reviewed', 'teacher_verified']),
      limit(80)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CorpusItem, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchUserCorpusItems(uid: string): Promise<CorpusItem[]> {
  const path = 'corpusItems';
  try {
    const q = query(
      collection(db, path),
      where('authorId', '==', uid),
      limit(40)
    );
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CorpusItem, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllCorpusItemsForMentors(): Promise<CorpusItem[]> {
  const path = 'corpusItems';
  try {
    const q = query(
      collection(db, path),
      where('grade', 'in', ['10', '11', '12']),
      limit(80)
    );
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CorpusItem, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createCorpusItemDoc(
  uid: string,
  item: Omit<CorpusItem, 'id' | 'authorId' | 'createdAt' | 'updatedAt' | 'isDemo'>
): Promise<CorpusItem> {
  const id = makeDocId('corpus');
  const path = `corpusItems/${id}`;
  const payload = {
    authorId: uid,
    grade: item.grade,
    textbook: item.textbook.slice(0, 120),
    chapter: (item.chapter || '').slice(0, 160),
    lessonName: item.lessonName.slice(0, 200),
    itemType: item.itemType,
    englishLevel: item.englishLevel,
    titleEn: item.titleEn.slice(0, 300),
    titleVi: item.titleVi.slice(0, 300),
    contentEn: (item.contentEn || '').slice(0, 2990),
    contentVi: (item.contentVi || '').slice(0, 2990),
    formulaLatex: (item.formulaLatex || '').slice(0, 500),
    ipa: (item.ipa || '').slice(0, 120),
    status: item.status,
    reviewedBy: (item.reviewedBy || '').slice(0, 120),
    reviewChecklist: (item.reviewChecklist || []).slice(0, 15),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'corpusItems', id), payload);
    return { id, ...payload } as CorpusItem;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCorpusItemDoc(
  itemId: string,
  updates: Partial<CorpusItem>
): Promise<void> {
  const path = `corpusItems/${itemId}`;
  try {
    const clean: Record<string, unknown> = { ...updates, updatedAt: serverTimestamp() };
    delete clean.id;
    delete clean.authorId;
    delete clean.createdAt;
    delete clean.isDemo;
    await updateDoc(doc(db, 'corpusItems', itemId), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Expert Corner Requests
export async function fetchUserExpertRequests(uid: string): Promise<ExpertRequest[]> {
  const path = 'expertRequests';
  try {
    const q = query(
      collection(db, path),
      where('teacherId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return sortByNewest(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExpertRequest, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createExpertRequestDoc(
  uid: string,
  reqData: Omit<ExpertRequest, 'id' | 'teacherId' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<ExpertRequest> {
  const id = makeDocId('expert');
  const path = `expertRequests/${id}`;
  const payload = {
    teacherId: uid,
    teacherName: reqData.teacherName.slice(0, 120),
    topic: reqData.topic.slice(0, 160),
    requestType: reqData.requestType,
    preferredTime: (reqData.preferredTime || '').slice(0, 120),
    details: (reqData.details || '').slice(0, 1990),
    status: 'pending' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'expertRequests', id), payload);
    return { id, ...payload } as ExpertRequest;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Platform Config (Admin-managed)
export async function fetchPlatformConfig(): Promise<PlatformConfigData | null> {
  const path = 'platformConfig/main';
  try {
    const snap = await getDoc(doc(db, 'platformConfig', 'main'));
    if (!snap.exists()) return null;
    return snap.data() as PlatformConfigData;
  } catch {
    return null;
  }
}

export async function savePlatformConfig(
  config: PlatformConfigData,
  updatedBy: string
): Promise<void> {
  const path = 'platformConfig/main';
  try {
    await setDoc(doc(db, 'platformConfig', 'main'), {
      packages: config.packages,
      impactTargets: config.impactTargets,
      updatedBy: updatedBy.slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Teacher-saved sentence reading marks per lesson (Zone 4a)
function sanitizeMarkDocId(lessonId: string): string {
  const cleaned = lessonId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || 'default_lesson';
}

export async function fetchUserReadingMarks(
  uid: string,
  lessonId: string
): Promise<{ added: string[]; removed: string[] } | null> {
  const markId = sanitizeMarkDocId(lessonId);
  const path = `users/${uid}/readingMarks/${markId}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'readingMarks', markId));
    if (!snap.exists()) return null;
    const data = snap.data() as { added?: unknown; removed?: unknown };
    return {
      added: Array.isArray(data.added)
        ? data.added.filter((v): v is string => typeof v === 'string').slice(0, 200)
        : [],
      removed: Array.isArray(data.removed)
        ? data.removed.filter((v): v is string => typeof v === 'string').slice(0, 200)
        : [],
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveUserReadingMarks(
  uid: string,
  lessonId: string,
  added: string[],
  removed: string[]
): Promise<void> {
  const markId = sanitizeMarkDocId(lessonId);
  const path = `users/${uid}/readingMarks/${markId}`;
  const cleanAdded = Array.from(
    new Set(added.map((s) => s.trim().slice(0, 400)).filter(Boolean))
  ).slice(0, 200);
  const cleanRemoved = Array.from(
    new Set(removed.map((s) => s.trim().slice(0, 400)).filter(Boolean))
  ).slice(0, 200);

  try {
    await setDoc(doc(db, 'users', uid, 'readingMarks', markId), {
      ownerId: uid,
      lessonId: lessonId.slice(0, 128),
      added: cleanAdded,
      removed: cleanRemoved,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteAllUserOwnedData(uid: string): Promise<void> {
  const lessons = await fetchUserLessonPlans(uid);
  const mistakes = await fetchUserMistakes(uid);
  const logs = await fetchUserPracticeLogs(uid);
  const marksSnap = await getDocs(
    query(collection(db, 'users', uid, 'readingMarks'), where('ownerId', '==', uid), limit(100))
  ).catch(() => null);

  await Promise.all([
    ...lessons.map((l) => deleteDoc(doc(db, 'lessonPlans', l.id))),
    ...mistakes.map((m) => deleteDoc(doc(db, 'mistakes', m.id))),
    ...logs.map((log) => deleteDoc(doc(db, 'practiceLogs', log.id))),
    ...(marksSnap ? marksSnap.docs.map((d) => deleteDoc(d.ref)) : []),
  ]);

  await deleteDoc(doc(db, 'users', uid));
}

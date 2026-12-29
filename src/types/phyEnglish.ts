export type UserRole = 'teacher' | 'mentor' | 'guiding_teacher' | 'admin';

export type ReviewStatus =
  | 'ai_draft'
  | 'pending_review'
  | 'mentor_reviewed'
  | 'teacher_verified';

export type EnglishLevel = 'basic' | 'intermediate' | 'advanced';

export type MistakeCategory =
  | 'pronunciation'
  | 'stress'
  | 'intonation'
  | 'grammar'
  | 'vocabulary'
  | 'terminology'
  | 'formula'
  | 'reflex'
  | 'physics';

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'rescheduled'
  | 'cancelled';

export type ActivityType =
  | 'pronunciation'
  | 'term'
  | 'formula'
  | 'law'
  | 'graph'
  | 'experiment'
  | 'classroom_phrase'
  | 'shadowing'
  | 'student_qa'
  | 'simulation'
  | 'preclass';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  school?: string;
  role: UserRole;
  preferredVoice?: string;
  preferredSpeed?: number;
  recordingConsent?: boolean;
  onboardingDismissed?: boolean;
  confidenceBefore?: number;
  confidenceAfter?: number;
  prepMinutesBefore?: number;
  prepMinutesAfter?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReadingMarkSet {
  lessonId: string;
  added: string[];
  removed: string[];
  updatedAt?: unknown;
}

export interface VerificationFlag {
  originalExcerpt: string;
  concernVi: string;
  suggestionVi: string;
  confirmedByTeacher?: boolean;
}

export interface BilingualSection {
  id: string;
  headingVi: string;
  headingEn: string;
  sectionType: string;
  contentVi: string;
  contentEn: string;
}

export interface TeachingScriptLine {
  id: string;
  stage: string;
  vietnameseCue: string;
  englishSpeech: string;
  ipa?: string;
  deliveryTipVi: string;
}

export interface PhysicsTerm {
  id: string;
  termEn: string;
  ipa: string;
  meaningVi: string;
  definitionEn: string;
  exampleEn: string;
  pronunciationGuideVi: string;
  confusableNoteVi?: string;
}

export interface PhysicsFormula {
  id: string;
  titleVi: string;
  latex: string;
  mathReading: string;
  mathReadingIpa?: string;
  physicsMeaning: string;
  physicsMeaningIpa?: string;
  unitsNoteVi: string;
}

export interface PhysicsLaw {
  id: string;
  nameVi: string;
  nameEn: string;
  statementVi: string;
  formulaLatex: string;
  conditionsVi: string;
  exampleEn: string;
  levelEasy: string;
  levelEasyIpa?: string;
  levelClassroom: string;
  levelClassroomIpa?: string;
  levelAcademic: string;
  levelAcademicIpa?: string;
}

export interface ClassroomPhrase {
  id: string;
  category: string;
  english: string;
  ipa?: string;
  vietnamese: string;
}

export interface StudentQuestionItem {
  id: string;
  studentType: string;
  questionEn: string;
  questionIpa?: string;
  questionVi: string;
  sampleAnswerEn: string;
  sampleAnswerIpa?: string;
  sampleAnswerVi: string;
}

export interface RoadmapStep {
  step: number;
  titleVi: string;
  durationMinutes: number;
  focusVi: string;
}

export interface LessonPlan {
  id: string;
  ownerId: string;
  ownerName?: string;
  title: string;
  grade: '10' | '11' | '12';
  textbook: string;
  periods: number;
  englishLevel: EnglishLevel;
  englishRatio: number;
  sourceText?: string;
  reviewStatus: ReviewStatus;
  sharedForReview: boolean;
  publishedByProject?: boolean;
  sharedToCommunity?: boolean;
  reviewedBy?: string;
  reviewNotes?: string;
  bilingualSections: BilingualSection[];
  teachingScript: TeachingScriptLine[];
  terms: PhysicsTerm[];
  formulas: PhysicsFormula[];
  laws: PhysicsLaw[];
  classroomPhrases: ClassroomPhrase[];
  studentQuestions: StudentQuestionItem[];
  practiceRoadmap: RoadmapStep[];
  verificationFlags: VerificationFlag[];
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MistakeEntry {
  id: string;
  ownerId: string;
  ownerName?: string;
  lessonId?: string;
  lessonTitle?: string;
  category: MistakeCategory;
  spokenContent: string;
  suggestedCorrection: string;
  explanationVi: string;
  repeatCount: number;
  status: 'needs_practice' | 'improved';
  needsMentorSupport: boolean;
  sharedWithMentor: boolean;
  audioDataUrl?: string;
  audioDurationSec?: number;
  mentorCoachingNote?: string;
  mentorCoachedBy?: string;
  mentorCoachedAt?: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SaveMistakeInput {
  category: MistakeCategory;
  spokenContent: string;
  suggestedCorrection: string;
  explanationVi: string;
  needsMentorSupport?: boolean;
  sharedWithMentor?: boolean;
  audioDataUrl?: string;
  audioDurationSec?: number;
}

export interface ZoomBooking {
  id: string;
  teacherId: string;
  teacherName: string;
  lessonId?: string;
  lessonTitle: string;
  mentorId: string;
  mentorName: string;
  focusTopics: string[];
  scheduledDate: string;
  scheduledTime: string;
  durationMinutes: number;
  shareMistakeProfile: boolean;
  notes?: string;
  status: BookingStatus;
  zoomLink?: string;
  mentorFeedback?: string;
  nextPracticePlan?: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PracticeLog {
  id: string;
  ownerId: string;
  lessonId?: string;
  lessonTitle?: string;
  activityType: ActivityType;
  durationMinutes: number;
  itemsPracticed: number;
  score?: number;
  summaryVi?: string;
  createdAt?: unknown;
}

export interface CorpusItem {
  id: string;
  authorId: string;
  grade: '10' | '11' | '12';
  textbook: string;
  chapter?: string;
  lessonName: string;
  itemType: 'term' | 'formula' | 'law' | 'script' | 'question' | 'experiment' | 'graph' | 'phrase';
  englishLevel: EnglishLevel;
  titleEn: string;
  titleVi: string;
  contentEn?: string;
  contentVi?: string;
  formulaLatex?: string;
  ipa?: string;
  status: ReviewStatus;
  reviewedBy?: string;
  reviewChecklist?: string[];
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ExpertRequest {
  id: string;
  teacherId: string;
  teacherName: string;
  topic: string;
  requestType: 'consultation' | 'workshop';
  preferredTime?: string;
  details?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServicePackageConfig {
  id: 'FREE' | 'PRO' | 'PRO+';
  name: string;
  subtitle: string;
  priceLabel: string;
  durationLabel: string;
  mentorSessionsLabel: string;
  features: string[];
}

export interface PlatformConfigData {
  packages: ServicePackageConfig[];
  impactTargets: {
    targetTeachers: number;
    targetLessons: number;
    targetSessions: number;
    targetStudentsReached: number;
  };
  updatedBy?: string;
}

export interface WordPronunciationFeedback {
  word: string;
  status: 'good' | 'improve' | 'missing';
  ipa?: string;
  noteVi?: string;
}

export interface SpeechEvaluationResult {
  transcript: string;
  confidenceLevel: 'high' | 'medium' | 'low';
  confidenceReasonVi: string;
  overallScore: number | null;
  scoreBreakdown?: {
    pronunciation: number;
    wordStress: number;
    intonation: number;
    clarity: number;
    fluency: number;
  };
  wordFeedback?: WordPronunciationFeedback[];
  overallSummaryVi: string;
  intelligibilityNoteVi: string;
  criteria: {
    pronunciation: string;
    wordStress: string;
    endingSounds: string;
    linking: string;
    intonation: string;
    clarity: string;
    fluency: string;
  };
  suggestionsVi: string[];
  detectedMistakes: Array<{
    category: MistakeCategory;
    spokenContent: string;
    suggestedCorrection: string;
    explanationVi: string;
  }>;
}

export type AppSection =
  | 'dashboard'
  | 'lesson-studio'
  | 'speaking-lab'
  | 'quick-translate'
  | 'pre-class'
  | 'mistakes'
  | 'zoom-mentors'
  | 'corpus'
  | 'expert-corner'
  | 'progress'
  | 'packages'
  | 'social-impact'
  | 'mentor-workspace';

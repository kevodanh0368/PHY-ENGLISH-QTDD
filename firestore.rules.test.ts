/**
 * PHY-ENGLISH Firestore Security Rules Verification Suite (Phase 0 TDD)
 * Documents the 12 Dirty Dozen payloads that MUST be rejected with PERMISSION_DENIED
 * against firestore.rules.
 */
export interface SecurityTestCase {
  id: string;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Role escalation on user profile create',
    path: '/users/teacherA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Non-admin users must only create profiles with role == "teacher".',
  },
  {
    id: 'DD-02',
    name: 'Role escalation on user profile update',
    path: '/users/teacherA',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'role is excluded from owner affectedKeys().hasOnly(...).',
  },
  {
    id: 'DD-03',
    name: 'Cross-user PII read',
    path: '/users/teacherA',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Only isOwner(userId) or isAdmin() may read /users/{userId}.',
  },
  {
    id: 'DD-04',
    name: 'Shadow field injection on lesson plan create',
    path: '/lessonPlans/plan1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidLessonPlan enforces keys().hasOnly(...) allowlist.',
  },
  {
    id: 'DD-05',
    name: 'Owner identity spoofing on mistake create',
    path: '/mistakes/m1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'incoming().ownerId must equal request.auth.uid.',
  },
  {
    id: 'DD-06',
    name: 'Mentor reading unshared teacher mistake',
    path: '/mistakes/m1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Mentor read requires resource.data.sharedWithMentor == true.',
  },
  {
    id: 'DD-07',
    name: 'Teacher self-verifying lesson plan as mentor_reviewed',
    path: '/lessonPlans/plan1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Teacher update branch only allows reviewStatus in ["ai_draft", "pending_review"].',
  },
  {
    id: 'DD-08',
    name: 'Mutating completed Zoom booking',
    path: '/bookings/b1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Terminal status lock blocks non-admin updates when status is completed or cancelled.',
  },
  {
    id: 'DD-09',
    name: 'Backdated timestamp injection on practice log',
    path: '/practiceLogs/log1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'incoming().createdAt must strictly equal request.time.',
  },
  {
    id: 'DD-10',
    name: 'Invalid document ID poisoning',
    path: '/lessonPlans/invalid$id$with$symbols',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId(planId) enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars.',
  },
  {
    id: 'DD-11',
    name: 'Value type poisoning on mistake update',
    path: '/mistakes/m1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidMistake(incoming()) wraps every update and enforces numeric repeatCount and string size caps.',
  },
  {
    id: 'DD-12',
    name: 'Unverified admin email spoof on platformConfig',
    path: '/platformConfig/main',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isAdmin() strictly requires request.auth.token.email_verified == true.',
  },
];

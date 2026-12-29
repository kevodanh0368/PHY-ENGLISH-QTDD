# PHY-ENGLISH Firestore Security Specification

## 1. Core Data Invariants
1. **PII Isolation**: `/users/{userId}` documents contain teacher emails and personal preferences; only the document owner (`request.auth.uid == userId`) or a verified Admin may read or write them.
2. **No Self-Assigned Privilege Escalation**: On `/users/{userId}` creation, non-admin users may only create a profile with `role == 'teacher'`. Non-admin updates cannot mutate `role`, `uid`, or `createdAt`.
3. **Explicit Sharing Consent**: Private `/mistakes/{mistakeId}` and `/lessonPlans/{planId}` entries belong strictly to `ownerId`. Mentors and guiding teachers may read them ONLY when `sharedWithMentor == true` (mistakes) or `sharedForReview == true` (lesson plans).
4. **Honest Verification Trail**: Non-mentor teachers cannot create or mutate `corpusItems` or `lessonPlans` to `mentor_reviewed` or `teacher_verified`.
5. **Terminal State Locking**: Once a `/bookings/{bookingId}` or `/expertRequests/{requestId}` document reaches `'completed'` or `'cancelled'`, non-admin users cannot modify it further.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must match `request.time`; `createdAt` and owner IDs are immutable after creation.

## 2. The Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Role Escalation on Signup**: Regular user creates `/users/uidA` with `role: "admin"`.
2. **Role Escalation on Update**: Teacher updates `/users/uidA` changing `role` to `"mentor"`.
3. **PII Blanket Read**: User B attempts `get` on `/users/uidA`.
4. **Shadow Ghost Field**: Teacher creates `/lessonPlans/p1` with an extra unlisted key `isAdminApproved: true`.
5. **Identity Spoofing**: User B creates `/mistakes/m1` with `ownerId: "uidA"`.
6. **Unconsented Mistake Scraping**: Mentor attempts `get` on `/mistakes/m1` where `sharedWithMentor: false`.
7. **Unauthorized Verification Label**: Teacher updates `/lessonPlans/p1` setting `reviewStatus: "teacher_verified"`.
8. **Terminal Booking Mutation**: Teacher updates `/bookings/b1` whose status is already `"completed"`.
9. **Client Timestamp Forgery**: User creates `/practiceLogs/l1` with a forged past timestamp instead of `request.time`.
10. **Path ID Poisoning**: User writes `/lessonPlans/<200-char-invalid-id!@#>` violating `isValidId()`.
11. **Value Poisoning on Update**: User updates `/mistakes/m1` setting `repeatCount` to a string `"9999"` or huge string `spokenContent` (> 1000 chars).
12. **Unverified Admin Email Spoof**: Caller with admin email string but `email_verified: false` tries writing `/platformConfig/main`.

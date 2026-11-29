# Security Summary

A full security review and hardening pass was performed on `firestore.rules`, `firebase-blueprint.json`, `security_spec.md`, and `firestore.rules.test.ts` alongside a dependency audit (`bun audit`):

- **Privilege Escalation Prevention**:
  - Owner-teacher email checks (`almtflsft@gmail.com`) and admin email checks (`hos098sam@gmail.com`) now strictly require `request.auth.token.email_verified == true` via `isEmailVerifiedTeacher()` and `isEmailVerifiedAdmin()`.
  - Student self-creation (`isValidPublicStudentCreate`) and self-update (`isValidPublicStudentSelfUpdate`) were converted from an incomplete blacklist (`!affectedKeys().hasAny([...])`) to strict `hasAll` / `hasOnly` **whitelists** locked to `role == 'student'`, blocking shadow privilege/balance fields (`isAssistant`, `assistantSpecialty`, `isTeacher`, `permissions`, `balance`, `credits`, `points`, `walletTransactions`, `examResults`).
  - Assistant creation/updates and sensitive financial documents (`wallet_codes`, `accessCodes`, `access_codes`, `coupons`, `orders` approval) are restricted strictly to verified Admin or verified Owner-Teacher accounts.
  - Community `forum_posts` creation/editing prevents students from spoofing `isAdminVerified: true`, `isPinned: true`, `authorRole != 'student'`, or overwriting `authorId`.
- **Paid Course & Exam Isolation**:
  - Added enrollment-gated subcollections `/courses/{courseId}/lessons/{lessonId}` and `/courses/{courseId}/exams/{examId}` requiring `isEnrolledInCourse(courseId)` (or explicit `isFreePreview == true` on published courses for lessons).
  - Removed unauthenticated public reads on `al_motafalsifa_data/courses` and blocked answer-key fields on public course/competition documents.
- **Wallet, Order & Submission Integrity**:
  - Student `orders/{orderId}` creation enforces strict `hasAll`/`hasOnly`, `status == 'Pending'`, positive bounded `finalAmount`, and published course verification.
  - Free self-enrollment (`enrollments/{enrollmentId}`) requires deterministic `{uid}_{courseId}` IDs, non-existence (`!exists`), `status == 'active'`, and published `price == 0`.
  - Student `submissions/{submissionId}` rejects grading override fields (`gradedBy`, `manualOverrideScore`, `status: 'graded'`), and `exam_results/{resultId}` writes are locked strictly to Admin/Teacher.
  - Added strict `isValidId(...)` validation across single-document paths and a global default-deny catch-all rule.
- **Dependency Audit**:
  - `bun audit` (read-only) reported 2 upstream `@grpc/grpc-js` advisories nested under `firebase` / `firebase-admin` (client `firebase-admin` is server-side only; no direct hardcoded credentials or insecure client packages detected).

## PoC Verification

- **Automated Verification (`npx tsx firestore.rules.test.ts`)**: Executed against `firestore.rules` validating all 12 hardened security invariants (`ALL_12_DIRTY_DOZEN_ASSERTIONS_PASSED`):
  1. Global default-deny fallback (`match /{document=**} { allow read, write: if false; }`).
  2. Verified email requirement (`email_verified == true`) for both admin and owner-teacher emails.
  3. Private `users/{userId}` read/list isolation.
  4. Strict student registration whitelist blocking `isAssistant`, `walletTransactions`, non-student `role`, and non-zero initial `walletBalance`.
  5. Strict student self-update `affectedKeys().hasOnly(...)` whitelist (zero blacklist gaps).
  6. Paid `/courses/{courseId}/lessons/{lessonId}` and `/courses/{courseId}/exams/{examId}` enrollment gating.
  7. `al_motafalsifa_data` locking `courses`, `users`, `wallet_codes`, `accessCodes`, and `coupons` from anonymous/student access.
  8. Bounded `Pending` order schema whitelist.
  9. Deterministic free-only self-enrollment (`{uid}_{courseId}`, `!exists`, `price == 0`).
  10. Student submission anti-tampering and Admin/Teacher-only `exam_results` writes.
  11. Anti-spoofing checks on `forum_posts`.
  12. Regex document ID enforcement (`isValidId`) across collections.

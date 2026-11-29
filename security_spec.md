# Security Specification — منصة المتفلسفة التعليمية (`sozan.pages.dev`)

1. **Zero-Trust Identity & Email Verification (`firestore.rules`)**:
   - Email-based admin (`hos098sam@gmail.com`) and owner-teacher (`almtflsft@gmail.com`) checks strictly require `request.auth.token.email_verified == true`.
   - Parent access (`isParentOf(studentId)`) verifies the caller's UID inside `/parents/{parentUid}` and confirms `studentId in linkedStudentIds`.
   - Default-deny catch-all rule (`match /{document=**} { allow read, write: if false; }`).
2. **Privilege Escalation & Wallet Tampering Prevention (`users/{userId}`)**:
   - Student self-registration enforces `hasAll` + `hasOnly` field whitelisting, `uid == id == auth.uid`, `role == 'student'`, `status == 'active'`, `enrolledCourseIds == []`, `walletBalance == 0`, `examResults == {}`, and rejects all privilege/balance shadow fields (`isAssistant`, `assistantSpecialty`, `isTeacher`, `balance`, `credits`, `points`, `walletTransactions`, `password`).
   - Student self-update uses a strict `affectedKeys().hasOnly([...])` **whitelist** (profile & session/device lock fields only) and requires `resource.data.role == 'student' && request.resource.data.role == 'student'`. Students cannot modify `role`, `isAssistant`, `walletBalance`, `enrolledCourseIds`, `examResults`, `status`, `email`, or `uid`.
   - Teacher updates on students are strictly restricted to enrollment/status/device-reset fields, while assistant CRUD is gated to Admin or verified Owner Teacher with strict field whitelists.
3. **Paid Course Lesson & Exam Isolation (`courses/{courseId}`, `al_motafalsifa_data/{docId}`)**:
   - Paid lesson content (`/courses/{courseId}/lessons/{lessonId}`) and course exams (`/courses/{courseId}/exams/{examId}`) require active enrollment (`isEnrolledInCourse(courseId)`), teacher, or admin access (with explicit `isFreePreview == true` exception on published courses).
   - Public `/courses/{courseId}` catalog metadata rejects answer keys (`answerKey`, `modelAnswers`, `correctAnswers`, `examAnswers`).
   - `al_motafalsifa_data/courses`, `users`, `users_chunk_*`, `accessCodes`, `access_codes`, `wallet_codes`, `coupons`, `submissions`, `exams`, and `support_chats` are locked against anonymous or student reads/writes.
4. **Order, Enrollment, Submission & Forum Integrity**:
   - Student `orders/{orderId}` creation enforces strict `hasAll`/`hasOnly`, `status == 'Pending'`, bounded `finalAmount` (`> 0 && <= 100000`), valid `paymentMethod`, and verified `courseId`.
   - Free course self-enrollment (`enrollments/{enrollmentId}`) requires deterministic ID (`{uid}_{courseId}`), `!exists`, `status == 'active'`, and published `price == 0`.
   - Student `submissions/{submissionId}` cannot inject grading fields (`gradedBy`, `manualOverrideScore`) or non-student statuses (`graded`), and `exam_results/{resultId}` writes are locked strictly to Admin/Teacher.
   - `forum_posts/{postId}` prevents students from setting `isAdminVerified: true`, `isPinned: true`, `authorRole != 'student'`, or modifying `authorId`.
   - All single-document paths enforce `isValidId(...)` (`^[a-zA-Z0-9_-]{1,128}$`).

## Dirty Dozen Attack Scenarios Tested
- Student setting `role: 'admin'` or `isAssistant: true` on signup or profile update -> DENIED.
- Unverified email claiming `almtflsft@gmail.com` or `hos098sam@gmail.com` -> DENIED.
- Student modifying `walletBalance`, `balance`, `credits`, or `wallet_codes` -> DENIED.
- Student reading `/courses/{courseId}/lessons/{lessonId}` or `/courses/{courseId}/exams/{examId}` without enrollment -> DENIED.
- Unauthenticated read on `al_motafalsifa_data/courses` or `al_motafalsifa_data/users` -> DENIED.
- Student self-enrolling in paid course (`price > 0`) or overwriting existing enrollment -> DENIED.
- Student forging `orders/{orderId}` with `status: 'Approved'` or negative/zero `finalAmount` -> DENIED.
- Student writing `exam_results/{id}` or setting `status: 'graded'` in `submissions/{id}` -> DENIED.
- Student creating `forum_posts/{id}` with `isAdminVerified: true` or `authorRole: 'admin'` -> DENIED.
- Path traversal / malformed document IDs (`../admin`) -> DENIED by `isValidId`.

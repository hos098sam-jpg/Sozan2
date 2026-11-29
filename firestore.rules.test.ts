import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

/**
 * Automated Red-Team Security Verification Suite for Al-Motafalsifa Firestore Rules.
 * Verifies the hardened security invariants against the rules file & security_spec.md.
 */
const targetArg = process.argv.find((a) => a.endsWith(".rules"));
const rulesFile = targetArg || "firestore.rules";
const rulesPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), rulesFile);
const rulesText = fs.readFileSync(rulesPath, "utf8");

export const dirtyDozenSecurityAssertions = [
  {
    name: "1. Default-deny catch-all rule exists",
    pass: /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/.test(rulesText),
  },
  {
    name: "2. Admin & Owner-Teacher emails BOTH require email_verified == true",
    pass:
      /function isEmailVerifiedAdmin\(\)[\s\S]*?request\.auth\.token\.email == 'hos098sam@gmail\.com'[\s\S]*?request\.auth\.token\.email_verified == true/.test(rulesText) &&
      /function isEmailVerifiedTeacher\(\)[\s\S]*?request\.auth\.token\.email == 'almtflsft@gmail\.com'[\s\S]*?request\.auth\.token\.email_verified == true/.test(rulesText) &&
      rulesText.includes("isEmailVerifiedTeacher()") &&
      !rulesText.split("match /users/{userId}")[1].includes("request.auth.token.email == 'almtflsft@gmail.com'"),
  },
  {
    name: "3. Public users read/list is strictly blocked",
    pass:
      rulesText.includes("allow get: if isValidId(userId)") &&
      rulesText.includes("isOwner(userId) || isAdmin() || isTeacher() || isParentOf(userId)") &&
      rulesText.includes("allow list: if isAdmin() || isTeacher();"),
  },
  {
    name: "4. Public student create uses strict hasAll/hasOnly whitelist and blocks shadow privilege/wallet fields",
    pass:
      /function isValidPublicStudentCreate\(userId\)[\s\S]*?request\.resource\.data\.keys\(\)\.hasAll\(/.test(rulesText) &&
      /function isValidPublicStudentCreate\(userId\)[\s\S]*?request\.resource\.data\.keys\(\)\.hasOnly\(/.test(rulesText) &&
      rulesText.includes("'isAssistant'") &&
      rulesText.includes("'walletTransactions'") &&
      rulesText.includes("request.resource.data.role == 'student'") &&
      rulesText.includes("request.resource.data.walletBalance == 0"),
  },
  {
    name: "5. Student self-update enforces strict affectedKeys().hasOnly() WHITELIST (no blacklist gap)",
    pass:
      /function isValidPublicStudentSelfUpdate\(userId\)[\s\S]*?resource\.data\.role == 'student'[\s\S]*?request\.resource\.data\.diff\(resource\.data\)\.affectedKeys\(\)\.hasOnly\(/.test(rulesText) &&
      !/function isValidPublicStudentSelfUpdate\(userId\)[\s\S]*?affectedKeys\(\)\.hasAny\(\[\s*'role'/.test(rulesText),
  },
  {
    name: "6. Paid lessons and course exams subcollections are strictly gated by active enrollment",
    pass:
      /match \/lessons\/\{lessonId\}[\s\S]*?isEnrolledInCourse\(courseId\)/.test(rulesText) &&
      /match \/exams\/\{examId\}[\s\S]*?isEnrolledInCourse\(courseId\)/.test(rulesText),
  },
  {
    name: "7. al_motafalsifa_data locks courses/users/wallet_codes/accessCodes/coupons from anonymous/student reads & writes",
    pass:
      !/match \/al_motafalsifa_data\/\{docId\}[\s\S]*?allow write: if true/.test(rulesText) &&
      !/docId in \['courses',/.test(rulesText.split("match /al_motafalsifa_data/{docId}")[1].split("allow list:")[0]) &&
      rulesText.includes("'wallet_codes'") &&
      rulesText.includes("isAdmin() || isEmailVerifiedTeacher()"),
  },
  {
    name: "8. Student orders enforce Pending status, bounded positive amount, and strict schema whitelist",
    pass:
      /match \/orders\/\{orderId\}[\s\S]*?request\.resource\.data\.keys\(\)\.hasOnly\(/.test(rulesText) &&
      rulesText.includes("request.resource.data.status == 'Pending'") &&
      rulesText.includes("request.resource.data.finalAmount > 0") &&
      rulesText.includes("request.resource.data.finalAmount <= 100000"),
  },
  {
    name: "9. Free self-enrollment enforces deterministic UID_courseId, !exists, and price == 0",
    pass:
      /match \/enrollments\/\{enrollmentId\}[\s\S]*?!exists\(\/databases\/\$\(database\)\/documents\/enrollments\/\$\(enrollmentId\)\)/.test(rulesText) &&
      rulesText.includes("enrollmentId == request.auth.uid + '_' + request.resource.data.courseId") &&
      rulesText.includes("get(/databases/$(database)/documents/courses/$(courseId)).data.price == 0"),
  },
  {
    name: "10. Submissions block student grading spoofing and exam_results writes are Admin/Teacher only",
    pass:
      /match \/submissions\/\{submissionId\}[\s\S]*?!request\.resource\.data\.keys\(\)\.hasAny\(\[\s*'gradedBy'/.test(rulesText) &&
      /match \/exam_results\/\{resultId\}[\s\S]*?allow create, update: if isValidId\(resultId\) && \(isTeacher\(\) \|\| isAdmin\(\)\);/.test(rulesText),
  },
  {
    name: "11. Forum posts block student admin-verification and pinned spoofing",
    pass:
      /match \/forum_posts\/\{postId\}[\s\S]*?request\.resource\.data\.isAdminVerified == false/.test(rulesText) &&
      rulesText.includes("request.resource.data.authorId == resource.data.authorId"),
  },
  {
    name: "12. Document IDs validated against regex poisoning across collections",
    pass:
      rulesText.includes("function isValidId(id)") &&
      rulesText.includes("isValidId(courseId)") &&
      rulesText.includes("isValidId(orderId)") &&
      rulesText.includes("isValidId(enrollmentId)") &&
      rulesText.includes("isValidId(submissionId)") &&
      rulesText.includes("isValidId(postId)"),
  },
];

for (const assertion of dirtyDozenSecurityAssertions) {
  if (!assertion.pass) {
    throw new Error(`Security rule assertion failed (${rulesFile}): ${assertion.name}`);
  }
}
console.log(`ALL_12_DIRTY_DOZEN_ASSERTIONS_PASSED (${rulesFile})`);

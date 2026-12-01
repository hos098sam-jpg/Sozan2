import {
  PlatformSettings,
  Course,
  Competition,
  User,
  CourseAccessCode,
  StudentExamSubmission,
  PlatformNotification,
  CourseExam,
  CourseLesson,
  LessonVideo,
  LessonPdf,
  WalletRechargeCode,
  WalletTransaction
} from '../types';
import { safeSetLocalStorage } from '../utils/imageUtils';
import {
  setSecureCache,
  getSecureCache,
  removeSecureCache,
  sanitizeCoursesForClientCache,
  sanitizeUsersForClientCache,
  sanitizeExamForStudentCache,
} from '../utils/secureStorage';
import { DEFAULT_COURSES } from './defaultCourses';
import { getClientAuthHeaders, getClientAuthToken } from '../utils/authToken';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  deleteCourseFromSupabase,
  deleteUserFromSupabase,
  getLastSupabaseError,
  loadAccessCodesFromSupabase,
  loadCoursesFromSupabase,
  loadStoreKeyFromSupabase,
  loadSubmissionsFromSupabase,
  loadUsersFromSupabase,
  loadWalletCodesFromSupabase,
  redeemWalletCodeViaSupabase,
  saveAccessCodesToSupabase,
  saveCoursesToSupabase,
  saveSingleUserToSupabase,
  saveStoreKeyToSupabase,
  saveSubmissionsToSupabase,
  saveUsersToSupabase,
  saveWalletCodesToSupabase,
  subscribeToSupabaseRealtime,
} from '../lib/supabaseSync';

export const INITIAL_PLATFORM_SETTINGS: PlatformSettings = {
  platformName: 'المتفلسفة',
  heroTitle: 'منصة المتفلسفة — الصف الأول الثانوي',
  heroSubtitle: 'المنصة التعليمية الخاصة للأستاذة سوزان كريم فهمي لشرح مادة الفلسفة والمنطق للصف الأول الثانوي والامتحانات الإلكترونية التتابعية.',
  supervisorName: 'أ/ سوزان كريم فهمي',
  supervisorTitle: 'معلمة مادة الفلسفة والمنطق للصف الأول الثانوي',
  heroBannerImage: '/logo.png',
  announcementText: '',
  contactPhone: '+201040672314',
  supportWhatsapp: '+201040672314',
  homeSections: [
    { id: 'hero', visible: true, label: 'الواجهة الترحيبية الرئيسية (Hero Banner)' },
    { id: 'stats', visible: false, label: 'شريط الإحصائيات السريعة للمنصة' },
    { id: 'courses', visible: true, label: 'قسم استكشف الكورسات والمواد الدراسية' },
    { id: 'features', visible: true, label: 'قسم لماذا تختار المنصة؟ (المميزات)' },
  ],
};

export const INITIAL_STUDENTS: User[] = [
  {
    id: 'teacher-1791139743075',
    name: 'أ/ سوزان كريم فهمي',
    email: 'almtflsft@gmail.com',
    role: 'teacher',
    phone: '',
    parentPhone: '',
    status: 'active',
    registeredAt: '2026-09-20',
    bio: 'معلمة وموجهة مادة الفلسفة والمنطق للصف الأول الثانوي',
    subject: 'الفلسفة والمنطق',
    schoolYear: 'الصف الأول الثانوي',
    enrolledCourseIds: [],
  } as unknown as User,
];
export const INITIAL_COMPETITIONS: Competition[] = [];
export const INITIAL_ACCESS_CODES: CourseAccessCode[] = [];
export const INITIAL_SUBMISSIONS: StudentExamSubmission[] = [];
export const INITIAL_NOTIFICATIONS: PlatformNotification[] = [
  {
    id: 'notif-welcome-2027',
    title: 'مرحباً بكم في منصة المتفلسفة  لدفعة 2027 🎓',
    message: 'نرحب بجميع الطلاب وأولياء الأمور في انطلاق المنصة التعليمية لدفعة 2027 تحت إشراف إدارة المنصة. تابعوا جدول الكورسات والامتحانات الدورية.',
    senderName: 'إدارة المنصة',
    timestamp: new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
    priority: 'urgent',
    target: 'all',
    read: false,
  },
  {
    id: 'notif-system-tracking',
    title: 'تنبيه: الكورسات والامتحانات التتابعية مفعلة ⚡',
    message: 'تذكر أن كل درس يتبعه امتحان إلكتروني لا يمكن فتح الدرس التالي إلا بعد اجتيازه. يتم تسجيل أوقات الدخول والخروج بالثانية ومشاركتها مع ولي الأمر تلقائياً.',
    senderName: 'كنترول المنصة',
    timestamp: new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
    priority: 'normal',
    target: 'students',
    read: false,
  },
];

export const INITIAL_COURSES: Course[] = DEFAULT_COURSES;

export const STORAGE_KEYS = {
  CURRENT_USER: 'al_motafalsifa_current_user_live',
  USERS: 'al_motafalsifa_users_list_live',
  COURSES: 'al_motafalsifa_courses_list_live',
  COMPETITIONS: 'al_motafalsifa_competitions_list_live',
  PLATFORM_SETTINGS: 'al_motafalsifa_settings_live',
  ACCESS_CODES: 'al_motafalsifa_access_codes_live',
  SUBMISSIONS: 'al_motafalsifa_exam_submissions_live',
  NOTIFICATIONS: 'al_motafalsifa_notifications_live',
  EXAMS_STORE: 'al_motafalsifa_all_exams_store_live',
  BOOK_EXAMS: 'al_motafalsifa_book_exams_cache_live',
  WALLET_CODES: 'al_motafalsifa_wallet_codes_live',
};

try {
  const legacyKeys = [
    'qalb_alam_current_user_v3',
    'qalb_alam_users_list_v3',
    'qalb_alam_courses_list_v3',
    'qalb_alam_competitions_list_v3',
    'qalb_alam_access_codes_v3',
    'qalb_alam_exam_submissions_v3',
    'qalb_alam_courses_list',
    'qalb_alam_competitions_list',
    'qalb_alam_users_list',
    'qalb_alam_submissions',
    'qalb_alam_current_user',
    'qalb_alam_courses_list_live',
    'qalb_alam_competitions_list_live',
    'qalb_alam_settings_live',
    'qalb_alam_access_codes_live',
    'qalb_alam_exam_submissions_live',
    'qalb_alam_notifications_live',
    'qalb_alam_all_exams_store_live',
    'qalb_alam_book_exams_cache_live',
    'qalb_alam_wallet_codes_live',
    'qalb_alam_current_user_live',
  ];
  legacyKeys.forEach((k) => localStorage.removeItem(k));
} catch (e) {}

// === CLOUD SYNC HELPERS (SUPABASE POSTGRESQL + EXPRESS BACKEND) ===

export interface CloudSyncState {
  status: 'connecting' | 'connected' | 'error' | 'offline';
  lastSyncTime: string | null;
  errorDetails: string | null;
}

let currentCloudStatus: CloudSyncState = {
  status: isSupabaseConfigured() ? 'connecting' : 'offline',
  lastSyncTime: null,
  errorDetails: null,
};

export function getCloudSyncStatus(): CloudSyncState {
  return currentCloudStatus;
}

export function notifyCloudStatus(status: 'connecting' | 'connected' | 'error' | 'offline', errorDetails: string | null = null) {
  currentCloudStatus = {
    status,
    lastSyncTime: status === 'connected' ? new Date().toLocaleTimeString('ar-EG') : currentCloudStatus.lastSyncTime,
    errorDetails,
  };
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('al_motafalsifa_cloud_status', { detail: currentCloudStatus }));
  }
}

function sanitizePayload(data: any): any {
  if (data === undefined) return null;
  return JSON.parse(JSON.stringify(data));
}

const writeDebounceTimers = new Map<string, any>();

export async function saveToCloud(collectionName: string, data: any): Promise<boolean> {
  return new Promise((resolve) => {
    if (writeDebounceTimers.has(collectionName)) {
      clearTimeout(writeDebounceTimers.get(collectionName));
    }

    const timer = setTimeout(async () => {
      writeDebounceTimers.delete(collectionName);
      const sanitized = sanitizePayload(data);
      const apiHeaders = await getClientAuthHeaders({ 'Content-Type': 'application/json' });

      let supabaseSuccess = false;
      if (isSupabaseConfigured()) {
        try {
          if (collectionName === "courses" && Array.isArray(sanitized)) {
            supabaseSuccess = await saveCoursesToSupabase(sanitized, getDeletedCourseIds());
          } else if (collectionName === "users" && Array.isArray(sanitized)) {
            supabaseSuccess = await saveUsersToSupabase(sanitized);
          } else if (collectionName === "accessCodes" || collectionName === "access_codes") {
            supabaseSuccess = await saveAccessCodesToSupabase(sanitized);
          } else if (collectionName === "wallet_codes") {
            supabaseSuccess = await saveWalletCodesToSupabase(sanitized);
          } else if (collectionName === "submissions" && Array.isArray(sanitized)) {
            supabaseSuccess = await saveSubmissionsToSupabase(sanitized);
          } else if (
            collectionName === "settings" ||
            collectionName === "notifications" ||
            collectionName === "competitions" ||
            collectionName === "deleted_ids" ||
            collectionName === "exams"
          ) {
            supabaseSuccess = await saveStoreKeyToSupabase(collectionName, sanitized);
          }
          if (supabaseSuccess) {
            notifyCloudStatus('connected', null);
          } else {
            notifyCloudStatus(
              'error',
              getLastSupabaseError() || 'تعذر الحفظ في Supabase — تأكد من تشغيل schema.sql وتسجيل الدخول بحساب الإدارة.'
            );
          }
        } catch (err: any) {
          notifyCloudStatus('error', err?.message || getLastSupabaseError() || 'خطأ في الحفظ على Supabase');
        }
      } else {
        notifyCloudStatus('offline', 'سحابة Supabase غير مربوطة بعد.');
      }

      if (collectionName === "users" && Array.isArray(sanitized)) {
        fetch('/api/users/save', {
          method: 'POST',
          headers: apiHeaders,
          body: JSON.stringify({ users: sanitized }),
        }).catch(() => {});
        resolve(supabaseSuccess || !isSupabaseConfigured());
        return;
      }

      if (collectionName === "courses" && Array.isArray(sanitized)) {
        syncCoursesToServer(sanitized).catch(() => {});
      }

      resolve(supabaseSuccess || !isSupabaseConfigured());
    }, 250);

    writeDebounceTimers.set(collectionName, timer);
  });
}

export async function loadFromCloud(collectionName: string, _preferCacheFirst: boolean = true): Promise<any | null> {
  const activeUser = getCurrentUser();
  const hasToken = Boolean(await getClientAuthToken());
  const activeEmail = (activeUser?.email || '').trim().toLowerCase();
  const isPrivileged =
    hasToken &&
    (activeUser?.role === 'admin' ||
      activeUser?.role === 'teacher' ||
      activeEmail === 'hos098sam@gmail.com' ||
      activeEmail === 'ho1029ssam@gmail.com');

  if (!isSupabaseConfigured()) {
    notifyCloudStatus('offline', 'يرجى ربط سحابة Supabase من إعدادات لوحة التحكم لتفعيل المزامنة الدائمة.');
    return null;
  }

  try {
    notifyCloudStatus('connecting');
    let sbResult: any = null;
    if (collectionName === "courses") {
      sbResult = await loadCoursesFromSupabase();
    } else if (collectionName === "users") {
      sbResult = await loadUsersFromSupabase(isPrivileged, activeUser?.id);
    } else if (collectionName === "accessCodes" || collectionName === "access_codes") {
      sbResult = isPrivileged ? await loadAccessCodesFromSupabase() : null;
    } else if (collectionName === "wallet_codes") {
      sbResult = isPrivileged ? await loadWalletCodesFromSupabase() : null;
    } else if (collectionName === "submissions") {
      sbResult = await loadSubmissionsFromSupabase();
    } else if (
      collectionName === "settings" ||
      collectionName === "notifications" ||
      collectionName === "competitions" ||
      collectionName === "deleted_ids" ||
      collectionName === "exams"
    ) {
      sbResult = await loadStoreKeyFromSupabase(collectionName);
    }
    if (sbResult !== null) {
      notifyCloudStatus('connected', null);
      return sbResult;
    }
    const sbErr = getLastSupabaseError();
    if (sbErr) {
      notifyCloudStatus('error', sbErr);
    } else {
      notifyCloudStatus('connected', null);
    }
    return null;
  } catch (err: any) {
    notifyCloudStatus('error', err?.message || getLastSupabaseError() || 'تعذر التحميل من Supabase');
    return null;
  }
}

// === DELETED ENTITY TRACKERS (PREVENTS ACCIDENTAL RESURRECTION) ===

export const PERMANENT_DEMO_COURSE_IDS = [
  'course-1821013405232',
  'course-sec2-chemistry',
  'course-sec3-mastery',
  'course-integrated-physics',
  'course-exams-chemistry',
];

export function getDeletedCourseIds(): string[] {
  try {
    const saved = localStorage.getItem('al_motafalsifa_deleted_course_ids');
    const custom = saved ? JSON.parse(saved) : [];
    return Array.from(new Set([...PERMANENT_DEMO_COURSE_IDS, ...(Array.isArray(custom) ? custom : [])]));
  } catch {}
  return [...PERMANENT_DEMO_COURSE_IDS];
}

export function getDeletedExamIds(): string[] {
  try {
    const saved = localStorage.getItem('al_motafalsifa_deleted_exam_ids');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export function getDeletedNotificationIds(): string[] {
  try {
    const saved = localStorage.getItem('al_motafalsifa_deleted_notification_ids');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export function getDeletedCouponIds(): string[] {
  try {
    const saved = localStorage.getItem('al_motafalsifa_deleted_coupon_ids');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export function syncDeletedIds(courses?: string[], users?: string[], exams?: string[], notifications?: string[], coupons?: string[], videos?: string[]) {
  try {
    if (Array.isArray(courses) && courses.length > 0) {
      const currentC = getDeletedCourseIds();
      const mergedC = Array.from(new Set([...currentC, ...courses.filter(Boolean)]));
      localStorage.setItem('al_motafalsifa_deleted_course_ids', JSON.stringify(mergedC));
    }
    if (Array.isArray(users) && users.length > 0) {
      const currentU = getDeletedUserIds();
      const mergedU = Array.from(new Set([...currentU, ...users.filter(Boolean)]));
      localStorage.setItem('al_motafalsifa_deleted_user_ids', JSON.stringify(mergedU));
    }
    if (Array.isArray(exams) && exams.length > 0) {
      const currentE = getDeletedExamIds();
      const mergedE = Array.from(new Set([...currentE, ...exams.filter(Boolean)]));
      localStorage.setItem('al_motafalsifa_deleted_exam_ids', JSON.stringify(mergedE));
    }
    if (Array.isArray(notifications) && notifications.length > 0) {
      const currentN = getDeletedNotificationIds();
      const mergedN = Array.from(new Set([...currentN, ...notifications.filter(Boolean)]));
      localStorage.setItem('al_motafalsifa_deleted_notification_ids', JSON.stringify(mergedN));
    }
    if (Array.isArray(coupons) && coupons.length > 0) {
      const currentCP = getDeletedCouponIds();
      const mergedCP = Array.from(new Set([...currentCP, ...coupons.filter(Boolean)]));
      localStorage.setItem('al_motafalsifa_deleted_coupon_ids', JSON.stringify(mergedCP));
    }
    if (Array.isArray(videos) && videos.length > 0) {
      const currentV = getDeletedVideoIds();
      const mergedV = Array.from(new Set([...currentV, ...videos.filter(Boolean)]));
      localStorage.setItem('al_motafalsifa_deleted_video_ids', JSON.stringify(mergedV));
    }
  } catch {}
}

export function getDeletedVideoIds(): string[] {
  try {
    const saved = localStorage.getItem('al_motafalsifa_deleted_video_ids');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export function addDeletedVideoId(id: string) {
  if (!id) return;
  const current = getDeletedVideoIds();
  if (!current.includes(id)) {
    current.push(id);
    try {
      localStorage.setItem('al_motafalsifa_deleted_video_ids', JSON.stringify(current));
    } catch {}
  }
  getClientAuthHeaders({ 'Content-Type': 'application/json' })
    .then((headers) =>
      fetch('/api/deleted-ids', {
        method: 'POST',
        headers,
        body: JSON.stringify({ type: 'videos', id }),
      })
    )
    .catch(() => {});
  saveToCloud("deleted_ids", {
    courses: getDeletedCourseIds(),
    users: getDeletedUserIds(),
    exams: getDeletedExamIds(),
    notifications: getDeletedNotificationIds(),
    coupons: getDeletedCouponIds(),
    videos: getDeletedVideoIds(),
  }).catch(() => {});
}

export async function fetchServerDeletedIds(): Promise<{ courses: string[]; users: string[]; exams: string[]; notifications: string[]; coupons: string[] }> {
  try {
    const res = await fetch('/api/deleted-ids', {
      headers: await getClientAuthHeaders(),
    });
    if (res.ok) {
      const data = await res.json();
      syncDeletedIds(data.courses, data.users, data.exams, data.notifications, data.coupons);
    }
  } catch {}
  return {
    courses: getDeletedCourseIds(),
    users: getDeletedUserIds(),
    exams: getDeletedExamIds(),
    notifications: getDeletedNotificationIds(),
    coupons: getDeletedCouponIds(),
  };
}

// Auto-sync deleted IDs on startup
if (typeof window !== 'undefined') {
  fetchServerDeletedIds().catch(() => {});
}

export function addDeletedCourseId(id: string) {
  if (!id) return;
  const current = getDeletedCourseIds();
  if (!current.includes(id)) {
    current.push(id);
    try {
      localStorage.setItem('al_motafalsifa_deleted_course_ids', JSON.stringify(current));
    } catch {}
  }
  getClientAuthHeaders({ 'Content-Type': 'application/json' })
    .then((headers) =>
      fetch('/api/deleted-ids', {
        method: 'POST',
        headers,
        body: JSON.stringify({ type: 'courses', id }),
      })
    )
    .catch(() => {});
  saveToCloud("deleted_ids", { courses: getDeletedCourseIds(), users: getDeletedUserIds(), exams: getDeletedExamIds() }).catch(() => {});
}

export function getDeletedUserIds(): string[] {
  try {
    const saved = localStorage.getItem('al_motafalsifa_deleted_user_ids');
    if (saved) return JSON.parse(saved);
  } catch {}
  return [];
}

export function addDeletedUserId(id: string) {
  if (!id) return;
  const current = getDeletedUserIds();
  if (!current.includes(id)) {
    current.push(id);
    try {
      localStorage.setItem('al_motafalsifa_deleted_user_ids', JSON.stringify(current));
    } catch {}
  }
  getClientAuthHeaders({ 'Content-Type': 'application/json' })
    .then((headers) =>
      fetch('/api/deleted-ids', {
        method: 'POST',
        headers,
        body: JSON.stringify({ type: 'users', id }),
      })
    )
    .catch(() => {});
  saveToCloud("deleted_ids", { courses: getDeletedCourseIds(), users: getDeletedUserIds(), exams: getDeletedExamIds() }).catch(() => {});
}

export function addDeletedExamId(id: string) {
  if (!id) return;
  const current = getDeletedExamIds();
  if (!current.includes(id)) {
    current.push(id);
    try {
      localStorage.setItem('al_motafalsifa_deleted_exam_ids', JSON.stringify(current));
    } catch {}
  }
  getClientAuthHeaders({ 'Content-Type': 'application/json' })
    .then((headers) =>
      fetch('/api/deleted-ids', {
        method: 'POST',
        headers,
        body: JSON.stringify({ type: 'exams', id }),
      })
    )
    .catch(() => {});
  saveToCloud("deleted_ids", { courses: getDeletedCourseIds(), users: getDeletedUserIds(), exams: getDeletedExamIds(), notifications: getDeletedNotificationIds(), coupons: getDeletedCouponIds() }).catch(() => {});
}

export function addDeletedNotificationId(id: string) {
  if (!id) return;
  const current = getDeletedNotificationIds();
  if (!current.includes(id)) {
    current.push(id);
    try {
      localStorage.setItem('al_motafalsifa_deleted_notification_ids', JSON.stringify(current));
    } catch {}
  }
  getClientAuthHeaders({ 'Content-Type': 'application/json' })
    .then((headers) =>
      fetch('/api/deleted-ids', {
        method: 'POST',
        headers,
        body: JSON.stringify({ type: 'notifications', id }),
      })
    )
    .catch(() => {});
  saveToCloud("deleted_ids", { courses: getDeletedCourseIds(), users: getDeletedUserIds(), exams: getDeletedExamIds(), notifications: getDeletedNotificationIds(), coupons: getDeletedCouponIds() }).catch(() => {});
}

export function addDeletedCouponId(code: string) {
  if (!code) return;
  const current = getDeletedCouponIds();
  const cleanCode = code.trim().toUpperCase();
  if (!current.includes(cleanCode)) {
    current.push(cleanCode);
    try {
      localStorage.setItem('al_motafalsifa_deleted_coupon_ids', JSON.stringify(current));
    } catch {}
  }
  getClientAuthHeaders({ 'Content-Type': 'application/json' })
    .then((headers) =>
      fetch('/api/deleted-ids', {
        method: 'POST',
        headers,
        body: JSON.stringify({ type: 'coupons', id: cleanCode }),
      })
    )
    .catch(() => {});
  saveToCloud("deleted_ids", { courses: getDeletedCourseIds(), users: getDeletedUserIds(), exams: getDeletedExamIds(), notifications: getDeletedNotificationIds(), coupons: getDeletedCouponIds() }).catch(() => {});
}

// === LOADERS & SAVERS ===

export function getSavedPlatformSettings(): PlatformSettings {
  try {
    const cached = getSecureCache<PlatformSettings>(STORAGE_KEYS.PLATFORM_SETTINGS);
    if (cached.data && cached.data.platformName) return cached.data;
  } catch (e) {}
  return INITIAL_PLATFORM_SETTINGS;
}

export function savePlatformSettings(settings: PlatformSettings) {
  setSecureCache(STORAGE_KEYS.PLATFORM_SETTINGS, settings);
  saveToCloud("settings", settings);
  getClientAuthHeaders({ 'Content-Type': 'application/json' })
    .then((headers) =>
      fetch('/api/settings/save', {
        method: 'POST',
        headers,
        body: JSON.stringify({ settings }),
      })
    )
    .catch(() => {});
}

export function isDemoOrDeletedUser(u: any): boolean {
  if (!u) return true;
  const deletedIds = getDeletedUserIds();
  if (deletedIds.includes(u.id) || (u.phone && deletedIds.includes(u.phone))) {
    return true;
  }
  // Reject any foreign Qalb Al-Elm user (database isolation)
  if (u.platform === 'qalb_al_elm' || /@qalb-?al(am|elm)\.edu$/i.test(String(u.email || ''))) {
    return true;
  }
  // Demo teacher Ahmed
  if (u.id === 'teacher-ahmed-chemistry' || u.accountNumber === '1002' || u.phone === '01011223344') {
    return true;
  }
  // Deleted or test teacher Hosam Ahmed Mosaed
  if (
    u.id === 'teacher-1822115595240' ||
    u.phone === 'teacher-4879' ||
    (u.role === 'teacher' && (u.name?.trim() === 'حسام احمد مساعد' || u.id?.includes('teacher-hosam')))
  ) {
    return true;
  }
  // Ghost / fallback test student accounts
  if (
    u.id === 'SfE3LtThTFfDbYBAQuTsdLaRXVs1' ||
    u.phone === '4879'
  ) {
    return true;
  }
  // Demo or fallback teacher accounts
  if (
    u.id === 'teacher-default' ||
    u.id === 'teacher-hosam-supervisor' ||
    u.id === 'teacher-supervisor' ||
    u.accountNumber === '1001' ||
    (u.role === 'teacher' && (u.accountNumber === '1001' || u.id?.includes('teacher-default')))
  ) {
    return true;
  }
  return false;
}

export function purgeDemoData() {
  try {
    const dummyCourseIds = new Set([
      'course-1821013405232',
      'course-1821013405233',
      'course-1821013405234',
      'course-1821013405235',
      'course-1821013405236',
      'course-integrated-physics',
      'course-exams-chemistry',
    ]);
    const cachedCourses = getSecureCache<Course[]>(STORAGE_KEYS.COURSES);
    if (Array.isArray(cachedCourses.data)) {
      const cleaned = cachedCourses.data.filter(
        (c: any) =>
          !dummyCourseIds.has(c.id) &&
          c.instructorId !== 'teacher-ahmed-chemistry' &&
          c.instructorId !== 'teacher-hosam-supervisor' &&
          c.instructorId !== 'teacher-default' &&
          c.instructorId !== '1001'
      );
      setSecureCache(STORAGE_KEYS.COURSES, cleaned);
    }

    const cachedUsers = getSecureCache<User[]>(STORAGE_KEYS.USERS);
    if (Array.isArray(cachedUsers.data)) {
      const cleaned = cachedUsers.data.filter((u: any) => !isDemoOrDeletedUser(u));
      setSecureCache(STORAGE_KEYS.USERS, cleaned);
      if (cleaned.length !== cachedUsers.data.length) {
        saveToCloud("users", cleaned);
      }
    }

    const cachedCurrentUser = getSecureCache<User>(STORAGE_KEYS.CURRENT_USER);
    if (cachedCurrentUser.data && isDemoOrDeletedUser(cachedCurrentUser.data)) {
      removeSecureCache(STORAGE_KEYS.CURRENT_USER);
    }
  } catch (e) {}
}

// Automatically purge demo data on evaluation
purgeDemoData();

let pendingCoursesSyncTimer: ReturnType<typeof setTimeout> | null = null;
let latestCoursesToSync: Course[] | null = null;

export async function syncCoursesToServer(courses: Course[]): Promise<boolean> {
  latestCoursesToSync = courses;
  if (pendingCoursesSyncTimer) {
    clearTimeout(pendingCoursesSyncTimer);
  }
  return new Promise((resolve) => {
    pendingCoursesSyncTimer = setTimeout(async () => {
      pendingCoursesSyncTimer = null;
      const payload = latestCoursesToSync || courses;
      try {
        const headers = await getClientAuthHeaders({ 'Content-Type': 'application/json' });
        const res = await fetch('/api/courses/save', {
          method: 'POST',
          headers,
          body: JSON.stringify({ courses: payload }),
        });
        resolve(res.ok);
      } catch (e) {
        resolve(false);
      }
    }, 150);
  });
}

export async function syncExamToServer(exam: CourseExam): Promise<boolean> {
  try {
    const headers = await getClientAuthHeaders({ 'Content-Type': 'application/json' });
    const res = await fetch('/api/exams/save', {
      method: 'POST',
      headers,
      body: JSON.stringify({ exam, courseId: exam.courseId }),
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

function mergeLessonsList(baseLessons: CourseLesson[] = [], incLessons: CourseLesson[] = []): CourseLesson[] {
  const lessonMap = new Map<string, CourseLesson>();
  (incLessons || []).forEach((l) => { if (l?.id) lessonMap.set(l.id, l); });
  (baseLessons || []).forEach((b) => {
    if (!b?.id) return;
    const existing = lessonMap.get(b.id);
    if (!existing) {
      lessonMap.set(b.id, b);
    } else {
      // Merge videos so newly added videos are never lost
      const videoMap = new Map<string, LessonVideo>();
      (existing.videos || []).forEach((v) => { if (v?.id) videoMap.set(v.id, v); });
      (b.videos || []).forEach((v) => { if (v?.id) videoMap.set(v.id, v); }); // local additions win
      const mergedVideos = Array.from(videoMap.values()).sort((x, y) => (x.order || 0) - (y.order || 0));

      // Merge PDFs
      const pdfMap = new Map<string, LessonPdf>();
      (existing.pdfs || []).forEach((p) => { if (p?.id) pdfMap.set(p.id, p); });
      (b.pdfs || []).forEach((p) => { if (p?.id) pdfMap.set(p.id, p); });

      // Merge exams
      const examMap = new Map<string, CourseExam>();
      (existing.exams || []).forEach((e) => { if (e?.id) examMap.set(e.id, e); });
      (b.exams || []).forEach((e) => { if (e?.id) examMap.set(e.id, e); });

      lessonMap.set(b.id, {
        ...existing,
        ...b,
        videos: mergedVideos,
        pdfs: Array.from(pdfMap.values()),
        exams: Array.from(examMap.values()),
      });
    }
  });
  return Array.from(lessonMap.values()).sort((x, y) => (x.order || 0) - (y.order || 0));
}

function cleanLessonVideos(videos: LessonVideo[] = []): LessonVideo[] {
  const deletedVideos = getDeletedVideoIds();
  return (videos || [])
    .filter((v) => v && (v.id || v.url || v.vcdnVideoId) && (!v.id || !deletedVideos.includes(v.id)))
    .map((v, idx) => ({
      ...v,
      id: v.id || `vid_${Date.now()}_${idx}`,
      order: v.order || idx + 1,
    }));
}

function getSafeCourseTimestamp(iso?: string | number): number {
  if (!iso) return 0;
  const ms = typeof iso === 'number' ? iso : new Date(iso).getTime();
  // Reject future clock-skewed timestamps (e.g. 2027 container timestamps) so real saves always win
  if (!ms || Number.isNaN(ms) || ms > Date.now() + 300000) return 0;
  return ms;
}

export function mergeCourses(existingCourses: Course[], incomingCourses: Course[]): Course[] {
  const courseMap = new Map<string, Course>();
  const deletedIds = getDeletedCourseIds();

  const isDemoOrDeleted = (c: any) =>
    !c ||
    !c.id ||
    deletedIds.includes(c.id);

  // 1. Seed with existing (local/authoritative) courses
  (existingCourses || []).forEach((c) => {
    if (c?.id && !isDemoOrDeleted(c)) {
      const cleanedLessons = (c.lessons || []).map((l) => ({
        ...l,
        videos: cleanLessonVideos(l.videos),
      }));
      courseMap.set(c.id, { ...c, lessons: cleanedLessons });
    }
  });

  // 2. Process incoming courses
  (incomingCourses || []).forEach((inc) => {
    if (!inc?.id || isDemoOrDeleted(inc)) return;
    const base = courseMap.get(inc.id);
    if (!base) {
      const cleanedLessons = (inc.lessons || []).map((l) => ({
        ...l,
        videos: cleanLessonVideos(l.videos),
      }));
      courseMap.set(inc.id, { ...inc, lessons: cleanedLessons });
    } else {
      const baseRev = Number((base as any).revision || 0);
      const incRev = Number((inc as any).revision || 0);
      const baseTime = getSafeCourseTimestamp(base.updatedAt || base.createdAt);
      const incTime = getSafeCourseTimestamp(inc.updatedAt || inc.createdAt);

      const isIncomingNewer =
        incRev > baseRev || (incRev === baseRev && incTime > baseTime && incTime > 0);

      if (isIncomingNewer) {
        const mergedLessons = mergeLessonsList(base.lessons || [], inc.lessons || []).map((l) => ({
          ...l,
          videos: cleanLessonVideos(l.videos),
        }));
        courseMap.set(inc.id, {
          ...base,
          ...inc,
          lessons: mergedLessons,
        });
      } else {
        const mergedLessons = mergeLessonsList(inc.lessons || [], base.lessons || []).map((l) => ({
          ...l,
          videos: cleanLessonVideos(l.videos),
        }));
        courseMap.set(inc.id, {
          ...inc,
          ...base,
          lessons: mergedLessons,
        });
      }
    }
  });

  return Array.from(courseMap.values());
}

export function mergeUsers(existingUsers: User[], incomingUsers: User[]): User[] {
  const userMap = new Map<string, User>();
  const deletedIds = getDeletedUserIds();

  // 1. Seed with existing users
  (existingUsers || []).forEach((u) => {
    if (u && u.id && !isDemoOrDeletedUser(u) && !deletedIds.includes(u.id)) {
      userMap.set(u.id, u);
    }
  });

  // 2. Merge incoming users
  (incomingUsers || []).forEach((inc) => {
    if (!inc || !inc.id || isDemoOrDeletedUser(inc) || deletedIds.includes(inc.id)) return;
    const base = userMap.get(inc.id);
    if (!base) {
      userMap.set(inc.id, inc);
    } else {
      const mergedEnrolled = Array.from(new Set([
        ...(base.enrolledCourseIds || []),
        ...(inc.enrolledCourseIds || []),
      ]));
      const mergedExamResults = {
        ...(inc.examResults || {}),
        ...(base.examResults || {}),
      };
      const mergedCompletedVideos = {
        ...(inc.completedVideos || {}),
        ...(base.completedVideos || {}),
      };
      userMap.set(inc.id, {
        ...inc,
        ...base,
        name: base.name && base.name !== 'طالب منصة المتفلسفة ' && base.name !== 'مستخدم منصة المتفلسفة ' ? base.name : inc.name,
        enrolledCourseIds: mergedEnrolled,
        examResults: mergedExamResults,
        completedVideos: mergedCompletedVideos,
        walletBalance: typeof base.walletBalance === 'number' ? base.walletBalance : (typeof inc.walletBalance === 'number' ? inc.walletBalance : 0),
        walletTransactions: (base.walletTransactions && base.walletTransactions.length > 0) ? base.walletTransactions : (inc.walletTransactions || []),
        status: base.status === 'active' || inc.status === 'active' ? 'active' : (base.status || inc.status),
      });
    }
  });

  return Array.from(userMap.values());
}

export function getSavedExams(): CourseExam[] {
  try {
    const deletedExams = getDeletedExamIds();
    const cached = getSecureCache<CourseExam[]>(STORAGE_KEYS.EXAMS_STORE);
    if (Array.isArray(cached.data)) {
      return cached.data.filter((e) => e && e.id && !deletedExams.includes(e.id));
    }
  } catch (e) {}
  return [];
}

function normalizeCourseVideoUrls(course: Course): Course {
  if (!course || !Array.isArray(course.lessons)) return course;
  let changed = false;
  const lessons = course.lessons.map((lesson) => {
    if (!lesson || !Array.isArray(lesson.videos)) return lesson;
    let lessonChanged = false;
    const videos = lesson.videos.map((v: any) => {
      if (!v || typeof v !== 'object') return v;
      if (typeof v.url === 'string' && (!v.originalUrl || typeof v.originalUrl === 'string')) {
        return v;
      }
      lessonChanged = true;
      changed = true;
      const cleanUrl =
        typeof v.url === 'string'
          ? v.url
          : v.url && typeof v.url === 'object'
          ? String(v.url.url || v.url.playableUrl || v.url.streamUrl || '')
          : '';
      const cleanOrig =
        typeof v.originalUrl === 'string'
          ? v.originalUrl
          : v.originalUrl && typeof v.originalUrl === 'object'
          ? String(v.originalUrl.url || v.originalUrl.playableUrl || '')
          : undefined;
      return {
        ...v,
        url: cleanUrl,
        ...(cleanOrig !== undefined ? { originalUrl: cleanOrig } : {}),
      };
    });
    return lessonChanged ? { ...lesson, videos } : lesson;
  });
  return changed ? { ...course, lessons } : course;
}

export function getSavedCourses(): Course[] {
  try {
    const deletedIds = getDeletedCourseIds();
    const cached = getSecureCache<Course[]>(STORAGE_KEYS.COURSES);
    let courses: Course[] = [];
    if (Array.isArray(cached.data)) {
      courses = cached.data
        .filter((c) => c && c.id && !deletedIds.includes(c.id))
        .map(normalizeCourseVideoUrls);
    }

    if (courses.length === 0 && Array.isArray(DEFAULT_COURSES) && DEFAULT_COURSES.length > 0) {
      courses = DEFAULT_COURSES
        .filter((c) => c && c.id && !deletedIds.includes(c.id))
        .map(normalizeCourseVideoUrls);
    }

    return courses;
  } catch (e) {
    return Array.isArray(DEFAULT_COURSES) ? DEFAULT_COURSES : [];
  }
}

export function saveExamToStore(exam: CourseExam, targetCourseId?: string): { success: boolean; allExams: CourseExam[] } {
  try {
    const effectiveCourseId = targetCourseId || exam.courseId;
    const updatedExam: CourseExam = {
      ...exam,
      courseId: effectiveCourseId,
      createdAt: exam.createdAt || new Date().toISOString().split('T')[0],
    };

    // 1. Save to dedicated EXAMS_STORE in AES-encrypted LocalStorage
    const currentExams = getSavedExams();
    const existingIndex = currentExams.findIndex((e) => e.id === updatedExam.id);
    let allExams: CourseExam[];
    if (existingIndex >= 0) {
      allExams = [...currentExams];
      allExams[existingIndex] = updatedExam;
    } else {
      allExams = [updatedExam, ...currentExams];
    }
    const activeRole = getCurrentUser()?.role;
    const isPriv = activeRole === 'admin' || activeRole === 'teacher';
    setSecureCache(
      STORAGE_KEYS.EXAMS_STORE,
      allExams.map((ex) => sanitizeExamForStudentCache(ex, isPriv))
    );

    // 2. Attach exam to course in COURSES list
    const currentCourses = getSavedCourses();
    let courseFound = false;
    const updatedCourses = currentCourses.map((c) => {
      if (c.id === effectiveCourseId) {
        courseFound = true;
        const exams = c.exams || [];
        const eIdx = exams.findIndex((e) => e.id === updatedExam.id);
        const newExams = eIdx >= 0
          ? exams.map((e, i) => (i === eIdx ? updatedExam : e))
          : [...exams, updatedExam];

        let newLessons = c.lessons;
        if (Array.isArray(newLessons) && updatedExam.lessonTitle) {
          newLessons = newLessons.map((l) => {
            if (l.title === updatedExam.lessonTitle || l.id === updatedExam.lessonTitle) {
              const lExams = l.exams || [];
              const leIdx = lExams.findIndex((e) => e.id === updatedExam.id);
              return {
                ...l,
                exams: leIdx >= 0 ? lExams.map((e, i) => (i === leIdx ? updatedExam : e)) : [...lExams, updatedExam],
              };
            }
            return l;
          });
        }

        return {
          ...c,
          exams: newExams,
          lessons: newLessons,
          updatedAt: new Date().toISOString(),
        };
      }
      return c;
    });

    if (!courseFound && updatedCourses.length > 0 && effectiveCourseId) {
      const firstCourse = updatedCourses[0];
      firstCourse.exams = [...(firstCourse.exams || []), updatedExam];
      firstCourse.updatedAt = new Date().toISOString();
    }

    saveCourses(updatedCourses);

    // 3. Save to Cloud standalone document for exams
    saveToCloud("exams", allExams).catch((err) => {
      console.warn("Cloud save standalone exam notice:", err);
    });

    // 4. Sync to Server backend
    syncExamToServer(updatedExam).catch((err) => {
      console.warn("Server sync standalone exam notice:", err);
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('al_motafalsifa_exam_saved', { detail: updatedExam }));
    }

    return { success: true, allExams };
  } catch (e) {
    console.error("Error saving exam to store:", e);
    return { success: false, allExams: [] };
  }
}

export async function deleteExamFromStore(examId: string, courseId?: string): Promise<{ success: boolean; allExams: CourseExam[] }> {
  try {
    if (!examId) return { success: false, allExams: [] };
    addDeletedExamId(examId);

    // 1. Remove from EXAMS_STORE
    const currentExams = getSavedExams().filter((e) => e && e.id !== examId);
    setSecureCache(STORAGE_KEYS.EXAMS_STORE, currentExams);

    // 2. Remove from courses in local storage
    const currentCourses = getSavedCourses();
    const updatedCourses = currentCourses.map((c) => {
      const cExams = (c.exams || []).filter((e) => e && e.id !== examId);
      const cLessons = (c.lessons || []).map((l) => ({
        ...l,
        exams: (l.exams || []).filter((e) => e && e.id !== examId),
      }));
      return {
        ...c,
        exams: cExams,
        lessons: cLessons,
        updatedAt: new Date().toISOString(),
      };
    });
    saveCourses(updatedCourses);

    // 3. Delete from Server
    const headers = await getClientAuthHeaders();
    fetch(`/api/exams/${encodeURIComponent(examId)}`, {
      method: 'DELETE',
      headers,
    }).catch(() => {});

    // 4. Save updated exams to Cloud
    saveToCloud("exams", currentExams).catch(() => {});

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('al_motafalsifa_exam_deleted', { detail: { examId, courseId } }));
    }

    return { success: true, allExams: currentExams };
  } catch (e) {
    console.error("Error deleting exam from store:", e);
    return { success: false, allExams: [] };
  }
}

export function saveCourses(courses: Course[]) {
  const deletedIds = getDeletedCourseIds();
  const now = new Date().toISOString();
  const cleaned = (courses || [])
    .filter((c) => c && c.id && !deletedIds.includes(c.id))
    .map((c) => ({
      ...c,
      revision: Number((c as any).revision || 1) + 1,
      updatedAt: now, // Always set to current timestamp so modifications supersede previous versions
    }));

  // Store only the active exams that currently belong to the courses
  try {
    const examMap = new Map<string, CourseExam>();

    cleaned.forEach((course) => {
      (course.exams || []).forEach((exam) => {
        if (exam?.id) {
          examMap.set(exam.id, { ...exam, courseId: course.id });
        }
      });
      (course.lessons || []).forEach((lesson) => {
        (lesson.exams || []).forEach((exam) => {
          if (exam?.id) {
            examMap.set(exam.id, { ...exam, courseId: course.id, lessonTitle: lesson.title });
          }
        });
      });
    });

    const allExams = Array.from(examMap.values());
    const activeRole = getCurrentUser()?.role;
    const isPriv = activeRole === 'admin' || activeRole === 'teacher';
    setSecureCache(
      STORAGE_KEYS.EXAMS_STORE,
      allExams.map((ex) => sanitizeExamForStudentCache(ex, isPriv))
    );
  } catch (e) {
    console.warn("Could not backup exams to EXAMS_STORE:", e);
  }

  const activeUser = getCurrentUser();
  setSecureCache(STORAGE_KEYS.COURSES, sanitizeCoursesForClientCache(cleaned, activeUser?.role));

  saveToCloud("courses", cleaned).catch((err) => {
    console.warn("Client Cloud courses save notice:", err);
  });

  syncCoursesToServer(cleaned).catch((err) => {
    console.warn("Server API courses sync notice:", err);
  });
}

export async function deleteCourseFromServer(courseId: string): Promise<boolean> {
  addDeletedCourseId(courseId);
  try {
    const current = getSavedCourses();
    const filtered = current.filter((c) => c.id !== courseId);
    const activeUser = getCurrentUser();
    setSecureCache(STORAGE_KEYS.COURSES, sanitizeCoursesForClientCache(filtered, activeUser?.role));

    const authHeaders = await getClientAuthHeaders();

    // 1. Call server API with token
    fetch(`/api/courses/${encodeURIComponent(courseId)}`, {
      method: 'DELETE',
      headers: authHeaders,
    }).catch(() => {});

    // 2. Also register with /api/deleted-ids store to prevent resurrection
    fetch('/api/deleted-ids', {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'courses', id: courseId }),
    }).catch(() => {});

    // 3. Save filtered array & delete from Supabase
    if (isSupabaseConfigured()) {
      deleteCourseFromSupabase(courseId).catch(() => {});
    }
    saveToCloud("courses", filtered).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

export async function deleteUserFromServer(userId: string): Promise<boolean> {
  addDeletedUserId(userId);
  try {
    const current = getSavedUsers();
    const filtered = current.filter((u) => u.id !== userId);
    const activeUser = getCurrentUser();
    setSecureCache(STORAGE_KEYS.USERS, sanitizeUsersForClientCache(filtered, activeUser));

    const authHeaders = await getClientAuthHeaders();

    // 1. Call server API with token
    fetch(`/api/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: authHeaders,
    }).catch(() => {});

    // 2. Also register with /api/deleted-ids store on server to prevent resurrection
    fetch('/api/deleted-ids', {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'users', id: userId }),
    }).catch(() => {});

    // 3. Save filtered array & delete from Supabase
    if (isSupabaseConfigured()) {
      deleteUserFromSupabase(userId).catch(() => {});
    }
    saveToCloud("users", filtered).catch(() => {});

    return true;
  } catch {
    return false;
  }
}

export async function saveSingleUserToServer(user: User): Promise<boolean> {
  try {
    const current = getSavedUsers();
    const idx = current.findIndex((u) => u.id === user.id || (user.phone && u.phone === user.phone));
    let updated: User[];
    if (idx >= 0) {
      updated = current.map((u, i) => (i === idx ? { ...u, ...user } : u));
    } else {
      updated = [...current, user];
    }
    const activeUser = getCurrentUser();
    setSecureCache(STORAGE_KEYS.USERS, sanitizeUsersForClientCache(updated, activeUser || user));

    const apiHeaders = await getClientAuthHeaders({ 'Content-Type': 'application/json' });

    // 1. Server API
    fetch('/api/users/save-single', {
      method: 'POST',
      headers: apiHeaders,
      body: JSON.stringify({ user }),
    }).catch(() => {});

    // 2. Supabase sync (when configured)
    if (isSupabaseConfigured()) {
      saveSingleUserToSupabase(user).catch(() => {});
    }

    // 3. Update users list ONLY if Admin or Teacher
    const effectiveRole = activeUser?.role || user.role;
    if (effectiveRole === 'admin' || effectiveRole === 'teacher') {
      saveToCloud('users', updated).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

export function getSavedCompetitions(): Competition[] {
  try {
    const cached = getSecureCache<Competition[]>(STORAGE_KEYS.COMPETITIONS);
    if (Array.isArray(cached.data)) return cached.data;
  } catch (e) {}
  return INITIAL_COMPETITIONS;
}

export function saveCompetitions(competitions: Competition[]) {
  setSecureCache(STORAGE_KEYS.COMPETITIONS, competitions);
  saveToCloud("competitions", competitions);
}

export function getSavedAccessCodes(): CourseAccessCode[] {
  try {
    const activeUser = getCurrentUser();
    if (activeUser && activeUser.role !== 'admin' && activeUser.role !== 'teacher') {
      return [];
    }
    const cached = getSecureCache<CourseAccessCode[]>(STORAGE_KEYS.ACCESS_CODES);
    if (Array.isArray(cached.data)) return cached.data;
  } catch (e) {}
  return INITIAL_ACCESS_CODES;
}

export function saveAccessCodes(codes: CourseAccessCode[]) {
  const activeUser = getCurrentUser();
  if (!activeUser || activeUser.role === 'admin' || activeUser.role === 'teacher') {
    setSecureCache(STORAGE_KEYS.ACCESS_CODES, codes);
  }
  saveToCloud("accessCodes", codes);
  saveToCloud("access_codes", codes);
  (async () => {
    try {
      const headers = await getClientAuthHeaders({ 'Content-Type': 'application/json' });
      await fetch('/api/access-codes/save', {
        method: 'POST',
        headers,
        body: JSON.stringify({ codes }),
      });
    } catch {}
  })();
}

export async function fetchAccessCodesFromServer(): Promise<CourseAccessCode[]> {
  try {
    const activeUser = getCurrentUser();
    const isPriv = activeUser?.role === 'admin' || activeUser?.role === 'teacher';
    const headers = await getClientAuthHeaders();
    const [serverRes, cloudData] = await Promise.all([
      isPriv ? fetch('/api/access-codes', { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null) : Promise.resolve(null),
      isPriv ? loadFromCloud('accessCodes', false).catch(() => null) : Promise.resolve(null),
    ]);
    const map = new Map<string, CourseAccessCode>();
    const local = getSavedAccessCodes();
    local.forEach((c) => {
      if (c?.code) map.set(c.code.toUpperCase(), c);
    });
    if (Array.isArray(cloudData)) {
      cloudData.forEach((c: CourseAccessCode) => {
        if (c?.code) {
          const existing = map.get(c.code.toUpperCase());
          map.set(c.code.toUpperCase(), existing?.isUsed ? existing : c);
        }
      });
    }
    if (serverRes && Array.isArray(serverRes.codes)) {
      serverRes.codes.forEach((c: CourseAccessCode) => {
        if (c?.code) {
          const existing = map.get(c.code.toUpperCase());
          map.set(c.code.toUpperCase(), existing?.isUsed ? existing : c);
        }
      });
    }
    const merged = Array.from(map.values());
    if (merged.length > 0) {
      setSecureCache(STORAGE_KEYS.ACCESS_CODES, merged);
    }
    return merged;
  } catch {
    return getSavedAccessCodes();
  }
}

export function getSavedWalletCodes(): WalletRechargeCode[] {
  try {
    const cached = getSecureCache<WalletRechargeCode[]>(STORAGE_KEYS.WALLET_CODES);
    if (Array.isArray(cached.data)) return cached.data;
  } catch (e) {}
  return [];
}

export function saveWalletCodes(codes: WalletRechargeCode[]) {
  setSecureCache(STORAGE_KEYS.WALLET_CODES, codes);
  saveToCloud("wallet_codes", codes);
  (async () => {
    try {
      const headers = await getClientAuthHeaders({ 'Content-Type': 'application/json' });
      await fetch('/api/wallet/codes/save', {
        method: 'POST',
        headers,
        body: JSON.stringify({ codes }),
      });
    } catch {}
  })();
}

export async function fetchWalletCodesFromServer(): Promise<WalletRechargeCode[]> {
  try {
    const activeUser = getCurrentUser();
    const isPriv = activeUser?.role === 'admin' || activeUser?.role === 'teacher';
    const headers = await getClientAuthHeaders();
    const [serverRes, cloudData] = await Promise.all([
      isPriv ? fetch('/api/wallet/codes', { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null) : Promise.resolve(null),
      isPriv ? loadFromCloud('wallet_codes', false).catch(() => null) : Promise.resolve(null),
    ]);
    const map = new Map<string, WalletRechargeCode>();
    const local = getSavedWalletCodes();
    local.forEach((c) => {
      if (c?.code) map.set(c.code.toUpperCase(), c);
    });
    if (Array.isArray(cloudData)) {
      cloudData.forEach((c: WalletRechargeCode) => {
        if (c?.code) {
          const existing = map.get(c.code.toUpperCase());
          map.set(c.code.toUpperCase(), existing?.isUsed ? existing : c);
        }
      });
    }
    if (serverRes && Array.isArray(serverRes.codes)) {
      serverRes.codes.forEach((c: WalletRechargeCode) => {
        if (c?.code) {
          const existing = map.get(c.code.toUpperCase());
          map.set(c.code.toUpperCase(), existing?.isUsed ? existing : c);
        }
      });
    }
    const merged = Array.from(map.values());
    if (merged.length > 0) {
      setSecureCache(STORAGE_KEYS.WALLET_CODES, merged);
    }
    return merged;
  } catch {
    return getSavedWalletCodes();
  }
}

export async function redeemStudentWalletCode(
  rawCode: string,
  student: User
): Promise<{
  success: boolean;
  amount?: number;
  newBalance?: number;
  updatedUser?: User;
  message?: string;
  error?: string;
}> {
  const cleanCode = String(rawCode || '').trim().toUpperCase();
  if (!cleanCode) {
    return { success: false, error: 'يرجى إدخال كود شحن المحفظة.' };
  }
  if (!student || !student.id) {
    return { success: false, error: 'يرجى تسجيل الدخول بحساب الطالب أولاً.' };
  }

  // 1. Try server endpoint first
  try {
    const res = await fetch('/api/wallet/redeem', {
      method: 'POST',
      headers: await getClientAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        code: cleanCode,
        studentId: student.id,
        studentName: student.name,
        studentPhone: student.phone,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.success) {
      const addedAmount = Number(data.amount) || 0;
      const currentBal = Number(student.walletBalance) || 0;
      const newBalance = typeof data.newBalance === 'number' ? data.newBalance : currentBal + addedAmount;
      const tx: WalletTransaction = data.transaction || {
        id: `wtx_${Date.now()}`,
        type: 'recharge_code',
        amount: addedAmount,
        balanceAfter: newBalance,
        description: `شحن المحفظة بكود شحن (${cleanCode})`,
        codeUsed: cleanCode,
        createdAt: new Date().toLocaleDateString('ar-EG', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      const updatedUser: User = {
        ...student,
        walletBalance: newBalance,
        walletTransactions: [tx, ...(student.walletTransactions || [])].slice(0, 50),
      };

      // Update local wallet codes cache if present
      const localCodes = getSavedWalletCodes();
      if (localCodes.some((c) => c.code.toUpperCase() === cleanCode)) {
        const nextCodes = localCodes.map((c) =>
          c.code.toUpperCase() === cleanCode
            ? {
                ...c,
                isUsed: true,
                usedByStudentId: student.id,
                usedByStudentName: student.name,
                usedByStudentPhone: student.phone,
                usedAt: tx.createdAt,
              }
            : c
        );
        setSecureCache(STORAGE_KEYS.WALLET_CODES, nextCodes);
      }

      saveCurrentUser(updatedUser);
      await saveSingleUserToServer(updatedUser);

      return {
        success: true,
        amount: addedAmount,
        newBalance,
        updatedUser,
        message: data.message || `تم شحن محفظتك بمبلغ ${addedAmount} ج.م بنجاح! 🎉`,
      };
    }

    // If server returned a definitive "already used" error, return it immediately
    if (data.error && data.error.includes('مسبقاً')) {
      return { success: false, error: data.error };
    }
  } catch {}

  // 1b. If Supabase is configured, invoke atomic SECURITY DEFINER RPC (works identically on static sozan.pages.dev!)
  if (isSupabaseConfigured()) {
    try {
      const sbRes = await redeemWalletCodeViaSupabase(cleanCode);
      if (sbRes) {
        if (!sbRes.success) {
          return { success: false, error: sbRes.error || 'تعذر شحن الكود.' };
        }
        const addedAmount = Number(sbRes.amount) || 0;
        const newBalance = typeof sbRes.newBalance === 'number' ? sbRes.newBalance : (Number(student.walletBalance) || 0) + addedAmount;
        const tx: WalletTransaction = {
          id: `wtx_${Date.now()}`,
          type: 'recharge_code',
          amount: addedAmount,
          balanceAfter: newBalance,
          description: `شحن المحفظة بكود شحن (${cleanCode})`,
          codeUsed: cleanCode,
          createdAt: new Date().toLocaleDateString('ar-EG', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
        };
        const updatedUser: User = {
          ...student,
          walletBalance: newBalance,
          walletTransactions: [tx, ...(student.walletTransactions || [])].slice(0, 50),
        };
        saveCurrentUser(updatedUser);
        return {
          success: true,
          amount: addedAmount,
          newBalance,
          updatedUser,
          message: `تم شحن محفظتك بمبلغ ${addedAmount} ج.م بنجاح! 🎉`,
        };
      }
    } catch {}
  }

  // 2. Fallback: Check local / Cloud wallet_codes directly
  const allCodes = await fetchWalletCodesFromServer();
  const targetIdx = allCodes.findIndex((c) => String(c.code || '').trim().toUpperCase() === cleanCode);
  if (targetIdx === -1) {
    return { success: false, error: 'كود الشحن غير صحيح. تأكد من كتابة الكود كما استلمته من الإدارة.' };
  }
  const targetCode = allCodes[targetIdx];
  if (targetCode.isUsed) {
    return { success: false, error: 'هذا الكود تم استخدامه مسبقاً ولا يمكن شحنه مرة أخرى.' };
  }

  const addedAmount = Number(targetCode.amount) || 0;
  const nowFormatted = new Date().toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const updatedCodes = allCodes.map((c, idx) =>
    idx === targetIdx
      ? {
          ...c,
          isUsed: true,
          usedByStudentId: student.id,
          usedByStudentName: student.name,
          usedByStudentPhone: student.phone,
          usedAt: nowFormatted,
        }
      : c
  );
  saveWalletCodes(updatedCodes);

  const currentBal = Number(student.walletBalance) || 0;
  const newBalance = currentBal + addedAmount;
  const tx: WalletTransaction = {
    id: `wtx_${Date.now()}`,
    type: 'recharge_code',
    amount: addedAmount,
    balanceAfter: newBalance,
    description: `شحن المحفظة بكود شحن (${cleanCode})`,
    codeUsed: cleanCode,
    createdAt: nowFormatted,
  };

  const updatedUser: User = {
    ...student,
    walletBalance: newBalance,
    walletTransactions: [tx, ...(student.walletTransactions || [])].slice(0, 50),
  };

  saveCurrentUser(updatedUser);
  await saveSingleUserToServer(updatedUser);

  return {
    success: true,
    amount: addedAmount,
    newBalance,
    updatedUser,
    message: `تم شحن محفظتك بمبلغ ${addedAmount} ج.م بنجاح! 🎉`,
  };
}

export function deduplicateSubmissions(submissions: StudentExamSubmission[]): StudentExamSubmission[] {
  if (!Array.isArray(submissions)) return [];
  const seenIds = new Set<string>();
  const result: StudentExamSubmission[] = [];

  for (const sub of submissions) {
    if (!sub) continue;
    const idKey = sub.submissionId || (sub as any).id || `${sub.examId || 'ex'}-${sub.studentId || 'st'}-${sub.submittedAt || ''}`;
    if (!seenIds.has(idKey)) {
      seenIds.add(idKey);
      result.push(sub);
    }
  }
  return result;
}

export function getSavedSubmissions(): StudentExamSubmission[] {
  try {
    const cached = getSecureCache<StudentExamSubmission[]>(STORAGE_KEYS.SUBMISSIONS);
    if (Array.isArray(cached.data)) return deduplicateSubmissions(cached.data);
  } catch (e) {}
  return deduplicateSubmissions(INITIAL_SUBMISSIONS);
}

export function saveSubmissions(submissions: StudentExamSubmission[]) {
  const deduped = deduplicateSubmissions(submissions);
  setSecureCache(STORAGE_KEYS.SUBMISSIONS, deduped);
  getClientAuthHeaders({ 'Content-Type': 'application/json' })
    .then((headers) =>
      fetch('/api/submissions/save', {
        method: 'POST',
        headers,
        body: JSON.stringify({ submissions: deduped.slice(0, 50) }),
      })
    )
    .catch(() => {});
  saveToCloud("submissions", deduped);
}

export function getSavedNotifications(): PlatformNotification[] {
  try {
    const deletedIds = getDeletedNotificationIds();
    const cached = getSecureCache<PlatformNotification[]>(STORAGE_KEYS.NOTIFICATIONS);
    if (Array.isArray(cached.data)) {
      return cached.data.filter((n) => n && n.id && !deletedIds.includes(n.id));
    }
  } catch (e) {}
  const deletedIds = getDeletedNotificationIds();
  return INITIAL_NOTIFICATIONS.filter((n) => !deletedIds.includes(n.id));
}

export function saveNotifications(notifications: PlatformNotification[]) {
  const deletedIds = getDeletedNotificationIds();
  const cleaned = (notifications || []).filter((n) => n && n.id && !deletedIds.includes(n.id));
  setSecureCache(STORAGE_KEYS.NOTIFICATIONS, cleaned);
  saveToCloud("notifications", cleaned);
  getClientAuthHeaders({ 'Content-Type': 'application/json' })
    .then((headers) =>
      fetch('/api/notifications', {
        method: 'POST',
        headers,
        body: JSON.stringify({ notifications: cleaned }),
      })
    )
    .catch(() => {});
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('al_motafalsifa_notifications_updated', { detail: cleaned }));
  }
}

export function getSavedUsers(): User[] {
  try {
    const cached = getSecureCache<User[]>(STORAGE_KEYS.USERS);
    if (Array.isArray(cached.data) && cached.data.length > 0) {
      const filtered = cached.data.filter((u: any) => !isDemoOrDeletedUser(u));
      if (filtered.length > 0) return filtered;
    }
  } catch (e) {}
  return INITIAL_STUDENTS;
}

export function saveUsers(users: User[]) {
  const cleaned = users.filter((u) => !isDemoOrDeletedUser(u));
  const activeUser = getCurrentUser();
  const isStaff = activeUser && (activeUser.role === 'admin' || activeUser.role === 'teacher' || activeUser.email?.toLowerCase() === 'almtflsft@gmail.com');

  setSecureCache(STORAGE_KEYS.USERS, sanitizeUsersForClientCache(cleaned, activeUser));

  if (!isStaff) {
    // Students only update local cache and call saveSingleUserToServer instead of full staff array
    return;
  }

  // 1. Save to Cloud (Supabase)
  saveToCloud("users", cleaned).catch((err) => {
    console.warn("Client Cloud users save notice:", err);
  });

  // 2. Sync to server backend /api/users/save for staff
  (async () => {
    try {
      const headers = await getClientAuthHeaders({ 'Content-Type': 'application/json' });
      await fetch('/api/users/save', {
        method: 'POST',
        headers,
        body: JSON.stringify({ users: cleaned }),
      });
    } catch (e) {
      console.warn("Server API users save notice:", e);
    }
  })();
}

export function getCurrentUser(): User | null {
  try {
    const rawLocal = localStorage.getItem('al_motafalsifa_current_user');
    if (rawLocal) {
      try {
        const parsed = JSON.parse(rawLocal);
        if (parsed && parsed.id && !isDemoOrDeletedUser(parsed)) {
          return parsed;
        }
      } catch {}
    }
    const cached = getSecureCache<User>(STORAGE_KEYS.CURRENT_USER);
    if (cached.data && cached.data.id && !isDemoOrDeletedUser(cached.data)) {
      return cached.data;
    }
  } catch (e) {}
  return null;
}

export function saveCurrentUser(user: User | null) {
  try {
    if (!user || !user.id || isDemoOrDeletedUser(user)) {
      removeSecureCache(STORAGE_KEYS.CURRENT_USER);
      localStorage.removeItem('al_motafalsifa_current_user');
    } else {
      const safeUser = { ...user };
      delete (safeUser as any).password;
      setSecureCache(STORAGE_KEYS.CURRENT_USER, safeUser);
      localStorage.setItem('al_motafalsifa_current_user', JSON.stringify(safeUser));
    }
  } catch (e) {}
}


// === STUDENT ENROLLED COURSES PERSISTENCE (AES-256 Encrypted) ===

export function getStudentEnrolledCourses(studentId?: string): string[] {
  if (!studentId) return [];
  try {
    const cached = getSecureCache<string[]>(`al_motafalsifa_enrolled_courses_${studentId}`);
    if (Array.isArray(cached.data)) {
      return cached.data.filter(Boolean);
    }
  } catch (e) {}
  return [];
}

export function saveStudentEnrolledCourses(studentId: string, courseIds: string[]) {
  if (!studentId) return;
  try {
    const uniqueList = Array.from(new Set(courseIds.filter(Boolean)));
    setSecureCache(`al_motafalsifa_enrolled_courses_${studentId}`, uniqueList);
  } catch (e) {}
}

export function saveStudentEnrolledCourse(studentId: string, courseId: string) {
  if (!studentId || !courseId) return;
  const current = getStudentEnrolledCourses(studentId);
  if (!current.includes(courseId)) {
    saveStudentEnrolledCourses(studentId, [...current, courseId]);
  }
}

export function removeStudentEnrolledCourse(studentId: string, courseId: string) {
  if (!studentId || !courseId) return;
  const current = getStudentEnrolledCourses(studentId);
  const updated = current.filter((id) => id !== courseId);
  saveStudentEnrolledCourses(studentId, updated);
}

// === PUSH ALL & PULL ALL UTILITIES ===

export async function forcePushAllToCloud() {
  const currentCourses = getSavedCourses();
  const currentUsers = getSavedUsers();
  const currentCompetitions = getSavedCompetitions();
  const currentSettings = getSavedPlatformSettings();
  const currentCodes = getSavedAccessCodes();
  const currentSubmissions = getSavedSubmissions();
  const currentNotifications = getSavedNotifications();

  console.log("🚀 جاري رفع كافة البيانات المحدثة إلى سحابة Supabase...");
  notifyCloudStatus('connecting');

  const results = await Promise.all([
    saveToCloud("courses", currentCourses),
    saveToCloud("users", currentUsers),
    saveToCloud("competitions", currentCompetitions),
    saveToCloud("settings", currentSettings),
    saveToCloud("accessCodes", currentCodes),
    saveToCloud("submissions", currentSubmissions),
    saveToCloud("notifications", currentNotifications),
  ]);

  const allSuccess = results.every(Boolean);
  if (allSuccess) {
    notifyCloudStatus('connected', null);
    console.log("✅ تم رفع وحفظ كل البيانات بنجاح في سحابة Supabase!");
  }
  return allSuccess;
}

// === ASYNC LOAD FROM SUPABASE CLOUD WITH DEMO DATA FILTERING ===

export async function loadAllFromCloud() {
  const supabaseActive = isSupabaseConfigured();

  // Run fast server fetch and Cloud DB fetch in PARALLEL
  let serverCourses: Course[] = [];
  let serverExams: CourseExam[] = [];
  let serverUsers: User[] = [];
  let serverSettings: PlatformSettings | null = null;

  let fbCourses: any = null;
  let fbUsers: any = null;
  let fbCompetitions: any = null;
  let fbSettings: any = null;
  let fbCodes: any = null;
  let fbSubmissions: any = null;
  let fbNotifications: any = null;
  let fbExams: any = null;

  try {
    const authHeaders = await getClientAuthHeaders();
    const serverFetchPromise = supabaseActive
      ? Promise.resolve(null)
      : Promise.race([
          fetch('/api/platform-data', { headers: authHeaders })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 3500)),
        ]);

    const fbAllPromise = Promise.race([
      Promise.all([
        loadFromCloud("courses"),
        loadFromCloud("users"),
        loadFromCloud("competitions"),
        loadFromCloud("settings"),
        loadFromCloud("accessCodes"),
        loadFromCloud("submissions"),
        loadFromCloud("notifications"),
        loadFromCloud("exams"),
        loadFromCloud("deleted_ids"),
      ]).catch(() => null),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 5500)),
    ]);

    const [sData, fbResults] = await Promise.all([serverFetchPromise, fbAllPromise]);

    if (sData) {
      if (Array.isArray(sData.courses) && sData.courses.length > 0) serverCourses = sData.courses;
      if (Array.isArray(sData.exams) && sData.exams.length > 0) serverExams = sData.exams;
      if (Array.isArray(sData.users) && sData.users.length > 0) serverUsers = sData.users;
      if (sData.settings && sData.settings.platformName) serverSettings = sData.settings;
    }

    if (Array.isArray(fbResults)) {
      const fbDeleted = fbResults[8];
      if (fbDeleted && typeof fbDeleted === 'object') {
        syncDeletedIds(
          fbDeleted.courses,
          fbDeleted.users,
          fbDeleted.exams,
          fbDeleted.notifications,
          fbDeleted.coupons,
          fbDeleted.videos
        );
      }
      [fbCourses, fbUsers, fbCompetitions, fbSettings, fbCodes, fbSubmissions, fbNotifications, fbExams] = fbResults;
    }
  } catch {}

  if (!supabaseActive && serverCourses.length === 0) {
    try {
      const authHeaders = await getClientAuthHeaders();
      const scRes = await fetch('/api/courses', { headers: authHeaders }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (scRes && Array.isArray(scRes.courses)) serverCourses = scRes.courses;
    } catch {}
  }
  if (!supabaseActive && serverExams.length === 0) {
    try {
      const authHeaders = await getClientAuthHeaders();
      const seRes = await fetch('/api/exams', { headers: authHeaders }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (seRes && Array.isArray(seRes.exams)) serverExams = seRes.exams;
    } catch {}
  }

  const deletedCourseIds = getDeletedCourseIds();
  const rawFbCourses = (Array.isArray(fbCourses) ? fbCourses : []).filter((c) => c && c.id && !deletedCourseIds.includes(c.id));

  const localCourses = getSavedCourses().filter((c) => !deletedCourseIds.includes(c.id));
  const validServerCourses = (Array.isArray(serverCourses) ? serverCourses : []).filter((c) => c && c.id && !deletedCourseIds.includes(c.id));
  const mergedLocalServer = localCourses.length > 0 ? mergeCourses(validServerCourses, localCourses) : validServerCourses;

  let finalCourses: Course[] = [];
  if (supabaseActive && Array.isArray(fbCourses)) {
    if (rawFbCourses.length === 0 && mergedLocalServer.length > 0) {
      finalCourses = mergedLocalServer;
      saveToCloud("courses", finalCourses).catch(() => {});
    } else {
      finalCourses = rawFbCourses.length > 0 && mergedLocalServer.length > 0
        ? mergeCourses(rawFbCourses, mergedLocalServer)
        : (rawFbCourses.length > 0 ? rawFbCourses : mergedLocalServer);
    }
  } else {
    const serverAndCloudCourses =
      rawFbCourses.length > 0
        ? mergeCourses(mergedLocalServer, rawFbCourses)
        : mergedLocalServer;
    finalCourses = serverAndCloudCourses;

    if (!supabaseActive && finalCourses.length > rawFbCourses.length && finalCourses.length > 0) {
      saveToCloud("courses", finalCourses).catch(() => {});
      syncCoursesToServer(finalCourses).catch(() => {});
    }
  }

  // Merge standalone exams (from Cloud 'exams' and server '/api/exams')
  const allStandaloneExams: CourseExam[] = [];
  if (Array.isArray(fbExams)) allStandaloneExams.push(...fbExams);
  if (!supabaseActive && Array.isArray(serverExams)) allStandaloneExams.push(...serverExams);
  if (!supabaseActive) {
    allStandaloneExams.push(...getSavedExams());
  }

  if (allStandaloneExams.length > 0 && finalCourses.length > 0) {
    const deletedExamIds = getDeletedExamIds();
    const examMap = new Map<string, CourseExam>();
    allStandaloneExams.forEach((e) => {
      if (e?.id && !deletedExamIds.includes(e.id) && !examMap.has(e.id)) {
        examMap.set(e.id, e);
      }
    });

    finalCourses = finalCourses.map((course) => {
      const courseExams = (course.exams || []).filter((e) => e && e.id && !deletedExamIds.includes(e.id));
      const updatedExams = courseExams.map((ce) => {
        const se = examMap.get(ce.id);
        if (se && (se.questions?.length || 0) > (ce.questions?.length || 0)) {
          return { ...ce, ...se };
        }
        return ce;
      });

      const updatedLessons = (course.lessons || []).map((l) => {
        const lExams = (l.exams || []).filter((e) => e && e.id && !deletedExamIds.includes(e.id));
        const updatedLExams = lExams.map((le) => {
          const se = examMap.get(le.id);
          if (se && (se.questions?.length || 0) > (le.questions?.length || 0)) {
            return { ...le, ...se };
          }
          return le;
        });
        return { ...l, exams: updatedLExams };
      });

      return {
        ...course,
        exams: updatedExams,
        lessons: updatedLessons,
      };
    });
  }

  const activeUser = getCurrentUser();
  const isPrivileged = activeUser?.role === 'admin' || activeUser?.role === 'teacher';

  // Persist the consolidated state to AES-encrypted local storage (authoritatively clearing deleted courses when Supabase returns [])
  if (supabaseActive && Array.isArray(fbCourses)) {
    setSecureCache(STORAGE_KEYS.COURSES, sanitizeCoursesForClientCache(finalCourses, activeUser?.role));
  } else if (finalCourses.length > 0) {
    setSecureCache(STORAGE_KEYS.COURSES, sanitizeCoursesForClientCache(finalCourses, activeUser?.role));
  }

  // Load users
  let finalUsers: User[] = [];
  try {
    const currentDeletedUserIds = getDeletedUserIds();
    if (supabaseActive && Array.isArray(fbUsers)) {
      finalUsers = fbUsers.filter((u: any) => u && u.id && !isDemoOrDeletedUser(u) && !currentDeletedUserIds.includes(u.id));
    } else {
      const userMap = new Map<string, User>();
      if (serverUsers.length > 0) {
        serverUsers.forEach((u) => {
          if (u?.id && !userMap.has(u.id) && !isDemoOrDeletedUser(u)) {
            userMap.set(u.id, u);
          }
        });
      }
      if (isPrivileged && serverUsers.length === 0) {
        try {
          const headers = await getClientAuthHeaders();
          const serverUsersRes = await fetch('/api/users', { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
          if (serverUsersRes && Array.isArray(serverUsersRes.users)) {
            serverUsersRes.users.forEach((u: any) => {
              if (u?.id && !isDemoOrDeletedUser(u)) {
                if (!userMap.has(u.id)) {
                  userMap.set(u.id, u);
                } else {
                  const existing = userMap.get(u.id)!;
                  userMap.set(u.id, { ...existing, ...u });
                }
              }
            });
          }
        } catch {}
      }

      getSavedUsers().forEach((u) => {
        if (u?.id && !isDemoOrDeletedUser(u)) {
          if (!userMap.has(u.id)) {
            userMap.set(u.id, u);
          }
        }
      });

      finalUsers = Array.from(userMap.values()).filter((u) => u && u.id && !currentDeletedUserIds.includes(u.id));
    }
  } catch (err) {
    console.warn('Error aggregating users in loadAllFromCloud:', err);
    finalUsers = getSavedUsers();
  }

  const finalCompetitions = fbCompetitions || getSavedCompetitions();
  const finalSettings = fbSettings || serverSettings || getSavedPlatformSettings();
  const finalCodes = isPrivileged ? (fbCodes || getSavedAccessCodes()) : [];
  const finalSubmissions = deduplicateSubmissions(fbSubmissions || getSavedSubmissions());
  const deletedNotifIds = getDeletedNotificationIds();
  const rawNotifs = Array.isArray(fbNotifications) ? fbNotifications : getSavedNotifications();
  const finalNotifications = (rawNotifs || []).filter((n: any) => n && n.id && !deletedNotifIds.includes(n.id));

  try {
    setSecureCache(STORAGE_KEYS.COURSES, sanitizeCoursesForClientCache(finalCourses, activeUser?.role));
    setSecureCache(STORAGE_KEYS.USERS, sanitizeUsersForClientCache(finalUsers, activeUser));
    if (fbCompetitions) setSecureCache(STORAGE_KEYS.COMPETITIONS, fbCompetitions);
    if (fbSettings) setSecureCache(STORAGE_KEYS.PLATFORM_SETTINGS, fbSettings);
    if (isPrivileged && fbCodes) setSecureCache(STORAGE_KEYS.ACCESS_CODES, fbCodes);
    if (fbSubmissions) setSecureCache(STORAGE_KEYS.SUBMISSIONS, fbSubmissions);
    setSecureCache(STORAGE_KEYS.NOTIFICATIONS, finalNotifications);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('al_motafalsifa_notifications_updated', { detail: finalNotifications }));
    }
  } catch (e) {}

  return {
    courses: finalCourses,
    users: finalUsers,
    competitions: finalCompetitions,
    settings: finalSettings,
    accessCodes: finalCodes,
    submissions: finalSubmissions,
    notifications: finalNotifications,
  };
}

export function subscribeToCloudRealtime(callbacks: {
  onCourses?: (courses: Course[]) => void;
  onUsers?: (users: User[]) => void;
  onCompetitions?: (competitions: Competition[]) => void;
  onSettings?: (settings: PlatformSettings) => void;
  onNotifications?: (notifications: PlatformNotification[]) => void;
}) {
  const unsubs: (() => void)[] = [];

  if (isSupabaseConfigured()) {
    const sbUnsub = subscribeToSupabaseRealtime({
      onCoursesUpdated: async () => {
        if (!callbacks.onCourses) return;
        const fresh = await loadCoursesFromSupabase();
        if (Array.isArray(fresh)) {
          const deletedIds = getDeletedCourseIds();
          const cleaned = fresh.filter((c) => c?.id && !deletedIds.includes(c.id));
          const activeUser = getCurrentUser();
          setSecureCache(STORAGE_KEYS.COURSES, sanitizeCoursesForClientCache(cleaned, activeUser?.role));
          callbacks.onCourses(cleaned);
          notifyCloudStatus('connected', null);
        }
      },
      onUsersUpdated: async () => {
        if (!callbacks.onUsers) return;
        const activeUser = getCurrentUser();
        const isPriv = activeUser?.role === 'admin' || activeUser?.role === 'teacher';
        const fresh = await loadUsersFromSupabase(isPriv, activeUser?.id);
        if (Array.isArray(fresh) && fresh.length > 0) {
          const deletedIds = getDeletedUserIds();
          const cleaned = fresh.filter((u) => u?.id && !deletedIds.includes(u.id) && !isDemoOrDeletedUser(u));
          setSecureCache(STORAGE_KEYS.USERS, sanitizeUsersForClientCache(cleaned, activeUser));
          callbacks.onUsers(cleaned);
          notifyCloudStatus('connected', null);
        }
      },
      onSettingsUpdated: (settings) => {
        setSecureCache(STORAGE_KEYS.PLATFORM_SETTINGS, settings);
        callbacks.onSettings?.(settings);
      },
      onNotificationsUpdated: (notifications) => {
        const deletedNotifIds = getDeletedNotificationIds();
        const cleanNotifs = (notifications || []).filter((n) => n?.id && !deletedNotifIds.includes(n.id));
        setSecureCache(STORAGE_KEYS.NOTIFICATIONS, cleanNotifs);
        callbacks.onNotifications?.(cleanNotifs);
      },
      onDeletedIdsUpdated: async (deleted) => {
        syncDeletedIds(deleted.courses, deleted.users, deleted.exams, deleted.notifications, deleted.coupons, deleted.videos);
        if (callbacks.onCourses && Array.isArray(deleted.courses)) {
          const remaining = getSavedCourses().filter((c) => !deleted.courses!.includes(c.id));
          const activeUser = getCurrentUser();
          setSecureCache(STORAGE_KEYS.COURSES, sanitizeCoursesForClientCache(remaining, activeUser?.role));
          callbacks.onCourses(remaining);
        }
        if (callbacks.onUsers && Array.isArray(deleted.users)) {
          const remaining = getSavedUsers().filter((u) => !deleted.users!.includes(u.id));
          setSecureCache(STORAGE_KEYS.USERS, sanitizeUsersForClientCache(remaining, getCurrentUser()));
          callbacks.onUsers(remaining);
        }
      },
    });
    unsubs.push(sbUnsub);
  }

  return () => {
    unsubs.forEach((u) => u());
  };
}

export function clearLocalCache() {
  try {
    Object.values(STORAGE_KEYS).forEach((k) => {
      if (k !== STORAGE_KEYS.CURRENT_USER) {
        removeSecureCache(k);
      }
    });
    console.log("🧹 تم مسح الكاش المحلي بنجاح.");
  } catch (e) {}
}

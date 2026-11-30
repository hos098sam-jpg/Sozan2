/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, 
  CheckCircle2, 
  ArrowLeft, 
  Zap, 
  BookOpen, 
  GraduationCap,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Smartphone,
  Trophy,
  Layers,
  MessageCircle,
  ExternalLink,
  Globe,
  AlertCircle,
  RefreshCw,
  Cloud,
  Check,
  CheckCircle,
  Clock,
  X
} from 'lucide-react';
import {
  AppView,
  User,
  Course,
  Competition,
  PlatformSettings
} from './types';
import { Navbar } from './components/Navbar';
import { AnimatedSidebar } from './components/AnimatedSidebar';
import { TikTokIcon } from './components/TikTokIcon';
import { LandingHome } from './components/LandingHome';
import { CoursesView } from './components/CoursesView';
import { CourseDetailView } from './components/CourseDetailView';
import { AdminDashboard } from './components/AdminDashboard';
import { ParentPortalView } from './components/ParentPortalView';
import { AuthModal } from './components/AuthModal';
import { ForumView } from './components/ForumView';
import { NotificationsView } from './components/NotificationsView';
import { MyCoursesView } from './components/MyCoursesView';
import { MyAccountView } from './components/MyAccountView';
import { StudentDashboard } from './components/StudentDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';
import { TeacherPermissionsDashboard } from './components/TeacherPermissionsDashboard';
import { TeacherShowcaseView } from './components/TeacherShowcaseView';
import { LoginPage } from './components/LoginPage';
import { SignupPage } from './components/SignupPage';
import { TeacherAddCoursePage } from './components/TeacherAddCoursePage';
import { TeacherStudentsPage } from './components/TeacherStudentsPage';
import { TeacherStudentProgressPage } from './components/TeacherStudentProgressPage';
import { TeacherEssayGradingPage } from './components/TeacherEssayGradingPage';
import { AndroidInstallModal } from './components/AndroidInstallModal';
import { FlutterMobileAppPreviewModal } from './components/FlutterMobileAppPreviewModal';
import { StudentReviewStatus } from './components/StudentReviewStatus';
import { PrivacyTermsModal } from './components/PrivacyTermsModal';
import { FloatingSupportChat } from './components/FloatingSupportChat';
import { AssistantWorkspaceView } from './components/AssistantWorkspaceView';
import { ThemeCustomizerModal } from './components/ThemeCustomizerModal';
import { DeveloperFrameModal } from './components/DeveloperFrameModal';
import {
  applyPlatformThemeColors,
  resetPlatformThemeColors,
  loadSavedThemeColors,
  isLightHex,
  PlatformThemeConfig,
} from './utils/themeEngine';
import { getDeviceInfoPayload, getStableBrowserFingerprint } from './utils/deviceFingerprint';
import { clearServerAuthToken, getClientAuthHeaders, getSessionToken, saveSessionToken } from './utils/authToken';
import { connectRealtimeSessionWatcher, installSessionFetchInterceptor } from './utils/sessionGuard';
import {
  getSavedPlatformSettings,
  savePlatformSettings,
  getSavedCourses,
  saveCourses,
  mergeCourses,
  getSavedCompetitions,
  saveCompetitions,
  getSavedUsers,
  saveUsers,
  mergeUsers,
  addDeletedUserId,
  saveSingleUserToServer,
  getCurrentUser,
  saveCurrentUser,
  getStudentEnrolledCourses,
  saveStudentEnrolledCourses,
  saveStudentEnrolledCourse,
  loadAllFromFirebase,
  subscribeToFirebaseRealtime,
  getSavedNotifications,
  getCloudSyncStatus,
  forcePushAllToFirebase,
  deleteCourseFromServer,
  deleteUserFromServer,
  syncDeletedIds,
  getDeletedNotificationIds,
  saveNotifications,
  CloudSyncState
} from './data/initialData';
import { playNotificationSound } from './utils/notifications';
import { subscribeToAuthChanges, fetchUserProfile, logoutUser, deleteUserFromFirestore, getPendingSignupProfile, db, auth } from './auth';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { Lock, ArrowRight } from 'lucide-react';
import {
  parsePathnameToRoute,
  buildPathFromState,
  matchesUrlId,
  CourseMediaRouteParams,
} from './utils/urlRouter';
import { isSupabaseConfigured } from './lib/supabase';
import { loadCoursesFromSupabase, supabaseSignOut } from './lib/supabaseSync';

/**
 * Determine the user's primary/main control dashboard according to their role.
 * Ensures the destination is never rigidly confined to a single view.
 */
export const getMainDashboardView = (user: User | null): AppView => {
  if (!user) return 'home';
  if (user.role === 'admin' || user.email === 'hos098sam@gmail.com' || user.email === 'ho1029ssam@gmail.com') return 'admin';
  if (user.role === 'assistant' || user.isAssistant || Boolean(user.assistantSpecialty)) return 'assistant_workspace';
  if (user.role === 'teacher') return 'teacher_dashboard';
  if (user.role === 'parent') return 'parent_portal';
  if (user.role === 'student') return 'student_dashboard';
  return 'courses';
};

/**
 * Ensure administrative supervisor privileges for the platform owner
 * and guarantee all enrolled course IDs are preserved across local and remote states.
 */
export const ensureUserPrivileges = (u: User): User => {
  if (!u) return u;
  const localEnrolled = u.id ? getStudentEnrolledCourses(u.id) : [];
  const remoteEnrolled = Array.isArray(u.enrolledCourseIds) ? u.enrolledCourseIds : [];
  const mergedEnrolled = Array.from(new Set([...remoteEnrolled, ...localEnrolled]));

  if (mergedEnrolled.length > 0 && u.id) {
    saveStudentEnrolledCourses(u.id, mergedEnrolled);
  }

  const combinedPartsName = [u.firstName, u.secondName, u.thirdName, u.lastName]
    .map((p) => (p || '').trim())
    .filter(Boolean)
    .join(' ');

  const rawName = (u.name || '').trim();
  const isPlaceholderName =
    !rawName ||
    rawName === 'مستخدم منصة المتفلسفة' ||
    rawName === 'طالب منصة المتفلسفة' ||
    rawName === 'مستخدم المنصة';

  let resolvedPhone = (u.phone || '').trim();
  if (!resolvedPhone && u.email && u.email.endsWith('@al-motafalsifa.edu')) {
    resolvedPhone = u.email.split('@')[0];
  }

  const resolvedParentPhone = (u.parentPhone || u.fatherPhone || u.motherPhone || '').trim();

  const fallbackName =
    u.email === 'hos098sam@gmail.com' || u.email === 'ho1029ssam@gmail.com' || u.role === 'admin'
      ? 'إدارة المنصة'
      : u.role === 'parent'
      ? 'ولي أمر'
      : combinedPartsName
      ? combinedPartsName
      : resolvedPhone
      ? `طالب (${resolvedPhone})`
      : 'مستخدم منصة المتفلسفة';

  const resolvedName = !isPlaceholderName ? rawName : fallbackName;

  const rawSchoolYear = (u.schoolYear || '').trim();
  const resolvedSchoolYear =
    rawSchoolYear && rawSchoolYear !== 'طالب منصة المتفلسفة' && rawSchoolYear !== 'طالب منصة المتفلسفة'
      ? rawSchoolYear
      : u.role === 'admin' || u.email === 'hos098sam@gmail.com' || u.email === 'ho1029ssam@gmail.com'
      ? 'إدارة المنصة'
      : (u.grade || 'الصف الأول الثانوي');

  const updatedUser: User = {
    ...u,
    name: resolvedName,
    phone: resolvedPhone || u.phone || '',
    parentPhone: resolvedParentPhone || u.parentPhone || '',
    schoolYear: resolvedSchoolYear,
    enrolledCourseIds: mergedEnrolled,
  };

  const lowerEmail = String(u.email || '').trim().toLowerCase();
  if (lowerEmail === 'hos098sam@gmail.com' || lowerEmail === 'ho1029ssam@gmail.com') {
    return {
      ...updatedUser,
      role: 'admin',
      status: 'active',
      name: updatedUser.name && updatedUser.name !== 'مستخدم منصة المتفلسفة' ? updatedUser.name : 'إدارة المنصة',
    };
  }
  if (lowerEmail === 'almtflsft@gmail.com') {
    return {
      ...updatedUser,
      role: 'teacher',
      status: 'active',
      name:
        updatedUser.name &&
        updatedUser.name !== 'مستخدم منصة المتفلسفة' &&
        !updatedUser.name.startsWith('طالب')
          ? updatedUser.name
          : 'أ/ سوزان كريم فهمي',
      subject: updatedUser.subject || 'الفلسفة والمنطق',
      schoolYear: updatedUser.schoolYear || 'الصف الأول الثانوي',
    };
  }
  return updatedUser;
};

const defaultSafePlatformSettings: PlatformSettings = {
  platformName: 'منصة المتفلسفة التعليمية',
  heroTitle: 'منصة المتفلسفة التعليمية 2027',
  heroSubtitle: 'المنصة الخاصة للأستاذة سوزان كريم فهمي',
  supervisorName: 'أ/ سوزان كريم فهمي',
  supervisorTitle: 'معلمة الفلسفة والمنطق',
  heroBannerImage: '/logo.png',
  announcementText: '',
  contactPhone: '01040672314',
  supportWhatsapp: '01040672314',
};

export default function App() {
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(getSavedPlatformSettings());
  const [courses, setCourses] = useState<Course[]>(getSavedCourses());
  const [competitions, setCompetitions] = useState<Competition[]>(getSavedCompetitions());
  const [students, setStudents] = useState<User[]>(getSavedUsers());
  const initialParsedRoute =
    typeof window !== 'undefined' ? parsePathnameToRoute(window.location.pathname) : { view: 'home' as AppView };

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = getCurrentUser();
    return saved ? ensureUserPrivileges(saved) : null;
  });
  const [currentView, setCurrentView] = useState<AppView>(() => {
    const saved = getCurrentUser();
    const priv = saved ? ensureUserPrivileges(saved) : null;
    const lower = String(priv?.email || '').trim().toLowerCase();
    const isSavedAdmin = priv?.role === 'admin' || lower === 'hos098sam@gmail.com' || lower === 'ho1029ssam@gmail.com';
    const isSavedTeacher = !isSavedAdmin && (priv?.role === 'teacher' || lower === 'almtflsft@gmail.com');

    if (initialParsedRoute.view && initialParsedRoute.view !== 'home') {
      if (initialParsedRoute.view === 'privacy' || initialParsedRoute.view === 'terms') {
        return isSavedAdmin ? 'admin' : isSavedTeacher ? 'teacher_dashboard' : 'home';
      }
      return initialParsedRoute.view;
    }
    if (isSavedAdmin) return 'admin';
    if (isSavedTeacher) return 'teacher_dashboard';
    return 'home';
  });
  const currentUserRef = useRef<User | null>(currentUser);
  currentUserRef.current = currentUser;
  const [isFirebaseLoading, setIsFirebaseLoading] = useState(true);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncState>(getCloudSyncStatus());

  // Realtime notification banner when status transitions to 'active'
  const [accountActivatedNotice, setAccountActivatedNotice] = useState<{
    show: boolean;
    message: string;
    targetView: AppView;
  } | null>(null);

  // Single-device session conflict notification
  const [sessionConflictNotice, setSessionConflictNotice] = useState<string | null>(null);

  const [pendingCourseId, setPendingCourseId] = useState<string | null>(() => initialParsedRoute.courseId || null);
  const [pendingTeacherId, setPendingTeacherId] = useState<string | null>(() => initialParsedRoute.teacherId || null);
  const [activeCourseMedia, setActiveCourseMedia] = useState<CourseMediaRouteParams | null>(() => {
    if (initialParsedRoute.lessonId || initialParsedRoute.videoId || initialParsedRoute.fileId || initialParsedRoute.examId) {
      return {
        lessonId: initialParsedRoute.lessonId,
        videoId: initialParsedRoute.videoId,
        fileId: initialParsedRoute.fileId,
        examId: initialParsedRoute.examId,
      };
    }
    return null;
  });

  const [selectedCourse, setSelectedCourse] = useState<Course | null>(() => {
    if (!initialParsedRoute.courseId) return null;
    const saved = getSavedCourses();
    return saved.find((c) => matchesUrlId(c.id, initialParsedRoute.courseId)) || null;
  });
  const [selectedCompetition, setSelectedCompetition] = useState<Competition | null>(null);
  const [selectedTeacherForView, setSelectedTeacherForView] = useState<User | null>(() => {
    if (!initialParsedRoute.teacherId) return null;
    const saved = getSavedUsers();
    return saved.find((u) => u.role === 'teacher' && matchesUrlId(u.id, initialParsedRoute.teacherId)) || null;
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup' | 'parent'>('login');
  const [isAndroidModalOpen, setIsAndroidModalOpen] = useState(false);
  const [isFlutterAppModalOpen, setIsFlutterAppModalOpen] = useState(false);
  const [isPrivacyTermsModalOpen, setIsPrivacyTermsModalOpen] = useState(
    initialParsedRoute.view === 'privacy' || initialParsedRoute.view === 'terms'
  );
  const [privacyTermsInitialTab, setPrivacyTermsInitialTab] = useState<'privacy' | 'terms'>(
    initialParsedRoute.view === 'terms' ? 'terms' : 'privacy'
  );
  const [isDeveloperFrameOpen, setIsDeveloperFrameOpen] = useState(false);
  const [isHomeVisualEditorOpen, setIsHomeVisualEditorOpen] = useState(false);
  const [isThemeCustomizerOpen, setIsThemeCustomizerOpen] = useState(false);
  const [customThemeConfig, setCustomThemeConfig] = useState<PlatformThemeConfig | null>(() => loadSavedThemeColors());
  const [paymentToast, setPaymentToast] = useState<{ type: 'success' | 'failed'; message: string } | null>(null);
  const [cloudSyncNotice, setCloudSyncNotice] = useState<string | null>(null);
  const [adminRequestedTab, setAdminRequestedTab] = useState<string | null>(() => initialParsedRoute.adminTab || null);
  const [adminTabNonce, setAdminTabNonce] = useState<number>(0);
  const isPopStateNavRef = useRef<boolean>(false);

  // === URL QUERY PARAM LISTENER (e.g. ?view=privacy or ?payment_status=success) ===
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const viewParam = urlParams.get('view');
      const paymentStatus = urlParams.get('payment_status');
      const paymentCourseId = urlParams.get('courseId') || urlParams.get('course_id');

      if (paymentStatus === 'success' || paymentStatus === 'paid') {
        if (currentUser && paymentCourseId) {
          (async () => {
            try {
              const headers = await getClientAuthHeaders();
              const checkRes = await fetch(
                `/api/courses/${encodeURIComponent(paymentCourseId)}/enrollment-status`,
                { headers }
              );
              const checkData = await checkRes.json().catch(() => ({}));
              if (checkRes.ok && checkData?.isEnrolledInDb) {
                const prev = currentUser.enrolledCourseIds || [];
                if (!prev.includes(paymentCourseId)) {
                  const updated: User = {
                    ...currentUser,
                    enrolledCourseIds: Array.from(new Set([...prev, paymentCourseId])),
                  };
                  setCurrentUser(updated);
                  saveCurrentUser(updated);
                  saveStudentEnrolledCourse(currentUser.id, paymentCourseId);
                }
                setPaymentToast({
                  type: 'success',
                  message: '🎉 تم تأكيد الدفع بنجاح! تم تفعيل واشتراك الكورس في حسابك.',
                });
              } else {
                setPaymentToast({
                  type: 'failed',
                  message: 'جاري التحقق من حالة الاشتراك، يرجى إعادة تحميل الصفحة أو التواصل مع الدعم الفني.',
                });
              }
            } catch {
              setPaymentToast({
                type: 'failed',
                message: 'تعذر التحقق من حالة الدفع حالياً. يرجى تحديث الصفحة بعد قليل.',
              });
            }
          })();
        }
        if (paymentCourseId) {
          const matchedCourse = courses.find((c) => c.id === paymentCourseId);
          if (matchedCourse) {
            setSelectedCourse(matchedCourse);
            setCurrentView('course_detail');
          }
        }
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (paymentStatus === 'failed') {
        setPaymentToast({
          type: 'failed',
          message: 'عفواً، تم إلغاء عملية الدفع أو لم تكتمل. يمكنك المحاولة مجدداً في أي وقت.',
        });
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (viewParam === 'privacy') {
        setPrivacyTermsInitialTab('privacy');
        setIsPrivacyTermsModalOpen(true);
      } else if (viewParam === 'terms') {
        setPrivacyTermsInitialTab('terms');
        setIsPrivacyTermsModalOpen(true);
      } else if (viewParam === 'courses') {
        setCurrentView('courses');
      }
    } catch (e) {}
  }, [courses]);

  // === CLEAN URL ROUTER: RESOLVE PENDING DEEP LINKS & SYNC HISTORY STATE ===
  useEffect(() => {
    if (pendingCourseId && courses.length > 0) {
      const matched = courses.find((c) => matchesUrlId(c.id, pendingCourseId));
      if (matched) {
        setSelectedCourse(matched);
        setPendingCourseId(null);
      } else if (!isFirebaseLoading) {
        setSelectedCourse(null);
      }
    }
  }, [courses, pendingCourseId, isFirebaseLoading]);

  useEffect(() => {
    if (pendingTeacherId && students.length > 0) {
      const matched = students.find((s) => s.role === 'teacher' && matchesUrlId(s.id, pendingTeacherId));
      if (matched) {
        setSelectedTeacherForView(matched);
        setPendingTeacherId(null);
      }
    }
  }, [students, pendingTeacherId]);

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parsePathnameToRoute(window.location.pathname);
      isPopStateNavRef.current = true;

      if (parsed.view === 'privacy' || parsed.view === 'terms') {
        setPrivacyTermsInitialTab(parsed.view === 'terms' ? 'terms' : 'privacy');
        setIsPrivacyTermsModalOpen(true);
        return;
      }

      if (parsed.courseId) {
        const matched = courses.find((c) => matchesUrlId(c.id, parsed.courseId));
        setSelectedCourse(matched || null);
        setPendingCourseId(matched ? null : parsed.courseId);
        setActiveCourseMedia(
          parsed.lessonId || parsed.videoId || parsed.fileId || parsed.examId
            ? {
                lessonId: parsed.lessonId,
                videoId: parsed.videoId,
                fileId: parsed.fileId,
                examId: parsed.examId,
              }
            : null
        );
      } else {
        setSelectedCourse(null);
        setPendingCourseId(null);
        setActiveCourseMedia(null);
      }

      if (parsed.teacherId) {
        const matchedT = students.find((s) => s.role === 'teacher' && matchesUrlId(s.id, parsed.teacherId));
        setSelectedTeacherForView(matchedT || null);
        setPendingTeacherId(matchedT ? null : parsed.teacherId);
      } else {
        setPendingTeacherId(null);
      }

      if (parsed.adminTab) {
        setAdminRequestedTab(parsed.adminTab);
      }

      setCurrentView(parsed.view);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [courses, students]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Keep deep-linked course/video/file URL intact while course list finishes hydrating
    if (currentView === 'course_detail' && pendingCourseId && !selectedCourse) {
      return;
    }

    const nextPath = buildPathFromState({
      view: currentView,
      courseId: selectedCourse?.id || pendingCourseId,
      media: currentView === 'course_detail' ? activeCourseMedia : null,
      teacherId: selectedTeacherForView?.id || pendingTeacherId,
      adminTab: currentView === 'admin' ? adminRequestedTab : null,
    });

    const currentPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    const normalizedNext = nextPath.replace(/\/+$/, '') || '/';

    if (isPopStateNavRef.current) {
      isPopStateNavRef.current = false;
      if (currentPath !== normalizedNext) {
        window.history.replaceState({}, '', normalizedNext);
      }
      return;
    }

    if (currentPath !== normalizedNext) {
      window.history.pushState({}, '', normalizedNext);
    }
  }, [
    currentView,
    selectedCourse?.id,
    pendingCourseId,
    activeCourseMedia?.lessonId,
    activeCourseMedia?.videoId,
    activeCourseMedia?.fileId,
    activeCourseMedia?.examId,
    selectedTeacherForView?.id,
    pendingTeacherId,
    adminRequestedTab,
  ]);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
    return 'light';
  });

  // === FIREBASE CLOUD STATUS LISTENER ===
  useEffect(() => {
    const handleStatus = (e: any) => {
      if (e.detail) setCloudStatus(e.detail);
    };
    window.addEventListener('al_motafalsifa_cloud_status', handleStatus);
    return () => window.removeEventListener('al_motafalsifa_cloud_status', handleStatus);
  }, []);

  const isLoggingOutRef = useRef<boolean>(false);

  // Helper to force logout immediately when another device logs into the same student account
  const triggerConcurrentDeviceLogout = (customMessage?: string) => {
    if (isLoggingOutRef.current) return;
    const activeMe = currentUserRef.current;
    // Enforce strictly on student accounts
    if (!activeMe || activeMe.role !== 'student') return;

    console.warn('🚨 [Single-Device Guard] تم تسجيل الدخول من جهاز آخر — طرد الجلسة القديمة فوراً...');
    setSessionConflictNotice(customMessage || 'تم تسجيل الدخول من جهاز آخر');
    performLogout('login');
  };

  const triggerConcurrentLogoutRef = useRef(triggerConcurrentDeviceLogout);
  triggerConcurrentLogoutRef.current = triggerConcurrentDeviceLogout;

  // Install global fetch interceptor + real-time WebSocket/SSE eviction listener
  useEffect(() => {
    installSessionFetchInterceptor((msg) => {
      triggerConcurrentLogoutRef.current(msg || 'تم تسجيل الدخول من جهاز آخر');
    });
  }, []);

  useEffect(() => {
    if (!currentUser?.id || currentUser.role !== 'student') return;
    const token =
      getSessionToken() ||
      currentUser.current_session_token ||
      currentUser.activeSessionId ||
      '';
    if (!token) return;

    return connectRealtimeSessionWatcher({
      userId: currentUser.id,
      phone: currentUser.phone,
      sessionToken: token,
      onForceLogout: (msg) => {
        triggerConcurrentLogoutRef.current(msg || 'تم تسجيل الدخول من جهاز آخر');
      },
    });
  }, [currentUser?.id, currentUser?.role, currentUser?.current_session_token, currentUser?.activeSessionId]);

  // === FIREBASE AUTH STATE LISTENER (onAuthStateChanged) ===
  useEffect(() => {
    const unsubAuth = subscribeToAuthChanges(async (fbUser) => {
      if (isLoggingOutRef.current) return;
      if (fbUser) {
        try {
          const profile = await fetchUserProfile(fbUser.uid);
          if (isLoggingOutRef.current) return;
          const pendingSignup = getPendingSignupProfile();
          const savedLocal = getCurrentUser();
          const savedUsersMatch = getSavedUsers().find(
            (u) => u.id === fbUser.uid || (fbUser.email && u.email === fbUser.email)
          );
          const localCandidate =
            (pendingSignup && (!pendingSignup.id || pendingSignup.id === fbUser.uid || pendingSignup.email === fbUser.email)
              ? { ...pendingSignup, id: fbUser.uid }
              : null) ||
            (currentUserRef.current &&
            (currentUserRef.current.id === fbUser.uid || currentUserRef.current.email === fbUser.email)
              ? currentUserRef.current
              : null) ||
            (savedLocal && (savedLocal.id === fbUser.uid || savedLocal.email === fbUser.email) ? savedLocal : null) ||
            savedUsersMatch ||
            null;

          if (profile) {
            const remoteProfileToken = profile.current_session_token || profile.activeSessionId || '';
            let localSessionId = getSessionToken();
            if (!localSessionId && remoteProfileToken) {
              localSessionId = remoteProfileToken;
              saveSessionToken(localSessionId);
            }
            const verifiedUser: User = ensureUserPrivileges({
              ...localCandidate,
              ...profile,
              name:
                profile.name && profile.name !== 'مستخدم منصة المتفلسفة'
                  ? profile.name
                  : localCandidate?.name || fbUser.displayName || profile.name,
              phone: profile.phone || localCandidate?.phone || '',
              parentPhone: profile.parentPhone || localCandidate?.parentPhone || '',
              schoolYear:
                profile.schoolYear && profile.schoolYear !== 'طالب منصة المتفلسفة'
                  ? profile.schoolYear
                  : profile.schoolYear || localCandidate?.schoolYear || 'الصف الأول الثانوي',
              current_session_token: localSessionId || remoteProfileToken || undefined,
              activeSessionId: localSessionId || remoteProfileToken || undefined,
              emailVerified: fbUser.emailVerified,
            });
            setCurrentUser(verifiedUser);
            saveCurrentUser(verifiedUser);
          } else {
            if (localCandidate) {
              const verifiedLocal = ensureUserPrivileges({
                name: localCandidate.name,
                phone: localCandidate.phone,
                schoolYear: localCandidate.schoolYear,
                role: localCandidate.role,
                parentPhone: localCandidate.parentPhone || "",
                registeredAt: localCandidate.registeredAt || new Date().toISOString(),
                ...localCandidate,
                id: fbUser.uid,
                emailVerified: fbUser.emailVerified,
              });
              setCurrentUser(verifiedLocal);
              saveCurrentUser(verifiedLocal);
              return;
            }
            // New or minimal user
            const fbLowerEmail = (fbUser.email || '').trim().toLowerCase();
            const fallbackUser: User = ensureUserPrivileges({
              id: fbUser.uid,
              name:
                fbLowerEmail === 'almtflsft@gmail.com'
                  ? 'أ/ سوزان كريم فهمي'
                  : fbUser.displayName || 'مستخدم منصة المتفلسفة',
              email: fbUser.email || '',
              phone: '',
              parentPhone: '',
              schoolYear: localCandidate?.schoolYear || 'الصف الأول الثانوي',
              role:
                fbLowerEmail === 'hos098sam@gmail.com'
                  ? 'admin'
                  : fbLowerEmail === 'almtflsft@gmail.com'
                  ? 'teacher'
                  : 'student',
              status: 'active',
              registeredAt: new Date().toISOString().split('T')[0],
              emailVerified: fbUser.emailVerified,
            });
            setCurrentUser(fallbackUser);
            saveCurrentUser(fallbackUser);
          }
        } catch (err) {
          console.error('Error synchronizing authenticated user profile:', err);
        }
      } else {
        // Firebase Auth session is null: keep any saved persistent user session intact!
        const saved = getCurrentUser();
        if (saved && saved.id) {
          const privileged = ensureUserPrivileges(saved);
          setCurrentUser(privileged);
          return;
        }
        setCurrentUser((prev) => {
          if (prev && prev.id) {
            return prev;
          }
          return null;
        });
      }
    });

    return () => unsubAuth();
  }, []);

  // === SUPABASE PROTECTED MEDIA HYDRATION ON ENROLLMENT CHANGE ===
  const enrolledCoursesKey = (currentUser?.enrolledCourseIds || []).join(',');
  useEffect(() => {
    if (!isSupabaseConfigured() || !currentUser?.id) return;
    loadCoursesFromSupabase()
      .then((sbCourses) => {
        if (Array.isArray(sbCourses) && sbCourses.length > 0) {
          setCourses((prev) => mergeCourses(prev, sbCourses));
          setSelectedCourse((prev) => {
            if (!prev) return prev;
            const match = sbCourses.find((c) => c.id === prev.id);
            return match ? mergeCourses([prev], [match])[0] || prev : prev;
          });
        }
      })
      .catch(() => {});
  }, [currentUser?.id, currentUser?.role, enrolledCoursesKey]);

  // === REALTIME FIRESTORE LISTENER FOR CURRENT USER & SINGLE-DEVICE SESSION ENFORCEMENT ===
  useEffect(() => {
    if (!currentUser?.id || isSupabaseConfigured()) return;

    let unsubSnap: (() => void) | null = null;

    const unsubAuth = subscribeToAuthChanges((fbUser) => {
      if (unsubSnap) {
        try {
          unsubSnap();
        } catch {}
        unsubSnap = null;
      }

      // Only attach Firestore listener when Firebase Auth is signed in and matches currentUser.id (or user is admin)
      const isAuthorizedForDoc =
        Boolean(fbUser) &&
        (fbUser!.uid === currentUser.id || fbUser!.email === 'hos098sam@gmail.com');

      if (!isAuthorizedForDoc) return;

      const userDocRef = doc(db, 'users', currentUser.id);
      unsubSnap = onSnapshot(
        userDocRef,
        (snap) => {
          if (!snap.exists()) {
            // Document does not exist yet in Firestore.
            // Only write user data if it is a complete profile (never overwrite with placeholder 'مستخدم منصة المتفلسفة')
            const me = currentUserRef.current;
            if (me?.id && me.name && me.name !== 'مستخدم منصة المتفلسفة') {
              try {
                const { password, ...safeMe } = me as any;
                setDoc(
                  userDocRef,
                  {
                    ...safeMe,
                    updatedAt: new Date().toISOString(),
                  },
                  { merge: true }
                ).catch((e) => console.warn('Could not upsert user doc in Firestore:', e));
              } catch {}
            }
            return;
          }

          const freshData = snap.data() as User;

          // Single-device UUID current_session_token check for students via Firestore realtime listener
          const remoteToken = freshData.current_session_token || freshData.activeSessionId;
          if (remoteToken) {
            try {
              const localSessionId = getSessionToken();
              const loginTs = Number(localStorage.getItem('al_motafalsifa_session_login_ts') || '0');
              const isPastLoginGrace = Date.now() - loginTs > 8000;

              if (!localSessionId) {
                saveSessionToken(remoteToken);
              } else if (
                localSessionId !== remoteToken &&
                isPastLoginGrace &&
                !snap.metadata?.fromCache &&
                (freshData.role === 'student' || currentUserRef.current?.role === 'student')
              ) {
                const remoteTsMatch = String(remoteToken).match(/sess_(\d+)_/);
                const localTsMatch = String(localSessionId).match(/sess_(\d+)_/);
                const remoteTs = remoteTsMatch ? Number(remoteTsMatch[1]) : 0;
                const localTs = localTsMatch ? Number(localTsMatch[1]) : loginTs;

                if (remoteTs > 0 && localTs > 0 && remoteTs <= localTs + 2000) {
                  setDoc(
                    userDocRef,
                    { current_session_token: localSessionId, activeSessionId: localSessionId },
                    { merge: true }
                  ).catch(() => {});
                } else {
                  triggerConcurrentDeviceLogout('تم تسجيل الدخول من جهاز آخر');
                  return;
                }
              }
            } catch {}
          }

          const previousStatus = currentUserRef.current?.status;
          const currentMe = currentUserRef.current;
          const freshUser: User = ensureUserPrivileges({
            ...currentMe,
            ...freshData,
            name:
              freshData.name && freshData.name !== 'مستخدم منصة المتفلسفة'
                ? freshData.name
                : currentMe?.name && currentMe.name !== 'مستخدم منصة المتفلسفة'
                ? currentMe.name
                : freshData.name,
            phone: freshData.phone || currentMe?.phone || '',
            parentPhone: freshData.parentPhone || currentMe?.parentPhone || '',
            schoolYear:
              freshData.schoolYear && freshData.schoolYear !== 'طالب منصة المتفلسفة'
                ? freshData.schoolYear
                : currentMe?.schoolYear && currentMe.schoolYear !== 'طالب منصة المتفلسفة'
                ? currentMe.schoolYear
                : freshData.schoolYear,
            id: currentMe?.id || freshData.id || snap.id,
            role: freshData.role || currentMe?.role || 'student',
            authProvider: freshData.authProvider || currentMe?.authProvider,
            emailVerified: auth.currentUser?.emailVerified ?? freshData.emailVerified ?? currentMe?.emailVerified,
          });

          // Self-heal Firestore document if it had placeholder values that were repaired from 4-part name / email
          if (
            (freshData.name === 'مستخدم منصة المتفلسفة' && freshUser.name !== 'مستخدم منصة المتفلسفة') ||
            (!freshData.phone && freshUser.phone) ||
            (freshData.schoolYear === 'طالب منصة المتفلسفة' && freshUser.schoolYear !== 'طالب منصة المتفلسفة')
          ) {
            setDoc(
              userDocRef,
              {
                name: freshUser.name,
                phone: freshUser.phone,
                parentPhone: freshUser.parentPhone,
                schoolYear: freshUser.schoolYear,
              },
              { merge: true }
            ).catch(() => {});
          }

          setCurrentUser(freshUser);
          saveCurrentUser(freshUser);

          // Check if status transitioned to 'active' from pending/rejected or any non-active state
          if (freshUser.status === 'active' && previousStatus !== 'active') {
            console.log('🎉 [Firebase Status] تم قبول وتفعيل الحساب من قِبل الإدارة! توجيه فوري للوحة التحكم الرئيسية...');
            playNotificationSound();
            const targetDashboard = getMainDashboardView(freshUser);
            setCurrentView(targetDashboard);
            window.scrollTo({ top: 0, behavior: 'smooth' });

            setAccountActivatedNotice({
              show: true,
              message: `تم اعتماد وتفعيل حسابك بنجاح (${freshUser.name || 'مرحباً بك'})! تم التوجيه للوحة التحكم.`,
              targetView: targetDashboard,
            });
          }
        },
        (err) => {
          console.warn('Firestore current user snapshot listener error:', err?.message || err);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubSnap) {
        try {
          unsubSnap();
        } catch {}
      }
    };
  }, [currentUser?.id]);

  // === FIREBASE SYNC & REALTIME SUBSCRIPTION ===
  useEffect(() => {
    let isMounted = true;
    const syncFromCloud = async () => {
      try {
        let fastRes = await fetch('/api/platform-data').then((r) => r.ok ? r.json() : null).catch(() => null);
        if (!fastRes) {
          fastRes = await fetch('/initial_platform_data.json').then((r) => r.ok ? r.json() : null).catch(() => null);
        }
        if (isMounted && fastRes) {
          syncDeletedIds(
            fastRes.deletedCourseIds,
            fastRes.deletedUserIds,
            fastRes.deletedExamIds,
            fastRes.deletedNotificationIds,
            fastRes.deletedCouponIds
          );
          if (Array.isArray(fastRes.courses) && fastRes.courses.length > 0) {
            setCourses((prev) => mergeCourses(prev, fastRes.courses));
          }
          if (Array.isArray(fastRes.users) && fastRes.users.length > 0) {
            setStudents((prev) => mergeUsers(prev, fastRes.users));
          }
          if (fastRes.settings && fastRes.settings.platformName) {
            setPlatformSettings(fastRes.settings);
          }
          if (Array.isArray(fastRes.notifications)) {
            const delNotifs = getDeletedNotificationIds();
            const cleanNotifs = fastRes.notifications.filter((n: any) => n && n.id && !delNotifs.includes(n.id));
            saveNotifications(cleanNotifs);
          }
        }
      } catch {}

      try {
        console.log("☁️ جاري التحميل من سحابة Firebase...");
        const data = await loadAllFromFirebase();
        if (isMounted) {
          if (Array.isArray(data.courses) && data.courses.length > 0) {
            setCourses((prev) => mergeCourses(prev, data.courses));
            console.log("✅ تم اعتماد الكورسات من السحابة:", data.courses.length);
          }
          if (Array.isArray(data.users) && data.users.length > 0) {
            setStudents((prev) => mergeUsers(prev, data.users));
            console.log("✅ تم اعتماد المستخدمين من السحابة:", data.users.length);
          }
          if (Array.isArray(data.competitions)) {
            setCompetitions(data.competitions);
          }
          if (data.settings) {
            setPlatformSettings(data.settings);
          }
        }
      } catch (e) {
        console.error("Firebase sync error", e);
      } finally {
        if (isMounted) setIsFirebaseLoading(false);
      }
    };
    syncFromCloud();

    // Track initial notifications so we don't alert on initial page load
    const knownNotifIds = new Set<string>();
    try {
      getSavedNotifications().forEach((n) => knownNotifIds.add(n.id));
    } catch {}

    // Subscribe to realtime changes in Firebase
    const unsubscribe = subscribeToFirebaseRealtime({
      onCourses: (newCourses) => {
        if (isMounted) setCourses(newCourses);
      },
      onUsers: (newUsers) => {
        if (isMounted) {
          setStudents((prev) => mergeUsers(prev, newUsers));
          const currentMe = currentUserRef.current;
          if (currentMe) {
            const fresh = newUsers.find((u) => u.id === currentMe.id || (u.phone && u.phone === currentMe.phone));
            if (fresh) {
              const previousStatus = currentMe.status;
              const freshUser: User = ensureUserPrivileges({
                ...currentMe,
                ...fresh,
                activeSessionId: currentMe.activeSessionId || fresh.activeSessionId,
              });
              setCurrentUser(freshUser);
              saveCurrentUser(freshUser);

              if (freshUser.status === 'active' && previousStatus !== 'active') {
                console.log('🎉 [Firebase Users Sync] تم تفعيل الحساب من قِبل الإدارة! توجيه فوري للوحة التحكم الرئيسية...');
                playNotificationSound();
                const targetDashboard = getMainDashboardView(freshUser);
                setCurrentView(targetDashboard);
                window.scrollTo({ top: 0, behavior: 'smooth' });

                setAccountActivatedNotice({
                  show: true,
                  message: `تم اعتماد تفعيل الحساب من السحابة بنجاح! تم التوجيه للوحة التحكم.`,
                  targetView: targetDashboard,
                });
              }
            }
          }
        }
      },
      onSettings: (newSettings) => {
        if (isMounted) setPlatformSettings(newSettings);
      },
      onCompetitions: (newComps) => {
        if (isMounted) setCompetitions(newComps);
      },
      onNotifications: (newNotifs) => {
        if (!isMounted) return;
        // Check if any incoming notification is new and was not in the initial set
        const brandNew = newNotifs.find((n) => !knownNotifIds.has(n.id));
        if (brandNew) {
          playNotificationSound();
          if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
            try {
              new Notification(brandNew.title, {
                body: brandNew.message,
                icon: '/logo.png',
                dir: 'rtl',
                lang: 'ar',
              });
            } catch (err) {}
          }
        }
        // Keep known IDs updated
        newNotifs.forEach((n) => knownNotifIds.add(n.id));
      },
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const lowerCurrentEmail = String(currentUser?.email || '').trim().toLowerCase();
  const isAdminUser =
    currentUser?.role === 'admin' ||
    lowerCurrentEmail === 'hos098sam@gmail.com' ||
    lowerCurrentEmail === 'ho1029ssam@gmail.com';
  const isTeacherUser =
    !isAdminUser &&
    (currentUser?.role === 'teacher' || lowerCurrentEmail === 'almtflsft@gmail.com');

  useEffect(() => {
    if (isAdminUser && (currentView === 'home' || currentView === 'my_courses')) {
      setIsHomeVisualEditorOpen(false);
      setCurrentView('admin');
    } else if (isTeacherUser && (currentView === 'home' || currentView === 'my_courses')) {
      setCurrentView('teacher_dashboard');
    }
  }, [isAdminUser, isTeacherUser, currentView]);

  useEffect(() => {
    const cloudCustom = platformSettings?.customTheme;
    const cloudSig = JSON.stringify({
      enabled: Boolean(cloudCustom?.enabled),
      primaryColor: cloudCustom?.primaryColor || '',
      bgColor: cloudCustom?.bgColor || '',
      textColor: cloudCustom?.textColor || '',
      defaultMode: cloudCustom?.defaultMode || '',
      updatedAt: cloudCustom?.updatedAt || 0,
    });

    let lastSeenSig = '';
    let hasLocalOverride = false;
    try {
      lastSeenSig = localStorage.getItem('sozan_last_cloud_theme_sig') || '';
      hasLocalOverride = localStorage.getItem('sozan_user_theme_override') === 'true';
    } catch {}

    const cloudChanged = cloudSig !== lastSeenSig;

    if (cloudChanged) {
      try {
        localStorage.setItem('sozan_last_cloud_theme_sig', cloudSig);
        localStorage.removeItem('sozan_user_theme_override');
      } catch {}
      hasLocalOverride = false;
    }

    if (hasLocalOverride) return;

    if (cloudCustom) {
      if (cloudCustom.enabled && cloudCustom.bgColor) {
        const applied = applyPlatformThemeColors(
          cloudCustom.primaryColor,
          cloudCustom.bgColor,
          cloudCustom.textColor,
          true
        );
        setCustomThemeConfig(applied);
        setTheme(isLightHex(applied.bgColor) ? 'light' : 'dark');
      } else {
        resetPlatformThemeColors(true);
        setCustomThemeConfig(null);
        if (cloudCustom.defaultMode === 'dark' || cloudCustom.defaultMode === 'light') {
          setTheme(cloudCustom.defaultMode);
        }
      }
      return;
    }

    const savedCustom = loadSavedThemeColors();
    if (savedCustom && savedCustom.enabled) {
      applyPlatformThemeColors(
        savedCustom.primaryColor,
        savedCustom.bgColor,
        savedCustom.textColor,
        false
      );
      setCustomThemeConfig(savedCustom);
    }
  }, [platformSettings?.customTheme]);

  useEffect(() => {
    try {
      if (customThemeConfig && customThemeConfig.enabled) return;
      if (theme === 'dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', theme);
    } catch {}
  }, [theme, customThemeConfig]);

  const toggleTheme = () => {
    const nextTheme: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('sozan_user_theme_override', 'true');
      localStorage.setItem('theme', nextTheme);
    } catch {}
    resetPlatformThemeColors(true);
    setCustomThemeConfig(null);
    if (nextTheme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    setTheme(nextTheme);
  };

  const handleApplyGlobalCustomTheme = (cfg: PlatformThemeConfig) => {
    if (!isAdminUser) return;
    const now = Date.now();
    const applied = applyPlatformThemeColors(cfg.primaryColor, cfg.bgColor, cfg.textColor, true);
    const nextCustom = {
      enabled: true,
      primaryColor: applied.primaryColor,
      bgColor: applied.bgColor,
      textColor: applied.textColor,
      updatedAt: now,
    };
    try {
      localStorage.removeItem('sozan_user_theme_override');
      localStorage.setItem(
        'sozan_last_cloud_theme_sig',
        JSON.stringify({
          enabled: true,
          primaryColor: nextCustom.primaryColor,
          bgColor: nextCustom.bgColor,
          textColor: nextCustom.textColor,
          defaultMode: '',
          updatedAt: now,
        })
      );
    } catch {}
    setCustomThemeConfig(applied);
    setTheme(isLightHex(applied.bgColor) ? 'light' : 'dark');
    handleUpdateSettings({
      ...platformSettings,
      customTheme: nextCustom,
    });
  };

  const handleResetGlobalCustomTheme = () => {
    if (!isAdminUser) return;
    const now = Date.now();
    const nextCustom = {
      enabled: false,
      primaryColor: '',
      bgColor: '',
      textColor: '',
      defaultMode: 'light' as const,
      updatedAt: now,
    };
    try {
      localStorage.removeItem('sozan_user_theme_override');
      localStorage.setItem(
        'sozan_last_cloud_theme_sig',
        JSON.stringify({
          ...nextCustom,
        })
      );
    } catch {}
    resetPlatformThemeColors(true);
    setCustomThemeConfig(null);
    setTheme('light');
    handleUpdateSettings({
      ...platformSettings,
      customTheme: nextCustom,
    });
  };

  const handleSetGlobalDefaultMode = (mode: 'light' | 'dark') => {
    if (!isAdminUser) return;
    const now = Date.now();
    const nextCustom = {
      enabled: false,
      primaryColor: '',
      bgColor: '',
      textColor: '',
      defaultMode: mode,
      updatedAt: now,
    };
    try {
      localStorage.removeItem('sozan_user_theme_override');
      localStorage.setItem(
        'sozan_last_cloud_theme_sig',
        JSON.stringify({
          ...nextCustom,
        })
      );
    } catch {}
    resetPlatformThemeColors(true);
    setCustomThemeConfig(null);
    setTheme(mode);
    handleUpdateSettings({
      ...platformSettings,
      customTheme: nextCustom,
    });
  };

  const handleUpdateSettings = (newSettings: PlatformSettings) => {
    if (!isAdminUser) return;
    setPlatformSettings(newSettings);
    savePlatformSettings(newSettings);
  };

  const handleUpdateCourses = (newCourses: Course[]) => {
    setCourses(newCourses);
    saveCourses(newCourses);
    if (selectedCourse) {
      const updated = newCourses.find((c) => c.id === selectedCourse.id);
      if (updated) setSelectedCourse(updated);
    }
  };

  const handleUpdateCompetitions = (newCompetitions: Competition[]) => {
    setCompetitions(newCompetitions);
    saveCompetitions(newCompetitions);
  };

  const handleUpdateStudents = (newStudents: User[]) => {
    setStudents(newStudents);
    saveUsers(newStudents);
    if (currentUser) {
      const freshMe = newStudents.find((s) => s.id === currentUser.id || (s.phone && s.phone === currentUser.phone));
      if (freshMe) { setCurrentUser(freshMe); saveCurrentUser(freshMe); }
    }
  };

  const handleDeleteTeacherAndCourses = (teacher: User) => {
    const teacherId = teacher.id;
    const teacherNameTrimmed = (teacher.name || '').trim();
    const teacherAccount = teacher.accountNumber || teacher.phone || '';

    addDeletedUserId(teacherId);
    if (teacher.phone) addDeletedUserId(teacher.phone);
    if (teacher.accountNumber) addDeletedUserId(teacher.accountNumber);

    const updatedUsers = students.filter((s) => s.id !== teacherId);
    setStudents(updatedUsers);
    saveUsers(updatedUsers);
    deleteUserFromFirestore(teacherId).catch(() => {});
    deleteUserFromServer(teacherId).catch(() => {});

    const isTeacherCourse = (c: Course) => {
      if (c.instructorId && (c.instructorId === teacherId || (teacherAccount && c.instructorId === teacherAccount))) {
        return true;
      }
      if (teacherNameTrimmed) {
        if (c.instructor && c.instructor.trim() === teacherNameTrimmed) return true;
        if (c.teacherName && c.teacherName.trim() === teacherNameTrimmed) return true;
      }
      return false;
    };

    const teacherCoursesToDelete = courses.filter(isTeacherCourse);
    const remainingCourses = courses.filter((c) => !isTeacherCourse(c));
    setCourses(remainingCourses);
    saveCourses(remainingCourses);
    teacherCoursesToDelete.forEach((tc) => {
      deleteCourseFromServer(tc.id).catch(() => {});
    });

    if (selectedTeacherForView?.id === teacherId) {
      setSelectedTeacherForView(null);
      if (currentView === 'teacher_profile') {
        setCurrentView('home');
      }
    }
  };

  const handleRefreshStudentStatus = async () => {
    if (!currentUser?.id) return;
    try {
      const fresh = await fetchUserProfile(currentUser.id);
      if (fresh) {
        const freshUser = ensureUserPrivileges(fresh);
        setCurrentUser(freshUser);
        saveCurrentUser(freshUser);

        if (freshUser.status === 'active') {
          playNotificationSound();
          const targetDashboard = getMainDashboardView(freshUser);
          setCurrentView(targetDashboard);
          window.scrollTo({ top: 0, behavior: 'smooth' });

          setAccountActivatedNotice({
            show: true,
            message: 'تم تفعيل الحساب بنجاح من السحابة! تم التوجيه فوراً للوحة التحكم الرئيسية.',
            targetView: targetDashboard,
          });
        }
      }
    } catch (e) {
      console.error('Error refreshing student status:', e);
    }
  };

  const handleReSignupAfterRejection = () => { handleLogout(); handleOpenAuth('signup'); };

  const handleEnrollCourseClick = (course: Course) => {
    if (!currentUser) {
      sessionStorage.setItem('pending_enroll_course_id', course.id);
      handleOpenAuth('login');
      return;
    }
    // Already logged in: directly navigate to course detail and scroll to payment section
    setSelectedCourse(course);
    setCurrentView('course_detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      const el = document.getElementById('wallet-checkout') || document.getElementById('free-course-checkout');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 250);
  };

  // === SERVER HEARTBEAT FOR SINGLE-DEVICE STUDENT SESSION, FINGERPRINT & ROLE INTEGRITY ===
  useEffect(() => {
    if (!currentUser?.id) return;

    // Ensure current device has a session token registered if missing
    try {
      let localSessionId = getSessionToken();
      if (!localSessionId) {
        localSessionId =
          currentUser.current_session_token ||
          currentUser.activeSessionId ||
          (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `sess_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`);
        saveSessionToken(localSessionId);
      }
    } catch {}

    const verifyActiveSession = async () => {
      if (isLoggingOutRef.current) return;
      const activeMe = currentUserRef.current;
      if (!activeMe?.id) return;

      const localSessionId =
        getSessionToken() ||
        activeMe.current_session_token ||
        activeMe.activeSessionId ||
        '';
      const loginTs = Number(localStorage.getItem('al_motafalsifa_session_login_ts') || '0');
      if (Date.now() - loginTs <= 3000) return;

      try {
        const authHeaders = await getClientAuthHeaders();
        const fp = getStableBrowserFingerprint();
        const res = await fetch(
          `/api/auth/check-session/${encodeURIComponent(activeMe.id)}?phone=${encodeURIComponent(activeMe.phone || '')}&email=${encodeURIComponent(activeMe.email || '')}&sessionId=${encodeURIComponent(localSessionId)}&role=${encodeURIComponent(activeMe.role || '')}&fingerprint=${encodeURIComponent(fp)}`,
          { headers: authHeaders }
        );
        if (res.status === 401) {
          const errData = await res.json().catch(() => null);
          if (errData?.forceLogout || errData?.sessionKilled || errData?.code === 'FORCE_LOGOUT') {
            triggerConcurrentDeviceLogout(errData?.error || 'تم تسجيل الدخول من جهاز آخر');
          }
          return;
        }
        if (!res.ok) return;
        const data = await res.json();
        if (data && data.success) {
          // Immediate security ejection if client role was tampered with in DevTools/storage
          if (data.roleTampered) {
            console.error('🚨 [Security Guard] تم اكتشاف محاولة تلاعب بصلاحيات الحساب. جاري تسجيل الخروج الفوري.');
            handleLogout();
            return;
          }

          if (activeMe.role !== 'student') return;

          const postHeaders = await getClientAuthHeaders({ 'Content-Type': 'application/json' });
          const serverToken = data.current_session_token || data.activeSessionId;
          if (!serverToken) {
            // Register this device's session on server if server restarted
            fetch('/api/auth/register-session', {
              method: 'POST',
              headers: postHeaders,
              body: JSON.stringify({
                userId: activeMe.id,
                phone: activeMe.phone || '',
                current_session_token: localSessionId,
                activeSessionId: localSessionId,
                deviceFingerprint: fp,
              }),
            }).catch(() => {});
          } else if (data.sessionKilled || (localSessionId && serverToken !== localSessionId)) {
            triggerConcurrentDeviceLogout('تم تسجيل الدخول من جهاز آخر');
          }
        }
      } catch {}
    };

    const checkSessionInterval = setInterval(verifyActiveSession, 4000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        verifyActiveSession();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(checkSessionInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [currentUser?.id, currentUser?.role]);

  const handleAuthSuccess = async (user: User) => {
    isLoggingOutRef.current = false;
    const rawUser = (user as any)?.serverUser ? (user as any).serverUser : user;

    // Use server-provided UUID current_session_token or generate a fresh UUID
    let newSessionId =
      rawUser.current_session_token ||
      rawUser.activeSessionId ||
      getSessionToken() ||
      (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `sess_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`);
    const nowIso = new Date().toISOString();
    saveSessionToken(newSessionId);

    const deviceInfo = await getDeviceInfoPayload().catch(() => ({
      deviceId: '',
      deviceName: '',
      fingerprintHash: getStableBrowserFingerprint(),
    }));

    const privileged = ensureUserPrivileges({
      ...rawUser,
      current_session_token: newSessionId,
      activeSessionId: newSessionId,
      device_fingerprint: deviceInfo.fingerprintHash || rawUser.device_fingerprint,
      currentDeviceId: rawUser.currentDeviceId || deviceInfo.deviceId,
      currentDeviceName: rawUser.currentDeviceName || deviceInfo.deviceName,
      lastLoginAt: nowIso,
    });

    setCurrentUser(privileged);
    saveCurrentUser(privileged);

    // Sync the new current_session_token and device fingerprint binding to server, local cache, and Firestore
    saveSingleUserToServer(privileged).catch(() => {});
    const regHeaders = await getClientAuthHeaders({ 'Content-Type': 'application/json' });
    const regRes = await fetch('/api/auth/register-session', {
      method: 'POST',
      headers: regHeaders,
      body: JSON.stringify({
        userId: privileged.id,
        phone: privileged.phone || '',
        current_session_token: newSessionId,
        activeSessionId: newSessionId,
        deviceId: deviceInfo.deviceId,
        deviceName: deviceInfo.deviceName,
        deviceFingerprint: deviceInfo.fingerprintHash,
      }),
    }).catch(() => null);

    if (regRes && !regRes.ok && regRes.status === 403) {
      const regErr = await regRes.json().catch(() => ({}));
      setSessionConflictNotice(
        regErr.error || 'عذراً، لقد استنفذت الحد المسموح به لتغيير الجهاز (مرتان شهرياً كحد أقصى لمنع مشاركة الحساب).'
      );
      performLogout('login');
      return;
    }

    if (regRes && regRes.ok) {
      const regData = await regRes.json().catch(() => null);
      if (regData?.current_session_token && regData.current_session_token !== newSessionId) {
        newSessionId = regData.current_session_token;
        saveSessionToken(newSessionId);
        const synced = {
          ...privileged,
          current_session_token: newSessionId,
          activeSessionId: newSessionId,
        };
        setCurrentUser(synced);
        saveCurrentUser(synced);
      }
    }

    if (privileged.id && !isSupabaseConfigured()) {
      try {
        setDoc(
          doc(db, 'users', privileged.id),
          {
            current_session_token: newSessionId,
            activeSessionId: newSessionId,
            device_fingerprint: deviceInfo.fingerprintHash || null,
            currentDeviceId: privileged.currentDeviceId || null,
            currentDeviceName: privileged.currentDeviceName || null,
            lastLoginAt: nowIso,
            updatedAt: nowIso,
          },
          { merge: true }
        ).catch(() => {});
      } catch {}
    }

    if (isSupabaseConfigured()) {
      loadCoursesFromSupabase()
        .then((sbCourses) => {
          if (Array.isArray(sbCourses) && sbCourses.length > 0) {
            setCourses((prev) => mergeCourses(prev, sbCourses));
            setSelectedCourse((prev) => {
              if (!prev) return prev;
              const match = sbCourses.find((c) => c.id === prev.id);
              return match ? mergeCourses([prev], [match])[0] || prev : prev;
            });
          }
        })
        .catch(() => {});
    }

    const allUsers = getSavedUsers();
    setStudents(allUsers);

    // Check if user tried to open a protected link (video/file/userprofile) before signing in
    const savedRedirectPath = sessionStorage.getItem('post_auth_redirect_path');
    if (savedRedirectPath) {
      sessionStorage.removeItem('post_auth_redirect_path');
      const parsedRedirect = parsePathnameToRoute(savedRedirectPath);
      if (parsedRedirect.view && parsedRedirect.view !== 'login' && parsedRedirect.view !== 'signup') {
        if (parsedRedirect.courseId) {
          const targetCourse = courses.find((c) => matchesUrlId(c.id, parsedRedirect.courseId));
          setSelectedCourse(targetCourse || null);
          setPendingCourseId(targetCourse ? null : parsedRedirect.courseId);
          setActiveCourseMedia(
            parsedRedirect.lessonId || parsedRedirect.videoId || parsedRedirect.fileId || parsedRedirect.examId
              ? {
                  lessonId: parsedRedirect.lessonId,
                  videoId: parsedRedirect.videoId,
                  fileId: parsedRedirect.fileId,
                  examId: parsedRedirect.examId,
                }
              : null
          );
        }
        setCurrentView(parsedRedirect.view);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    // Check if user clicked "اشتراك في الكورس" and needs immediate checkout redirect!
    const pendingCourseIdEnroll = sessionStorage.getItem('pending_enroll_course_id');
    if (pendingCourseIdEnroll) {
      sessionStorage.removeItem('pending_enroll_course_id');
      const targetCourse = courses.find((c) => c.id === pendingCourseIdEnroll);
      if (targetCourse) {
        setActiveCourseMedia(null);
        setSelectedCourse(targetCourse);
        setCurrentView('course_detail');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => {
          const el = document.getElementById('wallet-checkout') || document.getElementById('free-course-checkout');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 350);
        return;
      }
    }

    const lowerEmail = String(privileged.email || '').trim().toLowerCase();
    const isAdminLogin =
      privileged.role === 'admin' ||
      lowerEmail === 'hos098sam@gmail.com' ||
      lowerEmail === 'ho1029ssam@gmail.com';
    const isTeacherLogin =
      !isAdminLogin &&
      (privileged.role === 'teacher' || lowerEmail === 'almtflsft@gmail.com');

    setCurrentView(isAdminLogin ? 'admin' : isTeacherLogin ? 'teacher_dashboard' : 'student_dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const performLogout = async (redirectView: AppView = 'home') => {
    isLoggingOutRef.current = true;
    currentUserRef.current = null;
    clearServerAuthToken();
    try {
      localStorage.removeItem('al_motafalsifa_current_session_token');
      localStorage.removeItem('al_motafalsifa_device_session_id');
      localStorage.removeItem('al_motafalsifa_session_login_ts');
      localStorage.removeItem('al_motafalsifa_current_user');
    } catch {}
    setCurrentUser(null);
    saveCurrentUser(null);
    setSelectedTeacherForView(null);
    setPendingTeacherId(null);
    setSelectedCourse(null);
    setPendingCourseId(null);
    setActiveCourseMedia(null);
    setSelectedCompetition(null);
    setCurrentView(redirectView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      await Promise.all([logoutUser(), supabaseSignOut()]);
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      setTimeout(() => {
        isLoggingOutRef.current = false;
      }, 600);
    }
  };

  const handleLogout = () => {
    void performLogout('home');
  };

  const handleOpenAuth = (mode: 'login' | 'signup' | 'parent' = 'login') => {
    setAuthInitialMode(mode);
    if (mode === 'login') {
      setCurrentView('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (mode === 'signup') {
      setCurrentView('signup');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (mode === 'parent') {
      setCurrentView('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setIsAuthModalOpen(true);
    }
  };

  const handleExamCompleted = (
    examId: string,
    score: number,
    maxScore: number,
    percentage: number,
    passed: boolean,
    timingMeta?: {
      startedAt?: string;
      submittedAt?: string;
      durationTakenSeconds?: number;
      durationTakenFormatted?: string;
      status?: 'submitted' | 'under_review' | 'graded' | 'pending_sync';
    }
  ) => {
    if (!currentUser) return;
    const prevResult = currentUser.examResults?.[examId];
    const newAttemptsCount = (Number(prevResult?.attemptsCount) || 0) + 1;
    const nowStr = timingMeta?.submittedAt || new Date().toLocaleString('ar-EG');
    const updatedResults = {
      ...(currentUser.examResults || {}),
      [examId]: {
        score,
        maxScore,
        percentage,
        passed: (timingMeta?.status === 'under_review' || timingMeta?.status === 'pending_sync') ? false : (prevResult?.passed ? true : passed),
        status: timingMeta?.status || 'graded',
        attemptsCount: newAttemptsCount,
        completedAt: nowStr,
        startedAt: timingMeta?.startedAt || prevResult?.startedAt,
        submittedAt: nowStr,
        durationTakenSeconds: timingMeta?.durationTakenSeconds ?? prevResult?.durationTakenSeconds,
        durationTakenFormatted: timingMeta?.durationTakenFormatted || prevResult?.durationTakenFormatted,
      },
    };
    const updatedUser: User = { ...currentUser, examResults: updatedResults };
    setCurrentUser(updatedUser);
    saveCurrentUser(updatedUser);
    const updatedStudents = students.map((s) => (s.id === updatedUser.id ? updatedUser : s));
    setStudents(updatedStudents);
    saveUsers(updatedStudents);
    saveSingleUserToServer(updatedUser);

    // Explicitly persist updated examResults to user's Firestore document
    if (updatedUser.id) {
      try {
        setDoc(
          doc(db, 'users', updatedUser.id),
          {
            examResults: updatedResults,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        ).catch((err) => console.warn('Sync examResults to Firestore warning:', err));
      } catch {}
    }
  };

  const handleSelectCourse = (course: Course) => {
    setPendingCourseId(null);
    setActiveCourseMedia(null);
    setSelectedCourse(course);
    setCurrentView('course_detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const handleSelectCompetition = (competition: Competition) => {
    if (!currentUser) { handleOpenAuth('login'); return; }
    setSelectedCompetition(competition); setCurrentView('competition_take'); window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const themeModalNode = (
    <ThemeCustomizerModal
      isOpen={isThemeCustomizerOpen}
      onClose={() => setIsThemeCustomizerOpen(false)}
      currentTheme={theme}
      customTheme={customThemeConfig}
      currentUser={currentUser}
      onToggleLightDark={toggleTheme}
      onSetGlobalMode={handleSetGlobalDefaultMode}
      onApplyCustomTheme={handleApplyGlobalCustomTheme}
      onResetCustomTheme={handleResetGlobalCustomTheme}
      onNavigate={(view) => {
        setCurrentView(view);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
    />
  );

  if (currentView === 'login') {
    return (
      <LoginPage
        initialRole={authInitialMode === 'parent' ? 'parent' : 'student'}
        onNavigate={(view) => {
          setCurrentView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onAuthSuccess={handleAuthSuccess}
        theme={theme}
        onToggleTheme={toggleTheme}
        sessionConflictNotice={sessionConflictNotice}
        onDismissSessionConflict={() => setSessionConflictNotice(null)}
        supportWhatsapp={platformSettings.supportWhatsapp}
      />
    );
  }

  if (currentView === 'signup') {
    return (
      <SignupPage
        onNavigate={(view) => {
          setCurrentView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onAuthSuccess={handleAuthSuccess}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  // Strictly lock Teaching Assistants to their assigned specialty workspace ONLY, hiding all other platform UI
  if (
    currentUser &&
    (currentUser.role === 'assistant' || currentUser.isAssistant || Boolean(currentUser.assistantSpecialty))
  ) {
    return (
      <AssistantWorkspaceView
        assistant={currentUser}
        allCourses={courses}
        allUsers={students}
        onUpdateCourses={handleUpdateCourses}
        onUpdateUsers={handleUpdateStudents}
        onNavigate={(view) => {
          setCurrentView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogout={handleLogout}
      />
    );
  }

  const effectiveTeacher =
    currentUser?.role === 'teacher'
      ? currentUser
      : currentUser?.role === 'admin'
      ? selectedTeacherForView || currentUser
      : null;

  const defaultFallbackView: AppView = isAdminUser
    ? 'admin'
    : isTeacherUser
    ? 'teacher_dashboard'
    : 'home';

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-white dark:bg-[#0D0D0F] flex flex-col md:flex-row font-sans selection:bg-[#E31B23]/15 selection:text-[#E31B23] text-[#151515] dark:text-[#F4F4F5] transition-colors duration-200" dir="rtl">
      <AnimatedSidebar
        currentView={currentView}
        currentUser={currentUser}
        onNavigate={(view) => { setCurrentView(view); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        onLogout={handleLogout}
        onOpenAuth={handleOpenAuth}
        activeAdminTab={adminRequestedTab || 'students'}
        onOpenAdminTab={(tab) => {
          setAdminRequestedTab(tab);
          setAdminTabNonce((n) => n + 1);
          setCurrentView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenThemeCustomizer={isAdminUser ? () => setIsThemeCustomizerOpen(true) : undefined}
      />
      <div className="flex-1 min-w-0 w-full md:w-auto flex flex-col transition-all duration-300">
        {/* Realtime Cloud Status Banner (only shown if explicit error) */}
        {cloudSyncNotice && (
          <div className="bg-emerald-600 text-white px-4 py-2 text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-md">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{cloudSyncNotice}</span>
          </div>
        )}
        {cloudStatus.status === 'error' ? (
          <div className="bg-amber-600 text-white px-4 py-2.5 text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0 text-amber-200" />
              <span>
                <strong>تنبيه السحابة:</strong> {cloudStatus.errorDetails || 'فشل الاتصال بقاعدة بيانات Firebase. يعمل الموقع حالياً بالبيانات الاحتياطية.'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const ok = await forcePushAllToFirebase();
                  if (ok) {
                    setCloudSyncNotice('تمت المزامنة بنجاح مع سحابة Firebase!');
                    setTimeout(() => setCloudSyncNotice(null), 3500);
                  }
                }}
                className="px-3 py-1 bg-white text-amber-900 rounded-lg text-xs font-black hover:bg-amber-100 transition-colors shadow-xs cursor-pointer"
              >
                إعادة محاولة المزامنة بالسحابة 🔄
              </button>
            </div>
          </div>
        ) : null}

        <Navbar
          currentView={currentView}
          onNavigate={(view) => { setCurrentView(view); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          currentUser={currentUser}
          onLogout={handleLogout}
          onOpenAuth={handleOpenAuth}
          platformSettings={platformSettings}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenFlutterApp={() => setIsFlutterAppModalOpen(true)}
          onOpenThemeCustomizer={isAdminUser ? () => setIsThemeCustomizerOpen(true) : undefined}
        />
        <main className="flex-1 min-w-0 w-full overflow-x-clip px-3 sm:px-6 lg:px-8 py-6 transition-all duration-300">
        {/* Payment Result Toast Banner */}
        {paymentToast && (
          <div className={`mb-6 p-4 sm:p-5 rounded-3xl text-white shadow-xl flex items-center justify-between gap-4 border animate-fadeIn ${
            paymentToast.type === 'success'
              ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 border-emerald-400/50'
              : 'bg-gradient-to-r from-rose-600 to-amber-600 border-rose-400/50'
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                {paymentToast.type === 'success' ? (
                  <CheckCircle className="w-6 h-6 text-white" />
                ) : (
                  <AlertCircle className="w-6 h-6 text-white" />
                )}
              </div>
              <span className="font-black text-sm sm:text-base">{paymentToast.message}</span>
            </div>
            <button
              onClick={() => setPaymentToast(null)}
              className="px-3.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all cursor-pointer shrink-0"
            >
              إغلاق
            </button>
          </div>
        )}

        {/* Realtime Account Activation Notice Banner */}
        {accountActivatedNotice && accountActivatedNotice.show && (
          <div className="mb-6 p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 border border-emerald-400/40 animate-fadeIn">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 border border-white/30 shadow-xs">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <div className="space-y-0.5">
                <div className="font-black text-sm sm:text-base flex items-center gap-2">
                  <span>🎉 تم تفعيل واعتماد الحساب رسمياً (Active)!</span>
                </div>
                <div className="text-white/90 text-xs sm:text-sm font-medium">
                  {accountActivatedNotice.message}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  setCurrentView(accountActivatedNotice.targetView);
                  setAccountActivatedNotice(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-4 py-2.5 rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 text-xs font-black shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>الانتقال للوحة التحكم الرئيسية 🚀</span>
              </button>
              <button
                onClick={() => window.location.reload()}
                className="px-3.5 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border border-white/30"
                title="إعادة تحميل التطبيق كاملاً"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>إعادة تحميل التطبيق (Reload) 🔄</span>
              </button>
              <button
                onClick={() => setAccountActivatedNotice(null)}
                className="p-2 rounded-xl hover:bg-white/20 text-white/80 hover:text-white transition-colors cursor-pointer"
                title="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {currentUser && currentUser.role === 'student' && (currentUser.status === 'pending' || currentUser.status === 'rejected') && currentView !== 'home' ? (
          <StudentReviewStatus
            currentUser={currentUser}
            platformSettings={platformSettings}
            onRefreshStatus={handleRefreshStudentStatus}
            onLogout={handleLogout}
            onReSignup={handleReSignupAfterRejection}
            onGoToDashboard={() => {
              const target = getMainDashboardView(currentUser);
              setCurrentView(target);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigateHome={() => {
              setCurrentView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <>
            {/* If pending and viewing home, display a non-restrictive notification banner */}
            {currentUser && currentUser.role === 'student' && (currentUser.status === 'pending' || currentUser.status === 'rejected') && currentView === 'home' && (
              <div className="mb-6 p-4 rounded-3xl bg-amber-500/10 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 animate-spin" />
                  </div>
                  <div className="text-xs sm:text-sm">
                    <div className="font-black">حسابك قيد مراجعة وتدقيق الإدارة حالياً</div>
                    <p className="text-xs text-amber-800 dark:text-amber-300 font-medium">
                      يمكنك متابعة حالة الطلب أو إعادة تحميل التطبيق بمجرد اعتماد وتفعيل الحساب في Firebase.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={handleRefreshStudentStatus}
                    className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs transition-colors shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>التحقق من التفعيل</span>
                  </button>
                  <button
                    onClick={() => window.location.reload()}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-black text-xs transition-colors shadow-xs cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>إعادة تحميل التطبيق 🔄</span>
                  </button>
                  <button
                    onClick={() => {
                      setCurrentView('courses');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-3.5 py-2 rounded-xl border border-amber-400/50 hover:bg-amber-200/50 text-amber-900 dark:text-amber-200 font-bold text-xs transition-colors cursor-pointer"
                  >
                    صفحة تفاصيل الطلب
                  </button>
                </div>
              </div>
            )}
            {currentView === 'home' && !isAdminUser && !isTeacherUser && (
              <LandingHome
                platformSettings={platformSettings}
                courses={courses}
                competitions={competitions}
                currentUser={currentUser}
                teachers={students.filter((s) => s.role === 'teacher')}
                onNavigate={(view) => {
                  setIsHomeVisualEditorOpen(false);
                  setCurrentView(view);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onSelectCourse={handleSelectCourse}
                onSelectCompetition={handleSelectCompetition}
                onSelectTeacher={(teacher) => {
                  setSelectedTeacherForView(teacher);
                  setCurrentView('teacher_profile');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenAuth={(mode) => handleOpenAuth(mode)}
                onEnrollCourse={handleEnrollCourseClick}
                onDeleteTeacher={handleDeleteTeacherAndCourses}
                isVisualEditMode={false}
                onSaveVisualSettings={() => {}}
                onExitVisualEditMode={() => {
                  setIsHomeVisualEditorOpen(false);
                }}
              />
            )}
            {currentView === 'courses' && (
              <CoursesView
                courses={courses}
                currentUser={currentUser}
                teachers={students.filter((s) => s.role === 'teacher')}
                onSelectCourse={handleSelectCourse}
                onSelectTeacher={(teacher) => {
                  setSelectedTeacherForView(teacher);
                  setCurrentView('teacher_profile');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenAuth={() => handleOpenAuth('login')}
                onUpdateUser={(updated) => {
                  handleUpdateStudents(students.map((s) => (s.id === updated.id ? updated : s)));
                  setCurrentUser(updated);
                  saveCurrentUser(updated);
                }}
              />
            )}
            {currentView === 'my_courses' && !isAdminUser && !isTeacherUser && (
              <MyCoursesView currentUser={currentUser} courses={courses} onSelectCourse={handleSelectCourse} onNavigate={setCurrentView} onOpenAuth={(mode) => handleOpenAuth(mode)} />
            )}
            {currentView === 'forum' && <ForumView currentUser={currentUser} onOpenAuth={(mode) => handleOpenAuth(mode)} />}
            {currentView === 'notifications' && (
              <NotificationsView
                currentUser={currentUser}
                platformSettings={platformSettings}
                onNavigateHome={() => setCurrentView(defaultFallbackView)}
                onNavigateToAdmin={() => setCurrentView('admin')}
                onNavigateToCourses={() => setCurrentView('courses')}
              />
            )}
            {currentView === 'my_account' && !isTeacherUser && <MyAccountView currentUser={currentUser} allCourses={courses} platformSettings={platformSettings} onLogout={handleLogout} onNavigate={setCurrentView} onUpdateUser={(updated) => { handleUpdateStudents(students.map((s) => (s.id === updated.id ? updated : s))); setCurrentUser(updated); saveCurrentUser(updated); }} onUpdateCourses={handleUpdateCourses} onOpenAuth={(mode) => handleOpenAuth(mode)} />}
            {currentView === 'my_account' && isTeacherUser && effectiveTeacher && (
              <TeacherPermissionsDashboard
                currentTeacher={effectiveTeacher}
                allCourses={courses}
                allStudents={students}
                onUpdateCourses={handleUpdateCourses}
                onUpdateStudents={handleUpdateStudents}
                onNavigate={setCurrentView}
                onLogout={handleLogout}
              />
            )}
            {currentView === 'course_detail' && (() => {
              const isRequestingProtectedMedia = Boolean(
                activeCourseMedia?.videoId || activeCourseMedia?.fileId || activeCourseMedia?.examId
              );

              if (!currentUser && isRequestingProtectedMedia) {
                return (
                  <div className="max-w-xl mx-auto py-14 px-4 text-center animate-fadeIn" dir="rtl">
                    <div className="bg-white dark:bg-slate-900 border-2 border-amber-300 dark:border-amber-700/60 rounded-[32px] p-7 sm:p-10 shadow-2xl space-y-6">
                      <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400 mx-auto">
                        <Lock className="w-8 h-8" />
                      </div>
                      <div className="space-y-2">
                        <span className="inline-block text-xs font-black px-3.5 py-1 rounded-full bg-amber-500 text-slate-950">
                          رابط محمي للمشتركين فقط 🔒
                        </span>
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                          {activeCourseMedia?.fileId
                            ? 'يجب تسجيل الدخول والاشتراك لفتح هذا الملف'
                            : activeCourseMedia?.examId
                            ? 'يجب تسجيل الدخول والاشتراك لدخول هذا الامتحان'
                            : 'يجب تسجيل الدخول والاشتراك لمشاهدة هذا الفيديو'}
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          صفحة عرض الفيديوهات والمذكرات محمية بالكامل. يرجى تسجيل الدخول أو إنشاء حساب طالب جديد ثم الاشتراك في الكورس للوصول إلى المحتوى.
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              sessionStorage.setItem('post_auth_redirect_path', window.location.pathname);
                            } catch {}
                            handleOpenAuth('login');
                          }}
                          className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-[#E31B23] hover:bg-[#c8161d] text-white font-black text-xs transition-all shadow-md cursor-pointer"
                        >
                          تسجيل الدخول للمتابعة
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              sessionStorage.setItem('post_auth_redirect_path', window.location.pathname);
                            } catch {}
                            handleOpenAuth('signup');
                          }}
                          className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 text-white font-black text-xs transition-all cursor-pointer"
                        >
                          إنشاء حساب طالب جديد
                        </button>
                      </div>
                      {selectedCourse && (
                        <button
                          type="button"
                          onClick={() => setActiveCourseMedia(null)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                          <span>عرض تفاصيل الاشتراك في الكورس ({selectedCourse.title})</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              }

              if (selectedCourse) {
                return (
                  <CourseDetailView
                    course={selectedCourse}
                    currentUser={currentUser}
                    initialLessonId={activeCourseMedia?.lessonId}
                    initialVideoId={activeCourseMedia?.videoId}
                    initialFileId={activeCourseMedia?.fileId}
                    initialExamId={activeCourseMedia?.examId}
                    onMediaRouteChange={(media) => setActiveCourseMedia(media)}
                    onBack={() => {
                      setActiveCourseMedia(null);
                      setPendingCourseId(null);
                      setSelectedCourse(null);
                      setCurrentView('courses');
                    }}
                    onOpenAuth={() => {
                      try {
                        sessionStorage.setItem('post_auth_redirect_path', window.location.pathname);
                      } catch {}
                      handleOpenAuth('login');
                    }}
                    onUpdateUserResults={handleExamCompleted}
                    onUpdateUser={(updated) => {
                      handleUpdateStudents(students.map((s) => (s.id === updated.id ? updated : s)));
                      setCurrentUser(updated);
                      saveCurrentUser(updated);
                    }}
                  />
                );
              }

              if (isFirebaseLoading || pendingCourseId) {
                return (
                  <div className="max-w-md mx-auto py-20 text-center space-y-3" dir="rtl">
                    <RefreshCw className="w-8 h-8 text-[#E31B23] animate-spin mx-auto" />
                    <p className="text-sm font-black text-slate-700 dark:text-slate-200">
                      جاري تحميل بيانات الكورس والتحقق من الصلاحيات...
                    </p>
                  </div>
                );
              }

              return (
                <div className="max-w-md mx-auto py-16 text-center space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm" dir="rtl">
                  <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">الكورس غير موجود</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    تعذر العثور على الكورس المطلوب، ربما تم حذفه أو تغيير رابطه.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingCourseId(null);
                      setActiveCourseMedia(null);
                      setCurrentView('courses');
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#E31B23] text-white font-black text-xs cursor-pointer"
                  >
                    العودة إلى الكورسات
                  </button>
                </div>
              );
            })()}
            {currentView === 'student_dashboard' && (
              currentUser ? (
                <StudentDashboard
                  currentUser={currentUser}
                  courses={courses}
                  onSelectCourse={handleSelectCourse}
                  onNavigate={setCurrentView}
                  onTakeExam={(exam, course) => {
                    setSelectedCourse(course);
                    setActiveCourseMedia(null);
                    setCurrentView('course_detail');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onUpdateUser={(updated) => {
                    handleUpdateStudents(students.map((s) => (s.id === updated.id ? updated : s)));
                    setCurrentUser(updated);
                    saveCurrentUser(updated);
                  }}
                />
              ) : (
                <div className="max-w-md mx-auto py-16 text-center space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm" dir="rtl">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center mx-auto">
                    <Lock className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">حساب الطالب مطلوب</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    يرجى تسجيل الدخول أو إنشاء حساب طالب للوصول إلى لوحة الطالب وكورساتك.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          sessionStorage.setItem('post_auth_redirect_path', window.location.pathname);
                        } catch {}
                        handleOpenAuth('login');
                      }}
                      className="px-5 py-2.5 rounded-xl bg-[#E31B23] text-white font-black text-xs cursor-pointer"
                    >
                      تسجيل الدخول
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          sessionStorage.setItem('post_auth_redirect_path', window.location.pathname);
                        } catch {}
                        handleOpenAuth('signup');
                      }}
                      className="px-5 py-2.5 rounded-xl bg-slate-900 text-white font-black text-xs cursor-pointer"
                    >
                      إنشاء حساب
                    </button>
                  </div>
                </div>
              )
            )}
            {currentView === 'admin' && (
              <AdminDashboard
                currentUser={currentUser}
                courses={courses}
                competitions={competitions}
                students={students}
                platformSettings={platformSettings}
                requestedTab={adminRequestedTab}
                requestedTabNonce={adminTabNonce}
                onUpdateCourses={handleUpdateCourses}
                onUpdateCompetitions={handleUpdateCompetitions}
                onUpdateStudents={handleUpdateStudents}
                onUpdateSettings={handleUpdateSettings}
                onOpenAuth={() => handleOpenAuth('login')}
                onOpenThemeCustomizer={() => setIsThemeCustomizerOpen(true)}
                onActiveTabChange={(tab) => setAdminRequestedTab(tab)}
              />
            )}
            {currentView === 'teacher_dashboard' && (
              effectiveTeacher ? (
                <TeacherPermissionsDashboard
                  currentTeacher={effectiveTeacher}
                  allCourses={courses}
                  allStudents={students}
                  onUpdateCourses={handleUpdateCourses}
                  onUpdateStudents={handleUpdateStudents}
                  onNavigate={setCurrentView}
                  onLogout={handleLogout}
                />
              ) : (
                <div className="max-w-md mx-auto py-16 text-center space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm" dir="rtl">
                  <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                    <ShieldCheck className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">لوحة تحكم المعلم</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    يرجى تسجيل الدخول بحساب المعلم أولاً لعرض كورساتك ومتابعة طلابك وتصحيح الأسئلة المقالية.
                  </p>
                  <button
                    onClick={() => {
                      setCurrentView('login');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs transition-colors cursor-pointer"
                  >
                    تسجيل الدخول كمعلم
                  </button>
                </div>
              )
            )}
            {(currentView === 'teacher_add_course' ||
              currentView === 'teacher_students' ||
              currentView === 'teacher_progress' ||
              currentView === 'teacher_grading') && (
              !effectiveTeacher ? (
                <div className="max-w-md mx-auto py-16 text-center space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm" dir="rtl">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
                    <ShieldCheck className="w-8 h-8" />
                  </div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">تسجيل الدخول كمعلم مطلوب</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    هذه الصفحة مخصصة لحسابات المدرسين فقط. يرجى تسجيل الدخول بحساب المعلم أولاً للوصول لصلاحيات إدارة الكورسات والطلاب.
                  </p>
                  <div className="flex flex-col gap-2 pt-2">
                    <button
                      onClick={() => {
                        setCurrentView('login');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs transition-colors cursor-pointer"
                    >
                      تسجيل الدخول كمعلم
                    </button>
                    <button
                      onClick={() => {
                        setCurrentView(defaultFallbackView);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition-colors cursor-pointer"
                    >
                      العودة
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {currentView === 'teacher_add_course' && (
                    <TeacherAddCoursePage
                      currentTeacher={effectiveTeacher}
                      allCourses={courses}
                      onUpdateCourses={handleUpdateCourses}
                      onNavigate={(view) => {
                        setCurrentView(view);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  )}
                  {currentView === 'teacher_students' && (
                    <TeacherStudentsPage
                      currentTeacher={effectiveTeacher}
                      allCourses={courses}
                      allStudents={students}
                      onNavigate={(view) => {
                        setCurrentView(view);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  )}
                  {currentView === 'teacher_progress' && (
                    <TeacherStudentProgressPage
                      currentTeacher={effectiveTeacher}
                      allCourses={courses}
                      allStudents={students}
                      onNavigate={(view) => {
                        setCurrentView(view);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  )}
                  {currentView === 'teacher_grading' && (
                    <TeacherEssayGradingPage
                      currentTeacher={effectiveTeacher}
                      allCourses={courses}
                      allStudents={students}
                      onUpdateStudents={handleUpdateStudents}
                      onNavigate={(view) => {
                        setCurrentView(view);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  )}
                </>
              )
            )}
            {currentView === 'teacher_profile' && (
              (selectedTeacherForView || students.find((s) => s.role === 'teacher')) ? (
                <TeacherShowcaseView
                  teacher={(selectedTeacherForView || students.find((s) => s.role === 'teacher'))!}
                  allTeachers={students.filter((s) => s.role === 'teacher')}
                  courses={courses}
                  currentUser={currentUser}
                  platformSettings={platformSettings}
                  onBack={() => setCurrentView(defaultFallbackView)}
                  onSelectCourse={handleSelectCourse}
                  onSelectTeacher={(teacher) => {
                    setSelectedTeacherForView(teacher);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onDeleteTeacher={handleDeleteTeacherAndCourses}
                />
              ) : (
                <div className="py-20 text-center space-y-4 max-w-md mx-auto bg-white rounded-3xl p-8 border border-slate-200 shadow-xs">
                  <p className="text-slate-700 font-bold text-base">لا يوجد مدرس محدد لعرض صفحته حالياً</p>
                  <button
                    onClick={() => setCurrentView(defaultFallbackView)}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs transition-colors"
                  >
                    العودة للرئيسية
                  </button>
                </div>
              )
            )}
            {currentView === 'parent_portal' && <ParentPortalView parentPhone={currentUser?.phone || ''} linkedStudents={currentUser?.linkedStudents && currentUser.linkedStudents.length > 0 ? currentUser.linkedStudents : students.filter((s) => (s.parentPhone && currentUser?.phone && s.parentPhone.replace(/\s+/g, '') === currentUser.phone.replace(/\s+/g, '')) || (s.fatherPhone && currentUser?.phone && s.fatherPhone.replace(/\s+/g, '') === currentUser.phone.replace(/\s+/g, '')) || (s.motherPhone && currentUser?.phone && s.motherPhone.replace(/\s+/g, '') === currentUser.phone.replace(/\s+/g, '')) || (s.phone && currentUser?.phone && s.phone.replace(/\s+/g, '') === currentUser.phone.replace(/\s+/g, '')))} allCourses={courses} platformSettings={platformSettings} onLogout={handleLogout} onBackToHome={() => setCurrentView(defaultFallbackView)} />}
          </>
        )}
      </main>
      <footer className="mt-auto border-t border-neutral-200 bg-[#F3F4F6] text-[#151515] transition-colors duration-200 dark:border-neutral-800 dark:bg-[#121216] dark:text-neutral-200 theme-surface">
        <div className="w-full px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="space-y-4 md:col-span-8">
              <button
                type="button"
                onClick={() => {
                  setCurrentView(defaultFallbackView);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="cursor-pointer text-right opacity-100"
              >
                <img
                  src="/assets/aistudio/image_b882b595.png"
                  alt="منصة المتفلسفة"
                  className="h-14 sm:h-16 w-auto max-w-full select-none object-contain opacity-100 filter-none brightness-100 saturate-100"
                />
              </button>
              <p className="max-w-lg text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                منصة المتفلسفة التعليمية لتقديم مادة الفلسفة والمنطق للصف الأول الثانوي تحت إشراف أ/ سوزان كريم فهمي، بتنظيم واضح يجمع بين فيديوهات الشرح ومذكرات المراجعة والامتحانات التفاعلية ومتابعة ولي الأمر.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <a
                  href="https://www.facebook.com/profile.php?id=61594492453139"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3 py-1.5 font-bold text-[#151515] transition-colors hover:border-[#1769D2] hover:text-[#1769D2] dark:border-neutral-700 dark:bg-[#18181D] dark:text-neutral-200 dark:hover:border-[#1769D2]"
                  title="صفحة فيسبوك المتفلسفة"
                >
                  <Globe className="h-3.5 w-3.5 text-[#1769D2]" />
                  <span>فيسبوك: المتفلسفة</span>
                </a>
                <a
                  href="https://www.facebook.com/share/g/1KcP6KBSRC/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3 py-1.5 font-bold text-[#151515] transition-colors hover:border-[#1769D2] hover:text-[#1769D2] dark:border-neutral-700 dark:bg-[#18181D] dark:text-neutral-200 dark:hover:border-[#1769D2]"
                  title="جروب طلاب المتفلسفة"
                >
                  <Globe className="h-3.5 w-3.5 text-[#1769D2]" />
                  <span>جروب الطلاب</span>
                </a>
                <a
                  href="https://www.tiktok.com/@almotafalsifa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3 py-1.5 font-bold text-[#151515] transition-colors hover:border-[#E31B23] hover:text-[#E31B23] dark:border-neutral-700 dark:bg-[#18181D] dark:text-neutral-200 dark:hover:border-[#E31B23]"
                  title="تيك توك المتفلسفة"
                >
                  <TikTokIcon className="h-3.5 w-3.5" />
                  <span>تيك توك</span>
                </a>
                <a
                  href="https://wa.me/201040672314"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-bold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white dark:text-emerald-300"
                  title="الدعم الفني للمنصة"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>الدعم الفني</span>
                </a>
              </div>
            </div>

            <div className="space-y-3 text-sm md:col-span-4">
              <p className="font-display font-bold text-[#151515] dark:text-white">أقسام المنصة</p>
              <div className="flex flex-col items-start gap-2.5 text-neutral-600 dark:text-neutral-400">
                {!isAdminUser && !isTeacherUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentView('home');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="cursor-pointer font-semibold transition-colors hover:text-[#E31B23]"
                  >
                    الصفحة الرئيسية
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('courses');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="cursor-pointer font-semibold transition-colors hover:text-[#E31B23]"
                >
                  كافة الكورسات والدروس
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAuth('signup')}
                  className="cursor-pointer font-semibold transition-colors hover:text-[#E31B23]"
                >
                  إنشاء حساب طالب
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenAuth('login')}
                  className="cursor-pointer font-semibold transition-colors hover:text-[#E31B23]"
                >
                  تسجيل الدخول
                </button>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-neutral-200 pt-6 text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} منصة المتفلسفة التعليمية. جميع الحقوق محفوظة.</p>

            <button
              type="button"
              onClick={() => setIsDeveloperFrameOpen(true)}
              className="group inline-flex cursor-pointer flex-wrap items-center gap-2 rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-xs font-bold text-[#151515] transition-colors hover:border-[#E31B23] hover:text-[#E31B23] dark:border-neutral-700 dark:bg-[#18181D] dark:text-neutral-200 dark:hover:border-[#E31B23]"
            >
              <span>تطوير حسام احمد</span>
              <span dir="ltr" className="font-mono text-[11px] text-neutral-500 transition-colors group-hover:text-[#E31B23] dark:text-neutral-400">
                &lt;Developed by=&quot;HOSSAM_AHMED&quot; /&gt;
              </span>
            </button>
          </div>
        </div>
      </footer>
      </div>
      <AuthModal isOpen={isAuthModalOpen} initialMode={authInitialMode} onClose={() => setIsAuthModalOpen(false)} onAuthSuccess={handleAuthSuccess} supportWhatsapp={platformSettings.supportWhatsapp} />
      <AndroidInstallModal isOpen={isAndroidModalOpen} onClose={() => setIsAndroidModalOpen(false)} />
      <FlutterMobileAppPreviewModal isOpen={isFlutterAppModalOpen} onClose={() => setIsFlutterAppModalOpen(false)} currentUser={currentUser} />
      <PrivacyTermsModal isOpen={isPrivacyTermsModalOpen} initialTab={privacyTermsInitialTab} onClose={() => setIsPrivacyTermsModalOpen(false)} />
      <FloatingSupportChat
        currentUser={currentUser}
        platformName={platformSettings.platformName}
        onOpenAdminSupport={() => {
          setAdminRequestedTab('support_chat');
          setAdminTabNonce((n) => n + 1);
          setCurrentView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Concurrent Device / Session Conflict Notification Modal */}
      {sessionConflictNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-[32px] w-full max-w-md shadow-2xl p-6 sm:p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-3xl bg-rose-100 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/40 text-rose-600 flex items-center justify-center mx-auto shadow-sm">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                تنبيه أمان الحساب
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                {sessionConflictNotice}
              </p>
            </div>
            <button
              onClick={() => {
                setSessionConflictNotice(null);
                handleOpenAuth('login');
              }}
              className="w-full py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs transition-all shadow-md cursor-pointer"
            >
              تسجيل الدخول من جديد
            </button>
          </div>
        </div>
      )}
      <DeveloperFrameModal
        open={isDeveloperFrameOpen}
        onClose={() => setIsDeveloperFrameOpen(false)}
      />
      {isAdminUser && themeModalNode}
    </div>
  );
}

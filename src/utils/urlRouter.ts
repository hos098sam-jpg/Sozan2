import { AppView } from '../types';

export interface ParsedAppRoute {
  view: AppView;
  courseId?: string;
  lessonId?: string;
  videoId?: string;
  fileId?: string;
  examId?: string;
  teacherId?: string;
  adminTab?: string;
  isProtectedMediaRoute?: boolean;
  isAuthRequiredRoute?: boolean;
}

export interface CourseMediaRouteParams {
  lessonId?: string;
  videoId?: string;
  fileId?: string;
  examId?: string;
}

const ENTITY_PREFIX_REGEX = /^(course|lesson|sec|section|vid|video|pdf|file|exam|user|teacher)[-_]/i;

/**
 * Strips common internal prefixes (e.g. `course-2140713070631` -> `2140713070631`,
 * `vid_874798` -> `874798`) so URLs stay clean and readable with entity names and IDs.
 */
export function toCleanUrlId(rawId?: string | null): string {
  const val = String(rawId || '').trim();
  if (!val) return '';
  return val.replace(ENTITY_PREFIX_REGEX, '');
}

/**
 * Matches an entity's stored ID against a URL path segment (supports both prefixed and clean numeric IDs).
 */
export function matchesUrlId(entityId?: string | null, urlSegment?: string | null): boolean {
  const rawEntity = String(entityId || '').trim();
  let rawSeg = String(urlSegment || '').trim();
  try {
    rawSeg = decodeURIComponent(rawSeg);
  } catch {}
  if (!rawEntity || !rawSeg) return false;
  if (rawEntity === rawSeg) return true;
  return toCleanUrlId(rawEntity) === toCleanUrlId(rawSeg);
}

/**
 * Parses a browser pathname into an AppView and clean route parameters.
 */
export function parsePathnameToRoute(pathname: string): ParsedAppRoute {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  const segments = cleanPath.split('/').filter(Boolean).map((s) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  });

  if (segments.length === 0) {
    return { view: 'home' };
  }

  const [first, second, third, fourth, fifth, sixth, seventh, eighth] = segments;
  const lowerFirst = first.toLowerCase();

  if (lowerFirst === 'register' || lowerFirst === 'signup') {
    return { view: 'signup' };
  }
  if (lowerFirst === 'login' || lowerFirst === 'signin') {
    return { view: 'login' };
  }
  if (lowerFirst === 'courses') {
    return { view: 'courses' };
  }
  if (lowerFirst === 'forum') {
    return { view: 'forum' };
  }
  if (lowerFirst === 'notifications') {
    return { view: 'notifications', isAuthRequiredRoute: true };
  }
  if (lowerFirst === 'parent-portal' || lowerFirst === 'parent') {
    return { view: 'parent_portal' };
  }
  if (lowerFirst === 'privacy') {
    return { view: 'privacy' };
  }
  if (lowerFirst === 'terms') {
    return { view: 'terms' };
  }
  if (lowerFirst === 'assistant') {
    return { view: 'assistant_workspace', isAuthRequiredRoute: true };
  }

  if (lowerFirst === 'admin') {
    return {
      view: 'admin',
      adminTab: second || undefined,
      isAuthRequiredRoute: true,
    };
  }

  if (lowerFirst === 'teacher') {
    const sub = (second || '').toLowerCase();
    if (!sub || sub === 'dashboard') {
      return { view: 'teacher_dashboard', isAuthRequiredRoute: true };
    }
    if (sub === 'add-course') {
      return { view: 'teacher_add_course', isAuthRequiredRoute: true };
    }
    if (sub === 'students') {
      return { view: 'teacher_students', isAuthRequiredRoute: true };
    }
    if (sub === 'progress') {
      return { view: 'teacher_progress', isAuthRequiredRoute: true };
    }
    if (sub === 'grading') {
      return { view: 'teacher_grading', isAuthRequiredRoute: true };
    }
    return { view: 'teacher_profile', teacherId: second };
  }

  if (lowerFirst === 'userprofile') {
    const sub = (second || '').toLowerCase();
    if (!sub || sub === 'home') {
      return { view: 'student_dashboard', isAuthRequiredRoute: true };
    }
    if (sub === 'account') {
      return { view: 'my_account', isAuthRequiredRoute: true };
    }
    if (sub === 'courses') {
      if (!third) {
        return { view: 'my_courses', isAuthRequiredRoute: true };
      }
      if (third.toLowerCase() === 'course' && fourth) {
        const courseId = fourth;
        // /userprofile/courses/course/:courseId/sections/:lessonId/video/:videoId
        // /userprofile/courses/course/:courseId/sections/:lessonId/files/:fileId
        // /userprofile/courses/course/:courseId/sections/:lessonId/exam/:examId
        if ((fifth || '').toLowerCase() === 'sections' && sixth) {
          const lessonId = sixth;
          const mediaKind = (seventh || '').toLowerCase();
          if (mediaKind === 'video' && eighth) {
            return {
              view: 'course_detail',
              courseId,
              lessonId,
              videoId: eighth,
              isProtectedMediaRoute: true,
              isAuthRequiredRoute: true,
            };
          }
          if ((mediaKind === 'files' || mediaKind === 'file' || mediaKind === 'pdf') && eighth) {
            return {
              view: 'course_detail',
              courseId,
              lessonId,
              fileId: eighth,
              isProtectedMediaRoute: true,
              isAuthRequiredRoute: true,
            };
          }
          if (mediaKind === 'exam' && eighth) {
            return {
              view: 'course_detail',
              courseId,
              lessonId,
              examId: eighth,
              isProtectedMediaRoute: true,
              isAuthRequiredRoute: true,
            };
          }
          return {
            view: 'course_detail',
            courseId,
            lessonId,
          };
        }

        return {
          view: 'course_detail',
          courseId,
        };
      }
    }
  }

  return { view: 'home' };
}

/**
 * Serializes current app view and route state into a clean browser pathname.
 */
export function buildPathFromState(params: {
  view: AppView;
  courseId?: string | null;
  media?: CourseMediaRouteParams | null;
  teacherId?: string | null;
  adminTab?: string | null;
}): string {
  const { view, courseId, media, teacherId, adminTab } = params;

  switch (view) {
    case 'home':
      return '/';
    case 'signup':
      return '/register';
    case 'login':
      return '/login';
    case 'courses':
      return '/courses';
    case 'forum':
      return '/forum';
    case 'notifications':
      return '/notifications';
    case 'parent_portal':
      return '/parent-portal';
    case 'privacy':
      return '/privacy';
    case 'terms':
      return '/terms';
    case 'student_dashboard':
      return '/userprofile/home';
    case 'my_courses':
      return '/userprofile/courses';
    case 'my_account':
      return '/userprofile/account';
    case 'course_detail': {
      const cleanCourse = toCleanUrlId(courseId);
      if (!cleanCourse) return '/courses';
      const base = `/userprofile/courses/course/${encodeURIComponent(cleanCourse)}`;
      const cleanLesson = toCleanUrlId(media?.lessonId);
      if (cleanLesson && media?.videoId) {
        return `${base}/sections/${encodeURIComponent(cleanLesson)}/video/${encodeURIComponent(toCleanUrlId(media.videoId))}`;
      }
      if (cleanLesson && media?.fileId) {
        return `${base}/sections/${encodeURIComponent(cleanLesson)}/files/${encodeURIComponent(toCleanUrlId(media.fileId))}`;
      }
      if (cleanLesson && media?.examId) {
        return `${base}/sections/${encodeURIComponent(cleanLesson)}/exam/${encodeURIComponent(toCleanUrlId(media.examId))}`;
      }
      return base;
    }
    case 'admin':
      return adminTab ? `/admin/${encodeURIComponent(adminTab)}` : '/admin';
    case 'teacher_dashboard':
      return '/teacher/dashboard';
    case 'teacher_add_course':
      return '/teacher/add-course';
    case 'teacher_students':
      return '/teacher/students';
    case 'teacher_progress':
      return '/teacher/progress';
    case 'teacher_grading':
      return '/teacher/grading';
    case 'teacher_profile': {
      const cleanTeacher = toCleanUrlId(teacherId);
      return cleanTeacher ? `/teacher/${encodeURIComponent(cleanTeacher)}` : '/courses';
    }
    case 'assistant_workspace':
      return '/assistant';
    default:
      return '/';
  }
}

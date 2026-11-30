import type {
  Competition,
  Course,
  CourseAccessCode,
  CourseExam,
  CourseLesson,
  ExamQuestion,
  LessonPdf,
  LessonVideo,
  PlatformNotification,
  PlatformSettings,
  StudentExamSubmission,
  User,
  WalletRechargeCode,
} from '../types';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

// ============================================================================
// Protected Course Catalog / Media Split (Row-Level Security Enforcement)
// Public catalog hides video URLs, PDF fileUrls, and exam answer keys.
// Only authenticated enrolled students and staff can read protected_course_media.
// ============================================================================

interface ProtectedVideoMedia {
  url?: string;
  originalUrl?: string;
  vcdnHlsUrl?: string;
  vcdnEmbedUrl?: string;
  vcdnVideoId?: string;
}

interface ProtectedPdfMedia {
  fileUrl?: string;
}

interface ProtectedQuestionKey {
  correctOptionIndex?: number;
  modelAnswer?: string;
  modelAnswerImage?: string;
}

interface ProtectedCourseMediaPayload {
  videos: Record<string, ProtectedVideoMedia>;
  pdfs: Record<string, ProtectedPdfMedia>;
  questionKeys: Record<string, ProtectedQuestionKey>;
}

function sanitizeQuestionsForCatalog(questions: ExamQuestion[] = []): ExamQuestion[] {
  return (questions || []).map((q) => ({
    ...q,
    correctOptionIndex: undefined,
    modelAnswer: '',
    modelAnswerImage: undefined,
  }));
}

function sanitizeExamForCatalog(exam: CourseExam): CourseExam {
  return {
    ...exam,
    questions: sanitizeQuestionsForCatalog(exam.questions),
  };
}

export function splitCourseForSupabase(course: Course): {
  catalog: Course;
  mediaPayload: ProtectedCourseMediaPayload;
} {
  const mediaPayload: ProtectedCourseMediaPayload = {
    videos: {},
    pdfs: {},
    questionKeys: {},
  };

  const collectExamKeys = (exam?: CourseExam) => {
    if (!exam || !Array.isArray(exam.questions)) return;
    exam.questions.forEach((q) => {
      if (!q?.id) return;
      mediaPayload.questionKeys[q.id] = {
        ...(typeof q.correctOptionIndex === 'number' ? { correctOptionIndex: q.correctOptionIndex } : {}),
        ...(q.modelAnswer ? { modelAnswer: q.modelAnswer } : {}),
        ...(q.modelAnswerImage ? { modelAnswerImage: q.modelAnswerImage } : {}),
      };
    });
  };

  const catalogLessons: CourseLesson[] = (course.lessons || []).map((lesson) => {
    const cleanVideos: LessonVideo[] = (lesson.videos || []).map((v: any) => {
      if (v?.id) {
        mediaPayload.videos[v.id] = {
          ...(v.url ? { url: v.url } : {}),
          ...(v.originalUrl ? { originalUrl: v.originalUrl } : {}),
          ...(v.vcdnHlsUrl ? { vcdnHlsUrl: v.vcdnHlsUrl } : {}),
          ...(v.vcdnEmbedUrl ? { vcdnEmbedUrl: v.vcdnEmbedUrl } : {}),
          ...(v.vcdnVideoId ? { vcdnVideoId: v.vcdnVideoId } : {}),
        };
      }
      if (v?.quiz) collectExamKeys(v.quiz);
      return {
        ...v,
        url: '',
        originalUrl: undefined,
        vcdnHlsUrl: undefined,
        vcdnEmbedUrl: undefined,
        vcdnVideoId: undefined,
        ...(v.quiz ? { quiz: sanitizeExamForCatalog(v.quiz) } : {}),
      };
    });

    const cleanPdfs: LessonPdf[] = (lesson.pdfs || []).map((p) => {
      if (p?.id) {
        mediaPayload.pdfs[p.id] = {
          ...(p.fileUrl ? { fileUrl: p.fileUrl } : {}),
        };
      }
      return {
        ...p,
        fileUrl: '',
      };
    });

    const cleanLessonExams: CourseExam[] = (lesson.exams || []).map((ex) => {
      collectExamKeys(ex);
      return sanitizeExamForCatalog(ex);
    });

    return {
      ...lesson,
      videos: cleanVideos,
      pdfs: cleanPdfs,
      exams: cleanLessonExams,
    };
  });

  const cleanCourseExams: CourseExam[] = (course.exams || []).map((ex) => {
    collectExamKeys(ex);
    return sanitizeExamForCatalog(ex);
  });

  const catalog: Course = {
    ...course,
    accessCode: undefined,
    lessons: catalogLessons,
    exams: cleanCourseExams,
  };

  return { catalog, mediaPayload };
}

export function hydrateCourseWithProtectedMedia(
  catalog: Course,
  media?: ProtectedCourseMediaPayload | null
): Course {
  if (!media) return catalog;

  const hydrateExam = (exam: CourseExam): CourseExam => ({
    ...exam,
    questions: (exam.questions || []).map((q) => {
      const k = media.questionKeys?.[q.id];
      if (!k) return q;
      return {
        ...q,
        ...(typeof k.correctOptionIndex === 'number' ? { correctOptionIndex: k.correctOptionIndex } : {}),
        ...(k.modelAnswer ? { modelAnswer: k.modelAnswer } : {}),
        ...(k.modelAnswerImage ? { modelAnswerImage: k.modelAnswerImage } : {}),
      };
    }),
  });

  const hydratedLessons: CourseLesson[] = (catalog.lessons || []).map((lesson) => ({
    ...lesson,
    videos: (lesson.videos || []).map((v: any) => {
      const mv = media.videos?.[v.id];
      const hydratedQuiz = v.quiz ? hydrateExam(v.quiz) : undefined;
      if (!mv) {
        return hydratedQuiz ? { ...v, quiz: hydratedQuiz } : v;
      }
      return {
        ...v,
        url: mv.url || v.url || '',
        ...(mv.originalUrl ? { originalUrl: mv.originalUrl } : {}),
        ...(mv.vcdnHlsUrl ? { vcdnHlsUrl: mv.vcdnHlsUrl } : {}),
        ...(mv.vcdnEmbedUrl ? { vcdnEmbedUrl: mv.vcdnEmbedUrl } : {}),
        ...(mv.vcdnVideoId ? { vcdnVideoId: mv.vcdnVideoId } : {}),
        ...(hydratedQuiz ? { quiz: hydratedQuiz } : {}),
      };
    }),
    pdfs: (lesson.pdfs || []).map((p) => {
      const mp = media.pdfs?.[p.id];
      if (!mp) return p;
      return {
        ...p,
        fileUrl: mp.fileUrl || p.fileUrl || '',
      };
    }),
    exams: (lesson.exams || []).map(hydrateExam),
  }));

  return {
    ...catalog,
    lessons: hydratedLessons,
    exams: (catalog.exams || []).map(hydrateExam),
  };
}

// ============================================================================
// Helpers for Mapping Platform Users <-> public.platform_users
// ============================================================================

function mapRowToUser(row: any): User | null {
  if (!row || !row.id) return null;
  const profile = (row.profile_data && typeof row.profile_data === 'object') ? row.profile_data : {};
  const merged: User = {
    ...profile,
    id: row.id,
    uid: row.auth_uid || profile.uid || row.id,
    email: row.email || profile.email || '',
    phone: row.phone || profile.phone || '',
    name: row.name || profile.name || 'مستخدم المنصة',
    role: row.role || profile.role || 'student',
    status: row.status || profile.status || 'active',
    walletBalance:
      typeof row.wallet_balance === 'number'
        ? row.wallet_balance
        : Number(row.wallet_balance ?? profile.walletBalance ?? 0) || 0,
    enrolledCourseIds: Array.isArray(row.enrolled_course_ids)
      ? row.enrolled_course_ids
      : Array.isArray(profile.enrolledCourseIds)
      ? profile.enrolledCourseIds
      : [],
    registeredAt: profile.registeredAt || new Date().toISOString().split('T')[0],
    schoolYear: profile.schoolYear || 'الصف الأول الثانوي',
    parentPhone: profile.parentPhone || '',
    platform: 'al_motafalsifa',
  };
  delete (merged as any).password;
  return merged;
}

function mapUserToRow(user: User, authUid?: string | null) {
  const cleanProfile = { ...user };
  delete (cleanProfile as any).password;
  return {
    id: user.id,
    ...(authUid ? { auth_uid: authUid } : {}),
    email: (user.email || '').trim().toLowerCase() || null,
    phone: (user.phone || '').trim() || null,
    name: user.name || '',
    role: user.role || 'student',
    status: user.status || 'active',
    wallet_balance: Number(user.walletBalance || 0),
    enrolled_course_ids: Array.isArray(user.enrolledCourseIds) ? user.enrolledCourseIds : [],
    profile_data: cleanProfile,
    updated_at: new Date().toISOString(),
  };
}

// ============================================================================
// Authentication (Supabase Auth + platform_users profile)
// ============================================================================

export async function getSupabaseAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data } = await client.auth.getSession();
    return data?.session?.access_token || null;
  } catch {
    return null;
  }
}

export async function fetchOwnSupabaseProfile(): Promise<User | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data: userData } = await client.auth.getUser();
    const authUser = userData?.user;
    if (!authUser) return null;

    const { data: row, error } = await client
      .from('platform_users')
      .select('*')
      .eq('auth_uid', authUser.id)
      .maybeSingle();

    if (!error && row) {
      return mapRowToUser(row);
    }

    const email = (authUser.email || '').trim().toLowerCase();
    if (email) {
      const { data: byEmail } = await client
        .from('platform_users')
        .select('*')
        .eq('email', email)
        .maybeSingle();
      if (byEmail) {
        try {
          await client
            .from('platform_users')
            .update({ auth_uid: authUser.id })
            .eq('id', byEmail.id);
        } catch {}
        return mapRowToUser({ ...byEmail, auth_uid: authUser.id });
      }
    }

    return null;
  } catch {
    return null;
  }
}

export async function supabaseLoginWithIdentifier(
  identifier: string,
  password: string
): Promise<{ user: User | null; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { user: null };

  const cleanId = identifier.trim();
  const cleanPass = password.trim();
  const cleanDigits = cleanId.replace(/\D/g, '');
  const isSupervisor =
    cleanId.toLowerCase() === 'hos098sam@gmail.com' ||
    cleanId.toLowerCase() === 'ho1029ssam@gmail.com' ||
    cleanDigits === '01040672314';

  const candidateEmails = isSupervisor
    ? ['hos098sam@gmail.com', 'ho1029ssam@gmail.com']
    : cleanId.includes('@')
    ? [cleanId.toLowerCase()]
    : cleanDigits.length >= 10
    ? [`${cleanDigits}@al-motafalsifa.edu`]
    : [];

  for (const email of candidateEmails) {
    try {
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password: cleanPass,
      });
      if (error || !data?.user) continue;

      const authUser = data.user;
      let profile = await fetchOwnSupabaseProfile();

      if (!profile) {
        const lowerEmail = email.toLowerCase();
        const isAdminEmail = lowerEmail === 'hos098sam@gmail.com' || lowerEmail === 'ho1029ssam@gmail.com';
        const isTeacherEmail = lowerEmail === 'almtflsft@gmail.com';
        const meta = (authUser.user_metadata || {}) as Record<string, any>;
        const synthesized: User = {
          id: authUser.id,
          uid: authUser.id,
          name:
            meta.name ||
            (isAdminEmail ? 'إدارة المنصة' : isTeacherEmail ? 'أ/ سوزان كريم فهمي' : 'طالب منصة المتفلسفة'),
          email: lowerEmail,
          phone: meta.phone || (isAdminEmail ? '01040672314' : cleanDigits || ''),
          parentPhone: meta.parentPhone || '',
          schoolYear: 'الصف الأول الثانوي',
          role: isAdminEmail ? 'admin' : isTeacherEmail ? 'teacher' : 'student',
          status: 'active',
          enrolledCourseIds: [],
          walletBalance: 0,
          registeredAt: new Date().toISOString().split('T')[0],
          platform: 'al_motafalsifa',
        };
        await client.from('platform_users').upsert(mapUserToRow(synthesized, authUser.id), { onConflict: 'id' });
        profile = synthesized;
      }

      return { user: profile };
    } catch {}
  }

  return { user: null };
}

export async function supabaseSignupStudent(
  email: string,
  password: string,
  profileData: Partial<User>
): Promise<{ user: User | null; error?: string; needsEmailConfirmation?: boolean }> {
  const client = getSupabaseClient();
  if (!client) return { user: null };

  const cleanEmail = email.trim().toLowerCase();
  const cleanPass = password.trim();

  try {
    const { data, error } = await client.auth.signUp({
      email: cleanEmail,
      password: cleanPass,
      options: {
        data: {
          name: profileData.name || '',
          phone: profileData.phone || '',
          parentPhone: profileData.parentPhone || '',
        },
      },
    });

    if (error) {
      if (/already registered|already exists/i.test(error.message)) {
        return { user: null, error: 'رقم الهاتف أو البريد الإلكتروني هذا مسجل بالفعل. يرجى تسجيل الدخول.' };
      }
      return { user: null, error: error.message };
    }

    const authUser = data?.user;
    if (!authUser) {
      return { user: null, error: 'تعذر إنشاء الحساب عبر Supabase.' };
    }

    const finalUser: User = {
      id: authUser.id,
      uid: authUser.id,
      name: (profileData.name || 'طالب منصة المتفلسفة').trim(),
      firstName: profileData.firstName || '',
      secondName: profileData.secondName || '',
      thirdName: profileData.thirdName || '',
      lastName: profileData.lastName || '',
      email: cleanEmail,
      phone: (profileData.phone || '').trim(),
      parentPhone: (profileData.parentPhone || profileData.fatherPhone || profileData.motherPhone || '').trim(),
      fatherPhone: profileData.fatherPhone || '',
      motherPhone: profileData.motherPhone || '',
      schoolName: profileData.schoolName || '',
      governorate: profileData.governorate || 'السويس',
      educationSystem: profileData.educationSystem || 'عربي',
      division: profileData.division || '',
      gender: profileData.gender || 'ذكر',
      religion: profileData.religion || 'التربية الدينية الإسلامية',
      schoolYear: profileData.schoolYear || 'الصف الأول الثانوي',
      role: 'student',
      status: 'active',
      enrolledCourseIds: [],
      walletBalance: 0,
      examResults: {},
      registeredAt: new Date().toISOString().split('T')[0],
      platform: 'al_motafalsifa',
    };

    if (data.session) {
      await client.from('platform_users').upsert(mapUserToRow(finalUser, authUser.id), { onConflict: 'id' });
    }

    return {
      user: finalUser,
      needsEmailConfirmation: !data.session,
    };
  } catch (err: any) {
    return { user: null, error: err?.message || 'تعذر التسجيل في Supabase.' };
  }
}

export async function supabaseSignOut(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  try {
    await client.auth.signOut();
  } catch {}
}

// ============================================================================
// Courses, Media, Users, Store, Codes & Submissions Sync
// ============================================================================

export async function loadCoursesFromSupabase(): Promise<Course[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data: catalogRows, error } = await client
      .from('courses')
      .select('id, catalog_data, updated_at');

    if (error || !Array.isArray(catalogRows)) return null;

    // Fetch protected media (RLS automatically filters out any course the user is not enrolled in!)
    const mediaMap = new Map<string, ProtectedCourseMediaPayload>();
    try {
      const { data: mediaRows } = await client
        .from('protected_course_media')
        .select('course_id, media_payload');
      if (Array.isArray(mediaRows)) {
        mediaRows.forEach((m: any) => {
          if (m?.course_id && m?.media_payload) {
            mediaMap.set(m.course_id, m.media_payload as ProtectedCourseMediaPayload);
          }
        });
      }
    } catch {}

    return catalogRows
      .map((row: any) => {
        const cat = row?.catalog_data as Course | undefined;
        if (!cat?.id) return null;
        return hydrateCourseWithProtectedMedia(cat, mediaMap.get(cat.id) || null);
      })
      .filter(Boolean) as Course[];
  } catch {
    return null;
  }
}

export async function saveCoursesToSupabase(courses: Course[], deletedCourseIds: string[] = []): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client || !Array.isArray(courses)) return false;

  try {
    const catalogRows: any[] = [];
    const mediaRows: any[] = [];
    const now = new Date().toISOString();

    for (const course of courses) {
      if (!course?.id || deletedCourseIds.includes(course.id)) continue;
      const { catalog, mediaPayload } = splitCourseForSupabase(course);
      catalogRows.push({
        id: course.id,
        catalog_data: catalog,
        updated_at: now,
      });
      mediaRows.push({
        course_id: course.id,
        media_payload: mediaPayload,
        updated_at: now,
      });
    }

    if (catalogRows.length > 0) {
      const { error: catErr } = await client.from('courses').upsert(catalogRows, { onConflict: 'id' });
      if (catErr) return false;
      try {
        await client.from('protected_course_media').upsert(mediaRows, { onConflict: 'course_id' });
      } catch {}
    }

    if (deletedCourseIds.length > 0) {
      try {
        await client.from('courses').delete().in('id', deletedCourseIds);
      } catch {}
    }

    return true;
  } catch {
    return false;
  }
}

export async function deleteCourseFromSupabase(courseId: string): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client || !courseId) return false;
  try {
    const { error } = await client.from('courses').delete().eq('id', courseId);
    return !error;
  } catch {
    return false;
  }
}

export async function loadUsersFromSupabase(isPrivileged: boolean, ownUserId?: string): Promise<User[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    if (isPrivileged) {
      const { data, error } = await client.from('platform_users').select('*');
      if (error || !Array.isArray(data)) return null;
      return data.map(mapRowToUser).filter((u): u is User => Boolean(u));
    }

    const resultMap = new Map<string, User>();

    // 1. Safe non-PII teacher list from public_teachers view (no email, no phone exposed)
    const { data: teacherRows } = await client.from('public_teachers').select('*');
    if (Array.isArray(teacherRows)) {
      teacherRows.forEach((t: any) => {
        if (!t?.id) return;
        resultMap.set(t.id, {
          id: t.id,
          name: t.name || 'معلم المنصة',
          role: 'teacher',
          status: t.status || 'active',
          phone: '',
          parentPhone: '',
          email: '',
          schoolYear: t.school_year || 'الصف الأول الثانوي',
          subject: t.subject || '',
          specialty: t.specialty || '',
          avatarUrl: t.avatar_url || undefined,
          teacherBio: t.teacher_bio || undefined,
          registeredAt: '',
          platform: 'al_motafalsifa',
        });
      });
    }

    // 2. Authenticated student's own profile (strictly restricted by RLS auth_uid = auth.uid())
    if (ownUserId) {
      const { data: ownRows } = await client.from('platform_users').select('*');
      if (Array.isArray(ownRows)) {
        ownRows.forEach((r: any) => {
          const mapped = mapRowToUser(r);
          if (mapped) resultMap.set(mapped.id, mapped);
        });
      }
    }

    return Array.from(resultMap.values());
  } catch {
    return null;
  }
}

export async function saveSingleUserToSupabase(user: User): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client || !user?.id) return false;
  try {
    const { data: sessionData } = await client.auth.getSession();
    const authUid =
      sessionData?.session?.user && (user.id === sessionData.session.user.id || user.email === sessionData.session.user.email)
        ? sessionData.session.user.id
        : undefined;
    const { error } = await client
      .from('platform_users')
      .upsert(mapUserToRow(user, authUid), { onConflict: 'id' });
    return !error;
  } catch {
    return false;
  }
}

export async function saveUsersToSupabase(users: User[]): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client || !Array.isArray(users) || users.length === 0) return false;
  try {
    const rows = users.filter((u) => u?.id).map((u) => mapUserToRow(u));
    if (rows.length === 0) return false;
    const { error } = await client.from('platform_users').upsert(rows, { onConflict: 'id' });
    return !error;
  } catch {
    return false;
  }
}

export async function deleteUserFromSupabase(userId: string): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client || !userId) return false;
  try {
    const { error } = await client.from('platform_users').delete().eq('id', userId);
    return !error;
  } catch {
    return false;
  }
}

export async function loadStoreKeyFromSupabase<T = any>(key: string): Promise<T | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('platform_store')
      .select('data')
      .eq('key', key)
      .maybeSingle();
    if (error || !data) return null;
    return data.data as T;
  } catch {
    return null;
  }
}

export async function saveStoreKeyToSupabase(key: string, data: any): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  try {
    const { error } = await client.from('platform_store').upsert(
      {
        key,
        data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function loadAccessCodesFromSupabase(): Promise<CourseAccessCode[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data, error } = await client.from('access_codes').select('payload, code, course_id, is_used, used_by');
    if (error || !Array.isArray(data)) return null;
    return data.map((row: any) => ({
      ...(row.payload || {}),
      code: row.code,
      courseId: row.course_id || row.payload?.courseId || '',
      isUsed: Boolean(row.is_used),
      ...(row.used_by ? { usedByStudentId: row.used_by } : {}),
    }));
  } catch {
    return null;
  }
}

export async function saveAccessCodesToSupabase(codes: CourseAccessCode[]): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client || !Array.isArray(codes)) return false;
  try {
    const now = new Date().toISOString();
    const rows = codes
      .filter((c) => c?.code)
      .map((c) => ({
        code: c.code.trim().toUpperCase(),
        course_id: c.courseId || null,
        is_used: Boolean(c.isUsed),
        used_by: c.usedByStudentId || null,
        payload: c,
        updated_at: now,
      }));
    if (rows.length === 0) return true;
    const { error } = await client.from('access_codes').upsert(rows, { onConflict: 'code' });
    return !error;
  } catch {
    return false;
  }
}

export async function loadWalletCodesFromSupabase(): Promise<WalletRechargeCode[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data, error } = await client.from('wallet_codes').select('payload, code, amount, is_used, used_by');
    if (error || !Array.isArray(data)) return null;
    return data.map((row: any) => ({
      ...(row.payload || {}),
      code: row.code,
      amount: Number(row.amount || row.payload?.amount || 0),
      isUsed: Boolean(row.is_used),
      ...(row.used_by ? { usedByStudentId: row.used_by } : {}),
    }));
  } catch {
    return null;
  }
}

export async function saveWalletCodesToSupabase(codes: WalletRechargeCode[]): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client || !Array.isArray(codes)) return false;
  try {
    const now = new Date().toISOString();
    const rows = codes
      .filter((c) => c?.code)
      .map((c) => ({
        code: c.code.trim().toUpperCase(),
        amount: Number(c.amount || 0),
        is_used: Boolean(c.isUsed),
        used_by: c.usedByStudentId || null,
        payload: c,
        updated_at: now,
      }));
    if (rows.length === 0) return true;
    const { error } = await client.from('wallet_codes').upsert(rows, { onConflict: 'code' });
    return !error;
  } catch {
    return false;
  }
}

export async function loadSubmissionsFromSupabase(): Promise<StudentExamSubmission[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data, error } = await client.from('exam_submissions').select('payload');
    if (error || !Array.isArray(data)) return null;
    return data.map((r: any) => r.payload).filter(Boolean);
  } catch {
    return null;
  }
}

export async function saveSubmissionsToSupabase(submissions: StudentExamSubmission[]): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client || !Array.isArray(submissions)) return false;
  try {
    const rows = submissions
      .filter((s) => s && (s.submissionId || (s as any).id))
      .map((s) => ({
        id: s.submissionId || (s as any).id,
        student_id: s.studentId || '',
        course_id: s.courseId || null,
        exam_id: s.examId || null,
        payload: s,
      }));
    if (rows.length === 0) return true;
    const { error } = await client.from('exam_submissions').upsert(rows, { onConflict: 'id' });
    return !error;
  } catch {
    return false;
  }
}

// ============================================================================
// Atomic Database RPCs (Wallet Recharge, Access Code Redemption, Course Purchase)
// ============================================================================

export async function redeemWalletCodeViaSupabase(code: string): Promise<{
  success: boolean;
  amount?: number;
  newBalance?: number;
  error?: string;
} | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data, error } = await client.rpc('redeem_wallet_code', { p_code: code });
    if (error) return null;
    return data as any;
  } catch {
    return null;
  }
}

export async function redeemCourseAccessCodeViaSupabase(code: string, courseId: string): Promise<{
  success: boolean;
  courseId?: string;
  enrolledCourseIds?: string[];
  error?: string;
} | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data, error } = await client.rpc('redeem_course_access_code', {
      p_code: code,
      p_course_id: courseId,
    });
    if (error) return null;
    return data as any;
  } catch {
    return null;
  }
}

export async function enrollWithWalletViaSupabase(courseId: string): Promise<{
  success: boolean;
  newBalance?: number;
  enrolledCourseIds?: string[];
  error?: string;
} | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data, error } = await client.rpc('enroll_with_wallet', { p_course_id: courseId });
    if (error) return null;
    return data as any;
  } catch {
    return null;
  }
}

// ============================================================================
// Live Realtime Subscription (Syncs AI Studio <-> sozan.pages.dev Instantly)
// ============================================================================

export function subscribeToSupabaseRealtime(callbacks: {
  onCoursesUpdated?: () => void;
  onUsersUpdated?: () => void;
  onSettingsUpdated?: (settings: PlatformSettings) => void;
  onNotificationsUpdated?: (notifications: PlatformNotification[]) => void;
  onDeletedIdsUpdated?: (deleted: {
    courses?: string[];
    users?: string[];
    exams?: string[];
    notifications?: string[];
    coupons?: string[];
    videos?: string[];
  }) => void;
}): () => void {
  if (!isSupabaseConfigured()) return () => {};
  const client = getSupabaseClient();
  if (!client) return () => {};

  const channel = client
    .channel('al-motafalsifa-realtime-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'courses' },
      () => {
        callbacks.onCoursesUpdated?.();
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'platform_users' },
      () => {
        callbacks.onUsersUpdated?.();
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'platform_store' },
      (payload: any) => {
        const key = payload?.new?.key;
        const val = payload?.new?.data;
        if (!key || val === undefined) return;
        if (key === 'settings' && val?.platformName) {
          callbacks.onSettingsUpdated?.(val as PlatformSettings);
        } else if (key === 'notifications' && Array.isArray(val)) {
          callbacks.onNotificationsUpdated?.(val as PlatformNotification[]);
        } else if (key === 'deleted_ids' && val && typeof val === 'object') {
          callbacks.onDeletedIdsUpdated?.(val);
        }
      }
    )
    .subscribe();

  return () => {
    try {
      client.removeChannel(channel);
    } catch {}
  };
}

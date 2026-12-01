import type { User } from './types';
import { getSupabaseClient, isSupabaseConfigured } from './lib/supabase';
import {
  fetchOwnSupabaseProfile,
  getSupabaseAccessToken,
  subscribeToSupabaseAuthChanges,
  supabaseLoginWithIdentifier,
  supabaseSignOut,
  supabaseSignupStudent,
} from './lib/supabaseSync';
import { getClientAuthToken } from './utils/authToken';
import { getSecureCache } from './utils/secureStorage';

export function getFriendlyAuthErrorMessage(errorCode: string): string {
  const code = String(errorCode || '').toLowerCase();
  if (code.includes('invalid') || code.includes('wrong-password') || code.includes('user-not-found') || code.includes('invalid login credentials')) {
    return 'بيانات تسجيل الدخول غير صحيحة، يرجى التأكد من البريد/رقم الهاتف وكلمة المرور.';
  }
  if (code.includes('already') || code.includes('email-already-in-use')) {
    return 'البريد الإلكتروني مسجل مسبقاً في المنصة، يرجى تسجيل الدخول بدلاً من إنشاء حساب جديد.';
  }
  if (code.includes('weak-password') || code.includes('password')) {
    return 'كلمة المرور ضعيفة، يرجى كتابة كلمة مرور قوية لا تقل عن 6 خانات.';
  }
  if (code.includes('network') || code.includes('fetch')) {
    return 'تعذر الاتصال بالشبكة، يرجى التحقق من اتصالك بالإنترنت والمحاولة مجدداً.';
  }
  if (code.includes('too-many-requests') || code.includes('rate')) {
    return 'تم حظر المحاولات مؤقتاً بسبب تكرار الطلبات الخاطئة، يرجى الانتظار والمحاولة لاحقاً.';
  }
  return 'حدث خطأ أثناء الاتصال بالخادم، يرجى المحاولة مرة أخرى.';
}

let pendingSignupProfile: Partial<User> | null = null;

export function getPendingSignupProfile(): Partial<User> | null {
  return pendingSignupProfile;
}

export async function loginWithEmail(email: string, pass: string): Promise<User | null> {
  if (!isSupabaseConfigured()) return null;
  const res = await supabaseLoginWithIdentifier(email, pass);
  return res.user;
}

export async function signupWithEmail(
  email: string,
  pass: string,
  profileData: Partial<User>
): Promise<{ user: User | null; profile: User | null; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { user: null, profile: null };
  }
  pendingSignupProfile = profileData;
  const res = await supabaseSignupStudent(email, pass, profileData);
  pendingSignupProfile = null;
  return {
    user: res.user,
    profile: res.user,
    error: res.error,
  };
}

export async function resetPassword(email: string) {
  const cleanEmail = email.trim();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('الرجاء إدخال بريد إلكتروني صالح.');
  }
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('سحابة Supabase غير مفعلة حالياً.');
  }
  const { error } = await client.auth.resetPasswordForEmail(cleanEmail);
  if (error) throw new Error(error.message);
}

export async function logoutUser() {
  await supabaseSignOut();
}

export async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const token = await getClientAuthToken();
  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(url, { ...options, headers });
}

export async function fetchUserProfile(uid: string): Promise<User | null> {
  if (isSupabaseConfigured()) {
    const sbProfile = await fetchOwnSupabaseProfile();
    if (sbProfile && (!uid || sbProfile.id === uid || sbProfile.uid === uid)) {
      return sbProfile;
    }
  }
  try {
    const token = await getClientAuthToken();
    if (token) {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.user) return data.user as User;
      }
    }
  } catch {}
  try {
    const cached = getSecureCache<User>('al_motafalsifa_current_user_live');
    if (cached?.data && cached.data.id === uid) return cached.data;
  } catch {}
  return null;
}

export function subscribeToAuthChanges(callback: (user: User | null) => void) {
  return subscribeToSupabaseAuthChanges(callback);
}

export function formatPhoneE164(phone: string): string {
  let clean = phone.trim().replace(/[\s\-\(\)]/g, '');
  if (clean.startsWith('+')) return clean;
  if (clean.startsWith('00')) return '+' + clean.slice(2);
  if (clean.startsWith('01')) return '+2' + clean;
  if (clean.startsWith('1') && clean.length === 10) return '+20' + clean;
  if (clean.startsWith('0')) return '+2' + clean;
  return '+20' + clean;
}

export async function getIdToken(): Promise<string | null> {
  return await getSupabaseAccessToken();
}

export async function getIdTokenFromAuth(): Promise<string | null> {
  return await getSupabaseAccessToken();
}

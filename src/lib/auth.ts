import type { Session } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { t } from '../i18n';
import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

type AuthState = { session: Session | null; ready: boolean };
export const useAuth = create<AuthState>(() => ({ session: null, ready: !supabase }));

if (supabase) {
  supabase.auth.getSession().then(({ data }) => useAuth.setState({ session: data.session, ready: true }));
  supabase.auth.onAuthStateChange((_e, session) => useAuth.setState({ session, ready: true }));
}

export const isAnonymous = (s: Session | null) => !!s?.user?.is_anonymous;
type Result = { ok: true } | { ok: false; error: string };
const fail = (e: unknown): Result => ({ ok: false, error: (e as any)?.message ?? t('Something went wrong. Please try again.') });
const notConfigured = (): Result => ({ ok: false, error: t('Accounts are not set up in this build yet. Your reflections stay on this device.') });

/** Step 1 of email sign-in: sends a 6-digit code (no passwords, no magic-link redirects to configure). */
export async function sendEmailCode(email: string): Promise<Result> {
  if (!supabase) return notConfigured();
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true } });
  return error ? fail(error) : { ok: true };
}
export async function verifyEmailCode(email: string, token: string): Promise<Result> {
  if (!supabase) return notConfigured();
  const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: token.trim(), type: 'email' });
  return error ? fail(error) : { ok: true };
}

async function oauth(provider: 'google' | 'apple'): Promise<Result> {
  if (!supabase) return notConfigured();
  try {
    const redirectTo = Linking.createURL('auth-callback');
    const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo, skipBrowserRedirect: true } });
    if (error || !data.url) return fail(error);
    const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (res.type !== 'success') return { ok: false, error: t('Sign-in was cancelled.') };
    const code = Linking.parse(res.url).queryParams?.code;
    if (typeof code !== 'string') return { ok: false, error: t('Sign-in did not complete. Please try again.') };
    const ex = await supabase.auth.exchangeCodeForSession(code);
    return ex.error ? fail(ex.error) : { ok: true };
  } catch (e) { return fail(e); }
}

export const signInWithGoogle = () => oauth('google');

export async function signInWithApple(): Promise<Result> {
  if (!supabase) return notConfigured();
  if (Platform.OS !== 'ios' || !(await AppleAuthentication.isAvailableAsync())) return oauth('apple');
  try {
    const cred = await AppleAuthentication.signInAsync({ requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL] });
    if (!cred.identityToken) return { ok: false, error: t('Apple did not return a sign-in token.') };
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken });
    return error ? fail(error) : { ok: true };
  } catch (e: any) {
    if (e?.code === 'ERR_REQUEST_CANCELED') return { ok: false, error: t('Sign-in was cancelled.') };
    return fail(e);
  }
}

/** Used only so people without an account can opt in to the assistant (it needs a rate-limit identity). */
export async function ensureSession(): Promise<Result> {
  if (!supabase) return notConfigured();
  if (useAuth.getState().session) return { ok: true };
  // Ask the client itself, not only our in-memory copy: right after launch the stored sign-in may not
  // have loaded yet, and an anonymous sign-in then would replace the person's real account session.
  const { data } = await supabase.auth.getSession();
  if (data.session) { useAuth.setState({ session: data.session, ready: true }); return { ok: true }; }
  const { error } = await supabase.auth.signInAnonymously();
  return error ? fail(error) : { ok: true };
}

export async function signOut() { await supabase?.auth.signOut(); }

/**
 * The admin dashboard signs in with a phone number and password. Supabase's phone sign-in needs an SMS
 * provider, so the number is mapped to a private address that never receives mail; the account is
 * created by the app owner in the database (see docs/ANALYTICS.md).
 */
export const ADMIN_DOMAIN = 'admin.rah-e-tazkiyah.app';
export const adminDigits = (phone: string) => { const d = phone.replace(/\D/g, ''); return d.length > 10 ? d.slice(-10) : d; };
export const adminEmail = (phone: string) => `p${adminDigits(phone)}@${ADMIN_DOMAIN}`;
export const adminPhoneFromEmail = (email?: string | null) => (email?.endsWith(`@${ADMIN_DOMAIN}`) ? email.slice(1, email.indexOf('@')) : email ?? '');

export async function signInAdmin(phone: string, password: string): Promise<Result> {
  if (!supabase) return notConfigured();
  const { error } = await supabase.auth.signInWithPassword({ email: adminEmail(phone), password });
  if (error) return { ok: false, error: /invalid/i.test(error.message) ? t('That number and password don’t match.') : error.message };
  return { ok: true };
}
export async function changePassword(password: string): Promise<Result> {
  if (!supabase) return notConfigured();
  const { error } = await supabase.auth.updateUser({ password });
  return error ? fail(error) : { ok: true };
}

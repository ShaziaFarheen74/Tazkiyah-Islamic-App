/**
 * End-to-end encrypted backup.
 *   recovery phrase (12 words, shown once)  ->  HKDF  ->  AES-256-GCM key
 * The server stores only ciphertext + a non-secret key fingerprint. Without the phrase nobody —
 * including us — can read a backup. Losing the phrase means losing the backup, by design.
 */
import { emptyData, snapshot, useStore } from '@/store/useStore';
import { useAuth, isAnonymous } from './auth';
import { backupKeyFromPhrase, decryptString, encryptString, isValidRecoveryPhrase, keyFingerprint, newRecoveryPhrase, normalisePhrase } from './crypto';
import { t } from '../i18n';
import { supabase } from './supabase';
import { getSecret, setSecret } from './vault';

const PHRASE_KEY = 'muhasaba.recoveryPhrase.v1';
export const getStoredPhrase = () => getSecret(PHRASE_KEY);
export const hasBackupKey = async () => !!(await getStoredPhrase());

export async function createRecoveryPhrase(): Promise<string> {
  const phrase = newRecoveryPhrase();
  await setSecret(PHRASE_KEY, phrase);
  return phrase;
}
export async function forgetRecoveryPhrase() { await setSecret(PHRASE_KEY, null); }

type Result = { ok: true; at?: string } | { ok: false; error: string };

export async function pushBackup(): Promise<Result> {
  const session = useAuth.getState().session;
  if (!supabase || !session || isAnonymous(session)) return { ok: false, error: t('Sign in to keep an encrypted backup.') };
  const phrase = await getStoredPhrase();
  if (!phrase) return { ok: false, error: t('Set a recovery phrase first.') };
  const key = backupKeyFromPhrase(phrase);
  const ciphertext = encryptString(key, JSON.stringify({ v: 1, data: snapshot() }), `backup:${session.user.id}`);
  const at = new Date().toISOString();
  const { error } = await supabase.from('backups').upsert({ user_id: session.user.id, ciphertext, key_check: keyFingerprint(key), schema_version: 1, updated_at: at });
  return error ? { ok: false, error: error.message } : { ok: true, at };
}

export async function backupInfo(): Promise<{ exists: boolean; updatedAt?: string }> {
  const session = useAuth.getState().session;
  if (!supabase || !session) return { exists: false };
  const { data } = await supabase.from('backups').select('updated_at').eq('user_id', session.user.id).maybeSingle();
  return data ? { exists: true, updatedAt: data.updated_at } : { exists: false };
}

/** Restores on a new device: the person types their recovery phrase. */
export async function restoreBackup(phraseInput: string): Promise<Result> {
  const session = useAuth.getState().session;
  if (!supabase || !session) return { ok: false, error: t('Sign in first.') };
  const phrase = normalisePhrase(phraseInput);
  if (!isValidRecoveryPhrase(phrase)) return { ok: false, error: t('That doesn’t look like a valid recovery phrase. Check the spelling and order of the 12 words.') };
  const { data, error } = await supabase.from('backups').select('ciphertext, key_check, updated_at').eq('user_id', session.user.id).maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!data) return { ok: false, error: t('There is no backup for this account yet.') };
  const key = backupKeyFromPhrase(phrase);
  if (data.key_check !== keyFingerprint(key)) return { ok: false, error: t('This recovery phrase doesn’t match your backup.') };
  try {
    const parsed = JSON.parse(decryptString(key, data.ciphertext, `backup:${session.user.id}`));
    const { settings, ...rest } = parsed.data;
    useStore.getState().replaceAll({ ...emptyData(), ...rest, settings: { ...settings, onboarded: true, backup: true } });
    await setSecret(PHRASE_KEY, phrase);
    return { ok: true, at: data.updated_at };
  } catch { return { ok: false, error: t('The backup could not be decrypted.') }; }
}

/** Debounced automatic backup whenever data changes (only if the person switched backup on). */
let timer: ReturnType<typeof setTimeout> | null = null;
let started = false;
export function startAutoBackup() {
  if (started || !supabase) return; started = true;
  useStore.subscribe((s, prev) => {
    if (!s.hydrated || !s.settings.backup || s === prev) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { pushBackup().catch(() => {}); }, 20000);
  });
}

export type DeleteResult = Result | { ok: false; error: string; needsSignIn: true };

/**
 * Deletes the server account (and, via ON DELETE CASCADE, the backup and usage rows).
 * A signed-out person may still have a backup on the server. Rather than report "everything deleted"
 * while it remains, ask them to sign in first, unless they chose to delete only this device.
 */
export async function deleteRemoteAccount(opts: { deviceOnly?: boolean } = {}): Promise<DeleteResult> {
  if (!supabase) return { ok: true };
  const { data: { session } } = await supabase.auth.getSession();
  const realAccount = !!session && !isAnonymous(session);
  if (!realAccount && !opts.deviceOnly) {
    const mayHaveBackup = useStore.getState().settings.backup || (await hasBackupKey());
    if (mayHaveBackup) return { ok: false, needsSignIn: true, error: t('Sign in first so your encrypted backup is deleted too.') };
  }
  if (!session) return { ok: true };
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST', timeout: 30000 });
  if (error) return { ok: false, error: error.message };
  await supabase.auth.signOut();
  return { ok: true };
}

/**
 * The app PIN. It unlocks the app on this device only: it is never sent anywhere.
 * Stored as a salted PBKDF2-SHA256 hash in secure storage (Keychain / Keystore; localStorage on web).
 * A 4–6 digit PIN is short, so the real protection is the attempt limit below, not the hash.
 */
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { utf8ToBytes } from '@noble/hashes/utils.js';
import { fromBase64, randomBytes, toBase64 } from './crypto';
import { getSecret, setSecret } from './vault';

const PIN_KEY = 'rah.pin.v1';
const TRIES_KEY = 'rah.pin.tries.v1';
/** Set while the person is logged in on this device: the app opens without the PIN until they log out. */
const SESSION_KEY = 'rah.session.v1';
const ITERATIONS = 20000;
export const PIN_MIN = 4;
export const PIN_MAX = 6;
/** Free attempts before a pause; each later miss doubles the pause (30 s, 1 min, 2 min … capped at 30 min). */
const FREE_TRIES = 5;

export const isValidPin = (pin: string) => /^\d+$/.test(pin) && pin.length >= PIN_MIN && pin.length <= PIN_MAX;

const derive = (pin: string, salt: Uint8Array, iterations: number) => pbkdf2(sha256, utf8ToBytes(pin), salt, { c: iterations, dkLen: 32 });

function sameBytes(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function setPin(pin: string): Promise<void> {
  if (!isValidPin(pin)) throw new Error('A PIN is 4 to 6 digits.');
  const salt = randomBytes(16);
  const hash = derive(pin, salt, ITERATIONS);
  await setSecret(PIN_KEY, JSON.stringify({ v: 1, salt: toBase64(salt), hash: toBase64(hash), c: ITERATIONS }));
  await setSecret(TRIES_KEY, null);
}

export async function clearPin(): Promise<void> {
  await setSecret(PIN_KEY, null);
  await setSecret(TRIES_KEY, null);
  await setSecret(SESSION_KEY, null);
}

/* ------------------------------ Session ------------------------------ */
// Entering the PIN logs the person in on this device. They stay logged in — through closing the app,
// refreshes and updates — until they choose "Log out" in Profile. Kept in the same secure storage as the PIN.

export async function isLoggedIn(): Promise<boolean> {
  try { return (await getSecret(SESSION_KEY)) === '1'; } catch { return false; }
}
export async function logIn(): Promise<void> {
  try { await setSecret(SESSION_KEY, '1'); } catch { /* worst case the PIN is asked again next time */ }
}

const logoutListeners = new Set<() => void>();
/** Locks the app now; the PIN is asked before it opens again. */
export async function logOut(): Promise<void> {
  try { await setSecret(SESSION_KEY, null); } finally { logoutListeners.forEach(fn => fn()); }
}
export function onLogOut(fn: () => void): () => void {
  logoutListeners.add(fn);
  return () => { logoutListeners.delete(fn); };
}

type Tries = { n: number; until: number };
async function readTries(): Promise<Tries> {
  try { const t = JSON.parse((await getSecret(TRIES_KEY)) ?? ''); return { n: Number(t.n) || 0, until: Number(t.until) || 0 }; }
  catch { return { n: 0, until: 0 }; }
}

/** Seconds to wait before the next try is allowed (0 = now). */
export async function pinWaitSeconds(now = Date.now()): Promise<number> {
  const { until } = await readTries();
  return until > now ? Math.ceil((until - now) / 1000) : 0;
}

export type PinCheck = { ok: true } | { ok: false; waitS: number; missing?: boolean };

export async function verifyPin(pin: string, now = Date.now()): Promise<PinCheck> {
  const tries = await readTries();
  if (tries.until > now) return { ok: false, waitS: Math.ceil((tries.until - now) / 1000) };
  const raw = await getSecret(PIN_KEY);
  if (!raw) return { ok: false, waitS: 0, missing: true };
  let stored: { salt: string; hash: string; c: number };
  try { stored = JSON.parse(raw); } catch { return { ok: false, waitS: 0, missing: true }; }
  if (sameBytes(derive(pin, fromBase64(stored.salt), stored.c || ITERATIONS), fromBase64(stored.hash))) {
    await setSecret(TRIES_KEY, null);
    return { ok: true };
  }
  const n = tries.n + 1;
  const waitS = n < FREE_TRIES ? 0 : Math.min(30 * 2 ** (n - FREE_TRIES), 1800);
  await setSecret(TRIES_KEY, JSON.stringify({ n, until: waitS ? now + waitS * 1000 : 0 }));
  return { ok: false, waitS };
}

import Constants from 'expo-constants';
import { randomUUID } from 'expo-crypto';
import { AppState, Platform } from 'react-native';
import { useStore } from '@/store/useStore';
import { cleanPath } from './usagePath';

/**
 * Usage counts for the app's maker: which screens and features are opened, and when.
 * Only sent while Profile → "Help improve the app" is on. Never includes anything the person wrote:
 * events carry a name, a screen path with ids removed, and the time. City and country are added
 * by the server from the connection, not read from the phone.
 */

export type UsageEvent = { name: string; screen?: string; at: string };

const SITE = process.env.EXPO_PUBLIC_SITE_URL || 'https://rah-e-tazkiyah.vercel.app';
const ENDPOINT = Platform.OS === 'web' ? '/api/track' : `${SITE}/api/track`;
const FLUSH_MS = 15_000;
const MAX_QUEUE = 200;
const BATCH = 100;
/** The same action within this window counts once (a dhikr counter tapped 33 times is one use). */
const ACTION_DEDUPE_MS = 60_000;

let queue: UsageEvent[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let sending = false;
const lastSeen = new Map<string, number>();

function context() {
  const s = useStore.getState().settings;
  if (!s.onboarded || !s.shareUsage) return null;
  let id = s.installId;
  if (!id) { id = randomUUID(); useStore.getState().setSettings({ installId: id }); }
  return { id, name: s.name.trim().slice(0, 40) };
}

/** Record a screen view or an action. Does nothing while sharing is off. */
export function track(name: string, screen?: string) {
  if (!context()) { queue = []; return; }
  const now = Date.now();
  const key = `${name}|${screen ?? ''}`;
  const window = name === 'screen' ? 2_000 : ACTION_DEDUPE_MS;
  if (now - (lastSeen.get(key) ?? 0) < window) return;
  lastSeen.set(key, now);
  queue.push({ name, ...(screen ? { screen: cleanPath(screen) } : null), at: new Date(now).toISOString() });
  if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
  if (!timer) timer = setTimeout(() => { void flush(); }, FLUSH_MS);
}

export async function flush(keepalive = false) {
  if (timer) { clearTimeout(timer); timer = undefined; }
  const ctx = context();
  if (!ctx) { queue = []; return; }
  if (!queue.length || sending) return;
  sending = true;
  const batch = queue.splice(0, BATCH);
  const body = JSON.stringify({ install: { id: ctx.id, name: ctx.name, platform: Platform.OS, appVersion: Constants.expoConfig?.version ?? '' }, events: batch });
  // A closing browser tab only reliably delivers a beacon.
  if (keepalive && Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: 'application/json' }))) {
    sending = false;
    return;
  }
  try {
    const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive });
    // Try again later only when the server had a problem; a refused batch is dropped.
    if (res.status >= 500) queue = [...batch, ...queue].slice(-MAX_QUEUE);
  } catch {
    queue = [...batch, ...queue].slice(-MAX_QUEUE);
  } finally {
    sending = false;
  }
  if (queue.length && !timer) timer = setTimeout(() => { void flush(); }, FLUSH_MS * 4);
}

let started = false;
/** Send what's queued when the app goes to the background or the tab is hidden. */
export function startUsage() {
  if (started) return;
  started = true;
  AppState.addEventListener('change', st => { if (st !== 'active') void flush(true); });
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void flush(true); });
    window.addEventListener('pagehide', () => { void flush(true); });
  }
}

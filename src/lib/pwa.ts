/**
 * Installable web app (PWA) support. Everything here is web-only and does nothing on iOS/Android.
 *
 * - The service worker (dist/sw.js, built by scripts/build-pwa.mjs) keeps the app shell offline.
 *   It is registered in production builds only, so it can never get in the way of development.
 * - `useInstall` powers the "Install Rah-e-Tazkiyah" row in Profile.
 */
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

const isWeb = Platform.OS === 'web';
const g = globalThis as any;

/** Chrome/Edge/Android hand us this event when the app can be installed; we keep it for the button. */
let deferredPrompt: any = null;
let installedNow = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(fn => fn());

function isStandalone(): boolean {
  if (!isWeb) return false;
  try { return !!g.matchMedia?.('(display-mode: standalone)').matches || g.navigator?.standalone === true; } catch { return false; }
}
function isIOS(): boolean {
  if (!isWeb) return false;
  const ua: string = g.navigator?.userAgent ?? '';
  // iPadOS reports itself as a Mac; touch points tell them apart.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (g.navigator?.maxTouchPoints ?? 0) > 1);
}

if (isWeb && typeof g.addEventListener === 'function') {
  g.addEventListener('beforeinstallprompt', (e: any) => { e.preventDefault(); deferredPrompt = e; notify(); });
  g.addEventListener('appinstalled', () => { deferredPrompt = null; installedNow = true; notify(); });
}

export type InstallState = 'unavailable' | 'installed' | 'prompt' | 'ios' | 'manual';
const getState = (): InstallState =>
  !isWeb ? 'unavailable' : installedNow || isStandalone() ? 'installed' : deferredPrompt ? 'prompt' : isIOS() ? 'ios' : 'manual';

/**
 * - `prompt`: the browser can show its own install dialog — call `promptInstall()`.
 * - `ios`: Safari has no dialog; show the "Share → Add to Home Screen" steps.
 * - `manual`: any other browser; show where the install option usually lives.
 * - `installed`: already running as an installed app. `unavailable`: not the web build.
 */
export function useInstall(): InstallState {
  return useSyncExternalStore(fn => { listeners.add(fn); return () => { listeners.delete(fn); }; }, getState, () => 'unavailable' as InstallState);
}

/** Shows the browser's install dialog. Resolves true if the person accepted. */
export async function promptInstall(): Promise<boolean> {
  const e = deferredPrompt;
  if (!e) return false;
  deferredPrompt = null; notify(); // the event can only be used once
  try { e.prompt(); const choice = await e.userChoice; return choice?.outcome === 'accepted'; } catch { return false; }
}

/** Call once at startup. */
export function registerServiceWorker(): void {
  const sw = isWeb ? g.navigator?.serviceWorker : null;
  if (!sw) return;
  if (__DEV__) {
    // A worker left behind by a production build on this address would serve stale files to the dev server.
    sw.getRegistrations?.().then((regs: any[]) => regs.forEach(r => r.unregister())).catch(() => {});
    return;
  }
  const register = () => {
    sw.register('/sw.js').then(keepUpToDate).catch(() => { /* offline support is an extra — never block the app */ });
  };
  if (g.document?.readyState === 'complete') register(); else g.addEventListener('load', register, { once: true });
  // Ask the browser not to clear this site's storage under pressure. The journal lives there.
  g.navigator?.storage?.persist?.().catch(() => {});
}

/** Within this long after opening, nothing has been typed yet, so an update can reload the page at once. */
const FRESH_MS = 15_000;
const UPDATE_CHECK_MS = 30 * 60_000;

/**
 * A new version of the app is downloaded by the browser but, left alone, only takes over once every
 * window of the app has been closed — which an installed app or a pinned tab rarely is. So:
 * - just after opening, a waiting update takes over and the page reloads straight away;
 * - later on, it takes over the next time the app goes to the background, and the page reloads
 *   while it is out of sight. Reflection drafts and everything else live in storage, so nothing is lost.
 * The app also checks for a new version when it comes back to the foreground (at most every 30 min).
 */
function keepUpToDate(reg: any): void {
  const sw = g.navigator.serviceWorker;
  const doc = g.document;
  const started = Date.now();
  // Only a page that already had a worker is being *updated*; the very first install needs no reload.
  const hadController = !!sw.controller;
  let reloading = false;
  let lastCheck = started;

  sw.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    if (Date.now() - started < FRESH_MS || doc?.visibilityState === 'hidden') { reloading = true; g.location.reload(); }
  });

  const activate = () => { if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING'); };
  const whenSafe = () => {
    if (!reg.waiting || !hadController) return;
    if (Date.now() - started < FRESH_MS || doc?.visibilityState === 'hidden') activate();
  };

  whenSafe();
  reg.addEventListener('updatefound', () => {
    const next = reg.installing;
    next?.addEventListener('statechange', () => { if (next.state === 'installed') whenSafe(); });
  });
  doc?.addEventListener('visibilitychange', () => {
    if (doc.visibilityState === 'hidden') { whenSafe(); return; }
    if (Date.now() - lastCheck > UPDATE_CHECK_MS) { lastCheck = Date.now(); reg.update().catch(() => {}); }
  });
}

/** Keeps the browser / title-bar colour in step with the theme chosen inside the app. */
export function setThemeColor(color: string): void {
  if (!isWeb) return;
  try { g.document?.querySelectorAll('meta[name="theme-color"]').forEach((m: any) => m.setAttribute('content', color)); } catch { /* cosmetic only */ }
}

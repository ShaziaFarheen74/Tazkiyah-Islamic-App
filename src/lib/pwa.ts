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
    sw.register('/sw.js', { updateViaCache: 'none' }).then(keepUpToDate).catch(() => { /* offline support is an extra — never block the app */ });
  };
  if (g.document?.readyState === 'complete') register(); else g.addEventListener('load', register, { once: true });
  // Ask the browser not to clear this site's storage under pressure. The journal lives there.
  g.navigator?.storage?.persist?.().catch(() => {});
}

/** Within this long after opening, nothing has been typed yet, so an update can reload the page at once. */
const FRESH_MS = 15_000;
const UPDATE_CHECK_MS = 30 * 60_000;

/**
 * Is this page already running the newest version? The service worker caches the newest build's
 * files, so if the main script of this page is in the cache, the page needs no reload.
 */
async function runningLatest(): Promise<boolean> {
  try {
    // The new worker takes over before it has cleared the old version's files; wait until it has.
    const ctl = g.navigator.serviceWorker.controller;
    if (ctl && ctl.state !== 'activated') {
      await new Promise<void>(done => {
        const t = setTimeout(done, 10_000);
        ctl.addEventListener('statechange', () => { if (ctl.state === 'activated' || ctl.state === 'redundant') { clearTimeout(t); done(); } });
      });
    }
    const scripts: any[] = Array.from(g.document?.scripts ?? []);
    const main = scripts.map(s => s.src as string).filter(src => src && src.includes('/_expo/static/js/')).pop();
    if (!main) return false;
    return !!(await g.caches?.match(new URL(main).pathname));
  } catch { return false; }
}

/**
 * Keeps an open or installed copy of the web app on the newest deployment, with no reinstalling.
 * - A refresh, or opening the app, loads the newest page from the server (see sw.template.js).
 * - The newest files are then downloaded for offline use, and that version takes over: at once if
 *   the app was only just opened, otherwise the next time it goes to the background.
 * - If the page on screen is older than what just took over, it reloads — at once if just opened,
 *   otherwise out of sight when the app is next in the background. Drafts live in storage, so
 *   nothing is lost.
 * - The app also checks for a new version when it returns to the foreground (at most every 30 min).
 */
function keepUpToDate(reg: any): void {
  const sw = g.navigator.serviceWorker;
  const doc = g.document;
  const started = Date.now();
  // Only a page that already had a worker is being *updated*; the very first install needs no reload.
  const hadController = !!sw.controller;
  let reloading = false;
  let reloadWhenHidden = false;
  let lastCheck = started;
  const fresh = () => Date.now() - started < FRESH_MS;
  const hidden = () => doc?.visibilityState === 'hidden';
  const reload = () => { if (!reloading) { reloading = true; g.location.reload(); } };

  sw.addEventListener('controllerchange', async () => {
    if (!hadController || reloading) return;
    if (await runningLatest()) return;
    if (fresh() || hidden()) reload(); else reloadWhenHidden = true;
  });

  const whenSafe = () => {
    if (!reg.waiting || !hadController) return;
    if (fresh() || hidden()) reg.waiting.postMessage('SKIP_WAITING');
  };

  whenSafe();
  reg.addEventListener('updatefound', () => {
    const next = reg.installing;
    next?.addEventListener('statechange', () => { if (next.state === 'installed') whenSafe(); });
  });
  doc?.addEventListener('visibilitychange', () => {
    if (hidden()) { if (reloadWhenHidden) reload(); else whenSafe(); return; }
    if (Date.now() - lastCheck > UPDATE_CHECK_MS) { lastCheck = Date.now(); reg.update().catch(() => {}); }
  });
}

/** Keeps the browser / title-bar colour in step with the theme chosen inside the app. */
export function setThemeColor(color: string): void {
  if (!isWeb) return;
  try { g.document?.querySelectorAll('meta[name="theme-color"]').forEach((m: any) => m.setAttribute('content', color)); } catch { /* cosmetic only */ }
}

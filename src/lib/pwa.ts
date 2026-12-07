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
  const register = () => { sw.register('/sw.js').catch(() => { /* offline support is an extra — never block the app */ }); };
  if (g.document?.readyState === 'complete') register(); else g.addEventListener('load', register, { once: true });
  // Ask the browser not to clear this site's storage under pressure. The journal lives there.
  g.navigator?.storage?.persist?.().catch(() => {});
}

/** Keeps the browser / title-bar colour in step with the theme chosen inside the app. */
export function setThemeColor(color: string): void {
  if (!isWeb) return;
  try { g.document?.querySelectorAll('meta[name="theme-color"]').forEach((m: any) => m.setAttribute('content', color)); } catch { /* cosmetic only */ }
}

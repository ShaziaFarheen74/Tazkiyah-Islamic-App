/**
 * Quiet touch feedback for the dhikr counters.
 * Native uses expo-haptics; on the web (and the installed PWA) it falls back to the Vibration
 * API where the browser has one. Feedback is a nicety — it must never throw or block a tap.
 */
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

function vibrate(pattern: number | number[]) {
  try { (globalThis as any).navigator?.vibrate?.(pattern); } catch { /* not supported — stay silent */ }
}

/** One light tick for each count. */
export function hapticTap() {
  if (Platform.OS === 'web') { vibrate(15); return; }
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** A soft double pulse when a count is complete. */
export function hapticComplete() {
  if (Platform.OS === 'web') { vibrate([20, 90, 20]); return; }
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

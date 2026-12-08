import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { t } from '@/i18n';
import { addDays, fromKey, todayKey, WEEKDAYS_SHORT } from '@/lib/dates';

/** Stable empty references — never return a fresh `{}` / `[]` from a zustand selector. */
export const EMPTY_OBJ: Record<string, never> = Object.freeze({}) as Record<string, never>;
export const EMPTY_ARR: never[] = Object.freeze([]) as unknown as never[];

/** The last 7 days ending today, oldest first, with short labels (in the app's language: call while rendering). */
export function lastSevenDays(today = todayKey()) {
  return Array.from({ length: 7 }, (_, i) => {
    const key = addDays(today, i - 6);
    return { key, label: i === 6 ? t('Today') : t(WEEKDAYS_SHORT[fromKey(key).getDay()]), isToday: i === 6 };
  });
}

/**
 * Today's local day key, kept current while the screen stays open: it is checked again when the
 * app returns to the foreground and twice a minute, so anything kept "per day" turns over at
 * local midnight without a restart.
 */
export function useTodayKey(): string {
  const [key, setKey] = useState(todayKey);
  useEffect(() => {
    const check = () => setKey(todayKey());
    const timer = setInterval(check, 30_000);
    const sub = AppState.addEventListener('change', st => { if (st === 'active') check(); });
    return () => { clearInterval(timer); sub.remove(); };
  }, []);
  return key;
}

import { addDays, fromKey, todayKey, WEEKDAYS_SHORT } from '@/lib/dates';

/** Stable empty references — never return a fresh `{}` / `[]` from a zustand selector. */
export const EMPTY_OBJ: Record<string, never> = Object.freeze({}) as Record<string, never>;
export const EMPTY_ARR: never[] = Object.freeze([]) as unknown as never[];

/** The last 7 days ending today, oldest first, with short labels. */
export function lastSevenDays(today = todayKey()) {
  return Array.from({ length: 7 }, (_, i) => {
    const key = addDays(today, i - 6);
    return { key, label: i === 6 ? 'Today' : WEEKDAYS_SHORT[fromKey(key).getDay()], isToday: i === 6 };
  });
}

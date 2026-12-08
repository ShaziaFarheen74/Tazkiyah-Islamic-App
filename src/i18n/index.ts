/**
 * Translations. The English text itself is the key:  t('Save')  →  'محفوظ کریں' in Urdu.
 *
 *  - Values with placeholders:  t('{n} pages', { n: 3 }).  Plurals are separate keys:
 *    t(n === 1 ? '{n} page' : '{n} pages', { n }).
 *  - Call t() while rendering (or in a function called then), never at module top level:
 *    the language can change while the app runs, and the whole screen tree re-renders when it does.
 *  - Missing keys fall back to English, so nothing ever shows blank.
 *  - Qur’an and ḥadīth text is never translated here by hand: its Urdu comes word for word from
 *    published translations (src/i18n/ur/scripture.ts, checked by tests/i18n.test.ts).
 *
 * Run `npx tsx tests/i18n-check.ts` to list texts that still need a translation.
 */
import type { Lang } from './lang';
import { ROMAN } from './roman';
import { UR } from './ur';

export { LANGUAGES, normaliseLang, type Lang } from './lang';

let current: Lang = 'en';
const DICTS: Record<Exclude<Lang, 'en'>, Record<string, string>> = { ur: UR, roman: ROMAN };

export function setLang(l: Lang) { current = l; }
export const getLang = (): Lang => current;
/** Urdu is written right to left; Roman Urdu and English left to right. */
export const isRTL = (l: Lang = current) => l === 'ur';

const fill = (s: string, vars?: Record<string, string | number>) =>
  vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;

/** The text in the current language (English when there is no translation yet). */
export function t(en: string, vars?: Record<string, string | number>): string {
  if (current === 'en' || !en) return fill(en, vars);
  return fill(DICTS[current][en] ?? en, vars);
}

/**
 * A title the user saved (a goal or duʿāʾ). It is stored in English when it came from the library, so it
 * still matches after a language change; shown here in the current language. A title the user typed
 * stays exactly as typed. "Al-Ghaffār (The Ever-Forgiving)" translates the meaning in brackets.
 */
export function tTitle(s: string): string {
  if (current === 'en' || !s) return s;
  const d = DICTS[current];
  if (s in d) return d[s];
  const m = s.match(/^(.+) \((.+)\)$/);
  return m && m[2] in d ? `${m[1]} (${d[m[2]]})` : s;
}

/** True when the current language has its own wording for this text. */
export const hasT = (en: string) => current === 'en' || en in DICTS[current];

/** The dictionary for a language (tests and the completeness check use this). */
export const dictFor = (l: Exclude<Lang, 'en'>) => DICTS[l];

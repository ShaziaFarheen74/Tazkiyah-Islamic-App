/** Date helpers. All user data is keyed by local calendar day: "YYYY-MM-DD". */
import { getLang, t } from '../i18n';

/* The English names below are data (other code reads them); the fmt* helpers translate them as they format. */
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_SHORT = MONTHS.map(m => m.slice(0, 3));
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const WEEKDAYS_SHORT = WEEKDAYS.map(d => d.slice(0, 3));

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k: string, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const todayKey = () => dayKey(new Date());
export const daysBetween = (a: string, b: string) => Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86400000);
/** Weeks run Sunday → Saturday, as in the weekly reflection screen. */
export const weekStartKey = (k: string = todayKey()) => addDays(k, -fromKey(k).getDay());
export const weekKeys = (start: string) => Array.from({ length: 7 }, (_, i) => addDays(start, i));

export const fmtTime = (d: Date) => {
  const h = d.getHours(), m = d.getMinutes();
  return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'pm' : 'am'}`;
};
export const fmtMinutes = (min: number) => { const d = new Date(); d.setHours(Math.floor(min / 60) % 24, min % 60, 0, 0); return fmtTime(d); };
/** "Saturday 5 December" */
export const fmtLong = (k: string) => { const d = fromKey(k); return `${t(WEEKDAYS[d.getDay()])} ${d.getDate()} ${t(MONTHS[d.getMonth()])}`; };
/** "Friday, 4 December 2026" */
export const fmtFull = (k: string) => { const d = fromKey(k); return `${t(WEEKDAYS[d.getDay()])}${getLang() === 'ur' ? '،' : ','} ${d.getDate()} ${t(MONTHS[d.getMonth()])} ${d.getFullYear()}`; };
/** "4 Dec" */
export const fmtShort = (k: string) => { const d = fromKey(k); return `${d.getDate()} ${t(MONTHS_SHORT[d.getMonth()])}`; };
/** "Fri 4 Dec" */
export const fmtDayShort = (k: string) => { const d = fromKey(k); return `${t(WEEKDAYS_SHORT[d.getDay()])} ${d.getDate()} ${t(MONTHS_SHORT[d.getMonth()])}`; };
export const partOfDay = (d = new Date()): 'morning' | 'evening' => (d.getHours() < 14 ? 'morning' : 'evening');
export const greeting = (d = new Date()) => { const h = d.getHours(); return h < 12 ? t('Good morning') : h < 17 ? t('Good afternoon') : t('Good evening'); };

/* ------------------------------------------------------------------ *
 * Hijri calendar. Uses the tabular (arithmetical) Islamic calendar with a
 * user-adjustable day offset, because actual month starts depend on moon
 * sighting. The UI always says "expected around" for future dates.
 * ------------------------------------------------------------------ */
export const HIJRI_MONTHS = ['Muḥarram', 'Ṣafar', 'Rabīʿ al-Awwal', 'Rabīʿ al-Thānī', 'Jumādā al-Ūlā', 'Jumādā al-Ākhirah', 'Rajab', 'Shaʿbān', 'Ramaḍān', 'Shawwāl', 'Dhū al-Qaʿdah', 'Dhū al-Ḥijjah'];
const ISLAMIC_EPOCH = 1948439.5;
const gregorianToJD = (y: number, m: number, d: number) => {
  const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045 - 0.5;
};
const jdToGregorian = (jd: number) => {
  const z = Math.floor(jd + 0.5), a = z + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
  const d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
  return new Date(100 * b + d - 4800 + Math.floor(m / 10), m + 3 - 12 * Math.floor(m / 10) - 1, e - Math.floor((153 * m + 2) / 5) + 1);
};
const islamicToJD = (y: number, m: number, d: number) => d + Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 + Math.floor((3 + 11 * y) / 30) + ISLAMIC_EPOCH - 1;

export type Hijri = { year: number; month: number; day: number };
export function toHijri(date: Date, offsetDays = 0): Hijri {
  const jd = Math.floor(gregorianToJD(date.getFullYear(), date.getMonth() + 1, date.getDate()) + offsetDays) + 0.5;
  const year = Math.floor((30 * (jd - ISLAMIC_EPOCH) + 10646) / 10631);
  const month = Math.min(12, Math.ceil((jd - (29 + islamicToJD(year, 1, 1))) / 29.5) + 1);
  const day = Math.round(jd - islamicToJD(year, month, 1)) + 1;
  return { year, month, day };
}
export function fromHijri(h: Hijri, offsetDays = 0): Date {
  return jdToGregorian(islamicToJD(h.year, h.month, h.day) - offsetDays);
}
export const fmtHijri = (h: Hijri) => `${h.day} ${t(HIJRI_MONTHS[h.month - 1])} ${h.year}`;

/** Next occurrence (today or later) of a Hijri month/day. */
export function nextHijriDate(month: number, day: number, from = new Date(), offset = 0): { date: Date; year: number } {
  const h = toHijri(from, offset);
  let year = h.year;
  if (h.month > month || (h.month === month && h.day > day)) year += 1;
  return { date: fromHijri({ year, month, day }, offset), year };
}

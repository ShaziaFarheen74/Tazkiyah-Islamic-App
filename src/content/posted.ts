/**
 * Content the admin posts from the app (tables public.posted_duas and public.posted_hadith).
 * Pure: the row shapes, turning a posted duʿāʾ into a library item, and choosing today's ḥadīth.
 * Fetching and caching live in src/lib/postedContent.ts.
 */
import type { DuaCat, LibDua, Reminder } from './types';

export type PostedDuaRow = {
  id: string; title: string; cat: DuaCat; ar: string; tr: string; en: string; context: string | null;
  cite: string; grade: string; weak: boolean; dhikr: boolean; dhikr_target: number | null;
  hidden: boolean; created_at: string; updated_at: string;
};
export type PostedHadithRow = {
  id: string; text: string; ar: string | null; who: string; src: string; show_on: string | null;
  hidden: boolean; created_at: string; updated_at: string;
};

/** An admin edit to a built-in duʿāʾ (table public.dua_overrides). A null field keeps the built-in text. */
export type DuaOverrideRow = {
  dua_id: string; title: string | null; ar: string | null; tr: string | null; en: string | null;
  hidden: boolean; updated_at: string;
};
export type OverrideField = 'title' | 'ar' | 'tr' | 'en';
export const OVERRIDE_FIELDS: OverrideField[] = ['title', 'ar', 'tr', 'en'];

/** A built-in duʿāʾ with the admin's edit applied, or null when the admin hid it. */
export function applyOverride(d: LibDua, o: DuaOverrideRow | undefined): LibDua | null {
  if (!o) return d;
  if (o.hidden) return null;
  const out = { ...d };
  for (const f of OVERRIDE_FIELDS) { const v = o[f]?.trim(); if (v) out[f] = v; }
  return out;
}

/** Categories a posted duʿāʾ can go under (the Names of Allah are a fixed list). */
export const POSTABLE_CATS: DuaCat[] = ['forgiveness', 'salawat', 'hardship', 'provision', 'nafs', 'morning', 'kalimah'];

/** How long a posted duʿāʾ carries the "New" tag. */
export const NEW_FOR_DAYS = 14;

export const postedDuaId = (rowId: string) => `p:${rowId}`;

export function toLibDua(r: PostedDuaRow): LibDua {
  const d: LibDua = {
    id: postedDuaId(r.id), title: r.title.trim(), cats: [r.cat],
    ar: r.ar.trim(), tr: r.tr.trim(), en: r.en.trim(),
    cite: r.cite.trim(), grade: r.grade.trim(), keys: [], postedAt: r.created_at,
  };
  if (r.context?.trim()) d.context = r.context.trim();
  if (r.weak) d.weak = true;
  if (r.dhikr) d.dhikr = r.dhikr_target ?? null;
  return d;
}

export function isNew(postedAt: string | undefined, now = Date.now()): boolean {
  if (!postedAt) return false;
  const t = Date.parse(postedAt);
  return Number.isFinite(t) && now - t < NEW_FOR_DAYS * 86400000;
}

/* ------------------------------------------------------------ daily ḥadīth */

/** Days since 1970 for a YYYY-MM-DD key, independent of time zone. */
export function dayOf(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}
/** The local calendar day an ISO time falls on, as YYYY-MM-DD. */
export function localKey(iso: string): string {
  const t = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
}

const asReminder = (h: PostedHadithRow): Reminder => ({ text: h.text.trim(), who: h.who.trim(), src: h.src.trim(), ...(h.ar?.trim() ? { ar: h.ar.trim() } : {}) });

/**
 * Today's ḥadīth, the same on every device:
 *  1. one the admin pinned to this date;
 *  2. otherwise a newly posted one: each undated post gets its own day, from the day it was posted
 *     (the next free day if that is taken), so a new post is shown at once and none is skipped;
 *  3. otherwise the next in turn from the starter set and every undated post.
 */
export function pickDailyHadith(todayKey: string, starter: Reminder[], posts: PostedHadithRow[]): Reminder {
  const live = posts.filter(p => !p.hidden);
  const pinned = live.filter(p => p.show_on === todayKey).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  if (pinned) return asReminder(pinned);

  const today = dayOf(todayKey);
  const pinnedDays = new Set(live.filter(p => p.show_on).map(p => dayOf(p.show_on!)));
  const undated = live.filter(p => !p.show_on).sort((a, b) => a.created_at.localeCompare(b.created_at));
  let last = -Infinity;
  for (const p of undated) {
    let d = Math.max(dayOf(localKey(p.created_at)), last + 1);
    while (pinnedDays.has(d)) d++;
    last = d;
    if (d === today) return asReminder(p);
  }

  const all = [...starter, ...undated.map(asReminder)];
  return all[((today % all.length) + all.length) % all.length];
}

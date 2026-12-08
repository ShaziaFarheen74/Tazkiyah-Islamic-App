import { JOURNEYS } from '@/content/library';
import { addDays, dayKey, fmtShort, fromKey, MONTHS, todayKey, weekStartKey } from '@/lib/dates';
import { fmtCount } from '@/store/dhikr';
import { t } from '@/i18n';
import type { Data, Entry } from '@/store/types';

export type TLType = 'reflection' | 'worship' | 'dua' | 'intention' | 'growth';
export type TLItem = { key: string; date: string; sort: string; type: TLType; icon: string; kind: string; title: string; body: string; href?: string };
export type TLGroup = { label: string; items: TLItem[] };

const isDayKey = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The person's own words from an entry: the note body, or the first written answer. */
export function excerpt(e: Entry): string {
  if (e.body?.trim()) return e.body.trim().replace(/\s+/g, ' ');
  const qa = e.qa.find(q => q.text?.trim());
  if (qa) return qa.text.trim();
  return e.intention?.trim() ?? '';
}

type Source = Pick<Data, 'entries' | 'intentions' | 'quran' | 'adhkar' | 'journeys' | 'duas' | 'weekly' | 'verses' | 'customDhikrGoals'>;

/** The timeline is derived from what the person has recorded — nothing extra is stored for it. */
export function buildTimeline(d: Source): TLItem[] {
  const today = todayKey();
  const items: TLItem[] = [];

  for (const e of d.entries) {
    items.push({ key: `e-${e.id}`, date: e.date, sort: `${e.date}T${e.createdAt.slice(11)}`, type: 'reflection', icon: e.type === 'muhasaba' ? 'bedtime' : 'edit_note', kind: e.type === 'muhasaba' ? t('Muhasaba') : t('Note'), title: e.title || (e.type === 'muhasaba' ? t('Evening reflection') : t('Private note')), body: excerpt(e), href: `/entry/${e.id}` });
  }
  // Intentions sit on the day they were written (the evening before the day they are for).
  for (const [forDay, it] of Object.entries(d.intentions)) {
    const written = it.createdAt ? dayKey(new Date(it.createdAt)) : forDay;
    const date = written <= today ? written : today;
    items.push({ key: `i-${forDay}`, date, sort: `${date}T23:59`, type: 'intention', icon: 'flag', kind: t('Intention'), title: it.text, body: '' });
  }
  const unit = d.quran.unit;
  for (const [day, n] of Object.entries(d.quran.log)) {
    if (!n) continue;
    const title = unit === 'Minutes' ? t(n === 1 ? 'Read for {n} minute' : 'Read for {n} minutes', { n }) : unit === 'Pages' ? t(n === 1 ? 'Read {n} page' : 'Read {n} pages', { n }) : t('Read {n} āyāt', { n });
    items.push({ key: `q-${day}`, date: day, sort: `${day}T12:00`, type: 'worship', icon: 'menu_book', kind: t('Qur’an'), title, body: day === today && d.quran.position ? d.quran.position : '' });
  }
  for (const v of d.verses) {
    if (!isDayKey(v.date)) continue;
    items.push({ key: `v-${v.id}`, date: v.date, sort: `${v.date}T12:30`, type: 'worship', icon: 'menu_book', kind: t('Qur’an'), title: t('Carrying {ref}', { ref: v.ref }), body: v.lesson || v.text });
  }
  for (const [day, a] of Object.entries(d.adhkar)) {
    const m = Object.values(a.morning ?? {}).some(Boolean), ev = Object.values(a.evening ?? {}).some(Boolean);
    if (!m && !ev) continue;
    items.push({ key: `z-${day}`, date: day, sort: `${day}T06:00`, type: 'worship', icon: 'light_mode', kind: t('Dhikr'), title: m && ev ? t('Morning and evening adhkār') : m ? t('Morning adhkār') : t('Evening adhkār'), body: '' });
  }
  // A completed dhikr goal appears only if the person chose to note it here.
  for (const g of d.customDhikrGoals) {
    if (g.status !== 'completed' || !g.milestone || !g.completedAt) continue;
    const at = new Date(g.completedAt);
    if (Number.isNaN(at.getTime())) continue;
    const date = dayKey(at);
    items.push({ key: `g-${g.id}`, date, sort: `${date}T18:00`, type: 'worship', icon: 'auto_awesome', kind: t('Dhikr'), title: t('Completed “{title}”', { title: g.title }), body: t('{count} recited, at your own pace.', { count: fmtCount(g.currentCount) }), href: '/ibadah?section=zikr' });
  }
  for (const [id, day] of Object.entries(d.journeys.started)) {
    const J = JOURNEYS.find(j => j.id === id);
    if (!J || !isDayKey(day)) continue;
    items.push({ key: `j-${id}`, date: day, sort: `${day}T09:00`, type: 'growth', icon: 'spa', kind: t('Journey'), title: t('Began “{title}”', { title: t(J.title) }), body: t('Objective: {objective}', { objective: lowerFirst(t(J.objective)) }), href: `/journey-detail/${id}` });
  }
  for (const x of d.duas) {
    if (!isDayKey(x.updated)) continue;
    items.push({ key: `d-${x.id}`, date: x.updated, sort: `${x.updated}T10:00`, type: 'dua', icon: 'favorite', kind: t('Duʿāʾ'), title: t('Saved “{title}”', { title: x.title }), body: '', href: '/ibadah?section=dua' });
  }
  for (const [ws, w] of Object.entries(d.weekly)) {
    const end = addDays(ws, 6);
    const date = w.savedAt ? dayKey(new Date(w.savedAt)) : end;
    const a = fromKey(ws), b = fromKey(end);
    const range = a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${t(MONTHS[b.getMonth()])}` : `${fmtShort(ws)} – ${fmtShort(end)}`;
    items.push({ key: `w-${ws}`, date, sort: `${date}T21:30`, type: 'growth', icon: 'auto_stories', kind: t('Weekly reflection'), title: t('Week of {range}', { range }), body: w.obs ? `“${w.obs}”` : '', href: '/reflect?section=weekly' });
  }
  // Milestones — described, never celebrated as streaks.
  const firstM = d.entries.filter(e => e.type === 'muhasaba').reduce<Entry | null>((a, e) => (!a || e.date < a.date ? e : a), null);
  if (firstM) {
    const words = excerpt(firstM);
    items.push({ key: 'ms-first', date: firstM.date, sort: `${firstM.date}T00:01`, type: 'growth', icon: 'flag', kind: t('Milestone'), title: t('Your first muhasaba (self-reflection)'), body: words ? `“${words}”` : '' });
    const month = addDays(firstM.date, 30);
    if (month <= today) {
      const f = fromKey(firstM.date);
      items.push({ key: 'ms-month', date: month, sort: `${month}T00:01`, type: 'growth', icon: 'auto_awesome', kind: t('Milestone'), title: t('One month of reflecting'), body: t('Your first muhasaba was on {date}.', { date: `${f.getDate()} ${t(MONTHS[f.getMonth()])}` }) });
    }
  }
  return items.sort((a, b) => b.sort.localeCompare(a.sort));
}

export function groupTimeline(items: TLItem[]): TLGroup[] {
  const thisWeek = weekStartKey(todayKey()), lastWeek = addDays(thisWeek, -7);
  const groups: TLGroup[] = [];
  for (const it of items) {
    const d = fromKey(it.date);
    const label = it.date >= thisWeek ? t('This week') : it.date >= lastWeek ? t('Last week') : `${t(MONTHS[d.getMonth()])} ${d.getFullYear()}`;
    let g = groups.find(x => x.label === label);
    if (!g) { g = { label, items: [] }; groups.push(g); }
    g.items.push(it);
  }
  return groups;
}

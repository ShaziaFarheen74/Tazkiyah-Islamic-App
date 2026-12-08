import { SEASONS } from '@/content/library';
import type { Season } from '@/content/types';
import { t } from '@/i18n';
import { dayKey, daysBetween, MONTHS, nextHijriDate, toHijri, todayKey } from '@/lib/dates';

export type SeasonInfo = {
  season: Season;
  /** Name without the hard-coded year from the content file. */
  shortName: string;
  /** Name with the computed Hijri year where relevant, in the app's language. */
  name: string;
  /** In the app's language. */
  when: string;
  /** Days until it begins (0 when active or today); null when it has no date. */
  daysAway: number | null;
  active: boolean;
  /** 1-based day of Ramadan when active. */
  ramadanDay: number | null;
};

const fmtDate = (d: Date) => `${d.getDate()} ${t(MONTHS[d.getMonth()])} ${d.getFullYear()}`;
const strip = (name: string) => name.replace(/ 14\d\d$/, '');

/**
 * All dates are estimates from the tabular calendar (+ the user's offset) — the UI always says "expected".
 * `name` and `when` are in the app's language, so call this while rendering; `shortName` stays English (wrap it in t()).
 */
export function seasonInfo(season: Season, now = new Date(), offset = 0): SeasonInfo {
  const shortName = strip(season.name);
  const h = toHijri(now, offset);
  const today = todayKey();
  const base = { season, shortName, name: t(shortName), ramadanDay: null as number | null };
  const upcoming = (month: number, day: number) => {
    const n = nextHijriDate(month, day, now, offset);
    return { ...n, away: Math.max(0, daysBetween(today, dayKey(n.date))) };
  };
  switch (season.id) {
    case 'friday': {
      const dow = now.getDay();
      const away = (5 - dow + 7) % 7;
      const next = new Date(now); next.setDate(now.getDate() + away);
      return { ...base, when: away === 0 ? t('Every Friday · today') : t('Every Friday · next on {date}', { date: `${next.getDate()} ${t(MONTHS[next.getMonth()])}` }), daysAway: away, active: away === 0 };
    }
    case 'ramadan': {
      if (h.month === 9) return { ...base, name: t('Ramadan {year}', { year: h.year }), when: t('Day {n} of Ramadan', { n: h.day }), daysAway: 0, active: true, ramadanDay: h.day };
      const n = upcoming(9, 1);
      return { ...base, name: t('Ramadan {year}', { year: n.year }), when: t('Expected around {date}', { date: fmtDate(n.date) }), daysAway: n.away, active: false };
    }
    case 'last10': {
      if (h.month === 9 && h.day >= 21) return { ...base, when: t('These nights are here'), daysAway: 0, active: true };
      const n = upcoming(9, 21);
      return { ...base, when: t('Expected from around {date}', { date: fmtDate(n.date) }), daysAway: n.away, active: false };
    }
    case 'dhul': {
      if (h.month === 12 && h.day <= 10) return { ...base, when: t('Day {n} of the ten', { n: h.day }), daysAway: 0, active: true };
      const n = upcoming(12, 1);
      return { ...base, when: t('Expected from around {date}', { date: fmtDate(n.date) }), daysAway: n.away, active: false };
    }
    case 'newyear': {
      const n = upcoming(1, 1);
      return { ...base, name: t('Islamic New Year {year}', { year: n.year }), when: n.away === 0 ? t('Expected today') : t('Expected around {date}', { date: fmtDate(n.date) }), daysAway: n.away, active: n.away === 0 };
    }
    default:
      return { ...base, when: t('Whenever you are preparing'), daysAway: null, active: false };
  }
}

export const allSeasons = (now = new Date(), offset = 0) => SEASONS.map(s => seasonInfo(s, now, offset));

/** The season worth surfacing on Home: one that is active, or begins within ~10 weeks. Fridays and Hajj prep don't qualify. */
export function homeSeason(now = new Date(), offset = 0): SeasonInfo | null {
  const dated = allSeasons(now, offset).filter(s => s.season.id !== 'friday' && s.daysAway !== null);
  const active = dated.find(s => s.active);
  if (active) return active;
  const soon = dated.filter(s => (s.daysAway as number) <= 70).sort((a, b) => (a.daysAway as number) - (b.daysAway as number));
  return soon[0] ?? null;
}

export function awayLabel(days: number): string {
  if (days <= 0) return t('Now');
  if (days === 1) return t('Tomorrow');
  if (days < 14) return t('In {n} days', { n: days });
  return t('About {n} weeks away', { n: Math.round(days / 7) });
}

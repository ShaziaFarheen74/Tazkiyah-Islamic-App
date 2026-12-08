/**
 * Local Reflection mirror — the free, on-device weekly summary.
 *
 * Deterministic and pure: no network, no storage, no React Native imports, no API keys, no cost.
 * Given the same entries it always writes the same mirror, so it can be unit-tested
 * (tests/local-reflection.test.ts) and works offline, in a plane or a basement masjid.
 *
 * Privacy contract — the same one the online assistant keeps:
 *  - Input is ONLY the journal entries the person ticked (evening check-ins and notes), at most 7.
 *    "Between Me & Allah" pages, duʿāʾs (personal prayers) and Rights notes live elsewhere in the
 *    store and have no path in; anything that isn't a check-in or a note is dropped here too.
 *  - Mirror, never judge: it counts nothing as failure, grades nothing, issues no rulings and adds
 *    no Qur’an or ḥadīth text of its own. Practices point to the app's already-cited content.
 */
import { AREAS, DEEDS, ILM, VIRTUES } from '@/content/library';
import { MIRROR_GENERAL, MIRROR_THEMES, type MirrorTheme } from '@/content/reflectionMirror';
import { getLang, t } from '@/i18n';
import { fromKey, WEEKDAYS } from '@/lib/dates';
import type { Entry } from '@/store/types';

export const MIRROR_MAX_ENTRIES = 7;

export type MirrorPractice = {
  text: string;
  /** Where it comes from in the app, e.g. "Akhlāq (good character) · Ḥilm". */
  from: string;
  /** Citation carried over from the library, when the practice has one. */
  source?: string;
  /** In-app route to read more. */
  route?: string;
};

export type LocalMirror = {
  /** 2–3 gentle sentences. */
  overview: string;
  /** Up to 3, most present first. */
  themes: { id: string; label: string }[];
  /** One open, non-judgmental question ('' when `support` is set). */
  question: string;
  /** One small step (null when `support` is set). */
  practice: MirrorPractice | null;
  /** How many entries were read. */
  entryCount: number;
  /** Something written sounds like a crisis: the mirror steps aside and points to real people. */
  support?: boolean;
};

/** The same signal the server uses: if someone writes about harming themselves, a summary is the wrong response. */
const CRISIS = /\b(kill(ing)? myself|suicid(e|al)|end(ing)? my life|take my (own )?life|self[- ]harm|hurt(ing)? myself|don['’]?t want to (live|be alive)|no reason to live|better off dead)\b/i;
export const SUPPORT_MESSAGE = 'What you wrote sounds heavy, and it matters. This is more than a reflection tool should hold — please reach out now to someone you trust, a doctor, or your local emergency or crisis line. You do not have to carry this alone.';

/** Only evening check-ins and notes, most recent first, at most 7. */
export function mirrorEntries(entries: readonly Entry[]): Entry[] {
  return entries
    .filter(e => e && (e.type === 'muhasaba' || e.type === 'note'))
    .slice()
    .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt))
    .slice(0, MIRROR_MAX_ENTRIES);
}

/* ------------------------------ text helpers ------------------------------ */

/** Lower-case, accents and Arabic transliteration marks removed, punctuation → spaces. */
export function normalise(text: string): string {
  return ` ${text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʿʾ’'`]/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;
}

/** True when a keyword (or phrase) starts a word in the normalised text. */
export function hasKeyword(norm: string, keyword: string): boolean {
  const k = normalise(keyword).trim();
  return !!k && norm.includes(` ${k}`);
}

/** The person's own free writing in an entry — never the stock question text or chip labels. */
function ownWords(e: Entry): string {
  const parts = [e.type === 'note' ? `${e.title} ${e.body}` : '', ...e.qa.map(x => x.text), e.intention];
  return parts.filter(Boolean).join(' \n ');
}

/** Chip answers that mean "this didn't come up" add nothing. */
const ABSENT_CHIPS = new Set(['It didn’t come up', 'Not that I know of', 'No']);

/** Small, stable string hash so the same selection always gets the same question and practice. */
function hash(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}
const pick = <T,>(list: readonly T[], seed: string): T | undefined => (list.length ? list[hash(seed) % list.length] : undefined);

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const plural = (n: number, one: string, many = `${one}s`) => `${WORDS[n] ?? n} ${n === 1 ? one : many}`;
const listOf = (xs: string[]) => (xs.length <= 1 ? xs.join('') : t('{list} and {last}', { list: xs.slice(0, -1).join(getLang() === 'ur' ? '، ' : ', '), last: xs[xs.length - 1] }));
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
/** A theme label inside a sentence: "Handling anger" → "handling anger", proper names kept. Urdu and Roman Urdu: the translated label. */
const inline = (label: string) => {
  if (getLang() === 'ur') return t(label);
  if (getLang() === 'roman') { const r = t(label); return /^(Allah|Quran|Nabi)/.test(r) ? r : lowerFirst(r); }
  return /^(Salah|Qur)/.test(label) ? label : label.toLowerCase();
};
const clip = (s: string, n: number) => {
  const t = s.replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), n - 12)).replace(/[\s,.;:–—-]+$/, '')}…`;
};

/* -------------------------------- scoring -------------------------------- */

export type ThemeScore = { theme: MirrorTheme; score: number };

export function scoreThemes(entries: readonly Entry[], focusAreas: readonly string[] = []): ThemeScore[] {
  const scores = MIRROR_THEMES.map(theme => ({ theme, score: 0 }));
  for (const e of entries) {
    const norm = normalise(ownWords(e));
    for (const s of scores) {
      const t = s.theme;
      // Tags: a note's tags are chosen by hand; a check-in carries the focus areas automatically.
      if (e.areas.some(a => t.areas.includes(a))) s.score += e.type === 'note' ? 2 : 0.5;
      // Check-in answers to the questions that belong to this theme.
      for (const qa of e.qa) {
        if (!qa.qid || !t.questions.includes(qa.qid)) continue;
        if (qa.text.trim()) s.score += 1.5;
        else if (qa.chip && !ABSENT_CHIPS.has(qa.chip)) s.score += 0.25;
      }
      // The person's own words — counted once per entry so one long page can't drown the rest.
      const hits = t.keywords.filter(k => hasKeyword(norm, k)).length;
      if (hits) s.score += hits >= 3 ? 1.5 : 1;
    }
  }
  for (const s of scores) if (s.score > 0 && s.theme.areas.some(a => focusAreas.includes(a))) s.score += 0.3;
  // Most present first; ties keep the bank's order so the result is stable.
  return scores.filter(s => s.score > 0).sort((a, b) => b.score - a.score || MIRROR_THEMES.indexOf(a.theme) - MIRROR_THEMES.indexOf(b.theme));
}

/* -------------------------------- practice -------------------------------- */

export function practicesFor(theme: MirrorTheme, focusAreas: readonly string[] = []): MirrorPractice[] {
  const out: MirrorPractice[] = [];
  const v = VIRTUES.find(x => x.id === theme.virtue);
  if (v) for (const ex of v.ex) out.push({ text: t(ex.text), from: t('Akhlāq (good character) · {name} — {meaning}', { name: v.name, meaning: lowerFirst(t(v.en).split(' · ')[0]) }), source: ex.src || undefined, route: `/virtue/${v.id}` });
  for (const deed of theme.deeds) {
    const d = DEEDS.find(x => x.t === deed);
    if (d) out.push({ text: t('{deed} — quietly, once this week, for the sake of Allah.', { deed: t(d.t) }), from: t('Quiet deeds'), source: d.src || undefined, route: '/grow?section=deeds' });
  }
  const lesson = theme.lesson ? ILM.find(l => l.id === theme.lesson) : undefined;
  if (lesson) out.push({ text: t('Read “{title}” and sit with its question for a few minutes: {prompt}', { title: t(lesson.title), prompt: t(lesson.prompt) }), from: t('ʿIlm (learning)'), route: '/grow?section=ilm' });
  for (const id of theme.areas) {
    const a = AREAS.find(x => x.id === id);
    if (a && focusAreas.includes(id)) out.push({ text: t('{text}.', { text: t(a.sug) }), from: t('Your focus area · {area}', { area: t(a.label) }) });
  }
  return out;
}

/* --------------------------------- mirror --------------------------------- */

/**
 * Writes the weekly mirror from the chosen entries.
 * `focusAreas` are the growth-area ids from Profile; they only nudge ties and the overview.
 */
export function buildLocalMirror(chosen: readonly Entry[], focusAreas: readonly string[] = []): LocalMirror {
  const entries = mirrorEntries(chosen);
  if (entries.some(e => CRISIS.test(ownWords(e)))) return { overview: t(SUPPORT_MESSAGE), themes: [], question: '', practice: null, entryCount: entries.length, support: true };
  const seed = entries.map(e => e.id).sort().join('|') || 'empty';
  const ranked = scoreThemes(entries, focusAreas);
  const strong = ranked.filter(s => s.score >= 1);
  const top = (strong.length ? strong : ranked).slice(0, 3).map(s => s.theme);
  const themes = top.map(th => ({ id: th.id, label: t(th.label) }));

  // 1 · overview
  const checkIns = entries.filter(e => e.type === 'muhasaba');
  const notes = entries.filter(e => e.type === 'note');
  const evenings = [...new Set(checkIns.map(e => e.date))].sort();
  const dayNames = evenings.map(k => t(WEEKDAYS[fromKey(k).getDay()]));
  const sentences: string[] = [];
  if (!entries.length) {
    sentences.push(t('There is nothing chosen to look back on yet — and that is alright.'));
  } else if (checkIns.length && notes.length) {
    const vars = { evenings: plural(evenings.length, 'evening'), notes: plural(notes.length, 'note'), e: evenings.length, n: notes.length };
    sentences.push(notes.length === 1 ? t('You reflected on {evenings} this week and also wrote one note.', vars) : t('You reflected on {evenings} this week and also wrote {notes}.', vars));
  } else if (checkIns.length) {
    sentences.push(evenings.length <= 3
      ? (evenings.length === 1 ? t('You sat down to reflect on {days} evening this week.', { days: listOf(dayNames) }) : t('You sat down to reflect on {days} evenings this week.', { days: listOf(dayNames) }))
      : t('You sat down to reflect on {evenings} this week — a steady rhythm.', { evenings: plural(evenings.length, 'evening'), n: evenings.length }));
  } else {
    sentences.push(notes.length === 1 ? t('You wrote one note this week.') : t('You wrote {notes} this week.', { notes: plural(notes.length, 'note'), n: notes.length }));
  }
  if (themes.length) {
    const inFocus = top.filter(t => t.areas.some(a => focusAreas.includes(a))).map(t => inline(t.label));
    const focusNote = inFocus.length === 1 ? ` ${t('— {theme} is one of the areas you chose to grow in', { theme: inFocus[0] })}` : inFocus.length > 1 ? ` ${t('— {themes} are areas you chose to grow in', { themes: listOf(inFocus) })}` : '';
    const vars = { themes: listOf(themes.map(th => inline(th.label))), focus: focusNote };
    sentences.push(themes.length === 1 ? t('What came up most was {themes}{focus}.', vars) : t('What came up most were {themes}{focus}.', vars));
  } else if (entries.length) {
    sentences.push(t('No single theme stood out, and sometimes a week is simply about showing up.'));
  }
  const intentions = checkIns.filter(e => e.intention.trim());
  if (intentions.length) {
    const latest = intentions[0].intention;
    const vars = { intentions: plural(intentions.length, 'intention'), n: intentions.length, latest: clip(latest, 90) };
    sentences.push(intentions.length === 1 ? t('You set one intention along the way, most recently: “{latest}”', vars) : t('You set {intentions} along the way, most recently: “{latest}”', vars));
  } else if (entries.length) {
    sentences.push(t('Every page you kept, long or short, is part of the work.'));
  }
  const overview = sentences.slice(0, 3).join(' ');

  // 2 · question
  const lead = top[0];
  const virtue = lead ? VIRTUES.find(v => v.id === lead.virtue) : undefined;
  const asks = lead ? [...lead.ask, ...(virtue?.prompts ?? [])] : MIRROR_GENERAL.ask;
  const question = t(pick(asks, `${seed}|q|${lead?.id ?? ''}`) ?? MIRROR_GENERAL.ask[0]);

  // 3 · practice
  const options = lead ? practicesFor(lead, focusAreas) : [];
  const practice = pick(options, `${seed}|p|${lead?.id ?? ''}`)
    ?? { text: t(pick(MIRROR_GENERAL.practice, `${seed}|p`) ?? MIRROR_GENERAL.practice[0]), from: t('A small practice') };

  return { overview, themes, question, practice, entryCount: entries.length };
}

/**
 * Dhikr counting — pure logic, no React or storage imports, so it can be tested on its own.
 *
 * Two separate things live here:
 * - Long-term goals (`customDhikrGoals`): a count that accumulates for as long as the person
 *   likes. Nothing here knows about days, pace or deadlines, and nothing resets on its own.
 * - The inline counter for the built-in morning/evening adhkār (`adhkarCount`): today's
 *   in-progress taps only. It belongs to one local day and starts again on the next.
 */
import type { AdhkarCount, AdhkarSet, DhikrGoal } from './types';

export const TARGET_PRESETS = [33, 100, 1000, 10000, 70000] as const;
export const QUICK_ADDS = [33, 100, 500, 1000] as const;
/** Upper bound for a count or a target — keeps a mistyped number from breaking the readout. */
export const MAX_COUNT = 99_999_999;
export const MAX_TITLE = 60;
export const MAX_ARABIC = 300;

export type GoalInput = { title: string; arabicText?: string; targetCount: number | null };

const clampTarget = (n: number | null): number | null =>
  n === null || !Number.isFinite(n) || n < 1 ? null : Math.min(MAX_COUNT, Math.floor(n));

/** "14350" → "14,350". Written by hand so it reads the same on every platform. */
export const fmtCount = (n: number) => String(Math.max(0, Math.floor(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** A typed number of recitations: whole, positive and within bounds — otherwise null. */
export function parseCount(text: string): number | null {
  const digits = text.replace(/[^0-9]/g, '');
  if (!digits) return null;
  const n = Number(digits);
  return Number.isSafeInteger(n) && n >= 1 && n <= MAX_COUNT ? n : null;
}

export const isReached = (g: DhikrGoal) => g.targetCount !== null && g.currentCount >= g.targetCount;
/** 0–1 for the progress bar. Open-ended goals have no bar. */
export const progressOf = (g: DhikrGoal) => (g.targetCount ? Math.min(1, g.currentCount / g.targetCount) : 0);

export function newGoal(id: string, input: GoalInput, now: string): DhikrGoal {
  const arabicText = input.arabicText?.trim().slice(0, MAX_ARABIC);
  return {
    id, title: input.title.trim().slice(0, MAX_TITLE), ...(arabicText ? { arabicText } : {}),
    currentCount: 0, targetCount: clampTarget(input.targetCount), status: 'active', createdAt: now,
  };
}

/** Edits the name, Arabic text or target. The count is never touched. */
export function editGoal(g: DhikrGoal, input: GoalInput): DhikrGoal {
  const { arabicText: _old, ...rest } = g;
  const arabicText = input.arabicText?.trim().slice(0, MAX_ARABIC);
  return { ...rest, title: input.title.trim().slice(0, MAX_TITLE) || g.title, ...(arabicText ? { arabicText } : {}), targetCount: clampTarget(input.targetCount) };
}

/** Adds one tap or a batch. `lastAddedAmount` remembers exactly what was added, for Undo. */
export function addCount(g: DhikrGoal, amount: number): DhikrGoal {
  if (g.status !== 'active' || !Number.isFinite(amount)) return g;
  const added = Math.min(Math.floor(amount), MAX_COUNT - g.currentCount);
  if (added < 1) return g;
  return { ...g, currentCount: g.currentCount + added, lastAddedAmount: added };
}

/** Takes back the last tap or batch — once. */
export function undoLast(g: DhikrGoal): DhikrGoal {
  if (!g.lastAddedAmount) return g;
  const { lastAddedAmount, ...rest } = g;
  return { ...rest, currentCount: Math.max(0, g.currentCount - lastAddedAmount) };
}

export function resetCount(g: DhikrGoal): DhikrGoal {
  const { lastAddedAmount: _last, ...rest } = g;
  return { ...rest, currentCount: 0 };
}

/** Moves a goal to "completed" as it stands. `milestone` is the person's choice to note it in My Journey. */
export function completeGoal(g: DhikrGoal, now: string, milestone: boolean): DhikrGoal {
  const { lastAddedAmount: _last, milestone: _m, ...rest } = g;
  return { ...rest, status: 'completed', completedAt: now, ...(milestone ? { milestone: true } : {}) };
}

/** A fresh goal with the same name and target, starting from zero. */
export const nextCycle = (g: DhikrGoal, id: string, now: string): DhikrGoal =>
  newGoal(id, { title: g.title, arabicText: g.arabicText, targetCount: g.targetCount }, now);

/* ------------------------- Built-in adhkār ------------------------- */

export const emptyAdhkarCount = (day: string): AdhkarCount => ({ day, morning: {}, evening: {} });

/** Today's in-progress taps for one dhikr. Anything counted on an earlier day reads as zero. */
export const adhkarTaps = (c: AdhkarCount | undefined, day: string, set: AdhkarSet, id: string): number =>
  (c && c.day === day ? c[set]?.[id] ?? 0 : 0);

/** One tap on a built-in dhikr. Returns the new counter and whether this tap finished it. */
export function tapAdhkar(c: AdhkarCount | undefined, day: string, set: AdhkarSet, id: string, target: number): { count: AdhkarCount; done: boolean } {
  const base = c && c.day === day ? c : emptyAdhkarCount(day);
  const n = Math.min(target, (base[set]?.[id] ?? 0) + 1);
  return { count: { ...base, [set]: { ...base[set], [id]: n } }, done: n >= target };
}

/** Forgets the taps for one dhikr (used when it is ticked or unticked by hand). */
export function clearAdhkarTaps(c: AdhkarCount | undefined, day: string, set: AdhkarSet, id: string): AdhkarCount {
  const base = c && c.day === day ? c : emptyAdhkarCount(day);
  const { [id]: _gone, ...rest } = base[set] ?? {};
  return { ...base, [set]: rest };
}

/* ---------------------------- Older data --------------------------- */

/** The three examples that earlier versions pre-filled under "My daily remembrance". */
const LEGACY_EXAMPLES = new Set([
  'SubḥānAllāh, alḥamdulillāh, Allāhu akbar after each prayer',
  'Istighfār on the walk to work',
  'Ṣalawāt upon the Prophet ﷺ before sleep',
]);

/**
 * Brings stored or restored data up to the current shape. Before long-term goals existed there
 * was a simple tick-list (`zikrGoals`); whatever the person typed there themselves is carried
 * over as an open-ended goal starting from zero, and the old list is dropped.
 */
export function upgradeData<T extends Record<string, any>>(d: T, makeId: () => string, now: string): T {
  if (!d || typeof d !== 'object') return d;
  const { zikrGoals, ...out } = d as Record<string, any>;
  if (!Array.isArray(out.customDhikrGoals)) {
    const old: unknown[] = Array.isArray(zikrGoals) ? zikrGoals : [];
    out.customDhikrGoals = old
      .map(g => (g && typeof (g as any).t === 'string' ? (g as any).t.trim() : ''))
      .filter(t => t && !LEGACY_EXAMPLES.has(t))
      .map(t => newGoal(makeId(), { title: t, targetCount: null }, now));
  }
  return out as T;
}

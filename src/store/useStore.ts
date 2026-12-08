import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { normaliseLang } from '../i18n/lang';
import { encryptedStorage } from '@/lib/vault';
import { addDays, dayKey, fromKey, todayKey, WEEKDAYS } from '@/lib/dates';
import type { PrayerId } from '@/content/types';
import { Q14 } from '@/content/library';
import { addCount, clearAdhkarTaps, completeGoal, editGoal, emptyAdhkarCount, GoalInput, isReached, newGoal, nextCycle, resetCount, tapAdhkar, undoLast, upgradeData } from './dhikr';
import type { AdhkarSet, Data, DhikrGoal, Entry, Intention, ReflectionDraft, SalahStatus, Settings, WeeklyReview } from './types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const defaultSettings: Settings = {
  onboarded: false, name: '', areas: ['patience', 'speech', 'family'],
  reminderPreset: 'bed', reminderMinutes: 21 * 60 + 30, reminderDays: [1, 1, 1, 1, 1, 1, 1],
  remind: true, weeklyRemind: true, prayerRemind: false, zikrRemind: false, hidePreview: true,
  lock: false, pinSet: false, pinLength: 4, shareUsage: true, installId: '', backup: false, theme: 'system', lang: 'en', dims: ['allah', 'self', 'others'],
  aiOn: false, hijriOffset: 0, location: null, calcMethod: 'MuslimWorldLeague', madhab: 'shafi',
  since: todayKey(),
};

/**
 * Settings read from storage or a backup. The online assistant stays off unless it was explicitly
 * switched on (a stored `true`); anything else — missing, corrupted, "yes" — reads as off.
 */
export const normaliseSettings = (s: unknown): Settings => {
  const raw = (s && typeof s === 'object' ? s : {}) as Partial<Settings>;
  return { ...defaultSettings, ...raw, aiOn: raw.aiOn === true, lang: normaliseLang(raw.lang) };
};

export const emptyData = (): Data => ({
  entries: [], draft: null, intentions: {}, salah: {}, sunnah: {}, salahNote: '', qada: [],
  quran: { goal: 4, unit: 'Pages', log: {}, position: '', memo: null }, verses: [],
  adhkar: {}, adhkarCount: emptyAdhkarCount(todayKey()), customDhikrGoals: [],
  duas: [], savedDua: {}, extra: {}, extraNote: {}, heart: {}, plan: { text: '', steps: [] },
  vNotes: {}, vWeekly: {},
  journeys: { current: null, started: {}, days: {}, checks: {}, review: {}, paused: {} },
  ilmSaved: {}, ilmReflections: {}, rNotes: {}, mend: [], deeds: {}, deedLog: [], weekly: {},
  seasons: { answers: {}, ramadan: {} }, lastOpened: todayKey(),
});

type Path = (string | number)[];
function setPath(obj: any, path: Path, fn: (v: any) => any): any {
  if (!path.length) return fn(obj);
  const [k, ...rest] = path;
  const copy = Array.isArray(obj) ? [...obj] : { ...(obj ?? {}) };
  (copy as any)[k] = setPath(obj?.[k], rest, fn);
  return copy;
}

export type Store = Data & {
  settings: Settings;
  hydrated: boolean;
  /** previous `lastOpened` captured at launch — used for the "returning after a break" state */
  previousOpen: string | null;
  setSettings: (p: Partial<Settings>) => void;
  /** Escape hatch for nested immutable updates: edit(['salah', day, 'fajr'], () => 'prayed') */
  edit: (path: Path, fn: (v: any) => any) => void;
  saveEntry: (e: Entry) => void;
  deleteEntry: (id: string) => { entry: Entry; idx: number } | null;
  restoreEntry: (entry: Entry, idx: number) => void;
  setDraft: (d: ReflectionDraft | null) => void;
  completeReflection: () => string | null;
  setIntention: (day: string, text: string, source?: string) => void;
  setSalah: (day: string, p: PrayerId, s: SalahStatus) => void;
  addQuran: (day: string, delta: number) => void;
  /** One tap on a built-in dhikr with a repetition count. Returns true when this tap completes it. */
  tapAdhkar: (day: string, set: AdhkarSet, id: string, target: number) => boolean;
  /** Ticks or unticks a built-in dhikr by hand; either way its in-progress taps are cleared. */
  setAdhkarDone: (day: string, set: AdhkarSet, id: string, on: boolean) => void;
  addDhikrGoal: (input: GoalInput) => string;
  updateDhikrGoal: (id: string, input: GoalInput) => void;
  /** Adds a tap or a batch. Returns true when this addition is the one that reaches the target. */
  addDhikrCount: (id: string, amount: number) => boolean;
  undoDhikrCount: (id: string) => void;
  resetDhikrGoal: (id: string) => void;
  completeDhikrGoal: (id: string, milestone: boolean) => void;
  /** Files the finished count under "completed" and carries on from zero under the same goal. */
  startDhikrCycle: (id: string, milestone: boolean) => void;
  /** Begins a new active goal with the same name and target as a completed one. Returns its id. */
  repeatDhikrGoal: (id: string) => string | null;
  removeDhikrGoal: (id: string) => { goal: DhikrGoal; idx: number } | null;
  /** Puts a goal back exactly as it was (replaces it if present, otherwise re-inserts) — used by Undo. */
  putDhikrGoal: (goal: DhikrGoal, idx?: number) => void;
  saveWeekly: (weekStart: string, r: WeeklyReview) => void;
  markOpened: () => void;
  replaceAll: (d: Partial<Data> & { settings?: Settings }) => void;
  resetAll: () => void;
};

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...emptyData(),
      settings: defaultSettings,
      hydrated: false,
      previousOpen: null,

      setSettings: p => set(s => ({ settings: { ...s.settings, ...p } })),
      edit: (path, fn) => set(s => setPath(s, path, fn)),

      saveEntry: e => set(s => {
        const i = s.entries.findIndex(x => x.id === e.id);
        const entries = i >= 0 ? s.entries.map(x => (x.id === e.id ? e : x)) : [e, ...s.entries];
        return { entries: entries.sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt)) };
      }),
      deleteEntry: id => {
        const s = get(); const idx = s.entries.findIndex(e => e.id === id);
        if (idx < 0) return null;
        const entry = s.entries[idx];
        set({ entries: s.entries.filter(e => e.id !== id) });
        return { entry, idx };
      },
      restoreEntry: (entry, idx) => set(s => { const arr = s.entries.slice(); arr.splice(idx, 0, entry); return { entries: arr }; }),
      setDraft: d => set({ draft: d }),

      completeReflection: () => {
        const s = get(); const d = s.draft;
        if (!d) return null;
        const qs = Q14.filter(q => d.dims.includes(q.dim));
        const now = new Date();
        const entry: Entry = {
          id: uid(), date: d.date, createdAt: now.toISOString(), updatedAt: now.toISOString(), type: 'muhasaba',
          title: `${WEEKDAYS[fromKey(d.date).getDay()]} evening`,
          body: '', areas: s.settings.areas.slice(0, 3), intention: d.intText.trim(),
          qa: qs.map(q => ({ qid: q.id, q: q.q, chip: d.chip[q.id] ?? '', text: (d.ans[q.id] ?? '').trim() })),
        };
        set(st => ({
          entries: [entry, ...st.entries],
          draft: null,
          intentions: entry.intention ? { ...st.intentions, [addDays(d.date, 1)]: { text: entry.intention, createdAt: now.toISOString(), source: entry.id } } : st.intentions,
        }));
        return entry.id;
      },

      setIntention: (day, text, source) => set(s => {
        const intentions = { ...s.intentions };
        if (text.trim()) intentions[day] = { text: text.trim(), createdAt: new Date().toISOString(), source } as Intention;
        else delete intentions[day];
        return { intentions };
      }),
      setSalah: (day, p, st) => set(s => setPath(s, ['salah', day, p], () => st)),
      addQuran: (day, delta) => set(s => setPath(s, ['quran', 'log', day], v => Math.max(0, (v ?? 0) + delta))),

      tapAdhkar: (day, st, id, target) => {
        const s = get();
        if (s.adhkar[day]?.[st]?.[id]) return false;
        const { count, done } = tapAdhkar(s.adhkarCount, day, st, id, target);
        set(done ? { ...setPath(s, ['adhkar', day, st, id], () => true), adhkarCount: clearAdhkarTaps(count, day, st, id) } : { adhkarCount: count });
        return done;
      },
      setAdhkarDone: (day, st, id, on) => set(s => ({ ...setPath(s, ['adhkar', day, st, id], () => on), adhkarCount: clearAdhkarTaps(s.adhkarCount, day, st, id) })),

      addDhikrGoal: input => {
        const goal = newGoal(uid(), input, new Date().toISOString());
        set(s => ({ customDhikrGoals: [goal, ...s.customDhikrGoals] }));
        return goal.id;
      },
      updateDhikrGoal: (id, input) => set(s => ({ customDhikrGoals: s.customDhikrGoals.map(g => (g.id === id ? editGoal(g, input) : g)) })),
      addDhikrCount: (id, amount) => {
        const before = get().customDhikrGoals.find(g => g.id === id);
        if (!before) return false;
        const after = addCount(before, amount);
        if (after === before) return false;
        set(s => ({ customDhikrGoals: s.customDhikrGoals.map(g => (g.id === id ? after : g)) }));
        return !isReached(before) && isReached(after);
      },
      undoDhikrCount: id => set(s => ({ customDhikrGoals: s.customDhikrGoals.map(g => (g.id === id ? undoLast(g) : g)) })),
      resetDhikrGoal: id => set(s => ({ customDhikrGoals: s.customDhikrGoals.map(g => (g.id === id ? resetCount(g) : g)) })),
      completeDhikrGoal: (id, milestone) => set(s => {
        const now = new Date().toISOString();
        return { customDhikrGoals: s.customDhikrGoals.map(g => (g.id === id && g.status === 'active' ? completeGoal(g, now, milestone) : g)) };
      }),
      startDhikrCycle: (id, milestone) => set(s => {
        const i = s.customDhikrGoals.findIndex(g => g.id === id && g.status === 'active');
        if (i < 0) return {};
        const g = s.customDhikrGoals[i], now = new Date().toISOString();
        // The finished cycle becomes its own completed record; the goal keeps its id and starts again.
        const finished = { ...completeGoal(g, now, milestone), id: uid() };
        const list = s.customDhikrGoals.slice();
        list[i] = { ...nextCycle(g, g.id, now) };
        list.push(finished);
        return { customDhikrGoals: list };
      }),
      repeatDhikrGoal: id => {
        const g = get().customDhikrGoals.find(x => x.id === id);
        if (!g) return null;
        const fresh = nextCycle(g, uid(), new Date().toISOString());
        set(s => ({ customDhikrGoals: [fresh, ...s.customDhikrGoals] }));
        return fresh.id;
      },
      removeDhikrGoal: id => {
        const s = get(); const idx = s.customDhikrGoals.findIndex(g => g.id === id);
        if (idx < 0) return null;
        const goal = s.customDhikrGoals[idx];
        set({ customDhikrGoals: s.customDhikrGoals.filter(g => g.id !== id) });
        return { goal, idx };
      },
      putDhikrGoal: (goal, idx) => set(s => {
        if (s.customDhikrGoals.some(g => g.id === goal.id)) return { customDhikrGoals: s.customDhikrGoals.map(g => (g.id === goal.id ? goal : g)) };
        const list = s.customDhikrGoals.slice();
        list.splice(Math.min(idx ?? 0, list.length), 0, goal);
        return { customDhikrGoals: list };
      }),

      saveWeekly: (ws, r) => set(s => ({ weekly: { ...s.weekly, [ws]: r } })),
      markOpened: () => set(s => ({ previousOpen: s.lastOpened, lastOpened: dayKey() })),
      replaceAll: d => set(s => ({ ...emptyData(), ...upgradeData(d, uid, new Date().toISOString()), settings: d.settings ? normaliseSettings(d.settings) : s.settings })),
      resetAll: () => set({ ...emptyData(), settings: { ...defaultSettings, since: todayKey() }, previousOpen: null }),
    }),
    {
      name: 'muhasaba.v1',
      // v2: "My daily remembrance" ticks (zikrGoals) became long-term dhikr goals (customDhikrGoals).
      version: 2,
      migrate: persisted => upgradeData(persisted as Record<string, any>, uid, new Date().toISOString()),
      storage: createJSONStorage(() => encryptedStorage),
      partialize: s => {
        const { hydrated, previousOpen, ...rest } = s;
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(rest)) if (typeof v !== 'function') out[k] = v;
        return out as any;
      },
      merge: (persisted, current) => ({ ...current, ...(persisted as object), settings: normaliseSettings((persisted as any)?.settings) }),
      onRehydrateStorage: () => state => {
        state?.markOpened();
        useStore.setState({ hydrated: true });
      },
    },
  ),
);

/** Snapshot of everything the user owns — used by export and encrypted backup. */
export function snapshot(): Data & { settings: Settings } {
  const s = useStore.getState();
  const out: any = {};
  for (const k of Object.keys(emptyData())) out[k] = (s as any)[k];
  out.settings = s.settings;
  return out;
}

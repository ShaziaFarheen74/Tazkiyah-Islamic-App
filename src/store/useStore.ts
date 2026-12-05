import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { encryptedStorage } from '@/lib/vault';
import { addDays, dayKey, fromKey, todayKey, WEEKDAYS } from '@/lib/dates';
import type { PrayerId } from '@/content/types';
import { Q14 } from '@/content/library';
import type { Data, Entry, Intention, ReflectionDraft, SalahStatus, Settings, WeeklyReview } from './types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const defaultSettings: Settings = {
  onboarded: false, name: '', areas: ['patience', 'speech', 'family'],
  reminderPreset: 'bed', reminderMinutes: 21 * 60 + 30, reminderDays: [1, 1, 1, 1, 1, 1, 1],
  remind: true, weeklyRemind: true, prayerRemind: false, zikrRemind: false, hidePreview: true,
  lock: false, backup: false, theme: 'system', lang: 'English', dims: ['allah', 'self', 'others'],
  aiOn: false, hijriOffset: 0, location: null, calcMethod: 'MuslimWorldLeague', madhab: 'shafi',
  since: todayKey(),
};

export const emptyData = (): Data => ({
  entries: [], draft: null, intentions: {}, salah: {}, sunnah: {}, salahNote: '', qada: [],
  quran: { goal: 4, unit: 'Pages', log: {}, position: '', memo: null }, verses: [],
  adhkar: {}, zikrGoals: [
    { t: 'SubḥānAllāh, alḥamdulillāh, Allāhu akbar after each prayer', on: false },
    { t: 'Istighfār on the walk to work', on: false },
    { t: 'Ṣalawāt upon the Prophet ﷺ before sleep', on: false },
  ],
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
      saveWeekly: (ws, r) => set(s => ({ weekly: { ...s.weekly, [ws]: r } })),
      markOpened: () => set(s => ({ previousOpen: s.lastOpened, lastOpened: dayKey() })),
      replaceAll: d => set(s => ({ ...emptyData(), ...d, settings: d.settings ?? s.settings })),
      resetAll: () => set({ ...emptyData(), settings: { ...defaultSettings, since: todayKey() }, previousOpen: null }),
    }),
    {
      name: 'muhasaba.v1',
      version: 1,
      storage: createJSONStorage(() => encryptedStorage),
      partialize: s => {
        const { hydrated, previousOpen, ...rest } = s;
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(rest)) if (typeof v !== 'function') out[k] = v;
        return out as any;
      },
      merge: (persisted, current) => ({ ...current, ...(persisted as object), settings: { ...defaultSettings, ...((persisted as any)?.settings ?? {}) } }),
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

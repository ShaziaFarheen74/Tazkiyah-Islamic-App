import type { DimId, PrayerId } from '@/content/types';

export type ThemePref = 'system' | 'light' | 'dark';
export type ReminderPreset = 'maghrib' | 'isha' | 'bed' | 'custom';
export type SalahStatus = '' | 'prayed' | 'later' | 'excused';

export type Settings = {
  onboarded: boolean;
  name: string;
  areas: string[];
  reminderPreset: ReminderPreset;
  reminderMinutes: number; // minutes after midnight
  reminderDays: number[]; // 7 flags, Monday first (matches onboarding row M T W T F S S)
  remind: boolean;
  weeklyRemind: boolean;
  prayerRemind: boolean;
  zikrRemind: boolean;
  hidePreview: boolean;
  /** Also unlock with Face ID / fingerprint (native only). The PIN always works. */
  lock: boolean;
  /** A PIN is set on this device: the app asks for it when opened. The PIN itself is only kept hashed, in secure storage. */
  pinSet: boolean;
  pinLength: number;
  /** Share usage (username, approximate place, screens opened, never anything written) with the app's owner. */
  shareUsage: boolean;
  /** Random ID for this install, used only to group usage events. */
  installId: string;
  backup: boolean;
  theme: ThemePref;
  /** App language: 'en' English, 'ur' Urdu (right to left), 'roman' Roman Urdu. */
  lang: 'en' | 'ur' | 'roman';
  dims: DimId[];
  aiOn: boolean;
  hijriOffset: number;
  location: { lat: number; lng: number; label: string } | null;
  calcMethod: 'MuslimWorldLeague' | 'Egyptian' | 'Karachi' | 'UmmAlQura' | 'Dubai' | 'MoonsightingCommittee' | 'NorthAmerica' | 'Kuwait' | 'Qatar' | 'Singapore' | 'Turkey';
  madhab: 'shafi' | 'hanafi';
  since: string; // day key of first use
};

export type QA = { qid?: string; q: string; chip: string; text: string };
export type Entry = {
  id: string;
  date: string; // day key
  createdAt: string; // ISO
  updatedAt: string;
  type: 'muhasaba' | 'note';
  title: string;
  body: string;
  areas: string[];
  intention: string;
  qa: QA[];
};

export type ReflectionDraft = { date: string; idx: number; stage: 'q' | 'intention'; ans: Record<string, string>; chip: Record<string, string>; intText: string; dims: DimId[]; gentle?: boolean };
export type Intention = { text: string; createdAt: string; source?: string };
export type Verse = { id: string; ref: string; text: string; lesson: string; apply: string; date: string };
/** A private duʿāʾ. `src` is the library id when it was saved from the Qur’an & Sunnah library. */
export type Dua = { id: string; title: string; cat: string; text: string; updated: string; src?: string };
export type Dated = { text: string; date: string };
export type Mend = { id: string; type: string; t: string; done: boolean; date: string };
export type PlanStep = { t: string; doneOn: string | null };
/**
 * A long-term dhikr goal. `currentCount` accumulates for as long as the person likes — it is
 * never reset by the calendar, and nothing about pace or deadlines is stored.
 */
export type DhikrGoal = {
  id: string;
  title: string;
  arabicText?: string;
  currentCount: number;
  /** null = open-ended counting */
  targetCount: number | null;
  /** size of the last tap or batch, so it can be undone once */
  lastAddedAmount?: number;
  status: 'active' | 'completed';
  createdAt: string; // ISO
  completedAt?: string; // ISO
  /** the person chose to note the completion in My Journey */
  milestone?: boolean;
};
export type AdhkarSet = 'morning' | 'evening';
/** In-progress taps on the built-in adhkār, for one local day only. */
export type AdhkarCount = { day: string; morning: Record<string, number>; evening: Record<string, number> };
export type WeeklyReview = { obs: string; ach: string[]; nextAreas: string[]; nextInt: string; savedAt: string };

export type Data = {
  entries: Entry[];
  draft: ReflectionDraft | null;
  intentions: Record<string, Intention>; // keyed by the day the intention is FOR
  salah: Record<string, Partial<Record<PrayerId, SalahStatus>>>;
  sunnah: Record<string, Record<string, boolean>>;
  salahNote: string;
  qada: string[];
  quran: { goal: number; unit: 'Pages' | 'Āyāt' | 'Minutes'; log: Record<string, number>; position: string; memo: { surah: string; total: number; done: number } | null };
  verses: Verse[];
  adhkar: Record<string, { morning: Record<string, boolean>; evening: Record<string, boolean> }>;
  adhkarCount: AdhkarCount;
  customDhikrGoals: DhikrGoal[];
  duas: Dua[];
  savedDua: Record<string, boolean>;
  extra: Record<string, Record<string, boolean>>;
  extraNote: Record<string, string>;
  heart: Record<string, Dated[]>; // sensitive · never sent to the assistant
  plan: { text: string; steps: PlanStep[] };
  vNotes: Record<string, Dated[]>;
  vWeekly: Record<string, string>;
  journeys: {
    current: string | null;
    started: Record<string, string>;
    days: Record<string, Record<string, boolean>>; // journeyId -> dayKey -> practised
    checks: Record<string, Record<string, Record<number, boolean>>>; // journeyId -> dayKey -> action idx
    review: Record<string, string>;
    paused: Record<string, boolean>;
  };
  ilmSaved: Record<string, boolean>;
  ilmReflections: Record<string, string>;
  rNotes: Record<string, string>; // sensitive
  mend: Mend[];
  deeds: Record<string, Record<number, boolean>>;
  deedLog: Dated[];
  weekly: Record<string, WeeklyReview>; // keyed by week start
  seasons: { answers: Record<string, Record<string, string>>; ramadan: Record<string, Record<string, string>> };
  lastOpened: string;
};

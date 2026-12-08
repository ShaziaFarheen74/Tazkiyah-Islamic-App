export type IconName = string; // Material icon name in snake_case (mapped in components/Icon)

export type Area = { id: string; label: string; icon: IconName; v: string; sug: string; tab?: [string, string] };
export type DimId = 'allah' | 'self' | 'others';
export type Dim = { id: DimId; label: string; short: string; icon: IconName };
export type Question = { id: string; dim: DimId; q: string; help: string; chips: string[] };
/** A short saying for Home. `ar` is optional Arabic (posted ḥadīth may carry it). */
export type Reminder = { text: string; who: string; src: string; ar?: string };
export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerDef = { id: PrayerId; name: string; ar: string };
/** `count` is the number of repetitions that `times` describes; it drives the inline counter. */
export type Dhikr = { id: string; title: string; meaning: string; times: string; count: number; cite: string };
export type QuranDua = { id: string; ar: string; en: string; cite: string; grade: string };
export type ExtraDef = { id: string; label: string; icon: IconName; sub: string };
export type Journey = { id: string; title: string; icon: IconName; v: string; objective: string; actions: string[]; challenge: string; questions: string[] };
export type Lesson = { id: string; cat: string; title: string; body: string; quote: string; cite: string; grade: string; prompt: string };
export type RightsCat = { id: string; label: string; icon: IconName };
export type MendType = { id: string; label: string; icon: IconName };
export type Deed = { t: string; icon: IconName; src: string };
export type HeartPage = { id: string; label: string; icon: IconName };
export type Season = { id: string; name: string; icon: IconName; quote: string; cite: string; prompts: string[] };
export type SourceRef = { kind: string; text: string; cite: string; tr: string };
export type Exercise = { text: string; src: string };
export type Virtue = { id: string; ar: string; name: string; en: string; desc: string; refs: SourceRef[]; prompts: string[]; ex: Exercise[]; example: string };

/** Library categories. Each screen shows its own subset as filter chips. */
export type DuaCat = 'kalimah' | 'forgiveness' | 'nafs' | 'provision' | 'salawat' | 'names' | 'hardship' | 'morning';
/**
 * A duʿāʾ or dhikr from the Qur’an or Sunnah. `ar` is cut verbatim from the cited source;
 * `weak` marks a narration graded ḍaʿīf, which the card says plainly.
 */
export type LibDua = {
  id: string; title: string; cats: DuaCat[]; tags?: string[];
  ar: string; tr: string; en: string;
  context?: string; benefit?: string; note?: string; times?: string;
  cite: string; grade: string; weak?: boolean;
  /** Suggested target when added as a dhikr goal (null = open-ended). Absent = not offered as dhikr. */
  dhikr?: number | null;
  /** Other spellings and topics people search with. */
  keys: string[];
  /** Set on duʿāʾs the admin posted from the app: when it was posted (drives the "New" tag). */
  postedAt?: string;
};
export type AsmaName = { n: number; ar: string; tr: string; en: string };

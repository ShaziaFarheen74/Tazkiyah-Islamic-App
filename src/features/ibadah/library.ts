/**
 * The duʿāʾ & dhikr library behind the Duʿāʾ and Dhikr screens: categories, the aliases people
 * search with, and one search over both. Pure (no React), so tests can run it directly.
 */
import { ASMA } from '../../content/asma';
import { DUA_LIBRARY } from '../../content/duaLibrary';
import { applyOverride, type DuaOverrideRow } from '../../content/posted';
import type { AsmaName, DuaCat, LibDua } from '../../content/types';
import { dictFor } from '../../i18n';
import { buildIndex, search } from '../../lib/search';

export type CatFilter = DuaCat | 'all';

export const CAT_META: Record<DuaCat, { label: string; dhikrLabel: string; overline: string; aliases: string }> = {
  kalimah: { label: 'Kalimah', dhikrLabel: 'Kalimah', overline: 'Kalimah',
    aliases: 'kalimah kalima kalma kalimat kalimas six kalimas shahada tawheed tauheed iman faith کلمہ کلمے شہادت توحید ایمان kalme kalimay shahadat imaan' },
  forgiveness: { label: 'Forgiveness (Istighfār)', dhikrLabel: 'Istighfār', overline: 'Istighfār',
    aliases: 'forgiveness forgive istighfar astaghfirullah astaghfar repentance repent tawbah tauba toba sins sin pardon maafi maghfirah mercy استغفار معافی توبہ مغفرت بخشش گناہ maghfirat bakhshish gunah' },
  nafs: { label: 'Purifying the Nafs', dhikrLabel: 'Purification', overline: 'Purification',
    aliases: 'purification purify tazkiyah tazkiya tazkiyat nafs soul heart cleanse cleaning cleansing character self ego taqwa تزکیہ نفس دل پاکیزگی تقویٰ اخلاق کردار dil pakeezgi akhlaq kirdar' },
  provision: { label: 'Provision & Health', dhikrLabel: 'Provision', overline: 'Provision & health',
    aliases: 'provision rizq rizk wealth money health healing sickness illness job income wellbeing shifa afiyah sustenance barakah رزق روزی صحت شفا بیماری برکت نوکری rozi sehat bimari barkat naukri' },
  salawat: { label: 'Ṣalawāt (Durūd)', dhikrLabel: 'Durood', overline: 'Ṣalawāt · Durūd',
    aliases: 'salawat salawaat salat durood darood durud drood dorood blessings upon the prophet nabi rasul درود صلوات نبی رسول' },
  names: { label: 'Asmāʾ al-Ḥusnā', dhikrLabel: 'Asmāʾ al-Ḥusnā', overline: 'Asmāʾ al-Ḥusnā',
    aliases: 'asma ul husna asmaul husna asma al husna 99 names ninety nine names of allah beautiful names اسماء الحسنیٰ اللہ کے نام ننانوے نام allah ke naam' },
  hardship: { label: 'Anxiety & Hardship', dhikrLabel: 'Hardship', overline: 'Anxiety & hardship',
    aliases: 'anxiety worry stress hardship grief sadness sad depression distress difficulty fear calamity hamm huzn tension پریشانی فکر غم دکھ مشکل خوف بے چینی pareshani fikr gham dukh mushkil khauf bechaini' },
  morning: { label: 'Morning & Evening', dhikrLabel: 'Morning & evening', overline: 'Morning & evening',
    aliases: 'morning evening adhkar azkar subah shaam sham sabah masa fajr maghrib wazifa daily صبح شام اذکار وظیفہ فجر مغرب subha azkaar' },
};

export const DUA_CHIPS: CatFilter[] = ['all', 'forgiveness', 'nafs', 'provision', 'salawat', 'names', 'hardship', 'morning'];
export const DHIKR_CHIPS: CatFilter[] = ['all', 'kalimah', 'forgiveness', 'nafs', 'salawat', 'names'];

const TAG_ALIASES: Record<string, string> = {
  family: 'family parents spouse children kids marriage',
  gratitude: 'gratitude shukr thankful thanks',
};

const NAME_ID = (n: number) => `name:${n}`;
const nameById = new Map<string, AsmaName>(ASMA.map(a => [NAME_ID(a.n), a]));

/** Duʿāʾs the admin posted from the app (newest first). They lead their category and are searchable like the rest. */
let posted: LibDua[] = [];
/** The built-in library with the admin's edits applied and hidden ones left out. */
let builtin: LibDua[] = DUA_LIBRARY;
let byId = new Map<string, LibDua>(DUA_LIBRARY.map(d => [d.id, d]));
let index: ReturnType<typeof buildIndex> | null = null;
/** The built-in text as shipped, so Urdu search terms still find an edited duʿāʾ. */
const ORIGINAL = new Map<string, LibDua>(DUA_LIBRARY.map(d => [d.id, d]));

function rebuild() {
  byId = new Map<string, LibDua>([...posted, ...builtin].map(d => [d.id, d]));
  index = null;
}

/** Replace the posted duʿāʾs (called when they load from the cache or the server). */
export function setPostedDuas(items: LibDua[]) {
  posted = [...items].sort((a, b) => (b.postedAt ?? '').localeCompare(a.postedAt ?? ''));
  rebuild();
}

/** Apply the admin's edits to the built-in duʿāʾs (called when they load from the cache or the server). */
export function setDuaOverrides(rows: DuaOverrideRow[]) {
  const by = new Map(rows.map(r => [r.dua_id, r]));
  builtin = DUA_LIBRARY.map(d => applyOverride(d, by.get(d.id))).filter((d): d is LibDua => !!d);
  rebuild();
}

/** The Urdu-script words of an alias list. Urdu queries are matched like Arabic ones (see lib/search), so they go with the Arabic text. */
const urduWords = (s: string) => s.split(' ').filter(w => /[\u0600-\u06FF]/.test(w)).join(' ');

function getIndex() {
  if (index) return index;
  index = buildIndex([
    ...[...posted, ...builtin].map(d => ({ d, o: ORIGINAL.get(d.id) ?? d })).map(({ d, o }) => ({
      id: d.id,
      ar: [d.ar, ...d.cats.map(c => urduWords(CAT_META[c].aliases)), dictFor('ur')[o.title], dictFor('ur')[o.en]].filter(Boolean).join(' '),
      fields: [
        { text: d.title, w: 5 },
        { text: d.keys.join(' '), w: 4 },
        { text: d.tr, w: 4 },
        { text: d.cats.map(c => `${CAT_META[c].label} ${CAT_META[c].dhikrLabel} ${CAT_META[c].aliases}`).join(' '), w: 2.5 },
        { text: (d.tags ?? []).map(t => TAG_ALIASES[t] ?? t).join(' '), w: 2.5 },
        { text: d.en, w: 2 },
        { text: [dictFor('ur')[o.en], dictFor('ur')[o.title], dictFor('roman')[o.title]].filter(Boolean).join(' '), w: 2 },
        { text: d.cite, w: 1.5 },
        { text: [d.context, d.benefit, d.note].filter(Boolean).join(' '), w: 1 },
      ],
    })),
    ...ASMA.map(a => ({
      id: NAME_ID(a.n),
      ar: [a.ar, urduWords(CAT_META.names.aliases), dictFor('ur')[a.en]].filter(Boolean).join(' '),
      fields: [{ text: a.tr, w: 5 }, { text: a.en, w: 4 }, { text: `${CAT_META.names.aliases} ${a.n}`, w: 2 },
        { text: [dictFor('ur')[a.en], dictFor('roman')[a.en]].filter(Boolean).join(' '), w: 2 }],
    })),
  ]);
  return index;
}

export type LibraryResult = { items: LibDua[]; names: AsmaName[]; exact: boolean };

/**
 * Library matches for a query and a category chip.
 * `scope: 'dhikr'` keeps only remembrances that can be counted as a dhikr goal.
 * Names of Allah appear under their own chip, or under "All" once something is typed.
 */
export function findInLibrary(query: string, cat: CatFilter, scope: 'dua' | 'dhikr' = 'dua'): LibraryResult {
  const { hits, exact } = search(getIndex(), query);
  const typed = !!query.trim();
  const items: LibDua[] = [];
  const names: AsmaName[] = [];
  for (const h of hits) {
    const d = byId.get(h.id);
    if (d) {
      if (cat === 'names') continue;
      if (cat !== 'all' && !d.cats.includes(cat)) continue;
      if (scope === 'dhikr' && !('dhikr' in d)) continue;
      items.push(d);
      continue;
    }
    const n = nameById.get(h.id);
    if (n && (cat === 'names' || (cat === 'all' && typed))) names.push(n);
  }
  return { items, names, exact };
}

export const libraryItem = (id: string) => byId.get(id);
export const librarySize = () => builtin.length + posted.length;

/** The overline on a suggestion card: the first category the current screen shows. */
export function overlineFor(d: LibDua, chips: CatFilter[]): string {
  const c = d.cats.find(x => chips.includes(x)) ?? d.cats[0];
  return c ? CAT_META[c].overline : d.tags?.includes('family') ? 'Family' : 'Qur’an & Sunnah';
}

/** A dhikr-goal title within the 60-character limit: drop the bracketed gloss if it is too long. */
export function goalTitle(d: { title: string }): string {
  if (d.title.length <= 60) return d.title;
  const plain = d.title.replace(/\s*\(.*\)\s*$/, '');
  return plain.length <= 60 ? plain : `${plain.slice(0, 59)}…`;
}

/** What "Save to My Duʿāʾs" stores: the full text, so the private copy stands on its own. */
export function duaCopyText(d: LibDua): string {
  return [d.ar, d.tr, d.en, `— ${d.cite}`].filter(Boolean).join('\n\n');
}

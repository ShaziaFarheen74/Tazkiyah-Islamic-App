// Run with:  npx tsx tests/posted.test.ts
// Content the admin posts: posted duʿāʾs join the library and its search, and the daily ḥadīth
// is chosen the same way on every device (pinned date → newly posted → rotation).
import assert from 'node:assert/strict';
import { STARTER_HADITH } from '../src/content/dailyHadith';
import { applyOverride, dayOf, isNew, pickDailyHadith, toLibDua, type DuaOverrideRow, type PostedDuaRow, type PostedHadithRow } from '../src/content/posted';
import { DUA_LIBRARY } from '../src/content/duaLibrary';
import { findInLibrary, libraryItem, librarySize, setDuaOverrides, setPostedDuas } from '../src/features/ibadah/library';

// --- starter set: well-formed and cited ---
assert.ok(STARTER_HADITH.length >= 40, 'at least 40 starter ḥadīth');
for (const h of STARTER_HADITH) {
  assert.ok(h.text.startsWith('“') && /[”]$/.test(h.text), `quoted: ${h.text.slice(0, 40)}`);
  assert.ok(/\d/.test(`${h.who} ${h.src}`), `numbered reference: ${h.src}`);
}
assert.equal(new Set(STARTER_HADITH.map(h => h.src)).size, STARTER_HADITH.length, 'no starter ḥadīth repeats');

// --- posted duʿāʾs in the library ---
const dua = (p: Partial<PostedDuaRow>): PostedDuaRow => ({
  id: 'u1', title: 'Durūd for Friday', cat: 'salawat', ar: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', tr: 'Allāhumma ṣalli ʿalā Muḥammad', en: 'O Allah, send blessings upon Muḥammad.',
  context: null, cite: 'Test cite 1', grade: 'Graded ṣaḥīḥ (authentic)', weak: false, dhikr: true, dhikr_target: 100,
  hidden: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...p,
});
const before = librarySize();
const lib = toLibDua(dua({}));
assert.equal(lib.id, 'p:u1');
assert.equal(lib.dhikr, 100);
assert.ok(isNew(lib.postedAt));
assert.ok(!isNew('2020-01-01T00:00:00Z'));
assert.ok(!('dhikr' in toLibDua(dua({ dhikr: false }))), 'not offered as dhikr unless asked');

setPostedDuas([lib, toLibDua(dua({ id: 'u2', title: 'Duʿāʾ for a worried heart zanzibar', cat: 'hardship', dhikr: false }))]);
assert.equal(librarySize(), before + 2);
assert.equal(libraryItem('p:u1')?.title, 'Durūd for Friday');
assert.equal(findInLibrary('', 'salawat', 'dua').items[0].id, 'p:u1', 'a new post leads its category');
assert.ok(findInLibrary('zanzibar', 'all', 'dua').items.some(d => d.id === 'p:u2'), 'posted duʿāʾs are searchable');
assert.ok(!findInLibrary('', 'salawat', 'dua').items.some(d => d.id === 'p:u2'), 'stays in its own category');
assert.ok(findInLibrary('', 'salawat', 'dhikr').items.some(d => d.id === 'p:u1'));
assert.ok(!findInLibrary('zanzibar', 'all', 'dhikr').items.some(d => d.id === 'p:u2'));
setPostedDuas([]);
assert.equal(librarySize(), before);
assert.equal(libraryItem('p:u1'), undefined);

// --- daily ḥadīth ---
const had = (p: Partial<PostedHadithRow>): PostedHadithRow => ({
  id: 'h', text: '“Posted”', ar: null, who: 'The Prophet Muḥammad ﷺ', src: 'Src 1', show_on: null, hidden: false,
  created_at: '2026-12-08T09:00:00', updated_at: '2026-12-08T09:00:00', ...p,
});
// No posts: rotates through the starter set, one a day.
const a = pickDailyHadith('2026-12-08', STARTER_HADITH, []);
const b = pickDailyHadith('2026-12-09', STARTER_HADITH, []);
assert.notEqual(a.src, b.src);
assert.equal(a, STARTER_HADITH[dayOf('2026-12-08') % STARTER_HADITH.length]);
// A pinned date wins on that day only.
const pinned = had({ id: 'p', text: '“Pinned”', show_on: '2026-12-20' });
assert.equal(pickDailyHadith('2026-12-20', STARTER_HADITH, [pinned]).text, '“Pinned”');
assert.notEqual(pickDailyHadith('2026-12-21', STARTER_HADITH, [pinned]).text, '“Pinned”');
// Hidden posts never show.
assert.notEqual(pickDailyHadith('2026-12-20', STARTER_HADITH, [{ ...pinned, hidden: true }]).text, '“Pinned”');
// New undated posts show on the day they were posted, then one per day after (skipping pinned days).
const one = had({ id: '1', text: '“One”', created_at: '2026-12-08T09:00:00' });
const two = had({ id: '2', text: '“Two”', created_at: '2026-12-08T10:00:00' });
const pin9 = had({ id: '9', text: '“Pinned nine”', show_on: '2026-12-09' });
const posts = [two, one, pin9];
assert.equal(pickDailyHadith('2026-12-08', STARTER_HADITH, posts).text, '“One”');
assert.equal(pickDailyHadith('2026-12-09', STARTER_HADITH, posts).text, '“Pinned nine”');
assert.equal(pickDailyHadith('2026-12-10', STARTER_HADITH, posts).text, '“Two”');
// After their own day they join the rotation with the starter set.
const later = Array.from({ length: 120 }, (_, i) => pickDailyHadith(`2027-0${1 + Math.floor(i / 28)}-${String(1 + (i % 28)).padStart(2, '0')}`, STARTER_HADITH, posts).text);
assert.ok(later.includes('“One”') && later.includes('“Two”'), 'posted ḥadīth come round again');
assert.ok(!later.includes('“Pinned nine”'), 'a pinned ḥadīth shows only on its date');
// Arabic, when posted, is passed through.
assert.equal(pickDailyHadith('2026-12-08', STARTER_HADITH, [had({ ar: 'نص' })]).ar, 'نص');

// --- admin edits to built-in duʿāʾs ---
const ov = (p: Partial<DuaOverrideRow>): DuaOverrideRow => ({ dua_id: 'kalimah-tayyibah', title: null, ar: null, tr: null, en: null, hidden: false, updated_at: '2026-12-09T00:00:00Z', ...p });
const k1 = DUA_LIBRARY.find(d => d.id === 'kalimah-tayyibah')!;
assert.equal(applyOverride(k1, undefined), k1, 'no edit: unchanged');
assert.equal(applyOverride(k1, ov({ hidden: true })), null, 'hidden: left out');
const edited = applyOverride(k1, ov({ tr: '  New reading  ', en: '' }))!;
assert.equal(edited.tr, 'New reading', 'edited field is used, trimmed');
assert.equal(edited.en, k1.en, 'an empty field keeps the built-in text');
assert.equal(edited.ar, k1.ar);
assert.equal(k1.tr, DUA_LIBRARY.find(d => d.id === 'kalimah-tayyibah')!.tr, 'the built-in library itself is not changed');

const size0 = librarySize();
setDuaOverrides([ov({ tr: 'Zzqx test reading' })]);
assert.equal(libraryItem('kalimah-tayyibah')!.tr, 'Zzqx test reading', 'the edit reaches the library');
assert.equal(findInLibrary('zzqx', 'all').items[0]?.id, 'kalimah-tayyibah', 'and its search');
assert.equal(findInLibrary('kalima tayyaba', 'all').items[0]?.id, 'kalimah-tayyibah', 'old search words still find it');
setDuaOverrides([ov({ hidden: true })]);
assert.equal(libraryItem('kalimah-tayyibah'), undefined, 'a hidden duʿāʾ is gone');
assert.ok(!findInLibrary('kalima tayyaba', 'all').items.some(d => d.id === 'kalimah-tayyibah'), 'and not found by search');
assert.equal(librarySize(), size0 - 1, 'and not counted');
setDuaOverrides([]);
assert.equal(libraryItem('kalimah-tayyibah')!.tr, k1.tr, 'removing the edit restores the original');
assert.equal(librarySize(), size0);

console.log('posted content: all good');

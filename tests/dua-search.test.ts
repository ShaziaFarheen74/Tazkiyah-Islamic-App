// Run with:  npx tsx tests/dua-search.test.ts
// The forgiving search behind the Duʿāʾ and Dhikr screens: spellings people actually type must find
// the right duʿāʾ, and the library itself must stay well-formed.
import assert from 'node:assert/strict';
import { ASMA } from '../src/content/asma';
import { DUA_LIBRARY } from '../src/content/duaLibrary';
import { findInLibrary, goalTitle } from '../src/features/ibadah/library';
import { fold, foldArabic, skeleton } from '../src/lib/search';

// --- folding and skeletons ---
assert.equal(fold('Sayyid al-Istighfār'), 'sayyid al istighfar');
assert.equal(fold('Duʿāʾ'), 'dua');
assert.equal(skeleton('isthagfar'), skeleton('istighfar'));
assert.equal(skeleton('astaghfar'), skeleton('istighfar'));
assert.equal(skeleton('tayyaba'), skeleton('tayyibah'));
assert.equal(skeleton('zikr'), skeleton('dhikr'));
assert.equal(skeleton('darood'), skeleton('durood'));
assert.equal(foldArabic('رَبِّ زِدْنِي عِلْمًا'), 'رب زدني علما');

const top = (q: string, cat: Parameters<typeof findInLibrary>[1] = 'all', scope: 'dua' | 'dhikr' = 'dua') => findInLibrary(q, cat, scope).items.map(d => d.id);
const finds = (q: string, id: string, within = 3, cat: Parameters<typeof findInLibrary>[1] = 'all', scope: 'dua' | 'dhikr' = 'dua') => {
  const ids = top(q, cat, scope);
  assert.ok(ids.slice(0, within).includes(id), `"${q}" should find ${id} in the top ${within}, got ${ids.slice(0, 6).join(', ')}`);
};

// --- Sayyid al-Istighfār, however it is spelled ---
for (const q of ['sayyidul asthagfar', 'sayyidul astaghfar', 'sayyid al-istighfar', 'sayyed ul istighfar', 'Sayyid al-Istighfār', 'master supplication for forgiveness', 'syedul istighfar'])
  finds(q, 'sayyid-istighfar', 1);
for (const q of ['sayyidul istighfar', 'sayyed ul istighfar']) finds(q, 'sayyid-istighfar', 1, 'all', 'dhikr');

// --- Kalimah Ṭayyibah ---
for (const q of ['kalima tayyaba', 'kalima tayyibah', 'kalimat tayyibah', 'first kalima', 'la ilaha illallah', 'lailahaillallah'])
  finds(q, 'kalimah-tayyibah', 2, 'all', 'dhikr');

// --- istighfār: every spelling lists the istighfār duʿāʾs ---
for (const q of ['istighfar', 'isthagfar', 'astaghfar', 'astagfirullah', 'forgiveness', 'repentance', 'tauba']) {
  const ids = top(q);
  assert.ok(ids.length >= 8, `"${q}" lists the istighfār duʿāʾs (got ${ids.length})`);
  assert.ok(ids.includes('sayyid-istighfar'), `"${q}" includes Sayyid al-Istighfār`);
}

// --- the duʿāʾs asked for by name ---
finds('rabbi inni', 'q2824', 2);
finds('rabbi inni lima anzalta ilayya min khairin faqeer', 'q2824', 1);
finds('durood e ibrahim', 'salawat-ibrahimiyyah', 1);
finds('darood', 'salawat-ibrahimiyyah', 4);
finds('ayatul kursi', 'ayat-kursi', 1);
finds('3 quls', 'three-quls', 1);
finds('cleaning nafs', 'ati-nafsi', 3);
finds('tazkiya', 'ati-nafsi', 3);
finds('anxiety', 'hamm-hazan', 4);
finds('health', 'afini', 4);
finds('wealth', 'ikfini', 5);
finds('forgivness', 'sayyid-istighfar', 6); // a typo still lands
finds('رب زدني علما', 'q20114', 1);
finds('bukhari 6306', 'sayyid-istighfar', 1);

// --- chips filter, and combine with the query ---
assert.ok(top('', 'forgiveness').every(id => DUA_LIBRARY.find(d => d.id === id)!.cats.includes('forgiveness')));
assert.ok(top('', 'forgiveness').length >= 10);
assert.deepEqual(top('ayatul kursi', 'salawat'), [], 'a query outside the chosen chip shows nothing from other chips');
assert.ok(top('yunus', 'hardship').includes('yunus'));
assert.equal(findInLibrary('', 'names').names.length, 99);
assert.equal(findInLibrary('', 'all').names.length, 0, 'names stay under their own chip until something is typed');
assert.equal(findInLibrary('ar rahman', 'names').names[0].tr, 'Ar-Raḥmān');
assert.equal(findInLibrary('the provider', 'all').names[0].tr, 'Ar-Razzāq');
assert.ok(findInLibrary('asmaul husna', 'all').names.length >= 90);
assert.ok(top('', 'all', 'dhikr').every(id => 'dhikr' in DUA_LIBRARY.find(d => d.id === id)!), 'the Dhikr screen only offers countable remembrances');

// --- nothing exact? still something close ---
const loose = findInLibrary('istighfar zebra', 'all');
assert.equal(loose.exact, false);
assert.ok(loose.items.some(d => d.id === 'sayyid-istighfar'));

// --- the durūds ---
for (const q of ['durood e taj', 'darood taj', 'durud-e-taj', 'daroodetaj']) {
  assert.equal(findInLibrary(q, 'all').items[0]?.id, 'durood-taj', `"${q}" finds Durūd-e-Tāj first`);
}
{
  const salawat = findInLibrary('', 'salawat').items.map(d => d.id);
  for (const id of ['salawat-ibrahimiyyah', 'salawat-alamin', 'salawat-kab', 'salawat-brief', 'salawat-ummi', 'salawat-azwaj', 'salawat-abdika', 'salawat-ahl-bayt', 'salawat-ibn-masud', 'durood-taj']) {
    assert.ok(salawat.includes(id), `Ṣalawāt chip lists ${id}`);
  }
  const darood = findInLibrary('darood', 'all').items.map(d => d.id);
  assert.ok(darood.filter(id => id.startsWith('salawat') || id === 'durood-taj').length >= 10, '"darood" lists every durūd');
  assert.ok(findInLibrary('durood', 'salawat', 'dhikr').items.some(d => d.id === 'durood-taj'), 'Durūd-e-Tāj can be added to dhikr');
  const taj = DUA_LIBRARY.find(d => d.id === 'durood-taj')!;
  assert.equal(taj.cite, 'Traditional ṣalawāt compilation (non-ḥadīth)');
  assert.ok(taj.weak, 'Durūd-e-Tāj is not shown with the verified badge');
}

// --- the library is well-formed ---
const ids = new Set<string>();
for (const d of DUA_LIBRARY) {
  assert.ok(!ids.has(d.id), `unique id ${d.id}`); ids.add(d.id);
  assert.ok(/[ء-ي]/.test(d.ar) && !d.ar.includes('�'), `${d.id} has clean Arabic`);
  assert.ok(/[ً-ْ]/.test(d.ar), `${d.id} Arabic is vocalised`);
  assert.ok(d.title && d.tr && d.en && d.cite && d.grade, `${d.id} has title, transliteration, meaning, source and grade`);
  if ('dhikr' in d) assert.ok(goalTitle(d).length <= 60, `${d.id} fits a dhikr goal title`);
}
for (const id of ['q2201', 'q20114', 'q2574', 't3513', 't2140']) assert.ok(ids.has(id), `existing saved id ${id} is kept`);
assert.equal(ASMA.length, 99);
assert.deepEqual(ASMA.map(a => a.n), Array.from({ length: 99 }, (_, i) => i + 1));

console.log('dua-search: all good');

// Run with:  npx tsx tests/i18n.test.ts
// Urdu / Roman Urdu: the Qur’an and ḥadīth wording (ur/scripture.ts, copied word for word from the
// published Urdu translations), the duʿāʾ-library and 99-names text, and citeText().
import assert from 'node:assert/strict';
import { dictFor, setLang } from '../src/i18n';
import { citeText } from '../src/i18n/cite';
import scripture from '../src/i18n/ur/scripture';
import urLibrary from '../src/i18n/ur/library';
import romanLibrary from '../src/i18n/roman/library';
import { DUA_LIBRARY } from '../src/content/duaLibrary';
import { STARTER_HADITH } from '../src/content/dailyHadith';
import { ASMA } from '../src/content/asma';

const ur = dictFor('ur');
const roman = dictFor('roman');

// 1. Every scripture value is non-empty Urdu (Arabic-script) text, and Roman Urdu shows the same text.
const ARABIC = /[؀-ۿﭐ-﷿ﹰ-﻿]/;
assert.ok(Object.keys(scripture).length > 0);
for (const [k, v] of Object.entries(scripture)) {
  assert.ok(v.trim(), `empty scripture entry for ${JSON.stringify(k)}`);
  assert.ok(ARABIC.test(v), `scripture entry has no Arabic-script letters: ${JSON.stringify(k)}`);
  assert.equal(ur[k], v, `ur dictionary does not serve the scripture entry for ${JSON.stringify(k)}`);
  assert.equal(roman[k], v, `roman dictionary does not serve the scripture entry for ${JSON.stringify(k)}`);
}

// 2. The library dictionaries are app-written text only, with the same keys in both languages.
for (const k of Object.keys(urLibrary)) {
  assert.ok(k in romanLibrary, `roman library lacks ${JSON.stringify(k)}`);
  assert.ok(!(k in scripture), `key is in both library.ts and scripture.ts: ${JSON.stringify(k)}`);
}
for (const k of Object.keys(romanLibrary)) assert.ok(k in urLibrary, `ur library lacks ${JSON.stringify(k)}`);
for (const d of DUA_LIBRARY) assert.ok(!(d.en in urLibrary), `a duʿāʾ meaning has a hand-written entry: ${d.id}`);

// 3. Every duʿāʾ title and grade, and every one of the 99 names' meanings, is translated in both.
for (const d of DUA_LIBRARY) for (const s of [d.title, d.grade]) {
  assert.ok(s in ur, `no ur entry for ${d.id}: ${JSON.stringify(s)}`);
  assert.ok(s in roman, `no roman entry for ${d.id}: ${JSON.stringify(s)}`);
}
for (const a of ASMA) {
  assert.ok(a.en in ur, `no ur meaning for name ${a.n}: ${a.en}`);
  assert.ok(a.en in roman, `no roman meaning for name ${a.n}: ${a.en}`);
}

// 4. Ḥadīth of the day: every text has its Urdu wording, unless listed here with the reason.
const HADITH_LEFT_ENGLISH: Record<string, string> = {};
for (const h of STARTER_HADITH) {
  if (h.text in HADITH_LEFT_ENGLISH) continue;
  assert.ok(h.text in scripture, `no Urdu wording for the ḥadīth from ${h.src}: ${h.text.slice(0, 60)}`);
}

// 5. Duʿāʾ meanings: every one has its Urdu wording, unless listed here with the reason.
const DUA_LEFT_ENGLISH: Record<string, string> = {
  'kalimah-tayyibah': 'the wording joins two sources; no single published Urdu sentence gives it',
  'kalimah-tamjid': 'the Urdu Muslim (2137) leaves the four phrases in Arabic, untranslated',
  'la-hawla': 'the Urdu Bukhārī leaves the phrase in Arabic, untranslated',
  'ibn-masud': 'Musnad Aḥmad is not among the Urdu translations used',
  'salawat-ahl-bayt': 'the Urdu Abū Dāwūd leaves the ṣalawāt in Arabic, untranslated',
  'durood-taj': 'not from the Qur’an or Sunnah; there is no source translation to copy',
  'three-quls': 'the English describes the three sūrahs rather than quoting them',
  'tahlil-10': 'the Urdu translation leaves the phrase in Arabic, untranslated',
  'subhan-azim': 'the Urdu Tirmidhī leaves the phrase in Arabic, untranslated',
  'subhanallah-bihamdih': 'the Urdu translation leaves the phrase in Arabic, untranslated',
  'two-words': 'the Urdu Bukhārī leaves the two phrases in Arabic, untranslated',
};
for (const id of Object.keys(DUA_LEFT_ENGLISH)) assert.ok(DUA_LIBRARY.some(d => d.id === id), `allow-list names an unknown duʿāʾ: ${id}`);
for (const d of DUA_LIBRARY) {
  if (d.id in DUA_LEFT_ENGLISH) continue;
  assert.ok(d.en in scripture, `no Urdu wording for duʿāʾ ${d.id}`);
}

// 6. citeText.
const CITE = 'Ṣaḥīḥ al-Bukhārī 6307 · Ṣaḥīḥ Muslim 2702';
setLang('en');
assert.equal(citeText(CITE), CITE, 'English leaves citations unchanged');
assert.equal(citeText('Sūrat al-Baqarah 2:201'), 'Sūrat al-Baqarah 2:201');
setLang('ur');
assert.equal(citeText(CITE), 'صحیح بخاری 6307 · صحیح مسلم 2702');
for (const d of DUA_LIBRARY) assert.equal(citeText(d.grade), ur[d.grade], `ur grade differs from citeText for ${d.id}`);
setLang('roman');
assert.equal(citeText(CITE), 'Sahih Bukhari 6307 · Sahih Muslim 2702');
for (const d of DUA_LIBRARY) assert.equal(citeText(d.grade), roman[d.grade], `roman grade differs from citeText for ${d.id}`);
// Translator credit follows the text on screen: Junagarhi only when the Urdu meaning is shown.
const HASHR = '“O you who have believed, fear Allah. And let every soul look to what it has put forth for tomorrow.”';
setLang('ur');
assert.equal(citeText('Sūrat al-Ḥashr 59:18 · Translation: Sahih International', HASHR), 'سورۃ الحشر 59:18 · اردو ترجمہ: مولانا محمد جوناگڑھی');
assert.equal(citeText('Translation: Sahih International', 'a text with no Urdu'), 'Translation: Sahih International');
assert.equal(citeText('Translation: Sahih International'), 'Translation: Sahih International');
setLang('en');
assert.equal(citeText('Translation: Sahih International', HASHR), 'Translation: Sahih International');

console.log(`i18n: ${Object.keys(scripture).length} scripture entries, ${Object.keys(urLibrary).length} library entries ✓`);

/**
 * Every app-written text in src/content/library.ts that a screen shows has an Urdu and a Roman Urdu
 * translation, keeps its {placeholders}, and is never blank.
 *   npx tsx tests/i18n-content.test.ts
 *
 * Left out on purpose (no entry expected here):
 *  - Qur’an and ḥadīth quotations (REM.text, ADHKAR.meaning in “…”, ADUA.en, ILM.quote, SEASONS.quote,
 *    VIRTUES.refs.text): their Urdu comes from published translations (src/i18n/ur/scripture.ts).
 *  - Citations and grades (cite, src, grade, refs.tr, ex.src, a REM.who that is a sūrah reference):
 *    translated by citeText().
 *  - ids, icons, codes, numbers and Arabic (`ar`).
 */
import * as L from '../src/content/library';
import { ROMAN } from '../src/i18n/roman';
import { UR } from '../src/i18n/ur';
import urContent from '../src/i18n/ur/content';
import romanContent from '../src/i18n/roman/content';

/** A quotation of the Qur’an or a ḥadīth: the scripture pass translates it, not this dictionary. */
const isQuote = (s: string) => s.includes('“');
/** A citation line shown through citeText(). */
const isCite = (s: string) => /^Sūrat\b/.test(s);

const shown: [string, string][] = [];
const add = (where: string, ...texts: (string | undefined)[]) => {
  for (const s of texts) if (s) shown.push([where, s]);
};

L.AREAS.forEach(a => add(`AREAS.${a.id}`, a.label, a.sug));
L.Q14.forEach(q => add(`Q14.${q.id}`, q.q, q.help, ...q.chips));
L.DIMS.forEach(d => add(`DIMS.${d.id}`, d.label, d.short));
L.REM.forEach((r, i) => { if (!isCite(r.who)) add(`REM[${i}].who`, r.who); });
L.PRAYERS.forEach(p => add(`PRAYERS.${p.id}`, p.name));
L.ADHKAR.forEach(a => { add(`ADHKAR.${a.id}`, a.title, a.times); if (!isQuote(a.meaning)) add(`ADHKAR.${a.id}.meaning`, a.meaning); });
// ADUA: only `en` is text, and it is a quotation.
L.EXTRA.forEach(x => add(`EXTRA.${x.id}`, x.label, x.sub));
L.JOURNEYS.forEach(j => add(`JOURNEYS.${j.id}`, j.title, j.objective, ...j.actions, j.challenge, ...j.questions));
add('ILMCATS', ...L.ILMCATS);
L.ILM.forEach(x => add(`ILM.${x.id}`, x.cat, x.title, x.body, x.prompt));
L.RCATS.forEach(r => add(`RCATS.${r.id}`, r.label));
add('RPROMPTS', ...L.RPROMPTS);
L.MENDTYPES.forEach(m => add(`MENDTYPES.${m.id}`, m.label));
L.DEEDS.forEach((d, i) => add(`DEEDS[${i}]`, d.t));
L.HEARTP.forEach(h => add(`HEARTP.${h.id}`, h.label));
L.SEASONS.forEach(s => add(`SEASONS.${s.id}`, s.name, s.name.replace(/ 14\d\d$/, ''), ...s.prompts));
L.VIRTUES.forEach(v => add(`VIRTUES.${v.id}`, v.name, v.en, v.desc, v.example, ...v.prompts, ...v.ex.map(e => e.text), ...v.refs.map(r => r.kind)));

let failed = 0;
const fail = (msg: string) => { failed++; console.log(`  ✗ ${msg}`); };

// 1. Every shown text has both translations.
const missing = shown.filter(([, s]) => !(s in UR) || !(s in ROMAN));
if (missing.length) {
  console.log(`Missing translations (${missing.length}):`);
  for (const [where, s] of missing) fail(`[${[!(s in UR) && 'ur', !(s in ROMAN) && 'roman'].filter(Boolean).join(', ')}] ${where}: ${JSON.stringify(s)}`);
}

// 2. The two content dictionaries have the same keys, and nothing is blank.
for (const k of Object.keys(urContent)) if (!(k in romanContent)) fail(`in ur/content but not roman/content: ${JSON.stringify(k)}`);
for (const k of Object.keys(romanContent)) if (!(k in urContent)) fail(`in roman/content but not ur/content: ${JSON.stringify(k)}`);
for (const [name, d] of [['ur', urContent], ['roman', romanContent]] as const)
  for (const [k, v] of Object.entries(d)) if (!v.trim()) fail(`empty ${name} entry: ${JSON.stringify(k)}`);

// 3. Placeholders survive translation.
const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(' ');
for (const [name, d] of [['ur', urContent], ['roman', romanContent]] as const)
  for (const [k, v] of Object.entries(d)) if (holes(k) !== holes(v)) fail(`${name} placeholders differ for ${JSON.stringify(k)}: "${holes(k)}" vs "${holes(v)}"`);

// 4. No quotation slipped into this hand-written dictionary.
for (const [where, s] of [
  ...L.REM.map((r, i) => [`REM[${i}].text`, r.text]),
  ...L.ADUA.map(a => [`ADUA.${a.id}.en`, a.en]),
  ...L.ILM.filter(x => isQuote(x.quote)).map(x => [`ILM.${x.id}.quote`, x.quote]),
  ...L.SEASONS.map(s => [`SEASONS.${s.id}.quote`, s.quote]),
  ...L.VIRTUES.flatMap(v => v.refs.map(r => [`VIRTUES.${v.id}.refs`, r.text])),
]) if (s in urContent) fail(`quotation has a hand-written entry (belongs in scripture.ts): ${where}`);

const uniq = new Set(shown.map(([, s]) => s)).size;
if (failed) { console.log(`\ni18n-content: ${failed} problem(s)`); process.exit(1); }
console.log(`i18n-content: ${uniq} library texts translated (${Object.keys(urContent).length} content keys) ✓`);

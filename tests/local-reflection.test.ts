// Run with:  npx tsx tests/local-reflection.test.ts
// The free, on-device weekly "Reflection mirror": deterministic, private, and gentle.
import assert from 'node:assert/strict';
import { DEEDS, ILM, VIRTUES } from '../src/content/library';
import { MIRROR_THEMES } from '../src/content/reflectionMirror';
import { buildLocalMirror, hasKeyword, mirrorEntries, MIRROR_MAX_ENTRIES, normalise, scoreThemes } from '../src/services/localReflectionSummary';
import type { Entry } from '../src/store/types';

const mk = (id: string, date: string, over: Partial<Entry>): Entry => ({ id, date, createdAt: `${date}T21:00:00.000Z`, updatedAt: `${date}T21:00:00.000Z`, type: 'muhasaba', title: `Title ${id}`, body: '', areas: ['patience'], intention: '', qa: [], ...over });
const week: Entry[] = [
  mk('e1', '2026-12-04', { qa: [{ qid: 's1', q: 'Did I control my anger?', chip: 'I struggled', text: 'I snapped at Bilal when he asked for help with homework. I was irritated and tired.' }], intention: 'Speak gently with Mama when she calls.' }),
  mk('e2', '2026-12-03', { type: 'note', title: 'Patience', body: 'Lost my temper in traffic again, then felt calm after Maghrib.', areas: ['anger'] }),
  mk('e3', '2026-12-02', { qa: [{ qid: 'o3', q: 'Did I treat my family kindly?', chip: 'A little', text: 'Called my mother and my sister after dinner.' }] }),
  mk('e4', '2026-12-01', { type: 'note', body: 'Grateful for a quiet morning. Alhamdulillah for small blessings.' }),
];

// --- privacy & bounds ---
const many = Array.from({ length: 12 }, (_, i) => mk(`m${i}`, `2026-11-${String(10 + i).padStart(2, '0')}`, {}));
assert.equal(mirrorEntries(many).length, MIRROR_MAX_ENTRIES, 'reads at most 7 entries');
assert.equal(mirrorEntries(many)[0].id, 'm11', 'most recent first');
const intruder = { ...mk('x', '2026-12-05', { body: 'SECRET heart page about my struggle with Fajr' }), type: 'heart' } as unknown as Entry;
const withIntruder = buildLocalMirror([...week, intruder], ['patience']);
assert.equal(withIntruder.entryCount, 4, 'anything that is not a check-in or a note is dropped');
assert.ok(!JSON.stringify(withIntruder).includes('SECRET'), 'non-journal text never reaches the mirror');

// --- deterministic ---
assert.deepEqual(buildLocalMirror(week, ['patience']), buildLocalMirror([...week].reverse(), ['patience']), 'same entries → same mirror, whatever the order');

// --- structure ---
const m = buildLocalMirror(week, ['patience', 'family']);
const sentences = m.overview.split(/(?<=[.”])\s+/).filter(Boolean);
assert.ok(sentences.length >= 2 && sentences.length <= 3, `2–3 sentences: ${m.overview}`);
assert.ok(m.themes.length >= 1 && m.themes.length <= 3, 'up to 3 themes');
assert.equal(m.themes[0].id, 'anger', `anger came up most: ${JSON.stringify(m.themes)}`);
assert.ok(m.themes.some(t => t.id === 'family'), 'family came up');
assert.ok(m.question.endsWith('?'), 'one question');
assert.ok(m.practice && m.practice.text.length > 10 && m.practice.from, 'one practice with its origin');
assert.match(m.overview, /Speak gently with Mama/, 'the person’s own intention is mirrored back');
// The anger question comes from the curated bank or the Ḥilm trait’s own prompts.
const hilm = VIRTUES.find(v => v.id === 'hilm')!;
const angerTheme = MIRROR_THEMES.find(t => t.id === 'anger')!;
assert.ok([...angerTheme.ask, ...hilm.prompts].includes(m.question), 'question is from the local bank');

// --- gentle language: no grading, no verdicts ---
const harsh = /\b(fail|failed|failure|bad|sin|sinful|haram|ḥarām|must|should have|score|grade|weak|lazy|poor)\b/i;
for (const variant of [m, buildLocalMirror([], []), buildLocalMirror(week.slice(3), []), buildLocalMirror(many, [])]) {
  assert.ok(!harsh.test(`${variant.overview} ${variant.question}`), `no judging words: ${variant.overview} ${variant.question}`);
}

// --- empty and quiet weeks still get something kind ---
const empty = buildLocalMirror([], ['patience']);
assert.equal(empty.themes.length, 0);
assert.ok(empty.overview && empty.question && empty.practice?.text, 'an empty selection still gets a calm mirror');
const quiet = buildLocalMirror([mk('q1', '2026-12-01', { areas: [] })], []);
assert.match(quiet.overview, /Tuesday evening/, `names the evening: ${quiet.overview}`);

// --- crisis language: the mirror steps aside ---
const heavy = buildLocalMirror([...week, mk('c1', '2026-12-05', { type: 'note', body: 'Some nights I feel there is no reason to live.' })], []);
assert.equal(heavy.support, true);
assert.equal(heavy.themes.length, 0);
assert.equal(heavy.practice, null);
assert.match(heavy.overview, /someone you trust/);
assert.ok(!buildLocalMirror(week, []).support, 'ordinary weeks are not flagged');

// --- keyword matching ---
assert.equal(normalise('Duʿāʾ & Qur’an!'), ' du a qur an ');
assert.ok(hasKeyword(normalise('I was irritated'), 'irritat'));
assert.ok(hasKeyword(normalise('the group chat got loud'), 'group chat'), 'phrases match');
assert.ok(!hasKeyword(normalise('character'), 'act'), 'not in the middle of a word');
assert.equal(scoreThemes([mk('n', '2026-12-01', { areas: [], body: '' })]).length, 0, 'nothing written → no themes');

// --- the bank points at real content ---
for (const t of MIRROR_THEMES) {
  assert.ok(VIRTUES.some(v => v.id === t.virtue), `${t.id}: virtue ${t.virtue} exists`);
  for (const d of t.deeds) assert.ok(DEEDS.some(x => x.t === d), `${t.id}: deed “${d}” exists`);
  if (t.lesson) assert.ok(ILM.some(l => l.id === t.lesson), `${t.id}: lesson ${t.lesson} exists`);
  for (const q of t.ask) assert.ok(q.endsWith('?'), `${t.id}: “${q}” is a question`);
}

console.log('local reflection mirror ✓');

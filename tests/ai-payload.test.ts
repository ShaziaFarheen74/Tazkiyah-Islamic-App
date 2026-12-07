// Run with:  npx tsx tests/ai-payload.test.ts
// Client-side half of the consent and privacy contract for the Reflection assistant.
import assert from 'node:assert/strict';
import { buildAssistantPayload, buildAssistantRequest, MAX_CHARS, MAX_ENTRIES } from '../src/lib/aiPayload';
import type { Entry } from '../src/store/types';

const mk = (id: string, date: string, over: Partial<Entry>): Entry => ({ id, date, createdAt: `${date}T21:00:00.000Z`, updatedAt: `${date}T21:00:00.000Z`, type: 'muhasaba', title: `Title ${id}`, body: '', areas: ['patience'], intention: '', qa: [], ...over });
const entries: Entry[] = [
  mk('e1', '2026-12-04', { qa: [{ qid: 'o1', q: 'Did I hurt anyone through my words or actions?', chip: 'Yes, I think so', text: 'I was sharp with Bilal when he asked for help with his homework.' }], intention: 'Speak gently with Mama when she calls.' }),
  mk('e2', '2026-12-03', { type: 'note', body: 'Read about the man who was told not to become angry, three times over.' }),
  mk('e3', '2026-12-02', { qa: [{ qid: 'o1', q: 'Did I hurt anyone through my words or actions?', chip: 'Maybe', text: 'I made a joke about the presentation in the group chat and it stung.' }] }),
  mk('e4', '2026-12-01', { type: 'note', body: 'Called Khala Rukhsana like I said I would and we talked for an hour.' }),
  mk('e5', '2026-11-30', { qa: [{ qid: 's3', q: 'Did I waste my time?', chip: 'A lot', text: 'Two hours of scrolling after Isha that I will not get back at all.' }] }),
];
// Everything else a person keeps in Rah-e-Tazkiyah. None of it may ever appear in a request.
const data: Record<string, unknown> = {
  entries,
  heart: { heart: [{ text: 'Worried about the test results and rehearsing bad news in my head.', date: '2026-12-03' }], struggle: [{ text: 'I keep delaying Fajr and I am ashamed of it.', date: '2026-12-01' }] },
  duas: [{ id: 'd1', title: 'For Mama’s health', cat: 'Family', text: 'Grant her ease in her body and peace in her heart always.', updated: '2026-11-27' }],
  rNotes: { parents: 'Mama has asked twice about the bank paperwork and Abu is too proud to ask.' },
  mend: [{ id: 'm1', t: 'Apologise to Bilal for my tone on Friday evening', type: 'apologise', done: false }],
  salahNote: { '2026-11-29': 'Put my prayer mat by the desk so Asr does not slip past.' },
  extraNote: 'Gave ten pounds to the masjid appeal after Jumuah prayers.',
  vNotes: { sabr: { 0: 'Felt rushed at the school gate and snapped at the children.' } },
  verses: [{ id: 'v1', ref: 'Sūrat al-Raʿd 13:28', text: 'x', lesson: 'My restlessness at night comes from scrolling, not lack of rest.', apply: 'Replace ten minutes of my phone before sleep with dhikr.', date: '2026-12-01' }],
  seasons: { answers: { ramadan: { 0: 'What do I hope this fast does for me this year, truly?' } } },
};
const chosen = entries.slice(0, 2);
const unchosen = entries.slice(2);

// 1. Nothing is built unless the assistant is switched on and something is chosen.
assert.equal(buildAssistantRequest({ aiOn: false, chosen, focusAreaLabels: [] }).ok, false, 'assistant off → no request');
assert.equal(buildAssistantRequest({ aiOn: true, chosen: [], focusAreaLabels: [] }).ok, false, 'nothing ticked → no request');
const built = buildAssistantRequest({ aiOn: true, chosen, focusAreaLabels: ['Patience'] });
assert.ok(built.ok);
assert.equal(built.body.consent, true);
assert.equal(built.body.entries.length, chosen.length);

// 2. Only the ticked entries are in the request — never the rest of the journal.
const wire = JSON.stringify(built.body);
const distinctive = (e: Entry) => [e.body, ...e.qa.map(q => q.text)].filter(t => t && t.length > 25);
for (const e of chosen) assert.ok(distinctive(e).some(t => wire.includes(t.slice(0, 25))), 'a chosen entry is included');
for (const e of unchosen) for (const t of distinctive(e)) assert.ok(!wire.includes(t.slice(0, 25)), 'an unticked entry must not be sent');

// 3. Private areas have no path into a request: Between Me & Allah, duʿāʾs, Rights notes, salah notes.
const privateTexts: string[] = [];
const walk = (v: unknown) => { if (typeof v === 'string') { if (v.length > 20) privateTexts.push(v); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
for (const k of ['heart', 'duas', 'rNotes', 'mend', 'salahNote', 'extraNote', 'vNotes', 'verses', 'seasons']) walk(data[k]);
assert.ok(privateTexts.length > 5, 'sample data has private pages to check against');
const everything = JSON.stringify(buildAssistantRequest({ aiOn: true, chosen: entries, focusAreaLabels: [] }));
for (const t of privateTexts) assert.ok(!everything.includes(t.slice(0, 30)), `private text must never be sent: "${t.slice(0, 30)}…"`);

// 4. Only date + text per entry: no ids, titles, timestamps, names or settings.
for (const e of built.body.entries) assert.deepEqual(Object.keys(e).sort(), ['date', 'text']);
assert.deepEqual(Object.keys(built.body).sort(), ['consent', 'entries', 'focus_areas', 'mode']);
assert.ok(!wire.includes(chosen[0].id));

// 5. Size is bounded on the device as well as on the server.
const big: Entry = { ...entries[0], id: 'big', qa: [], type: 'note', body: 'x'.repeat(20000), intention: '' };
const many = buildAssistantPayload(Array(12).fill(big));
assert.ok(many.length <= MAX_ENTRIES);
assert.ok(many.reduce((n, e) => n + e.text.length, 0) <= MAX_CHARS);

console.log('✓ assistant client payload: consent and privacy checks passed');

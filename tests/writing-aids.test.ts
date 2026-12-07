// Run with:  npx tsx tests/writing-aids.test.ts
// Voice typing and "Help me begin": they only ever add to what the person wrote, the prompt bank
// stays gentle, and on the web the browser is only used when it promises on-device recognition.
import assert from 'node:assert/strict';
import { INNER_STATES } from '../src/content/innerStates';
import { appendDictation, insertPromptHeader } from '../src/lib/writing';

// --- appending dictated words never overwrites ---
assert.equal(appendDictation('', 'i felt calm after fajr'), 'I felt calm after fajr');
assert.equal(appendDictation('Today was long', 'and I was tired'), 'Today was long and I was tired');
assert.equal(appendDictation('Today was long.', 'i rested after asr'), 'Today was long. I rested after asr');
assert.equal(appendDictation('First thought\n', 'second thought'), 'First thought\nSecond thought', 'a new line starts a new sentence');
assert.equal(appendDictation('Typed words  ', '  spoken   words '), 'Typed words spoken words');
assert.equal(appendDictation('Kept as is', '   '), 'Kept as is', 'empty speech changes nothing');
for (const typed of ['', 'a', 'Something I typed.', 'Line one\nLine two']) {
  assert.ok(appendDictation(typed, 'more').startsWith(typed.trimEnd()), 'what was typed stays at the start, untouched');
}

// --- prompt header goes above, writing kept below ---
assert.equal(insertPromptHeader('', 'What felt heavy?'), 'What felt heavy?\n\n');
assert.equal(insertPromptHeader('I already wrote this.', 'What felt heavy?'), 'What felt heavy?\n\nI already wrote this.');
assert.equal(insertPromptHeader('What felt heavy?\n\nmore', 'What felt heavy?'), 'What felt heavy?\n\nmore', 'not added twice');

// --- the "Help me begin" bank: gentle, plain, no rulings or quotations ---
const required = ['restless', 'grateful', 'heavy', 'impatient', 'hopeful', 'disconnected'];
for (const id of required) assert.ok(INNER_STATES.some(s => s.id === id), `has “${id}”`);
const banned = /\b(haram|ḥarām|halal|ḥalāl|sin|sinful|punish|hell|fard|farḍ|wajib|wājib|obligatory|must|should have|failed|bad muslim|reward)\b|[“"]|ﷺ|\(\d+:\d+\)|ḥadīth|hadith|surah|sūrah|qur.?an says/i;
for (const s of INNER_STATES) {
  assert.ok(s.label && s.meaning.length > 10, `${s.id}: has a plain-English meaning`);
  assert.ok(s.prompts.length >= 3, `${s.id}: several questions to cycle through`);
  for (const p of s.prompts) {
    assert.ok(p.trim().endsWith('?') || /\.$/.test(p) && p.includes('?'), `${s.id}: “${p}” is a question`);
    assert.ok(!banned.test(p), `${s.id}: “${p}” stays a gentle mirror`);
  }
}

// --- web dictation: on-device only, or not at all ---
(async () => {
  const g = globalThis as any;
  const web = await import('../src/lib/speech/dictation.web');
  const lang = 'en-GB';

  g.window = {};
  assert.equal(await web.dictationAvailability(lang), 'unavailable', 'no Web Speech API (e.g. Firefox) → hidden');

  class CloudOnly { start() { throw new Error('must not start'); } stop() {} abort() {} }
  g.window = { webkitSpeechRecognition: CloudOnly };
  assert.equal(await web.dictationAvailability(lang), 'unavailable', 'a browser that can only recognise speech in the cloud → hidden');
  let ended = 0, problem = '';
  assert.equal(await web.startDictation(lang, { onPartial() {}, onFinal() {}, onError(p) { problem = p; }, onEnd() { ended++; } }), null);
  assert.equal(problem, 'unavailable'); assert.equal(ended, 1, 'onEnd always fires once');

  let created: any = null;
  class OnDevice {
    static available = async (o: any) => (o.processLocally === true && o.langs[0] === lang ? 'available' : 'unavailable');
    lang = ''; continuous = false; interimResults = false; maxAlternatives = 0; processLocally = false;
    onresult: any = null; onerror: any = null; onend: any = null; started = false;
    constructor() { created = this; }
    start() { this.started = true; }
    stop() { this.onend?.(); }
    abort() { this.onend?.(); }
  }
  g.window = { SpeechRecognition: OnDevice };
  assert.equal(await web.dictationAvailability(lang), 'available', 'offers on-device recognition → mic shown (the real check runs on tap)');

  class NotForThisLanguage extends OnDevice { static available = async () => 'unavailable' as const; }
  g.window = { SpeechRecognition: NotForThisLanguage };
  let why = '';
  assert.equal(await web.startDictation(lang, { onPartial() {}, onFinal() {}, onError(p) { why = p; }, onEnd() {} }), null, 'never falls back to cloud recognition');
  assert.equal(why, 'unavailable');

  g.window = { SpeechRecognition: OnDevice };
  const finals: string[] = [], partials: string[] = [];
  let ends = 0;
  const session = await web.startDictation(lang, { onPartial: t => partials.push(t), onFinal: t => finals.push(t), onError() {}, onEnd() { ends++; } });
  assert.ok(session && created?.started, 'starts');
  assert.equal(created.processLocally, true, 'audio is processed on the device');
  assert.equal(created.continuous, true);
  const res = (text: string, isFinal: boolean) => Object.assign([{ transcript: text }], { isFinal });
  created.onresult({ resultIndex: 0, results: [res('I felt', false)] });
  created.onresult({ resultIndex: 0, results: [res('I felt grateful today', true)] });
  assert.deepEqual(finals, ['I felt grateful today']);
  assert.equal(partials[0], 'I felt');
  session!.stop(); session!.stop();
  assert.equal(ends, 1, 'onEnd fires once even if stop is pressed twice');

  class Downloadable extends OnDevice {
    static available = async () => 'downloadable' as const;
    static install = async () => true;
  }
  g.window = { SpeechRecognition: Downloadable };
  assert.ok(await web.startDictation(lang, { onPartial() {}, onFinal() {}, onError() {}, onEnd() {} }), 'installs the offline language pack, then listens');

  delete g.window;
  console.log('writing aids ✓');
})().catch(e => { console.error(e); process.exit(1); });

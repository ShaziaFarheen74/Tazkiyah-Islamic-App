/**
 * Forgiving search for the duʿāʾ and dhikr library — pure logic, no React, so it can be tested on its own.
 *
 * People type the same words many ways: "istighfar", "isthagfar", "astaghfar"; "kalima tayyaba",
 * "kalimat tayyibah"; "durood", "darood", "durūd". Three layers make those meet:
 *  1. folding — diacritics, ʿ/ʾ, hyphens and case are dropped ("Sayyid al-Istighfār" → "sayyid al istighfar");
 *  2. a consonant skeleton — vowels go, close spellings merge (th→t, dh→z, q→k, doubled letters once),
 *     so "isthagfar" and "istighfar" both become "stgfr";
 *  3. aliases — each document carries the topics and nicknames people search with.
 * Arabic queries are matched without tashkīl against the Arabic text.
 */

/** Weighted text fields of one searchable document. */
export type SearchDoc = { id: string; fields: { text: string; w: number }[]; ar?: string };
type Word = { f: string; s: string };
type Indexed = { id: string; fields: { words: Word[]; joined: string; w: number }[]; ar: string };
export type Hit = { id: string; score: number };

const STOP = new Set(['al', 'ul', 'el', 'il', 'ar', 'an', 'as', 'ash', 'at', 'az', 'ad', 'adh', 'the', 'of', 'for', 'a', 'to', 'and', 'e', 'dua', 'duas', 'duaa', 'dhikr', 'zikr', 'my', 'me', 'with', 'in', 'on']);

/** Latin text → lowercase ASCII words. */
export function fold(s: string): string {
  return s
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[ʿʾ'’`‘ʼ]/g, '')
    .replace(/[^a-z0-9؀-ۿ]+/g, ' ')
    .trim();
}

/** "isthagfar" → "stgfr", "tayyibah" → "tb", "dhikr" → "zkr". */
export function skeleton(word: string): string {
  let w = word.replace(/([aeiou])h$/, '$1'); // tayyibah → tayyiba, kalimah → kalima
  w = w
    .replace(/dh|zh/g, 'z').replace(/th/g, 't').replace(/kh/g, 'k').replace(/gh/g, 'g').replace(/sh/g, 's')
    .replace(/ph/g, 'f').replace(/q/g, 'k').replace(/c/g, 'k').replace(/v/g, 'w').replace(/x/g, 'ks');
  w = w.replace(/[aeiouy]/g, '');
  return w.replace(/(.)\1+/g, '$1');
}

const AR_MARKS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
/** Arabic without tashkīl; alif, yāʾ and tāʾ marbūṭah forms merged. */
export function foldArabic(s: string): string {
  return s.replace(AR_MARKS, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '')
    .replace(/[^ء-ي]+/g, ' ').trim();
}
const hasArabic = (s: string) => /[ء-ي]/.test(s);

const words = (text: string): Word[] => fold(text).split(' ').filter(Boolean).map(f => ({ f, s: skeleton(f) }));

export function buildIndex(docs: SearchDoc[]): Indexed[] {
  return docs.map(d => ({
    id: d.id,
    ar: d.ar ? foldArabic(d.ar) : '',
    fields: d.fields.filter(x => x.text).map(x => {
      const ws = words(x.text);
      return { words: ws, joined: ws.map(w => w.s).join(''), w: x.w };
    }),
  }));
}

/** The query split into the words that matter. Exported for tests. */
export function queryTokens(q: string): Word[] {
  const all = words(q);
  const kept = all.filter(t => !STOP.has(t.f));
  return kept.length ? kept : all;
}

/** How well one query word matches one field: 0 (not at all) to 1 (exact word). */
function tokenScore(t: Word, field: Indexed['fields'][number]): number {
  let best = 0;
  for (const w of field.words) {
    if (w.f === t.f) return 1;
    if (w.f.startsWith(t.f) && t.f.length >= 2) best = Math.max(best, 0.85);
    else if (t.s.length >= 2 && w.s === t.s) best = Math.max(best, 0.8);
    else if (t.s.length >= 3 && w.s.startsWith(t.s)) best = Math.max(best, 0.65);
    else if (t.s.length >= 4 && w.s.includes(t.s)) best = Math.max(best, 0.5);
    else if (t.f.length >= 4 && w.f.includes(t.f)) best = Math.max(best, 0.5);
  }
  // Run-together spellings: "lailahaillallah", "sayyidulistighfar", "subhanallah".
  if (!best && t.s.length >= 4 && field.joined.includes(t.s)) best = 0.45;
  return best;
}

function score(doc: Indexed, tokens: Word[], arQuery: string): { all: boolean; score: number } {
  if (arQuery) {
    const i = doc.ar.indexOf(arQuery);
    return i < 0 ? { all: false, score: 0 } : { all: true, score: 10 - Math.min(5, i / 20) };
  }
  let total = 0, matched = 0;
  for (const t of tokens) {
    let best = 0;
    for (const f of doc.fields) { const s = tokenScore(t, f) * f.w; if (s > best) best = s; }
    if (best > 0) matched++;
    total += best;
  }
  return { all: matched === tokens.length, score: total };
}

/**
 * Every document matching all the query's words, best first. When nothing matches every word,
 * falls back to documents matching any of them (`exact: false`), so a search never comes back empty-handed.
 */
export function search(index: Indexed[], query: string): { hits: Hit[]; exact: boolean } {
  const q = query.trim();
  if (!q) return { hits: index.map(d => ({ id: d.id, score: 0 })), exact: true };
  const arQuery = hasArabic(q) ? foldArabic(q) : '';
  const tokens = arQuery ? [] : queryTokens(q);
  if (!arQuery && !tokens.length) return { hits: index.map(d => ({ id: d.id, score: 0 })), exact: true };
  const scored = index.map(d => ({ id: d.id, ...score(d, tokens, arQuery) }));
  const order = (a: { score: number }, b: { score: number }) => b.score - a.score;
  const all = scored.filter(s => s.all && s.score > 0).sort(order);
  if (all.length || arQuery) return { hits: all.map(({ id, score: s }) => ({ id, score: s })), exact: true };
  const some = scored.filter(s => s.score > 0).sort(order);
  return { hits: some.map(({ id, score: s }) => ({ id, score: s })), exact: false };
}

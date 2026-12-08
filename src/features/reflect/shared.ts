import { DIMS, Q14 } from '@/content/library';
import type { DimId, Question } from '@/content/types';
import type { Entry, ReflectionDraft } from '@/store/types';
import { t } from '../../i18n';

/** The four questions used by "Begin gently" after a break. */
export const GENTLE_IDS = ['a1', 's1', 'o1', 's5'];

export const isGentle = (d: ReflectionDraft | null | undefined) => !!(d as { gentle?: boolean } | null | undefined)?.gentle;

export function questionsFor(dims: DimId[], gentle = false): Question[] {
  const qs = Q14.filter(q => dims.includes(q.dim));
  return gentle ? qs.filter(q => GENTLE_IDS.includes(q.id)) : qs;
}

export const orderedDims = (dims: DimId[]) => DIMS.map(d => d.id).filter(id => dims.includes(id));

export const answeredCount = (d: ReflectionDraft, qs: Question[]) =>
  qs.reduce((n, q) => n + ((d.ans[q.id] ?? '').trim() || d.chip[q.id] ? 1 : 0), 0);

export const minutesFor = (n: number) => Math.max(3, Math.round(n * 1.2));

export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

export function entryExcerpt(e: Entry): string {
  if (e.type === 'note') return e.body;
  return e.qa.find(x => x.text)?.text || e.intention || t('Reflected without writing — and that counts.');
}

export function entrySearchText(e: Entry): string {
  return [e.title, e.body, e.intention, ...e.qa.map(x => `${x.text} ${x.chip}`)].join(' ').toLowerCase();
}

export function newDraft(date: string, dims: DimId[], gentle = false): ReflectionDraft {
  const d: ReflectionDraft & { gentle?: boolean } = { date, idx: 0, stage: 'q', ans: {}, chip: {}, intText: '', dims: orderedDims(dims) };
  if (gentle) d.gentle = true;
  return d;
}

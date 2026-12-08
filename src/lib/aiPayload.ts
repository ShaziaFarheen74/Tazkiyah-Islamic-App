/**
 * Builds the one request the Reflection assistant ever sends. Pure — no storage, network or
 * React Native imports — so the privacy contract below is unit-tested (tests/ai-payload.test.ts).
 *
 *  - Input is ONLY the entries the person ticked for this request. Nothing here can read the store,
 *    so "Between Me & Allah" pages, duʿāʾs, Rights notes and unticked entries have no path in.
 *  - Nothing is sent unless the assistant is switched on (`aiOn`) and at least one entry is chosen.
 *  - `consent: true` is attached only then; the server refuses any request without it.
 */
import type { Entry } from '@/store/types';
import { t } from '../i18n';

export const MAX_ENTRIES = 7;
export const MAX_CHARS = 6000;

export type AssistantRequestBody = {
  mode: 'weekly_summary';
  consent: true;
  entries: { date: string; text: string }[];
  focus_areas: string[];
};
export type BuiltRequest = { ok: true; body: AssistantRequestBody } | { ok: false; error: string };

/** The person's own words for the chosen entries, bounded in size. */
export function buildAssistantPayload(entries: Entry[]) {
  let budget = MAX_CHARS;
  return entries.slice(0, MAX_ENTRIES).map(e => {
    const parts: string[] = [];
    if (e.type === 'note') parts.push(e.body);
    for (const qa of e.qa) if (qa.chip || qa.text) parts.push(`${qa.q} — ${[qa.chip, qa.text].filter(Boolean).join('. ')}`);
    if (e.intention) parts.push(`Intention: ${e.intention}`);
    const text = parts.join('\n').slice(0, Math.max(0, budget));
    budget -= text.length;
    return { date: e.date, text };
  }).filter(e => e.text.length > 0);
}

export function buildAssistantRequest(opts: { aiOn: boolean; chosen: Entry[]; focusAreaLabels: string[] }): BuiltRequest {
  if (!opts.aiOn) return { ok: false, error: t('The Reflection assistant is off. You can turn it on in Profile.') };
  const entries = buildAssistantPayload(opts.chosen);
  if (!entries.length) return { ok: false, error: t('Choose at least one entry that has some writing in it.') };
  return { ok: true, body: { mode: 'weekly_summary', consent: true, entries, focus_areas: opts.focusAreaLabels.slice(0, 12) } };
}

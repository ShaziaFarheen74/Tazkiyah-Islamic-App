/**
 * Reflection assistant client.
 *
 *   app ──▶ our Supabase Edge Function ──▶ OpenRouter ──▶ free hosted open-weight model (`:free`)
 *
 * The app never talks to the model provider and holds no provider key. Which provider and model
 * are used is server configuration (Supabase secrets) — nothing here changes when they do.
 *
 * Privacy contract (enforced here AND on the server):
 *  - Off by default; the person switches it on and picks each entry to share, every time.
 *  - "Between Me & Allah" pages, duʿāʾs and Rights notes are never included — see aiPayload.ts.
 *  - Our server stores and logs none of the text. The provider processes it to write the summary.
 */
import type { Entry } from '@/store/types';
import { AREAS } from '@/content/library';
import { useStore } from '@/store/useStore';
import { buildAssistantRequest } from './aiPayload';
import { ensureSession } from './auth';
import { t } from '../i18n';
import { supabase } from './supabase';

export { buildAssistantPayload } from './aiPayload';

/**
 * Shown in the consent screen so people know who processes their words. If the server is ever
 * pointed at a different provider, change this name and the privacy policy with it.
 */
export const ASSISTANT_PROVIDER = 'OpenRouter';

export type AssistantResult = { reflection: string; themes: string[]; practice: string; model?: string; support?: boolean };
export type AssistantResponse = { ok: true; result: AssistantResult } | { ok: false; error: string };

/** The server gives up on the model after ~30 s (two attempts); this covers a dead network connection. */
const ASSISTANT_TIMEOUT_MS = 45000;

export async function askAssistant(entries: Entry[], focusAreas: string[]): Promise<AssistantResponse> {
  if (!supabase) return { ok: false, error: t('The assistant isn’t connected in this build.') };
  const labels = focusAreas.map(id => AREAS.find(a => a.id === id)?.label).filter((l): l is string => !!l);
  const built = buildAssistantRequest({ aiOn: useStore.getState().settings.aiOn, chosen: entries, focusAreaLabels: labels });
  if (!built.ok) return built;
  try {
    const session = await ensureSession();
    if (!session.ok) return { ok: false, error: session.error };
    const { data, error } = await supabase.functions.invoke('reflection-assistant', { body: built.body, timeout: ASSISTANT_TIMEOUT_MS });
    if (error) {
      // The server sends a short, friendly message for every failure (busy, daily limit, offline…).
      let msg = t('The assistant is resting right now. Your reflection is saved either way.');
      try { const body = await (error as any).context?.json?.(); if (typeof body?.error === 'string' && body.error.length < 240) msg = body.error; } catch { /* keep default */ }
      return { ok: false, error: msg };
    }
    if (typeof data?.reflection !== 'string' || !data.reflection) return { ok: false, error: t('The assistant didn’t return anything useful this time.') };
    return { ok: true, result: { reflection: data.reflection, themes: Array.isArray(data.themes) ? data.themes.filter((t: unknown) => typeof t === 'string').slice(0, 3) : [], practice: typeof data.practice === 'string' ? data.practice : '', model: data.model, support: data.support === true } };
  } catch {
    // Offline, DNS, a dropped connection: the rest of the app is unaffected.
    return { ok: false, error: t('The assistant can’t be reached right now. Your reflection is saved either way.') };
  }
}

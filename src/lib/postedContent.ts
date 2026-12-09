/**
 * Duʿāʾs and ḥadīth the admin posts from the app, and the admin's edits to the built-in duʿāʾs. They are public content (not anyone's journal):
 * fetched from Supabase when the app opens or comes back to the foreground, and kept in plain
 * AsyncStorage so they still show offline. With no backend configured, nothing here runs.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { toLibDua, type DuaOverrideRow, type PostedDuaRow, type PostedHadithRow } from '../content/posted';
import { setDuaOverrides, setPostedDuas } from '../features/ibadah/library';
import { supabase } from './supabase';

const CACHE_KEY = 'rah.posted.v1';
/** Don't ask the server again within this time (opening the app always asks once). */
const REFRESH_MS = 15 * 60 * 1000;

type Posted = {
  duas: PostedDuaRow[];
  hadith: PostedHadithRow[];
  /** Edits to the built-in duʿāʾs, hidden ones included. */
  overrides: DuaOverrideRow[];
  /** Changes whenever the posted duʿāʾs change, so screens can re-run their search. */
  version: number;
};

export const usePosted = create<Posted>(() => ({ duas: [], hadith: [], overrides: [], version: 0 }));

function apply(duas: PostedDuaRow[], hadith: PostedHadithRow[], overrides: DuaOverrideRow[]) {
  const live = duas.filter(d => !d.hidden);
  setPostedDuas(live.map(toLibDua));
  setDuaOverrides(overrides);
  usePosted.setState(s => ({ duas: live, hadith: hadith.filter(h => !h.hidden), overrides, version: s.version + 1 }));
}

let lastFetch = 0;
let inFlight: Promise<void> | null = null;

/** Load the cached copy, then refresh from the server. Safe to call often. */
export function refreshPosted(force = false): Promise<void> {
  if (!supabase) return Promise.resolve();
  if (inFlight) return inFlight;
  if (!force && lastFetch && Date.now() - lastFetch < REFRESH_MS) return Promise.resolve();
  inFlight = (async () => {
    if (!lastFetch && !usePosted.getState().version) {
      try {
        const raw = await AsyncStorage.getItem(CACHE_KEY);
        if (raw) { const c = JSON.parse(raw) as { duas?: PostedDuaRow[]; hadith?: PostedHadithRow[]; overrides?: DuaOverrideRow[] }; apply(c.duas ?? [], c.hadith ?? [], c.overrides ?? []); }
      } catch { /* a bad cache is simply ignored */ }
    }
    try {
      const [d, h, o] = await Promise.all([
        supabase!.from('posted_duas').select('*').eq('hidden', false).order('created_at', { ascending: false }),
        supabase!.from('posted_hadith').select('*').eq('hidden', false).order('created_at', { ascending: true }),
        supabase!.from('dua_overrides').select('*'),
      ]);
      if (d.error || h.error) return;
      lastFetch = Date.now();
      const duas = (d.data ?? []) as PostedDuaRow[];
      const hadith = (h.data ?? []) as PostedHadithRow[];
      // If the edits can't be read (say, before the table exists), keep the last ones known.
      const overrides = o.error ? usePosted.getState().overrides : (o.data ?? []) as DuaOverrideRow[];
      apply(duas, hadith, overrides);
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ duas, hadith, overrides })).catch(() => {});
    } catch { /* offline: the cached copy stays */ }
  })().finally(() => { inFlight = null; });
  return inFlight;
}

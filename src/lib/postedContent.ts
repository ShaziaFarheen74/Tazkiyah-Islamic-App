/**
 * Duʿāʾs and ḥadīth the admin posts from the app. They are public content (not anyone's journal):
 * fetched from Supabase when the app opens or comes back to the foreground, and kept in plain
 * AsyncStorage so they still show offline. With no backend configured, nothing here runs.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { toLibDua, type PostedDuaRow, type PostedHadithRow } from '../content/posted';
import { setPostedDuas } from '../features/ibadah/library';
import { supabase } from './supabase';

const CACHE_KEY = 'rah.posted.v1';
/** Don't ask the server again within this time (opening the app always asks once). */
const REFRESH_MS = 15 * 60 * 1000;

type Posted = {
  duas: PostedDuaRow[];
  hadith: PostedHadithRow[];
  /** Changes whenever the posted duʿāʾs change, so screens can re-run their search. */
  version: number;
};

export const usePosted = create<Posted>(() => ({ duas: [], hadith: [], version: 0 }));

function apply(duas: PostedDuaRow[], hadith: PostedHadithRow[]) {
  const live = duas.filter(d => !d.hidden);
  setPostedDuas(live.map(toLibDua));
  usePosted.setState(s => ({ duas: live, hadith: hadith.filter(h => !h.hidden), version: s.version + 1 }));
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
        if (raw) { const c = JSON.parse(raw) as { duas?: PostedDuaRow[]; hadith?: PostedHadithRow[] }; apply(c.duas ?? [], c.hadith ?? []); }
      } catch { /* a bad cache is simply ignored */ }
    }
    try {
      const [d, h] = await Promise.all([
        supabase!.from('posted_duas').select('*').eq('hidden', false).order('created_at', { ascending: false }),
        supabase!.from('posted_hadith').select('*').eq('hidden', false).order('created_at', { ascending: true }),
      ]);
      if (d.error || h.error) return;
      lastFetch = Date.now();
      const duas = (d.data ?? []) as PostedDuaRow[];
      const hadith = (h.data ?? []) as PostedHadithRow[];
      apply(duas, hadith);
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ duas, hadith })).catch(() => {});
    } catch { /* offline: the cached copy stays */ }
  })().finally(() => { inFlight = null; });
  return inFlight;
}

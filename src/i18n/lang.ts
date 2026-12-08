/** The app's languages. Pure: no React, no dictionaries (so the store can import it cheaply). */
export type Lang = 'en' | 'ur' | 'roman';

export const LANGUAGES: { id: Lang; native: string; english: string }[] = [
  { id: 'en', native: 'English', english: 'English' },
  { id: 'ur', native: 'اردو', english: 'Urdu' },
  { id: 'roman', native: 'Roman Urdu', english: 'Urdu in English letters' },
];

/** Older versions stored the label ('English', 'اردو'); anything unknown is English. */
export function normaliseLang(v: unknown): Lang {
  if (v === 'ur' || v === 'اردو') return 'ur';
  if (v === 'roman') return 'roman';
  return 'en';
}

/**
 * Web / PWA dictation with the browser's Web Speech API — on-device only.
 *
 * Most browsers that offer SpeechRecognition send the audio to a cloud service by default. We
 * only use it where the browser can promise to process speech locally (`processLocally`, with
 * `SpeechRecognition.available()` to check — Chrome and Edge with a downloaded language pack).
 * Anywhere else (Firefox, Safari, in-app WebViews, older Chrome) the mic is hidden.
 * expo-speech-recognition isn't imported here: its web layer has no on-device switch.
 */
import type { DictationAvailability, DictationHandlers, DictationProblem, DictationSession } from './types';

type Avail = 'available' | 'downloadable' | 'downloading' | 'unavailable';
type LocalOptions = { langs: string[]; processLocally: true };
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number; processLocally?: boolean;
  onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
type RecognitionCtor = (new () => Recognition) & {
  available?: (o: LocalOptions) => Promise<Avail>;
  install?: (o: LocalOptions) => Promise<boolean>;
};

function ctor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as RecognitionCtor | null;
}

/**
 * A cheap check only: does this browser offer on-device recognition at all? The real check
 * (`SpeechRecognition.available()`, which may start the browser's speech service) runs only when
 * the person taps the mic — never just because a screen opened. If it then turns out the language
 * isn't supported on-device, the mic hides itself with a calm message.
 */
export async function dictationAvailability(_lang: string): Promise<DictationAvailability> {
  const C = ctor();
  return C && typeof C.available === 'function' ? 'available' : 'unavailable';
}

function problemOf(code: string): DictationProblem {
  switch (code) {
    case 'not-allowed': case 'service-not-allowed': return 'denied';
    case 'no-speech': return 'no-speech';
    case 'language-not-supported': return 'needs-download';
    case 'audio-capture': return 'interrupted';
    // "network" would mean the browser tried to go online — we never want that, so treat as unavailable.
    case 'network': return 'unavailable';
    default: return 'other';
  }
}

export async function startDictation(lang: string, h: DictationHandlers): Promise<DictationSession | null> {
  const C = ctor();
  const fail = (p: DictationProblem) => { h.onError(p); h.onEnd(); return null; };
  if (!C || typeof C.available !== 'function') return fail('unavailable');
  try {
    let a = await C.available({ langs: [lang], processLocally: true });
    if ((a === 'downloadable' || a === 'downloading') && typeof C.install === 'function') {
      // Downloads the browser's offline language pack (once). No audio is involved.
      a = (await C.install({ langs: [lang], processLocally: true })) ? 'available' : 'unavailable';
    }
    if (a !== 'available') return fail(a === 'unavailable' ? 'unavailable' : 'needs-download');
  } catch {
    return fail('unavailable');
  }

  const r = new C();
  r.lang = lang;
  r.continuous = true;
  r.interimResults = true;
  r.maxAlternatives = 1;
  r.processLocally = true; // on-device only: never send audio to a speech server

  let ended = false;
  r.onresult = (e: any) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      const text = res?.[0]?.transcript ?? '';
      if (res?.isFinal) h.onFinal(text); else interim += text;
    }
    h.onPartial(interim);
  };
  r.onerror = (e: any) => h.onError(problemOf(String(e?.error ?? '')));
  r.onend = () => { if (ended) return; ended = true; h.onEnd(); };
  try {
    r.start();
  } catch {
    return fail('other');
  }
  return { stop: () => { try { r.stop(); } catch { /* already stopped */ } }, abort: () => { try { r.abort(); } catch { /* already stopped */ } } };
}

/**
 * Voice-to-text for reflections. Strictly on-device: if this phone or browser can only do speech
 * recognition by sending audio to a server, dictation is treated as unavailable and the mic is
 * hidden. Audio is never saved or uploaded by Rah-e-Tazkiyah, and only the words are kept, in the
 * note the person is writing.
 */
export type DictationAvailability =
  /** On-device recognition is ready. */
  | 'available'
  /** On-device recognition exists but the language pack needs downloading first (web: browser offers to install it). */
  | 'needs-download'
  /** No on-device recognition here (Expo Go, Firefox, Safari on the web, older phones…): hide the mic. */
  | 'unavailable';

export type DictationProblem = 'denied' | 'no-speech' | 'needs-download' | 'interrupted' | 'unavailable' | 'other';

export type DictationHandlers = {
  /** Words still being heard — shown as a preview, never written into the note. */
  onPartial: (text: string) => void;
  /** Settled words — appended to the note. */
  onFinal: (text: string) => void;
  onError: (problem: DictationProblem) => void;
  /** Always called once when listening stops, for any reason. */
  onEnd: () => void;
};

export type DictationSession = { stop: () => void; abort: () => void };

/** The language to listen for: the device's own, e.g. "en-GB"; "en-US" if it can't be read. */
export function deviceLanguage(): string {
  try {
    const loc = Intl.DateTimeFormat().resolvedOptions().locale;
    if (loc && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(loc)) return loc === 'en' ? 'en-US' : loc;
  } catch { /* fall through */ }
  return 'en-US';
}

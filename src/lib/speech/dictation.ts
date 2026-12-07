/**
 * Native dictation (iOS SFSpeechRecognizer, Android SpeechRecognizer) through expo-speech-recognition,
 * always with `requiresOnDeviceRecognition` so audio never leaves the phone, and with recording
 * persistence off so no audio file is written. The web build uses dictation.web.ts instead.
 *
 * Expo Go doesn't include this native module: there the mic simply doesn't appear.
 */
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import type { DictationAvailability, DictationHandlers, DictationProblem, DictationSession } from './types';

type SpeechModule = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;

let cached: SpeechModule | null | undefined;
function speech(): SpeechModule | null {
  if (cached !== undefined) return cached;
  try {
    // Load the JS wrapper only when the native side is in this build, so Expo Go never crashes.
    cached = requireOptionalNativeModule('ExpoSpeechRecognition')
      // A lazy require on purpose: a static import would load the wrapper in Expo Go too.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      ? (require('expo-speech-recognition') as typeof import('expo-speech-recognition')).ExpoSpeechRecognitionModule
      : null;
  } catch {
    cached = null;
  }
  return cached;
}

const sameLanguage = (a: string, b: string) => a.toLowerCase().split(/[-_]/)[0] === b.toLowerCase().split(/[-_]/)[0];

export async function dictationAvailability(lang: string): Promise<DictationAvailability> {
  const m = speech();
  if (!m) return 'unavailable';
  try {
    if (!m.isRecognitionAvailable() || !m.supportsOnDeviceRecognition()) return 'unavailable';
    if (Platform.OS === 'android') {
      const { installedLocales } = await m.getSupportedLocales({});
      if (installedLocales.length && !installedLocales.some(l => sameLanguage(l, lang))) return 'needs-download';
    }
    return 'available';
  } catch {
    return 'unavailable';
  }
}

function problemOf(code: string): DictationProblem {
  switch (code) {
    case 'not-allowed': case 'service-not-allowed': return 'denied';
    case 'no-speech': case 'speech-timeout': return 'no-speech';
    case 'language-not-supported': return 'needs-download';
    case 'interrupted': case 'audio-capture': case 'busy': return 'interrupted';
    case 'aborted': return 'other';
    default: return 'other';
  }
}

export async function startDictation(lang: string, h: DictationHandlers): Promise<DictationSession | null> {
  const m = speech();
  if (!m) { h.onError('unavailable'); h.onEnd(); return null; }
  try {
    // On Android on-device recognition needs only the microphone; iOS also asks for Speech Recognition.
    const perm = Platform.OS === 'android' ? await m.requestMicrophonePermissionsAsync() : await m.requestPermissionsAsync();
    if (!perm.granted) { h.onError('denied'); h.onEnd(); return null; }
  } catch {
    h.onError('denied'); h.onEnd(); return null;
  }

  let ended = false;
  const subs = [
    m.addListener('result', e => {
      const text = e.results?.[0]?.transcript ?? '';
      if (e.isFinal) h.onFinal(text); else h.onPartial(text);
    }),
    m.addListener('error', e => {
      if (e.error === 'language-not-supported' && Platform.OS === 'android') {
        // Offer the phone's own download dialog for the offline language pack (no audio is involved).
        m.androidTriggerOfflineModelDownload({ locale: lang }).catch(() => undefined);
      }
      // iOS reports "not-allowed" when on-device recognition isn't installed for the language.
      h.onError(e.error === 'not-allowed' && Platform.OS === 'ios' && !m.supportsOnDeviceRecognition() ? 'unavailable' : problemOf(e.error));
    }),
    m.addListener('end', () => {
      if (ended) return;
      ended = true;
      subs.forEach(s => s.remove());
      h.onEnd();
    }),
  ];

  try {
    m.start({
      lang,
      interimResults: true,
      // Continuous listening isn't supported on Android 12 and below.
      continuous: Platform.OS !== 'android' || Number(Platform.Version) >= 33,
      requiresOnDeviceRecognition: true,
      addsPunctuation: true,
      recordingOptions: { persist: false },
      iosTaskHint: 'dictation',
    });
  } catch {
    subs.forEach(s => s.remove());
    h.onError('other'); h.onEnd();
    return null;
  }
  return { stop: () => { try { m.stop(); } catch { /* already stopped */ } }, abort: () => { try { m.abort(); } catch { /* already stopped */ } } };
}

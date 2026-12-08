import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { Sheet } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, Gap, Overline, Row, T } from '@/components/ui';
import { INNER_STATES, type InnerState } from '@/content/innerStates';
import { t } from '@/i18n';
import { dictationAvailability, startDictation } from '@/lib/speech/dictation';
import { deviceLanguage, type DictationAvailability, type DictationProblem, type DictationSession } from '@/lib/speech/types';
import { appendDictation, insertPromptHeader } from '@/lib/writing';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';
import { useAnimatedValue } from '@/lib/animatedValue';
import { track } from '@/lib/usage';

/** A functional setter, so dictated words land on the latest text even if the person kept typing. */
export type TextSetter = (fn: (prev: string) => string) => void;

/* ------------------------------- dictation ------------------------------- */

const PROBLEM: Record<DictationProblem, string> = {
  denied: 'Microphone access is off for Rah-e-Tazkiyah. You can allow it in your device settings — or simply keep typing.',
  'no-speech': 'Nothing was heard that time. Tap the mic whenever you’re ready.',
  'needs-download': 'Voice typing needs your device’s offline speech pack for this language. Once it has downloaded, tap the mic again.',
  interrupted: 'Listening was interrupted. Your words so far are kept — tap the mic to carry on.',
  unavailable: 'Voice typing isn’t available on this device. Typing works just as well.',
  other: 'Voice typing stopped. Your words so far are kept.',
};

/** Only one field listens at a time, across the whole app. */
let activeSession: DictationSession | null = null;
let availabilityCache: Promise<DictationAvailability> | null = null;
const availability = () => (availabilityCache ??= dictationAvailability(deviceLanguage()));

function useDictation(setValue: TextSetter) {
  const [avail, setAvail] = useState<DictationAvailability>('unavailable');
  const [listening, setListening] = useState(false);
  const [preview, setPreview] = useState('');
  const [message, setMessage] = useState('');
  const session = useRef<DictationSession | null>(null);
  const pending = useRef('');
  const mounted = useRef(true);
  const setter = useRef(setValue);
  useEffect(() => { setter.current = setValue; }, [setValue]);

  useEffect(() => {
    mounted.current = true;
    availability().then(a => { if (mounted.current) setAvail(a); }).catch(() => undefined);
    return () => {
      mounted.current = false;
      if (session.current) { session.current.abort(); if (activeSession === session.current) activeSession = null; }
    };
  }, []);

  const commit = (text: string) => { if (text.trim()) setter.current(prev => appendDictation(prev, text)); };

  const start = useCallback(async () => {
    activeSession?.stop();
    setMessage(''); setPreview(''); pending.current = '';
    setListening(true);
    track('voice_typing_used');
    const s = await startDictation(deviceLanguage(), {
      onPartial: t => { pending.current = t; if (mounted.current) setPreview(t); },
      onFinal: t => { pending.current = ''; commit(t); if (mounted.current) setPreview(''); },
      onError: p => {
        if (!mounted.current) return;
        if (p === 'unavailable') { availabilityCache = Promise.resolve('unavailable'); setAvail('unavailable'); }
        setMessage(PROBLEM[p]);
      },
      onEnd: () => {
        // Words heard but not yet settled when listening stopped are kept, not lost.
        if (pending.current) { commit(pending.current); pending.current = ''; }
        if (activeSession === session.current) activeSession = null;
        session.current = null;
        if (mounted.current) { setListening(false); setPreview(''); }
      },
    });
    session.current = s;
    if (s) activeSession = s;
    else if (mounted.current) setListening(false);
  }, []);

  const stop = useCallback(() => { session.current?.stop(); }, []);
  return { canListen: avail !== 'unavailable', listening, preview, message, start, stop, clearMessage: () => setMessage('') };
}

function PulseDot() {
  const { c } = useTheme();
  const a = useAnimatedValue(0.35);
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(a, { toValue: 0.35, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [a]);
  return <Animated.View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.gold, opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0.35, 1], outputRange: [0.8, 1.15] }) }] }} />;
}

/* ----------------------------- help me begin ----------------------------- */

function HelpMeBeginSheet({ visible, onClose, onUse }: { visible: boolean; onClose: () => void; onUse: (prompt: string) => void }) {
  const { c } = useTheme();
  const [state, setState] = useState<InnerState | null>(null);
  const [i, setI] = useState(0);
  // Each opening starts from the inner-state list again.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) { setWasVisible(visible); if (!visible) { setState(null); setI(0); } }

  return (
    <Sheet visible={visible} onClose={onClose}>
      {!state ? (
        <>
          <Overline>{t('Help me begin')}</Overline>
          <T v="section" style={{ marginTop: 6 }}>{t('How are you feeling right now?')}</T>
          <T style={{ marginTop: 4 }}>{t('Choose what’s closest. You’ll get one gentle question to start from.')}</T>
          <Gap h={14} />
          <View style={{ gap: 8 }}>
            {INNER_STATES.map(s => (
              <Pressable key={s.id} onPress={() => { setState(s); setI(0); }} accessibilityRole="button" accessibilityLabel={`${t(s.label)}. ${t(s.meaning)}`}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.tile, borderWidth: 1, borderColor: c.line2, backgroundColor: pressed ? c.surface2 : c.surface })}>
                <Icon name={s.icon} size={20} color={c.forest} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.sansSemi, fontSize: 14.5, color: c.ink }}>{t(s.label)}</Text>
                  <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18, color: c.ink3, marginTop: 1 }}>{t(s.meaning)}</Text>
                </View>
                <Icon name="chevron_right" size={18} color={c.ink3} />
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <>
          <Pressable onPress={() => setState(null)} accessibilityRole="button" accessibilityLabel={t('Back to feelings')} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
            <Icon name="arrow_back" size={16} color={c.ink3} />
            <Text style={{ fontFamily: fonts.sansMedium, fontSize: 13, color: c.ink3 }}>{t(state.label)}</Text>
          </Pressable>
          <Gap h={14} />
          <View style={{ backgroundColor: c.surface2, borderRadius: radius.tile, padding: 18 }} accessibilityLiveRegion="polite">
            <T v="writing" italic>{t(state.prompts[i % state.prompts.length])}</T>
          </View>
          <T v="caption" color={c.ink3} style={{ marginTop: 8 }}>{t('There’s no right answer. Write as much or as little as you like.')}</T>
          <Gap h={16} />
          <Button label={t('Use this prompt')} icon="check" full onPress={() => { onUse(t(state.prompts[i % state.prompts.length])); onClose(); }} />
          <Gap h={8} />
          <Button label={t('Try another question')} variant="secondary" full onPress={() => setI(n => n + 1)} />
        </>
      )}
    </Sheet>
  );
}

/* ------------------------------ writing aids ------------------------------ */

/**
 * Sits just under a reflection field: “Help me begin” while the field is empty, and a microphone
 * for on-device voice typing where the device supports it (hidden everywhere else).
 * Both only ever add to the text; nothing typed is overwritten.
 */
export function WritingAids({ value, setValue, begin = true, voice = true, what = 'note' }: {
  value: string;
  setValue: TextSetter;
  /** Offer “Help me begin” while the field is empty. */
  begin?: boolean;
  /** Offer voice typing (still only shown where on-device recognition exists). */
  voice?: boolean;
  /** Used in accessibility labels, e.g. "note", "answer", "intention". */
  what?: string;
}) {
  const { c } = useTheme();
  const d = useDictation(setValue);
  const [sheet, setSheet] = useState(false);
  const showBegin = begin && !value.trim() && !d.listening;
  const showMic = voice && (d.canListen || d.listening);
  const status = useMemo(() => (d.listening ? 'Listening… tap to stop' : ''), [d.listening]);

  if (!showBegin && !showMic && !d.message) return null;
  return (
    <View style={{ marginTop: 8 }}>
      <Row gap={8} justify="space-between">
        {showBegin ? (
          <Pressable onPress={() => { setSheet(true); track('help_me_begin_opened'); }} accessibilityRole="button" accessibilityLabel={t('Help me begin this {what}', { what: t(what) })} hitSlop={8}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.line2, backgroundColor: c.surface, opacity: pressed ? 0.75 : 1 })}>
            <Icon name="lightbulb" size={16} color={c.goldInk} />
            <Text style={{ fontFamily: fonts.sansMedium, fontSize: 13, color: c.ink }}>{t('Help me begin')}</Text>
          </Pressable>
        ) : d.listening ? (
          <Row gap={8} style={{ flex: 1 }}>
            <PulseDot />
            <Text style={{ fontFamily: fonts.sansMedium, fontSize: 13, color: c.ink2 }} accessibilityLiveRegion="polite">{t(status)}</Text>
          </Row>
        ) : <View />}
        {showMic ? (
          <Pressable onPress={d.listening ? d.stop : d.start} accessibilityRole="button"
            accessibilityLabel={d.listening ? t('Stop voice typing') : t('Voice typing for this {what} — stays on your device', { what: t(what) })} accessibilityState={{ selected: d.listening }} hitSlop={6}
            style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: d.listening ? c.forest : c.surface, borderWidth: 1, borderColor: d.listening ? c.forest : c.line2, opacity: pressed ? 0.75 : 1 })}>
            <Icon name={d.listening ? 'stop' : 'mic_none'} size={19} color={d.listening ? c.onForest : c.forest} />
          </Pressable>
        ) : null}
      </Row>
      {d.listening && d.preview ? <T v="caption" italic color={c.ink3} style={{ marginTop: 6 }} numberOfLines={2}>{d.preview}</T> : null}
      {d.message ? (
        <Pressable onPress={d.clearMessage} accessibilityRole="button" accessibilityHint={t('Dismiss')} style={{ marginTop: 6 }}>
          <T v="caption" color={c.ink3}>{t(d.message)}</T>
        </Pressable>
      ) : null}
      {begin ? <HelpMeBeginSheet visible={sheet} onClose={() => setSheet(false)} onUse={p => setValue(prev => insertPromptHeader(prev, p))} /> : null}
    </View>
  );
}

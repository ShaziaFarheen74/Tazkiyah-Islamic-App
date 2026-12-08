import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, Card, Chip, Divider, FadeUp, Field, Gap, IconButton, Overline, PrivateLine, Row, Screen, T } from '@/components/ui';
import { AREAS, DIMS } from '@/content/library';
import type { Question } from '@/content/types';
import { answeredCount, GENTLE_IDS, isGentle, newDraft, questionsFor } from '@/features/reflect/shared';
import { type TextSetter, WritingAids } from '@/features/reflect/WritingAids';
import { t } from '@/i18n';
import { citeText } from '@/i18n/cite';
import { todayKey } from '@/lib/dates';
import type { Mend, ReflectionDraft } from '@/store/types';
import { uid, useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';
import { useAnimatedValue } from '@/lib/animatedValue';
import { track } from '@/lib/usage';

const SLIP_CHIPS = ['Yes, I think so', 'I struggled', 'I fell short', 'I struggled today', 'Quite a lot'];
type Summary = { id: string | null; answered: number; skipped: number; total: number; sums: { label: string; icon: string; a: number; n: number }[]; tawbah: boolean; apologise: boolean; apologyText: string; intention: string };

const leave = () => { if (router.canGoBack()) router.back(); else router.replace('/reflect'); };

function ProgressDashes({ total, current }: { total: number; current: number }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap: 3 }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: Math.min(current + 1, total) }}>
      {Array.from({ length: total }, (_, i) => <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: i < current ? c.forest : i === current ? c.gold : c.sand }} />)}
    </View>
  );
}

/** A suggestion chip that may wrap onto several lines. */
function WrapChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }}
      style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 18, borderWidth: 1, borderColor: selected ? c.forest : c.line2, backgroundColor: selected ? c.forest : c.surface, opacity: pressed ? 0.8 : 1 })}>
      <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14.5, lineHeight: 20, color: selected ? c.onForest : c.ink }}>{label}</Text>
    </Pressable>
  );
}

export default function Session() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ gentle?: string }>();
  const draft = useStore(s => s.draft);
  const setDraft = useStore(s => s.setDraft);
  const saveEntry = useStore(s => s.saveEntry);
  const completeReflection = useStore(s => s.completeReflection);
  const edit = useStore(s => s.edit);
  const settings = useStore(s => s.settings);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [mendAdded, setMendAdded] = useState(false);
  const slide = useAnimatedValue(1);
  const [dir, setDir] = useState(1);
  const closed = useRef(false); // set once we are leaving or finishing, so no new draft is created

  // Make sure there is always a draft for tonight while this screen is open.
  useEffect(() => {
    if (summary || closed.current) return;
    const today = todayKey();
    if (!draft || draft.date !== today) {
      const dims = settings.dims.length ? settings.dims : DIMS.map(d => d.id);
      setDraft(newDraft(today, params.gentle === '1' ? DIMS.map(d => d.id) : dims, params.gentle === '1'));
    }
  }, [draft, summary]); // eslint-disable-line react-hooks/exhaustive-deps

  const animate = (d: number) => {
    setDir(d); slide.setValue(0);
    Animated.timing(slide, { toValue: 1, duration: 340, easing: Easing.bezier(0.2, 0, 0, 1), useNativeDriver: true }).start();
  };
  const slideStyle = { opacity: slide, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [24 * dir, 0] }) }] };

  if (summary) return <Done summary={summary} mendAdded={mendAdded} onAddMend={() => addMend(summary.apologyText)} />;
  if (!draft) return <Screen><View /></Screen>;

  const gentle = isGentle(draft);
  const qs: Question[] = questionsFor(draft.dims, gentle);
  const nQ = qs.length;
  const idx = Math.min(draft.idx, Math.max(0, nQ - 1));
  const q = qs[idx];
  const patch = (p: Partial<ReflectionDraft>) => setDraft({ ...draft, ...p });
  // Voice typing and "Help me begin" add to the latest draft, even if it changed while listening.
  const latest = () => useStore.getState().draft;
  const setAnswer = (qid: string): TextSetter => fn => { const d = latest(); if (d) setDraft({ ...d, ans: { ...d.ans, [qid]: fn(d.ans[qid] ?? '') } }); };
  const setIntentionText: TextSetter = fn => { const d = latest(); if (d) setDraft({ ...d, intText: fn(d.intText) }); };
  const answered = answeredCount(draft, qs);

  function addMend(text: string) {
    const step = text.trim() || t('Apologise to someone I hurt today');
    edit(['mend'], (a: Mend[] | undefined) => [{ id: uid(), type: 'apologise', t: step, done: false, date: todayKey() }, ...(a ?? [])]);
    setMendAdded(true);
    toast(t('Added to Make Things Right'));
  }

  const next = () => { if (draft.stage === 'q' && idx < nQ - 1) patch({ idx: idx + 1 }); else patch({ stage: 'intention', idx }); animate(1); };
  const prev = () => {
    if (draft.stage === 'intention') patch({ stage: 'q', idx: nQ - 1 });
    else if (idx > 0) patch({ idx: idx - 1 });
    else return;
    animate(-1);
  };
  const skip = () => {
    if (!q) return;
    const last = idx >= nQ - 1;
    setDraft({ ...draft, ans: { ...draft.ans, [q.id]: '' }, chip: { ...draft.chip, [q.id]: '' }, ...(last ? { stage: 'intention' as const } : { idx: idx + 1 }) });
    animate(1);
  };
  const saveDraft = () => { toast(t('Draft saved — continue any time tonight')); leave(); };
  const exit = () => { if (answered || draft.intText.trim()) saveDraft(); else { closed.current = true; setDraft(null); leave(); } };

  const complete = () => {
    const qa = qs.map(x => ({ q: x, chip: draft.chip[x.id] ?? '', text: (draft.ans[x.id] ?? '').trim() }));
    const done = qa.filter(x => x.chip || x.text).length;
    const sums = DIMS.filter(d => qs.some(x => x.dim === d.id)).map(d => { const mine = qa.filter(x => x.q.dim === d.id); return { label: d.short, icon: d.icon, a: mine.filter(x => x.chip || x.text).length, n: mine.length }; });
    const o5 = qa.find(x => x.q.id === 'o5');
    const apologise = !!o5 && (o5.chip === 'Yes' || o5.chip === 'Maybe');
    const tawbah = apologise || qa.some(x => SLIP_CHIPS.includes(x.chip) || (x.q.id === 'o2' && x.chip === 'Not today'));
    const intention = draft.intText.trim();
    closed.current = true;
    const id = completeReflection();
    track('reflection_completed');
    if (id && gentle) {
      // A gentle return only asked four questions — keep the entry to those.
      const e = useStore.getState().entries.find(x => x.id === id);
      if (e) saveEntry({ ...e, qa: e.qa.filter(x => x.qid && GENTLE_IDS.includes(x.qid)) });
    }
    setSummary({ id, answered: done, skipped: nQ - done, total: nQ, sums, tawbah, apologise, apologyText: o5?.text ?? '', intention });
  };

  const dimOf = DIMS.find(d => d.id === q?.dim) ?? DIMS[0];
  const inDim = qs.filter(x => x.dim === q?.dim);
  const showMend = draft.stage === 'q' && q?.id === 'o5' && (draft.chip.o5 === 'Yes' || draft.chip.o5 === 'Maybe');
  const suggestions = settings.areas.slice(0, 3).map(id => AREAS.find(a => a.id === id)?.sug).filter((s): s is string => !!s);

  return (
    <Screen>
      <Row gap={14}>
        <IconButton name="close" a11y={answered ? t('Save draft and close') : t('Close reflection')} onPress={exit} />
        <ProgressDashes total={nQ + 1} current={draft.stage === 'intention' ? nQ : idx} />
        <T v="caption" color={c.ink3}>{draft.stage === 'q' ? `${idx + 1} / ${nQ}` : t('Last step')}</T>
      </Row>
      <Gap h={28} />

      {draft.stage === 'q' && q ? (
        <Animated.View style={slideStyle}>
          <Overline>{`${t(dimOf.label)} · ${t('{a} of {n}', { a: inDim.indexOf(q) + 1, n: inDim.length })}`}</Overline>
          <T v="question" style={{ marginTop: 10 }}>{t(q.q)}</T>
          <T v="writing" color={c.ink2} style={{ marginTop: 14, fontFamily: fonts.sans, fontSize: 16, lineHeight: 24 }}>{t(q.help)}</T>
          {q.chips.length ? (
            <Row gap={10} wrap style={{ marginTop: 20 }}>
              {q.chips.map(ch => <Chip key={ch} label={t(ch)} selected={draft.chip[q.id] === ch} onPress={() => patch({ chip: { ...draft.chip, [q.id]: draft.chip[q.id] === ch ? '' : ch } })} />)}
            </Row>
          ) : null}
          <Gap h={20} />
          <Field multiline value={draft.ans[q.id] ?? ''} onChangeText={v => patch({ ans: { ...draft.ans, [q.id]: v } })} placeholder={t('Write privately…')} accessibilityLabel={t(q.q)} minHeight={190} style={{ borderRadius: radius.tile, paddingHorizontal: 18, paddingVertical: 16 }} />
          <WritingAids key={q.id} value={draft.ans[q.id] ?? ''} setValue={setAnswer(q.id)} what="answer" />
          <PrivateLine />
          {showMend ? (
            <View style={{ marginTop: 14 }}>
              <Button label={mendAdded ? t('Added to Make Things Right') : t('Add to Make Things Right')} iconLeft={mendAdded ? 'check' : 'handshake'} small variant="secondary" disabled={mendAdded} onPress={() => addMend(draft.ans.o5 ?? '')} />
            </View>
          ) : null}
          <Gap h={28} />
          <Row gap={8}>
            <View style={{ opacity: idx === 0 ? 0.35 : 1 }}><IconButton name="arrow_back" size={46} a11y={t('Previous question')} onPress={prev} /></View>
            <Pressable onPress={skip} accessibilityRole="button" accessibilityLabel={t('Skip this question')} hitSlop={6} style={({ pressed }) => ({ minHeight: 46, paddingHorizontal: 8, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
              <Text style={{ fontFamily: fonts.sansMedium, fontSize: 15, color: c.ink2 }}>{t('Skip')}</Text>
            </Pressable>
            <View style={{ flex: 1 }} />
            <Button label={t('Save draft')} variant="secondary" onPress={saveDraft} style={{ minHeight: 46, paddingHorizontal: 14 }} />
            <Button label={idx === nQ - 1 ? t('Finish') : t('Next')} icon="arrow_forward" onPress={next} style={{ minHeight: 46, paddingHorizontal: 18 }} />
          </Row>
        </Animated.View>
      ) : null}

      {draft.stage === 'intention' ? (
        <Animated.View style={slideStyle}>
          <Overline>{t('Tomorrow’s intention')}</Overline>
          <T v="question" style={{ marginTop: 10 }}>{t('What do you intend for tomorrow?')}</T>
          <T v="writing" color={c.ink2} style={{ marginTop: 14, fontFamily: fonts.sans, fontSize: 16, lineHeight: 24 }}>{t('One small, specific intention is enough. Begin it with bismillāh (in the name of Allah).')}</T>
          {suggestions.length ? (
            <View style={{ gap: 10, marginTop: 20, alignItems: 'flex-start' }}>
              {suggestions.map(s => { const ts = t(s); return <WrapChip key={s} label={ts} selected={draft.intText === ts} onPress={() => patch({ intText: draft.intText === ts ? '' : ts })} />; })}
            </View>
          ) : null}
          <Gap h={20} />
          <Field multiline value={draft.intText} onChangeText={v => patch({ intText: v })} placeholder={t('Tomorrow, in shāʾ Allāh, I will…')} accessibilityLabel={t('Tomorrow’s intention')} minHeight={130} style={{ borderRadius: radius.tile, paddingHorizontal: 18, paddingVertical: 16 }} />
          <WritingAids value={draft.intText} setValue={setIntentionText} begin={false} what="intention" />
          <PrivateLine />
          <Gap h={28} />
          <Row gap={10}>
            <Button label={t('Back')} iconLeft="arrow_back" variant="secondary" onPress={prev} />
            <Button label={t('Complete reflection')} icon="check" onPress={complete} style={{ flex: 1 }} />
          </Row>
        </Animated.View>
      ) : null}
    </Screen>
  );
}

function Done({ summary, mendAdded, onAddMend }: { summary: Summary; mendAdded: boolean; onAddMend: () => void }) {
  const { c } = useTheme();
  const pop = useAnimatedValue(0);
  useEffect(() => { Animated.timing(pop, { toValue: 1, duration: 420, easing: Easing.bezier(0.2, 0, 0, 1), useNativeDriver: true }).start(); }, [pop]);
  return (
    <Screen>
      <Gap h={24} />
      <Animated.View style={{ alignSelf: 'center', opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
        <View style={{ width: 148, height: 148, borderRadius: 74, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: c.sageTint, borderWidth: 1.5, borderColor: c.gold, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={44} color={c.forest} />
          </View>
        </View>
      </Animated.View>
      <FadeUp delay={120}>
        <T v="title" center style={{ marginTop: 20 }}>{t('Your reflection is kept.')}</T>
        <T center style={{ marginTop: 10, fontSize: 16, lineHeight: 24 }}>{t('Rest now — tomorrow is a new page. May Allah accept your effort and make it easier for you.')}</T>
        <Gap h={24} />

        <Card pad={0} style={{ overflow: 'hidden' }}>
          <Row gap={0} align="stretch">
            <View style={{ flex: 1, padding: 18 }}>
              <T v="caption" color={c.ink3}>{t('Answered')}</T>
              <T v="section" style={{ fontSize: 24, lineHeight: 30 }}>{t('{a} of {n}', { a: summary.answered, n: summary.total })}</T>
            </View>
            <View style={{ width: 1, backgroundColor: c.line }} />
            <View style={{ flex: 1, padding: 18 }}>
              <T v="caption" color={c.ink3}>{t('Skipped')}</T>
              <T v="section" style={{ fontSize: 24, lineHeight: 30 }}>{summary.skipped}</T>
            </View>
          </Row>
          {summary.sums.map(m => (
            <View key={m.label}>
              <Divider />
              <Row gap={12} style={{ paddingHorizontal: 18, paddingVertical: 12 }}>
                <Icon name={m.icon} size={19} color={c.forest} />
                <T v="label" style={{ flex: 1, fontFamily: fonts.sansMedium }}>{t(m.label)}</T>
                <T v="caption" color={c.ink3}>{t('{a} of {n} answered', { a: m.a, n: m.n })}</T>
              </Row>
            </View>
          ))}
          <Divider />
          <View style={{ padding: 18 }}>
            <T v="caption" color={c.ink3}>{t('Tomorrow’s intention')}</T>
            <T v="writing" style={{ marginTop: 2 }}>{summary.intention || t('No intention written — that’s alright.')}</T>
          </View>
        </Card>

        {summary.tawbah ? (
          <>
            <Gap h={16} />
            <Card tone="sage">
              <T v="section">{t('A door that is always open')}</T>
              <T v="writing" italic style={{ marginTop: 8 }}>{`${t('“Do not despair of the mercy of Allah. Indeed, Allah forgives all sins.”')} · ${citeText('Sūrat al-Zumar 39:53')}`}</T>
              <T style={{ marginTop: 10 }}>{t('You noticed something tonight. Scholars describe tawbah (repentance, returning to Allah) as: stopping, sincere regret, resolving not to return — and, where someone else was wronged, putting it right. (al-Nawawī, Riyāḍ al-Ṣāliḥīn, chapter on repentance)')}</T>
              <Row gap={8} wrap style={{ marginTop: 14 }}>
                <Button label={t('Sayyid al-Istighfār (duʿāʾ for forgiveness)')} small onPress={() => router.replace('/ibadah?section=zikr')} />
                <Button label={t('Make things right')} small variant="secondary" onPress={() => router.replace('/grow?section=rights')} />
              </Row>
              {summary.apologise ? (
                <View style={{ marginTop: 10 }}>
                  <Button label={mendAdded ? t('Added to Make Things Right') : t('Add to Make Things Right')} iconLeft={mendAdded ? 'check' : 'handshake'} small variant="secondary" disabled={mendAdded} onPress={onAddMend} />
                </View>
              ) : null}
            </Card>
          </>
        ) : null}

        <Gap h={24} />
        <Row gap={10}>
          <Button label={t('View in journal')} variant="secondary" disabled={!summary.id} onPress={() => summary.id && router.replace(`/entry/${summary.id}`)} style={{ flex: 1 }} />
          <Button label={t('Return home')} onPress={() => router.replace('/')} style={{ flex: 1 }} />
        </Row>
      </FadeUp>
    </Screen>
  );
}

import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { BackPill, Button, Card, Check, Chip, EmptyState, FadeUp, Field, Gap, IconBadge, ListRow, Group, PrivateLine, Row, Screen, T } from '@/components/ui';
import { JOURNEYS, VIRTUES } from '@/content/library';
import { PromptRow, writeAbout } from '@/features/grow/shared';
import { t } from '@/i18n';
import { addDays, daysBetween, fmtShort, todayKey } from '@/lib/dates';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

const back = () => (router.canGoBack() ? router.back() : router.replace('/grow?section=journeys'));
const PATH_DAYS = 14;

export default function JourneyDetail() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const J = JOURNEYS.find(j => j.id === id);
  const journeys = useStore(s => s.journeys);
  const edit = useStore(s => s.edit);
  const today = todayKey();

  if (!J) return <Screen><BackPill label={t('Journeys')} onPress={back} /><Gap h={24} /><EmptyState icon="spa" title={t('This journey isn’t here')} body={t('Return to Journeys to choose another.')} /></Screen>;

  const started = journeys.started[J.id];
  const active = journeys.current === J.id;
  const days = journeys.days[J.id] ?? {};
  const checks = journeys.checks[J.id]?.[today] ?? {};
  const practised = Object.values(days).filter(Boolean).length;
  const doneToday = !!days[today];
  const virtue = VIRTUES.find(v => v.id === J.v);
  // The 14-day path restarts quietly once it is complete, so there is always a "today".
  const elapsed = started ? Math.max(0, daysBetween(started, today)) : 0;
  const pathStart = started ? addDays(started, Math.floor(elapsed / PATH_DAYS) * PATH_DAYS) : today;

  const setDay = (on: boolean) => edit(['journeys', 'days', J.id], (v: Record<string, boolean> = {}) => { const o = { ...v }; if (on) o[today] = true; else delete o[today]; return o; });
  const begin = () => {
    edit(['journeys'], (j: typeof journeys) => ({ ...j, current: J.id, started: { ...j.started, [J.id]: j.started[J.id] ?? today }, paused: { ...j.paused, [J.id]: false } }));
    toast(started ? t('Welcome back — one small step at a time') : t('Journey started — one small step at a time'));
  };
  const pause = () => {
    edit(['journeys'], (j: typeof journeys) => ({ ...j, current: j.current === J.id ? null : j.current, paused: { ...j.paused, [J.id]: true } }));
    toast(t('Journey paused. It will be here when you return.'));
  };
  const toggleAction = (i: number) => {
    const next = { ...checks, [i]: !checks[i] };
    edit(['journeys', 'checks', J.id, today], () => next);
    setDay(Object.values(next).some(Boolean));
  };

  return (
    <Screen>
      <BackPill label={t('Journeys')} onPress={back} />
      <Gap h={18} />
      <FadeUp>
        <IconBadge name={J.icon} size={50} />
        <T v="display" style={{ fontSize: 38, lineHeight: 42, marginTop: 12 }}>{t(J.title)}</T>
        <T v="writing" color={c.ink2} style={{ marginTop: 10 }}>{t(J.objective)}</T>
        <T v="caption" color={c.ink3} style={{ marginTop: 10, fontSize: 13 }}>
          {started ? t(practised === 1 ? 'Began {date} · practised on {n} day' : 'Began {date} · practised on {n} days', { date: fmtShort(started), n: practised }) : t('Not started yet — begin whenever you’re ready')}
        </T>
        {!active ? <Button label={started ? t('Resume this journey') : t('Begin this journey')} onPress={begin} style={{ marginTop: 16 }} /> : null}

        <Card pad={18} style={{ marginTop: 20 }}>
          <Row justify="space-between">
            <T v="section">{t('Your path · 14 days')}</T>
            {active ? <Chip small icon={doneToday ? 'check' : 'add'} label={doneToday ? t('Practised today') : t('I practised today')} selected={doneToday} onPress={() => setDay(!doneToday)} /> : null}
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 14, rowGap: 10 }}>
            {Array.from({ length: PATH_DAYS }, (_, i) => {
              const day = addDays(pathStart, i);
              const on = !!started && !!days[day];
              const isToday = active && day === today;
              const future = !started || day > today;
              return (
                <View key={i} style={{ width: `${100 / 7}%`, alignItems: 'center' }} accessible accessibilityLabel={on ? t('Day {n}, practised', { n: i + 1 }) : isToday ? t('Day {n}, today', { n: i + 1 }) : t('Day {n}', { n: i + 1 })}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.sage : 'transparent', borderWidth: isToday ? 1.5 : 1, borderStyle: isToday && !on ? 'dashed' : 'solid', borderColor: isToday ? c.gold : on ? c.sage : c.line2, opacity: future ? 0.45 : 1 }}>
                    <Text style={{ fontFamily: fonts.sansMedium, fontSize: 12.5, color: on ? c.sageInk : c.ink3 }}>{i + 1}</Text>
                  </View>
                </View>
              );
            })}
          </View>
          <T v="caption" color={c.ink3} style={{ marginTop: 14 }}>{t('Days you didn’t practise simply stay open. Return whenever you’re ready.')}</T>
        </Card>

        <Card pad={18} style={{ marginTop: 12 }}>
          <T v="section" style={{ marginBottom: 6 }}>{t('Small daily actions')}</T>
          {J.actions.map((a, i) => (
            <Pressable key={a} onPress={() => toggleAction(i)} accessibilityRole="checkbox" accessibilityState={{ checked: !!checks[i] }} accessibilityLabel={t(a)}
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, minHeight: 48, paddingVertical: 12, borderTopWidth: 1, borderTopColor: c.line }}>
              <View pointerEvents="none"><Check on={!!checks[i]} a11y={t(a)} /></View>
              <T color={c.ink} style={{ flex: 1 }}>{t(a)}</T>
            </Pressable>
          ))}
        </Card>

        <Card tone="sage" pad={18} style={{ marginTop: 12 }}>
          <Row gap={8}><Icon name="flag" size={17} color={c.forest} /><T v="label" color={c.forest}>{t('Practical challenge')}</T></Row>
          <T v="writing" style={{ marginTop: 8, fontSize: 17, lineHeight: 25 }}>{t(J.challenge)}</T>
        </Card>

        <T v="section" style={{ marginTop: 28, marginBottom: 12 }}>{t('Reflection questions')}</T>
        <View style={{ gap: 10 }}>
          {J.questions.map(q => <PromptRow key={q} text={t(q)} onPress={() => writeAbout(t(q))} />)}
        </View>

        <Card pad={18} style={{ marginTop: 20 }}>
          <T v="section">{t('Weekly review')}</T>
          <T v="caption" style={{ marginTop: 2, marginBottom: 12 }}>{t('What changed? What was hard? What will you keep?')}</T>
          <Field multiline value={journeys.review[J.id] ?? ''} onChangeText={text => edit(['journeys', 'review', J.id], () => text)} placeholder={t('This week on this journey…')} accessibilityLabel={t('Weekly review of this journey')} style={{ backgroundColor: c.surface2 }} />
          <PrivateLine />
        </Card>

        {virtue ? (
          <Group style={{ marginTop: 12 }}>
            <ListRow last icon="spa" title={t('Read about {name}', { name: t(virtue.name) })} sub={t(virtue.en)} onPress={() => router.push(`/virtue/${virtue.id}`)} />
          </Group>
        ) : null}

        {active ? (
          <Pressable onPress={pause} accessibilityRole="button" style={{ alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', marginTop: 12, paddingHorizontal: 4 }}>
            <T v="label" color={c.ink2} style={{ fontSize: 13.5 }}>{t('Pause this journey')}</T>
          </Pressable>
        ) : null}
      </FadeUp>
    </Screen>
  );
}

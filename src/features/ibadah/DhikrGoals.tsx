import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, EmptyState, Gap, IconButton, ProgressBar, Row, T } from '@/components/ui';
import { t, tTitle } from '@/i18n';
import { dayKey, fmtShort } from '@/lib/dates';
import { fmtCount, GoalInput, isReached, progressOf } from '@/store/dhikr';
import type { DhikrGoal } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { DhikrGoalSheet } from './DhikrGoalSheet';

const completedOn = (g: DhikrGoal) => {
  const at = g.completedAt ? new Date(g.completedAt) : null;
  return at && !Number.isNaN(at.getTime()) ? `${fmtShort(dayKey(at))} ${at.getFullYear()}` : '';
};

function GoalCard({ g }: { g: DhikrGoal }) {
  const { c } = useTheme();
  const reached = isReached(g);
  const readout = g.targetCount ? t('{n} of {total}', { n: fmtCount(g.currentCount), total: fmtCount(g.targetCount) }) : t('{n}, open-ended', { n: fmtCount(g.currentCount) });
  return (
    <Pressable onPress={() => router.push(`/dhikr/${g.id}`)} accessibilityRole="button" accessibilityLabel={reached ? t('{title}, {readout}, reached. Open counter', { title: tTitle(g.title), readout }) : t('{title}, {readout}. Open counter', { title: tTitle(g.title), readout })}
      style={({ pressed }) => ({ padding: 16, borderRadius: 16, borderWidth: 1, borderColor: reached ? 'transparent' : c.line, backgroundColor: reached ? c.sageTint : c.surface, opacity: pressed ? 0.9 : 1 })}>
      <Row justify="space-between" gap={10}>
        <T v="label" style={{ flex: 1 }}>{tTitle(g.title)}</T>
        <Icon name="chevron_right" size={20} color={c.ink3} />
      </Row>
      {g.arabicText ? <Text numberOfLines={1} style={{ fontFamily: fonts.arabic, fontSize: 20, lineHeight: 34, color: c.goldInk, textAlign: 'right', writingDirection: 'rtl', marginTop: 2 }}>{g.arabicText}</Text> : null}
      <Row gap={6} align="baseline" style={{ marginTop: 6 }}>
        <T v="writing" color={c.ink} style={{ fontSize: 21, lineHeight: 28 }}>{fmtCount(g.currentCount)}</T>
        <T v="caption" color={c.ink3} style={{ fontSize: 13 }}>{g.targetCount ? `/ ${fmtCount(g.targetCount)}` : t('open-ended')}</T>
      </Row>
      {g.targetCount ? <View style={{ marginTop: 8 }}><ProgressBar value={progressOf(g)} height={4} /></View> : null}
      {reached ? <T v="caption" color={c.forest} style={{ marginTop: 10 }}>{t('Reached, alḥamdulillāh. Open it when you’re ready.')}</T> : null}
    </Pressable>
  );
}

/** Long-term dhikr goals: counts that gather over weeks or months and never reset on their own. */
export function DhikrGoals() {
  const { c } = useTheme();
  const goals = useStore(s => s.customDhikrGoals);
  const addDhikrGoal = useStore(s => s.addDhikrGoal);
  const repeatDhikrGoal = useStore(s => s.repeatDhikrGoal);
  const removeDhikrGoal = useStore(s => s.removeDhikrGoal);
  const putDhikrGoal = useStore(s => s.putDhikrGoal);
  const [sheet, setSheet] = useState(false);
  const [showDone, setShowDone] = useState(false);

  const active = useMemo(() => goals.filter(g => g.status === 'active'), [goals]);
  const done = useMemo(() => goals.filter(g => g.status === 'completed').sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')), [goals]);

  const create = (input: GoalInput) => { addDhikrGoal(input); setSheet(false); };
  const again = (g: DhikrGoal) => { if (repeatDhikrGoal(g.id)) toast(t('Begun again: {title}', { title: tTitle(g.title) })); };
  const remove = (g: DhikrGoal) => {
    const r = removeDhikrGoal(g.id);
    if (r) toast(t('Removed'), () => putDhikrGoal(r.goal, r.idx));
  };

  return (
    <View>
      <T v="section">{t('My dhikr goals')}</T>
      <T style={{ marginTop: 4 }}>{t('For dhikr (remembrance of Allah) you gather over weeks or months. Your count is kept until you finish. There is no deadline and no daily amount.')}</T>
      <Gap h={14} />

      {active.length ? (
        <View style={{ gap: 10 }}>
          {active.map(g => <GoalCard key={g.id} g={g} />)}
          <Button small variant="secondary" iconLeft="add" label={t('New goal')} onPress={() => setSheet(true)} style={{ marginTop: 4 }} />
        </View>
      ) : (
        <EmptyState icon="spa" title={t('Nothing being counted yet')} body={t('Name a remembrance and, if you like, a number to reach. Count it here whenever you recite.')}
          action={<Button small label={t('New goal')} iconLeft="add" onPress={() => setSheet(true)} style={{ alignSelf: 'center' }} />} />
      )}

      {done.length ? (
        <View style={{ marginTop: 18 }}>
          <Pressable onPress={() => setShowDone(v => !v)} accessibilityRole="button" accessibilityState={{ expanded: showDone }} accessibilityLabel={t('Completed goals, {n}', { n: done.length })} hitSlop={8}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 })}>
            <T v="label" color={c.ink2} style={{ fontSize: 14 }}>{t('Completed · {n}', { n: done.length })}</T>
            <Icon name={showDone ? 'expand_less' : 'expand_more'} size={20} color={c.ink3} />
          </Pressable>
          {showDone ? (
            <View style={{ marginTop: 6 }}>
              {done.map((g, i) => (
                <Row key={g.id} gap={4} style={{ paddingVertical: 8, borderBottomWidth: i === done.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
                  <View style={{ flex: 1 }}>
                    <T color={c.ink}>{tTitle(g.title)}</T>
                    <T v="caption" color={c.ink3} style={{ marginTop: 1 }}>{[fmtCount(g.currentCount), completedOn(g)].filter(Boolean).join(' · ')}</T>
                  </View>
                  <IconButton tone="plain" size={40} name="replay" a11y={t('Begin {title} again', { title: tTitle(g.title) })} onPress={() => again(g)} />
                  <IconButton tone="plain" size={40} name="close" a11y={t('Remove {title} from completed', { title: tTitle(g.title) })} onPress={() => remove(g)} />
                </Row>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      <DhikrGoalSheet visible={sheet} onClose={() => setSheet(false)} onSave={create} />
    </View>
  );
}

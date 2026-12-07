import { router } from 'expo-router';
import React, { useState } from 'react';
import { Keyboard, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Sheet, toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Arabic, BackPill, Button, Card, Check, Chip, EmptyState, FadeUp, Field, Gap, Group, IconButton, ListRow, ProgressBar, Row, Screen, T } from '@/components/ui';
import { hapticComplete, hapticTap } from '@/lib/haptics';
import { fmtCount, GoalInput, isReached, parseCount, progressOf, QUICK_ADDS } from '@/store/dhikr';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';
import { DhikrGoalSheet } from './DhikrGoalSheet';
import { track } from '@/lib/usage';

const back = () => (router.canGoBack() ? router.back() : router.replace('/ibadah?section=zikr'));
/** On the web: no text selection or double-tap zoom while tapping quickly. */
const webTapPad = Platform.OS === 'web' ? ({ userSelect: 'none', touchAction: 'manipulation', cursor: 'pointer' } as object) : null;

function JourneyNote({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={() => onChange(!on)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel="Note this in My Journey" hitSlop={6}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'center' }}>
      <Check on={on} onPress={() => onChange(!on)} a11y="Note this in My Journey" />
      <T color={c.ink}>Note this in My Journey</T>
    </Pressable>
  );
}

/** The counter for one long-term dhikr goal: a large tap pad, batch entry and a single undo. */
export function DhikrCounter({ id }: { id: string }) {
  const { c } = useTheme();
  const { height } = useWindowDimensions();
  const goal = useStore(s => s.customDhikrGoals.find(g => g.id === id));
  const addDhikrCount = useStore(s => s.addDhikrCount);
  const undoDhikrCount = useStore(s => s.undoDhikrCount);
  const updateDhikrGoal = useStore(s => s.updateDhikrGoal);
  const resetDhikrGoal = useStore(s => s.resetDhikrGoal);
  const completeDhikrGoal = useStore(s => s.completeDhikrGoal);
  const startDhikrCycle = useStore(s => s.startDhikrCycle);
  const repeatDhikrGoal = useStore(s => s.repeatDhikrGoal);
  const removeDhikrGoal = useStore(s => s.removeDhikrGoal);
  const putDhikrGoal = useStore(s => s.putDhikrGoal);
  const [batch, setBatch] = useState('');
  const [note, setNote] = useState(true);
  const [sheet, setSheet] = useState<null | 'edit' | 'complete' | 'reset' | 'remove'>(null);

  if (!goal) return <Screen><BackPill label="Dhikr" onPress={back} /><Gap h={24} /><EmptyState icon="spa" title="This goal isn’t here" body="Return to Dhikr to choose another." /></Screen>;

  const count = fmtCount(goal.currentCount);
  const target = goal.targetCount ? fmtCount(goal.targetCount) : null;
  const reached = isReached(goal);
  const batchCount = parseCount(batch);

  const add = (n: number) => { track('dhikr_counted'); if (addDhikrCount(goal.id, n)) hapticComplete(); else hapticTap(); };
  const addBatch = () => { if (!batchCount) return; add(batchCount); setBatch(''); Keyboard.dismiss(); };
  const saveEdit = (input: GoalInput) => { updateDhikrGoal(goal.id, input); setSheet(null); };
  const complete = () => {
    const prev = goal;
    completeDhikrGoal(goal.id, note);
    setSheet(null); back();
    toast('Marked complete', () => putDhikrGoal(prev));
  };
  const cycle = () => { startDhikrCycle(goal.id, note); toast('A new cycle has begun'); };
  const reset = () => {
    const prev = goal;
    resetDhikrGoal(goal.id);
    setSheet(null);
    toast('Count reset', () => putDhikrGoal(prev));
  };
  const remove = () => {
    const r = removeDhikrGoal(goal.id);
    setSheet(null); back();
    if (r) toast('Goal removed', () => putDhikrGoal(r.goal, r.idx));
  };
  const beginAgain = () => { const next = repeatDhikrGoal(goal.id); if (next) router.replace(`/dhikr/${next}`); };

  const header = (
    <>
      <Row justify="space-between">
        <BackPill label="Dhikr" onPress={back} />
        {goal.status === 'active' ? <IconButton name="edit" a11y="Edit this goal" onPress={() => setSheet('edit')} /> : null}
      </Row>
      <Gap h={20} />
      <T v="title" center style={{ fontSize: 28, lineHeight: 34 }}>{goal.title}</T>
      {goal.arabicText ? <Arabic size={26} style={{ textAlign: 'center', marginTop: 6 }}>{goal.arabicText}</Arabic> : null}
      <Gap h={18} />
    </>
  );

  if (goal.status === 'completed') {
    return (
      <Screen>
        {header}
        <Card tone="sage" pad={22} r={radius.hero} style={{ alignItems: 'center' }}>
          <Icon name="check_circle" size={26} color={c.forest} />
          <T v="section" center color={c.ink} style={{ marginTop: 10 }}>Completed</T>
          <T center color={c.ink} style={{ marginTop: 6 }}>{count} recited. Alḥamdulillāh.</T>
        </Card>
        <Gap h={16} />
        <Button full variant="secondary" iconLeft="replay" label="Begin it again" onPress={beginAgain} />
      </Screen>
    );
  }

  const size = count.length > 8 ? 46 : count.length > 6 ? 58 : 76;
  return (
    <Screen>
      {header}
      <FadeUp>
        {reached ? (
          <View accessibilityLiveRegion="polite">
            <Card tone="sage" pad={22} r={radius.hero} style={{ alignItems: 'center' }}>
              <Icon name="auto_awesome" size={26} color={c.forest} />
              <T v="section" center color={c.ink} style={{ marginTop: 10 }}>Alḥamdulillāh — goal completed</T>
              <T center color={c.ink} style={{ marginTop: 6 }}>{count} of {target}, gathered at your own pace. May Allah accept it from you.</T>
              <Gap h={18} />
              <JourneyNote on={note} onChange={setNote} />
              <Gap h={18} />
              <Button full label="Mark complete" onPress={complete} />
              <Gap h={10} />
              <Button full variant="secondary" iconLeft="replay" label="Start another cycle" onPress={cycle} />
            </Card>
          </View>
        ) : (
          <Pressable onPress={() => add(1)} accessibilityRole="button" accessibilityLabel={`Count one. ${count}${target ? ` of ${target}` : ''} so far`}
            style={({ pressed }) => [{ minHeight: Math.max(260, Math.round(height * 0.4)), borderRadius: radius.hero, borderWidth: 1, borderColor: pressed ? c.sage : c.line2, backgroundColor: pressed ? c.sageTint : c.surface, alignItems: 'center', justifyContent: 'center', padding: 20 }, webTapPad]}>
            <Text selectable={false} style={{ fontFamily: fonts.serif, fontSize: size, lineHeight: size * 1.12, color: c.ink }}>{count}</Text>
            <T v="caption" selectable={false} color={c.ink3} style={{ fontSize: 14, marginTop: 4 }}>{target ? `of ${target}` : 'open-ended'}</T>
            {goal.targetCount ? <View style={{ width: '56%', marginTop: 16 }}><ProgressBar value={progressOf(goal)} height={4} /></View> : null}
            <Row gap={6} style={{ marginTop: 26 }}>
              <Icon name="touch_app" size={16} color={c.ink3} />
              <T v="caption" selectable={false} color={c.ink3}>Tap anywhere here to count</T>
            </Row>
          </Pressable>
        )}

        <View style={{ minHeight: 52, alignItems: 'center', justifyContent: 'center' }}>
          {goal.lastAddedAmount ? <Button small variant="text" iconLeft="undo" label={`Undo (+${fmtCount(goal.lastAddedAmount)})`} a11y={`Undo the last ${fmtCount(goal.lastAddedAmount)}`} onPress={() => undoDhikrCount(goal.id)} style={{ alignSelf: 'center' }} /> : null}
        </View>

        {!reached ? (
          <Card>
            <T v="section" style={{ fontSize: 19 }}>Add a count</T>
            <T v="caption" style={{ marginTop: 4 }}>Counted on beads or your fingers, away from the phone? Add it here.</T>
            <Row wrap gap={8} style={{ marginTop: 12 }}>
              {QUICK_ADDS.map(n => <Chip key={n} small label={`+${fmtCount(n)}`} onPress={() => add(n)} />)}
            </Row>
            <Row gap={8} style={{ marginTop: 12 }}>
              <Field serif={false} value={batch} onChangeText={v => setBatch(v.replace(/[^0-9]/g, '').slice(0, 8))} keyboardType="number-pad" inputMode="numeric" returnKeyType="done" onSubmitEditing={addBatch} placeholder="Any number" accessibilityLabel="Number to add" style={{ flex: 1 }} />
              <Button small variant="secondary" label="Add" a11y={batchCount ? `Add ${fmtCount(batchCount)}` : 'Add'} onPress={addBatch} disabled={!batchCount} style={{ minHeight: 46 }} />
            </Row>
          </Card>
        ) : null}

        <Gap />
        <Group>
          {!reached ? <ListRow icon="check_circle" title="Mark complete" sub="Move it to Completed as it stands" onPress={() => setSheet('complete')} /> : null}
          {goal.currentCount > 0 ? <ListRow icon="restart_alt" title="Reset count" sub="Begin again from zero" onPress={() => setSheet('reset')} /> : null}
          <ListRow last danger icon="delete" title="Remove goal" onPress={() => setSheet('remove')} />
        </Group>
        <T v="caption" center color={c.ink3} style={{ marginTop: 16 }}>No deadline and no pace. Your count waits for you.</T>
      </FadeUp>

      <DhikrGoalSheet visible={sheet === 'edit'} goal={goal} onClose={() => setSheet(null)} onSave={saveEdit} />

      <Sheet visible={sheet === 'complete'} onClose={() => setSheet(null)}>
        <T v="section">Mark this complete?</T>
        <T style={{ marginTop: 6 }}>It moves to Completed with its count of {count}. You can begin it again whenever you like.</T>
        <Gap h={16} />
        <JourneyNote on={note} onChange={setNote} />
        <Gap h={18} />
        <Button full label="Mark complete" onPress={complete} />
      </Sheet>

      <Sheet visible={sheet === 'reset'} onClose={() => setSheet(null)}>
        <T v="section">Reset the count?</T>
        <T style={{ marginTop: 6 }}>“{goal.title}” will begin again from zero. The {count} counted so far will be cleared.</T>
        <Gap h={18} />
        <Button full variant="danger" label="Reset to zero" onPress={reset} />
        <Gap h={10} />
        <Button full variant="secondary" label="Keep my count" onPress={() => setSheet(null)} />
      </Sheet>

      <Sheet visible={sheet === 'remove'} onClose={() => setSheet(null)}>
        <T v="section">Remove this goal?</T>
        <T style={{ marginTop: 6 }}>“{goal.title}” and its count of {count} will be removed.</T>
        <Gap h={18} />
        <Button full variant="danger" label="Remove goal" onPress={remove} />
        <Gap h={10} />
        <Button full variant="secondary" label="Keep it" onPress={() => setSheet(null)} />
      </Sheet>
    </Screen>
  );
}

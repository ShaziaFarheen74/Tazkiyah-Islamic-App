import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, Card, Check, Field, Gap, Group, ListRow, Row, T, Toggle } from '@/components/ui';
import { ADHKAR } from '@/content/library';
import { partOfDay, todayKey } from '@/lib/dates';
import { ensureNotificationPermission } from '@/lib/notifications';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { EMPTY_OBJ, lastSevenDays } from './shared';

type SetId = 'morning' | 'evening';
const SETS: { id: SetId; label: string; icon: string; after: string }[] = [
  { id: 'morning', label: 'Morning', icon: 'light_mode', after: 'after Fajr' },
  { id: 'evening', label: 'Evening', icon: 'bedtime', after: 'after ʿAṣr' },
];
const N = ADHKAR.length;
const countDone = (m: Record<string, boolean> | undefined) => ADHKAR.filter(a => m?.[a.id]).length;

export function Dhikr() {
  const { c } = useTheme();
  const today = todayKey();
  const adhkar = useStore(s => s.adhkar);
  const zikrGoals = useStore(s => s.zikrGoals);
  const zikrRemind = useStore(s => s.settings.zikrRemind);
  const setSettings = useStore(s => s.setSettings);
  const edit = useStore(s => s.edit);
  const [set, setSet] = useState<SetId>(partOfDay());
  const [newGoal, setNewGoal] = useState('');

  const todayLog = adhkar[today];
  const current: Record<string, boolean> = todayLog?.[set] ?? EMPTY_OBJ;
  const done = countDone(current);
  const week = useMemo(() => lastSevenDays(today), [today]);
  const meta = SETS.find(s => s.id === set)!;

  const addGoal = () => {
    const t = newGoal.trim(); if (!t) return;
    edit(['zikrGoals'], (g: { t: string; on: boolean }[]) => [...(g ?? []), { t, on: true }]);
    setNewGoal('');
  };
  const removeGoal = (i: number) => {
    const removed = zikrGoals[i];
    edit(['zikrGoals'], (g: { t: string; on: boolean }[]) => g.filter((_, j) => j !== i));
    toast('Removed', () => edit(['zikrGoals'], (g: { t: string; on: boolean }[]) => { const a = g.slice(); a.splice(i, 0, removed); return a; }));
  };
  const toggleRemind = async (on: boolean) => {
    if (on && !(await ensureNotificationPermission())) { toast('Notifications are off for Tazkiyah in your phone’s settings'); return; }
    setSettings({ zikrRemind: on });
  };

  return (
    <View>
      <T v="title">Dhikr & adhkār</T>
      <T style={{ marginTop: 6 }}>Remembrance for the morning and evening, each with its source. Check off what you’ve recited — there’s no counter to chase.</T>
      <Gap h={18} />

      <Row gap={10}>
        {SETS.map(s => {
          const active = s.id === set;
          const n = countDone(todayLog?.[s.id]);
          return (
            <Pressable key={s.id} onPress={() => setSet(s.id)} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={`${s.label} adhkār, ${n} of ${N} recited`}
              style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 58, borderRadius: 16, borderWidth: 1, borderColor: active ? c.forest : c.line, backgroundColor: active ? c.surface : c.surface2, opacity: pressed ? 0.8 : 1 })}>
              <Icon name={s.icon} size={20} color={active ? c.forest : c.ink3} />
              <View>
                <T v="label" color={active ? c.ink : c.ink2} style={{ fontSize: 14.5 }}>{s.label}</T>
                <T v="caption" color={c.ink3} style={{ fontSize: 11.5 }}>{n === N ? 'Recited' : `${n} of ${N}`}</T>
              </View>
            </Pressable>
          );
        })}
      </Row>

      <T v="caption" color={c.ink3} style={{ marginTop: 14, marginBottom: 10 }}>{done} of {N} · {meta.after}</T>

      <View style={{ gap: 10 }}>
        {ADHKAR.map(a => {
          const on = !!current[a.id];
          const toggle = () => edit(['adhkar', today, set, a.id], (v: boolean) => !v);
          return (
            <Pressable key={a.id} onPress={toggle} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${a.title}, ${a.times}`}
              style={({ pressed }) => ({ flexDirection: 'row', gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: on ? 'transparent' : c.line, backgroundColor: on ? c.sageTint : c.surface, opacity: pressed ? 0.9 : 1 })}>
              <View style={{ paddingTop: 1 }}><Check on={on} onPress={toggle} a11y={a.title} /></View>
              <View style={{ flex: 1 }}>
                <Row justify="space-between" align="flex-start" gap={8}>
                  <T v="label" style={{ flex: 1 }}>{a.title}</T>
                  <T v="caption" color={c.goldInk} style={{ fontFamily: fonts.sansSemi, fontSize: 11.5 }}>{a.times}</T>
                </Row>
                <T v="writing" style={{ fontSize: 16.5, lineHeight: 24, marginTop: 3 }} color={c.ink2}>{a.meaning}</T>
                <Row gap={6} style={{ marginTop: 8 }}>
                  <Icon name="menu_book" size={14} color={c.ink3} />
                  <T v="caption" color={c.ink3} style={{ flex: 1, fontSize: 11.5 }}>{a.cite}</T>
                </Row>
              </View>
            </Pressable>
          );
        })}
      </View>
      {done === N ? <T v="caption" center color={c.forest} style={{ marginTop: 12 }}>Recited for this {set}. Alḥamdulillāh.</T> : null}

      <Gap />
      <Card>
        <T v="section" style={{ fontSize: 19 }}>This week</T>
        <Row gap={0} style={{ marginTop: 12 }}>
          <View style={{ width: 70 }} />
          {week.map(d => <View key={d.key} style={{ flex: 1, alignItems: 'center' }}><T v="caption" color={d.isToday ? c.ink : c.ink3} style={{ fontSize: 10.5, fontFamily: d.isToday ? fonts.sansSemi : fonts.sansMedium }}>{d.label}</T></View>)}
        </Row>
        {SETS.map(s => (
          <Row key={s.id} gap={0} style={{ marginTop: 10 }}>
            <View style={{ width: 70 }}><T v="caption" color={c.ink2}>{s.label}</T></View>
            {week.map(d => {
              const n = countDone(adhkar[d.key]?.[s.id]);
              return (
                <View key={d.key} style={{ flex: 1, alignItems: 'center' }} accessibilityLabel={`${s.label}, ${d.label}: ${n} of ${N}`}>
                  <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: n === N ? c.sage : n > 0 ? c.sageTint : 'transparent', borderWidth: n === 0 ? 1 : 0, borderColor: c.line2 }} />
                </View>
              );
            })}
          </Row>
        ))}
        <T v="caption" color={c.ink3} style={{ marginTop: 14 }}>A mirror of your rhythm — never a measure of your worth.</T>
      </Card>

      <Gap />
      <Card>
        <T v="section" style={{ fontSize: 19, marginBottom: 6 }}>My daily remembrance</T>
        {zikrGoals.map((g, i) => (
          <Row key={`${g.t}-${i}`} gap={12} style={{ paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: c.line }}>
            <Check on={g.on} a11y={g.t} onPress={() => edit(['zikrGoals', i, 'on'], (v: boolean) => !v)} />
            <T color={c.ink} style={{ flex: 1 }}>{g.t}</T>
            <Pressable onPress={() => removeGoal(i)} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Remove: ${g.t}`}><Icon name="close" size={17} color={c.ink3} /></Pressable>
          </Row>
        ))}
        <Row gap={8} style={{ marginTop: 12 }}>
          <Field serif={false} value={newGoal} onChangeText={setNewGoal} onSubmitEditing={addGoal} returnKeyType="done" placeholder="Add your own remembrance" accessibilityLabel="Add your own remembrance" style={{ flex: 1 }} />
          <Button small variant="secondary" label="Add" onPress={addGoal} disabled={!newGoal.trim()} style={{ minHeight: 46 }} />
        </Row>
      </Card>

      <Gap />
      <Group>
        <ListRow last icon="alarm" title="Adhkār reminders" sub="A quiet nudge in the morning and after ʿAṣr" right={<Toggle value={zikrRemind} onChange={toggleRemind} a11y="Adhkār reminders" />} />
      </Group>
    </View>
  );
}

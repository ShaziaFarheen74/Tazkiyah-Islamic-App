import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Card, Check, Gap, Group, ListRow, Row, T, Toggle } from '@/components/ui';
import { ADHKAR } from '@/content/library';
import { t } from '@/i18n';
import { citeText } from '@/i18n/cite';
import { partOfDay } from '@/lib/dates';
import { hapticComplete, hapticTap } from '@/lib/haptics';
import { ensureNotificationPermission } from '@/lib/notifications';
import { adhkarTaps } from '@/store/dhikr';
import type { AdhkarSet } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { DhikrFinder } from './DhikrFinder';
import { DhikrGoals } from './DhikrGoals';
import { EMPTY_OBJ, lastSevenDays, useTodayKey } from './shared';
import { track } from '@/lib/usage';

const SETS: { id: AdhkarSet; label: string; icon: string; after: string }[] = [
  { id: 'morning', label: 'Morning', icon: 'light_mode', after: 'after Fajr (dawn prayer)' },
  { id: 'evening', label: 'Evening', icon: 'bedtime', after: 'after ʿAṣr (afternoon prayer)' },
];
const N = ADHKAR.length;
const countDone = (m: Record<string, boolean> | undefined) => ADHKAR.filter(a => m?.[a.id]).length;

export function Dhikr() {
  const { c } = useTheme();
  // Adhkār are kept per local day; the key turns over at midnight even if the screen stays open.
  const today = useTodayKey();
  const adhkar = useStore(s => s.adhkar);
  const adhkarCount = useStore(s => s.adhkarCount);
  const tapAdhkar = useStore(s => s.tapAdhkar);
  const setAdhkarDone = useStore(s => s.setAdhkarDone);
  const zikrRemind = useStore(s => s.settings.zikrRemind);
  const setSettings = useStore(s => s.setSettings);
  const [set, setSet] = useState<AdhkarSet>(partOfDay());

  const todayLog = adhkar[today];
  const current: Record<string, boolean> = todayLog?.[set] ?? EMPTY_OBJ;
  const done = countDone(current);
  const week = useMemo(() => lastSevenDays(today), [today]);
  const meta = SETS.find(s => s.id === set)!;

  const toggleRemind = async (on: boolean) => {
    if (on && !(await ensureNotificationPermission())) { toast(t('Notifications are off for Rah-e-Tazkiyah in your phone’s settings')); return; }
    setSettings({ zikrRemind: on });
  };

  return (
    <View>
      <T v="title">{t('Dhikr & adhkār')}</T>
      <T style={{ marginTop: 6 }}>{t('Dhikr (remembrance of Allah): the adhkār (set words of remembrance) for morning and evening, each with its source, and your own longer goals below. Count if it helps you, at whatever pace you like.')}</T>
      <Gap h={22} />

      <DhikrFinder />
      <Gap h={32} />

      <T v="section">{t('Morning & evening')}</T>
      <T style={{ marginTop: 4, marginBottom: 14 }}>{t('These begin afresh each day. Tap a card to count as you recite, or tick it once you’re done.')}</T>

      <Row gap={10}>
        {SETS.map(s => {
          const active = s.id === set;
          const n = countDone(todayLog?.[s.id]);
          return (
            <Pressable key={s.id} onPress={() => setSet(s.id)} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={t('{set} adhkār, {n} of {total} recited', { set: t(s.label), n, total: N })}
              style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 58, borderRadius: 16, borderWidth: 1, borderColor: active ? c.forest : c.line, backgroundColor: active ? c.surface : c.surface2, opacity: pressed ? 0.8 : 1 })}>
              <Icon name={s.icon} size={20} color={active ? c.forest : c.ink3} />
              <View>
                <T v="label" color={active ? c.ink : c.ink2} style={{ fontSize: 14.5 }}>{t(s.label)}</T>
                <T v="caption" color={c.ink3} style={{ fontSize: 11.5 }}>{n === N ? t('Recited') : t('{n} of {total}', { n, total: N })}</T>
              </View>
            </Pressable>
          );
        })}
      </Row>

      <T v="caption" color={c.ink3} style={{ marginTop: 14, marginBottom: 10 }}>{t('{n} of {total}', { n: done, total: N })} · {t(meta.after)}</T>

      <View style={{ gap: 10 }}>
        {ADHKAR.map(a => {
          const on = !!current[a.id];
          const counted = a.count > 1;
          const taps = on ? a.count : adhkarTaps(adhkarCount, today, set, a.id);
          const toggle = () => setAdhkarDone(today, set, a.id, !on);
          // Counted adhkār: each tap on the card adds one, and the last one completes it. Once complete,
          // further taps do nothing, so a stray extra tap can never undo it — only the tick can.
          const press = () => {
            if (!counted) { toggle(); return; }
            if (on) return;
            track('adhkar_counted');
            if (tapAdhkar(today, set, a.id, a.count)) hapticComplete(); else hapticTap();
          };
          return (
            <Pressable key={a.id} onPress={press} accessibilityRole={counted ? 'button' : 'checkbox'} accessibilityState={counted ? undefined : { checked: on }}
              accessibilityLabel={counted
                ? (on ? t('{title}, {n} of {total} recited', { title: t(a.title), n: taps, total: a.count }) : t('{title}, {n} of {total} recited. Tap to count one', { title: t(a.title), n: taps, total: a.count }))
                : `${t(a.title)}, ${t(a.times)}`}
              style={({ pressed }) => ({ flexDirection: 'row', gap: 12, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: on ? 'transparent' : c.line, backgroundColor: on ? c.sageTint : c.surface, opacity: pressed ? 0.9 : 1 })}>
              <View style={{ paddingTop: 1 }}><Check on={on} onPress={toggle} a11y={counted ? t('{title}, recited {times}', { title: t(a.title), times: t(a.times) }) : t(a.title)} /></View>
              <View style={{ flex: 1 }}>
                <Row justify="space-between" align="flex-start" gap={8}>
                  <T v="label" style={{ flex: 1 }}>{t(a.title)}</T>
                  <T v="caption" selectable={false} color={on && counted ? c.forest : c.goldInk} style={{ fontFamily: fonts.sansSemi, fontSize: counted ? 12.5 : 11.5 }}>{counted ? `${taps} / ${a.count}` : t(a.times)}</T>
                </Row>
                <T v="writing" style={{ fontSize: 16.5, lineHeight: 24, marginTop: 3 }} color={c.ink2}>{t(a.meaning)}</T>
                <Row gap={6} style={{ marginTop: 8 }}>
                  <Icon name="menu_book" size={14} color={c.ink3} />
                  <T v="caption" color={c.ink3} style={{ flex: 1, fontSize: 11.5 }}>{citeText(a.cite)}</T>
                </Row>
              </View>
            </Pressable>
          );
        })}
      </View>
      {done === N ? <T v="caption" center color={c.forest} style={{ marginTop: 12 }}>{set === 'morning' ? t('Recited for this morning. Alḥamdulillāh (all praise is for Allah).') : t('Recited for this evening. Alḥamdulillāh (all praise is for Allah).')}</T> : null}

      <Gap />
      <Card>
        <T v="section" style={{ fontSize: 19 }}>{t('This week')}</T>
        <Row gap={0} style={{ marginTop: 12 }}>
          <View style={{ width: 70 }} />
          {week.map(d => <View key={d.key} style={{ flex: 1, alignItems: 'center' }}><T v="caption" color={d.isToday ? c.ink : c.ink3} style={{ fontSize: 10.5, fontFamily: d.isToday ? fonts.sansSemi : fonts.sansMedium }}>{d.label}</T></View>)}
        </Row>
        {SETS.map(s => (
          <Row key={s.id} gap={0} style={{ marginTop: 10 }}>
            <View style={{ width: 70 }}><T v="caption" color={c.ink2}>{t(s.label)}</T></View>
            {week.map(d => {
              const n = countDone(adhkar[d.key]?.[s.id]);
              return (
                <View key={d.key} style={{ flex: 1, alignItems: 'center' }} accessibilityLabel={`${t(s.label)}, ${d.label}: ${t('{n} of {total}', { n, total: N })}`}>
                  <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: n === N ? c.sage : n > 0 ? c.sageTint : 'transparent', borderWidth: n === 0 ? 1 : 0, borderColor: c.line2 }} />
                </View>
              );
            })}
          </Row>
        ))}
        <T v="caption" color={c.ink3} style={{ marginTop: 14 }}>{t('A mirror of your rhythm — never a measure of your worth.')}</T>
      </Card>

      <Gap h={12} />
      <Group>
        <ListRow last icon="alarm" title={t('Adhkār reminders')} sub={t('A quiet nudge in the morning and after ʿAṣr (afternoon prayer)')} right={<Toggle value={zikrRemind} onChange={toggleRemind} a11y={t('Adhkār reminders')} />} />
      </Group>

      <Gap h={32} />
      <DhikrGoals />
    </View>
  );
}

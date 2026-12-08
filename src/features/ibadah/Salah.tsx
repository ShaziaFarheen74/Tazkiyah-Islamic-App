import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, Card, Chip, Divider, Field, Gap, Group, ListRow, Notice, Overline, PrivateLine, Row, T, Toggle } from '@/components/ui';
import { PRAYERS } from '@/content/library';
import type { PrayerId } from '@/content/types';
import { t } from '@/i18n';
import { fmtTime, todayKey } from '@/lib/dates';
import { ensureNotificationPermission } from '@/lib/notifications';
import { detectLocation, prayerTimesFor } from '@/lib/prayerTimes';
import type { SalahStatus } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { EMPTY_OBJ, lastSevenDays } from './shared';
import { track } from '@/lib/usage';

const STATUS_LABEL: Record<SalahStatus, string> = { '': 'Not logged yet', prayed: 'Prayed', later: 'Made up later', excused: 'Excused' };
const OPTIONS: { id: Exclude<SalahStatus, ''>; label: string }[] = [{ id: 'prayed', label: 'Prayed' }, { id: 'later', label: 'Made up later' }, { id: 'excused', label: 'Excused' }];
const SUNNAH: [string, string][] = [['fajr2', '2 before Fajr'], ['dhuhr4', 'Sunnah of Dhuhr'], ['duha', 'Ḍuḥā (mid-morning)'], ['witr', 'Witr (after ʿIshāʾ)']];

export function Salah() {
  const { c } = useTheme();
  const today = todayKey();
  const settings = useStore(s => s.settings);
  const salah = useStore(s => s.salah);
  const sunnah = useStore(s => s.sunnah[today]) ?? EMPTY_OBJ;
  const salahNote = useStore(s => s.salahNote);
  const qada = useStore(s => s.qada);
  const setSalah = useStore(s => s.setSalah);
  const setSettings = useStore(s => s.setSettings);
  const edit = useStore(s => s.edit);
  const [newQada, setNewQada] = useState('');
  const [locating, setLocating] = useState(false);

  const todayLog: Partial<Record<PrayerId, SalahStatus>> = salah[today] ?? EMPTY_OBJ;
  const times = useMemo(() => prayerTimesFor(today, settings), [today, settings.location, settings.calcMethod, settings.madhab]); // eslint-disable-line react-hooks/exhaustive-deps
  const week = useMemo(() => lastSevenDays(today), [today]);

  const useMyLocation = async () => {
    setLocating(true);
    const res = await detectLocation();
    setLocating(false);
    if ('error' in res) { toast(t(res.error)); return; }
    setSettings({ location: res });
    toast(t('Prayer times set for {place}', { place: res.label }));
  };

  const toggleReminders = async (on: boolean) => {
    if (!on) { setSettings({ prayerRemind: false }); return; }
    if (!settings.location) { toast(t('Set your location first, so reminders follow the prayer times')); return; }
    const granted = await ensureNotificationPermission();
    if (!granted) { toast(t('Notifications are off for Rah-e-Tazkiyah in your phone’s settings')); return; }
    setSettings({ prayerRemind: true });
  };

  const addQada = () => {
    const note = newQada.trim(); if (!note) return;
    edit(['qada'], (v: string[]) => [...(v ?? []), note]);
    setNewQada('');
  };
  const removeQada = (i: number) => {
    const removed = qada[i];
    edit(['qada'], (v: string[]) => v.filter((_, j) => j !== i));
    toast(t('Note removed'), () => edit(['qada'], (v: string[]) => { const a = v.slice(); a.splice(i, 0, removed); return a; }));
  };

  const dot = (st: SalahStatus | undefined) => {
    const base = { width: 18, height: 18, borderRadius: 9, alignItems: 'center' as const, justifyContent: 'center' as const };
    if (st === 'prayed') return <View style={[base, { backgroundColor: c.sage }]} />;
    if (st === 'later') return <View style={[base, { backgroundColor: c.sand, borderWidth: 1.5, borderColor: c.gold }]} />;
    if (st === 'excused') return <View style={[base, { borderWidth: 1.5, borderColor: c.sage, borderStyle: 'dashed' }]} />;
    return <View style={[base, { borderWidth: 1, borderColor: c.line2 }]} />;
  };

  return (
    <View>
      <T v="title">{t('Salah (namaz)')}</T>
      <T style={{ marginTop: 6 }}>{t('A quiet record of your five daily prayers — for you, not a score. Log what helps you notice, skip what doesn’t.')}</T>
      <Gap h={18} />

      <Card pad={0}>
        <Row justify="space-between" style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 12 }}>
          <T v="section">{t('Today')}</T>
          {settings.location
            ? <Pressable onPress={() => router.push('/profile')} hitSlop={8} accessibilityRole="link" accessibilityLabel={t('Prayer times for {place}. Change in profile', { place: settings.location.label })}><T v="caption" color={c.ink3}>{settings.location.label}</T></Pressable>
            : null}
        </Row>
        {!settings.location ? (
          <View style={{ marginHorizontal: 18, marginBottom: 6, padding: 14, borderRadius: 16, backgroundColor: c.surface2 }}>
            <T v="caption" color={c.ink2}>{t('Set your location to see prayer times. It is used only on this device to calculate them — and you can log prayers without it.')}</T>
            <Row gap={8} wrap style={{ marginTop: 10 }}>
              <Button small variant="secondary" iconLeft="schedule" label={locating ? t('Finding…') : t('Use my location')} disabled={locating} onPress={useMyLocation} />
              <Button small variant="text" label={t('Set in Profile')} onPress={() => router.push('/profile')} a11y={t('Set your location for prayer times in Profile')} />
            </Row>
          </View>
        ) : null}
        {PRAYERS.map(p => {
          const st = (todayLog[p.id] ?? '') as SalahStatus;
          const time = times ? fmtTime(times[p.id]) : null;
          return (
            <View key={p.id} style={{ paddingHorizontal: 18, paddingVertical: 14, borderTopWidth: 1, borderTopColor: c.line }}>
              <Row gap={10} align="baseline">
                <Text style={{ fontFamily: fonts.sansSemi, fontSize: 17, color: c.ink }}>{t(p.name)}</Text>
                <Text style={{ fontFamily: fonts.arabic, fontSize: 17, color: c.goldInk }}>{p.ar}</Text>
              </Row>
              <T v="caption" color={st ? c.forest : c.ink3} style={{ marginTop: 2 }}>{time ? `${time} · ` : ''}{t(STATUS_LABEL[st])}</T>
              <Row gap={8} wrap style={{ marginTop: 10 }}>
                {OPTIONS.map(o => (
                  <Chip key={o.id} small label={t(o.label)} selected={st === o.id} onPress={() => { setSalah(today, p.id, st === o.id ? '' : o.id); track('salah_logged'); }} />
                ))}
              </Row>
            </View>
          );
        })}
        <View style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 18, borderTopWidth: 1, borderTopColor: c.line }}>
          <Overline color={c.ink3}>{t('Sunnah (the Prophet’s ﷺ way) & voluntary intentions')}</Overline>
          <Row gap={8} wrap style={{ marginTop: 10 }}>
            {SUNNAH.map(([id, label]) => (
              <Chip key={id} small label={t(label)} icon={sunnah[id] ? 'check' : 'add'} selected={!!sunnah[id]} onPress={() => edit(['sunnah', today, id], (v: boolean) => !v)} />
            ))}
          </Row>
        </View>
      </Card>

      <Gap />
      <Card>
        <T v="section" style={{ fontSize: 19 }}>{t('This week')}</T>
        <T v="caption" color={c.ink3}>{t('Optional history, visible only to you')}</T>
        <View style={{ marginTop: 14 }}>
          <Row gap={0}>
            <View style={{ width: 64 }} />
            {week.map(d => <View key={d.key} style={{ flex: 1, alignItems: 'center' }}><T v="caption" color={d.isToday ? c.ink : c.ink3} style={{ fontSize: 10.5, fontFamily: d.isToday ? fonts.sansSemi : fonts.sansMedium }}>{d.label}</T></View>)}
          </Row>
          {PRAYERS.map(p => (
            <Row key={p.id} gap={0} style={{ marginTop: 10 }}>
              <View style={{ width: 64 }}><T v="caption" color={c.ink2}>{t(p.name)}</T></View>
              {week.map(d => (
                <View key={d.key} style={{ flex: 1, alignItems: 'center' }} accessibilityLabel={`${t(p.name)}, ${d.label}: ${t(STATUS_LABEL[(salah[d.key]?.[p.id] ?? '') as SalahStatus])}`}>
                  {dot(salah[d.key]?.[p.id])}
                </View>
              ))}
            </Row>
          ))}
        </View>
        <Row gap={14} wrap style={{ marginTop: 16 }}>
          {([['prayed', 'Prayed'], ['later', 'Made up later'], ['excused', 'Excused'], ['', 'Not logged']] as [SalahStatus, string][]).map(([st, label]) => (
            <Row key={label} gap={6}><View style={{ transform: [{ scale: 0.7 }] }}>{dot(st)}</View><T v="caption" color={c.ink2} style={{ fontSize: 11 }}>{t(label)}</T></Row>
          ))}
        </Row>
        <Divider style={{ marginVertical: 14 }} />
        <Notice>{t('“Excused” is for days the prayer isn’t required of you — such as menstruation or post-natal bleeding. It is private, and never counted against you.')}</Notice>
      </Card>

      <Gap />
      <Card>
        <T v="section" style={{ fontSize: 19, marginBottom: 10 }}>{t('What would help my prayer this week?')}</T>
        <Field multiline value={salahNote} onChangeText={v => edit(['salahNote'], () => v)} placeholder={t('A small, practical thing…')} accessibilityLabel={t('What would help my prayer this week')} />
        <PrivateLine />
      </Card>

      <Gap />
      <Card>
        <T v="section" style={{ fontSize: 19 }}>{t('Qaḍāʾ (make-up prayers)')}</T>
        <T v="caption" color={c.ink3}>{t('Notes on missed prayers you intend to make up. Private and optional.')}</T>
        <View style={{ marginTop: 8 }}>
          {qada.map((q, i) => (
            <Row key={`${q}-${i}`} gap={10} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line }}>
              <T v="writing" style={{ flex: 1, fontSize: 16.5, lineHeight: 23 }}>{q}</T>
              <Pressable onPress={() => removeQada(i)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Remove note: {note}', { note: q })} style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={c.ink3} /></Pressable>
            </Row>
          ))}
        </View>
        <Row gap={8} style={{ marginTop: 12 }}>
          <Field serif={false} value={newQada} onChangeText={setNewQada} onSubmitEditing={addQada} returnKeyType="done" placeholder={t('e.g. 1 × Fajr from Tuesday')} accessibilityLabel={t('Add a prayer to make up')} style={{ flex: 1 }} />
          <Button small variant="secondary" label={t('Add')} onPress={addQada} disabled={!newQada.trim()} style={{ minHeight: 46 }} />
        </Row>
      </Card>

      <Gap />
      <Group>
        <ListRow last icon="notifications" title={t('Gentle prayer reminders')} sub={settings.location ? t('A quiet nudge at the start of each time') : t('Needs your location, to follow the prayer times')}
          right={<Toggle value={settings.prayerRemind && !!settings.location} onChange={toggleReminders} a11y={t('Gentle prayer reminders')} />} />
      </Group>
    </View>
  );
}

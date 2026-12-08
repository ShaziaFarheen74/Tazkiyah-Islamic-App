import * as LocalAuthentication from 'expo-local-authentication';
import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { t } from '@/i18n';
import { Row, T } from '@/components/ui';
import { AREAS } from '@/content/library';
import { fmtMinutes } from '@/lib/dates';
import type { ReminderPreset } from '@/store/types';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, shadow } from '@/theme/tokens';

export const PRESETS: { id: ReminderPreset; label: string; sub: string; t: number | null }[] = [
  { id: 'maghrib', label: 'After Maghrib', sub: 'Moves with sunset each day', t: 16 * 60 + 30 },
  { id: 'isha', label: 'After ʿIshāʾ', sub: 'Moves with the night prayer', t: 18 * 60 + 45 },
  { id: 'bed', label: 'Before sleep', sub: 'The same time every evening', t: 21 * 60 + 30 },
  { id: 'custom', label: 'A time I choose', sub: 'Set it below', t: null },
];
export const presetLabel = (id: ReminderPreset) => PRESETS.find(p => p.id === id)?.label ?? '';
export const lockLabel = Platform.OS === 'ios' ? 'Lock with Face ID' : 'Lock with biometrics';

/** Returns true only when the phone can actually unlock with biometrics / device passcode. */
export async function canEnableLock(): Promise<boolean> {
  if (Platform.OS === 'web') { toast(t('App lock isn’t available in the browser')); return false; }
  try {
    const ok = (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
    if (!ok) { toast(t('Set up Face ID or a fingerprint in your phone’s settings first')); return false; }
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: t('Confirm it’s you'), cancelLabel: t('Cancel') });
    return res.success;
  } catch { toast(t('App lock isn’t available on this device')); return false; }
}

/* ----------------------------- Growth areas ----------------------------- */
export function AreaGrid({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { c } = useTheme();
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter(x => x !== id) : [...value, id]);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {AREAS.map(a => {
        const on = value.includes(a.id);
        return (
          <Pressable key={a.id} onPress={() => toggle(a.id)} accessibilityRole="checkbox" accessibilityLabel={t(a.label)} accessibilityState={{ checked: on }}
            style={({ pressed }) => ({ width: '47.8%', flexGrow: 1, minHeight: 94, borderRadius: radius.tile, padding: 14, justifyContent: 'space-between', backgroundColor: on ? c.sageTint : c.surface, borderWidth: 1, borderColor: on ? c.forest : c.line, opacity: pressed ? 0.88 : 1 })}>
            <Row justify="space-between" align="flex-start">
              <Icon name={a.icon} size={22} color={c.forest} />
              <View style={{ width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.forest : 'transparent', borderWidth: on ? 0 : 1.5, borderColor: c.line2 }}>
                {on ? <Icon name="check" size={14} color={c.onForest} /> : null}
              </View>
            </Row>
            <Text style={{ fontFamily: fonts.sansMedium, fontSize: 15, color: c.ink, marginTop: 14 }}>{t(a.label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------------------------- Reminder editor --------------------------- */
export type ReminderValue = { reminderPreset: ReminderPreset; reminderMinutes: number; reminderDays: number[] };
const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function ReminderEditor({ value, onChange }: { value: ReminderValue; onChange: (v: ReminderValue) => void }) {
  const { c } = useTheme();
  const step = (d: number) => onChange({ ...value, reminderMinutes: (value.reminderMinutes + d + 1440) % 1440, reminderPreset: value.reminderPreset === 'bed' || value.reminderPreset === 'custom' ? value.reminderPreset : 'custom' });
  const follows = value.reminderPreset === 'maghrib' || value.reminderPreset === 'isha';
  const circle = (icon: string, label: string, d: number) => (
    <Pressable onPress={() => step(d)} accessibilityRole="button" accessibilityLabel={label} hitSlop={8}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: c.line2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} size={20} />
    </Pressable>
  );
  return (
    <View style={{ gap: 10 }}>
      {PRESETS.map(p => {
        const on = value.reminderPreset === p.id;
        return (
          <Pressable key={p.id} onPress={() => onChange({ ...value, reminderPreset: p.id, reminderMinutes: p.t ?? value.reminderMinutes })} accessibilityRole="radio" accessibilityLabel={`${t(p.label)}. ${t(p.sub)}`} accessibilityState={{ selected: on }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.tile, backgroundColor: on ? c.sageTint : c.surface, borderWidth: 1, borderColor: on ? c.forest : c.line, opacity: pressed ? 0.88 : 1 })}>
            <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: on ? 6 : 1.5, borderColor: on ? c.forest : c.line2, backgroundColor: on ? c.onForest : 'transparent' }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.sansSemi, fontSize: 15.5, color: c.ink }}>{t(p.label)}</Text>
              <T v="caption" style={{ marginTop: 1 }}>{t(p.sub)}</T>
            </View>
          </Pressable>
        );
      })}
      <View style={{ marginTop: 12, backgroundColor: c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: c.line, padding: 20, alignItems: 'center', ...shadow.card }}>
        <Row gap={22} justify="center">
          {circle('remove', t('Fifteen minutes earlier'), -15)}
          <Text accessibilityLabel={t('Reminder time {time}', { time: fmtMinutes(value.reminderMinutes) })} style={{ fontFamily: fonts.serif, fontSize: 44, lineHeight: 52, color: c.ink, minWidth: 170, textAlign: 'center' }}>{fmtMinutes(value.reminderMinutes)}</Text>
          {circle('add', t('Fifteen minutes later'), 15)}
        </Row>
        <T v="caption" center style={{ marginTop: 6 }}>{follows ? t('An estimate — it follows local prayer times once your location is set.') : t('One quiet reminder. Never more.')}</T>
        <Row gap={7} justify="center" style={{ marginTop: 16 }}>
          {DAY_LETTERS.map((_l, i) => {
            const on = !!value.reminderDays[i];
            return (
              <Pressable key={i} hitSlop={4} accessibilityRole="checkbox" accessibilityLabel={t(DAY_NAMES[i])} accessibilityState={{ checked: on }}
                onPress={() => onChange({ ...value, reminderDays: value.reminderDays.map((v, j) => (j === i ? (v ? 0 : 1) : v)) })}
                style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.forest : 'transparent', borderWidth: 1, borderColor: on ? c.forest : c.line2 }}>
                <Text style={{ fontFamily: fonts.sansSemi, fontSize: 12.5, color: on ? c.onForest : c.ink3 }}>{t(DAY_NAMES[i]).charAt(0)}</Text>
              </Pressable>
            );
          })}
        </Row>
      </View>
    </View>
  );
}

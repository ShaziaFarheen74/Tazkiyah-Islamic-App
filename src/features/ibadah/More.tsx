import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Button, Card, Field, Gap, IconBadge, PrivateLine, Row, T } from '@/components/ui';
import { EXTRA } from '@/content/library';
import { t } from '@/i18n';
import { todayKey } from '@/lib/dates';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { allSeasons } from './seasons';
import { EMPTY_OBJ } from './shared';

export function More() {
  const { c } = useTheme();
  const today = todayKey();
  const extra: Record<string, boolean> = useStore(s => s.extra[today]) ?? EMPTY_OBJ;
  const note = useStore(s => s.extraNote[today]) ?? '';
  const offset = useStore(s => s.settings.hijriOffset);
  const edit = useStore(s => s.edit);
  const seasons = useMemo(() => allSeasons(new Date(), offset), [offset, today]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View>
      <T v="title">{t('Additional worship')}</T>
      <T style={{ marginTop: 6 }}>{t('Voluntary acts, recorded privately for your own remembrance — never as points.')}</T>
      <Gap h={18} />

      <View style={{ gap: 12 }}>
        {EXTRA.map(x => {
          const on = !!extra[x.id];
          return (
            <Card key={x.id} pad={16}>
              <Row gap={14} align="flex-start">
                <IconBadge name={x.icon} />
                <View style={{ flex: 1 }}>
                  <T v="label">{t(x.label)}</T>
                  <T v="caption" color={c.ink3} style={{ marginTop: 1 }}>{t(x.sub)}</T>
                  <Button small variant={on ? 'primary' : 'secondary'} iconLeft={on ? 'check' : 'add'} label={on ? t('Recorded') : t('Record today')} a11y={on ? t('{name} recorded today. Tap to undo', { name: t(x.label) }) : t('Record {name} today', { name: t(x.label) })} style={{ marginTop: 12 }}
                    onPress={() => edit(['extra', today, x.id], (v: boolean) => !v)} />
                </View>
              </Row>
            </Card>
          );
        })}
      </View>

      <Gap />
      <Card>
        <T v="section" style={{ fontSize: 19, marginBottom: 10 }}>{t('A private note')}</T>
        <Field multiline value={note} onChangeText={v => edit(['extraNote', today], () => v)} placeholder={t('Something only you and Allah need to know about today…')} accessibilityLabel={t('A private note about today’s additional worship')} />
        <PrivateLine />
      </Card>

      <Gap h={28} />
      <T v="section">{t('Seasons & occasions')}</T>
      <T v="caption" style={{ marginTop: 2, marginBottom: 12 }}>{t('They appear on Home only when their time comes. Dates depend on moon sighting.')}</T>
      <View style={{ gap: 10 }}>
        {seasons.map(s => (
          <Pressable key={s.season.id} onPress={() => router.push(`/season/${s.season.id}`)} accessibilityRole="button" accessibilityLabel={`${s.name}. ${s.when}`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, minHeight: 64, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface2, opacity: pressed ? 0.8 : 1 })}>
            <Icon name={s.season.icon} size={22} color={c.goldInk} />
            <View style={{ flex: 1 }}>
              <T v="label" style={{ fontSize: 14.5 }}>{s.name}</T>
              <T v="caption" color={c.ink3}>{s.when}</T>
            </View>
            <Icon name="chevron_right" size={20} color={c.ink3} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

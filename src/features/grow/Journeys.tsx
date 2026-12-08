import { router } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { IconBadge, Row, T } from '@/components/ui';
import { JOURNEYS } from '@/content/library';
import { t } from '@/i18n';
import { daysBetween, todayKey } from '@/lib/dates';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, shadow } from '@/theme/tokens';

export function Journeys() {
  const { c } = useTheme();
  const journeys = useStore(s => s.journeys);
  const today = todayKey();
  return (
    <View>
      <T v="title">{t('Growth journeys')}</T>
      <T style={{ marginTop: 8, marginBottom: 18 }}>{t('Tazkiyah (purifying and growing the soul), one small step at a time. A journey is a structure for practice — not an obligation, and not a promise of any spiritual outcome.')}</T>
      <View style={{ gap: 10 }}>
        {JOURNEYS.map(j => {
          const cur = journeys.current === j.id;
          const started = journeys.started[j.id];
          const badge = cur && started ? t('Current · day {n}', { n: Math.max(1, daysBetween(started, today) + 1) }) : started ? t('Paused') : '';
          return (
            <Pressable key={j.id} onPress={() => router.push(`/journey-detail/${j.id}`)} accessibilityRole="button" accessibilityLabel={`${t(j.title)}${badge ? `, ${badge}` : ''}`}
              style={({ pressed }) => [{ backgroundColor: c.surface, borderRadius: radius.card, borderWidth: cur ? 1.2 : 1, borderColor: cur ? c.forest : pressed ? c.gold : c.line, padding: 18, transform: [{ scale: pressed ? 0.98 : 1 }] }, shadow.card]}>
              <Row justify="space-between" align="flex-start">
                <IconBadge name={j.icon} />
                {badge ? <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: cur ? c.sand : c.surface2 }}><Text style={{ fontFamily: fonts.sansMedium, fontSize: 11.5, color: c.ink2 }}>{badge}</Text></View> : null}
              </Row>
              <T v="section" style={{ marginTop: 14 }}>{t(j.title)}</T>
              <T v="caption" style={{ marginTop: 6, fontSize: 13, lineHeight: 19 }}>{t(j.objective)}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

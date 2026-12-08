import React from 'react';
import { Text, View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Logo } from './Logo';
import { ProfileButton } from './ProfileButton';
import { ThemeToggle } from './ThemeToggle';
import { Row, T } from './ui';

/**
 * The compact brand bar on the ʿIbādah, Reflect, Grow and My Journey tabs: the logo, the brand name over
 * the page name, then the light/dark switch and Profile. Home has its own, larger version.
 */
export function TabHeader({ title, sub }: { title: string; sub?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ marginTop: 4, marginBottom: 16 }}>
      <Row gap={10}>
        <Logo width={34} label={false} />
        <View style={{ flex: 1 }} accessible accessibilityRole="header" accessibilityLabel={`${title}, ${t('Rah-e-Tazkiyah')}`}>
          <Text style={{ fontFamily: fonts.sansSemi, fontSize: 10, letterSpacing: 2, color: c.goldInk }} numberOfLines={1}>{t('RAH-E-TAZKIYAH')}</Text>
          <Text style={{ fontFamily: fonts.serif, fontSize: 25, lineHeight: 30, color: c.ink }} numberOfLines={1}>{title}</Text>
        </View>
        <ThemeToggle />
        <ProfileButton />
      </Row>
      {sub ? <T v="caption" color={c.ink3} style={{ marginTop: 10 }}>{sub}</T> : null}
    </View>
  );
}

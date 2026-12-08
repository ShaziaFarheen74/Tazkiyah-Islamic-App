import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, Text } from 'react-native';
import { t } from '@/i18n';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Icon } from './Icon';

/** The person's initial in a gold-ringed circle; opens Profile. */
export function ProfileButton({ size = 44 }: { size?: number }) {
  const { c } = useTheme();
  const router = useRouter();
  const initial = useStore(s => s.settings.name.trim().charAt(0).toUpperCase());
  return (
    <Pressable onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel={t('Profile and settings')} hitSlop={4}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: c.sageTint, borderWidth: 1, borderColor: c.gold, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}>
      {initial ? <Text style={{ fontFamily: fonts.serif, fontSize: size * 0.43, color: c.forest }}>{initial}</Text> : <Icon name="person" size={size * 0.45} color={c.forest} />}
    </Pressable>
  );
}

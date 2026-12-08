import React from 'react';
import { Pressable } from 'react-native';
import { t } from '@/i18n';
import { track } from '@/lib/usage';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { Icon } from './Icon';

/** One tap between light and dark. Profile → Theme still offers "Match my phone". */
export function ThemeToggle() {
  const { c, scheme } = useTheme();
  const setSettings = useStore(s => s.setSettings);
  const next = scheme === 'dark' ? 'light' : 'dark';
  return (
    <Pressable onPress={() => { setSettings({ theme: next }); track('theme_changed'); }} accessibilityRole="button" accessibilityLabel={next === 'dark' ? t('Switch to dark mode') : t('Switch to light mode')} hitSlop={4}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}>
      <Icon name={scheme === 'dark' ? 'light_mode' : 'dark_mode'} size={20} color={c.forest} />
    </Pressable>
  );
}

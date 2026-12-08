import React from 'react';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, Text, View } from 'react-native';
import { t } from '@/i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Icon } from './Icon';

export const TABS = [
  { name: 'index', label: 'Home', icon: 'home' },
  { name: 'ibadah', label: 'Ibādah', icon: 'brightness_5' },
  { name: 'reflect', label: 'Reflect', icon: 'bedtime' },
  { name: 'grow', label: 'Grow', icon: 'spa' },
  { name: 'journey', label: 'My Journey', icon: 'timeline' },
] as const;

/** Ivory bar, sage pill behind the active icon, filled glyph when active. */
export function TabBar({ state, emitter, navigateToTab }: Pick<BottomTabBarProps, 'state' | 'emitter' | 'navigateToTab'>) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: c.navBg, borderTopWidth: 1, borderTopColor: c.line, paddingBottom: Math.max(insets.bottom, 10), paddingTop: 8 }}>
      <View style={{ flexDirection: 'row', width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 8 }}>
        {state.routes.map((route, i) => {
          const tab = TABS.find(x => x.name === route.name);
          if (!tab) return null;
          const active = state.index === i;
          return (
            <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={t(tab.label)}
              onPress={() => { const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true }); if (!active && !e.defaultPrevented) navigateToTab(route.key); }}
              style={{ flex: 1, alignItems: 'center', gap: 4, minHeight: 52, justifyContent: 'center' }}>
              <View style={{ width: 54, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.sageTint : 'transparent' }}>
                <Icon name={tab.icon} size={22} color={active ? c.forest : c.ink3} filled={active} />
              </View>
              <Text style={{ fontFamily: active ? fonts.sansSemi : fonts.sansMedium, fontSize: 11.5, color: active ? c.ink : c.ink3 }}>{t(tab.label)}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

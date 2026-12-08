import React from 'react';
import { I18nManager, Platform, Pressable, Text, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { LANGUAGES, isRTL, t, type Lang } from '@/i18n';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

/**
 * English · اردو · Roman Urdu, each written in its own script so anyone can find theirs
 * before reading anything else. Used on the first onboarding screen and in Profile.
 */
export function LanguagePicker({ compact }: { compact?: boolean }) {
  const { c } = useTheme();
  const lang = useStore(s => s.settings.lang);
  const setSettings = useStore(s => s.setSettings);
  const choose = (id: Lang) => {
    if (id === lang) return;
    setSettings({ lang: id });
    if (Platform.OS !== 'web' && I18nManager.isRTL !== isRTL(id)) toast(t('Close and reopen the app to finish switching.'));
  };
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8 }}>
      {LANGUAGES.map(l => {
        const on = l.id === lang;
        return (
          <Pressable key={l.id} onPress={() => choose(l.id)} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${l.native}, ${l.english}`}
            style={({ pressed }) => ({ flex: 1, minHeight: compact ? 48 : 60, paddingHorizontal: 6, paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: on ? c.forest : c.line2, backgroundColor: on ? c.forest : c.surface, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
            <Text style={{ fontFamily: l.id === 'ur' ? 'UrduNastaliq' : fonts.sansSemi, fontSize: l.id === 'ur' ? 17 : 14.5, lineHeight: l.id === 'ur' ? 30 : 19, color: on ? c.onForest : c.ink, textAlign: 'center' }}>{l.native}</Text>
            {!compact && l.id !== 'en' ? <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: on ? c.onForest : c.ink3, textAlign: 'center', marginTop: 1 }}>{l.id === 'ur' ? 'Urdu' : 'Urdu · English letters'}</Text> : null}
            {on ? <View style={{ position: 'absolute', top: 6, right: 6 }}><Icon name="check" size={13} color={c.onForest} /></View> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

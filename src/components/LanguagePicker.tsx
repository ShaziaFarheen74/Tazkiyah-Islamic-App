import React, { useState } from 'react';
import { I18nManager, Platform, Pressable, Text, View } from 'react-native';
import { Sheet, toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { LANGUAGES, isRTL, t, type Lang } from '@/i18n';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

const nativeFont = (id: Lang) => (id === 'ur' ? { fontFamily: 'UrduNastaliq', fontSize: 18, lineHeight: 32 } : { fontFamily: fonts.sansSemi, fontSize: 15, lineHeight: 20 });

function useChoose() {
  const lang = useStore(s => s.settings.lang);
  const setSettings = useStore(s => s.setSettings);
  const choose = (id: Lang) => {
    if (id === lang) return;
    setSettings({ lang: id });
    if (Platform.OS !== 'web' && I18nManager.isRTL !== isRTL(id)) toast(t('Close and reopen the app to finish switching.'));
  };
  return { lang, choose };
}

/**
 * English · اردو · Roman Urdu as a list, each written in its own script so anyone can find theirs.
 * Used in the language sheet (first screen) and in Profile → Language.
 */
export function LanguageOptions({ onChosen }: { onChosen?: () => void }) {
  const { c } = useTheme();
  const { lang, choose } = useChoose();
  return (
    <View accessibilityRole="radiogroup">
      {LANGUAGES.map((l, i) => {
        const on = l.id === lang;
        return (
          <Pressable key={l.id} onPress={() => { choose(l.id); onChosen?.(); }} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${l.native}, ${l.english}`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 8, borderBottomWidth: i === LANGUAGES.length - 1 ? 0 : 1, borderBottomColor: c.line, opacity: pressed ? 0.7 : 1 })}>
            <View style={{ flex: 1 }}>
              <Text style={[nativeFont(l.id), { color: c.ink, textAlign: isRTL() ? 'right' : 'left' }]}>{l.native}</Text>
              {l.id !== 'en' ? <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: c.ink3, textAlign: isRTL() ? 'right' : 'left' }}>{l.english}</Text> : null}
            </View>
            <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? c.forest : c.line2, alignItems: 'center', justifyContent: 'center' }}>
              {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.forest }} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A small "language" button for the top corner of the first screen; opens the list. */
export function LanguageButton() {
  const { c } = useTheme();
  const lang = useStore(s => s.settings.lang);
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find(l => l.id === lang) ?? LANGUAGES[0];
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${t('Select language')}: ${current.native}`} hitSlop={6}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: c.line2, backgroundColor: c.surface, opacity: pressed ? 0.8 : 1 })}>
        <Icon name="translate" size={18} color={c.forest} />
        <Text style={[nativeFont(current.id), { fontSize: current.id === 'ur' ? 16 : 14, lineHeight: current.id === 'ur' ? 28 : 18, color: c.ink }]}>{current.native}</Text>
        <Icon name="expand_more" size={18} color={c.ink3} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 22, lineHeight: 30, color: c.ink }}>{t('Select language')}</Text>
        {lang !== 'en' ? <Text style={{ fontFamily: fonts.sans, fontSize: 13, color: c.ink3 }}>Select language</Text> : null}
        <View style={{ height: 8 }} />
        <LanguageOptions onChosen={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

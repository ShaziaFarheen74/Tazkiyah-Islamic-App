import { router } from 'expo-router';
import React from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Row, T } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Opens a new private note in the journal, titled with the prompt. */
export const writeAbout = (title: string) => router.push(`/entry/new?title=${encodeURIComponent(title)}`);

export function SearchField({ value, onChangeText, placeholder }: { value: string; onChangeText: (t: string) => void; placeholder: string }) {
  const { c } = useTheme();
  const [focus, setFocus] = React.useState(false);
  return (
    <Row gap={10} style={{ borderWidth: 1, borderColor: focus ? c.forest : c.line2, borderRadius: radius.pill, backgroundColor: c.surface, paddingHorizontal: 16, minHeight: 46 }}>
      <Icon name="search" size={19} color={c.ink3} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={c.ink3} accessibilityLabel={placeholder}
        onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} returnKeyType="search" autoCorrect={false}
        style={{ flex: 1, fontFamily: fonts.sans, fontSize: 14.5, color: c.ink, paddingVertical: 10 }} />
      {value ? <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search"><Icon name="close" size={18} color={c.ink3} /></Pressable> : null}
    </Row>
  );
}

/** One-line input with a trailing action — "Add a small, practical step", "A good deed in your own words". */
export function InlineAdd({ value, onChangeText, placeholder, action, onSubmit }: { value: string; onChangeText: (t: string) => void; placeholder: string; action: string; onSubmit: () => void }) {
  const { c } = useTheme();
  const can = value.trim().length > 0;
  return (
    <Row gap={8}>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={c.ink3} accessibilityLabel={placeholder}
        onSubmitEditing={() => can && onSubmit()} returnKeyType="done"
        style={{ flex: 1, minHeight: 44, borderWidth: 1, borderColor: c.line2, borderRadius: radius.input, backgroundColor: c.surface2, paddingHorizontal: 14, paddingVertical: 10, fontFamily: fonts.sans, fontSize: 14.5, color: c.ink }} />
      <Pressable onPress={can ? onSubmit : undefined} accessibilityRole="button" accessibilityLabel={action} accessibilityState={{ disabled: !can }}
        style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: c.forest, alignItems: 'center', justifyContent: 'center', opacity: !can ? 0.4 : pressed ? 0.85 : 1 })}>
        <T v="label" color={c.onForest} style={{ fontSize: 13.5 }}>{action}</T>
      </Pressable>
    </Row>
  );
}

/** A tappable prompt row: serif question on the left, "Write" on the right. */
export function PromptRow({ text, onPress }: { text: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Write about: ${text}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 14, paddingHorizontal: 16, borderRadius: radius.tile, backgroundColor: c.surface, borderWidth: 1, borderColor: pressed ? c.forest : c.line })}>
      <T v="writing" style={{ flex: 1, fontSize: 17, lineHeight: 24 }}>{text}</T>
      <Row gap={4}><Icon name="edit" size={15} color={c.ink3} /><T v="caption" color={c.ink3}>Write</T></Row>
    </Pressable>
  );
}

export const Grid = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>{children}</View>;
export const HALF = '48.6%' as const;

import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Icon } from './Icon';

/** Filled / empty dots showing how many digits have been entered. */
export function PinDots({ length, filled, error }: { length: number; filled: number; error?: boolean }) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="text" accessibilityLabel={t('{filled} of {length} digits entered', { filled, length })} style={{ flexDirection: 'row', gap: 16, justifyContent: 'center' }}>
      {Array.from({ length }, (_, i) => (
        <View key={i} style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: error ? c.danger : c.forest, backgroundColor: i < filled ? (error ? c.danger : c.forest) : 'transparent' }} />
      ))}
    </View>
  );
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const;

/** A calm number pad for entering the PIN. Large targets, no sound, no vibration. */
export function PinPad({ value, onChange, max, disabled }: { value: string; onChange: (v: string) => void; max: number; disabled?: boolean }) {
  const { c } = useTheme();
  const press = (k: (typeof KEYS)[number]) => {
    if (disabled) return;
    if (k === 'del') onChange(value.slice(0, -1));
    else if (k && value.length < max) onChange(value + k);
  };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: 264, alignSelf: 'center', justifyContent: 'space-between', rowGap: 14 }}>
      {KEYS.map((k, i) => k === '' ? <View key={i} style={{ width: 72, height: 72 }} /> : (
        <Pressable key={i} onPress={() => press(k)} disabled={disabled} accessibilityRole="button" accessibilityLabel={k === 'del' ? t('Delete last digit') : k}
          style={({ pressed }) => ({ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: k === 'del' ? 'transparent' : pressed ? c.sageTint : c.surface, borderWidth: k === 'del' ? 0 : 1, borderColor: c.line, opacity: disabled ? 0.4 : 1 })}>
          {k === 'del' ? <Icon name="backspace" size={24} color={c.ink2} /> : <Text style={{ fontFamily: fonts.serif, fontSize: 28, color: c.ink }}>{k}</Text>}
        </Pressable>
      ))}
    </View>
  );
}

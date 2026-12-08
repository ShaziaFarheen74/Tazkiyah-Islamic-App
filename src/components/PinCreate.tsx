import React, { useState } from 'react';
import { View } from 'react-native';
import { t } from '@/i18n';
import { PIN_MAX, PIN_MIN } from '@/lib/pin';
import { useTheme } from '@/theme/ThemeProvider';
import { PinDots, PinPad } from './PinPad';
import { Button, T } from './ui';

/**
 * Choose a PIN, then type it again to confirm. Calls onDone once both match.
 * Nothing is saved here: the caller decides when to store it.
 */
export function PinCreate({ onDone }: { onDone: (pin: string, length: number) => void }) {
  const { c } = useTheme();
  const [length, setLength] = useState(PIN_MIN);
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [error, setError] = useState('');
  const confirming = first.length === length;

  const enter = (v: string) => {
    setError('');
    if (!confirming) { setFirst(v); return; }
    setSecond(v);
    if (v.length < length) return;
    if (v === first) { onDone(v, length); return; }
    setFirst(''); setSecond('');
    setError(t('Those PINs didn’t match. Let’s try again.'));
  };
  const switchLength = () => { setLength(l => (l === PIN_MIN ? PIN_MAX : PIN_MIN)); setFirst(''); setSecond(''); setError(''); };

  return (
    <View>
      <T v="label" center>{confirming ? t('Enter it once more') : t('Choose a {n}-digit PIN', { n: length })}</T>
      <T center color={error ? c.danger : c.ink3} v="caption" style={{ marginTop: 4, marginBottom: 16, minHeight: 18 }}>
        {error || (confirming ? t('Just to be sure.') : t('You’ll use it to open the app on this phone.'))}
      </T>
      <PinDots length={length} filled={(confirming ? second : first).length} error={!!error} />
      <View style={{ height: 22 }} />
      <PinPad value={confirming ? second : first} onChange={enter} max={length} />
      <View style={{ height: 8 }} />
      {!confirming ? <Button label={t('Use a {n}-digit PIN instead', { n: length === PIN_MIN ? PIN_MAX : PIN_MIN })} variant="text" onPress={switchLength} />
        : <Button label={t('Start over')} variant="text" onPress={() => { setFirst(''); setSecond(''); }} />}
    </View>
  );
}

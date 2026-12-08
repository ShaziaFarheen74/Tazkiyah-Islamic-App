import * as LocalAuthentication from 'expo-local-authentication';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { isLoggedIn, logIn, onLogOut, verifyPin } from '@/lib/pin';
import { t } from '@/i18n';
import { resetDevice } from '@/lib/reset';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { Arch } from './Arch';
import { Icon } from './Icon';
import { PinDots, PinPad } from './PinPad';
import { Button, T } from './ui';

const waitText = (s: number) => (s >= 60 ? t(s >= 120 ? '{n} minutes' : '{n} minute', { n: Math.ceil(s / 60) }) : t('{n} seconds', { n: s }));

/**
 * Asks for the PIN once, then keeps the person logged in on this device — through closing the app,
 * refreshes and updates — until they choose "Log out" in Profile. Face ID / fingerprint can be used
 * instead of the PIN when switched on. Covers the app until unlocked.
 */
export function LockGate({ children }: { children: React.ReactNode }) {
  const pinOn = useStore(s => s.settings.pinSet && s.settings.onboarded);
  const pinLength = useStore(s => s.settings.pinLength);
  const bio = useStore(s => s.settings.lock) && Platform.OS !== 'web';
  const { c } = useTheme();
  // null while checking whether this device is still logged in: the app stays covered, nothing shows.
  const [locked, setLocked] = useState<boolean | null>(pinOn ? null : false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [forgot, setForgot] = useState(false);
  const busy = useRef(false);

  // Setting a PIN doesn't lock the person out straight away; removing it unlocks.
  const [wasOn, setWasOn] = useState(pinOn);
  if (pinOn !== wasOn) { setWasOn(pinOn); if (!pinOn) setLocked(false); }

  const biometric = useCallback(async () => {
    if (busy.current) return; busy.current = true;
    try {
      const canUse = (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
      if (!canUse) return;
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: t('Unlock Rah-e-Tazkiyah'), cancelLabel: t('Use PIN') });
      if (res.success) { await logIn(); setLocked(false); setPin(''); setError(''); }
    } catch { /* the PIN still works */ } finally { busy.current = false; }
  }, []);

  useEffect(() => {
    if (!locked || !bio) return;
    const timer = setTimeout(biometric, 0); // after the lock screen has drawn
    return () => clearTimeout(timer);
  }, [locked, bio, biometric]);
  // Still logged in on this device? Then open straight away.
  useEffect(() => {
    if (!pinOn) return;
    let live = true;
    isLoggedIn().then(ok => { if (live) setLocked(l => (l === null ? !ok : l)); });
    return () => { live = false; };
  }, [pinOn]);
  // "Log out" in Profile locks the app at once.
  useEffect(() => onLogOut(() => { setLocked(true); setPin(''); setError(''); setForgot(false); }), []);

  const enter = async (v: string) => {
    setPin(v); setError('');
    if (v.length < pinLength) return;
    setChecking(true);
    const res = await verifyPin(v);
    setChecking(false);
    if (res.ok) { await logIn(); setLocked(false); setPin(''); return; }
    setPin('');
    setError(res.waitS ? t('Too many tries. Please wait {time}.', { time: waitText(res.waitS) }) : t('That PIN didn’t match. Try again.'));
  };

  const reset = async () => {
    await resetDevice();
    setForgot(false); setLocked(false); setPin('');
    router.replace('/onboarding');
  };

  return (
    <View style={{ flex: 1 }}>
      {children}
      {locked === null ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.bg }} /> : null}
      {locked ? (
        <View accessibilityViewIsModal style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          {forgot ? (
            <View style={{ maxWidth: 380, width: '100%' }}>
              <T v="title" center>{t('Forgot your PIN?')}</T>
              <T center style={{ marginTop: 10 }}>{t('Your PIN never leaves this device, so it can’t be recovered. Resetting deletes everything in Rah-e-Tazkiyah on this device and starts again.')}</T>
              <View style={{ height: 24 }} />
              <Button label={t('Delete everything and start again')} variant="danger" full onPress={reset} />
              <View style={{ height: 10 }} />
              <Button label={t('Back to PIN')} variant="secondary" full onPress={() => setForgot(false)} />
            </View>
          ) : (
            <>
              <Arch width={72} height={94} double><View style={{ marginBottom: 22 }}><Icon name="lock" size={22} color={c.goldInk} /></View></Arch>
              <T v="title" center style={{ marginTop: 18 }}>{t('Enter your PIN')}</T>
              <T center color={error ? c.danger : c.ink2} style={{ marginTop: 6, marginBottom: 22, minHeight: 22 }}>{error || t('What you write here is yours alone.')}</T>
              <PinDots length={pinLength} filled={pin.length} error={!!error} />
              <View style={{ height: 28 }} />
              <PinPad value={pin} onChange={enter} max={pinLength} disabled={checking} />
              <View style={{ height: 18 }} />
              {bio ? <Button label={t('Use Face ID or fingerprint')} variant="text" iconLeft="fingerprint" onPress={biometric} style={{ alignSelf: 'center' }} /> : null}
              <Button label={t('Forgot PIN?')} variant="text" onPress={() => setForgot(true)} style={{ alignSelf: 'center' }} />
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}

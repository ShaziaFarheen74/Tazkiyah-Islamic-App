import * as LocalAuthentication from 'expo-local-authentication';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { Arch } from './Arch';
import { Icon } from './Icon';
import { Button, T } from './ui';

/** "Lock with Face ID — asked each time you open Rah-e-Tazkiyah." Covers the app until unlocked. */
export function LockGate({ children }: { children: React.ReactNode }) {
  const lock = useStore(s => s.settings.lock && s.settings.onboarded);
  const { c } = useTheme();
  const enabled = lock && Platform.OS !== 'web';
  const [locked, setLocked] = useState(enabled);
  const busy = useRef(false);

  const unlock = useCallback(async () => {
    if (busy.current) return; busy.current = true;
    try {
      const canUse = (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
      if (!canUse) { setLocked(false); return; } // nothing enrolled on this phone — don't lock the person out
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Rah-e-Tazkiyah', cancelLabel: 'Cancel' });
      if (res.success) setLocked(false);
    } finally { busy.current = false; }
  }, []);

  // Turning the lock on or off in settings takes effect straight away.
  const [wasEnabled, setWasEnabled] = useState(enabled);
  if (enabled !== wasEnabled) { setWasEnabled(enabled); setLocked(enabled); }
  useEffect(() => { if (enabled) unlock(); }, [enabled, unlock]);
  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', st => { if (st === 'background') setLocked(true); else if (st === 'active') unlock(); });
    return () => sub.remove();
  }, [enabled, unlock]);

  return (
    <View style={{ flex: 1 }}>
      {children}
      {locked ? (
        <View accessibilityViewIsModal style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Arch width={84} height={110} double><View style={{ marginBottom: 26 }}><Icon name="lock" size={26} color={c.goldInk} /></View></Arch>
          <T v="title" center style={{ marginTop: 24 }}>Rah-e-Tazkiyah is locked</T>
          <T center style={{ marginTop: 8, marginBottom: 28 }}>What you write here is yours alone.</T>
          <Button label="Unlock" onPress={unlock} iconLeft="face" />
        </View>
      ) : null}
    </View>
  );
}

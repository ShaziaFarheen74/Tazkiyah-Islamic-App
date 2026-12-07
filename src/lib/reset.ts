import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { useStore } from '@/store/useStore';
import { forgetRecoveryPhrase } from './backup';
import { clearPin } from './pin';
import { wipeDevice } from './vault';

/** Removes everything this app keeps on this device and starts again from a clean state. */
export async function resetDevice(): Promise<void> {
  try {
    await forgetRecoveryPhrase();
    await clearPin();
    if (Platform.OS !== 'web') await Notifications.cancelAllScheduledNotificationsAsync();
    await wipeDevice();
  } catch { /* keep going: the in-memory reset below still clears everything */ }
  useStore.getState().resetAll();
}

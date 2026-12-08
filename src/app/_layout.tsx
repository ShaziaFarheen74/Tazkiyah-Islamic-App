import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { AppState, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastHost } from '@/components/Feedback';
import { LockGate } from '@/components/LockGate';
import { applyLanguage } from '@/i18n/apply';
import { getLang } from '@/i18n';
import { startAutoBackup } from '@/lib/backup';
import { syncNotifications } from '@/lib/notifications';
import { refreshPosted } from '@/lib/postedContent';
import { registerServiceWorker, setThemeColor } from '@/lib/pwa';
import { startUsage, track } from '@/lib/usage';
import { useStore } from '@/store/useStore';
import { fontAssets } from '@/theme/fonts';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Shell() {
  const { c, scheme } = useTheme();
  // The chosen language takes effect before anything renders; changing it re-mounts the screens.
  const lang = useStore(s => s.settings.lang);
  if (getLang() !== lang) applyLanguage(lang);
  // Web only: match the browser / installed-app title bar to the theme chosen in the app.
  useEffect(() => { setThemeColor(c.bg); }, [c.bg]);
  // Usage counts (only while the person allows it): which screen was opened.
  const pathname = usePathname();
  useEffect(() => { track('screen', pathname); }, [pathname]);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <View key={lang} style={{ flex: 1 }}>
        <LockGate>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'fade' }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
            <Stack.Screen name="session" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          </Stack>
        </LockGate>
      </View>
      <ToastHost />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts(fontAssets);
  const hydrated = useStore(s => s.hydrated);
  const settings = useStore(s => s.settings);
  const ready = fontsLoaded && hydrated;

  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  useEffect(() => { if (hydrated) { startAutoBackup(); startUsage(); } }, [hydrated]);
  // Web only: offline support for the installable web app. Does nothing on iOS and Android.
  useEffect(() => { registerServiceWorker(); }, []);
  // Duʿāʾs and ḥadīth the admin posted: on open, and again when the app comes back to the front.
  useEffect(() => {
    refreshPosted();
    const sub = AppState.addEventListener('change', st => { if (st === 'active') refreshPosted(); });
    return () => sub.remove();
  }, []);
  // Keep local reminders in step with settings.
  useEffect(() => {
    if (!hydrated || !settings.onboarded) return;
    syncNotifications(settings).catch(() => {});
  }, [hydrated, settings.onboarded, settings.remind, settings.weeklyRemind, settings.prayerRemind, settings.zikrRemind, settings.hidePreview, settings.reminderMinutes, settings.reminderPreset, settings.reminderDays, settings.location, settings.calcMethod, settings.madhab]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Shell />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

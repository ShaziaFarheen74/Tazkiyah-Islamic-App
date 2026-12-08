import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { PRAYERS } from '@/content/library';
import type { Settings } from '@/store/types';
import { t } from '../i18n';
import { addDays, todayKey } from './dates';
import { prayerTimesFor } from './prayerTimes';

const native = Platform.OS !== 'web';

if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (!native) return false;
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Rebuilds every scheduled local notification from settings. Called on launch and whenever a
 * reminder setting changes. Everything is local — there is no push server.
 * "One quiet reminder. Never more." — at most one reflection nudge per evening.
 */
export async function syncNotifications(s: Settings): Promise<void> {
  if (!native) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const perms = await Notifications.getPermissionsAsync();
  if (!perms.granted) return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', { name: t('Gentle reminders'), importance: Notifications.AndroidImportance.DEFAULT, sound: null });
  }
  const title = t('Rah-e-Tazkiyah');
  const quiet = (detail: string) => (s.hidePreview ? t('Time to reflect') : detail);
  const today = todayKey();

  if (s.remind) {
    if ((s.reminderPreset === 'maghrib' || s.reminderPreset === 'isha') && s.location) {
      // Follows the prayer each day, so we schedule dated notifications for the next 10 days.
      for (let i = 0; i < 10; i++) {
        const day = addDays(today, i);
        const times = prayerTimesFor(day, s); if (!times) break;
        const at: Date = new Date(times[s.reminderPreset as 'maghrib' | 'isha'].getTime() + 20 * 60000);
        const mondayFirst = (at.getDay() + 6) % 7;
        if (!s.reminderDays[mondayFirst] || at.getTime() <= Date.now()) continue;
        await Notifications.scheduleNotificationAsync({ content: { title, body: quiet(t('Sit with your day for a few minutes.')) }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'reminders' } });
      }
    } else {
      const hour = Math.floor(s.reminderMinutes / 60), minute = s.reminderMinutes % 60;
      for (let i = 0; i < 7; i++) {
        if (!s.reminderDays[i]) continue; // i: Monday-first
        const weekday = ((i + 1) % 7) + 1; // expo: 1 = Sunday
        await Notifications.scheduleNotificationAsync({ content: { title, body: quiet(t('Sit with your day for a few minutes.')) }, trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour, minute, channelId: 'reminders' } });
      }
    }
  }
  if (s.weeklyRemind) {
    await Notifications.scheduleNotificationAsync({ content: { title, body: quiet(t('Your weekly reflection is ready when you are.')) }, trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 7, hour: 20, minute: 30, channelId: 'reminders' } });
  }
  if (s.zikrRemind) {
    // Morning and evening adhkār — two fixed, quiet nudges.
    for (const [hour, minute, body] of [[6, 30, t('Morning adhkār (remembrance of Allah), when you have a moment.')], [17, 0, t('Evening adhkār (remembrance of Allah), when you have a moment.')]] as const) {
      await Notifications.scheduleNotificationAsync({ content: { title, body: quiet(body) }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'reminders' } });
    }
  }
  if (s.prayerRemind && s.location) {
    for (let i = 0; i < 7; i++) {
      const times = prayerTimesFor(addDays(today, i), s); if (!times) break;
      for (const p of PRAYERS) {
        if (times[p.id].getTime() <= Date.now()) continue;
        await Notifications.scheduleNotificationAsync({ content: { title, body: s.hidePreview ? t('A quiet nudge') : t('{prayer} has begun.', { prayer: t(p.name) }) }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: times[p.id], channelId: 'reminders' } });
      }
    }
  }
}

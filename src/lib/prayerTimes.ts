import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';
import * as Location from 'expo-location';
import type { PrayerId } from '@/content/types';
import type { Settings } from '@/store/types';
import { t } from '../i18n';
import { fromKey } from './dates';

export type DayTimes = Record<PrayerId, Date>;

/** Calculated entirely on-device (adhan). Location never leaves the phone. */
export function prayerTimesFor(day: string, s: Pick<Settings, 'location' | 'calcMethod' | 'madhab'>): DayTimes | null {
  if (!s.location) return null;
  const params = CalculationMethod[s.calcMethod]();
  params.madhab = s.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  const d = fromKey(day); d.setHours(12);
  const pt = new PrayerTimes(new Coordinates(s.location.lat, s.location.lng), d, params);
  return { fajr: pt.fajr, dhuhr: pt.dhuhr, asr: pt.asr, maghrib: pt.maghrib, isha: pt.isha };
}

export async function detectLocation(): Promise<{ lat: number; lng: number; label: string } | { error: string }> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) return { error: t('Location permission was not granted. You can still log prayers without times.') };
    const pos = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.LocationAccuracy.Low }));
    // Round to ~1km: plenty for prayer times, and we never store a precise position.
    const lat = Math.round(pos.coords.latitude * 100) / 100, lng = Math.round(pos.coords.longitude * 100) / 100;
    let label = `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
    try { const [g] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng }); if (g?.city || g?.region) label = [g.city ?? g.subregion, g.country].filter(Boolean).join(', '); } catch { /* label stays as coordinates */ }
    return { lat, lng, label };
  } catch (e: any) {
    return { error: e?.message ?? t('Could not determine your location.') };
  }
}

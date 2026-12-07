import { router } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import { Sheet, toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { PinCreate } from '@/components/PinCreate';
import { BackPill, Button, Card, Chip, Field, Gap, Group, IconBadge, ListRow, Notice, Row, Screen, T, Toggle } from '@/components/ui';
import { demoEnabled, loadDemo } from '@/content/demo';
import { AREAS } from '@/content/library';
import { AreaGrid, canEnableLock, lockLabel, presetLabel, ReminderEditor } from '@/features/onboarding/shared';
import { deleteRemoteAccount } from '@/lib/backup';
import { addDays, fmtHijri, fmtMinutes, fmtShort, fromKey, MONTHS, toHijri, weekStartKey } from '@/lib/dates';
import { exportPdf, exportText } from '@/lib/exporter';
import { ensureNotificationPermission } from '@/lib/notifications';
import { detectLocation } from '@/lib/prayerTimes';
import { clearPin, setPin } from '@/lib/pin';
import { promptInstall, useInstall } from '@/lib/pwa';
import { resetDevice } from '@/lib/reset';
import type { Settings, ThemePref } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { track } from '@/lib/usage';

type SheetId = null | 'name' | 'areas' | 'reminder' | 'location' | 'calc' | 'theme' | 'language' | 'export' | 'delete' | 'pin' | 'install';

const CALC: { id: Settings['calcMethod']; label: string; sub: string }[] = [
  { id: 'MuslimWorldLeague', label: 'Muslim World League', sub: 'Fajr 18° · ʿIshāʾ 17°' },
  { id: 'Egyptian', label: 'Egyptian General Authority', sub: 'Fajr 19.5° · ʿIshāʾ 17.5°' },
  { id: 'Karachi', label: 'University of Islamic Sciences, Karachi', sub: 'Fajr 18° · ʿIshāʾ 18°' },
  { id: 'UmmAlQura', label: 'Umm al-Qurā, Makkah', sub: 'Fajr 18.5° · ʿIshāʾ 90 min after Maghrib' },
  { id: 'Dubai', label: 'Dubai', sub: 'Fajr 18.2° · ʿIshāʾ 18.2°' },
  { id: 'MoonsightingCommittee', label: 'Moonsighting Committee', sub: 'Fajr 18° · ʿIshāʾ 18°, seasonally adjusted' },
  { id: 'NorthAmerica', label: 'ISNA, North America', sub: 'Fajr 15° · ʿIshāʾ 15°' },
  { id: 'Kuwait', label: 'Kuwait', sub: 'Fajr 18° · ʿIshāʾ 17.5°' },
  { id: 'Qatar', label: 'Qatar', sub: 'Fajr 18° · ʿIshāʾ 90 min after Maghrib' },
  { id: 'Singapore', label: 'Singapore · Malaysia · Indonesia', sub: 'Fajr 20° · ʿIshāʾ 18°' },
  { id: 'Turkey', label: 'Diyanet, Türkiye', sub: 'Fajr 18° · ʿIshāʾ 17°' },
];
const THEMES: { id: ThemePref; label: string; sub: string; icon: string }[] = [
  { id: 'system', label: 'Match my phone', sub: 'Follows your device setting', icon: 'contrast' },
  { id: 'light', label: 'Light', sub: 'Warm paper', icon: 'light_mode' },
  { id: 'dark', label: 'Dark', sub: 'Deep forest, for the evening', icon: 'dark_mode' },
];
const LANGS = ['English', 'العربية', 'اردو', 'Bahasa Melayu', 'Bahasa Indonesia', 'Türkçe', 'Français'];

function SectionLabel({ children }: { children: string }) {
  const { c } = useTheme();
  return <T v="overline" color={c.ink3} style={{ marginTop: 26, marginBottom: 10 }}>{children}</T>;
}
function RadioRow({ label, sub, on, onPress, disabled, icon, last }: { label: string; sub?: string; on: boolean; onPress?: () => void; disabled?: boolean; icon?: string; last?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={disabled ? undefined : onPress} accessibilityRole="radio" accessibilityLabel={sub ? `${label}. ${sub}` : label} accessibilityState={{ selected: on, disabled: !!disabled }}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingVertical: 10, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line, opacity: disabled ? 0.5 : pressed ? 0.7 : 1 })}>
      {icon ? <Icon name={icon} size={20} color={c.forest} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansMedium, fontSize: 15, color: c.ink }}>{label}</Text>
        {sub ? <T v="caption" color={c.ink3} style={{ marginTop: 1 }}>{sub}</T> : null}
      </View>
      {on ? <Icon name="check" size={20} color={c.forest} /> : null}
    </Pressable>
  );
}

export default function Profile() {
  const { c } = useTheme();
  const s = useStore(st => st.settings);
  const setSettings = useStore(st => st.setSettings);
  const [sheet, setSheet] = useState<SheetId>(null);
  const [nameDraft, setNameDraft] = useState('');
  const [delText, setDelText] = useState('');
  const [busy, setBusy] = useState<'' | 'locate' | 'delete' | 'export' | 'pin'>('');
  const close = () => setSheet(null);
  const install = useInstall();
  // Where the browser offers its own install dialog, use it; otherwise show the steps.
  const onInstall = async () => {
    if (install !== 'prompt') { setSheet('install'); return; }
    if (await promptInstall()) toast('Rah-e-Tazkiyah is installed');
  };

  const since = fromKey(s.since);
  const ws = weekStartKey();
  const areaLabels = s.areas.map(id => AREAS.find(a => a.id === id)?.label).filter(Boolean).join(', ');
  const calc = CALC.find(m => m.id === s.calcMethod);
  const hijri = fmtHijri(toHijri(new Date(), s.hijriOffset));

  /** Reminder switches only turn on once the phone allows notifications. */
  const setReminder = async (key: 'remind' | 'weeklyRemind' | 'prayerRemind', v: boolean) => {
    if (!v) { setSettings({ [key]: false }); return; }
    if (key === 'prayerRemind' && !s.location) { toast('Set your location first, so prayer times can be calculated'); setSheet('location'); return; }
    if (Platform.OS === 'web') { toast('Reminders arrive in the phone app'); return; }
    if (!(await ensureNotificationPermission())) { toast('Allow notifications for Rah-e-Tazkiyah in your phone’s settings'); return; }
    setSettings({ [key]: true });
  };
  const locate = async () => {
    setBusy('locate');
    const res = await detectLocation();
    setBusy('');
    if ('error' in res) { toast(res.error); return; }
    setSettings({ location: res });
    toast(`Prayer times set for ${res.label}`);
    setSheet(null);
  };
  const runExport = async (kind: 'pdf' | 'text') => {
    setBusy('export');
    track('journal_exported');
    try { await (kind === 'pdf' ? exportPdf() : exportText()); setSheet(null); }
    catch { toast('The export couldn’t be created. Please try again.'); }
    setBusy('');
  };
  const savePin = async (pin: string, length: number) => {
    setBusy('pin');
    try { await setPin(pin); setSettings({ pinSet: true, pinLength: length }); toast(s.pinSet ? 'Your PIN has been changed' : 'PIN set · asked each time you open the app'); setSheet(null); }
    catch { toast('The PIN couldn’t be saved. Please try again.'); }
    setBusy('');
  };
  const removePin = async () => {
    await clearPin();
    setSettings({ pinSet: false, lock: false });
    toast('PIN removed'); setSheet(null);
  };
  const deleteEverything = async () => {
    setBusy('delete');
    // Older versions offered an online backup; remove it too when this device is still signed in to one.
    const res = await deleteRemoteAccount({ deviceOnly: false });
    if (!res.ok && !('needsSignIn' in res)) { setBusy(''); toast('We couldn’t reach the server to delete your old backup. Nothing was removed — try again when you’re online.'); return; }
    await resetDevice();
    setBusy(''); setSheet(null); setDelText('');
    router.replace('/onboarding');
    toast('Everything has been deleted');
  };

  return (
    <Screen>
      <BackPill label="Home" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Gap h={20} />
      <Pressable onPress={() => { setNameDraft(s.name); setSheet('name'); }} accessibilityRole="button" accessibilityLabel={`${s.name || 'Add your name'}. Edit name`} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 60 }}>
        <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: c.sageTint, alignItems: 'center', justifyContent: 'center' }}>
          {s.name.trim() ? <Text style={{ fontFamily: fonts.serif, fontSize: 28, color: c.forest }}>{s.name.trim()[0].toUpperCase()}</Text> : <Icon name="face" size={26} color={c.forest} />}
        </View>
        <View style={{ flex: 1 }}>
          <Row gap={8}><T v="title" style={{ fontSize: 28, lineHeight: 34, flexShrink: 1 }} numberOfLines={1}>{s.name.trim() || 'Add your name'}</T><Icon name="edit" size={16} color={c.ink3} /></Row>
          <T v="caption" style={{ marginTop: 2 }}>Reflecting since {MONTHS[since.getMonth()]} {since.getFullYear()}</T>
        </View>
      </Pressable>

      <SectionLabel>Your reflection</SectionLabel>
      <Group>
        <ListRow icon="auto_stories" title="Weekly reflection" sub={`${fmtShort(ws)} – ${fmtShort(addDays(ws, 6))}`} onPress={() => router.push('/reflect?section=weekly')} />
        <ListRow icon="spa" title="Growth areas" sub={areaLabels || 'Choose what you’d like to grow in'} onPress={() => setSheet('areas')} last />
      </Group>

      <SectionLabel>Reminders</SectionLabel>
      <Group>
        <ListRow icon="notifications" title="Evening reminder" sub="One gentle nudge, never more" right={<Toggle value={s.remind} a11y="Evening reminder" onChange={v => setReminder('remind', v)} />} />
        <ListRow icon="schedule" title="Reminder time" sub={`${fmtMinutes(s.reminderMinutes)} · ${presetLabel(s.reminderPreset).toLowerCase()}`} onPress={() => setSheet('reminder')} />
        <ListRow icon="event_repeat" title="Weekly reflection" sub="Saturdays, after ʿIshāʾ (night prayer)" right={<Toggle value={s.weeklyRemind} a11y="Weekly reflection reminder" onChange={v => setReminder('weeklyRemind', v)} />} />
        <ListRow icon="alarm" title="Gentle prayer reminders" sub={s.location ? 'A quiet nudge at the start of each time' : 'Needs your location for prayer times'} right={<Toggle value={s.prayerRemind && !!s.location} a11y="Gentle prayer reminders" onChange={v => setReminder('prayerRemind', v)} />} last />
      </Group>

      <SectionLabel>Prayer times</SectionLabel>
      <Group>
        <ListRow icon="home_work" title="Location" sub={s.location ? s.location.label : 'Not set — you can still log prayers without times'} onPress={() => setSheet('location')} />
        <ListRow icon="schedule" title="Calculation" sub={`${calc?.label ?? ''} · ʿAṣr: ${s.madhab === 'hanafi' ? 'Ḥanafī' : 'Shāfiʿī, Mālikī, Ḥanbalī'}`} onPress={() => setSheet('calc')} />
        <ListRow icon="calendar_month" title="Hijri date" sub={`Today is ${hijri}${s.hijriOffset ? ` · adjusted ${s.hijriOffset > 0 ? '+' : '−'}${Math.abs(s.hijriOffset)}` : ''}`} last
          right={
            <Row gap={8}>
              <StepBtn icon="remove" a11y="Hijri date one day earlier" disabled={s.hijriOffset <= -2} onPress={() => setSettings({ hijriOffset: Math.max(-2, s.hijriOffset - 1) })} />
              <StepBtn icon="add" a11y="Hijri date one day later" disabled={s.hijriOffset >= 2} onPress={() => setSettings({ hijriOffset: Math.min(2, s.hijriOffset + 1) })} />
            </Row>} />
      </Group>

      <SectionLabel>Privacy</SectionLabel>
      <Group>
        <ListRow icon="dialpad" title={s.pinSet ? 'Change PIN' : 'Set a PIN'} sub={s.pinSet ? `${s.pinLength} digits · asked each time you open the app` : 'Keep the app closed to anyone else on this phone'} onPress={() => setSheet('pin')} />
        {s.pinSet && Platform.OS !== 'web' ? <ListRow icon="face" title={lockLabel} sub="A quicker way in. Your PIN still works." right={<Toggle value={s.lock} a11y={lockLabel} onChange={async v => { if (!v) setSettings({ lock: false }); else if (await canEnableLock()) setSettings({ lock: true }); }} />} /> : null}
        <ListRow icon="notifications_off" title="Hide text in notifications" sub="Reminders show only “Time to reflect”" right={<Toggle value={s.hidePreview} a11y="Hide text in notifications" onChange={v => setSettings({ hidePreview: v })} />} />
        <ListRow icon="insights" title="Help improve the app" sub="Shares your name, city and which screens you open. Never what you write." right={<Toggle value={s.shareUsage} a11y="Help improve the app by sharing usage" onChange={v => setSettings({ shareUsage: v })} />} last />
      </Group>

      <SectionLabel>How your data is treated</SectionLabel>
      <Card pad={16}>
        <Row gap={10}><Icon name="lock" size={18} color={c.forest} filled /><T v="label">Sensitive reflections</T></Row>
        <T v="caption" style={{ marginTop: 6 }}>Muhasaba (self-reflection) answers, journal, Between Me & Allah, duʿāʾs (personal prayers), Rights notes. Kept on this device, encrypted, and hidden from notifications. Nothing you write leaves your phone unless you choose entries to share with the optional assistant.</T>
      </Card>
      <Gap h={10} />
      <Card pad={16}>
        <Row gap={10}><Icon name="checklist" size={18} color={c.forest} /><T v="label">Habit records</T></Row>
        <T v="caption" style={{ marginTop: 6 }}>Salah (namaz), Qur’an pages, adhkār (remembrance) ticks, good deeds. Private and encrypted at rest, never shared or compared with anyone.</T>
      </Card>
      <Gap h={10} />
      <Card pad={16}>
        <Row gap={10}><Icon name="insights" size={18} color={c.forest} /><T v="label">Usage counts</T></Row>
        <T v="caption" style={{ marginTop: 6 }}>{s.shareUsage ? 'On. ' : 'Off. '}When on, the app’s maker sees your name, your city and country, your phone type, and which screens and features you open, with the time. Never your reflections, notes or duʿāʾs.</T>
      </Card>
      <Gap h={10} />
      <Group>
        <ListRow icon="auto_awesome" title="Online reflection assistant" sub={`Optional · off unless you turn it on · ${s.aiOn ? 'on' : 'off'}`} onPress={() => router.push('/assistant')} last />
      </Group>

      <SectionLabel>Appearance & language</SectionLabel>
      <Group>
        <ListRow icon="contrast" title="Theme" sub={THEMES.find(t => t.id === s.theme)?.label} onPress={() => setSheet('theme')} />
        <ListRow icon="translate" title="Language" sub={s.lang} onPress={() => setSheet('language')} last />
      </Group>

      {install === 'prompt' || install === 'ios' || install === 'manual' ? (
        <>
          <SectionLabel>Install</SectionLabel>
          <Group>
            <ListRow icon="install_mobile" title="Install Rah-e-Tazkiyah" sub="Add it to your home screen · opens without a connection" onPress={onInstall} last />
          </Group>
        </>
      ) : null}

      <SectionLabel>Your data</SectionLabel>
      <Group>
        <ListRow icon="download" title="Export your journal" sub="PDF or plain text, for you to keep" onPress={() => setSheet('export')} />
        {demoEnabled ? <ListRow icon="science" title="Load sample data" sub="Development only · replaces what’s on this device" onPress={() => { loadDemo(); toast('Sample data loaded'); }} /> : null}
        <ListRow icon="delete_forever" title="Delete account and data" danger onPress={() => { setDelText(''); setSheet('delete'); }} last />
      </Group>

      <Gap h={28} />
      <T v="writing" italic center color={c.ink2}>Reflect sincerely. Remember Allah. Fulfil your responsibilities. Keep growing.</T>
      <T v="caption" center color={c.ink3} style={{ marginTop: 12 }}>Rah-e-Tazkiyah · No public profiles · No ads · No comparison</T>
      <T v="caption" center color={c.ink3} style={{ marginTop: 4, fontFamily: fonts.serifItalic, fontSize: 13 }}>Developed with care by Shazia Farheen · Remember me in your duʿāʾ (prayers)</T>
      <Button label="Replay onboarding" variant="text" small style={{ alignSelf: 'center', marginTop: 6 }} onPress={() => { setSettings({ onboarded: false }); router.replace('/onboarding'); }} />

      {/* ------------------------------- Sheets ------------------------------- */}
      <Sheet visible={sheet === 'install'} onClose={close}>
        <T v="section">Install Rah-e-Tazkiyah</T>
        <T style={{ marginTop: 6 }}>It opens from your home screen like any other app, and works without a connection.</T>
        <Gap h={14} />
        {install === 'ios' ? (
          <View style={{ gap: 8 }}>
            <T color={c.ink}>1. Open this page in Safari.</T>
            <T color={c.ink}>2. Tap the Share button.</T>
            <T color={c.ink}>3. Choose “Add to Home Screen”.</T>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            <T color={c.ink}>On a phone: open your browser’s menu and choose “Install app” or “Add to Home screen”.</T>
            <T color={c.ink}>On a computer: look for the install icon at the end of the address bar.</T>
          </View>
        )}
        <Gap h={14} />
        <Notice icon="lock" tone="card">What you write is kept in this browser, on this device. Clearing the browser’s site data would remove it.</Notice>
        <Gap h={16} />
        <Button label="Done" full variant="secondary" onPress={close} />
      </Sheet>

      <Sheet visible={sheet === 'name'} onClose={close}>
        <T v="section">What should we call you?</T>
        <T style={{ marginTop: 6, marginBottom: 14 }}>Shown on your profile and used to greet you.</T>
        <Field value={nameDraft} onChangeText={setNameDraft} serif={false} placeholder="Your name" autoCapitalize="words" maxLength={24} accessibilityLabel="Your name" autoFocus />
        <Gap h={16} />
        <Button label="Save" full disabled={nameDraft.trim().length < 2} onPress={() => { setSettings({ name: nameDraft.trim() }); close(); }} />
      </Sheet>

      <Sheet visible={sheet === 'areas'} onClose={close}>
        <T v="section">What would you like to grow in?</T>
        <T style={{ marginTop: 6, marginBottom: 16 }}>Choose a few. They shape your suggestions and weekly reflection.</T>
        <AreaGrid value={s.areas} onChange={areas => { if (areas.length) setSettings({ areas }); else toast('Keep at least one growth area'); }} />
        <Gap h={18} />
        <Button label="Done" full onPress={close} />
      </Sheet>

      <Sheet visible={sheet === 'reminder'} onClose={close}>
        <T v="section">When would you like to reflect?</T>
        <T style={{ marginTop: 6, marginBottom: 16 }}>Most people find the quiet after the last prayer works best.</T>
        <ReminderEditor value={s} onChange={v => setSettings({ reminderPreset: v.reminderPreset, reminderMinutes: v.reminderMinutes, reminderDays: v.reminderDays })} />
        <Gap h={18} />
        <Button label="Done" full onPress={close} />
      </Sheet>

      <Sheet visible={sheet === 'location'} onClose={close}>
        <IconBadge name="home_work" size={48} />
        <T v="section" style={{ marginTop: 14 }}>Location for prayer times</T>
        <T style={{ marginTop: 6 }}>Times are calculated on this device. Your position is rounded to about a kilometre and never leaves your phone.</T>
        {s.location ? <T v="label" style={{ marginTop: 14 }}>{s.location.label}</T> : null}
        <Gap h={18} />
        <Button label={busy === 'locate' ? 'Finding you…' : s.location ? 'Update my location' : 'Use my location'} iconLeft="home_work" full disabled={busy === 'locate'} onPress={locate} />
        {s.location ? <><Gap h={8} /><Button label="Remove location" variant="text" full onPress={() => { setSettings({ location: null, prayerRemind: false }); close(); toast('Location removed'); }} /></> : null}
      </Sheet>

      <Sheet visible={sheet === 'calc'} onClose={close}>
        <T v="section">Prayer time calculation</T>
        <T style={{ marginTop: 6, marginBottom: 12 }}>Choose the method your local masjid follows. If you’re unsure, ask them — times can differ by a few minutes.</T>
        <T v="overline" color={c.ink3} style={{ marginBottom: 8 }}>ʿAṣr (afternoon prayer) time</T>
        <Row gap={8} wrap>
          <Chip label="Shāfiʿī · Mālikī · Ḥanbalī" selected={s.madhab === 'shafi'} onPress={() => setSettings({ madhab: 'shafi' })} />
          <Chip label="Ḥanafī" selected={s.madhab === 'hanafi'} onPress={() => setSettings({ madhab: 'hanafi' })} />
        </Row>
        <T v="overline" color={c.ink3} style={{ marginTop: 20, marginBottom: 2 }}>Method</T>
        {CALC.map((m, i) => <RadioRow key={m.id} label={m.label} sub={m.sub} on={s.calcMethod === m.id} onPress={() => setSettings({ calcMethod: m.id })} last={i === CALC.length - 1} />)}
        <Gap h={14} />
        <Button label="Done" full onPress={close} />
      </Sheet>

      <Sheet visible={sheet === 'theme'} onClose={close}>
        <T v="section">Theme</T>
        <Gap h={6} />
        {THEMES.map((t, i) => <RadioRow key={t.id} icon={t.icon} label={t.label} sub={t.sub} on={s.theme === t.id} onPress={() => setSettings({ theme: t.id })} last={i === THEMES.length - 1} />)}
        <Gap h={14} />
        <Button label="Done" full onPress={close} />
      </Sheet>

      <Sheet visible={sheet === 'language'} onClose={close}>
        <T v="section">Language</T>
        <T style={{ marginTop: 6, marginBottom: 6 }}>More languages are being translated and reviewed with care.</T>
        {LANGS.map((l, i) => <RadioRow key={l} label={l} sub={l === 'English' ? undefined : 'Coming soon'} on={s.lang === l} disabled={l !== 'English'} onPress={() => setSettings({ lang: l })} last={i === LANGS.length - 1} />)}
        <Gap h={14} />
        <Button label="Done" full onPress={close} />
      </Sheet>

      <Sheet visible={sheet === 'export'} onClose={close}>
        <T v="section">Export your journal</T>
        <T style={{ marginTop: 6, marginBottom: 14 }}>A copy of every entry, note and intention. It is created on your device and sent nowhere else.</T>
        <Group>
          <ListRow icon="picture_as_pdf" title="PDF" sub="Beautifully formatted, ready to print" onPress={busy ? undefined : () => runExport('pdf')} />
          <ListRow icon="description" title="Plain text" sub="Simple and portable" onPress={busy ? undefined : () => runExport('text')} last />
        </Group>
        {busy === 'export' ? <Row gap={8} justify="center" style={{ marginTop: 14 }}><ActivityIndicator size="small" color={c.forest} /><T v="caption">Preparing your journal…</T></Row> : null}
        <Gap h={12} />
        <Button label="Cancel" variant="secondary" full onPress={close} />
      </Sheet>

      <Sheet visible={sheet === 'delete'} onClose={busy === 'delete' ? () => {} : close}>
        <IconBadge name="delete_forever" size={44} tone="danger" />
        <T v="section" style={{ marginTop: 14 }}>Delete account and all data</T>
        <T style={{ marginTop: 6, marginBottom: 14 }}>This permanently removes your name, PIN, every reflection, note and intention from this device. You may want to export your journal first.</T>
        <Field value={delText} onChangeText={setDelText} serif={false} placeholder="Type DELETE to confirm" autoCapitalize="characters" autoCorrect={false} accessibilityLabel="Type DELETE to confirm" />
        <Gap h={12} />
        <Button label={busy === 'delete' ? 'Deleting…' : 'Delete everything'} variant="danger" full disabled={delText.trim() !== 'DELETE' || busy === 'delete'} onPress={deleteEverything} />
        <Gap h={8} />
        <Button label="Cancel" variant="secondary" full disabled={busy === 'delete'} onPress={close} />
      </Sheet>

      <Sheet visible={sheet === 'pin'} onClose={busy === 'pin' ? () => {} : close}>
        <T v="section">{s.pinSet ? 'Change your PIN' : 'Set a PIN'}</T>
        <T style={{ marginTop: 6, marginBottom: 18 }}>Your PIN never leaves this phone, so it can’t be recovered. If you forget it, you can reset the app and start again.</T>
        {sheet === 'pin' ? <PinCreate onDone={savePin} /> : null}
        {s.pinSet ? <><Gap h={6} /><Button label="Remove PIN" variant="text" full onPress={removePin} /></> : null}
        <Gap h={6} />
        <Button label="Cancel" variant="secondary" full disabled={busy === 'pin'} onPress={close} />
      </Sheet>
    </Screen>
  );
}

function StepBtn({ icon, a11y, onPress, disabled }: { icon: string; a11y: string; onPress: () => void; disabled?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={disabled ? undefined : onPress} accessibilityRole="button" accessibilityLabel={a11y} accessibilityState={{ disabled: !!disabled }} hitSlop={6}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: c.line2, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : pressed ? 0.6 : 1 })}>
      <Icon name={icon} size={18} />
    </Pressable>
  );
}

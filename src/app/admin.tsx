import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { Sheet, toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { BackPill, Button, Card, Chip, Field, Gap, IconBadge, Notice, ProgressBar, Row, Screen, T } from '@/components/ui';
import { PostedDuasAdmin, PostedHadithAdmin } from '@/features/admin/ContentAdmin';
import { adminDigits, adminPhoneFromEmail, changePassword, isAnonymous, signInAdmin, signOut, useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

/**
 * The app owner's dashboard: who uses Rah-e-Tazkiyah, from where, when, and which parts.
 * Sign-in is by phone number and password; only accounts on the private admin list see any data (checked in the database).
 * It shows usage counts only — nothing anyone wrote is ever sent, so it can't appear here.
 */

type Person = { install_id: string; name: string | null; city: string | null; region: string | null; country: string | null; device: string | null; platform: string | null; app_version: string | null; first_seen: string; last_seen: string; events: number };
type Overview = {
  generated_at: string;
  days: number;
  totals: { people: number; active_today: number; active_7d: number; new_7d: number };
  events: number;
  countries: { country: string; people: number }[];
  cities: { city: string; country: string; people: number }[];
  devices: { device: string; people: number }[];
  daily: { day: string; people: number; events: number }[];
  screens: { screen: string; views: number; people: number }[];
  actions: { name: string; times: number; people: number }[];
  people: Person[];
};
type PersonEvent = { name: string; screen: string | null; at: string; city: string | null; country: string | null };

const ACTIONS: Record<string, string> = {
  onboarding_completed: 'Finished setting up',
  reflection_completed: 'Completed an evening reflection',
  note_saved: 'Saved a journal note',
  weekly_saved: 'Saved a weekly reflection',
  quran_logged: 'Logged Qur’an reading',
  salah_logged: 'Logged a prayer',
  dhikr_counted: 'Used a dhikr counter',
  adhkar_counted: 'Ticked morning / evening adhkār',
  voice_typing_used: 'Used voice typing',
  help_me_begin_opened: 'Opened “Help me begin”',
  assistant_used: 'Used the online assistant',
  journal_exported: 'Exported their journal',
  theme_changed: 'Switched light / dark mode',
};
const SCREENS: Record<string, string> = {
  '/': 'Home', '/ibadah': 'ʿIbādah', '/reflect': 'Reflect', '/grow': 'Grow', '/journey': 'My Journey', '/profile': 'Profile',
  '/session': 'Evening reflection', '/assistant': 'Assistant', '/onboarding': 'Onboarding', '/admin': 'Admin',
};
const screenLabel = (p: string) => SCREENS[p] ?? p;
const actionLabel = (n: string) => ACTIONS[n] ?? n.replace(/_/g, ' ');

let regionNames: Intl.DisplayNames | null = null;
try { regionNames = new Intl.DisplayNames(['en'], { type: 'region' }); } catch { regionNames = null; }
const countryName = (code: string | null) => {
  if (!code) return 'Unknown';
  try { return regionNames?.of(code) ?? code; } catch { return code; }
};
const place = (p: { city?: string | null; country?: string | null }) => [p.city, p.country ? countryName(p.country) : null].filter(Boolean).join(', ') || 'Unknown place';

function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 90) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export default function Admin() {
  const { c } = useTheme();
  const session = useAuth(s => s.session);
  const ready = useAuth(s => s.ready);
  const signedIn = !!session && !isAnonymous(session);
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Overview | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'denied' | 'error'>('idle');
  const [person, setPerson] = useState<Person | null>(null);
  const [personEvents, setPersonEvents] = useState<PersonEvent[] | null>(null);
  const [query, setQuery] = useState('');
  const [pwOpen, setPwOpen] = useState(false);
  const [tab, setTab] = useState<'usage' | 'duas' | 'hadith'>('usage');

  const load = useCallback(async () => {
    if (!supabase) return;
    setState('loading');
    const { data: d, error } = await supabase.rpc('admin_overview', { p_days: days });
    if (error) { setState(error.code === '42501' || /forbidden/i.test(error.message) ? 'denied' : 'error'); return; }
    setData(d as Overview); setState('idle');
  }, [days]);

  useEffect(() => {
    if (!signedIn) return;
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [signedIn, load]);

  const openPerson = async (p: Person) => {
    setPerson(p); setPersonEvents(null);
    const { data: d, error } = await supabase!.rpc('admin_person', { p_install: p.install_id });
    if (error) { toast('Couldn’t load their activity'); return; }
    setPersonEvents(((d as { events: PersonEvent[] }).events) ?? []);
  };
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!supabase) {
    return <Screen><BackPill label="Back" onPress={leave} /><Gap h={20} /><Notice>The dashboard needs the online service, which isn’t set up in this build.</Notice></Screen>;
  }
  if (!ready) return <Screen><Gap h={60} /><ActivityIndicator color={c.forest} /></Screen>;
  if (!signedIn) return <SignIn onBack={leave} />;

  const people = (data?.people ?? []).filter(p => {
    const q = query.trim().toLowerCase();
    return !q || [p.name, p.city, p.country && countryName(p.country), p.device].some(v => v?.toLowerCase().includes(q));
  });

  return (
    <Screen>
      <Row justify="space-between">
        <BackPill label="Back" onPress={leave} />
        <Row gap={4}>
          <Button label="Change password" variant="text" small onPress={() => setPwOpen(true)} />
          <Button label="Sign out" variant="text" small onPress={async () => { await signOut(); setData(null); }} />
        </Row>
      </Row>
      <Gap h={16} />
      <T v="overline">Rah-e-Tazkiyah · Admin</T>
      <Gap h={10} />
      <Row gap={8} wrap>
        <Chip icon="insights" label="Usage" selected={tab === 'usage'} onPress={() => setTab('usage')} />
        <Chip icon="menu_book" label="Duʿāʾs & durūd" selected={tab === 'duas'} onPress={() => setTab('duas')} />
        <Chip icon="format_quote" label="Daily ḥadīth" selected={tab === 'hadith'} onPress={() => setTab('hadith')} />
      </Row>
      <Gap h={16} />

      {tab === 'duas' ? (
        <>
          <T v="title">Post duʿāʾs and durūd</T>
          <PostedDuasAdmin />
        </>
      ) : tab === 'hadith' ? (
        <>
          <T v="title">Today’s ḥadīth</T>
          <PostedHadithAdmin />
        </>
      ) : (<>
      <T v="title">Who is using the app</T>
      <T v="caption" style={{ marginTop: 4 }}>Signed in as {adminPhoneFromEmail(session?.user.email)}. Usage counts only: nobody’s reflections are ever sent.</T>
      <Gap h={14} />
      <Row gap={8} wrap>
        {[7, 30, 90].map(d => <Chip key={d} small label={`Last ${d} days`} selected={days === d} onPress={() => setDays(d)} />)}
        <Chip small icon="refresh" label={state === 'loading' ? 'Loading…' : 'Refresh'} onPress={load} />
      </Row>

      {state === 'denied' ? (
        <>
          <Gap h={20} />
          <Notice icon="block">This account isn’t on the admin list, so no data is shown. Sign out and use the admin number.</Notice>
        </>
      ) : state === 'error' && !data ? (
        <>
          <Gap h={20} />
          <Notice>The dashboard couldn’t load. Check your connection and tap Refresh.</Notice>
        </>
      ) : !data ? (
        <><Gap h={40} /><ActivityIndicator color={c.forest} /></>
      ) : (
        <>
          <Gap h={18} />
          <Tiles items={[
            { label: 'People', value: data.totals.people, sub: 'since launch' },
            { label: 'Active today', value: data.totals.active_today, sub: 'UTC day' },
            { label: 'Active this week', value: data.totals.active_7d, sub: 'last 7 days' },
            { label: 'New this week', value: data.totals.new_7d, sub: 'first opened' },
          ]} />

          <Section title="Daily activity" sub={`People who opened the app each day · last ${data.days} days`}>
            <Daily rows={data.daily} days={data.days} now={data.generated_at} />
            <T v="caption" color={c.ink3} style={{ marginTop: 8 }}>{data.events.toLocaleString()} screens and actions in this period</T>
          </Section>

          <Section title="Where they are" sub="People by country and city · from the connection, approximate">
            <T v="overline" color={c.ink3} style={{ marginBottom: 8 }}>Countries</T>
            <Bars rows={data.countries.map(r => ({ label: countryName(r.country || null), value: r.people }))} unit="people" />
            <Gap h={18} />
            <T v="overline" color={c.ink3} style={{ marginBottom: 8 }}>Cities</T>
            <Bars rows={data.cities.map(r => ({ label: place({ city: r.city || null, country: r.country || null }), value: r.people }))} unit="people" />
          </Section>

          <Section title="Devices">
            <Bars rows={data.devices.map(r => ({ label: r.device || 'Unknown', value: r.people }))} unit="people" />
          </Section>

          <Section title="Most opened screens" sub={`Last ${data.days} days`}>
            <Bars rows={data.screens.map(r => ({ label: screenLabel(r.screen), value: r.views, note: `${r.people} ${r.people === 1 ? 'person' : 'people'}` }))} unit="views" />
          </Section>

          <Section title="What they do" sub={`Last ${data.days} days · repeated taps within a minute count once`}>
            <Bars rows={data.actions.map(r => ({ label: actionLabel(r.name), value: r.times, note: `${r.people} ${r.people === 1 ? 'person' : 'people'}` }))} unit="times" />
          </Section>

          <Section title="People" sub="Most recent first · tap someone to see their activity">
            <Field value={query} onChangeText={setQuery} serif={false} placeholder="Search by name, city, country or device" accessibilityLabel="Search people" />
            <Gap h={10} />
            {people.length ? (
              <View style={{ borderTopWidth: 1, borderTopColor: c.line }}>
                {people.map(p => (
                  <Pressable key={p.install_id} onPress={() => openPerson(p)} accessibilityRole="button" accessibilityLabel={`${p.name || 'No name'}, ${place(p)}, last seen ${ago(p.last_seen)}`}
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.line, opacity: pressed ? 0.7 : 1 })}>
                    <Avatar name={p.name} />
                    <View style={{ flex: 1 }}>
                      <T v="label" numberOfLines={1}>{p.name || 'No name'}</T>
                      <T v="caption" numberOfLines={1}>{place(p)} · {p.device || p.platform || 'Unknown device'}</T>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <T v="caption" color={c.ink}>{ago(p.last_seen)}</T>
                      <T v="caption" color={c.ink3}>{p.events} events</T>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : <T v="caption">{data.people.length ? 'No one matches that search.' : 'No one has used the app with sharing on yet.'}</T>}
          </Section>
        </>
      )}
      </>)}

      <Sheet visible={pwOpen} onClose={() => setPwOpen(false)}>
        {pwOpen ? <ChangePassword onDone={() => setPwOpen(false)} /> : null}
      </Sheet>

      <Sheet visible={!!person} onClose={() => setPerson(null)}>
        {person ? (
          <View>
            <Row gap={12}>
              <Avatar name={person.name} size={48} />
              <View style={{ flex: 1 }}>
                <T v="section">{person.name || 'No name'}</T>
                <T v="caption">{place(person)}{person.region ? ` · ${person.region}` : ''}</T>
              </View>
            </Row>
            <Card tone="quiet" pad={14} style={{ marginTop: 14 }}>
              <T v="caption" color={c.ink}>First opened {when(person.first_seen)} · last seen {ago(person.last_seen)}</T>
              <T v="caption" style={{ marginTop: 2 }}>{person.device || 'Unknown device'} · {person.platform}{person.app_version ? ` · version ${person.app_version}` : ''} · {person.events} events</T>
            </Card>
            <T v="overline" color={c.ink3} style={{ marginTop: 16, marginBottom: 6 }}>Recent activity</T>
            {!personEvents ? <ActivityIndicator color={c.forest} /> : personEvents.length ? personEvents.map((e, i) => (
              <Row key={i} gap={10} style={{ paddingVertical: 8, borderBottomWidth: i === personEvents.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
                <Icon name={e.name === 'screen' ? 'description' : 'check_circle'} size={16} color={c.forest} />
                <T color={c.ink} style={{ flex: 1 }} numberOfLines={1}>{e.name === 'screen' ? `Opened ${screenLabel(e.screen ?? '')}` : actionLabel(e.name)}</T>
                <T v="caption" color={c.ink3}>{when(e.at)}</T>
              </Row>
            )) : <T v="caption">No activity recorded.</T>}
            <Gap h={14} />
            <Button label="Close" variant="secondary" full onPress={() => setPerson(null)} />
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}

function SignIn({ onBack }: { onBack: () => void }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ok = adminDigits(phone).length >= 10 && password.length >= 6;
  const submit = async () => {
    if (!ok || busy) return;
    setBusy(true); setError('');
    const r = await signInAdmin(phone, password);
    setBusy(false);
    if (!r.ok) setError(r.error);
  };
  return (
    <Screen>
      <BackPill label="Back" onPress={onBack} />
      <Gap h={24} />
      <IconBadge name="insights" size={52} />
      <T v="title" style={{ marginTop: 16 }}>Admin dashboard</T>
      <T style={{ marginTop: 8 }}>For the app’s maker. Sign in with your admin number and password.</T>
      <Gap h={20} />
      <Field value={phone} onChangeText={setPhone} serif={false} placeholder="Phone number" keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" accessibilityLabel="Admin phone number" />
      <Gap h={10} />
      <Field value={password} onChangeText={setPassword} serif={false} placeholder="Password" secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" accessibilityLabel="Password" onSubmitEditing={submit} />
      <Gap h={14} />
      <Button label={busy ? 'Signing in…' : 'Sign in'} full disabled={!ok || busy} onPress={submit} />
      {error ? <><Gap h={12} /><Notice icon="info">{error}</Notice></> : null}
    </Screen>
  );
}

function ChangePassword({ onDone }: { onDone: () => void }) {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const strong = a.length >= 8;
  const save = async () => {
    if (!strong || a !== b) { setError(!strong ? 'Use at least 8 characters.' : 'The two passwords don’t match.'); return; }
    setBusy(true); setError('');
    const r = await changePassword(a);
    setBusy(false);
    if (!r.ok) { setError(r.error); return; }
    toast('Password changed');
    onDone();
  };
  return (
    <View>
      <T v="section">Change password</T>
      <T style={{ marginTop: 6, marginBottom: 14 }}>Use something only you know, at least 8 characters.</T>
      <Field value={a} onChangeText={setA} serif={false} placeholder="New password" secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" accessibilityLabel="New password" />
      <Gap h={10} />
      <Field value={b} onChangeText={setB} serif={false} placeholder="New password again" secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" accessibilityLabel="New password again" onSubmitEditing={save} />
      {error ? <><Gap h={10} /><Notice icon="info">{error}</Notice></> : null}
      <Gap h={14} />
      <Button label={busy ? 'Saving…' : 'Save new password'} full disabled={busy || !a || !b} onPress={save} />
      <Gap h={8} />
      <Button label="Cancel" variant="secondary" full disabled={busy} onPress={onDone} />
    </View>
  );
}

function Section({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <Card pad={18} style={{ marginTop: 14 }}>
      <T v="section" style={{ fontSize: 19 }}>{title}</T>
      {sub ? <T v="caption" color={c.ink3} style={{ marginTop: 2 }}>{sub}</T> : null}
      <Gap h={14} />
      {children}
    </Card>
  );
}

function Tiles({ items }: { items: { label: string; value: number; sub: string }[] }) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const basis = width >= 700 ? '23.5%' : '48%';
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
      {items.map(it => (
        <Card key={it.label} pad={16} style={{ width: basis }}>
          <T v="caption" color={c.ink2}>{it.label}</T>
          <Text style={{ fontFamily: fonts.serif, fontSize: 34, lineHeight: 42, color: c.ink, marginTop: 2 }}>{it.value.toLocaleString()}</Text>
          <T v="caption" color={c.ink3}>{it.sub}</T>
        </Card>
      ))}
    </View>
  );
}

function Bars({ rows, unit }: { rows: { label: string; value: number; note?: string }[]; unit: string }) {
  const { c } = useTheme();
  if (!rows.length) return <T v="caption">Nothing yet.</T>;
  const max = Math.max(...rows.map(r => r.value), 1);
  return (
    <View style={{ gap: 12 }}>
      {rows.map((r, i) => (
        <View key={`${r.label}-${i}`} accessibilityLabel={`${r.label}: ${r.value} ${unit}`}>
          <Row justify="space-between" style={{ marginBottom: 5 }}>
            <T color={c.ink} style={{ flex: 1, fontSize: 14 }} numberOfLines={1}>{r.label}</T>
            <T v="caption" color={c.ink2}>{r.value.toLocaleString()}{r.note ? ` · ${r.note}` : ''}</T>
          </Row>
          <ProgressBar value={r.value / max} height={6} />
        </View>
      ))}
    </View>
  );
}

function Daily({ rows, days, now }: { rows: Overview['daily']; days: number; now: string }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const H = 120;
  // One bar per day, including days with no one.
  const byDay = new Map(rows.map(r => [r.day, r]));
  const list = Array.from({ length: days }, (_, i) => {
    const d = new Date(new Date(now).getTime() - (days - 1 - i) * 86400000).toISOString().slice(0, 10);
    return { day: d, people: byDay.get(d)?.people ?? 0 };
  });
  const max = Math.max(...list.map(d => d.people), 1);
  const gap = days > 45 ? 1 : 3;
  const bw = w ? Math.max(1, (w - gap * (days - 1)) / days) : 0;
  const peak = list.reduce((a, b) => (b.people > a.people ? b : a), list[0]);
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} accessibilityLabel={`Daily active people. Peak ${peak.people} on ${peak.day}.`}>
      <Row justify="space-between" style={{ marginBottom: 6 }}>
        <T v="caption" color={c.ink3}>max {max}</T>
        <T v="caption" color={c.ink3}>{peak.people ? `busiest: ${peak.people} on ${new Date(`${peak.day}T12:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : 'No activity yet'}</T>
      </Row>
      {w ? (
        <Svg width={w} height={H}>
          <Rect x={0} y={H - 1} width={w} height={1} fill={c.line} />
          {list.map((d, i) => {
            const h = d.people ? Math.max(3, (d.people / max) * (H - 6)) : 0;
            return <Rect key={d.day} x={i * (bw + gap)} y={H - 1 - h} width={bw} height={h} rx={Math.min(3, bw / 2)} fill={c.forest} />;
          })}
        </Svg>
      ) : <View style={{ height: H }} />}
      <Row justify="space-between" style={{ marginTop: 4 }}>
        <T v="caption" color={c.ink3}>{new Date(`${list[0].day}T12:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</T>
        <T v="caption" color={c.ink3}>today</T>
      </Row>
    </View>
  );
}

function Avatar({ name, size = 38 }: { name: string | null; size?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.sageTint, alignItems: 'center', justifyContent: 'center' }}>
      {name?.trim() ? <Text style={{ fontFamily: fonts.serif, fontSize: size * 0.45, color: c.forest }}>{name.trim()[0].toUpperCase()}</Text> : <Icon name="face" size={size * 0.5} color={c.forest} />}
    </View>
  );
}

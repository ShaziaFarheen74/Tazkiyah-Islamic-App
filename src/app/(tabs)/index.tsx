import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon } from '@/components/Icon';
import { ThemeToggle } from '@/components/ThemeToggle';
import { toast } from '@/components/Feedback';
import { Button, Card, Divider, FadeUp, Gap, Overline, ProgressBar, Row, Screen, T } from '@/components/ui';
import { ADHKAR, DEEDS, DIMS, JOURNEYS, PRAYERS, REM } from '@/content/library';
import { HomeSkeleton } from '@/features/home/HomeSkeleton';
import { IntentionSheet } from '@/features/home/IntentionSheet';
import { awayLabel, homeSeason } from '@/features/ibadah/seasons';
import { EMPTY_OBJ } from '@/features/ibadah/shared';
import { answeredCount, isGentle, minutesFor, questionsFor } from '@/features/reflect/shared';
import { addDays, dayKey, daysBetween, fmtHijri, fmtLong, fmtShort, fmtTime, fromKey, greeting, partOfDay, toHijri, todayKey } from '@/lib/dates';
import { useStore } from '@/store/useStore';
import type { SalahStatus } from '@/store/types';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';
import { track } from '@/lib/usage';

const HERO_GOLD = '#D2B57C';
const N_ADHKAR = ADHKAR.length;
const UNIT_WORD = { Pages: 'pages', 'Āyāt': 'āyāt', Minutes: 'minutes' } as const;
const SALAH_WORD: Record<SalahStatus, string> = { '': 'not logged yet', prayed: 'prayed', later: 'made up later', excused: 'excused' };
const count = (m: Record<string, boolean> | undefined) => ADHKAR.filter(a => m?.[a.id]).length;
/** A stable number for "today" so rotating content changes once a day, not on every render. */
const dayNumber = (k: string) => Math.floor(fromKey(k).getTime() / 86400000);

export default function Home() {
  const { c } = useTheme();
  const router = useRouter();
  const today = todayKey();
  const now = new Date();

  const settings = useStore(s => s.settings);
  const previousOpen = useStore(s => s.previousOpen);
  const entries = useStore(s => s.entries);
  const draft = useStore(s => s.draft);
  const intention = useStore(s => s.intentions[today]);
  const salahToday = useStore(s => s.salah[today]) ?? EMPTY_OBJ;
  const adhkarToday = useStore(s => s.adhkar[today]);
  const quran = useStore(s => s.quran);
  const journeys = useStore(s => s.journeys);
  const addQuran = useStore(s => s.addQuran);
  const edit = useStore(s => s.edit);

  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [welcomed, setWelcomed] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 600); return () => clearTimeout(t); }, []);

  /* ----------------------------- derived ----------------------------- */
  const name = settings.name.trim();
  const part = partOfDay(now);
  const rem = REM[dayNumber(today) % REM.length];
  const deed = DEEDS[dayNumber(today) % DEEDS.length];
  const season = homeSeason(now, settings.hijriOffset);
  const ramadanNow = season?.season.id === 'ramadan' && season.active ? season : null;

  const todayEntry = entries.find(e => e.type === 'muhasaba' && e.date === today);
  const tonightDraft = draft && draft.date === today ? draft : null;
  const dims = settings.dims.length ? settings.dims : DIMS.map(d => d.id);
  const qs = tonightDraft ? questionsFor(tonightDraft.dims, isGentle(tonightDraft)) : questionsFor(dims);
  const answered = tonightDraft ? answeredCount(tonightDraft, qs) : 0;
  const returning = !welcomed && !todayEntry && !tonightDraft && !!previousOpen && daysBetween(previousOpen, today) >= 4;

  const logged = PRAYERS.filter(p => !!salahToday[p.id]).length;
  const read = quran.log[today] ?? 0;
  const morningDone = count(adhkarToday?.morning);
  const eveningDone = count(adhkarToday?.evening);

  const journey = journeys.current && !journeys.paused[journeys.current] ? JOURNEYS.find(j => j.id === journeys.current) ?? null : null;
  const started = journey ? journeys.started[journey.id] ?? today : today;
  const journeyDay = Math.max(1, daysBetween(started, today) + 1);
  const journeyAction = journey ? journey.actions[(journeyDay - 1) % journey.actions.length] : '';
  const practised = journey ? !!journeys.days[journey.id]?.[today] : false;

  const intentionMeta = (() => {
    if (!intention) return '';
    const at = new Date(intention.createdAt);
    const time = fmtTime(at).toLowerCase();
    const written = dayKey(at);
    if (written === today) return `Written today · ${time}`;
    if (written === addDays(today, -1)) return `Written last night · ${time}`;
    return `Written ${fmtShort(written)}`;
  })();

  /* ----------------------------- actions ----------------------------- */
  const openIbadah = (section: string) => router.push(`/ibadah?section=${section}`);
  const togglePractised = () => {
    if (!journey) return;
    edit(['journeys', 'days', journey.id, today], (v: boolean) => !v);
    if (!practised) toast('Noted. Small and steady.');
  };
  const addOne = () => {
    addQuran(today, 1);
    track('quran_logged');
    toast(`Added 1 ${quran.unit === 'Pages' ? 'page' : quran.unit === 'Minutes' ? 'minute' : 'āyah'}`, () => addQuran(today, -1));
  };

  /* ------------------------------ pieces ----------------------------- */
  const header = (
    <Row gap={12} align="flex-start">
      <View style={{ flex: 1 }}>
        <T v="caption">{fmtLong(today)} · {fmtHijri(toHijri(now, settings.hijriOffset))}</T>
        <T v="title" style={{ marginTop: 2 }} >
          {greeting(now)}{name ? ', ' : ''}{name ? <T v="title" italic>{name}</T> : null}
        </T>
      </View>
      <ThemeToggle />
      <Pressable onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Profile and settings" hitSlop={4}
        style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: c.sageTint, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}>
        {name ? <Text style={{ fontFamily: fonts.sansSemi, fontSize: 16, color: c.forest }}>{name.charAt(0).toUpperCase()}</Text> : <Icon name="person" size={20} color={c.forest} />}
      </Pressable>
    </Row>
  );

  const reminder = (
    <View style={{ marginTop: 14 }} accessible accessibilityLabel={`${rem.text} ${rem.who}, ${rem.src}`}>
      <T v="writing" italic color={c.ink2}>{rem.text}</T>
      <Row gap={6} align="flex-start" style={{ marginTop: 6 }}>
        <View style={{ marginTop: 1 }}><Icon name="verified" size={14} color={c.goldInk} /></View>
        <T v="caption" color={c.ink3} style={{ flex: 1 }}>{rem.who} · {rem.src}</T>
      </Row>
    </View>
  );

  const returningCard = (
    <Card tone="sage" pad={22} r={radius.hero}>
      <Overline>Welcome back{name ? `, ${name}` : ''}</Overline>
      <T v="question" style={{ marginTop: 6 }}>Every return is a beginning.</T>
      <T style={{ marginTop: 8 }}>It’s been a little while — and that’s alright. You are always welcome to begin again. There is nothing to catch up on.</T>
      <Gap h={16} />
      <Row gap={8} wrap>
        <Button label="Begin gently · 4 questions" icon="arrow_forward" onPress={() => router.push('/session?gentle=1')} />
        <Button variant="text" label="Not now" onPress={() => setWelcomed(true)} />
      </Row>
    </Card>
  );

  const ramadanCard = ramadanNow ? (
    <Card tone="quiet" onPress={() => router.push('/season/ramadan')}>
      <Row gap={12}>
        <Icon name="dark_mode" size={22} color={c.goldInk} />
        <View style={{ flex: 1 }}>
          <Overline>Ramadan day {ramadanNow.ramadanDay}</Overline>
          <T v="section" style={{ marginTop: 2 }}>Your Ramadan page</T>
        </View>
        <Icon name="chevron_right" size={20} color={c.ink3} />
      </Row>
    </Card>
  ) : null;

  const heroOverline = (icon: string, label: string) => (
    <Row gap={8}>
      <Icon name={icon} size={18} color={HERO_GOLD} />
      <Overline color={HERO_GOLD}>{label}</Overline>
    </Row>
  );

  const morningHero = (
    <Card tone="hero" pad={24} r={radius.hero}>
      {heroOverline('wb_twilight', 'This morning')}
      <T v="question" color={c.onHero} style={{ marginTop: 12 }}>Begin with bismillāh (in the name of Allah). What do you intend for today?</T>
      {intention ? <T v="writing" italic color={c.onHero} style={{ marginTop: 10 }}>“{intention.text}”</T> : null}
      <T v="caption" color={c.onHeroMuted} style={{ marginTop: 10 }}>“Actions are only by intentions.” · Ṣaḥīḥ al-Bukhārī 1</T>
      <Gap h={18} />
      <Row gap={10} wrap>
        <Button variant="onHero" iconLeft="flag" label={intention ? 'Edit today’s intention' : 'Set today’s intention'} onPress={() => setEditing(true)} />
        <Button variant="onHeroGhost" iconLeft="light_mode" label={morningDone >= N_ADHKAR ? 'Morning adhkār · done' : `Morning adhkār · ${morningDone} of ${N_ADHKAR}`} onPress={() => openIbadah('zikr')} />
      </Row>
    </Card>
  );

  const eveningStatus = todayEntry
    ? `Reflected tonight at ${fmtTime(new Date(todayEntry.createdAt)).toLowerCase()}`
    : tonightDraft
      ? `Draft saved · ${answered} of ${qs.length} answered`
      : `${qs.length} questions · about ${minutesFor(qs.length)} minutes`;
  const eveningHero = (
    <Card tone="hero" pad={24} r={radius.hero}>
      {heroOverline('dark_mode', 'Tonight’s reflection')}
      <T v="caption" color={c.onHeroMuted} style={{ marginTop: 12 }}>Before you sleep, sit with your day.</T>
      <T v="question" color={c.onHero} style={{ marginTop: 6 }}>
        {intention ? `“${intention.text}”` : '“Before you correct someone today, ask yourself whether your words will heal or hurt.”'}
      </T>
      {intention ? <T v="caption" color={c.onHeroMuted} style={{ marginTop: 6 }}>Your intention for today</T> : null}
      <Row gap={6} style={{ marginTop: 14 }}>
        <Icon name={todayEntry ? 'check_circle' : tonightDraft ? 'edit_note' : 'schedule'} size={16} color={c.onHeroMuted} />
        <T v="caption" color={c.onHeroMuted} style={{ flex: 1 }}>{eveningStatus}</T>
      </Row>
      <Gap h={16} />
      {todayEntry
        ? <Button variant="onHero" label="Read tonight’s entry" icon="arrow_forward" onPress={() => router.push(`/entry/${todayEntry.id}`)} />
        : <Button variant="onHero" label={tonightDraft ? 'Continue' : 'Begin evening reflection'} icon="arrow_forward" onPress={() => router.push('/session')} />}
    </Card>
  );

  const salahDot = (id: (typeof PRAYERS)[number]['id'], label: string) => {
    const st: SalahStatus = salahToday[id] ?? '';
    const bg = st === 'prayed' ? c.sage : st === 'later' ? c.sand : st === 'excused' ? c.surface2 : 'transparent';
    const border = st === 'prayed' ? c.sage : st === 'later' ? c.gold : c.line2;
    return (
      <Pressable key={id} onPress={() => openIbadah('salah')} accessibilityRole="button" accessibilityLabel={`${label}, ${SALAH_WORD[st]}. Open Salah`}
        style={({ pressed }) => ({ flex: 1, alignItems: 'center', minHeight: 62, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: bg, borderWidth: 1.5, borderColor: border, alignItems: 'center', justifyContent: 'center' }}>
          {st === 'prayed' ? <Icon name="check" size={18} color={c.sageInk} /> : st === 'later' ? <Icon name="schedule" size={18} color={c.ink} /> : st === 'excused' ? <Icon name="remove" size={18} color={c.ink3} /> : null}
        </View>
        <T v="caption" style={{ marginTop: 6 }} numberOfLines={1}>{label}</T>
      </Pressable>
    );
  };

  const adhkarPill = (icon: string, label: string, done: number) => (
    <Pressable onPress={() => openIbadah('zikr')} accessibilityRole="button" accessibilityLabel={`${label} adhkār, ${done} of ${N_ADHKAR}. Open Dhikr`}
      style={({ pressed }) => ({ minHeight: 44, borderRadius: radius.input, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed ? 0.75 : 1 })}>
      <Icon name={icon} size={18} color={c.goldInk} />
      <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14.5, color: c.ink }}>{label} · {done} of {N_ADHKAR}</Text>
    </Pressable>
  );

  const worshipCard = (
    <Card>
      <Row justify="space-between">
        <T v="section" style={{ flex: 1 }}>Today with Allah</T>
        <Button variant="text" small label="Open Ibādah" onPress={() => router.push('/ibadah')} />
      </Row>
      <Row justify="space-between" style={{ marginTop: 10, marginBottom: 10 }}>
        <Overline color={c.ink3}>Salah (namaz)</Overline>
        <T v="caption">{logged} of 5 logged</T>
      </Row>
      <Row gap={4} align="flex-start">{PRAYERS.map(p => salahDot(p.id, p.name))}</Row>
      <Divider style={{ marginVertical: 14 }} />
      <Row gap={12}>
        <Pressable onPress={() => openIbadah('quran')} accessibilityRole="button" accessibilityLabel={`Qur’an, ${read} of ${quran.goal} ${UNIT_WORD[quran.unit]} today. Open Qur’an`} style={{ flex: 1 }}>
          <Overline color={c.ink3}>Qur’an</Overline>
          <T v="label" style={{ marginTop: 2 }}>{read} of {quran.goal} {UNIT_WORD[quran.unit]}</T>
          {quran.position.trim() ? <T v="caption" color={c.ink3} numberOfLines={1}>{quran.position.trim()}</T> : null}
        </Pressable>
        <Button variant="secondary" small iconLeft="add" label="1" a11y={`Add one to today’s Qur’an reading`} onPress={addOne} style={{ minHeight: 44 }} />
      </Row>
      <Gap h={10} />
      <ProgressBar value={quran.goal ? read / quran.goal : 0} />
      <Divider style={{ marginVertical: 14 }} />
      <Overline color={c.ink3} style={{ marginBottom: 10 }}>Adhkār (remembrance of Allah)</Overline>
      <View style={{ gap: 8 }}>
        {adhkarPill('light_mode', 'Morning', morningDone)}
        {adhkarPill('dark_mode', 'Evening', eveningDone)}
      </View>
    </Card>
  );

  const growthCard = (
    <Card>
      <Row justify="space-between">
        <T v="section" style={{ flex: 1 }}>Your growth</T>
        <Button variant="text" small label="Journeys" onPress={() => router.push('/grow?section=journeys')} />
      </Row>
      {journey ? (
        <View>
          <Pressable onPress={() => router.push(`/journey-detail/${journey.id}`)} accessibilityRole="button" accessibilityLabel={`${journey.title}, day ${journeyDay}. Open journey`} style={({ pressed }) => ({ marginTop: 8, opacity: pressed ? 0.75 : 1 })}>
            <Overline>Day {journeyDay} · since {fmtShort(started)}</Overline>
            <T v="question" style={{ marginTop: 4 }}>{journey.title}</T>
            <T style={{ marginTop: 6 }}>Today: {journeyAction}</T>
          </Pressable>
          <Gap h={14} />
          <Button small variant={practised ? 'primary' : 'secondary'} iconLeft={practised ? 'check' : 'add'} label={practised ? 'Practised today' : 'I practised today'} onPress={togglePractised} style={{ minHeight: 44 }} />
        </View>
      ) : (
        <View>
          <T style={{ marginTop: 8 }}>No journey right now. Choose a small, gentle path to practise.</T>
          <Gap h={14} />
          <Button small variant="secondary" label="Choose a journey" icon="arrow_forward" onPress={() => router.push('/grow?section=journeys')} style={{ minHeight: 44 }} />
        </View>
      )}
      <Divider style={{ marginVertical: 16 }} />
      <Row justify="space-between">
        <Row gap={8} style={{ flex: 1 }}>
          <Icon name="flag" size={17} color={c.goldInk} />
          <Overline>Intention for today</Overline>
        </Row>
        <Button variant="text" small label={intention ? 'Edit' : 'Set'} a11y={intention ? 'Edit today’s intention' : 'Set today’s intention'} onPress={() => setEditing(true)} />
      </Row>
      {intention ? (
        <View>
          <T v="writing" style={{ marginTop: 6 }}>{intention.text}</T>
          <T v="caption" color={c.ink3} style={{ marginTop: 8 }}>{intentionMeta}</T>
        </View>
      ) : (
        <T style={{ marginTop: 6 }}>No intention yet. One small sentence is enough.</T>
      )}
    </Card>
  );

  const tile = (icon: string, over: string, label: string, onPress: () => void) => (
    <Pressable key={over} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${over}. ${label}`}
      style={({ pressed }) => ({ flexBasis: '47%', flexGrow: 1, minHeight: 104, borderRadius: radius.tile, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line, padding: 14, opacity: pressed ? 0.8 : 1 })}>
      <Icon name={icon} size={20} color={c.goldInk} />
      <Overline color={c.ink3} style={{ marginTop: 12 }}>{over}</Overline>
      <T v="label" style={{ marginTop: 2 }}>{label}</T>
    </Pressable>
  );
  const seasonTile = season && !ramadanNow
    ? tile(season.season.icon, season.active ? 'Now' : awayLabel(season.daysAway ?? 0), season.active ? season.shortName : `Preparing for ${season.shortName}`, () => router.push(`/season/${season.season.id}`))
    : null;

  return (
    <Screen tabbed>
      {header}
      {reminder}
      <Gap h={20} />
      {!ready ? <HomeSkeleton /> : (
        <FadeUp>
          {returning ? <>{returningCard}<Gap /></> : null}
          {ramadanCard ? <>{ramadanCard}<Gap /></> : null}
          {part === 'morning' ? morningHero : eveningHero}
          <Gap />
          {worshipCard}
          <Gap />
          {growthCard}
          <Gap />
          <Row gap={10} wrap align="stretch">
            {tile(deed.icon, 'Today’s Sunnah', deed.t, () => router.push('/grow?section=deeds'))}
            {tile('auto_stories', 'Weekly', 'Your week in reflection', () => router.push('/reflect?section=weekly'))}
            {tile('favorite', 'Private', 'Between Me & Allah', () => router.push('/reflect?section=heart'))}
            {seasonTile}
          </Row>
        </FadeUp>
      )}
      <IntentionSheet visible={editing} onClose={() => setEditing(false)} />
    </Screen>
  );
}

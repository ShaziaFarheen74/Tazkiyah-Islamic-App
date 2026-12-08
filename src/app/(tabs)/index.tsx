import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon } from '@/components/Icon';
import { toast } from '@/components/Feedback';
import { t } from '@/i18n';
import { citeText } from '@/i18n/cite';
import { Button, Card, Divider, FadeUp, Gap, Overline, ProgressBar, Row, Screen, T } from '@/components/ui';
import { STARTER_HADITH } from '@/content/dailyHadith';
import { ADHKAR, DEEDS, DIMS, JOURNEYS, PRAYERS } from '@/content/library';
import { pickDailyHadith } from '@/content/posted';
import { usePosted } from '@/lib/postedContent';
import { HomeHeader } from '@/features/home/HomeHeader';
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
  useEffect(() => { const timer = setTimeout(() => setReady(true), 600); return () => clearTimeout(timer); }, []);

  /* ----------------------------- derived ----------------------------- */
  const name = settings.name.trim();
  const part = partOfDay(now);
  const postedHadith = usePosted(s => s.hadith);
  const rem = useMemo(() => pickDailyHadith(today, STARTER_HADITH, postedHadith), [today, postedHadith]);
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
    if (written === today) return t('Written today · {time}', { time });
    if (written === addDays(today, -1)) return t('Written last night · {time}', { time });
    return t('Written {date}', { date: fmtShort(written) });
  })();

  /* ----------------------------- actions ----------------------------- */
  const openIbadah = (section: string) => router.push(`/ibadah?section=${section}`);
  const togglePractised = () => {
    if (!journey) return;
    edit(['journeys', 'days', journey.id, today], (v: boolean) => !v);
    if (!practised) toast(t('Noted. Small and steady.'));
  };
  const addOne = () => {
    addQuran(today, 1);
    track('quran_logged');
    toast(quran.unit === 'Pages' ? t('Added 1 page') : quran.unit === 'Minutes' ? t('Added 1 minute') : t('Added 1 āyah'), () => addQuran(today, -1));
  };

  /* ------------------------------ pieces ----------------------------- */
  const header = (
    <HomeHeader name={name} greeting={greeting(now)} date={fmtLong(today)} hijri={fmtHijri(toHijri(now, settings.hijriOffset))}
      morning={part === 'morning'} reminder={rem} />
  );
  /** A thin gold line just inside the hero card, echoing the arch above. */
  const heroFrame = <View pointerEvents="none" style={{ position: 'absolute', top: 7, left: 7, right: 7, bottom: 7, borderRadius: radius.hero - 7, borderWidth: 1, borderColor: HERO_GOLD, opacity: 0.4 }} />;

  const returningCard = (
    <Card tone="sage" pad={22} r={radius.hero}>
      <Overline>{name ? t('Welcome back, {name}', { name }) : t('Welcome back')}</Overline>
      <T v="question" style={{ marginTop: 6 }}>{t('Every return is a beginning.')}</T>
      <T style={{ marginTop: 8 }}>{t('It’s been a little while — and that’s alright. You are always welcome to begin again. There is nothing to catch up on.')}</T>
      <Gap h={16} />
      <Row gap={8} wrap>
        <Button label={t('Begin gently · 4 questions')} icon="arrow_forward" onPress={() => router.push('/session?gentle=1')} />
        <Button variant="text" label={t('Not now')} onPress={() => setWelcomed(true)} />
      </Row>
    </Card>
  );

  const ramadanCard = ramadanNow ? (
    <Card tone="quiet" onPress={() => router.push('/season/ramadan')}>
      <Row gap={12}>
        <Icon name="dark_mode" size={22} color={c.goldInk} />
        <View style={{ flex: 1 }}>
          <Overline>{t('Ramadan day {n}', { n: ramadanNow.ramadanDay ?? '' })}</Overline>
          <T v="section" style={{ marginTop: 2 }}>{t('Your Ramadan page')}</T>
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
    <Card tone="hero" pad={26} r={radius.hero}>
      {heroFrame}
      {heroOverline('wb_twilight', t('This morning'))}
      <T v="question" color={c.onHero} style={{ marginTop: 12 }}>{t('Begin with bismillāh (in the name of Allah). What do you intend for today?')}</T>
      {intention ? <T v="writing" italic color={c.onHero} style={{ marginTop: 10 }}>“{intention.text}”</T> : null}
      <T v="caption" color={c.onHeroMuted} style={{ marginTop: 10 }}>{t('“Actions are only by intentions.”')} · {citeText('Ṣaḥīḥ al-Bukhārī 1')}</T>
      <Gap h={18} />
      <Row gap={10} wrap>
        <Button variant="onHero" iconLeft="flag" label={intention ? t('Edit today’s intention') : t('Set today’s intention')} onPress={() => setEditing(true)} />
        <Button variant="onHeroGhost" iconLeft="light_mode" label={morningDone >= N_ADHKAR ? t('Morning adhkār · done') : t('Morning adhkār · {done} of {total}', { done: morningDone, total: N_ADHKAR })} onPress={() => openIbadah('zikr')} />
      </Row>
    </Card>
  );

  const eveningStatus = todayEntry
    ? t('Reflected tonight at {time}', { time: fmtTime(new Date(todayEntry.createdAt)).toLowerCase() })
    : tonightDraft
      ? t('Draft saved · {answered} of {total} answered', { answered, total: qs.length })
      : t('{n} questions · about {m} minutes', { n: qs.length, m: minutesFor(qs.length) });
  const eveningHero = (
    <Card tone="hero" pad={26} r={radius.hero}>
      {heroFrame}
      {heroOverline('dark_mode', t('Tonight’s reflection'))}
      <T v="caption" color={c.onHeroMuted} style={{ marginTop: 12 }}>{t('Before you sleep, sit with your day.')}</T>
      <T v="question" color={c.onHero} style={{ marginTop: 6 }}>
        {intention ? `“${intention.text}”` : t('“Before you correct someone today, ask yourself whether your words will heal or hurt.”')}
      </T>
      {intention ? <T v="caption" color={c.onHeroMuted} style={{ marginTop: 6 }}>{t('Your intention for today')}</T> : null}
      <Row gap={6} style={{ marginTop: 14 }}>
        <Icon name={todayEntry ? 'check_circle' : tonightDraft ? 'edit_note' : 'schedule'} size={16} color={c.onHeroMuted} />
        <T v="caption" color={c.onHeroMuted} style={{ flex: 1 }}>{eveningStatus}</T>
      </Row>
      <Gap h={16} />
      {todayEntry
        ? <Button variant="onHero" label={t('Read tonight’s entry')} icon="arrow_forward" onPress={() => router.push(`/entry/${todayEntry.id}`)} />
        : <Button variant="onHero" label={tonightDraft ? t('Continue') : t('Begin evening reflection')} icon="arrow_forward" onPress={() => router.push('/session')} />}
    </Card>
  );

  const salahDot = (id: (typeof PRAYERS)[number]['id'], label: string) => {
    const st: SalahStatus = salahToday[id] ?? '';
    const bg = st === 'prayed' ? c.sage : st === 'later' ? c.sand : st === 'excused' ? c.surface2 : 'transparent';
    const border = st === 'prayed' ? c.sage : st === 'later' ? c.gold : c.line2;
    return (
      <Pressable key={id} onPress={() => openIbadah('salah')} accessibilityRole="button" accessibilityLabel={t('{prayer}, {status}. Open Salah', { prayer: label, status: t(SALAH_WORD[st]) })}
        style={({ pressed }) => ({ flex: 1, alignItems: 'center', minHeight: 62, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: bg, borderWidth: 1.5, borderColor: border, alignItems: 'center', justifyContent: 'center' }}>
          {st === 'prayed' ? <Icon name="check" size={18} color={c.sageInk} /> : st === 'later' ? <Icon name="schedule" size={18} color={c.ink} /> : st === 'excused' ? <Icon name="remove" size={18} color={c.ink3} /> : null}
        </View>
        <T v="caption" style={{ marginTop: 6 }} numberOfLines={1}>{label}</T>
      </Pressable>
    );
  };

  const adhkarPill = (icon: string, label: string, done: number) => (
    <Pressable onPress={() => openIbadah('zikr')} accessibilityRole="button" accessibilityLabel={t('{label} adhkār, {done} of {total}. Open Dhikr', { label, done, total: N_ADHKAR })}
      style={({ pressed }) => ({ minHeight: 44, borderRadius: radius.input, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed ? 0.75 : 1 })}>
      <Icon name={icon} size={18} color={c.goldInk} />
      <Text style={{ fontFamily: fonts.sansMedium, fontSize: 14.5, color: c.ink }}>{t('{label} · {done} of {total}', { label, done, total: N_ADHKAR })}</Text>
    </Pressable>
  );

  const worshipCard = (
    <Card>
      <Row justify="space-between">
        <T v="section" style={{ flex: 1 }}>{t('Today with Allah')}</T>
        <Button variant="text" small label={t('Open Ibādah')} onPress={() => router.push('/ibadah')} />
      </Row>
      <Row justify="space-between" style={{ marginTop: 10, marginBottom: 10 }}>
        <Overline color={c.ink3}>{t('Salah (namaz)')}</Overline>
        <T v="caption">{t('{n} of 5 logged', { n: logged })}</T>
      </Row>
      <Row gap={4} align="flex-start">{PRAYERS.map(p => salahDot(p.id, t(p.name)))}</Row>
      <Divider style={{ marginVertical: 14 }} />
      <Row gap={12}>
        <Pressable onPress={() => openIbadah('quran')} accessibilityRole="button" accessibilityLabel={t('Qur’an, {read} of {goal} {unit} today. Open Qur’an', { read, goal: quran.goal, unit: t(UNIT_WORD[quran.unit]) })} style={{ flex: 1 }}>
          <Overline color={c.ink3}>{t('Qur’an')}</Overline>
          <T v="label" style={{ marginTop: 2 }}>{t('{read} of {goal} {unit}', { read, goal: quran.goal, unit: t(UNIT_WORD[quran.unit]) })}</T>
          {quran.position.trim() ? <T v="caption" color={c.ink3} numberOfLines={1}>{quran.position.trim()}</T> : null}
        </Pressable>
        <Button variant="secondary" small iconLeft="add" label="1" a11y={t('Add one to today’s Qur’an reading')} onPress={addOne} style={{ minHeight: 44 }} />
      </Row>
      <Gap h={10} />
      <ProgressBar value={quran.goal ? read / quran.goal : 0} />
      <Divider style={{ marginVertical: 14 }} />
      <Overline color={c.ink3} style={{ marginBottom: 10 }}>{t('Adhkār (remembrance of Allah)')}</Overline>
      <View style={{ gap: 8 }}>
        {adhkarPill('light_mode', t('Morning'), morningDone)}
        {adhkarPill('dark_mode', t('Evening'), eveningDone)}
      </View>
    </Card>
  );

  const growthCard = (
    <Card>
      <Row justify="space-between">
        <T v="section" style={{ flex: 1 }}>{t('Your growth')}</T>
        <Button variant="text" small label={t('Journeys')} onPress={() => router.push('/grow?section=journeys')} />
      </Row>
      {journey ? (
        <View>
          <Pressable onPress={() => router.push(`/journey-detail/${journey.id}`)} accessibilityRole="button" accessibilityLabel={t('{title}, day {n}. Open journey', { title: t(journey.title), n: journeyDay })} style={({ pressed }) => ({ marginTop: 8, opacity: pressed ? 0.75 : 1 })}>
            <Overline>{t('Day {n} · since {date}', { n: journeyDay, date: fmtShort(started) })}</Overline>
            <T v="question" style={{ marginTop: 4 }}>{t(journey.title)}</T>
            <T style={{ marginTop: 6 }}>{t('Today: {action}', { action: t(journeyAction) })}</T>
          </Pressable>
          <Gap h={14} />
          <Button small variant={practised ? 'primary' : 'secondary'} iconLeft={practised ? 'check' : 'add'} label={practised ? t('Practised today') : t('I practised today')} onPress={togglePractised} style={{ minHeight: 44 }} />
        </View>
      ) : (
        <View>
          <T style={{ marginTop: 8 }}>{t('No journey right now. Choose a small, gentle path to practise.')}</T>
          <Gap h={14} />
          <Button small variant="secondary" label={t('Choose a journey')} icon="arrow_forward" onPress={() => router.push('/grow?section=journeys')} style={{ minHeight: 44 }} />
        </View>
      )}
      <Divider style={{ marginVertical: 16 }} />
      <Row justify="space-between">
        <Row gap={8} style={{ flex: 1 }}>
          <Icon name="flag" size={17} color={c.goldInk} />
          <Overline>{t('Intention for today')}</Overline>
        </Row>
        <Button variant="text" small label={intention ? t('Edit') : t('Set')} a11y={intention ? t('Edit today’s intention') : t('Set today’s intention')} onPress={() => setEditing(true)} />
      </Row>
      {intention ? (
        <View>
          <T v="writing" style={{ marginTop: 6 }}>{intention.text}</T>
          <T v="caption" color={c.ink3} style={{ marginTop: 8 }}>{intentionMeta}</T>
        </View>
      ) : (
        <T style={{ marginTop: 6 }}>{t('No intention yet. One small sentence is enough.')}</T>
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
    ? tile(season.season.icon, season.active ? t('Now') : t(awayLabel(season.daysAway ?? 0)), season.active ? t(season.shortName) : t('Preparing for {name}', { name: t(season.shortName) }), () => router.push(`/season/${season.season.id}`))
    : null;

  return (
    <Screen tabbed>
      {header}
      <Gap h={26} />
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
            {tile(deed.icon, t('Today’s Sunnah'), t(deed.t), () => router.push('/grow?section=deeds'))}
            {tile('auto_stories', t('Weekly'), t('Your week in reflection'), () => router.push('/reflect?section=weekly'))}
            {tile('favorite', t('Private'), t('Between Me & Allah'), () => router.push('/reflect?section=heart'))}
            {seasonTile}
          </Row>
        </FadeUp>
      )}
      <IntentionSheet visible={editing} onClose={() => setEditing(false)} />
    </Screen>
  );
}

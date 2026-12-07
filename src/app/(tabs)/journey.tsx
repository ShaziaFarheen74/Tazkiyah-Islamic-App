import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Arch } from '@/components/Arch';
import { Icon } from '@/components/Icon';
import { Button, Card, FadeUp, Gap, Overline, PillTabs, Row, Screen, T } from '@/components/ui';
import { buildTimeline, excerpt, groupTimeline, TLItem, TLType } from '@/features/journey/timeline';
import { fmtDayShort, fromKey, MONTHS } from '@/lib/dates';
import type { Entry } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

const FILTERS = [
  { id: 'all', label: 'All' }, { id: 'reflection', label: 'Reflections' }, { id: 'worship', label: 'Worship' },
  { id: 'dua', label: 'Duʿāʾ' }, { id: 'intention', label: 'Intentions' }, { id: 'growth', label: 'Growth' },
] as const;
type Filter = 'all' | TLType;
const dayMonth = (k: string) => { const d = fromKey(k); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };

function ThenNow({ entry }: { entry: Entry }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={() => router.push(`/entry/${entry.id}`)} accessibilityRole="button" accessibilityLabel={`Open entry from ${dayMonth(entry.date)}`}
      style={({ pressed }) => ({ backgroundColor: c.surface, borderRadius: radius.tile, borderWidth: 1, borderColor: pressed ? c.line2 : c.line, padding: 14 })}>
      <T v="caption" color={c.ink3}>{dayMonth(entry.date)}</T>
      <T v="writing" numberOfLines={3} style={{ marginTop: 4, fontSize: 17, lineHeight: 25 }}>“{excerpt(entry)}”</T>
    </Pressable>
  );
}

function TimelineRow({ t, last }: { t: TLItem; last: boolean }) {
  const { c } = useTheme();
  const body = (
    <Row gap={12} align="flex-start">
      <View style={{ alignItems: 'center', alignSelf: 'stretch' }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={t.icon} size={16} color={c.forest} />
        </View>
        {!last ? <View style={{ flex: 1, width: 1, backgroundColor: c.line2, marginTop: 4 }} /> : null}
      </View>
      <View style={{ flex: 1, paddingBottom: 20 }}>
        <Row gap={8}>
          <Overline>{t.kind}</Overline>
          <T v="caption" color={c.ink3} style={{ fontSize: 11.5 }}>{fmtDayShort(t.date)}</T>
          {t.href ? <Icon name="chevron_right" size={15} color={c.ink3} /> : null}
        </Row>
        <T v="writing" numberOfLines={3} style={{ marginTop: 2, fontSize: 18, lineHeight: 25 }}>{t.title}</T>
        {t.body ? <T numberOfLines={2} style={{ marginTop: 3, fontSize: 14, lineHeight: 21 }}>{t.body}</T> : null}
      </View>
    </Row>
  );
  if (!t.href) return <View accessible accessibilityLabel={`${t.kind}, ${fmtDayShort(t.date)}. ${t.title}`}>{body}</View>;
  return <Pressable onPress={() => router.push(t.href as any)} accessibilityRole="button" accessibilityLabel={`${t.kind}, ${fmtDayShort(t.date)}. ${t.title}`} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>{body}</Pressable>;
}

export default function MyJourneyTab() {
  const { c } = useTheme();
  const name = useStore(s => s.settings.name);
  const entries = useStore(s => s.entries);
  const intentions = useStore(s => s.intentions);
  const quran = useStore(s => s.quran);
  const adhkar = useStore(s => s.adhkar);
  const journeys = useStore(s => s.journeys);
  const duas = useStore(s => s.duas);
  const weekly = useStore(s => s.weekly);
  const verses = useStore(s => s.verses);
  const customDhikrGoals = useStore(s => s.customDhikrGoals);
  const [filter, setFilter] = useState<Filter>('all');

  const all = useMemo(() => buildTimeline({ entries, intentions, quran, adhkar, journeys, duas, weekly, verses, customDhikrGoals }), [entries, intentions, quran, adhkar, journeys, duas, weekly, verses, customDhikrGoals]);
  const groups = useMemo(() => groupTimeline(filter === 'all' ? all : all.filter(t => t.type === filter)), [all, filter]);

  // "Then & now": the earliest and the most recent entries that hold the person's own words.
  const worded = useMemo(() => entries.filter(e => excerpt(e)).sort((a, b) => (a.date + a.createdAt).localeCompare(b.date + b.createdAt)), [entries]);
  const then = worded.length >= 2 ? worded[0] : null;
  const now = worded.length >= 2 ? worded[worded.length - 1] : null;
  const initial = (name.trim()[0] ?? '').toUpperCase();

  return (
    <Screen tabbed>
      <Row justify="space-between" align="flex-start">
        <View style={{ flex: 1 }}>
          <Overline>My Journey</Overline>
          <T v="title" style={{ marginTop: 4 }}>How you’ve been growing</T>
        </View>
        <Pressable onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Profile and settings" hitSlop={6}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: c.sageTint, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
          {initial ? <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: c.forest }}>{initial}</Text> : <Icon name="account_circle" size={22} color={c.forest} />}
        </Pressable>
      </Row>
      <T style={{ marginTop: 8 }}>Only your own words and records. Never compared with anyone.</T>
      <Gap h={18} />

      {all.length === 0 ? (
        <FadeUp>
          <View style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: c.line2, borderRadius: radius.card, paddingVertical: 32, paddingHorizontal: 20, alignItems: 'center' }}>
            <Arch width={52} height={68}><View style={{ marginBottom: 12 }}><Icon name="bedtime" size={22} color={c.goldInk} /></View></Arch>
            <T v="section" center style={{ marginTop: 16 }}>Your journey begins with one evening</T>
            <T center style={{ marginTop: 6, marginBottom: 18 }}>Reflections, worship and intentions will gather here.</T>
            <Button small label="Begin tonight’s reflection" icon="arrow_forward" onPress={() => router.push('/reflect')} style={{ alignSelf: 'center' }} />
          </View>
        </FadeUp>
      ) : (
        <FadeUp>
          {then && now ? (
            <Card tone="quiet" pad={16} style={{ marginBottom: 18 }}>
              <Overline style={{ marginBottom: 10 }}>Then &amp; now · in your own words</Overline>
              <View style={{ gap: 10 }}>
                <ThenNow entry={then} />
                <ThenNow entry={now} />
              </View>
            </Card>
          ) : null}

          <PillTabs small items={FILTERS as unknown as { id: Filter; label: string }[]} value={filter} onChange={setFilter} />
          <Gap h={20} />

          {groups.map(g => (
            <View key={g.label} style={{ marginBottom: 8 }}>
              <T v="section" style={{ marginBottom: 14 }}>{g.label}</T>
              {g.items.map((t, i) => <TimelineRow key={t.key} t={t} last={i === g.items.length - 1} />)}
            </View>
          ))}

          {groups.length === 0 ? (
            <View style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: c.line2, borderRadius: radius.card, paddingVertical: 26, paddingHorizontal: 20, alignItems: 'center' }}>
              <T v="section" center>Nothing here yet</T>
              <T center style={{ marginTop: 6, marginBottom: 14 }}>When you record something of this kind, it will gather here.</T>
              <Button small variant="secondary" label="Show everything" onPress={() => setFilter('all')} style={{ alignSelf: 'center' }} />
            </View>
          ) : null}
        </FadeUp>
      )}
    </Screen>
  );
}

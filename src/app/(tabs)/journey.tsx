import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Arch } from '@/components/Arch';
import { Icon } from '@/components/Icon';
import { Button, Card, FadeUp, Gap, Overline, PillTabs, Row, Screen, T } from '@/components/ui';
import { buildTimeline, excerpt, groupTimeline, TLItem, TLType } from '@/features/journey/timeline';
import { fmtDayShort, fromKey, MONTHS } from '@/lib/dates';
import type { Entry } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { TabHeader } from '@/components/TabHeader';
import { t } from '@/i18n';

const FILTERS = [
  { id: 'all', label: 'All' }, { id: 'reflection', label: 'Reflections' }, { id: 'worship', label: 'Worship' },
  { id: 'dua', label: 'Duʿāʾ' }, { id: 'intention', label: 'Intentions' }, { id: 'growth', label: 'Growth' },
] as const;
type Filter = 'all' | TLType;
const dayMonth = (k: string) => { const d = fromKey(k); return `${d.getDate()} ${t(MONTHS[d.getMonth()])}`; };

function ThenNow({ entry }: { entry: Entry }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={() => router.push(`/entry/${entry.id}`)} accessibilityRole="button" accessibilityLabel={t('Open entry from {date}', { date: dayMonth(entry.date) })}
      style={({ pressed }) => ({ backgroundColor: c.surface, borderRadius: radius.tile, borderWidth: 1, borderColor: pressed ? c.line2 : c.line, padding: 14 })}>
      <T v="caption" color={c.ink3}>{dayMonth(entry.date)}</T>
      <T v="writing" numberOfLines={3} style={{ marginTop: 4, fontSize: 17, lineHeight: 25 }}>“{excerpt(entry)}”</T>
    </Pressable>
  );
}

function TimelineRow({ item, last }: { item: TLItem; last: boolean }) {
  const { c } = useTheme();
  const body = (
    <Row gap={12} align="flex-start">
      <View style={{ alignItems: 'center', alignSelf: 'stretch' }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={item.icon} size={16} color={c.forest} />
        </View>
        {!last ? <View style={{ flex: 1, width: 1, backgroundColor: c.line2, marginTop: 4 }} /> : null}
      </View>
      <View style={{ flex: 1, paddingBottom: 20 }}>
        <Row gap={8}>
          <Overline>{item.kind}</Overline>
          <T v="caption" color={c.ink3} style={{ fontSize: 11.5 }}>{fmtDayShort(item.date)}</T>
          {item.href ? <Icon name="chevron_right" size={15} color={c.ink3} /> : null}
        </Row>
        <T v="writing" numberOfLines={3} style={{ marginTop: 2, fontSize: 18, lineHeight: 25 }}>{item.title}</T>
        {item.body ? <T numberOfLines={2} style={{ marginTop: 3, fontSize: 14, lineHeight: 21 }}>{item.body}</T> : null}
      </View>
    </Row>
  );
  if (!item.href) return <View accessible accessibilityLabel={`${item.kind}, ${fmtDayShort(item.date)}. ${item.title}`}>{body}</View>;
  return <Pressable onPress={() => router.push(item.href as any)} accessibilityRole="button" accessibilityLabel={`${item.kind}, ${fmtDayShort(item.date)}. ${item.title}`} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>{body}</Pressable>;
}

export default function MyJourneyTab() {
  const { c } = useTheme();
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
  const groups = useMemo(() => groupTimeline(filter === 'all' ? all : all.filter(x => x.type === filter)), [all, filter]);

  // "Then & now": the earliest and the most recent entries that hold the person's own words.
  const worded = useMemo(() => entries.filter(e => excerpt(e)).sort((a, b) => (a.date + a.createdAt).localeCompare(b.date + b.createdAt)), [entries]);
  const then = worded.length >= 2 ? worded[0] : null;
  const now = worded.length >= 2 ? worded[worded.length - 1] : null;

  return (
    <Screen tabbed>
      <TabHeader title={t('My Journey')} sub={t('How you’ve been growing')} />
      <T style={{ marginTop: -4 }}>{t('Only your own words and records. Never compared with anyone.')}</T>
      <Gap h={18} />

      {all.length === 0 ? (
        <FadeUp>
          <View style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: c.line2, borderRadius: radius.card, paddingVertical: 32, paddingHorizontal: 20, alignItems: 'center' }}>
            <Arch width={52} height={68}><View style={{ marginBottom: 12 }}><Icon name="bedtime" size={22} color={c.goldInk} /></View></Arch>
            <T v="section" center style={{ marginTop: 16 }}>{t('Your journey begins with one evening')}</T>
            <T center style={{ marginTop: 6, marginBottom: 18 }}>{t('Reflections, worship and intentions will gather here.')}</T>
            <Button small label={t('Begin tonight’s reflection')} icon="arrow_forward" onPress={() => router.push('/reflect')} style={{ alignSelf: 'center' }} />
          </View>
        </FadeUp>
      ) : (
        <FadeUp>
          {then && now ? (
            <Card tone="quiet" pad={16} style={{ marginBottom: 18 }}>
              <Overline style={{ marginBottom: 10 }}>{t('Then & now · in your own words')}</Overline>
              <View style={{ gap: 10 }}>
                <ThenNow entry={then} />
                <ThenNow entry={now} />
              </View>
            </Card>
          ) : null}

          <PillTabs small items={FILTERS.map(f => ({ id: f.id as Filter, label: t(f.label) }))} value={filter} onChange={setFilter} />
          <Gap h={20} />

          {groups.map(g => (
            <View key={g.label} style={{ marginBottom: 8 }}>
              <T v="section" style={{ marginBottom: 14 }}>{g.label}</T>
              {g.items.map((it, i) => <TimelineRow key={it.key} item={it} last={i === g.items.length - 1} />)}
            </View>
          ))}

          {groups.length === 0 ? (
            <View style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: c.line2, borderRadius: radius.card, paddingVertical: 26, paddingHorizontal: 20, alignItems: 'center' }}>
              <T v="section" center>{t('Nothing here yet')}</T>
              <T center style={{ marginTop: 6, marginBottom: 14 }}>{t('When you record something of this kind, it will gather here.')}</T>
              <Button small variant="secondary" label={t('Show everything')} onPress={() => setFilter('all')} style={{ alignSelf: 'center' }} />
            </View>
          ) : null}
        </FadeUp>
      )}
    </Screen>
  );
}

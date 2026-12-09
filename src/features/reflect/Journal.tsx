import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Button, Card, EmptyState, FadeUp, Field, Gap, IconButton, Overline, PillTabs, Row, T } from '@/components/ui';
import { AREAS } from '@/content/library';
import { getLang, t } from '@/i18n';
import { dayKey, fmtHijri, fmtTime, fromKey, HIJRI_MONTHS, MONTHS, MONTHS_SHORT, todayKey, toHijri, WEEKDAYS, WEEKDAYS_SHORT } from '@/lib/dates';
import type { Entry } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { entryExcerpt, entrySearchText } from './shared';

const WEEK_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** The Hijri month(s) a Gregorian month spans: "Jumādā al-Ākhirah – Rajab 1448". */
function hijriSpan(y: number, m: number, offset: number) {
  const a = toHijri(new Date(y, m, 1), offset), b = toHijri(new Date(y, m + 1, 0), offset);
  const name = (h: typeof a) => t(HIJRI_MONTHS[h.month - 1]);
  if (a.year !== b.year) return `${name(a)} ${a.year} – ${name(b)} ${b.year}`;
  if (a.month !== b.month) return `${name(a)} – ${name(b)} ${b.year}`;
  return `${name(a)} ${a.year}`;
}

export function EntryCard({ e, showDate }: { e: Entry; showDate?: boolean }) {
  const { c } = useTheme();
  const d = fromKey(e.date);
  const time = fmtTime(new Date(e.createdAt));
  const isM = e.type === 'muhasaba';
  return (
    <Card pad={16} onPress={() => router.push(`/entry/${e.id}`)}>
      <Row gap={14} align="flex-start">
        <View style={{ width: 38, alignItems: 'center' }}>
          <Overline color={c.ink3} style={{ letterSpacing: 1 }}>{t(WEEKDAYS_SHORT[d.getDay()])}</Overline>
          <T v="section" style={{ fontSize: 26, lineHeight: 30 }}>{d.getDate()}</T>
        </View>
        <View style={{ flex: 1 }}>
          <Row gap={8}>
            <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: isM ? c.sageTint : c.sand }}>
              <Text style={{ fontFamily: fonts.sansMedium, fontSize: 11.5, color: isM ? c.ink : c.ink2 }}>{t(isM ? 'Muhasaba' : 'Note')}</Text>
            </View>
            <T v="caption" color={c.ink3}>{showDate ? `${d.getDate()} ${t(MONTHS_SHORT[d.getMonth()])} · ${time}` : time}</T>
          </Row>
          <T v="section" style={{ fontSize: 20, lineHeight: 26, marginTop: 6 }}>{isM ? t(e.title) : e.title}</T>
          <T numberOfLines={2} style={{ marginTop: 2 }}>{entryExcerpt(e)}</T>
        </View>
      </Row>
    </Card>
  );
}

export function Journal() {
  const { c } = useTheme();
  const entries = useStore(s => s.entries);
  const areas = useStore(s => s.settings.areas);
  const hOffset = useStore(s => s.settings.hijriOffset);
  const today = todayKey();
  const t0 = fromKey(today);
  const [cal, setCal] = useState({ y: t0.getFullYear(), m: t0.getMonth() });
  const [selDay, setSelDay] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  const filters = useMemo(() => [
    { id: 'all', label: 'All' }, { id: 'muhasaba', label: 'Muhasaba' }, { id: 'note', label: 'Notes' },
    ...areas.map(id => AREAS.find(a => a.id === id)).filter((a): a is NonNullable<typeof a> => !!a).map(a => ({ id: a.id, label: a.label })),
  ], [areas]);

  const monthName = t(MONTHS[cal.m]);
  const qq = query.trim().toLowerCase();
  const inMonth = (e: Entry) => { const d = fromKey(e.date); return d.getFullYear() === cal.y && d.getMonth() === cal.m; };
  const matchesFilter = (e: Entry) => filter === 'all' || (filter === 'muhasaba' && e.type === 'muhasaba') || (filter === 'note' && e.type === 'note') || e.areas.includes(filter);

  let list = entries.filter(matchesFilter);
  if (qq) list = list.filter(e => entrySearchText(e).includes(qq));
  else { list = list.filter(inMonth); if (selDay) list = list.filter(e => fromKey(e.date).getDate() === selDay); }

  const shift = (dir: number) => { let m = cal.m + dir, y = cal.y; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } setCal({ y, m }); setSelDay(null); };
  const offset = (new Date(cal.y, cal.m, 1).getDay() + 6) % 7;
  const dim = new Date(cal.y, cal.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const monthEntries = entries.filter(inMonth);
  const selKey = selDay ? dayKey(new Date(cal.y, cal.m, selDay)) : null;

  const listLabel = qq ? t(list.length === 1 ? '{n} result across all months' : '{n} results across all months', { n: list.length })
    : selDay ? `${t(WEEKDAYS[new Date(cal.y, cal.m, selDay).getDay()])}, ${selDay} ${monthName} · ${fmtHijri(toHijri(new Date(cal.y, cal.m, selDay), hOffset))}`
    : `${monthName} ${cal.y} · ${t(list.length === 1 ? '{n} entry' : '{n} entries', { n: list.length })}`;

  const newNote = (date?: string) => router.push(date ? `/entry/new?date=${date}` : '/entry/new');

  let empty: { icon: string; title: string; body: string; cta: string; action: () => void };
  if (qq) empty = { icon: 'search_off', title: t('Nothing matches “{q}”', { q: query.trim() }), body: t('Try a different word, or clear the search to see everything you’ve written.'), cta: t('Clear search'), action: () => setQuery('') };
  else if (selDay) empty = { icon: 'nights_stay', title: t('Nothing written on {day} {month}', { day: selDay, month: monthName }), body: t('That’s alright. Every evening is a new beginning.'), cta: t('Write a note'), action: () => newNote(selKey ?? undefined) };
  else if (filter !== 'all') empty = { icon: 'filter_alt_off', title: t('No entries with this filter'), body: t('Nothing in {month} matches. Try another month or filter.', { month: monthName }), cta: t('Show all entries'), action: () => setFilter('all') };
  else empty = { icon: 'auto_stories', title: t('No entries in {month} {year}', { month: monthName, year: cal.y }), body: t('When you reflect or write a note, it will appear here — kept privately on this device.'), cta: t('Write a note'), action: () => newNote() };

  return (
    <FadeUp>
      <Row justify="space-between" align="flex-start">
        <View style={{ flex: 1 }}>
          <T v="title">{t('Journal')}</T>
          <Row gap={6} style={{ marginTop: 4 }}>
            <Icon name="lock" size={14} color={c.ink3} />
            <T v="caption" color={c.ink3}>{t(entries.length === 1 ? 'Private · {n} entry' : 'Private · {n} entries', { n: entries.length })}</T>
          </Row>
        </View>
        <Button label={t('New note')} iconLeft="add" small variant="secondary" onPress={() => newNote(selKey ?? undefined)} />
      </Row>
      <Gap h={16} />

      <View>
        <Field serif={false} value={query} onChangeText={setQuery} placeholder={t('Search your reflections')} accessibilityLabel={t('Search your reflections')} returnKeyType="search" autoCorrect={false}
          style={{ borderRadius: 999, paddingLeft: 44, paddingRight: query ? 44 : 16 }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 16, top: 0, bottom: 0, justifyContent: 'center' }}><Icon name="search" size={19} color={c.ink3} /></View>
        {query ? <View style={{ position: 'absolute', right: 2, top: 0, bottom: 0, justifyContent: 'center' }}><IconButton name="close" tone="plain" a11y={t('Clear search')} onPress={() => setQuery('')} /></View> : null}
      </View>
      <Gap h={12} />
      <PillTabs small items={filters.map(f => ({ ...f, label: t(f.label) }))} value={filter} onChange={setFilter} />
      <Gap h={16} />

      {!qq ? (
        <Card pad={18}>
          <Row justify="space-between">
            <View style={{ flex: 1 }}>
              <T v="section" style={{ fontSize: 20 }}>{`${monthName} ${cal.y}`}</T>
              <T v="caption" color={c.ink3} style={{ fontSize: 12, marginTop: 1 }}>{hijriSpan(cal.y, cal.m, hOffset)}</T>
            </View>
            <Row gap={6}>
              <IconButton name="chevron_left" size={36} a11y={t('Previous month')} onPress={() => shift(-1)} />
              <IconButton name="chevron_right" size={36} a11y={t('Next month')} onPress={() => shift(1)} />
            </Row>
          </Row>
          <Row gap={0} style={{ marginTop: 12 }}>
            {WEEK_LETTERS.map((l, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', fontFamily: fonts.sansSemi, fontSize: 11, color: c.ink3 }}>{getLang() === 'en' ? l : t(WEEKDAYS_SHORT[(i + 1) % 7])}</Text>)}
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
            {cells.map((n, i) => {
              if (n === null) return <View key={i} style={{ width: `${100 / 7}%`, height: 54 }} />;
              const key = dayKey(new Date(cal.y, cal.m, n));
              const h = toHijri(new Date(cal.y, cal.m, n), hOffset);
              const es = monthEntries.filter(e => e.date === key);
              const hasM = es.some(e => e.type === 'muhasaba');
              const sel = selDay === n, isToday = key === today;
              return (
                <View key={i} style={{ width: `${100 / 7}%`, height: 54, alignItems: 'center', justifyContent: 'center' }}>
                  <Pressable onPress={() => setSelDay(sel ? null : n)} hitSlop={3} accessibilityRole="button" accessibilityState={{ selected: sel }}
                    accessibilityLabel={`${n} ${monthName}, ${h.day} ${t(HIJRI_MONTHS[h.month - 1])}${es.length ? `, ${t(es.length === 1 ? '{n} entry' : '{n} entries', { n: es.length })}` : ''}`}
                    style={{ width: 42, height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.forest : 'transparent', borderWidth: 1, borderColor: isToday && !sel ? c.forest : 'transparent' }}>
                    <Text style={{ fontFamily: isToday || sel ? fonts.sansBold : fonts.sansMedium, fontSize: 14, color: sel ? c.onForest : c.ink }}>{n}</Text>
                    <Text style={{ fontFamily: h.day === 1 ? fonts.sansSemi : fonts.sansMedium, fontSize: 9.5, lineHeight: 12, color: sel ? c.onForest : h.day === 1 ? c.goldInk : c.ink3 }}>{h.day}</Text>
                    <View style={{ width: 4, height: 4, borderRadius: 2, marginTop: 2, backgroundColor: es.length ? (sel ? c.onForest : hasM ? c.gold : c.sage) : 'transparent' }} />
                  </Pressable>
                </View>
              );
            })}
          </View>
          <Row justify="space-between" style={{ marginTop: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.line }}>
            <Row gap={14}>
              <Row gap={6}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.gold }} /><T v="caption" color={c.ink3}>{t('Muhasaba')}</T></Row>
              <Row gap={6}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.sage }} /><T v="caption" color={c.ink3}>{t('Note')}</T></Row>
            </Row>
            {selDay ? (
              <Pressable onPress={() => setSelDay(null)} hitSlop={12} accessibilityRole="button"><Text style={{ fontFamily: fonts.sansSemi, fontSize: 12.5, color: c.forest }}>{t('Show whole month')}</Text></Pressable>
            ) : null}
          </Row>
        </Card>
      ) : null}

      <Gap h={20} />
      <Overline color={c.ink3}>{listLabel}</Overline>
      <Gap h={10} />
      {list.length ? (
        <View style={{ gap: 10 }}>{list.map(e => <EntryCard key={e.id} e={e} showDate={!!qq} />)}</View>
      ) : (
        <EmptyState icon={empty.icon} title={empty.title} body={empty.body} action={<Button label={empty.cta} small variant="secondary" onPress={empty.action} style={{ alignSelf: 'center' }} />} />
      )}
    </FadeUp>
  );
}

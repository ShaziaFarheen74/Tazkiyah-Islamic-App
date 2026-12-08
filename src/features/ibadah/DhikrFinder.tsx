import React, { useDeferredValue, useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { toast } from '@/components/Feedback';
import { Button, Chip, ChipRows, EmptyState, Gap, Notice, SearchField, T } from '@/components/ui';
import type { AsmaName, DuaCat, LibDua } from '@/content/types';
import { t } from '@/i18n';
import { MAX_ARABIC, MAX_TITLE } from '@/store/dhikr';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { usePosted } from '@/lib/postedContent';
import { CAT_META, DHIKR_CHIPS, findInLibrary, goalTitle, libraryItem, overlineFor, type CatFilter } from './library';
import { LibraryCard, NAMES_SOURCE, NameGrid, ShowMore } from './LibraryCards';

const PAGE = 8;
const NAMES_PAGE = 24;
/** What the section shows before anything is typed: one from each of the most-asked-for kinds. */
const FEATURED = ['kalimah-tayyibah', 'sayyid-istighfar', 'salawat-short'];

/** Arabic for a goal: whole if it fits, otherwise cut at a word boundary. */
function goalArabic(ar: string): string {
  const flat = ar.replace(/\s+/g, ' ').trim();
  if (flat.length <= MAX_ARABIC) return flat;
  const cut = flat.slice(0, MAX_ARABIC - 1);
  return `${cut.slice(0, cut.lastIndexOf(' '))} …`;
}
const nameTitle = (n: AsmaName) => {
  const full = `${n.tr} (${n.en})`;
  return full.length <= MAX_TITLE ? full : n.tr;
};

/**
 * "Find a remembrance": search the verified library and add one to My dhikr goals with a tap.
 * Nothing is added while typing — only when "Add to dhikr" is pressed.
 */
export function DhikrFinder() {
  const { c } = useTheme();
  const goals = useStore(s => s.customDhikrGoals);
  const addDhikrGoal = useStore(s => s.addDhikrGoal);
  const removeDhikrGoal = useStore(s => s.removeDhikrGoal);
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query);
  const [cat, setCat] = useState<CatFilter>('all');
  const [limit, setLimit] = useState(PAGE);
  const [showAll, setShowAll] = useState(false);

  const typed = !!q.trim();
  const postedVersion = usePosted(s => s.version);
  const res = useMemo(() => findInLibrary(q, cat, 'dhikr'), [q, cat, postedVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const browsing = !typed && cat === 'all' && !showAll;
  const items: LibDua[] = browsing ? FEATURED.map(libraryItem).filter((d): d is LibDua => !!d) : res.items.slice(0, limit);
  const names = cat === 'names' ? res.names.slice(0, Math.max(limit, NAMES_PAGE)) : typed && cat === 'all' ? res.names.slice(0, 6) : [];
  const nothing = typed && res.items.length === 0 && res.names.length === 0;

  const activeByTitle = useMemo(() => new Map(goals.filter(g => g.status === 'active').map(g => [g.title, g.id])), [goals]);

  const add = (title: string, arabicText: string | undefined, targetCount: number | null) => {
    const id = addDhikrGoal({ title, arabicText, targetCount });
    toast(t('Added to My dhikr goals'), () => { removeDhikrGoal(id); });
  };
  const action = (title: string, arabic: string | undefined, target: number | null, label: string) => {
    const existing = activeByTitle.get(title);
    if (existing) {
      return <Button small variant="secondary" iconLeft="check" label={t('Added · Open')} a11y={t('{name} is in My dhikr goals. Open its counter', { name: label })} onPress={() => router.push(`/dhikr/${existing}`)} />;
    }
    return <Button small iconLeft="add" label={t('Add to dhikr')} a11y={t('Add {name} to My dhikr goals', { name: label })} onPress={() => add(title, arabic, target)} />;
  };

  const choose = (k: CatFilter) => { setCat(k); setLimit(PAGE); };

  return (
    <View>
      <T v="section">{t('Find a remembrance')}</T>
      <T style={{ marginTop: 4, marginBottom: 12 }}>{t('Search by name or meaning — “kalima tayyaba”, “sayyidul istighfar”, “durood”, “peace of heart”. Every one is from the Qur’an or Sunnah, with its source.')}</T>
      <SearchField value={query} onChangeText={v => { setQuery(v); setLimit(PAGE); }} placeholder={t('Search dhikr — kalima, istighfār, durood…')} a11y={t('Search remembrances')} />
      <Gap h={12} />
      <ChipRows selectedIndex={DHIKR_CHIPS.indexOf(cat)}>
        {DHIKR_CHIPS.map(k => <Chip key={k} small label={k === 'all' ? t('All') : t(CAT_META[k as DuaCat].dhikrLabel)} selected={k === cat} onPress={() => choose(k)} />)}
      </ChipRows>
      <Gap h={14} />

      {typed && !res.exact && !nothing ? <View style={{ marginBottom: 12 }}><Notice tone="card">{t('No exact match for “{q}” — showing the closest remembrances.', { q: q.trim() })}</Notice></View> : null}

      {nothing ? (
        <EmptyState icon="search" title={t('Nothing found yet')} body={t('We couldn’t find “{q}”. Try another spelling or a meaning (forgiveness, praise, blessings), or choose “All”.', { q: q.trim() })} />
      ) : null}

      {cat !== 'names' ? (
        <View style={{ gap: 12 }}>
          {items.map(d => (
            <LibraryCard key={d.id} d={d} overline={overlineFor(d, DHIKR_CHIPS)}
              action={action(goalTitle(d), goalArabic(d.ar), d.dhikr ?? null, t(d.title))} />
          ))}
          {browsing ? (
            <Button small variant="secondary" iconLeft="expand_more" label={t('Show all {n} remembrances', { n: res.items.length })} onPress={() => setShowAll(true)} style={{ alignSelf: 'center' }} />
          ) : (
            <ShowMore hidden={res.items.length - items.length} noun="remembrances" onPress={() => setLimit(l => l + PAGE)} />
          )}
        </View>
      ) : null}

      {names.length > 0 ? (
        <View style={{ marginTop: cat === 'names' ? 0 : 16 }}>
          {cat !== 'names' ? <T v="section" style={{ marginBottom: 10 }}>{t('Names of Allah')}</T> : (
            <T v="caption" color={c.ink3} style={{ marginBottom: 10 }}>{typed
              ? t('{n} of 99 names for “{q}”. Add one to call on Allah by it (“Yā …”).', { n: res.names.length, q: q.trim() })
              : t('{n} of 99 names. Add one to call on Allah by it (“Yā …”).', { n: res.names.length })}</T>
          )}
          <NameGrid names={names} action={n => action(nameTitle(n), n.ar, null, n.tr)} />
          {cat === 'names' ? <ShowMore hidden={res.names.length - names.length} noun="names" onPress={() => setLimit(l => Math.max(l, NAMES_PAGE) + NAMES_PAGE)} /> : null}
          <View style={{ marginTop: 12 }}><Notice>{t(NAMES_SOURCE)}</Notice></View>
        </View>
      ) : null}
    </View>
  );
}

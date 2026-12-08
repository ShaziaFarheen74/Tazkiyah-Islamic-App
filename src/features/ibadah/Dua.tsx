import React, { useDeferredValue, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Sheet, toast } from '@/components/Feedback';
import { Button, Card, Chip, ChipRows, EmptyState, Field, Gap, Notice, PrivateLine, Row, SearchField, T } from '@/components/ui';
import type { DuaCat, LibDua } from '@/content/types';
import { t, tTitle } from '@/i18n';
import { citeText } from '@/i18n/cite';
import { fmtShort, todayKey } from '@/lib/dates';
import { buildIndex, search } from '@/lib/search';
import type { Dua as DuaT } from '@/store/types';
import { uid, useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { usePosted } from '@/lib/postedContent';
import { CAT_META, DUA_CHIPS, duaCopyText, findInLibrary, librarySize, overlineFor, type CatFilter } from './library';
import { LibraryCard, NAMES_SOURCE, NameGrid, ShowMore } from './LibraryCards';

const BASE_CATS = ['Family', 'Forgiveness', 'Guidance', 'Health', 'Gratitude'];
const PAGE = 12;
const NAMES_PAGE = 24;
type Filter = CatFilter | 'mine';
type Draft = { id: string | null; title: string; cat: string; text: string; src?: string };

/** The "My duʿāʾs" category that each library category corresponds to. */
const CAT_TO_MINE: Record<DuaCat, string> = {
  forgiveness: 'Forgiveness', provision: 'Health', nafs: 'Guidance', kalimah: CAT_META.kalimah.dhikrLabel,
  salawat: CAT_META.salawat.dhikrLabel, names: CAT_META.names.dhikrLabel, hardship: CAT_META.hardship.dhikrLabel, morning: CAT_META.morning.dhikrLabel,
};

/** Which of "My duʿāʾs" categories a library duʿāʾ lands in when saved. */
function myCat(d: LibDua): string {
  if (d.tags?.includes('family')) return 'Family';
  if (d.tags?.includes('gratitude')) return 'Gratitude';
  return d.cats[0] ? CAT_TO_MINE[d.cats[0]] : 'Guidance';
}

export function Dua() {
  const { c } = useTheme();
  const duas = useStore(s => s.duas);
  const savedDua = useStore(s => s.savedDua);
  const edit = useStore(s => s.edit);
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query);
  const [cat, setCat] = useState<Filter>('all');
  const [limit, setLimit] = useState(PAGE);
  const [draft, setDraft] = useState<Draft | null>(null);

  const typed = !!q.trim();
  const libCat: CatFilter = cat === 'mine' ? 'all' : cat;
  const postedVersion = usePosted(s => s.version);
  const lib = useMemo(() => findInLibrary(q, libCat, 'dua'), [q, libCat, postedVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The person's own duʿāʾs, matched with the same forgiving search. */
  const mine = useMemo(() => {
    if (!typed) return duas;
    const idx = buildIndex(duas.map(d => ({ id: d.id, fields: [{ text: d.title, w: 5 }, { text: d.cat, w: 3 }, { text: d.text, w: 2 }], ar: d.text })));
    const res = search(idx, q);
    if (!res.exact) return [];
    const byId = new Map(duas.map(d => [d.id, d]));
    return res.hits.map(h => byId.get(h.id)).filter((d): d is DuaT => !!d);
  }, [duas, q, typed]);

  const copyOf = (id: string) => duas.find(d => d.src === id);
  const isSaved = (id: string) => !!copyOf(id) || !!savedDua[id];

  const choose = (f: Filter) => { setCat(f); setLimit(PAGE); };
  const onQuery = (v: string) => { setQuery(v); setLimit(PAGE); };

  /** "Save to My Duʿāʾs": a private copy with the full text and its source, so it stands on its own. */
  const toggleSave = (d: LibDua) => {
    const copy = copyOf(d.id);
    if (copy || savedDua[d.id]) {
      const idx = copy ? duas.findIndex(x => x.id === copy.id) : -1;
      const hadFlag = !!savedDua[d.id];
      if (copy) edit(['duas'], (arr: DuaT[]) => arr.filter(x => x.id !== copy.id));
      if (hadFlag) edit(['savedDua', d.id], () => false);
      toast(t('Removed from My duʿāʾs'), () => {
        if (copy) edit(['duas'], (arr: DuaT[]) => { const a = arr.slice(); a.splice(Math.max(0, idx), 0, copy); return a; });
        if (hadFlag) edit(['savedDua', d.id], () => true);
      });
      return;
    }
    const id = uid();
    const next: DuaT = { id, title: d.title, cat: myCat(d), text: duaCopyText(d), updated: todayKey(), src: d.id };
    edit(['duas'], (arr: DuaT[]) => [next, ...(arr ?? [])]);
    toast(t('Saved to My duʿāʾs'), () => edit(['duas'], (arr: DuaT[]) => arr.filter(x => x.id !== id)));
  };

  const save = () => {
    if (!draft) return;
    const title = draft.title.trim(), text = draft.text.trim();
    if (!title && !text) return;
    const next: DuaT = { id: draft.id ?? uid(), title: title || t('Untitled duʿāʾ'), cat: draft.cat, text, updated: todayKey(), ...(draft.src ? { src: draft.src } : {}) };
    edit(['duas'], (arr: DuaT[]) => (draft.id ? arr.map(d => (d.id === draft.id ? next : d)) : [next, ...(arr ?? [])]));
    setDraft(null);
    toast(t('Duʿāʾ saved'));
  };
  const remove = () => {
    if (!draft?.id) return;
    const idx = duas.findIndex(d => d.id === draft.id); if (idx < 0) return;
    const removed = duas[idx];
    edit(['duas'], (arr: DuaT[]) => arr.filter(d => d.id !== removed.id));
    setDraft(null);
    toast(t('Duʿāʾ deleted'), () => edit(['duas'], (arr: DuaT[]) => { const a = arr.slice(); a.splice(idx, 0, removed); return a; }));
  };

  const newDraft = (title = '') => setDraft({ id: null, title, cat: 'Family', text: '' });

  /** While writing a new duʿāʾ, show what the library already holds for those words. */
  const draftQuery = draft && !draft.id ? (draft.title.trim() || draft.text.trim().slice(0, 60)) : '';
  const suggestions = useMemo(() => {
    if (draftQuery.length < 3) return [];
    const r = findInLibrary(draftQuery, 'all', 'dua');
    return r.exact ? r.items.slice(0, 3) : [];
  }, [draftQuery, postedVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  const chips: { id: Filter; label: string }[] = [
    { id: 'all', label: t('All') },
    { id: 'mine', label: duas.length ? t('My duʿāʾs · {n}', { n: duas.length }) : t('My duʿāʾs') },
    ...DUA_CHIPS.filter(x => x !== 'all').map(x => ({ id: x as Filter, label: t(CAT_META[x as DuaCat].label) })),
  ];
  const selectedIndex = chips.findIndex(x => x.id === cat);

  /** Under a category chip, the person's own duʿāʾs filed under the matching category come first. */
  const mineShown = cat === 'all' || cat === 'mine' ? mine : mine.filter(d => d.cat === CAT_TO_MINE[cat]);
  const showMine = cat === 'mine' || mineShown.length > 0;
  const showLibrary = cat !== 'mine';
  const items = lib.items.slice(0, limit);
  const names = lib.names.slice(0, cat === 'names' ? Math.max(limit, NAMES_PAGE) : 8);
  const nothing = showLibrary && typed && lib.items.length === 0 && lib.names.length === 0 && mineShown.length === 0;

  return (
    <View>
      <T v="title">{t('Duʿāʾ (personal prayer)')}</T>
      <T style={{ marginTop: 6 }}>{t('Your own words to Allah, and {n} prayers, each with its source: from the Qur’an and Sunnah (the Prophet’s ﷺ practice), with the few traditional ones clearly marked.', { n: librarySize() })}</T>
      <Gap h={16} />

      <SearchField value={query} onChangeText={onQuery} placeholder={t('Search — istighfār, anxiety, rabbi inni…')} a11y={t('Search duʿāʾs')} />
      <Gap h={12} />
      <ChipRows selectedIndex={selectedIndex} max={5}>
        {chips.map(x => <Chip key={x.id} small label={x.label} selected={x.id === cat} onPress={() => choose(x.id)} />)}
      </ChipRows>
      <Button small variant="secondary" iconLeft="add" label={t('New duʿāʾ')} style={{ marginTop: 14 }} onPress={() => newDraft()} />
      <Gap h={18} />

      {showMine ? (
        <View>
          <T v="section">{typed ? t('In your duʿāʾs') : cat === 'all' || cat === 'mine' ? t('My duʿāʾs') : t('My duʿāʾs · {category}', { category: t(CAT_META[cat].label) })}</T>
          <Gap h={10} />
          {mineShown.length === 0 ? (
            <Card tone="quiet" pad={18}>
              <T center>{typed ? t('None of your duʿāʾs mention “{q}”.', { q: q.trim() }) : t('No duʿāʾs saved yet. Write your own, or save one from the library. Allah hears every word, written or not.')}</T>
            </Card>
          ) : (
            <View style={{ gap: 12 }}>
              {mineShown.map(d => (
                <Card key={d.id} onPress={() => setDraft({ id: d.id, title: d.title, cat: d.cat, text: d.text, src: d.src })} pad={18}>
                  <Row justify="space-between">
                    <Chip tone="tag" label={t(d.cat)} />
                    <T v="caption" color={c.ink3}>{fmtShort(d.updated)}</T>
                  </Row>
                  <T v="section" style={{ fontSize: 19, marginTop: 8 }}>{tTitle(d.title)}</T>
                  {d.text ? <T style={{ marginTop: 6 }} numberOfLines={6}>{d.text}</T> : null}
                </Card>
              ))}
            </View>
          )}
          {duas.length > 0 ? <PrivateLine text={t('Sensitive · encrypted · never read by the assistant')} /> : null}
          {showLibrary ? <Gap h={28} /> : null}
        </View>
      ) : null}

      {showLibrary ? (
        <View>
          <T v="section">{cat === 'names' ? t('The Most Beautiful Names') : t('From the Qur’an and Sunnah')}</T>
          <T v="caption" style={{ marginTop: 2, marginBottom: 12 }}>
            {cat === 'names'
              ? (typed
                ? t('{n} of 99 names for “{q}”. Type above to find a name by its meaning.', { n: lib.names.length, q: q.trim() })
                : t('{n} of 99 names. Type above to find a name by its meaning.', { n: lib.names.length }))
              : t('Sources you can trust: every duʿāʾ shows its reference and grade, and says so plainly when it is weak or not from a ḥadīth. Save the ones you return to.')}
          </T>

          {typed && !lib.exact && !nothing ? (
            <View style={{ marginBottom: 12 }}><Notice tone="card">{t('No exact match for “{q}” — showing the closest duʿāʾs.', { q: q.trim() })}</Notice></View>
          ) : null}

          {nothing ? (
            <EmptyState icon="search" title={t('Nothing found yet')}
              body={t('We couldn’t find “{q}” in this list. Try another word (forgiveness, health, worry), choose “All”, or write it as your own duʿāʾ.', { q: q.trim() })}
              action={<Button small iconLeft="edit" label={t('Write it as my duʿāʾ')} onPress={() => newDraft(q.trim())} />} />
          ) : null}

          {cat === 'names' ? (
            <View>
              <NameGrid names={names} />
              <ShowMore hidden={lib.names.length - names.length} noun="names" onPress={() => setLimit(l => Math.max(l, NAMES_PAGE) + NAMES_PAGE)} />
              <View style={{ marginTop: 14 }}><Notice>{t(NAMES_SOURCE)}</Notice></View>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              {items.map(d => {
                const saved = isSaved(d.id);
                return (
                  <LibraryCard key={d.id} d={d} overline={overlineFor(d, DUA_CHIPS)}
                    action={<Button small variant={saved ? 'primary' : 'secondary'} iconLeft={saved ? 'bookmark' : 'bookmark_add'} label={saved ? t('Saved to My Duʿāʾs') : t('Save to My Duʿāʾs')}
                      a11y={saved ? t('Saved. Remove {title} from My duʿāʾs', { title: t(d.title) }) : t('Save {title} to My duʿāʾs', { title: t(d.title) })} onPress={() => toggleSave(d)} />} />
                );
              })}
              <ShowMore hidden={lib.items.length - items.length} noun="duʿāʾs" onPress={() => setLimit(l => l + PAGE)} />
              {cat === 'all' && typed && names.length > 0 ? (
                <View style={{ marginTop: 16 }}>
                  <T v="section">{t('Names of Allah')}</T>
                  <Gap h={10} />
                  <NameGrid names={names} />
                  <View style={{ marginTop: 12 }}><Notice>{t(NAMES_SOURCE)}</Notice></View>
                </View>
              ) : null}
            </View>
          )}
        </View>
      ) : null}

      <Sheet visible={!!draft} onClose={() => setDraft(null)}>
        {draft ? (
          <View>
            <T v="section">{draft.id ? t('Edit duʿāʾ') : t('A new duʿāʾ')}</T>
            <Gap h={12} />
            <Field serif={false} value={draft.title} onChangeText={v => setDraft(d => d && { ...d, title: v })} placeholder={t('A short title — e.g. For Mama’s health')} accessibilityLabel={t('Title')} />
            {suggestions.length > 0 ? (
              <View style={{ marginTop: 12, gap: 8 }}>
                <T v="caption" color={c.ink3}>{t('Already in the library — save it with its source:')}</T>
                {suggestions.map(s => {
                  const saved = isSaved(s.id);
                  return (
                    <Card key={s.id} tone="quiet" pad={12}>
                      <T v="label">{t(s.title)}</T>
                      <T v="caption" color={c.ink3} style={{ marginTop: 2 }}>{citeText(s.cite)}</T>
                      <Button small variant={saved ? 'text' : 'secondary'} iconLeft={saved ? 'bookmark' : 'bookmark_add'} label={saved ? t('Already saved') : t('Save from library')} disabled={saved}
                        style={{ marginTop: 8 }} onPress={() => { toggleSave(s); setDraft(null); }} />
                    </Card>
                  );
                })}
              </View>
            ) : null}
            <Row gap={8} wrap style={{ marginVertical: 12 }}>
              {Array.from(new Set([...BASE_CATS, draft.cat])).map(x => <Chip key={x} small label={t(x)} selected={draft.cat === x} onPress={() => setDraft(d => d && { ...d, cat: x })} />)}
            </Row>
            <Field multiline value={draft.text} onChangeText={v => setDraft(d => d && { ...d, text: v })} placeholder={t('Yā Allah…')} accessibilityLabel={t('Your duʿāʾ')} minHeight={140} />
            <PrivateLine text={t('Sensitive · encrypted · never read by the assistant')} />
            <Row gap={8} justify="space-between" style={{ marginTop: 16 }}>
              {draft.id ? <Button small variant="text" iconLeft="delete" label={t('Delete')} onPress={remove} /> : <View />}
              <Row gap={8}>
                <Button small variant="secondary" label={t('Cancel')} onPress={() => setDraft(null)} />
                <Button small label={t('Save')} onPress={save} disabled={!draft.title.trim() && !draft.text.trim()} />
              </Row>
            </Row>
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

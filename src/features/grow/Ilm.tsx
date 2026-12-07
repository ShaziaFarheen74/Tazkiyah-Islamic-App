import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Button, Card, Chip, Field, Gap, Notice, Overline, PrivateLine, Row, T } from '@/components/ui';
import { ILM, ILMCATS } from '@/content/library';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, screenPadding } from '@/theme/tokens';
import { plural, SearchField, writeAbout } from './shared';

export function Ilm() {
  const { c } = useTheme();
  const saved = useStore(s => s.ilmSaved);
  const reflections = useStore(s => s.ilmReflections);
  const edit = useStore(s => s.edit);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const [onlySaved, setOnlySaved] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const savedCount = Object.values(saved).filter(Boolean).length;
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ILM.filter(x => (cat === 'All' || x.cat === cat) && (!onlySaved || saved[x.id]) && (!q || [x.title, x.body, x.quote, x.cite, x.cat].join(' ').toLowerCase().includes(q)));
  }, [query, cat, onlySaved, saved]);
  const clear = () => { setQuery(''); setCat('All'); setOnlySaved(false); };

  return (
    <View>
      <T v="title">ʿIlm (knowledge) library</T>
      <T style={{ marginTop: 8, marginBottom: 14 }}>Short, sourced lessons with a reflection to carry with you.</T>
      <Card tone="outline" pad={12} r={radius.input} style={{ marginBottom: 14 }}>
        <Notice icon="fact_check">Every reference is real and traceable. Scholarly review is noted on each lesson. Rah-e-Tazkiyah never generates rulings.</Notice>
      </Card>
      <SearchField value={query} onChangeText={setQuery} placeholder="Search lessons, sources, names" />
      <Gap h={12} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -screenPadding, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: screenPadding, gap: 8 }}>
        <Chip small icon="bookmark" label={`Saved · ${savedCount}`} selected={onlySaved} onPress={() => setOnlySaved(v => !v)} />
        {['All', ...ILMCATS].map(k => <Chip small key={k} label={k} selected={cat === k} onPress={() => setCat(k)} />)}
      </ScrollView>
      <Overline color={c.ink3} style={{ marginTop: 16, marginBottom: 10 }}>{plural(list.length, 'lesson')}</Overline>

      <View style={{ gap: 12 }}>
        {list.map(x => {
          const isOpen = open === x.id;
          const isSaved = !!saved[x.id];
          return (
            <Card key={x.id} pad={18}>
              <Row align="flex-start" gap={10}>
                <Pressable style={{ flex: 1 }} onPress={() => setOpen(isOpen ? null : x.id)} accessibilityRole="button" accessibilityState={{ expanded: isOpen }} accessibilityLabel={`${x.cat}: ${x.title}`}>
                  <Overline>{x.cat}</Overline>
                  <T v="section" style={{ marginTop: 3, fontSize: 21, lineHeight: 27 }}>{x.title}</T>
                </Pressable>
                <Pressable onPress={() => edit(['ilmSaved', x.id], (v: boolean) => !v)} hitSlop={10} accessibilityRole="button" accessibilityLabel={isSaved ? `Remove ${x.title} from saved` : `Save ${x.title}`} accessibilityState={{ selected: isSaved }}
                  style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.surface2 : 'transparent' })}>
                  <Icon name="bookmark" size={21} color={isSaved ? c.goldInk : c.ink3} filled={isSaved} />
                </Pressable>
              </Row>
              <T style={{ marginTop: 8 }}>{x.body}</T>
              {isOpen ? (
                <View style={{ marginTop: 14 }}>
                  <View style={{ backgroundColor: c.surface2, borderRadius: radius.tile, padding: 14 }}>
                    <T v="writing" italic style={{ fontSize: 17, lineHeight: 25 }}>{x.quote}</T>
                  </View>
                  <T v="caption" color={c.ink} style={{ marginTop: 10 }}>{x.cite}</T>
                  <T v="caption" color={c.ink3}>{x.grade}</T>
                  <View style={{ marginTop: 14, borderWidth: 1, borderColor: c.line2, borderRadius: radius.tile, padding: 14 }}>
                    <Row gap={10} align="flex-start"><Icon name="edit_note" size={18} color={c.forest} /><T v="writing" style={{ flex: 1, fontSize: 17, lineHeight: 24 }}>{x.prompt}</T></Row>
                    <Field multiline value={reflections[x.id] ?? ''} onChangeText={t => edit(['ilmReflections', x.id], () => t)} placeholder="Write privately…" accessibilityLabel={`My reflection on ${x.title}`} minHeight={84} style={{ marginTop: 12 }} />
                    <PrivateLine />
                    <Button small variant="secondary" label="Reflect on this" iconLeft="edit" onPress={() => writeAbout(x.title)} style={{ marginTop: 12 }} />
                  </View>
                </View>
              ) : null}
              <Row justify="space-between" style={{ marginTop: 14 }}>
                <Row gap={5}><Icon name="pending" size={15} color={c.goldInk} /><T v="caption" color={c.goldInk}>Review pending</T></Row>
                <Pressable onPress={() => setOpen(isOpen ? null : x.id)} hitSlop={12} accessibilityRole="button" accessibilityState={{ expanded: isOpen }} accessibilityLabel={`Source and reflection for ${x.title}`}>
                  <Row gap={2}><T v="caption" color={c.forest} style={{ fontSize: 12.5 }}>Source & reflection</T><Icon name={isOpen ? 'expand_less' : 'expand_more'} size={18} color={c.forest} /></Row>
                </Pressable>
              </Row>
            </Card>
          );
        })}
      </View>

      {list.length === 0 ? (
        <View style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: c.line2, borderRadius: radius.card, paddingVertical: 28, paddingHorizontal: 20, alignItems: 'center' }}>
          <Icon name="search_off" size={26} color={c.ink3} />
          <T v="section" center style={{ marginTop: 10 }}>No lessons match</T>
          <T center style={{ marginTop: 4, marginBottom: 16 }}>Try a different word, or browse everything.</T>
          <Button small variant="secondary" label="Show the whole library" onPress={clear} style={{ alignSelf: 'center' }} />
        </View>
      ) : null}
    </View>
  );
}

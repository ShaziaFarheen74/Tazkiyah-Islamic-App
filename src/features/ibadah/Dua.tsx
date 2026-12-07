import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Sheet, toast } from '@/components/Feedback';
import { Button, Card, Chip, Field, Gap, PillTabs, PrivateLine, Row, SourceCard, T } from '@/components/ui';
import { ADUA } from '@/content/library';
import { fmtShort, todayKey } from '@/lib/dates';
import type { Dua as DuaT } from '@/store/types';
import { uid, useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';

const BASE_CATS = ['Family', 'Forgiveness', 'Guidance', 'Health', 'Gratitude'];
type Draft = { id: string | null; title: string; cat: string; text: string };

export function Dua() {
  const { c } = useTheme();
  const duas = useStore(s => s.duas);
  const savedDua = useStore(s => s.savedDua);
  const edit = useStore(s => s.edit);
  const [cat, setCat] = useState('All');
  const [draft, setDraft] = useState<Draft | null>(null);

  const cats = useMemo(() => {
    const extra = duas.map(d => d.cat).filter(x => x && !BASE_CATS.includes(x));
    return ['All', ...BASE_CATS, ...Array.from(new Set(extra))];
  }, [duas]);
  const shown = cat === 'All' ? duas : duas.filter(d => d.cat === cat);

  const save = () => {
    if (!draft) return;
    const title = draft.title.trim(), text = draft.text.trim();
    if (!title && !text) return;
    const next: DuaT = { id: draft.id ?? uid(), title: title || 'Untitled duʿāʾ', cat: draft.cat, text, updated: todayKey() };
    edit(['duas'], (arr: DuaT[]) => (draft.id ? arr.map(d => (d.id === draft.id ? next : d)) : [next, ...(arr ?? [])]));
    setDraft(null);
    toast('Duʿāʾ saved');
  };
  const remove = () => {
    if (!draft?.id) return;
    const idx = duas.findIndex(d => d.id === draft.id); if (idx < 0) return;
    const removed = duas[idx];
    edit(['duas'], (arr: DuaT[]) => arr.filter(d => d.id !== removed.id));
    setDraft(null);
    toast('Duʿāʾ deleted', () => edit(['duas'], (arr: DuaT[]) => { const a = arr.slice(); a.splice(idx, 0, removed); return a; }));
  };

  return (
    <View>
      <T v="title">Duʿāʾ (personal prayer)</T>
      <T style={{ marginTop: 6 }}>Your own words to Allah, and prayers from the Qur’an and Sunnah (the Prophet’s ﷺ practice).</T>
      <Button small variant="secondary" iconLeft="add" label="New duʿāʾ" style={{ marginTop: 14 }} onPress={() => setDraft({ id: null, title: '', cat: cat === 'All' ? 'Family' : cat, text: '' })} />
      <Gap h={16} />

      <PillTabs small items={cats.map(x => ({ id: x, label: x }))} value={cat} onChange={setCat} />
      <Gap h={14} />

      {shown.length === 0 ? (
        <Card tone="quiet" pad={18}><T center>No duʿāʾs in this category yet. Allah hears every word, written or not.</T></Card>
      ) : (
        <View style={{ gap: 12 }}>
          {shown.map(d => (
            <Card key={d.id} onPress={() => setDraft({ id: d.id, title: d.title, cat: d.cat, text: d.text })} pad={18}>
              <Row justify="space-between">
                <Chip tone="tag" label={d.cat} />
                <T v="caption" color={c.ink3}>{fmtShort(d.updated)}</T>
              </Row>
              <T v="section" style={{ fontSize: 19, marginTop: 8 }}>{d.title}</T>
              {d.text ? <T style={{ marginTop: 6 }}>{d.text}</T> : null}
            </Card>
          ))}
        </View>
      )}
      {duas.length > 0 ? <PrivateLine text="Sensitive · encrypted · never read by the assistant" /> : null}

      <Gap h={28} />
      <T v="section">From the Qur’an and Sunnah</T>
      <T v="caption" style={{ marginTop: 2, marginBottom: 12 }}>Each with its full reference. Save the ones you return to.</T>
      <View style={{ gap: 12 }}>
        {ADUA.map(a => {
          const saved = !!savedDua[a.id];
          return (
            <SourceCard key={a.id} arabic={a.ar} quote={a.en} cite={a.cite} grade={a.grade}>
              <Button small variant={saved ? 'primary' : 'secondary'} iconLeft="bookmark" label={saved ? 'Saved' : 'Save'} a11y={saved ? `Saved. Remove ${a.cite} from saved` : `Save ${a.cite}`} style={{ alignSelf: 'flex-end', marginTop: 12 }}
                onPress={() => edit(['savedDua', a.id], (v: boolean) => !v)} />
            </SourceCard>
          );
        })}
      </View>

      <Sheet visible={!!draft} onClose={() => setDraft(null)}>
        {draft ? (
          <View>
            <T v="section">{draft.id ? 'Edit duʿāʾ' : 'A new duʿāʾ'}</T>
            <Gap h={12} />
            <Field serif={false} value={draft.title} onChangeText={v => setDraft(d => d && { ...d, title: v })} placeholder="A short title — e.g. For Mama’s health" accessibilityLabel="Title" />
            <Row gap={8} wrap style={{ marginVertical: 12 }}>
              {BASE_CATS.map(x => <Chip key={x} small label={x} selected={draft.cat === x} onPress={() => setDraft(d => d && { ...d, cat: x })} />)}
            </Row>
            <Field multiline value={draft.text} onChangeText={v => setDraft(d => d && { ...d, text: v })} placeholder="Yā Allah…" accessibilityLabel="Your duʿāʾ" minHeight={140} />
            <PrivateLine text="Sensitive · encrypted · never read by the assistant" />
            <Row gap={8} justify="space-between" style={{ marginTop: 16 }}>
              {draft.id ? <Button small variant="text" iconLeft="delete" label="Delete" onPress={remove} /> : <View />}
              <Row gap={8}>
                <Button small variant="secondary" label="Cancel" onPress={() => setDraft(null)} />
                <Button small label="Save" onPress={save} disabled={!draft.title.trim() && !draft.text.trim()} />
              </Row>
            </Row>
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

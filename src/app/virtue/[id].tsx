import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Arabic, BackPill, Button, Card, EmptyState, FadeUp, Field, Gap, Overline, PrivateLine, Row, Screen, SourceCard, T } from '@/components/ui';
import { VIRTUES } from '@/content/library';
import { PromptRow, writeAbout } from '@/features/grow/shared';
import { addDays, fmtShort, todayKey } from '@/lib/dates';
import type { Dated } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

const back = () => (router.canGoBack() ? router.back() : router.replace('/grow?section=akhlaq'));
const isDayKey = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export default function VirtueScreen() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const V = VIRTUES.find(v => v.id === id);
  const notes = useStore(s => (id ? s.vNotes[id] : undefined)) ?? [];
  const weekly = useStore(s => (id ? s.vWeekly[id] : undefined)) ?? '';
  const edit = useStore(s => s.edit);
  const setIntention = useStore(s => s.setIntention);
  const [draft, setDraft] = useState('');

  if (!V) return <Screen><BackPill label="Growth" onPress={back} /><Gap h={24} /><EmptyState icon="spa" title="This quality isn’t here" body="Return to Growth to choose another." /></Screen>;

  const addNote = () => { const t = draft.trim(); if (!t) return; edit(['vNotes', V.id], (v: Dated[] = []) => [{ text: t, date: todayKey() }, ...v]); setDraft(''); };
  const removeNote = (i: number) => {
    const item = notes[i];
    edit(['vNotes', V.id], (v: Dated[]) => v.filter((_, j) => j !== i));
    toast('Note deleted', () => edit(['vNotes', V.id], (v: Dated[] = []) => { const a = v.slice(); a.splice(Math.min(i, a.length), 0, item); return a; }));
  };
  const setTomorrow = (text: string) => { setIntention(addDays(todayKey(), 1), text, `virtue:${V.id}`); toast('Set as tomorrow’s intention'); };

  return (
    <Screen>
      <BackPill label="Growth" onPress={back} />
      <Gap h={16} />
      <FadeUp>
        <Card tone="quiet" pad={22} r={radius.hero}>
          <Arabic size={V.ar.length > 5 ? 34 : 46} style={{ textAlign: 'left' }}>{V.ar}</Arabic>
          <T v="display" style={{ fontSize: 40, lineHeight: 44, marginTop: 2 }}>{V.name}</T>
          <T v="caption" style={{ marginTop: 6, fontSize: 13 }}>{V.en}</T>
          <T v="writing" color={c.ink} style={{ marginTop: 14, fontSize: 17, lineHeight: 26 }}>{V.desc}</T>
        </Card>

        {V.example ? (
          <Card tone="sage" pad={18} style={{ marginTop: 12 }}>
            <Overline color={c.forest}>In everyday life</Overline>
            <T color={c.ink} style={{ marginTop: 6 }}>{V.example}</T>
          </Card>
        ) : null}

        <T v="section" style={{ marginTop: 28, marginBottom: 12 }}>From the sources</T>
        <View style={{ gap: 10 }}>
          {V.refs.map(r => <SourceCard key={r.cite} tone="surface" kind={r.kind} quote={r.text} cite={r.cite} grade={r.tr} />)}
        </View>

        <T v="section" style={{ marginTop: 28, marginBottom: 12 }}>Reflect on this</T>
        <View style={{ gap: 10 }}>
          {V.prompts.map(p => <PromptRow key={p} text={p} onPress={() => writeAbout(p)} />)}
        </View>

        <T v="section" style={{ marginTop: 28, marginBottom: 12 }}>Practise this week</T>
        <View style={{ gap: 10 }}>
          {V.ex.map(x => (
            <Card key={x.text} tone="sage" pad={16} r={radius.tile}>
              <T color={c.ink}>{x.text}</T>
              {x.src ? <T v="caption" color={c.ink3} style={{ marginTop: 4 }}>{x.src}</T> : null}
              <Pressable onPress={() => setTomorrow(x.text)} accessibilityRole="button" accessibilityLabel={`Set as tomorrow’s intention: ${x.text}`}
                style={({ pressed }) => ({ marginTop: 12, minHeight: 44, borderRadius: 999, borderWidth: 1, borderColor: c.forest, backgroundColor: pressed ? c.surface : 'transparent', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                <Icon name="flag" size={16} color={c.forest} />
                <T v="label" color={c.forest} style={{ fontSize: 13.5 }}>Set as tomorrow’s intention</T>
              </Pressable>
            </Card>
          ))}
        </View>

        <Card pad={18} style={{ marginTop: 28 }}>
          <T v="section">This week with this quality</T>
          <T v="caption" style={{ marginTop: 2, marginBottom: 12 }}>Your weekly reflection — where did you see it, or miss it?</T>
          <Field multiline value={weekly} onChangeText={t => edit(['vWeekly', V.id], () => t)} placeholder="This week I noticed…" accessibilityLabel={`This week with ${V.name}`} style={{ backgroundColor: c.surface2 }} />
          <PrivateLine />
        </Card>

        <T v="section" style={{ marginTop: 28, marginBottom: 4 }}>Your notes</T>
        {notes.length ? notes.map((n, i) => (
          <Row key={`${n.date}-${i}`} gap={12} align="flex-start" style={{ paddingVertical: 14, borderTopWidth: 1, borderTopColor: c.line }}>
            <View style={{ flex: 1 }}>
              <T v="writing" style={{ fontSize: 17, lineHeight: 25 }}>{n.text}</T>
              <T v="caption" color={c.ink3} style={{ marginTop: 4 }}>{isDayKey(n.date) ? fmtShort(n.date) : n.date}</T>
            </View>
            <Pressable onPress={() => removeNote(i)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Delete note" style={{ paddingTop: 4 }}><Icon name="close" size={17} color={c.ink3} /></Pressable>
          </Row>
        )) : <T color={c.ink3} style={{ paddingVertical: 10 }}>Nothing here yet. Notes you add stay private to you.</T>}
        <Gap h={8} />
        <Field multiline value={draft} onChangeText={setDraft} placeholder="Add a private note…" accessibilityLabel="Add a private note" minHeight={76} />
        <Row justify="flex-end" style={{ marginTop: 10 }}>
          <Button small label="Add" disabled={!draft.trim()} onPress={addNote} />
        </Row>
      </FadeUp>
    </Screen>
  );
}

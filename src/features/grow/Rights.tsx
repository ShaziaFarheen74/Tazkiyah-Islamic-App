import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Card, Check, Chip, Field, Gap, PrivateLine, Row, SectionTitle, T } from '@/components/ui';
import { MENDTYPES, RCATS, RPROMPTS } from '@/content/library';
import { todayKey } from '@/lib/dates';
import type { Mend } from '@/store/types';
import { uid, useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { screenPadding } from '@/theme/tokens';
import { InlineAdd, writeAbout } from './shared';

export function Rights() {
  const { c } = useTheme();
  const rNotes = useStore(s => s.rNotes);
  const mend = useStore(s => s.mend);
  const edit = useStore(s => s.edit);
  const [cat, setCat] = useState(RCATS[0].id);
  const [type, setType] = useState(MENDTYPES[0].id);
  const [text, setText] = useState('');
  const RC = RCATS.find(r => r.id === cat) ?? RCATS[0];
  const MT = (id: string) => MENDTYPES.find(m => m.id === id) ?? MENDTYPES[0];
  const openItems = mend.filter(m => !m.done), doneItems = mend.filter(m => m.done);

  const add = () => { const t = text.trim(); if (!t) return; edit(['mend'], (v: Mend[] = []) => [{ id: uid(), type, t, done: false, date: todayKey() }, ...v]); setText(''); };
  const toggle = (id: string) => edit(['mend'], (v: Mend[]) => v.map(m => (m.id === id ? { ...m, done: !m.done } : m)));
  const remove = (id: string) => {
    const idx = mend.findIndex(m => m.id === id); if (idx < 0) return;
    const item = mend[idx];
    edit(['mend'], (v: Mend[]) => v.filter(m => m.id !== id));
    toast('Removed from your plan', () => edit(['mend'], (v: Mend[]) => { const a = v.slice(); a.splice(Math.min(idx, a.length), 0, item); return a; }));
  };

  return (
    <View>
      <T v="title">Rights & relationships</T>
      <T style={{ marginTop: 8, marginBottom: 14 }}>Reflect on what you owe the people around you — and make a private plan to put things right.</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -screenPadding, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: screenPadding, gap: 8 }}>
        {RCATS.map(r => <Chip small key={r.id} icon={r.icon} label={r.label} selected={cat === r.id} onPress={() => setCat(r.id)} />)}
      </ScrollView>
      <Gap h={14} />

      <Card pad={18}>
        <T v="section">{RC.label}</T>
        <View style={{ marginTop: 8 }}>
          {RPROMPTS.map(p => (
            <Pressable key={p} onPress={() => writeAbout(p)} accessibilityRole="button" accessibilityLabel={`Write about: ${p}`}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line, opacity: pressed ? 0.6 : 1 })}>
              <T color={c.ink} style={{ flex: 1 }}>{p}</T>
              <Icon name="edit" size={15} color={c.ink3} />
            </Pressable>
          ))}
        </View>
        <Field multiline value={rNotes[cat] ?? ''} onChangeText={t => edit(['rNotes', cat], () => t)} placeholder="What comes to mind?" accessibilityLabel={`Private notes about ${RC.label}`} style={{ marginTop: 14, backgroundColor: c.surface2 }} />
        <PrivateLine text="Sensitive · kept private" />
      </Card>

      <Gap h={24} />
      <SectionTitle title="Make things right" sub="Your private action plan" />
      <Card pad={18}>
        {openItems.length ? openItems.map((m, i) => (
          <Row key={m.id} gap={12} style={{ minHeight: 56, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
            <Check on={false} onPress={() => toggle(m.id)} a11y={`Mark done: ${m.t}`} />
            <View style={{ flex: 1 }}>
              <T color={c.ink}>{m.t}</T>
              <Row gap={5} style={{ marginTop: 2 }}><Icon name={MT(m.type).icon} size={13} color={c.ink3} /><T v="caption" color={c.ink3}>{MT(m.type).label}</T></Row>
            </View>
            <Pressable onPress={() => remove(m.id)} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Remove: ${m.t}`}><Icon name="close" size={17} color={c.ink3} /></Pressable>
          </Row>
        )) : <T italic v="writing" color={c.ink2} style={{ fontSize: 17, paddingVertical: 6 }}>Nothing outstanding. Alḥamdulillāh.</T>}

        <View style={{ borderTopWidth: 1, borderTopColor: c.line, marginTop: 10, paddingTop: 14 }}>
          <Row gap={8} wrap>
            {MENDTYPES.map(t => <Chip small key={t.id} icon={t.icon} label={t.label} selected={type === t.id} onPress={() => setType(t.id)} />)}
          </Row>
          <Gap h={10} />
          <InlineAdd value={text} onChangeText={setText} placeholder="e.g. Apologise to Sara for snapping" action="Add" onSubmit={add} />
        </View>

        {doneItems.length ? (
          <View style={{ marginTop: 16 }}>
            <T v="overline" color={c.ink3}>Done</T>
            {doneItems.map(m => (
              <Row key={m.id} gap={12} style={{ minHeight: 48, paddingVertical: 8 }}>
                <Check on onPress={() => toggle(m.id)} a11y={`Mark not done: ${m.t}`} />
                <T color={c.ink3} style={{ flex: 1, textDecorationLine: 'line-through' }}>{m.t}</T>
                <Pressable onPress={() => remove(m.id)} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Remove: ${m.t}`}><Icon name="close" size={17} color={c.ink3} /></Pressable>
              </Row>
            ))}
          </View>
        ) : null}
      </Card>
    </View>
  );
}

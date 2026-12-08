import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Card, Check, Chip, ChipRows, Field, Gap, PrivateLine, Row, SectionTitle, T } from '@/components/ui';
import { MENDTYPES, RCATS, RPROMPTS } from '@/content/library';
import { t } from '@/i18n';
import { todayKey } from '@/lib/dates';
import type { Mend } from '@/store/types';
import { uid, useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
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

  const add = () => { const s = text.trim(); if (!s) return; edit(['mend'], (v: Mend[] = []) => [{ id: uid(), type, t: s, done: false, date: todayKey() }, ...v]); setText(''); };
  const toggle = (id: string) => edit(['mend'], (v: Mend[]) => v.map(m => (m.id === id ? { ...m, done: !m.done } : m)));
  const remove = (id: string) => {
    const idx = mend.findIndex(m => m.id === id); if (idx < 0) return;
    const item = mend[idx];
    edit(['mend'], (v: Mend[]) => v.filter(m => m.id !== id));
    toast(t('Removed from your plan'), () => edit(['mend'], (v: Mend[]) => { const a = v.slice(); a.splice(Math.min(idx, a.length), 0, item); return a; }));
  };

  return (
    <View>
      <T v="title">{t('Rights & relationships')}</T>
      <T style={{ marginTop: 8, marginBottom: 14 }}>{t('Reflect on what you owe the people around you — and make a private plan to put things right.')}</T>
      <ChipRows selectedIndex={RCATS.findIndex(r => r.id === cat)}>
        {RCATS.map(r => <Chip small key={r.id} icon={r.icon} label={t(r.label)} selected={cat === r.id} onPress={() => setCat(r.id)} />)}
      </ChipRows>
      <Gap h={14} />

      <Card pad={18}>
        <T v="section">{t(RC.label)}</T>
        <View style={{ marginTop: 8 }}>
          {RPROMPTS.map(p => (
            <Pressable key={p} onPress={() => writeAbout(t(p))} accessibilityRole="button" accessibilityLabel={t('Write about: {text}', { text: t(p) })}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line, opacity: pressed ? 0.6 : 1 })}>
              <T color={c.ink} style={{ flex: 1 }}>{t(p)}</T>
              <Icon name="edit" size={15} color={c.ink3} />
            </Pressable>
          ))}
        </View>
        <Field multiline value={rNotes[cat] ?? ''} onChangeText={v => edit(['rNotes', cat], () => v)} placeholder={t('What comes to mind?')} accessibilityLabel={t('Private notes about {topic}', { topic: t(RC.label) })} style={{ marginTop: 14, backgroundColor: c.surface2 }} />
        <PrivateLine text={t('Sensitive · kept private')} />
      </Card>

      <Gap h={24} />
      <SectionTitle title={t('Make things right')} sub={t('Your private action plan')} />
      <Card pad={18}>
        {openItems.length ? openItems.map((m, i) => (
          <Row key={m.id} gap={12} style={{ minHeight: 56, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
            <Check on={false} onPress={() => toggle(m.id)} a11y={t('Mark done: {item}', { item: m.t })} />
            <View style={{ flex: 1 }}>
              <T color={c.ink}>{m.t}</T>
              <Row gap={5} style={{ marginTop: 2 }}><Icon name={MT(m.type).icon} size={13} color={c.ink3} /><T v="caption" color={c.ink3}>{t(MT(m.type).label)}</T></Row>
            </View>
            <Pressable onPress={() => remove(m.id)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Remove: {item}', { item: m.t })}><Icon name="close" size={17} color={c.ink3} /></Pressable>
          </Row>
        )) : <T italic v="writing" color={c.ink2} style={{ fontSize: 17, paddingVertical: 6 }}>{t('Nothing outstanding. Alḥamdulillāh.')}</T>}

        <View style={{ borderTopWidth: 1, borderTopColor: c.line, marginTop: 10, paddingTop: 14 }}>
          <Row gap={8} wrap>
            {MENDTYPES.map(m => <Chip small key={m.id} icon={m.icon} label={t(m.label)} selected={type === m.id} onPress={() => setType(m.id)} />)}
          </Row>
          <Gap h={10} />
          <InlineAdd value={text} onChangeText={setText} placeholder={t('e.g. Apologise to Sara for snapping')} action={t('Add')} onSubmit={add} />
        </View>

        {doneItems.length ? (
          <View style={{ marginTop: 16 }}>
            <T v="overline" color={c.ink3}>{t('Done')}</T>
            {doneItems.map(m => (
              <Row key={m.id} gap={12} style={{ minHeight: 48, paddingVertical: 8 }}>
                <Check on onPress={() => toggle(m.id)} a11y={t('Mark not done: {item}', { item: m.t })} />
                <T color={c.ink3} style={{ flex: 1, textDecorationLine: 'line-through' }}>{m.t}</T>
                <Pressable onPress={() => remove(m.id)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Remove: {item}', { item: m.t })}><Icon name="close" size={17} color={c.ink3} /></Pressable>
              </Row>
            ))}
          </View>
        ) : null}
      </Card>
    </View>
  );
}

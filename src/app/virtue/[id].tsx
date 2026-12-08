import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Arabic, BackPill, Button, Card, EmptyState, FadeUp, Field, Gap, Overline, PrivateLine, Row, Screen, SourceCard, T } from '@/components/ui';
import { VIRTUES } from '@/content/library';
import { PromptRow, writeAbout } from '@/features/grow/shared';
import { t } from '@/i18n';
import { citeText } from '@/i18n/cite';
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

  if (!V) return <Screen><BackPill label={t('Growth')} onPress={back} /><Gap h={24} /><EmptyState icon="spa" title={t('This quality isn’t here')} body={t('Return to Growth to choose another.')} /></Screen>;

  const addNote = () => { const text = draft.trim(); if (!text) return; edit(['vNotes', V.id], (v: Dated[] = []) => [{ text, date: todayKey() }, ...v]); setDraft(''); };
  const removeNote = (i: number) => {
    const item = notes[i];
    edit(['vNotes', V.id], (v: Dated[]) => v.filter((_, j) => j !== i));
    toast(t('Note deleted'), () => edit(['vNotes', V.id], (v: Dated[] = []) => { const a = v.slice(); a.splice(Math.min(i, a.length), 0, item); return a; }));
  };
  const setTomorrow = (text: string) => { setIntention(addDays(todayKey(), 1), text, `virtue:${V.id}`); toast(t('Set as tomorrow’s intention')); };

  return (
    <Screen>
      <BackPill label={t('Growth')} onPress={back} />
      <Gap h={16} />
      <FadeUp>
        <Card tone="quiet" pad={22} r={radius.hero}>
          <Arabic size={V.ar.length > 5 ? 34 : 46} style={{ textAlign: 'left' }}>{V.ar}</Arabic>
          <T v="display" style={{ fontSize: 40, lineHeight: 44, marginTop: 2 }}>{t(V.name)}</T>
          <T v="caption" style={{ marginTop: 6, fontSize: 13 }}>{t(V.en)}</T>
          <T v="writing" color={c.ink} style={{ marginTop: 14, fontSize: 17, lineHeight: 26 }}>{t(V.desc)}</T>
        </Card>

        {V.example ? (
          <Card tone="sage" pad={18} style={{ marginTop: 12 }}>
            <Overline color={c.forest}>{t('In everyday life')}</Overline>
            <T color={c.ink} style={{ marginTop: 6 }}>{t(V.example)}</T>
          </Card>
        ) : null}

        <T v="section" style={{ marginTop: 28, marginBottom: 12 }}>{t('From the sources')}</T>
        <View style={{ gap: 10 }}>
          {V.refs.map(r => <SourceCard key={r.cite} tone="surface" kind={t(r.kind)} quote={t(r.text)} cite={citeText(r.cite)} grade={citeText(r.tr, r.text)} />)}
        </View>

        <T v="section" style={{ marginTop: 28, marginBottom: 12 }}>{t('Reflect on this')}</T>
        <View style={{ gap: 10 }}>
          {V.prompts.map(p => <PromptRow key={p} text={t(p)} onPress={() => writeAbout(t(p))} />)}
        </View>

        <T v="section" style={{ marginTop: 28, marginBottom: 12 }}>{t('Practise this week')}</T>
        <View style={{ gap: 10 }}>
          {V.ex.map(x => (
            <Card key={x.text} tone="sage" pad={16} r={radius.tile}>
              <T color={c.ink}>{t(x.text)}</T>
              {x.src ? <T v="caption" color={c.ink3} style={{ marginTop: 4 }}>{citeText(x.src)}</T> : null}
              <Pressable onPress={() => setTomorrow(t(x.text))} accessibilityRole="button" accessibilityLabel={t('Set as tomorrow’s intention: {text}', { text: t(x.text) })}
                style={({ pressed }) => ({ marginTop: 12, minHeight: 44, borderRadius: 999, borderWidth: 1, borderColor: c.forest, backgroundColor: pressed ? c.surface : 'transparent', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                <Icon name="flag" size={16} color={c.forest} />
                <T v="label" color={c.forest} style={{ fontSize: 13.5 }}>{t('Set as tomorrow’s intention')}</T>
              </Pressable>
            </Card>
          ))}
        </View>

        <Card pad={18} style={{ marginTop: 28 }}>
          <T v="section">{t('This week with this quality')}</T>
          <T v="caption" style={{ marginTop: 2, marginBottom: 12 }}>{t('Your weekly reflection — where did you see it, or miss it?')}</T>
          <Field multiline value={weekly} onChangeText={text => edit(['vWeekly', V.id], () => text)} placeholder={t('This week I noticed…')} accessibilityLabel={t('This week with {name}', { name: t(V.name) })} style={{ backgroundColor: c.surface2 }} />
          <PrivateLine />
        </Card>

        <T v="section" style={{ marginTop: 28, marginBottom: 4 }}>{t('Your notes')}</T>
        {notes.length ? notes.map((n, i) => (
          <Row key={`${n.date}-${i}`} gap={12} align="flex-start" style={{ paddingVertical: 14, borderTopWidth: 1, borderTopColor: c.line }}>
            <View style={{ flex: 1 }}>
              <T v="writing" style={{ fontSize: 17, lineHeight: 25 }}>{n.text}</T>
              <T v="caption" color={c.ink3} style={{ marginTop: 4 }}>{isDayKey(n.date) ? fmtShort(n.date) : n.date}</T>
            </View>
            <Pressable onPress={() => removeNote(i)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Delete note')} style={{ paddingTop: 4 }}><Icon name="close" size={17} color={c.ink3} /></Pressable>
          </Row>
        )) : <T color={c.ink3} style={{ paddingVertical: 10 }}>{t('Nothing here yet. Notes you add stay private to you.')}</T>}
        <Gap h={8} />
        <Field multiline value={draft} onChangeText={setDraft} placeholder={t('Add a private note…')} accessibilityLabel={t('Add a private note')} minHeight={76} />
        <Row justify="flex-end" style={{ marginTop: 10 }}>
          <Button small label={t('Add')} disabled={!draft.trim()} onPress={addNote} />
        </Row>
      </FadeUp>
    </Screen>
  );
}

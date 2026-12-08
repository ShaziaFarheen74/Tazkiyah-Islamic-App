import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Arabic, Button, Card, Check, Field, Gap, Notice, Overline, Row, T } from '@/components/ui';
import { VIRTUES } from '@/content/library';
import { t } from '@/i18n';
import { todayKey } from '@/lib/dates';
import type { PlanStep } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, shadow } from '@/theme/tokens';
import { Grid, HALF, InlineAdd } from './shared';

export function Akhlaq() {
  const { c } = useTheme();
  const plan = useStore(s => s.plan);
  const vNotes = useStore(s => s.vNotes);
  const edit = useStore(s => s.edit);
  const today = todayKey();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [step, setStep] = useState('');
  const showEditor = editing || !plan.text;

  const savePlan = () => { edit(['plan', 'text'], () => draft.trim()); setEditing(false); };
  const addStep = () => { const s = step.trim(); if (!s) return; edit(['plan', 'steps'], (v: PlanStep[] = []) => [...v, { t: s, doneOn: null }]); setStep(''); };
  const toggle = (i: number) => edit(['plan', 'steps', i, 'doneOn'], (v: string | null) => (v === today ? null : today));
  const remove = (i: number) => {
    const removed = plan.steps[i];
    edit(['plan', 'steps'], (v: PlanStep[]) => v.filter((_, j) => j !== i));
    toast(t('Step removed'), () => edit(['plan', 'steps'], (v: PlanStep[]) => { const a = v.slice(); a.splice(i, 0, removed); return a; }));
  };

  return (
    <View>
      <Overline>{t('Akhlāq (good character)')}</Overline>
      <T v="title" style={{ marginTop: 4 }}>{t('Qualities to grow into')}</T>
      <T style={{ marginTop: 8 }}>{t('Fourteen qualities from the Qur’an and Sunnah (the Prophet’s ﷺ practice) — each with its meaning, sources, a practical example and small ways to practise it. Nothing here measures your faith; only Allah knows the heart.')}</T>
      <Gap h={20} />

      <View style={{ borderWidth: 1.2, borderColor: c.forest, borderRadius: radius.card, padding: 18, backgroundColor: c.surface }}>
        <Row justify="space-between">
          <Overline>{t('My improvement plan')}</Overline>
          {!showEditor ? (
            <Pressable onPress={() => { setDraft(plan.text); setEditing(true); }} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Edit my improvement plan')}><T v="caption" color={c.forest} style={{ textDecorationLine: 'underline' }}>{t('Edit')}</T></Pressable>
          ) : null}
        </Row>
        {!showEditor ? (
          <T v="writing" style={{ marginTop: 10, fontSize: 20, lineHeight: 28 }}>{plan.text}</T>
        ) : (
          <View style={{ marginTop: 10 }}>
            <Field multiline value={draft} onChangeText={setDraft} placeholder={t('I want to become…')} accessibilityLabel={t('My improvement plan')} minHeight={76} />
            <Row gap={8} justify="flex-end" style={{ marginTop: 10 }}>
              {plan.text ? <Button small variant="secondary" label={t('Cancel')} onPress={() => setEditing(false)} /> : null}
              <Button small label={t('Save')} disabled={!draft.trim()} onPress={savePlan} />
            </Row>
          </View>
        )}
        <View style={{ marginTop: 12 }}>
          {plan.steps.map((s, i) => {
            const on = s.doneOn === today;
            return (
              <Row key={`${s.t}-${i}`} gap={12} style={{ minHeight: 48, borderTopWidth: 1, borderTopColor: c.line, paddingVertical: 8 }}>
                <Check on={on} onPress={() => toggle(i)} a11y={s.t} />
                <Pressable style={{ flex: 1 }} onPress={() => toggle(i)} accessibilityElementsHidden importantForAccessibility="no"><T color={c.ink}>{s.t}</T></Pressable>
                <Pressable onPress={() => remove(i)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Remove step: {step}', { step: s.t })}><Icon name="close" size={17} color={c.ink3} /></Pressable>
              </Row>
            );
          })}
        </View>
        <Gap h={10} />
        <InlineAdd value={step} onChangeText={setStep} placeholder={t('Add a small, practical step')} action={t('Add')} onSubmit={addStep} />
        <T v="caption" color={c.ink3} style={{ marginTop: 10 }}>{t('Ticks reset each day. They are reminders, not a score.')}</T>
      </View>

      <Gap h={20} />
      <Grid>
        {VIRTUES.map(v => {
          const n = (vNotes[v.id] ?? []).length;
          return (
            <Pressable key={v.id} onPress={() => router.push(`/virtue/${v.id}`)} accessibilityRole="button" accessibilityLabel={`${t(v.name)}, ${t(v.en)}`}
              style={({ pressed }) => [{ width: HALF, backgroundColor: c.surface, borderRadius: radius.card, borderWidth: 1, borderColor: pressed ? c.gold : c.line, padding: 16, minHeight: 150, justifyContent: 'flex-end', transform: [{ scale: pressed ? 0.98 : 1 }] }, shadow.card]}>
              <Arabic size={v.ar.length > 5 ? 25 : 36} style={{ marginBottom: 2 }}>{v.ar}</Arabic>
              <T v="section" style={{ fontSize: 20, lineHeight: 25 }}>{t(v.name)}</T>
              <T v="caption" style={{ marginTop: 2 }}>{t(v.en).split(' · ')[0]}</T>
              <Row gap={5} style={{ marginTop: 10 }}><Icon name="edit_note" size={14} color={c.ink3} /><T v="caption" color={c.ink3}>{n ? t(n === 1 ? '{n} personal note' : '{n} personal notes', { n }) : t('No notes yet')}</T></Row>
            </Pressable>
          );
        })}
      </Grid>
      <Gap h={18} />
      <Card tone="quiet" pad={14} r={radius.tile}>
        <Notice icon="verified">{t('Every Qur’an and ḥadīth (saying of the Prophet ﷺ) reference carries its full citation and is reviewed by qualified scholars before publishing. Qur’an translations: Sahih International.')}</Notice>
      </Card>
    </View>
  );
}

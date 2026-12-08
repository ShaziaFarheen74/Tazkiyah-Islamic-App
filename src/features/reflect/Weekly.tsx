import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, Card, Chip, Divider, FadeUp, Field, Gap, IconButton, Notice, Overline, Row, T } from '@/components/ui';
import { AREAS } from '@/content/library';
import { t } from '@/i18n';
import { ReflectionMirrorCard } from '@/features/assistant/ReflectionMirrorCard';
import { WritingAids } from '@/features/reflect/WritingAids';
import { fromKey, MONTHS, todayKey, weekKeys, weekStartKey, WEEKDAYS_SHORT } from '@/lib/dates';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { track } from '@/lib/usage';

const longDay = (k: string) => { const d = fromKey(k); return `${d.getDate()} ${t(MONTHS[d.getMonth()])}`; };

export function Weekly() {
  const { c } = useTheme();
  const today = todayKey();
  const ws = weekStartKey(today);
  const days = weekKeys(ws);
  const entries = useStore(s => s.entries);
  const saved = useStore(s => s.weekly[ws]);
  const saveWeekly = useStore(s => s.saveWeekly);

  const [obs, setObs] = useState(saved?.obs ?? '');
  const [ach, setAch] = useState<string[]>(saved?.ach ?? []);
  const [newAch, setNewAch] = useState('');
  const [nextAreas, setNextAreas] = useState<string[]>(saved?.nextAreas ?? []);
  const [nextInt, setNextInt] = useState(saved?.nextInt ?? '');
  // Reload when the saved review changes underneath us (e.g. a restored backup) or the week rolls over.
  const loadedKey = `${ws}|${saved?.savedAt ?? ''}`;
  const [loaded, setLoaded] = useState(loadedKey);
  if (loaded !== loadedKey) { setLoaded(loadedKey); setObs(saved?.obs ?? ''); setAch(saved?.ach ?? []); setNextAreas(saved?.nextAreas ?? []); setNextInt(saved?.nextInt ?? ''); }

  const reflected = days.map(k => entries.some(e => e.type === 'muhasaba' && e.date === k));
  const count = reflected.filter(Boolean).length;
  const weekEntries = entries.filter(e => e.date >= days[0] && e.date <= days[6]);
  const areaCounts = AREAS.map(a => ({ ...a, n: weekEntries.filter(e => e.areas.includes(a.id)).length })).filter(a => a.n > 0).sort((a, b) => b.n - a.n);

  const addAch = () => { const text = newAch.trim(); if (!text) return; setAch(a => [...a, text]); setNewAch(''); };
  const save = () => {
    const pending = newAch.trim();
    const list = pending ? [...ach, pending] : ach;
    if (pending) { setAch(list); setNewAch(''); }
    track('weekly_saved');
    saveWeekly(ws, { obs: obs.trim(), ach: list, nextAreas, nextInt: nextInt.trim(), savedAt: new Date().toISOString() });
    toast(t('Weekly reflection saved'));
  };

  return (
    <FadeUp>
      <Overline>{t('Weekly reflection')}</Overline>
      <T v="title" style={{ marginTop: 6 }}>{`${longDay(days[0])} – ${longDay(days[6])}`}</T>
      <T style={{ marginTop: 8 }}>{t('Look back gently. Step forward with intention.')}</T>
      <Gap h={20} />

      <Card>
        <Overline color={c.ink3}>{t('Evenings you reflected')}</Overline>
        <Row gap={10} align="flex-end" style={{ marginTop: 6 }}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 44, lineHeight: 48, color: c.ink }}>{count}</Text>
          <T style={{ marginBottom: 8 }}>{t('of 7 evenings')}</T>
        </Row>
        <Row gap={0} justify="space-between" style={{ marginTop: 14 }}>
          {days.map((k, i) => {
            const isToday = k === today, r = reflected[i];
            return (
              <View key={k} style={{ alignItems: 'center', gap: 6, flex: 1 }} accessible accessibilityLabel={r ? t('{day} {date}, reflected', { day: t(WEEKDAYS_SHORT[i]), date: fromKey(k).getDate() }) : isToday ? t('{day} {date}, today', { day: t(WEEKDAYS_SHORT[i]), date: fromKey(k).getDate() }) : `${t(WEEKDAYS_SHORT[i])} ${fromKey(k).getDate()}`}>
                <Text style={{ fontFamily: fonts.sansMedium, fontSize: 11, color: isToday ? c.ink : c.ink3 }}>{t(WEEKDAYS_SHORT[i])}</Text>
                <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: r ? c.sage : 'transparent', borderWidth: r ? 1 : isToday ? 1.5 : 1, borderStyle: !r && isToday ? 'dashed' : 'solid', borderColor: r ? c.sage : isToday ? c.gold : c.line2 }}>
                  {r ? <Icon name="check" size={16} color={c.sageInk} /> : null}
                </View>
                <Text style={{ fontFamily: fonts.sansMedium, fontSize: 11, color: isToday ? c.ink : c.ink3 }}>{fromKey(k).getDate()}</Text>
              </View>
            );
          })}
        </Row>
        <T v="caption" color={c.ink3} style={{ marginTop: 14 }}>{t('A mirror of your rhythm — never a measure of your worth.')}</T>
      </Card>
      <Gap h={16} />

      {areaCounts.length ? (
        <>
          <Card>
            <T v="section">{t('What came up most')}</T>
            <T v="caption" style={{ marginTop: 2, marginBottom: 8 }}>{t('How often each growth area appeared in what you wrote.')}</T>
            {areaCounts.map((a, i) => (
              <View key={a.id}>
                {i > 0 ? <Divider /> : null}
                <Row gap={12} style={{ paddingVertical: 10 }}>
                  <Icon name={a.icon} size={19} color={c.forest} />
                  <T v="label" style={{ flex: 1, fontFamily: fonts.sansMedium }}>{t(a.label)}</T>
                  <T v="caption" color={c.ink3}>{t(a.n === 1 ? '{n} entry' : '{n} entries', { n: a.n })}</T>
                </Row>
              </View>
            ))}
          </Card>
          <Gap h={16} />
        </>
      ) : null}

      <Card>
        <T v="section">{t('What I noticed about myself')}</T>
        <T v="caption" style={{ marginTop: 2, marginBottom: 12 }}>{t('Patterns, moments, things that surprised you.')}</T>
        <Field multiline value={obs} onChangeText={setObs} placeholder={t('This week I noticed…')} accessibilityLabel={t('What I noticed about myself')} minHeight={110} />
        <WritingAids value={obs} setValue={setObs} what="reflection" />
      </Card>
      <Gap h={16} />

      <Card>
        <T v="section">{t('What went well')}</T>
        <T v="caption" style={{ marginTop: 2, marginBottom: 8 }}>{t('Write down the small wins. Gratitude for them is part of the work.')}</T>
        {ach.map((a, i) => (
          <Row key={`${a}-${i}`} gap={10} style={{ minHeight: 44 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.gold }} />
            <T color={c.ink} style={{ flex: 1, paddingVertical: 8 }}>{a}</T>
            <IconButton name="close" tone="plain" size={36} a11y={t('Remove “{item}”', { item: a })} onPress={() => setAch(list => list.filter((_, j) => j !== i))} />
          </Row>
        ))}
        <Row gap={8} style={{ marginTop: 8 }}>
          <Field serif={false} value={newAch} onChangeText={setNewAch} placeholder={t('Add something that went well')} accessibilityLabel={t('Add something that went well')} onSubmitEditing={addAch} returnKeyType="done" style={{ flex: 1 }} />
          <Button label={t('Add')} small variant="secondary" disabled={!newAch.trim()} onPress={addAch} />
        </Row>
      </Card>
      <Gap h={16} />

      <Card>
        <T v="section">{t('Next week, I want to work on')}</T>
        <Row gap={8} wrap style={{ marginTop: 12 }}>
          {AREAS.map(a => <Chip key={a.id} label={t(a.label)} small selected={nextAreas.includes(a.id)} onPress={() => setNextAreas(l => (l.includes(a.id) ? l.filter(x => x !== a.id) : [...l, a.id]))} />)}
        </Row>
        <Gap h={14} />
        <Field multiline value={nextInt} onChangeText={setNextInt} placeholder={t('One intention for the week ahead')} accessibilityLabel={t('Intention for next week')} minHeight={84} />
      </Card>
      <Gap h={16} />

      <ReflectionMirrorCard weekStart={ws} />
      <Gap h={16} />
      <Notice>{t('Rah-e-Tazkiyah only reflects back what you have written. It never judges your faith.')}</Notice>
      <Gap h={16} />
      <Button label={t('Save weekly reflection')} full onPress={save} />
    </FadeUp>
  );
}

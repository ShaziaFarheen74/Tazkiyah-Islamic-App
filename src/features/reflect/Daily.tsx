import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Arch } from '@/components/Arch';
import { Icon } from '@/components/Icon';
import { Button, Card, Divider, FadeUp, Gap, IconBadge, Overline, Row, SourceCard, T } from '@/components/ui';
import { DIMS, Q14 } from '@/content/library';
import { t } from '@/i18n';
import { citeText } from '@/i18n/cite';
import type { DimId } from '@/content/types';
import { fromKey, todayKey, WEEKDAYS } from '@/lib/dates';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { answeredCount, isGentle, minutesFor, newDraft, orderedDims, questionsFor } from './shared';

export function Daily() {
  const { c } = useTheme();
  const today = todayKey();
  const dims = useStore(s => s.settings.dims);
  const draft = useStore(s => s.draft);
  const setDraft = useStore(s => s.setDraft);
  const setSettings = useStore(s => s.setSettings);
  const todayEntry = useStore(s => s.entries.find(e => e.type === 'muhasaba' && e.date === today));
  const [again, setAgain] = useState(false);

  const tonightDraft = draft && draft.date === today ? draft : null;
  const draftQs = tonightDraft ? questionsFor(tonightDraft.dims, isGentle(tonightDraft)) : [];
  const nQ = Q14.filter(q => dims.includes(q.dim)).length;
  const mode: 'draft' | 'done' | 'fresh' = tonightDraft ? 'draft' : todayEntry && !again ? 'done' : 'fresh';

  const toggleDim = (id: DimId) => setSettings({ dims: dims.includes(id) ? dims.filter(x => x !== id) : orderedDims([...dims, id]) });
  const begin = () => { if (!dims.length) return; setDraft(newDraft(today, dims)); router.push('/session'); };

  return (
    <FadeUp>
      <Arch width={52} height={68}><View style={{ marginBottom: 12 }}><Icon name="bedtime" size={20} color={c.goldInk} /></View></Arch>
      <Gap h={14} />
      <Overline>{t('Daily Muhasaba · {day} evening', { day: t(WEEKDAYS[fromKey(today).getDay()]) })}</Overline>
      <T v="title" style={{ marginTop: 6 }}>{t('Sit with your day for a few minutes.')}</T>
      <T color={c.ink2} style={{ marginTop: 10 }}>{t('Muhasaba (مُحاسَبة) means taking account of yourself — looking honestly at your day, so you can begin again tomorrow.')}</T>
      <T style={{ marginTop: 10 }}>{t('Answer what feels true and skip what doesn’t. Nothing here is scored, and no one else will read it.')}</T>
      <Gap h={20} />
      <SourceCard
        arabic="يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ وَلْتَنظُرْ نَفْسٌ مَا قَدَّمَتْ لِغَدٍ"
        quote={t('“O you who have believed, fear Allah. And let every soul look to what it has put forth for tomorrow.”')}
        cite={citeText('Sūrat al-Ḥashr 59:18 · Translation: Sahih International', '“O you who have believed, fear Allah. And let every soul look to what it has put forth for tomorrow.”')}
      />
      <Gap h={24} />

      {mode === 'draft' && tonightDraft ? (
        <Card>
          <Row gap={12} align="flex-start">
            <IconBadge name="edit_note" />
            <View style={{ flex: 1 }}>
              <T v="section">{t('Tonight’s draft')}</T>
              <T v="caption" style={{ marginTop: 2 }}>{t('{a} of {n} answered · saved tonight', { a: answeredCount(tonightDraft, draftQs), n: draftQs.length })}</T>
            </View>
          </Row>
          <Row gap={10} style={{ marginTop: 16 }}>
            <Button label={t('Continue')} icon="arrow_forward" onPress={() => router.push('/session')} style={{ flex: 1 }} />
            <Button label={t('Start over')} variant="secondary" onPress={() => { setDraft(newDraft(today, dims.length ? dims : tonightDraft.dims)); router.push('/session'); }} />
          </Row>
        </Card>
      ) : null}

      {mode === 'done' && todayEntry ? (
        <Card tone="sage">
          <Row gap={12} align="flex-start">
            <Icon name="check_circle" size={24} color={c.forest} filled />
            <T v="writing" style={{ flex: 1 }}>{t('You’ve reflected tonight. May Allah accept it.')}</T>
          </Row>
          <Row gap={10} wrap style={{ marginTop: 16 }}>
            <Button label={t('Read your entry')} small onPress={() => router.push(`/entry/${todayEntry.id}`)} />
            <Button label={t('Reflect again')} small variant="secondary" onPress={() => setAgain(true)} />
          </Row>
        </Card>
      ) : null}

      {mode === 'fresh' ? (
        <>
          <Overline color={c.ink3}>{t('Tonight, reflect on')}</Overline>
          <Gap h={12} />
          <View style={{ gap: 12 }}>
            {DIMS.map(d => {
              const on = dims.includes(d.id);
              const qs = Q14.filter(q => q.dim === d.id);
              return (
                <Pressable key={d.id} onPress={() => toggleDim(d.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={t('{label}, {n} questions', { label: t(d.label), n: qs.length })}
                  style={({ pressed }) => ({ borderRadius: radius.card, borderWidth: 1, borderColor: on ? c.forest : c.line2, backgroundColor: on ? c.surface : 'transparent', padding: 18, opacity: pressed ? 0.85 : on ? 1 : 0.65 })}>
                  <Row gap={12}>
                    <IconBadge name={d.icon} size={38} />
                    <View style={{ flex: 1 }}>
                      <T v="label">{t(d.label)}</T>
                      <T v="caption" color={c.ink3}>{t('{n} questions', { n: qs.length })}</T>
                    </View>
                    <Icon name={on ? 'check_circle' : 'radio_button_unchecked'} size={22} color={on ? c.forest : c.ink3} filled={on} />
                  </Row>
                  <View style={{ marginTop: 12, marginLeft: 50 }}>
                    {qs.map((q, i) => (
                      <View key={q.id}>
                        {i > 0 ? <Divider /> : null}
                        <T style={{ fontSize: 13.5, lineHeight: 20, paddingVertical: 7 }}>{t(q.q)}</T>
                      </View>
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
          <T v="caption" color={c.ink3} style={{ marginTop: 12, marginLeft: 4 }}>{dims.length ? t('{n} questions · about {m} minutes', { n: nQ, m: minutesFor(nQ) }) : t('Choose at least one to begin')}</T>
          <Gap h={16} />
          <Button label={t('Begin reflection')} icon="arrow_forward" full disabled={!dims.length} onPress={begin} />
        </>
      ) : null}
    </FadeUp>
  );
}

import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, Check, Chip, Divider, Gap, Notice, Overline, Row, Skeleton, T } from '@/components/ui';
import { t } from '@/i18n';
import { citeText } from '@/i18n/cite';
import { askAssistant } from '@/lib/ai';
import { addDays, fmtDayShort } from '@/lib/dates';
import { backendConfigured } from '@/lib/supabase';
import { buildLocalMirror, MIRROR_MAX_ENTRIES, type MirrorPractice } from '@/services/localReflectionSummary';
import type { PlanStep } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';
import { track } from '@/lib/usage';

type Phase = 'choose' | 'loading' | 'result';
/** What the card shows — the same calm shape whether it was written on this device or online. */
type Shown = {
  source: 'device' | 'online';
  overview: string;
  themes: string[];
  question: string;
  practice: MirrorPractice | null;
  support: boolean;
  /** A calm, non-technical line when the online assistant couldn't help and the device stepped in. */
  notice?: string;
};

/**
 * Weekly Reflection mirror.
 *
 * Default: written on this device from the entries the person ticks — free, offline, no account,
 * nothing leaves the phone. Only when they have switched the optional online assistant on in
 * Profile (and this build has a server) is there a second button that sends the ticked entries
 * online; if that fails for any reason, the on-device mirror is shown instead.
 *
 * Only journal entries (evening check-ins and notes) are listed. Between Me & Allah, duʿāʾs and
 * Rights notes are never offered, never read and never sent.
 */
export function ReflectionMirrorCard({ weekStart }: { weekStart: string }) {
  const { c } = useTheme();
  const aiOn = useStore(s => s.settings.aiOn);
  const areas = useStore(s => s.settings.areas);
  const entries = useStore(s => s.entries);
  const edit = useStore(s => s.edit);
  const weekEnd = addDays(weekStart, 6);
  const weekEntries = useMemo(() => entries.filter(e => e.date >= weekStart && e.date <= weekEnd && (e.type === 'muhasaba' || e.type === 'note')), [entries, weekStart, weekEnd]);
  const onlineReady = aiOn && backendConfigured;

  const [sel, setSel] = useState<Record<string, boolean>>({});
  const [phase, setPhase] = useState<Phase>('choose');
  const [shown, setShown] = useState<Shown | null>(null);
  const [added, setAdded] = useState(false);

  // This week's evening check-ins start ticked (up to 7); the person can change any of them.
  const [seenEntries, setSeenEntries] = useState<typeof weekEntries | null>(null);
  if (seenEntries !== weekEntries) {
    setSeenEntries(weekEntries);
    setSel(prev => {
      const next: Record<string, boolean> = {};
      let n = 0;
      for (const e of weekEntries) {
        const on = e.id in prev ? prev[e.id] : e.type === 'muhasaba' && n < MIRROR_MAX_ENTRIES;
        next[e.id] = on && n < MIRROR_MAX_ENTRIES;
        if (next[e.id]) n++;
      }
      return next;
    });
  }

  const chosen = weekEntries.filter(e => sel[e.id]);
  const full = chosen.length >= MIRROR_MAX_ENTRIES;
  const toggle = (id: string) => setSel(s => {
    if (!s[id] && full) { toast(t('Up to {n} entries at a time', { n: MIRROR_MAX_ENTRIES })); return s; }
    return { ...s, [id]: !s[id] };
  });

  const local = (notice?: string): Shown => {
    const m = buildLocalMirror(chosen, areas);
    return { source: 'device', overview: m.overview, themes: m.themes.map(x => x.label), question: m.question, practice: m.practice, support: !!m.support, notice };
  };
  const showLocal = () => { setAdded(false); setShown(local()); setPhase('result'); };
  const askOnline = async () => {
    if (!chosen.length) return;
    setAdded(false); setPhase('loading');
    track('assistant_used');
    const res = await askAssistant(chosen, areas);
    if (res.ok) {
      const r = res.result;
      setShown({ source: 'online', overview: r.reflection, themes: r.themes, question: '', practice: r.practice ? { text: r.practice, from: t('Suggested by the online assistant') } : null, support: !!r.support });
    } else {
      setShown(local(t('The online assistant couldn’t be reached just now, so this mirror was written on your device instead.')));
    }
    setPhase('result');
  };
  const addPractice = () => {
    if (!shown?.practice) return;
    const text = shown.practice.text;
    edit(['plan', 'steps'], (a: PlanStep[] | undefined) => [...(a ?? []), { t: text, doneOn: null }]);
    setAdded(true);
    toast(t('Added to your improvement plan'));
  };

  return (
    <View style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: c.line2, borderRadius: radius.card, padding: 20 }}>
      <Row gap={10}>
        <Icon name="auto_awesome" size={21} color={c.forest} />
        <T v="section" style={{ flex: 1 }}>{t('Reflection mirror')}</T>
        <Row gap={4}><Icon name="lock" size={13} color={c.ink3} /><T v="caption" color={c.ink3}>{t('On this device')}</T></Row>
      </Row>

      {phase === 'choose' ? (
        <>
          <T style={{ marginTop: 10 }}>{t('Tick up to {n} entries and see them reflected back: what came up, one gentle question and one small practice. It is written right here on your phone — free, offline, and nothing is sent anywhere.', { n: MIRROR_MAX_ENTRIES })}</T>
          <Gap h={10} />
          {weekEntries.length ? (
            <View>
              {weekEntries.map((e, i) => (
                <View key={e.id}>
                  {i > 0 ? <Divider /> : null}
                  <Row gap={12} style={{ minHeight: 48, paddingVertical: 8 }}>
                    <Check on={!!sel[e.id]} onPress={() => toggle(e.id)} a11y={t('Include {title}, {date}', { title: e.title, date: fmtDayShort(e.date) })} />
                    <View style={{ flex: 1 }}>
                      <T v="label" numberOfLines={1}>{e.title}</T>
                      <T v="caption" color={c.ink3}>{`${fmtDayShort(e.date)} · ${e.type === 'muhasaba' ? t('Evening check-in') : t('Note')}`}</T>
                    </View>
                  </Row>
                </View>
              ))}
              <T v="caption" color={c.ink3} style={{ marginTop: 10 }}>{`${t('{n} of {total} chosen', { n: chosen.length, total: weekEntries.length })}${full ? ` · ${t('the most it reads is {n}', { n: MIRROR_MAX_ENTRIES })}` : ''}`}</T>
              <Gap h={12} />
              <Button label={t('Show my reflection mirror')} iconLeft="auto_awesome" full disabled={!chosen.length} onPress={showLocal} />
              {onlineReady ? (
                <>
                  <Gap h={8} />
                  <Button label={t('Ask the online assistant instead')} variant="secondary" full disabled={!chosen.length} onPress={askOnline} />
                  <T v="caption" color={c.ink3} style={{ marginTop: 6 }}>{t('The online assistant is on in Profile. Only the entries you tick are sent, for this one summary.')}</T>
                </>
              ) : null}
            </View>
          ) : (
            <T v="caption" color={c.ink3}>{t('There are no entries from this week yet. When you reflect in the evening or write a note, you can choose to look back on it here.')}</T>
          )}
          {aiOn && !backendConfigured ? (
            <View style={{ marginTop: 12 }}><Notice tone="card" icon="cloud_off">{t('The online assistant isn’t available in this version, so your mirror is written on your device — it works just the same.')}</Notice></View>
          ) : null}
          {!aiOn ? (
            <Pressable onPress={() => router.push('/assistant')} accessibilityRole="link" hitSlop={8} style={{ marginTop: 14 }}>
              <Text style={{ fontFamily: fonts.sansMedium, fontSize: 12.5, color: c.ink3 }}>
                {t('An optional online assistant is off.')} <Text style={{ color: c.forest, fontFamily: fonts.sansSemi }}>{t('Learn more')}</Text>
              </Text>
            </Pressable>
          ) : null}
        </>
      ) : null}

      {phase === 'loading' ? (
        <View style={{ marginTop: 14 }} accessibilityLiveRegion="polite">
          <T v="caption" color={c.ink3}>{t('Reading only what you chose…')}</T>
          <Gap h={10} />
          <Skeleton height={16} />
          <Skeleton height={16} width="92%" style={{ marginTop: 8 }} />
          <Skeleton height={16} width="64%" style={{ marginTop: 8 }} />
        </View>
      ) : null}

      {phase === 'result' && shown ? (
        <View style={{ marginTop: 12 }} accessibilityLiveRegion="polite">
          {shown.notice ? <View style={{ marginBottom: 10 }}><Notice tone="card" icon="cloud_off">{shown.notice}</Notice></View> : null}
          <View style={{ backgroundColor: shown.support ? c.sageTint : c.surface2, borderRadius: radius.tile, padding: 16 }}>
            <T v="writing" selectable>{shown.overview}</T>
          </View>
          {shown.themes.length ? (
            <>
              <Overline color={c.ink3} style={{ marginTop: 14, marginBottom: 8 }}>{t('What came up most')}</Overline>
              <Row gap={6} wrap>{shown.themes.map((x, i) => <Chip key={`${x}-${i}`} label={x} tone="tag" />)}</Row>
            </>
          ) : null}
          {shown.question ? (
            <>
              <Overline color={c.ink3} style={{ marginTop: 14, marginBottom: 4 }}>{t('A question to sit with')}</Overline>
              <T v="writing" italic selectable>{shown.question}</T>
            </>
          ) : null}
          {shown.practice ? (
            <>
              <Overline color={c.ink3} style={{ marginTop: 14, marginBottom: 4 }}>{t('A small practice')}</Overline>
              <T v="writing" selectable>{shown.practice.text}</T>
              <T v="caption" color={c.ink3} style={{ marginTop: 4 }}>{[shown.practice.from, shown.practice.source ? citeText(shown.practice.source) : ''].filter(Boolean).join(' · ')}</T>
            </>
          ) : null}
          <Row gap={8} wrap style={{ marginTop: 14 }}>
            {shown.practice ? <Button label={added ? t('Added to your plan') : t('Add to my plan')} small disabled={added} iconLeft={added ? 'check' : undefined} onPress={addPractice} /> : null}
            {shown.practice?.route ? <Button label={t('Read more')} small variant="secondary" onPress={() => router.push(shown.practice!.route as never)} /> : null}
            <Button label={t('Choose different entries')} small variant="secondary" onPress={() => setPhase('choose')} />
          </Row>
          <T v="caption" color={c.ink3} style={{ marginTop: 14 }}>
            {shown.source === 'device'
              ? t('Written on your device from your own words. It reflects back — it never judges your faith, and it cannot issue religious rulings.')
              : t('Suggestions only reflect your own words. The assistant cannot issue religious rulings or diagnose anything.')}
          </T>
        </View>
      ) : null}
    </View>
  );
}

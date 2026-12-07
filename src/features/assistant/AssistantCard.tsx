import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, Check, Chip, Divider, Gap, Overline, Row, Skeleton, T } from '@/components/ui';
import { askAssistant, AssistantResult } from '@/lib/ai';
import { addDays, fmtDayShort } from '@/lib/dates';
import type { PlanStep } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

type Phase = 'choose' | 'loading' | 'result' | 'error';

/**
 * Opt-in Reflection assistant. Only the entries the person ticks are sent — and only journal
 * entries are ever offered here. Between Me & Allah, duʿāʾs and Rights notes are never listed.
 */
export function AssistantCard({ weekStart }: { weekStart: string }) {
  const { c } = useTheme();
  const aiOn = useStore(s => s.settings.aiOn);
  const areas = useStore(s => s.settings.areas);
  const entries = useStore(s => s.entries);
  const edit = useStore(s => s.edit);
  const weekEnd = addDays(weekStart, 6);
  const weekEntries = useMemo(() => entries.filter(e => e.date >= weekStart && e.date <= weekEnd), [entries, weekStart, weekEnd]);

  const [sel, setSel] = useState<Record<string, boolean>>({});
  const [phase, setPhase] = useState<Phase>('choose');
  const [result, setResult] = useState<AssistantResult | null>(null);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);

  // Default: this week's muhasaba entries are pre-ticked; the person confirms before anything is sent.
  useEffect(() => {
    setSel(prev => { const next: Record<string, boolean> = {}; for (const e of weekEntries) next[e.id] = e.id in prev ? prev[e.id] : e.type === 'muhasaba'; return next; });
  }, [weekEntries]);

  const chosen = weekEntries.filter(e => sel[e.id]);
  const run = async () => {
    if (!chosen.length) return;
    setPhase('loading'); setAdded(false);
    const res = await askAssistant(chosen, areas);
    if (res.ok) { setResult(res.result); setPhase('result'); }
    else { setError(res.error); setPhase('error'); }
  };
  const addPractice = () => {
    if (!result?.practice) return;
    edit(['plan', 'steps'], (a: PlanStep[] | undefined) => [...(a ?? []), { t: result.practice, doneOn: null }]);
    setAdded(true);
    toast('Added to your improvement plan');
  };

  return (
    <View style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: c.line2, borderRadius: radius.card, padding: 20 }}>
      <Row gap={10}>
        <Icon name="auto_awesome" size={21} color={c.forest} />
        <T v="section" style={{ flex: 1 }}>Reflection assistant</T>
        {aiOn ? <T v="caption" color={c.ink3}>Optional</T> : null}
      </Row>

      {!aiOn ? (
        <>
          <T style={{ marginTop: 10 }}>Off. If you turn it on, it can summarise entries you choose. It never reads Between Me & Allah, never judges faith or sincerity, and only the entries you tick are sent — to OpenRouter, a service that passes them to an AI model’s host to write the summary.</T>
          <Gap h={14} />
          <Button label="Learn more & turn on" small variant="secondary" onPress={() => router.push('/assistant')} />
        </>
      ) : null}

      {aiOn && phase === 'choose' ? (
        <>
          <T style={{ marginTop: 10 }}>Choose which entries it may read. Only the entries you tick are sent, and only for this summary.</T>
          <Gap h={10} />
          {weekEntries.length ? (
            <View>
              {weekEntries.map((e, i) => (
                <View key={e.id}>
                  {i > 0 ? <Divider /> : null}
                  <Row gap={12} style={{ minHeight: 48, paddingVertical: 8 }}>
                    <Check on={!!sel[e.id]} onPress={() => setSel(s => ({ ...s, [e.id]: !s[e.id] }))} a11y={`Share ${e.title}, ${fmtDayShort(e.date)}`} />
                    <View style={{ flex: 1 }}>
                      <T v="label" numberOfLines={1}>{e.title}</T>
                      <T v="caption" color={c.ink3}>{`${fmtDayShort(e.date)} · ${e.type === 'muhasaba' ? 'Muhasaba' : 'Note'}`}</T>
                    </View>
                  </Row>
                </View>
              ))}
              <Row justify="space-between" wrap gap={10} style={{ marginTop: 12 }}>
                <T v="caption" color={c.ink3}>{`${chosen.length} of ${weekEntries.length} selected`}</T>
                <Button label="Summarise selected" small disabled={!chosen.length} onPress={run} />
              </Row>
            </View>
          ) : (
            <T v="caption" color={c.ink3}>There are no entries from this week yet. When you reflect or write a note, you can choose to share it here.</T>
          )}
        </>
      ) : null}

      {aiOn && phase === 'loading' ? (
        <View style={{ marginTop: 14 }} accessibilityLiveRegion="polite">
          <T v="caption" color={c.ink3}>Reading only what you chose…</T>
          <Gap h={10} />
          <Skeleton height={16} />
          <Skeleton height={16} width="92%" style={{ marginTop: 8 }} />
          <Skeleton height={16} width="64%" style={{ marginTop: 8 }} />
        </View>
      ) : null}

      {aiOn && phase === 'result' && result ? (
        <View style={{ marginTop: 12 }}>
          <View style={{ backgroundColor: c.surface2, borderRadius: radius.tile, padding: 16 }}>
            <T v="writing" selectable>{result.reflection}</T>
          </View>
          {result.themes?.length ? (
            <>
              <Overline color={c.ink3} style={{ marginTop: 14, marginBottom: 8 }}>What came up most</Overline>
              <Row gap={6} wrap>{result.themes.map((t, i) => <Chip key={`${t}-${i}`} label={t} tone="tag" />)}</Row>
            </>
          ) : null}
          {result.practice ? (
            <>
              <Overline color={c.ink3} style={{ marginTop: 14, marginBottom: 4 }}>A small practice</Overline>
              <T v="writing" selectable>{result.practice}</T>
            </>
          ) : null}
          <Row gap={8} wrap style={{ marginTop: 14 }}>
            {result.practice ? <Button label={added ? 'Added to your plan' : 'Add a small practice'} small disabled={added} iconLeft={added ? 'check' : undefined} onPress={addPractice} /> : null}
            <Button label="Choose different entries" small variant="secondary" onPress={() => setPhase('choose')} />
          </Row>
        </View>
      ) : null}

      {aiOn && phase === 'error' ? (
        <View style={{ marginTop: 12 }}>
          <T>{error}</T>
          <Row gap={8} wrap style={{ marginTop: 12 }}>
            <Button label="Try again" small onPress={run} disabled={!chosen.length} />
            <Button label="Choose different entries" small variant="secondary" onPress={() => setPhase('choose')} />
          </Row>
        </View>
      ) : null}

      {aiOn ? <T v="caption" color={c.ink3} style={{ marginTop: 14 }}>Suggestions only reflect your own words. The assistant cannot issue religious rulings or diagnose anything.</T> : null}
    </View>
  );
}

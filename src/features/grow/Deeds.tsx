import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Card, Gap, Overline, Row, T } from '@/components/ui';
import { DEEDS } from '@/content/library';
import { t } from '@/i18n';
import { citeText } from '@/i18n/cite';
import { addDays, fromKey, todayKey, WEEKDAYS_SHORT } from '@/lib/dates';
import type { Dated } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, shadow } from '@/theme/tokens';
import { Grid, HALF, InlineAdd } from './shared';

const SUGGEST_QUOTE: Record<number, string> = { 0: '“Your smiling in the face of your brother is charity.”' };
const dayOfYear = (d = new Date()) => Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000);

/** The last seven days of deeds, newest first: what the person wrote, and the suggested deeds they ticked. */
type WeekRow = { key: string; text: string; date: string; own?: Dated };
function weekRows(deedLog: Dated[], deeds: Record<string, Record<number, boolean>>, today: string): WeekRow[] {
  const from = addDays(today, -6);
  const rows: WeekRow[] = [];
  deedLog.forEach((l, i) => { if (l.date >= from && l.date <= today) rows.push({ key: `l${i}`, text: l.text, date: l.date, own: l }); });
  for (const [day, map] of Object.entries(deeds)) {
    if (day < from || day > today) continue;
    for (const [idx, on] of Object.entries(map)) if (on && DEEDS[Number(idx)]) rows.push({ key: `d${day}-${idx}`, text: DEEDS[Number(idx)].t, date: day });
  }
  return rows.sort((a, b) => b.date.localeCompare(a.date));
}

export function Deeds() {
  const { c } = useTheme();
  const deeds = useStore(s => s.deeds);
  const deedLog = useStore(s => s.deedLog);
  const edit = useStore(s => s.edit);
  const [draft, setDraft] = useState('');
  const today = todayKey();
  const si = dayOfYear() % DEEDS.length;
  const S = DEEDS[si];
  const mine = deeds[today] ?? {};

  const toggle = (i: number) => edit(['deeds', today, i], (v: boolean) => !v);
  const add = () => { const text = draft.trim(); if (!text) return; edit(['deedLog'], (v: Dated[] = []) => [{ text, date: today }, ...v]); setDraft(''); toast(t('Recorded — only you can see this')); };
  const removeLog = (item: Dated) => {
    const idx = deedLog.indexOf(item); if (idx < 0) return;
    edit(['deedLog'], (v: Dated[]) => v.filter((_, j) => j !== idx));
    toast(t('Removed'), () => edit(['deedLog'], (v: Dated[]) => { const a = v.slice(); a.splice(Math.min(idx, a.length), 0, item); return a; }));
  };

  const week = weekRows(deedLog, deeds, today);
  const dayLabel = (k: string) => (k === today ? t('Today') : t(WEEKDAYS_SHORT[fromKey(k).getDay()]));

  return (
    <View>
      <T v="title">{t('Sunnah & good deeds')}</T>
      <T style={{ marginTop: 8, marginBottom: 16 }}>{t('Small acts from the Sunnah (the Prophet’s ﷺ practice), recorded only for you. Not points — just remembrance.')}</T>

      <Card tone="hero" pad={22} r={radius.hero}>
        <Overline color={c.gold}>{t('Today’s suggestion')}</Overline>
        <T v="title" color={c.onHero} style={{ marginTop: 6, fontSize: 28, lineHeight: 33 }}>{t(S.t)}</T>
        {S.src ? <T v="caption" color={c.onHeroMuted} style={{ marginTop: 10, fontSize: 13, lineHeight: 19 }}>{SUGGEST_QUOTE[si] ? `${t(SUGGEST_QUOTE[si])} · ` : ''}{citeText(S.src)}</T> : null}
      </Card>
      <Gap h={14} />

      <Grid>
        {DEEDS.map((d, i) => {
          const on = !!mine[i];
          return (
            <Pressable key={d.t} onPress={() => toggle(i)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={t(d.t)}
              style={({ pressed }) => [{ width: HALF, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.tile, backgroundColor: on ? c.forest : c.surface, borderWidth: 1, borderColor: on ? c.forest : c.line2, transform: [{ scale: pressed ? 0.98 : 1 }] }, on ? null : shadow.card]}>
              <Icon name={d.icon} size={20} color={on ? c.onForest : c.forest} />
              <View style={{ flex: 1 }}>
                <T v="label" color={on ? c.onForest : c.ink} style={{ fontSize: 13.5, lineHeight: 18 }}>{t(d.t)}</T>
                {d.src ? <T v="caption" color={on ? c.onForest : c.ink3} style={{ fontSize: 11, opacity: on ? 0.75 : 1 }}>{citeText(d.src)}</T> : null}
              </View>
              <Icon name={on ? 'check' : 'add'} size={18} color={on ? c.onForest : c.ink2} />
            </Pressable>
          );
        })}
      </Grid>

      <Gap h={16} />
      <Card pad={18}>
        <T v="section" style={{ marginBottom: 10 }}>{t('Something else?')}</T>
        <InlineAdd value={draft} onChangeText={setDraft} placeholder={t('A good deed in your own words')} action={t('Record')} onSubmit={add} />
      </Card>

      <Gap h={16} />
      <Card pad={18}>
        <T v="section" style={{ marginBottom: 6 }}>{t('This week, privately')}</T>
        {week.length ? week.map((l, i) => (
          <Row key={l.key} gap={10} style={{ minHeight: 44, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.gold }} />
            <T color={c.ink} style={{ flex: 1 }}>{l.own ? l.text : t(l.text)}</T>
            <T v="caption" color={c.ink3}>{dayLabel(l.date)}</T>
            {l.own ? <Pressable onPress={() => removeLog(l.own!)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('Remove: {item}', { item: l.text })}><Icon name="close" size={16} color={c.ink3} /></Pressable> : null}
          </Row>
        )) : <T color={c.ink3} style={{ paddingVertical: 6 }}>{t('Nothing recorded this week — and that’s alright. Small deeds count, whenever they come.')}</T>}
      </Card>
    </View>
  );
}

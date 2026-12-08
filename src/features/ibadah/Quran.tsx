import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, Card, Chip, EmptyState, Field, Gap, Overline, PrivateLine, ProgressBar, Row, T } from '@/components/ui';
import { t } from '@/i18n';
import { todayKey } from '@/lib/dates';
import type { Data, Verse } from '@/store/types';
import { uid, useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { lastSevenDays } from './shared';
import { track } from '@/lib/usage';

type Unit = Data['quran']['unit'];
const UNITS: Unit[] = ['Pages', 'Āyāt', 'Minutes'];
const DEFAULT_GOAL: Record<Unit, number> = { Pages: 4, 'Āyāt': 20, Minutes: 15 };
const HERO_GOLD = '#D2B57C';

function HeroRound({ icon, onPress, a11y, size = 44 }: { icon: string; onPress: () => void; a11y: string; size?: number }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} hitSlop={6}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: 'rgba(248,246,239,0.35)', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} size={size * 0.45} color={c.onHero} />
    </Pressable>
  );
}

export function Quran() {
  const { c } = useTheme();
  const today = todayKey();
  const quran = useStore(s => s.quran);
  const verses = useStore(s => s.verses);
  const addQuran = useStore(s => s.addQuran);
  const edit = useStore(s => s.edit);

  const [formOpen, setFormOpen] = useState(false);
  const [vf, setVf] = useState({ ref: '', text: '', lesson: '', apply: '' });
  const [memoDraft, setMemoDraft] = useState({ surah: '', total: '' });

  const unitL = quran.unit.toLowerCase();
  /** The unit as shown inside a sentence ('pages', 'āyāt', 'minutes'). */
  const unitT = t(unitL);
  const read = quran.log[today] ?? 0;
  const week = useMemo(() => lastSevenDays(today), [today]);
  const maxBar = Math.max(quran.goal, 1, ...week.map(d => quran.log[d.key] ?? 0));

  const setUnit = (u: Unit) => { if (u !== quran.unit) edit(['quran'], (q: Data['quran']) => ({ ...q, unit: u, goal: DEFAULT_GOAL[u] })); };
  const setGoal = (delta: number) => edit(['quran', 'goal'], (g: number) => Math.max(1, (g ?? 1) + delta));

  const saveVerse = () => {
    if (!vf.ref.trim() && !vf.text.trim()) return;
    const v: Verse = { id: uid(), ref: vf.ref.trim(), text: vf.text.trim(), lesson: vf.lesson.trim(), apply: vf.apply.trim(), date: today };
    edit(['verses'], (arr: Verse[]) => [v, ...(arr ?? [])]);
    setVf({ ref: '', text: '', lesson: '', apply: '' }); setFormOpen(false);
    toast(t('Verse saved'));
  };
  const removeVerse = (id: string) => {
    const idx = verses.findIndex(v => v.id === id); if (idx < 0) return;
    const removed = verses[idx];
    edit(['verses'], (arr: Verse[]) => arr.filter(v => v.id !== id));
    toast(t('Verse removed'), () => edit(['verses'], (arr: Verse[]) => { const a = arr.slice(); a.splice(idx, 0, removed); return a; }));
  };

  const startMemo = () => {
    const total = parseInt(memoDraft.total, 10);
    if (!memoDraft.surah.trim() || !total || total < 1) { toast(t('Add the sūrah (chapter) and how many āyāt (verses) it has')); return; }
    edit(['quran', 'memo'], () => ({ surah: memoDraft.surah.trim(), total, done: 0 }));
    setMemoDraft({ surah: '', total: '' });
  };
  const memo = quran.memo;

  return (
    <View>
      <T v="title">{t('Qur’an')}</T>
      <T style={{ marginTop: 6 }}>{t('Read a little, understand a little more, and carry one verse into your day. Count in pages, āyāt (verses) or minutes.')}</T>
      <Gap h={18} />

      <Card tone="hero" r={24}>
        <Row justify="space-between" gap={10}>
          <Overline color={HERO_GOLD}>{t('Today’s reading')}</Overline>
          <Row gap={2} style={{ backgroundColor: 'rgba(248,246,239,0.12)', borderRadius: 999, padding: 3 }}>
            {UNITS.map(u => (
              <Pressable key={u} onPress={() => setUnit(u)} accessibilityRole="button" accessibilityState={{ selected: quran.unit === u }} accessibilityLabel={t('Count in {unit}', { unit: t(u) })} hitSlop={{ top: 8, bottom: 8 }}
                style={{ paddingHorizontal: 10, minHeight: 28, justifyContent: 'center', borderRadius: 999, backgroundColor: quran.unit === u ? '#F8F6EF' : 'transparent' }}>
                <Text style={{ fontFamily: fonts.sansSemi, fontSize: 12, color: quran.unit === u ? '#173D32' : 'rgba(248,246,239,0.8)' }}>{t(u)}</Text>
              </Pressable>
            ))}
          </Row>
        </Row>

        <Row justify="space-between" style={{ marginTop: 18 }}>
          <HeroRound icon="remove" a11y={t('One less {unit}', { unit: unitT })} onPress={() => addQuran(today, -1)} />
          <View style={{ alignItems: 'center' }} accessibilityLabel={t('{n} {unit} today', { n: read, unit: unitT })}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 52, lineHeight: 56, color: c.onHero }}>{read}</Text>
            <T v="caption" color={c.onHeroMuted}>{t('{unit} today', { unit: unitT })}</T>
          </View>
          <HeroRound icon="add" a11y={t('One more {unit}', { unit: unitT })} onPress={() => { addQuran(today, 1); track('quran_logged'); }} />
        </Row>

        <View style={{ marginTop: 18 }}>
          <ProgressBar value={read / Math.max(1, quran.goal)} color={HERO_GOLD} track="rgba(248,246,239,0.16)" />
        </View>
        <Row justify="space-between" style={{ marginTop: 12 }}>
          <T v="caption" color={c.onHeroMuted}>{t('Goal: {n} {unit} a day', { n: quran.goal, unit: unitT })}</T>
          <Row gap={8}>
            <HeroRound icon="remove" size={32} a11y={t('Lower the daily goal')} onPress={() => setGoal(-1)} />
            <HeroRound icon="add" size={32} a11y={t('Raise the daily goal')} onPress={() => setGoal(1)} />
          </Row>
        </Row>

        <TextInput value={quran.position} onChangeText={v => edit(['quran', 'position'], () => v)} placeholder={t('Where I am — e.g. Sūrat Yūsuf · page 238')} placeholderTextColor="rgba(248,246,239,0.5)" accessibilityLabel={t('Where I am in the Qur’an')}
          style={{ marginTop: 14, minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(248,246,239,0.22)', backgroundColor: 'rgba(248,246,239,0.08)', paddingHorizontal: 14, color: c.onHero, fontFamily: fonts.sansMedium, fontSize: 14.5 }} />
      </Card>

      <Gap />
      <Card>
        <T v="section" style={{ fontSize: 19 }}>{t('Reading history')}</T>
        <Row gap={6} align="flex-end" style={{ marginTop: 16, height: 132 }}>
          {week.map(d => {
            const v = quran.log[d.key] ?? 0;
            return (
              <View key={d.key} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }} accessibilityLabel={`${d.label}: ${v} ${unitT}`}>
                <T v="caption" color={c.ink3} style={{ fontSize: 11, marginBottom: 4 }}>{v}</T>
                <View style={{ width: 22, height: Math.max(3, (v / maxBar) * 84), borderRadius: 7, backgroundColor: v > 0 ? c.sage : c.sand }} />
                <T v="caption" color={d.isToday ? c.ink : c.ink3} style={{ fontSize: 10.5, marginTop: 6, fontFamily: d.isToday ? fonts.sansSemi : fonts.sansMedium }}>{d.label}</T>
              </View>
            );
          })}
        </Row>
        <T v="caption" color={c.ink3} style={{ marginTop: 12 }}>{t('A day without reading simply stays open. Return whenever you can.')}</T>
      </Card>

      <Gap />
      <Card>
        {memo ? (
          <>
            <Row justify="space-between" align="baseline">
              <T v="section" style={{ fontSize: 19 }}>{t('Memorisation')}</T>
              <T v="caption" color={c.ink3}>{t('{done} of {total} āyāt', { done: memo.done, total: memo.total })}</T>
            </Row>
            <T style={{ marginTop: 4, marginBottom: 10 }} color={c.ink}>{memo.surah}</T>
            <ProgressBar value={memo.done / Math.max(1, memo.total)} />
            <Row gap={8} wrap style={{ marginTop: 14 }}>
              <Chip small label={t('−1 āyah')} onPress={() => edit(['quran', 'memo', 'done'], (n: number) => Math.max(0, n - 1))} />
              <Chip small selected label={t('+1 āyah memorised')} onPress={() => edit(['quran', 'memo', 'done'], (n: number) => Math.min(memo.total, n + 1))} />
              <Button small variant="text" label={t('Change sūrah')} onPress={() => { setMemoDraft({ surah: '', total: '' }); edit(['quran', 'memo'], () => null); }} />
            </Row>
          </>
        ) : (
          <>
            <T v="section" style={{ fontSize: 19 }}>{t('Memorisation')}</T>
            <T v="caption" color={c.ink3} style={{ marginBottom: 12 }}>{t('Memorising something? Keep a quiet note of where you are.')}</T>
            <Field serif={false} value={memoDraft.surah} onChangeText={v => setMemoDraft(m => ({ ...m, surah: v }))} placeholder={t('Sūrah (chapter) — e.g. Sūrat al-Mulk')} accessibilityLabel={t('Sūrah I am memorising')} />
            <Row gap={8} style={{ marginTop: 8 }}>
              <Field serif={false} value={memoDraft.total} onChangeText={v => setMemoDraft(m => ({ ...m, total: v.replace(/[^0-9]/g, '') }))} keyboardType="number-pad" placeholder={t('Number of āyāt (verses)')} accessibilityLabel={t('Number of āyāt in the sūrah')} style={{ flex: 1 }} />
              <Button small variant="secondary" label={t('Begin')} onPress={startMemo} style={{ minHeight: 46 }} />
            </Row>
          </>
        )}
      </Card>

      <Gap h={24} />
      <Row justify="space-between" style={{ marginBottom: 12 }}>
        <T v="section" style={{ flex: 1 }}>{t('Verses I’m carrying')}</T>
        {!formOpen ? <Button small variant="secondary" iconLeft="add" label={t('Save a verse')} onPress={() => setFormOpen(true)} /> : null}
      </Row>

      {formOpen ? (
        <Card style={{ marginBottom: 12 }}>
          <Field serif={false} value={vf.ref} onChangeText={v => setVf(f => ({ ...f, ref: v }))} placeholder={t('Reference — e.g. Sūrat al-Raʿd 13:28')} accessibilityLabel={t('Verse reference')} />
          <Gap h={8} />
          <Field multiline value={vf.text} onChangeText={v => setVf(f => ({ ...f, text: v }))} placeholder={t('The verse, in a translation you trust')} accessibilityLabel={t('The verse')} minHeight={80} />
          <Gap h={8} />
          <Field multiline value={vf.lesson} onChangeText={v => setVf(f => ({ ...f, lesson: v }))} placeholder={t('What I learned')} accessibilityLabel={t('What I learned')} minHeight={64} />
          <Gap h={8} />
          <Field multiline value={vf.apply} onChangeText={v => setVf(f => ({ ...f, apply: v }))} placeholder={t('How I’ll apply it')} accessibilityLabel={t('How I’ll apply it')} minHeight={64} />
          <PrivateLine />
          <Row gap={8} justify="flex-end" style={{ marginTop: 12 }}>
            <Button small variant="text" label={t('Cancel')} onPress={() => { setFormOpen(false); setVf({ ref: '', text: '', lesson: '', apply: '' }); }} />
            <Button small label={t('Save')} onPress={saveVerse} disabled={!vf.ref.trim() && !vf.text.trim()} />
          </Row>
        </Card>
      ) : null}

      {verses.length === 0 && !formOpen ? (
        <EmptyState icon="menu_book" title={t('No verses yet')} body={t('When a verse stays with you, keep it here — with what it taught you and how you’ll live it.')} />
      ) : null}

      <View style={{ gap: 12 }}>
        {verses.map(v => (
          <Card key={v.id} tone="quiet" pad={18}>
            <Row justify="space-between" align="flex-start" gap={10}>
              <Overline style={{ flex: 1 }}>{v.ref || t('A verse')}</Overline>
              <Pressable onPress={() => removeVerse(v.id)} hitSlop={12} accessibilityRole="button" accessibilityLabel={v.ref ? t('Remove {ref}', { ref: v.ref }) : t('Remove this verse')}><Icon name="close" size={18} color={c.ink3} /></Pressable>
            </Row>
            {v.text ? <T v="writing" italic style={{ marginTop: 8 }}>{v.text}</T> : null}
            {v.lesson ? <><T v="caption" color={c.ink3} style={{ marginTop: 12 }}>{t('What I learned')}</T><T color={c.ink}>{v.lesson}</T></> : null}
            {v.apply ? <><T v="caption" color={c.ink3} style={{ marginTop: 8 }}>{t('How I’ll apply it')}</T><T color={c.ink}>{v.apply}</T></> : null}
          </Card>
        ))}
      </View>
    </View>
  );
}

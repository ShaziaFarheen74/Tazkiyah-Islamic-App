import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Button, Card, Divider, FadeUp, Field, Gap, IconButton, PrivateLine, Row, T } from '@/components/ui';
import { HEARTP } from '@/content/library';
import { t } from '@/i18n';
import { fmtDayShort, todayKey } from '@/lib/dates';
import type { Dated } from '@/store/types';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius } from '@/theme/tokens';

/** "Between Me & Allah" — the most private pages in the app. Never read by the assistant. */
export function Heart() {
  const { c } = useTheme();
  const heart = useStore(s => s.heart);
  const edit = useStore(s => s.edit);
  const [open, setOpen] = useState(HEARTP[0].id);
  const [draft, setDraft] = useState('');
  const page = HEARTP.find(p => p.id === open) ?? HEARTP[0];
  const pages: Dated[] = heart[page.id] ?? [];

  const keep = () => {
    const text = draft.trim();
    if (!text) return;
    edit(['heart', page.id], (arr: Dated[] | undefined) => [{ text, date: todayKey() }, ...(arr ?? [])]);
    setDraft('');
    toast(t('Kept between you and Allah'));
  };
  const remove = (idx: number) => {
    const removed = pages[idx];
    edit(['heart', page.id], (arr: Dated[] | undefined) => (arr ?? []).filter((_, i) => i !== idx));
    toast(t('Page removed'), () => edit(['heart', page.id], (arr: Dated[] | undefined) => { const next = (arr ?? []).slice(); next.splice(idx, 0, removed); return next; }));
  };

  return (
    <FadeUp>
      <Card tone="sage" pad={22} r={radius.hero}>
        <Row gap={6} style={{ alignSelf: 'flex-start', backgroundColor: c.surface, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
          <Icon name="lock" size={13} color={c.forest} filled />
          <Text style={{ fontFamily: fonts.sansMedium, fontSize: 11.5, color: c.ink }}>{t('Sensitive · encrypted · assistant-free')}</Text>
        </Row>
        <T v="title" style={{ marginTop: 14 }}>{t('Between Me & Allah')}</T>
        <T v="writing" color={c.ink2} style={{ marginTop: 10 }}>{t('A private page for what you would only say to Him — your worries, your gratitude, your hopes. No one else will ever see it.')}</T>
      </Card>
      <Gap h={20} />

      <View style={{ gap: 10 }} accessibilityRole="tablist">
        {HEARTP.map(p => {
          const on = p.id === page.id;
          const n = (heart[p.id] ?? []).length;
          return (
            <Pressable key={p.id} onPress={() => { setOpen(p.id); setDraft(''); }} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`${t(p.label)}, ${n ? t(n === 1 ? '{n} page' : '{n} pages', { n }) : t('empty')}`}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.tile, borderWidth: 1, borderColor: on ? c.forest : c.line, backgroundColor: on ? c.forest : c.surface, opacity: pressed ? 0.85 : 1 })}>
              <Icon name={p.icon} size={21} color={on ? c.onForest : c.forest} />
              <Text style={{ flex: 1, fontFamily: fonts.sansSemi, fontSize: 15, lineHeight: 20, color: on ? c.onForest : c.ink }}>{t(p.label)}</Text>
              <Text style={{ fontFamily: fonts.sansMedium, fontSize: 12, color: on ? c.onForest : c.ink3 }}>{n ? t(n === 1 ? '{n} page' : '{n} pages', { n }) : t('Empty')}</Text>
            </Pressable>
          );
        })}
      </View>
      <Gap h={20} />

      <Card>
        <Row gap={10}>
          <Icon name={page.icon} size={21} color={c.goldInk} />
          <T v="section" style={{ flex: 1 }}>{t(page.label)}</T>
        </Row>
        <Gap h={14} />
        <Field multiline value={draft} onChangeText={setDraft} placeholder={t('Yā Allah…')} accessibilityLabel={t(page.label)} minHeight={180}
          style={{ backgroundColor: c.bg, borderRadius: 14, lineHeight: 32, paddingHorizontal: 16 }} />
        <Row justify="space-between" wrap gap={10} style={{ marginTop: 4 }}>
          <PrivateLine text={t('Only you can read this')} />
          <Row gap={8} style={{ marginTop: 8 }}>
            {page.id === 'people' ? <Button label={t('Open my duʿāʾs')} small variant="secondary" onPress={() => router.push('/ibadah?section=dua')} /> : null}
            <Button label={t('Keep this page')} small disabled={!draft.trim()} onPress={keep} />
          </Row>
        </Row>
      </Card>

      {page.id === 'struggle' ? (
        <>
          <Gap h={14} />
          <Row gap={12} align="flex-start" style={{ padding: 16, borderRadius: radius.tile, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface2 }}>
            <Icon name="volunteer_activism" size={20} color={c.forest} />
            <T style={{ flex: 1, fontSize: 13, lineHeight: 20 }}>{t('If what you’re carrying feels too heavy, you don’t have to carry it alone. Speak to someone you trust, your imam, or a qualified counsellor. If you are in danger, contact your local emergency services.')}</T>
          </Row>
        </>
      ) : null}

      <Gap h={20} />
      {pages.length ? (
        <View>
          {pages.map((p, i) => (
            <View key={`${p.date}-${i}`}>
              <Divider />
              <Row gap={10} align="flex-start" style={{ paddingVertical: 14 }}>
                <View style={{ flex: 1 }}>
                  <T v="caption" color={c.ink3}>{fmtDayShort(p.date)}</T>
                  <T v="writing" style={{ marginTop: 4 }} selectable>{p.text}</T>
                </View>
                <IconButton name="delete" tone="plain" a11y={t('Remove this page')} onPress={() => remove(i)} />
              </Row>
            </View>
          ))}
        </View>
      ) : (
        <T v="writing" italic color={c.ink3} center style={{ paddingHorizontal: 12 }}>{t('This page is waiting for you — not judging you. Whatever you bring, you are welcome.')}</T>
      )}
    </FadeUp>
  );
}

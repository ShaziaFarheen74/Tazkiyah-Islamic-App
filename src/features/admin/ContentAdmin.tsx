/**
 * Admin: post duʿāʾs / durūd into the library, and ḥadīth for the daily card on Home.
 * Posts go live at once (everyone sees them the next time the app opens) and can be edited,
 * hidden or deleted. The database only lets accounts on the admin list write (see the
 * posted_content migration), so these screens can't be misused by anyone else.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Sheet, toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { Arabic, Button, Card, Chip, Field, Gap, Notice, Row, T, Toggle } from '@/components/ui';
import { STARTER_HADITH } from '@/content/dailyHadith';
import { POSTABLE_CATS, isNew, pickDailyHadith, type PostedDuaRow, type PostedHadithRow } from '@/content/posted';
import type { DuaCat } from '@/content/types';
import { CAT_META } from '@/features/ibadah/library';
import { t } from '@/i18n';
import { citeText } from '@/i18n/cite';
import { addDays, fmtDayShort, fmtShort, todayKey } from '@/lib/dates';
import { refreshPosted } from '@/lib/postedContent';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

const GRADES = [
  { label: 'Qur’an', grade: 'From the Qur’an', weak: false },
  { label: 'Ṣaḥīḥ', grade: 'Graded ṣaḥīḥ (authentic)', weak: false },
  { label: 'Ḥasan', grade: 'Graded ḥasan (good)', weak: false },
  { label: 'Ḍaʿīf', grade: 'Graded ḍaʿīf (weak)', weak: true },
  { label: 'Not from a ḥadīth', grade: 'Not from the Qur’an or Sunnah — a later devotional text', weak: true },
];

const errText = (e: { message?: string; code?: string } | null) =>
  !e ? '' : e.code === '42501' || /row-level security|forbidden|permission/i.test(e.message ?? '') ? t('This account isn’t on the admin list.') : t('Couldn’t save. Check your connection and try again.');

const dateLabel = (iso: string) => fmtShort(iso.slice(0, 10));
const isDateKey = (k: string) => /^\d{4}-\d{2}-\d{2}$/.test(k) && !Number.isNaN(Date.parse(k));

/** Two taps to delete, so nothing goes by accident. */
function DeleteButton({ onDelete }: { onDelete: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t); }, [armed]);
  return <Button label={armed ? t('Tap again to delete') : t('Delete')} variant={armed ? 'danger' : 'text'} small onPress={() => (armed ? onDelete() : setArmed(true))} />;
}

function Label({ children, hint }: { children: string; hint?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ marginTop: 14, marginBottom: 6 }}>
      <T v="label">{children}</T>
      {hint ? <T v="caption" color={c.ink3}>{hint}</T> : null}
    </View>
  );
}

function StatusPill({ hidden, created }: { hidden: boolean; created: string }) {
  const { c } = useTheme();
  if (!hidden && !isNew(created)) return null;
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: hidden ? c.sand : c.forest }}>
      <Text style={{ fontFamily: fonts.sansSemi, fontSize: 11, color: hidden ? c.ink2 : c.onForest }}>{hidden ? t('Hidden') : t('New')}</Text>
    </View>
  );
}

/* ================================================================ duʿāʾs & durūd */

type DuaDraft = {
  id: string | null; title: string; cat: DuaCat; ar: string; tr: string; en: string; context: string;
  cite: string; grade: string; weak: boolean; dhikr: boolean; target: string; hidden: boolean;
};
const emptyDua = (): DuaDraft => ({ id: null, title: '', cat: 'salawat', ar: '', tr: '', en: '', context: '', cite: '', grade: '', weak: false, dhikr: false, target: '', hidden: false });
const duaDraftOf = (r: PostedDuaRow): DuaDraft => ({
  id: r.id, title: r.title, cat: r.cat, ar: r.ar, tr: r.tr, en: r.en, context: r.context ?? '', cite: r.cite, grade: r.grade,
  weak: r.weak, dhikr: r.dhikr, target: r.dhikr_target ? String(r.dhikr_target) : '', hidden: r.hidden,
});

export function PostedDuasAdmin() {
  const { c } = useTheme();
  const [rows, setRows] = useState<PostedDuaRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState<DuaDraft | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase!.from('posted_duas').select('*').order('created_at', { ascending: false });
    if (error) { setFailed(true); return; }
    setFailed(false); setRows((data ?? []) as PostedDuaRow[]);
  }, []);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  const after = async (msg: string) => { setDraft(null); toast(msg); await load(); refreshPosted(true); };

  const missing = draft ? [
    draft.title.trim().length < 2 && t('a title'),
    draft.en.trim().length < 2 && t('the meaning in English'),
    draft.cite.trim().length < 2 && t('the source'),
    draft.grade.trim().length < 2 && t('the grade'),
    draft.dhikr && draft.target && !(Number(draft.target) >= 1) && t('a valid count'),
  ].filter(Boolean) as string[] : [];

  const save = async () => {
    if (!draft || missing.length) return;
    setBusy(true);
    const row = {
      title: draft.title.trim(), cat: draft.cat, ar: draft.ar.trim(), tr: draft.tr.trim(), en: draft.en.trim(),
      context: draft.context.trim() || null, cite: draft.cite.trim(), grade: draft.grade.trim(), weak: draft.weak,
      dhikr: draft.dhikr, dhikr_target: draft.dhikr && draft.target ? Math.round(Number(draft.target)) : null, hidden: draft.hidden,
    };
    const { error } = draft.id
      ? await supabase!.from('posted_duas').update(row).eq('id', draft.id)
      : await supabase!.from('posted_duas').insert(row);
    setBusy(false);
    if (error) { toast(errText(error)); return; }
    after(draft.id ? t('Saved. Everyone sees the change next time they open the app.') : t('Posted. It’s in the library for everyone now.'));
  };
  const setHidden = async (r: { id: string }, hidden: boolean) => {
    const { error } = await supabase!.from('posted_duas').update({ hidden }).eq('id', r.id);
    if (error) { toast(errText(error)); return; }
    after(hidden ? t('Hidden. It no longer shows in the app.') : t('Shown again in the library.'));
  };
  const remove = async (id: string) => {
    const { error } = await supabase!.from('posted_duas').delete().eq('id', id);
    if (error) { toast(errText(error)); return; }
    after(t('Deleted.'));
  };

  const set = (p: Partial<DuaDraft>) => setDraft(d => (d ? { ...d, ...p } : d));

  return (
    <View>
      <T v="caption" style={{ marginTop: 4 }}>
        {t('What you post joins the Duʿāʾ library under its category, is found by search, and carries a “New” tag for two weeks. It goes live for everyone at once; you can edit, hide or delete it any time.')}
      </T>
      <Gap h={14} />
      <Button label={t('Post a duʿāʾ or durūd')} iconLeft="add" full onPress={() => setDraft(emptyDua())} />
      <Gap h={14} />
      {failed ? <Notice>{t('Couldn’t load your posts. Check your connection.')}</Notice>
        : !rows ? <ActivityIndicator color={c.forest} />
        : !rows.length ? <Notice tone="card">{t('Nothing posted yet. The built-in library is still there; what you post is added to it.')}</Notice>
        : (
          <Card pad={0}>
            {rows.map((r, i) => (
              <Pressable key={r.id} onPress={() => setDraft(duaDraftOf(r))} accessibilityRole="button" accessibilityLabel={t('Edit {title}', { title: r.title })}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: i === rows.length - 1 ? 0 : 1, borderBottomColor: c.line, opacity: pressed ? 0.7 : r.hidden ? 0.6 : 1 })}>
                <View style={{ flex: 1 }}>
                  <Row gap={8}><T v="label" numberOfLines={1} style={{ flexShrink: 1 }}>{r.title}</T><StatusPill hidden={r.hidden} created={r.created_at} /></Row>
                  <T v="caption" numberOfLines={1}>{CAT_META[r.cat]?.label ? t(CAT_META[r.cat].label) : r.cat} · {citeText(r.cite)} · {dateLabel(r.created_at)}</T>
                </View>
                <Icon name="edit" size={18} color={c.ink3} />
              </Pressable>
            ))}
          </Card>
        )}

      <Sheet visible={!!draft} onClose={() => setDraft(null)}>
        {draft ? (
          <View>
            <T v="section">{draft.id ? t('Edit duʿāʾ') : t('Post a duʿāʾ or durūd')}</T>
            <T v="caption" style={{ marginTop: 4 }}>{t('Sources you can trust: give the exact reference and its grade. If it isn’t from a ḥadīth, say so; the card will tell readers plainly.')}</T>

            <Label>{t('Title')}</Label>
            <Field value={draft.title} onChangeText={v => set({ title: v })} serif={false} placeholder={t('e.g. Durūd for Friday')} maxLength={120} accessibilityLabel={t('Title')} />

            <Label>{t('Category')}</Label>
            <Row gap={8} wrap>
              {POSTABLE_CATS.map(k => <Chip key={k} small label={t(CAT_META[k].label)} selected={draft.cat === k} onPress={() => set({ cat: k })} />)}
            </Row>

            <Label hint={t('Optional. Typed or pasted, with its marks.')}>{t('Arabic')}</Label>
            <Field value={draft.ar} onChangeText={v => set({ ar: v })} multiline serif={false} placeholder="النص العربي" accessibilityLabel={t('Arabic text')}
              style={{ fontFamily: fonts.arabic, fontSize: 22, lineHeight: 38, textAlign: 'right', writingDirection: 'rtl' }} />

            <Label hint={t('Optional.')}>{t('Transliteration')}</Label>
            <Field value={draft.tr} onChangeText={v => set({ tr: v })} multiline serif={false} minHeight={70} placeholder="Allāhumma ṣalli ʿalā Muḥammad…" accessibilityLabel={t('Transliteration')} />

            <Label>{t('Meaning in English')}</Label>
            <Field value={draft.en} onChangeText={v => set({ en: v })} multiline serif={false} placeholder="O Allah, send blessings upon Muḥammad…" accessibilityLabel={t('Meaning in English')} />

            <Label hint={t('Optional. When or why to read it.')}>{t('Note')}</Label>
            <Field value={draft.context} onChangeText={v => set({ context: v })} multiline serif={false} minHeight={60} maxLength={1000} placeholder={t('e.g. Read it often on Fridays.')} accessibilityLabel={t('Note')} />

            <Label hint={t('Book and number, e.g. Ṣaḥīḥ Muslim 408 · or Sūrat al-Aḥzāb 33:56')}>{t('Source')}</Label>
            <Field value={draft.cite} onChangeText={v => set({ cite: v })} serif={false} maxLength={300} placeholder="Ṣaḥīḥ Muslim 408" accessibilityLabel={t('Source')} />

            <Label>{t('Grade')}</Label>
            <Row gap={8} wrap>
              {GRADES.map(g => <Chip key={g.label} small label={t(g.label)} selected={draft.grade === g.grade} onPress={() => set({ grade: g.grade, weak: g.weak })} />)}
            </Row>
            <Gap h={8} />
            <Field value={draft.grade} onChangeText={v => set({ grade: v })} serif={false} maxLength={200} placeholder={t('Or type it, e.g. Graded ṣaḥīḥ by al-Albānī')} accessibilityLabel={t('Grade')} />

            <Row gap={12} style={{ marginTop: 16 }}>
              <View style={{ flex: 1 }}>
                <T v="label">{t('Weak, or not from a ḥadīth')}</T>
                <T v="caption">{t('Shows an info mark instead of the gold verified mark.')}</T>
              </View>
              <Toggle value={draft.weak} onChange={v => set({ weak: v })} a11y={t('Weak, or not from a ḥadīth')} />
            </Row>
            <Row gap={12} style={{ marginTop: 14 }}>
              <View style={{ flex: 1 }}>
                <T v="label">{t('Offer as a dhikr')}</T>
                <T v="caption">{t('People can add it to their counted dhikr goals.')}</T>
              </View>
              <Toggle value={draft.dhikr} onChange={v => set({ dhikr: v })} a11y={t('Offer as a dhikr')} />
            </Row>
            {draft.dhikr ? (
              <>
                <Label hint={t('Leave empty for no fixed number.')}>{t('Suggested count')}</Label>
                <Field value={draft.target} onChangeText={v => set({ target: v.replace(/\D/g, '') })} serif={false} keyboardType="number-pad" maxLength={6} placeholder={t('e.g. 100')} accessibilityLabel={t('Suggested count')} />
              </>
            ) : null}

            {missing.length ? <><Gap h={14} /><Notice>{t('Still needed: {list}.', { list: missing.join(', ') })}</Notice></> : null}
            <Gap h={16} />
            <Button label={busy ? t('Saving…') : draft.id ? t('Save changes') : t('Post to the library')} full disabled={busy || !!missing.length} onPress={save} />
            {draft.id ? (
              <Row justify="space-between" style={{ marginTop: 10 }}>
                <Button label={draft.hidden ? t('Show in the app') : t('Hide from the app')} variant="text" small onPress={() => setHidden({ id: draft.id! }, !draft.hidden)} />
                <DeleteButton onDelete={() => remove(draft.id!)} />
              </Row>
            ) : null}
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

/* ================================================================ daily ḥadīth */

const PROPHET = 'The Prophet Muḥammad ﷺ';
type HadithDraft = { id: string | null; text: string; ar: string; who: string; src: string; show_on: string; hidden: boolean };
const emptyHadith = (): HadithDraft => ({ id: null, text: '', ar: '', who: PROPHET, src: '', show_on: '', hidden: false });
const hadithDraftOf = (r: PostedHadithRow): HadithDraft => ({ id: r.id, text: r.text, ar: r.ar ?? '', who: r.who, src: r.src, show_on: r.show_on ?? '', hidden: r.hidden });

export function PostedHadithAdmin() {
  const { c } = useTheme();
  const [rows, setRows] = useState<PostedHadithRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState<HadithDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const today = todayKey();

  const load = useCallback(async () => {
    const { data, error } = await supabase!.from('posted_hadith').select('*').order('created_at', { ascending: false });
    if (error) { setFailed(true); return; }
    setFailed(false); setRows((data ?? []) as PostedHadithRow[]);
  }, []);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  /** What Home shows for the coming week, with everything posted so far. */
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const k = addDays(today, i);
    return { k, h: pickDailyHadith(k, STARTER_HADITH, rows ?? []) };
  }), [rows, today]);

  const after = async (msg: string) => { setDraft(null); toast(msg); await load(); refreshPosted(true); };

  const missing = draft ? [
    draft.text.trim().length < 2 && t('the ḥadīth text'),
    draft.who.trim().length < 2 && t('who said it'),
    draft.src.trim().length < 2 && t('the source'),
    draft.show_on && !isDateKey(draft.show_on) && t('a date written as YYYY-MM-DD'),
  ].filter(Boolean) as string[] : [];

  const save = async () => {
    if (!draft || missing.length) return;
    setBusy(true);
    const row = { text: draft.text.trim(), ar: draft.ar.trim() || null, who: draft.who.trim(), src: draft.src.trim(), show_on: draft.show_on || null, hidden: draft.hidden };
    const { error } = draft.id
      ? await supabase!.from('posted_hadith').update(row).eq('id', draft.id)
      : await supabase!.from('posted_hadith').insert(row);
    setBusy(false);
    if (error) { toast(errText(error)); return; }
    after(draft.id ? t('Saved.') : row.show_on ? t('Posted for {date}.', { date: fmtDayShort(row.show_on) }) : t('Posted. It’s today’s ḥadīth if today is free, otherwise the next free day.'));
  };
  const setHidden = async (id: string, hidden: boolean) => {
    const { error } = await supabase!.from('posted_hadith').update({ hidden }).eq('id', id);
    if (error) { toast(errText(error)); return; }
    after(hidden ? t('Hidden. It no longer shows in the app.') : t('Shown again.'));
  };
  const remove = async (id: string) => {
    const { error } = await supabase!.from('posted_hadith').delete().eq('id', id);
    if (error) { toast(errText(error)); return; }
    after(t('Deleted.'));
  };
  const set = (p: Partial<HadithDraft>) => setDraft(d => (d ? { ...d, ...p } : d));

  return (
    <View>
      <T v="caption" style={{ marginTop: 4 }}>
        {t('Home shows one ḥadīth a day. A new post shows the day you post it (or the next free day), then joins the rotation with the {n} built in. Pin one to a date for a special day.', { n: STARTER_HADITH.length })}
      </T>
      <Gap h={14} />
      <Button label={t('Post a ḥadīth')} iconLeft="add" full onPress={() => setDraft(emptyHadith())} />

      <Card pad={16} style={{ marginTop: 14 }}>
        <T v="overline" color={c.ink3}>{t('The coming week on Home')}</T>
        {week.map(({ k, h }, i) => (
          <View key={k} style={{ paddingVertical: 10, borderBottomWidth: i === week.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
            <T v="caption" color={i === 0 ? c.forest : c.ink3}>{i === 0 ? t('Today') : fmtDayShort(k)}</T>
            <T numberOfLines={2} color={c.ink} style={{ marginTop: 2 }}>{t(h.text)}</T>
            <T v="caption" color={c.ink3} numberOfLines={1}>{citeText(h.src)}</T>
          </View>
        ))}
      </Card>

      <T v="overline" color={c.ink3} style={{ marginTop: 18, marginBottom: 8 }}>{t('Your posts')}</T>
      {failed ? <Notice>{t('Couldn’t load your posts. Check your connection.')}</Notice>
        : !rows ? <ActivityIndicator color={c.forest} />
        : !rows.length ? <Notice tone="card">{t('Nothing posted yet. Home is using the built-in set.')}</Notice>
        : (
          <Card pad={0}>
            {rows.map((r, i) => (
              <Pressable key={r.id} onPress={() => setDraft(hadithDraftOf(r))} accessibilityRole="button" accessibilityLabel={t('Edit ḥadīth: {text}', { text: r.text.slice(0, 60) })}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: i === rows.length - 1 ? 0 : 1, borderBottomColor: c.line, opacity: pressed ? 0.7 : r.hidden ? 0.6 : 1 })}>
                <View style={{ flex: 1 }}>
                  <T numberOfLines={2} color={c.ink}>{r.text}</T>
                  <Row gap={8} style={{ marginTop: 2 }}>
                    <T v="caption" numberOfLines={1} style={{ flexShrink: 1 }}>{citeText(r.src)} · {r.show_on ? t('pinned to {date}', { date: fmtDayShort(r.show_on) }) : t('posted {date}', { date: dateLabel(r.created_at) })}</T>
                    <StatusPill hidden={r.hidden} created={r.created_at} />
                  </Row>
                </View>
                <Icon name="edit" size={18} color={c.ink3} />
              </Pressable>
            ))}
          </Card>
        )}

      <Sheet visible={!!draft} onClose={() => setDraft(null)}>
        {draft ? (
          <View>
            <T v="section">{draft.id ? t('Edit ḥadīth') : t('Post a ḥadīth')}</T>
            <T v="caption" style={{ marginTop: 4 }}>{t('Keep it short enough to read at a glance. Quote the translation as it is, and give the exact reference.')}</T>

            <Label hint={t('In quotation marks, as translated.')}>{t('Ḥadīth (English)')}</Label>
            <Field value={draft.text} onChangeText={v => set({ text: v })} multiline serif={false} maxLength={1200} placeholder="“The most beloved of deeds to Allah…”" accessibilityLabel={t('Ḥadīth text in English')} />

            <Label hint={t('Optional.')}>{t('Arabic')}</Label>
            <Field value={draft.ar} onChangeText={v => set({ ar: v })} multiline serif={false} minHeight={70} placeholder="النص العربي" accessibilityLabel={t('Arabic text')}
              style={{ fontFamily: fonts.arabic, fontSize: 22, lineHeight: 38, textAlign: 'right', writingDirection: 'rtl' }} />

            <Label>{t('Said by')}</Label>
            <Field value={draft.who} onChangeText={v => set({ who: v })} serif={false} maxLength={160} accessibilityLabel={t('Said by')} />

            <Label hint={t('Book, number and grade, e.g. Jāmiʿ al-Tirmidhī 2499 · graded ḥasan (good)')}>{t('Source')}</Label>
            <Field value={draft.src} onChangeText={v => set({ src: v })} serif={false} maxLength={300} placeholder="Ṣaḥīḥ al-Bukhārī 6464" accessibilityLabel={t('Source')} />

            <Label hint={t('Leave as “Any day” to add it to the rotation.')}>{t('Show on a date')}</Label>
            <Row gap={8} wrap>
              <Chip small label={t('Any day')} selected={!draft.show_on} onPress={() => set({ show_on: '' })} />
              <Chip small label={t('Today')} selected={draft.show_on === today} onPress={() => set({ show_on: today })} />
              <Chip small label={t('Tomorrow')} selected={draft.show_on === addDays(today, 1)} onPress={() => set({ show_on: addDays(today, 1) })} />
            </Row>
            <Gap h={8} />
            <Field value={draft.show_on} onChangeText={v => set({ show_on: v.trim() })} serif={false} maxLength={10} placeholder={t('Or a date: YYYY-MM-DD')} accessibilityLabel={t('Date to show it, YYYY-MM-DD')} />

            {draft.text.trim() ? (
              <Card tone="quiet" pad={14} style={{ marginTop: 16 }}>
                <T v="overline" color={c.ink3}>{t('Preview')}</T>
                {draft.ar.trim() ? <Arabic size={20} style={{ textAlign: 'center', marginTop: 6 }}>{draft.ar.trim()}</Arabic> : null}
                <T v="writing" italic center color={c.ink2} style={{ marginTop: 6 }}>{draft.text.trim()}</T>
                <T v="caption" center color={c.ink3} style={{ marginTop: 6 }}>— {draft.who.trim()} · {draft.src.trim()}</T>
              </Card>
            ) : null}

            {missing.length ? <><Gap h={14} /><Notice>{t('Still needed: {list}.', { list: missing.join(', ') })}</Notice></> : null}
            <Gap h={16} />
            <Button label={busy ? t('Saving…') : draft.id ? t('Save changes') : t('Post')} full disabled={busy || !!missing.length} onPress={save} />
            {draft.id ? (
              <Row justify="space-between" style={{ marginTop: 10 }}>
                <Button label={draft.hidden ? t('Show in the app') : t('Hide from the app')} variant="text" small onPress={() => setHidden(draft.id!, !draft.hidden)} />
                <DeleteButton onDelete={() => remove(draft.id!)} />
              </Row>
            ) : null}
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}

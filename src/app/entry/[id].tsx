import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Sheet, toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { BackPill, Button, Card, Chip, EmptyState, Field, Gap, Overline, PrivateLine, Row, Screen, T } from '@/components/ui';
import { AREAS } from '@/content/library';
import { t } from '@/i18n';
import { WritingAids } from '@/features/reflect/WritingAids';
import { fmtFull, fmtTime, todayKey } from '@/lib/dates';
import type { Entry, QA } from '@/store/types';
import { uid, useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';
import { track } from '@/lib/usage';

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const isDayKey = (v: string | undefined): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
const back = () => { if (router.canGoBack()) router.back(); else router.replace('/reflect?section=journal'); };

export default function EntryRoute() {
  const params = useLocalSearchParams<{ id: string; date?: string; title?: string }>();
  const id = one(params.id) ?? '';
  const entry = useStore(s => s.entries.find(e => e.id === id));

  if (id === 'new') return <NewNote date={isDayKey(one(params.date)) ? one(params.date)! : todayKey()} initialTitle={one(params.title) ?? ''} />;
  if (!entry) {
    return (
      <Screen>
        <BackPill label={t('Journal')} onPress={back} />
        <Gap h={28} />
        <EmptyState icon="menu_book" title={t('This entry isn’t here')} body={t('It may have been deleted. Your other pages are safe in your journal.')} action={<Button label={t('Open journal')} small variant="secondary" onPress={() => router.replace('/reflect?section=journal')} />} />
      </Screen>
    );
  }
  return <EntryView entry={entry} />;
}

/* ------------------------------ New note ------------------------------ */
function NewNote({ date, initialTitle }: { date: string; initialTitle: string }) {
  const { c } = useTheme();
  const saveEntry = useStore(s => s.saveEntry);
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState('');
  const [areas, setAreas] = useState<string[]>([]);
  const canSave = !!(title.trim() || body.trim());

  const save = () => {
    if (!canSave) return;
    const now = new Date().toISOString();
    const e: Entry = { id: uid(), date, createdAt: now, updatedAt: now, type: 'note', title: title.trim() || t('Note'), body: body.trim(), areas, intention: '', qa: [] };
    saveEntry(e);
    track('note_saved');
    toast(t('Note kept'));
    router.replace(`/entry/${e.id}`);
  };

  return (
    <Screen>
      <Row justify="space-between">
        <BackPill label={t('Journal')} onPress={back} />
        <Button label={t('Save')} small disabled={!canSave} onPress={save} a11y={t('Save note')} />
      </Row>
      <Gap h={22} />
      <Overline>{t('New note')}</Overline>
      <T v="title" style={{ marginTop: 6 }}>{fmtFull(date)}</T>
      <Gap h={18} />
      <Field value={title} onChangeText={setTitle} placeholder={t('Title (optional)')} accessibilityLabel={t('Note title')} returnKeyType="next" />
      <Gap h={12} />
      <Field multiline value={body} onChangeText={setBody} placeholder={t('Write freely…')} accessibilityLabel={t('Note')} minHeight={220} autoFocus />
      <WritingAids value={body} setValue={setBody} />
      <PrivateLine />
      <Gap h={22} />
      <T v="label" color={c.ink2}>{t('Does this touch an area you’re working on?')}</T>
      <Row gap={8} wrap style={{ marginTop: 10 }}>
        {AREAS.map(a => <Chip key={a.id} small label={t(a.label)} icon={a.icon} selected={areas.includes(a.id)} onPress={() => setAreas(x => (x.includes(a.id) ? x.filter(i => i !== a.id) : [...x, a.id]))} />)}
      </Row>
      <Gap h={26} />
      <Button label={t('Keep this note')} icon="check" full disabled={!canSave} onPress={save} />
    </Screen>
  );
}

/* ----------------------------- Read / edit ---------------------------- */
function EntryView({ entry }: { entry: Entry }) {
  const { c } = useTheme();
  const saveEntry = useStore(s => s.saveEntry);
  const deleteEntry = useStore(s => s.deleteEntry);
  const restoreEntry = useStore(s => s.restoreEntry);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [title, setTitle] = useState(entry.title);
  const [body, setBody] = useState(entry.body);
  const [intention, setIntention] = useState(entry.intention);
  const [qa, setQa] = useState<QA[]>(entry.qa);
  const [areas, setAreas] = useState<string[]>(entry.areas);
  const isNote = entry.type === 'note';

  const startEdit = () => { setTitle(entry.title); setBody(entry.body); setIntention(entry.intention); setQa(entry.qa); setAreas(entry.areas); setEditing(true); };
  const save = () => {
    saveEntry({ ...entry, title: title.trim() || (isNote ? t('Note') : entry.title), body: body.trim(), intention: intention.trim(), qa: qa.map(x => ({ ...x, text: x.text.trim() })), areas, updatedAt: new Date().toISOString() });
    setEditing(false);
    toast(t('Changes saved'));
  };
  const remove = () => {
    setConfirm(false);
    const res = deleteEntry(entry.id);
    back();
    if (res) toast(t('Entry deleted'), () => restoreEntry(res.entry, res.idx));
  };
  const tags = (editing ? areas : entry.areas).map(a => AREAS.find(x => x.id === a)).filter((a): a is (typeof AREAS)[number] => !!a);

  return (
    <Screen>
      <Row justify="space-between">
        <BackPill label={t('Journal')} onPress={back} />
        {editing ? (
          <Row gap={8}>
            <Button label={t('Cancel')} small variant="secondary" onPress={() => setEditing(false)} />
            <Button label={t('Save')} small onPress={save} a11y={t('Save changes')} />
          </Row>
        ) : (
          <Row gap={8}>
            <Button label={t('Edit')} small variant="secondary" iconLeft="edit" onPress={startEdit} a11y={t('Edit entry')} />
            <Button label={t('Delete')} small variant="secondary" iconLeft="delete" onPress={() => setConfirm(true)} a11y={t('Delete entry')} />
          </Row>
        )}
      </Row>
      <Gap h={22} />
      <Overline>{`${t(isNote ? 'Note' : 'Muhasaba')} · ${fmtTime(new Date(entry.createdAt))}`}</Overline>
      <T v="title" style={{ marginTop: 6 }}>{fmtFull(entry.date)}</T>
      {editing ? (
        <Field value={title} onChangeText={setTitle} placeholder={t('Title')} accessibilityLabel={t('Entry title')} style={{ marginTop: 14 }} />
      ) : (
        <T v="writing" italic color={c.ink2} style={{ marginTop: 6 }}>{isNote ? entry.title : t(entry.title)}</T>
      )}
      {Date.parse(entry.updatedAt) - Date.parse(entry.createdAt) > 60000 && !editing ? <T v="caption" color={c.ink3} style={{ marginTop: 6 }}>{t('Edited {time}', { time: fmtTime(new Date(entry.updatedAt)) })}</T> : null}
      <Gap h={22} />

      {isNote ? (
        editing ? (
          <>
            <Field multiline value={body} onChangeText={setBody} placeholder={t('Write freely…')} accessibilityLabel={t('Note')} minHeight={220} />
            <WritingAids value={body} setValue={setBody} />
          </>
        ) : entry.body ? (
          <T v="writing" selectable>{entry.body}</T>
        ) : (
          <T v="writing" italic color={c.ink3}>{t('Nothing written on this page.')}</T>
        )
      ) : (
        <View style={{ gap: 22 }}>
          {(editing ? qa : entry.qa).map((x, i) => (
            <View key={x.qid ?? i}>
              <Overline color={c.ink3}>{t('Question {n}', { n: i + 1 })}</Overline>
              <T v="section" style={{ marginTop: 4 }}>{t(x.q)}</T>
              {x.chip ? <View style={{ marginTop: 8 }}><Chip tone="tag" label={t(x.chip)} /></View> : null}
              {editing ? (
                <>
                  <Field multiline value={x.text} onChangeText={v => setQa(a => a.map((y, j) => (j === i ? { ...y, text: v } : y)))} placeholder={t('Write privately…')} accessibilityLabel={t(x.q)} style={{ marginTop: 10 }} />
                  <WritingAids value={x.text} setValue={fn => setQa(a => a.map((y, j) => (j === i ? { ...y, text: fn(y.text) } : y)))} begin={false} what="answer" />
                </>
              ) : x.text ? (
                <T v="writing" selectable style={{ marginTop: 8 }}>{x.text}</T>
              ) : x.chip ? null : (
                <T v="label" color={c.ink3} style={{ marginTop: 8 }}>{t('Skipped')}</T>
              )}
            </View>
          ))}
          {!entry.qa.length ? <T v="writing" italic color={c.ink3}>{t('Reflected without writing — and that counts.')}</T> : null}
        </View>
      )}

      {!isNote && (editing || entry.intention) ? (
        <>
          <Gap h={24} />
          <Card tone="quiet" pad={18}>
            <Row gap={8}>
              <Icon name="flag" size={18} color={c.goldInk} />
              <Overline>{t('Intention for the next day')}</Overline>
            </Row>
            {editing ? (
              <>
                <Field multiline value={intention} onChangeText={setIntention} placeholder={t('Tomorrow, in shāʾ Allāh, I will…')} accessibilityLabel={t('Intention for the next day')} minHeight={80} style={{ marginTop: 10 }} />
                <WritingAids value={intention} setValue={setIntention} begin={false} what="intention" />
              </>
            ) : (
              <T v="writing" selectable style={{ marginTop: 8 }}>{entry.intention}</T>
            )}
          </Card>
        </>
      ) : null}

      {editing ? (
        <>
          <PrivateLine />
          <Gap h={20} />
          <T v="label" color={c.ink2}>{t('Areas this touches')}</T>
          <Row gap={8} wrap style={{ marginTop: 10 }}>
            {AREAS.map(a => <Chip key={a.id} small label={t(a.label)} icon={a.icon} selected={areas.includes(a.id)} onPress={() => setAreas(x => (x.includes(a.id) ? x.filter(i => i !== a.id) : [...x, a.id]))} />)}
          </Row>
          <Gap h={26} />
          <Button label={t('Save changes')} icon="check" full onPress={save} />
        </>
      ) : tags.length ? (
        <Row gap={8} wrap style={{ marginTop: 22 }}>
          {tags.map(a => <Chip key={a.id} tone="tag" label={t(a.label)} />)}
        </Row>
      ) : null}

      <Sheet visible={confirm} onClose={() => setConfirm(false)}>
        <T v="section">{t('Delete this entry?')}</T>
        <T style={{ marginTop: 8 }}>{t('It will be removed from your journal on this device. You can undo straight afterwards.')}</T>
        <Gap h={18} />
        <Button label={t('Delete entry')} variant="danger" full onPress={remove} />
        <Gap h={10} />
        <Button label={t('Keep it')} variant="secondary" full onPress={() => setConfirm(false)} />
      </Sheet>
    </Screen>
  );
}

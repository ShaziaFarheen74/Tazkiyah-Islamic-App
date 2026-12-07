import React, { useState } from 'react';
import { Sheet } from '@/components/Feedback';
import { Button, Chip, Field, Gap, Row, T } from '@/components/ui';
import { fmtCount, GoalInput, MAX_ARABIC, MAX_TITLE, parseCount, TARGET_PRESETS } from '@/store/dhikr';
import type { DhikrGoal } from '@/store/types';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

type Target = number | 'custom' | 'open';
const isPreset = (n: number) => (TARGET_PRESETS as readonly number[]).includes(n);

/** Create a dhikr goal, or edit one. Editing never changes the count. */
export function DhikrGoalSheet({ visible, goal, onClose, onSave }: { visible: boolean; goal?: DhikrGoal | null; onClose: () => void; onSave: (input: GoalInput) => void }) {
  const { c } = useTheme();
  const [title, setTitle] = useState('');
  const [arabic, setArabic] = useState('');
  const [target, setTarget] = useState<Target>('open');
  const [custom, setCustom] = useState('');

  // Start from the goal being edited (or a blank form) each time the sheet opens.
  const [opened, setOpened] = useState<{ visible: boolean; goal?: DhikrGoal | null }>({ visible: false });
  if (visible !== opened.visible || goal !== opened.goal) {
    setOpened({ visible, goal });
    if (visible) {
      const t = goal?.targetCount ?? null;
      setTitle(goal?.title ?? '');
      setArabic(goal?.arabicText ?? '');
      setTarget(t === null ? 'open' : isPreset(t) ? t : 'custom');
      setCustom(t !== null && !isPreset(t) ? String(t) : '');
    }
  }

  const customCount = parseCount(custom);
  const targetCount = target === 'open' ? null : target === 'custom' ? customCount : target;
  const valid = !!title.trim() && (target !== 'custom' || customCount !== null);
  const save = () => { if (valid) onSave({ title, arabicText: arabic, targetCount }); };

  return (
    <Sheet visible={visible} onClose={onClose}>
      <T v="section">{goal ? 'Edit dhikr goal' : 'New dhikr goal'}</T>
      <T style={{ marginTop: 6 }}>{goal ? 'Your count stays exactly as it is.' : 'Something you would like to recite many times, over as long as it takes.'}</T>
      <Gap h={14} />
      <T v="label" style={{ marginBottom: 8 }}>Name</T>
      <Field serif={false} value={title} onChangeText={setTitle} maxLength={MAX_TITLE} placeholder="e.g. Istighfār (seeking forgiveness)" accessibilityLabel="Name of the dhikr" returnKeyType="done" autoFocus={!goal} />
      <Gap h={14} />
      <T v="label" style={{ marginBottom: 8 }}>Arabic text <T v="caption" color={c.ink3}>· optional</T></T>
      <Field serif={false} value={arabic} onChangeText={setArabic} maxLength={MAX_ARABIC} multiline minHeight={56} placeholder="Type or paste the words, if you’d like to see them as you count" accessibilityLabel="Arabic text, optional"
        style={arabic ? { fontFamily: fonts.arabic, fontSize: 22, lineHeight: 38, textAlign: 'right', writingDirection: 'rtl' } : null} />
      <Gap h={14} />
      <T v="label" style={{ marginBottom: 8 }}>How many?</T>
      <Row wrap gap={8}>
        {TARGET_PRESETS.map(n => <Chip key={n} small label={fmtCount(n)} selected={target === n} onPress={() => setTarget(n)} />)}
        <Chip small label="Another number" selected={target === 'custom'} onPress={() => setTarget('custom')} />
        <Chip small label="No target" icon="all_inclusive" selected={target === 'open'} onPress={() => setTarget('open')} />
      </Row>
      {target === 'custom' ? (
        <Field serif={false} value={custom} onChangeText={v => setCustom(v.replace(/[^0-9]/g, '').slice(0, 8))} keyboardType="number-pad" inputMode="numeric" placeholder="Your number" accessibilityLabel="Your own target number" style={{ marginTop: 10 }} />
      ) : null}
      <T v="caption" color={c.ink3} style={{ marginTop: 10 }}>{target === 'open' ? 'It will simply keep count, with no number to reach.' : 'There is no deadline. Your count is kept until you get there.'}</T>
      <Gap h={18} />
      <Button full label={goal ? 'Save' : 'Begin'} onPress={save} disabled={!valid} />
    </Sheet>
  );
}

import React, { useState } from 'react';
import { Sheet } from '@/components/Feedback';
import { Button, Chip, Field, Gap, Row, T } from '@/components/ui';
import { fmtCount, GoalInput, MAX_ARABIC, MAX_TITLE, parseCount, TARGET_PRESETS } from '@/store/dhikr';
import type { DhikrGoal } from '@/store/types';
import { t } from '@/i18n';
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
      const tc = goal?.targetCount ?? null;
      setTitle(goal?.title ?? '');
      setArabic(goal?.arabicText ?? '');
      setTarget(tc === null ? 'open' : isPreset(tc) ? tc : 'custom');
      setCustom(tc !== null && !isPreset(tc) ? String(tc) : '');
    }
  }

  const customCount = parseCount(custom);
  const targetCount = target === 'open' ? null : target === 'custom' ? customCount : target;
  const valid = !!title.trim() && (target !== 'custom' || customCount !== null);
  const save = () => { if (valid) onSave({ title, arabicText: arabic, targetCount }); };

  return (
    <Sheet visible={visible} onClose={onClose}>
      <T v="section">{goal ? t('Edit dhikr goal') : t('New dhikr goal')}</T>
      <T style={{ marginTop: 6 }}>{goal ? t('Your count stays exactly as it is.') : t('Something you would like to recite many times, over as long as it takes.')}</T>
      <Gap h={14} />
      <T v="label" style={{ marginBottom: 8 }}>{t('Name')}</T>
      <Field serif={false} value={title} onChangeText={setTitle} maxLength={MAX_TITLE} placeholder={t('e.g. Istighfār (seeking forgiveness)')} accessibilityLabel={t('Name of the dhikr')} returnKeyType="done" autoFocus={!goal} />
      <Gap h={14} />
      <T v="label" style={{ marginBottom: 8 }}>{t('Arabic text')} <T v="caption" color={c.ink3}>{t('· optional')}</T></T>
      <Field serif={false} value={arabic} onChangeText={setArabic} maxLength={MAX_ARABIC} multiline minHeight={56} placeholder={t('Type or paste the words, if you’d like to see them as you count')} accessibilityLabel={t('Arabic text, optional')}
        style={arabic ? { fontFamily: fonts.arabic, fontSize: 22, lineHeight: 38, textAlign: 'right', writingDirection: 'rtl' } : null} />
      <Gap h={14} />
      <T v="label" style={{ marginBottom: 8 }}>{t('How many?')}</T>
      <Row wrap gap={8}>
        {TARGET_PRESETS.map(n => <Chip key={n} small label={fmtCount(n)} selected={target === n} onPress={() => setTarget(n)} />)}
        <Chip small label={t('Another number')} selected={target === 'custom'} onPress={() => setTarget('custom')} />
        <Chip small label={t('No target')} icon="all_inclusive" selected={target === 'open'} onPress={() => setTarget('open')} />
      </Row>
      {target === 'custom' ? (
        <Field serif={false} value={custom} onChangeText={v => setCustom(v.replace(/[^0-9]/g, '').slice(0, 8))} keyboardType="number-pad" inputMode="numeric" placeholder={t('Your number')} accessibilityLabel={t('Your own target number')} style={{ marginTop: 10 }} />
      ) : null}
      <T v="caption" color={c.ink3} style={{ marginTop: 10 }}>{target === 'open' ? t('It will simply keep count, with no number to reach.') : t('There is no deadline. Your count is kept until you get there.')}</T>
      <Gap h={18} />
      <Button full label={goal ? t('Save') : t('Begin')} onPress={save} disabled={!valid} />
    </Sheet>
  );
}

import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Gap, PillTabs, Screen } from '@/components/ui';
import { Daily } from '@/features/reflect/Daily';
import { Heart } from '@/features/reflect/Heart';
import { Journal } from '@/features/reflect/Journal';
import { Weekly } from '@/features/reflect/Weekly';
import { TabHeader } from '@/components/TabHeader';
import { t } from '@/i18n';

type Section = 'muhasaba' | 'heart' | 'journal' | 'weekly';
const SECTIONS: { id: Section; label: string }[] = [
  { id: 'muhasaba', label: 'Daily Muhasaba' },
  { id: 'heart', label: 'Between Me & Allah' },
  { id: 'journal', label: 'Journal' },
  { id: 'weekly', label: 'Weekly' },
];
const isSection = (v: unknown): v is Section => typeof v === 'string' && SECTIONS.some(s => s.id === v);

export default function ReflectTab() {
  const params = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<Section>(isSection(params.section) ? params.section : 'muhasaba');
  // Deep links such as /reflect?section=weekly switch the section when the param changes.
  const [seenParam, setSeenParam] = useState(params.section);
  if (params.section !== seenParam) { setSeenParam(params.section); if (isSection(params.section)) setSection(params.section); }

  return (
    <Screen tabbed>
      <TabHeader title={t('Reflect')} sub={t('Sit with yourself, honestly')} />
      <PillTabs items={SECTIONS.map(s => ({ ...s, label: t(s.label) }))} value={section} onChange={setSection} />
      <Gap h={24} />
      {section === 'muhasaba' ? <Daily /> : null}
      {section === 'heart' ? <Heart /> : null}
      {section === 'journal' ? <Journal /> : null}
      {section === 'weekly' ? <Weekly /> : null}
    </Screen>
  );
}

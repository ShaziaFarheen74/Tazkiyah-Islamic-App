import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { FadeUp, Gap, PillTabs, Screen } from '@/components/ui';
import { Dhikr } from '@/features/ibadah/Dhikr';
import { Dua } from '@/features/ibadah/Dua';
import { More } from '@/features/ibadah/More';
import { Quran } from '@/features/ibadah/Quran';
import { Salah } from '@/features/ibadah/Salah';
import { TabHeader } from '@/components/TabHeader';
import { t } from '@/i18n';

type Section = 'salah' | 'quran' | 'zikr' | 'dua' | 'more';
const SECTIONS: { id: Section; label: string }[] = [
  { id: 'salah', label: 'Salah' }, { id: 'quran', label: 'Qur’an' }, { id: 'zikr', label: 'Dhikr' }, { id: 'dua', label: 'Duʿāʾ' }, { id: 'more', label: 'More' },
];
const isSection = (v: unknown): v is Section => typeof v === 'string' && SECTIONS.some(s => s.id === v);

export default function IbadahScreen() {
  const params = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<Section>(isSection(params.section) ? params.section : 'salah');
  const scrollRef = useRef<{ scrollTo: (o: { y: number; animated?: boolean }) => void } | null>(null);

  // Deep links such as /ibadah?section=quran switch the section when the param changes.
  const [seenParam, setSeenParam] = useState(params.section);
  if (params.section !== seenParam) { setSeenParam(params.section); if (isSection(params.section)) setSection(params.section); }
  useEffect(() => { scrollRef.current?.scrollTo({ y: 0, animated: false }); }, [section]);

  return (
    <Screen tabbed scrollRef={scrollRef}>
      <TabHeader title={t('Ibādah')} sub={t('Worship · strengthen your connection with Allah')} />
      <PillTabs items={SECTIONS.map(s => ({ ...s, label: t(s.label) }))} value={section} onChange={setSection} />
      <Gap h={22} />
      <FadeUp key={section}>
        {section === 'salah' ? <Salah /> : section === 'quran' ? <Quran /> : section === 'zikr' ? <Dhikr /> : section === 'dua' ? <Dua /> : <More />}
      </FadeUp>
    </Screen>
  );
}

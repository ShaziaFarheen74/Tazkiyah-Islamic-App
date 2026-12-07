import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView } from 'react-native';
import { FadeUp, Gap, Overline, PillTabs, Screen } from '@/components/ui';
import { Akhlaq } from '@/features/grow/Akhlaq';
import { Deeds } from '@/features/grow/Deeds';
import { Ilm } from '@/features/grow/Ilm';
import { Journeys } from '@/features/grow/Journeys';
import { Rights } from '@/features/grow/Rights';
import { useTheme } from '@/theme/ThemeProvider';

const SECTIONS = [
  { id: 'akhlaq', label: 'Akhlāq' }, { id: 'journeys', label: 'Journeys' }, { id: 'ilm', label: 'ʿIlm' },
  { id: 'rights', label: 'Rights' }, { id: 'deeds', label: 'Good deeds' },
] as const;
type Sec = (typeof SECTIONS)[number]['id'];
const asSec = (v: unknown): Sec | null => (SECTIONS.some(s => s.id === v) ? (v as Sec) : null);

export default function GrowTab() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ section?: string }>();
  const [sec, setSec] = useState<Sec>(asSec(params.section) ?? 'akhlaq');
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // Deep links such as /grow?section=deeds switch the section when the param changes.
  const [seenParam, setSeenParam] = useState(params.section);
  if (params.section !== seenParam) { setSeenParam(params.section); const s = asSec(params.section); if (s) setSec(s); }
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [sec]);

  return (
    <Screen tabbed scrollRef={scroll}>
      <Overline color={c.ink3}>Grow · Character, knowledge and responsibility</Overline>
      <Gap h={10} />
      <PillTabs items={SECTIONS as unknown as { id: Sec; label: string }[]} value={sec} onChange={setSec} />
      <Gap h={22} />
      <FadeUp key={sec}>
        {sec === 'akhlaq' ? <Akhlaq /> : sec === 'journeys' ? <Journeys /> : sec === 'ilm' ? <Ilm /> : sec === 'rights' ? <Rights /> : <Deeds />}
      </FadeUp>
    </Screen>
  );
}

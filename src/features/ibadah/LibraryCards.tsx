import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Arabic, Button, Card, Overline, Row, T } from '@/components/ui';
import { isNew } from '@/content/posted';
import type { AsmaName, LibDua } from '@/content/types';
import { getLang, hasT, t } from '@/i18n';
import { citeText } from '@/i18n/cite';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

/** Long passages (Āyat al-Kursī, the three Quls) start folded so the list stays scannable. */
const LONG = 320;

/**
 * One duʿāʾ or dhikr from the library: Arabic (Amiri, goldInk, right-to-left), transliteration,
 * plain-English meaning and the source line with its grade — said plainly when a narration is weak.
 */
export function LibraryCard({ d, overline, action }: { d: LibDua; overline: string; action?: React.ReactNode }) {
  const { c } = useTheme();
  const long = d.ar.length > LONG;
  const [full, setFull] = useState(false);
  const folded = long && !full;
  // In Urdu and Roman Urdu the meaning comes from a published Urdu translation: shown right to left, in Nastaliq.
  const urduMeaning = getLang() !== 'en' && hasT(d.en);
  return (
    <Card pad={18}>
      <Overline color={c.ink3}>{t('Suggested from sources · {category}', { category: t(overline) })}</Overline>
      <T v="section" style={{ fontSize: 19, lineHeight: 25, marginTop: 6 }}>{t(d.title)}</T>
      {d.times || isNew(d.postedAt) ? (
        <Row gap={6} wrap style={{ marginTop: 8 }}>
          {isNew(d.postedAt) ? <View accessibilityLabel={t('Newly added')} style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: c.forest }}><Text style={{ fontFamily: fonts.sansSemi, fontSize: 11.5, color: c.onForest }}>{t('New')}</Text></View> : null}
          {d.times ? <View style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: c.sageTint }}><Text style={{ fontFamily: fonts.sansMedium, fontSize: 11.5, color: c.ink2 }}>{t(d.times)}</Text></View> : null}
        </Row>
      ) : null}
      {d.ar ? <View style={{ marginTop: 12 }}>
        {folded ? (
          <Text numberOfLines={4} style={{ fontFamily: fonts.arabic, fontSize: 24, lineHeight: 42, color: c.goldInk, textAlign: 'right', writingDirection: 'rtl' }}>{d.ar}</Text>
        ) : (
          <Arabic>{d.ar}</Arabic>
        )}
        {long ? (
          <Pressable onPress={() => setFull(v => !v)} hitSlop={8} accessibilityRole="button" accessibilityLabel={full ? t('Show less of the Arabic text') : t('Read the full Arabic text')} style={{ alignSelf: 'flex-end', marginTop: 4 }}>
            <T v="caption" color={c.forest}>{full ? t('Show less') : t('Read in full')}</T>
          </Pressable>
        ) : null}
      </View> : null}
      {d.tr ? <T v="caption" italic color={c.ink2} style={{ marginTop: 10, fontSize: 13, lineHeight: 19 }}>{d.tr}</T> : null}
      <T v="writing" style={[{ marginTop: 8, fontSize: 17, lineHeight: 26 }, urduMeaning && { textAlign: 'right', writingDirection: 'rtl', lineHeight: 32 }, urduMeaning && Platform.OS !== 'web' && { fontFamily: 'UrduNastaliq' }]}>{t(d.en)}</T>
      {d.context ? <T v="caption" color={c.ink2} style={{ marginTop: 8 }}>{t(d.context)}</T> : null}
      {d.benefit ? (
        <Row gap={6} align="flex-start" style={{ marginTop: 8 }}>
          <Icon name="spa" size={15} color={c.sage} />
          <T v="caption" color={c.ink2} style={{ flex: 1 }}>{d.weak ? t('{benefit} (weak narration)', { benefit: t(d.benefit) }) : t(d.benefit)}</T>
        </Row>
      ) : null}
      <Row gap={8} align="flex-start" style={{ marginTop: 12 }}>
        <Icon name={d.weak ? 'info' : 'verified'} size={16} color={d.weak ? c.ink3 : c.gold} />
        <View style={{ flex: 1 }}>
          <T v="caption" color={c.ink}>{citeText(d.cite)}</T>
          <T v="caption" color={c.ink3}>{citeText(d.grade, d.en)}</T>
          {d.note ? <T v="caption" color={c.ink3} style={{ marginTop: 4 }}>{t(d.note)}</T> : null}
        </View>
      </Row>
      {action ? <View style={{ marginTop: 14, alignItems: 'flex-end' }}>{action}</View> : null}
    </Card>
  );
}

/** The Names of Allah in a calm two-column grid. */
export function NameGrid({ names, action }: { names: AsmaName[]; action?: (n: AsmaName) => React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {names.map(n => (
        <View key={n.n} style={{ width: '48%', flexGrow: 1, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}
          accessible={!action} accessibilityLabel={`${n.n}. ${n.tr}: ${t(n.en)}`}>
          <Row justify="space-between" align="flex-start">
            <T v="caption" color={c.ink3}>{n.n}</T>
            <Arabic size={26} style={{ flex: 1, marginLeft: 8 }}>{n.ar}</Arabic>
          </Row>
          <T v="label" style={{ marginTop: 2 }}>{n.tr}</T>
          <T v="caption" color={c.ink2} style={{ marginTop: 2 }}>{t(n.en)}</T>
          {action ? <View style={{ marginTop: 10, alignItems: 'flex-start' }}>{action(n)}</View> : null}
        </View>
      ))}
    </View>
  );
}

export const NAMES_SOURCE = 'The list of names: Jāmiʿ al-Tirmidhī 3507 (al-Tirmidhī called it gharīb; al-Albānī graded the list ḍaʿīf). That Allah has ninety-nine names, and whoever learns them enters Paradise, is authentic: Ṣaḥīḥ al-Bukhārī 2736 · Ṣaḥīḥ Muslim 2677.';

/** "Show 12 more" under a long list. */
export function ShowMore({ hidden, onPress, noun }: { hidden: number; onPress: () => void; noun: string }) {
  if (hidden <= 0) return null;
  return <Button small variant="secondary" iconLeft="expand_more" label={t('Show {n} more {noun}', { n: Math.min(hidden, 12), noun: t(noun) })} onPress={onPress} style={{ alignSelf: 'center', marginTop: 14 }} />;
}

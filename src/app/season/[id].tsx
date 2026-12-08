import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { toast } from '@/components/Feedback';
import { Icon } from '@/components/Icon';
import { BackPill, Button, Card, FadeUp, Field, Gap, Overline, PillTabs, PrivateLine, Row, Screen, T } from '@/components/ui';
import { allSeasons } from '@/features/ibadah/seasons';
import { t } from '@/i18n';
import { citeText } from '@/i18n/cite';
import { EMPTY_OBJ } from '@/features/ibadah/shared';
import { todayKey } from '@/lib/dates';
import { useStore } from '@/store/useStore';
import { useTheme } from '@/theme/ThemeProvider';

const HERO_GOLD = '#D2B57C';
const RAMADAN_FIELDS: [string, string, string][] = [
  ['fast', 'Fasting intention', 'What do I hope this fast does for me?'],
  ['quran', 'Qur’an reflection', 'A verse from today and what it asked of me'],
  ['charity', 'Charity intention', 'Who will I give to, and how?'],
  ['night', 'Night worship intention', 'Tarāwīḥ, tahajjud (late-night prayer), duʿāʾ before suḥūr (sehri)…'],
  ['gratitude', 'Gratitude & character', 'What went well today? Where did I fall short?'],
];

export default function SeasonScreen() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const today = todayKey();
  const offset = useStore(s => s.settings.hijriOffset);
  const edit = useStore(s => s.edit);
  const seasons = useMemo(() => allSeasons(new Date(), offset), [offset, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const info = seasons.find(s => s.season.id === id) ?? seasons[0];
  const sid = info.season.id;
  const answers: Record<string, string> = useStore(s => s.seasons.answers[sid]) ?? EMPTY_OBJ;
  const ramadan: Record<string, string> = useStore(s => s.seasons.ramadan[today]) ?? EMPTY_OBJ;
  const dated = sid !== 'friday' && sid !== 'hajj';

  return (
    <Screen>
      <BackPill label={t('Ibādah')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/ibadah?section=more'))} />
      <Gap h={16} />
      <PillTabs small items={seasons.map(s => ({ id: s.season.id, label: t(s.shortName) }))} value={sid} onChange={next => router.replace(`/season/${next}`)} />
      <Gap h={18} />

      <FadeUp key={sid}>
        <Card tone="hero" r={24} pad={22}>
          <Icon name={info.season.icon} size={26} color={HERO_GOLD} />
          <T v="title" color={c.onHero} style={{ marginTop: 12 }}>{info.name}</T>
          <T v="caption" color={c.onHeroMuted} style={{ marginTop: 6 }}>{info.when}{dated ? ` · ${t('dates depend on moon sighting')}` : ''}</T>
          <T v="writing" italic color={c.onHero} style={{ marginTop: 16 }}>{t(info.season.quote)}</T>
          <Row gap={8} align="flex-start" style={{ marginTop: 12 }}>
            <Icon name="verified" size={16} color={HERO_GOLD} />
            <T v="caption" color={c.onHeroMuted} style={{ flex: 1 }}>{citeText(info.season.cite)}</T>
          </Row>
        </Card>

        <Gap h={24} />
        {sid === 'ramadan' ? (
          <View>
            <Overline>{info.active && info.ramadanDay ? t('Ramadan day {n}', { n: info.ramadanDay }) : t('Preview · Ramadan')}</Overline>
            <T v="section" style={{ marginTop: 2 }}>{t('Your Ramadan page')}</T>
            <T style={{ marginTop: 4, marginBottom: 14 }}>
              {info.active ? t('A page for today. Everything here is optional and private.') : t('During Ramadan this page appears at the top of Home. Everything here is optional and private.')}
            </T>
            <View style={{ gap: 12 }}>
              {RAMADAN_FIELDS.map(([key, label, ph]) => (
                <Card key={key} pad={16}>
                  <T v="section" style={{ fontSize: 19, marginBottom: 10 }}>{t(label)}</T>
                  <Field multiline value={ramadan[key] ?? ''} onChangeText={v => edit(['seasons', 'ramadan', today, key], () => v)} placeholder={t(ph)} accessibilityLabel={t(label)} minHeight={88} />
                </Card>
              ))}
            </View>
            <PrivateLine />
            <Button label={t('Save today’s page')} style={{ marginTop: 16 }} onPress={() => toast(t('Today’s page is saved'))} />
          </View>
        ) : (
          <View>
            <T v="section" style={{ marginBottom: 12 }}>{t('Reflect on this')}</T>
            <View style={{ gap: 12 }}>
              {info.season.prompts.map((p, i) => (
                <Card key={p} pad={16}>
                  <T v="writing" style={{ marginBottom: 10 }}>{t(p)}</T>
                  <Field multiline value={answers[String(i)] ?? ''} onChangeText={v => edit(['seasons', 'answers', sid, String(i)], () => v)} placeholder={t('Write privately…')} accessibilityLabel={t(p)} minHeight={88} />
                </Card>
              ))}
            </View>
            <PrivateLine text={t('Only you can see this · saved as you write')} />
          </View>
        )}
      </FadeUp>
    </Screen>
  );
}

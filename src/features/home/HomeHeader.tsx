import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Arch } from '@/components/Arch';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { ProfileButton } from '@/components/ProfileButton';
import { ThemeToggle } from '@/components/ThemeToggle';
import { t } from '@/i18n';
import { citeText } from '@/i18n/cite';
import { Row, T } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

const ARCH_MAX = 300;

/** A short gold rule with a small diamond in the middle, used to set the hadith apart. */
function GoldRule() {
  const { c } = useTheme();
  return (
    <Row gap={8} justify="center" style={{ marginVertical: 14 }}>
      <View style={{ width: 36, height: 1, backgroundColor: c.gold, opacity: 0.7 }} />
      <View style={{ width: 6, height: 6, backgroundColor: c.gold, transform: [{ rotate: '45deg' }] }} />
      <View style={{ width: 36, height: 1, backgroundColor: c.gold, opacity: 0.7 }} />
    </Row>
  );
}

/**
 * Top of Home: a quiet brand bar, then the greeting set inside the mihrab arch (the same gold outline as
 * the welcome screen), then today's hadith under a small gold rule.
 */
export function HomeHeader({ name, greeting, date, hijri, morning, reminder }: {
  name: string; greeting: string; date: string; hijri: string; morning: boolean;
  reminder: { text: string; who: string; src: string; ar?: string };
}) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const archW = Math.min(ARCH_MAX, w || ARCH_MAX);
  const archH = Math.round(archW * 0.82);

  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)}>
      <Row gap={10} style={{ marginTop: 4 }}>
        <Row gap={10} style={{ flex: 1 }} >
          <Logo width={46} label={false} />
          <View style={{ flexShrink: 1 }} accessible accessibilityRole="header" accessibilityLabel={t('Rah-e-Tazkiyah')}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 21, lineHeight: 26, color: c.ink }} numberOfLines={1}>{t('Rah-e-Tazkiyah')}</Text>
            <Text style={{ fontFamily: fonts.serifItalic, fontSize: 13, lineHeight: 17, color: c.goldInk }} numberOfLines={1}>{t('Become better, from within')}</Text>
          </View>
        </Row>
        <ThemeToggle />
        <ProfileButton />
      </Row>

      <View style={{ alignItems: 'center', marginTop: 22 }}>
        <Arch width={archW} height={archH} double>
          <View accessible accessibilityRole="header" accessibilityLabel={`${greeting}${name ? `, ${name}` : ''}. ${date}, ${hijri}`}
            style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 30, paddingBottom: 26 }}>
            <Icon name={morning ? 'wb_twilight' : 'dark_mode'} size={22} color={c.goldInk} />
            <Text style={{ fontFamily: fonts.sansSemi, fontSize: 10.5, letterSpacing: 2.2, color: c.ink3, marginTop: 12, textAlign: 'center' }}>{hijri.toUpperCase()}</Text>
            <T v="display" center style={{ marginTop: 8, fontSize: 34, lineHeight: 40 }}>{greeting}{name ? ',' : ''}</T>
            {name ? <T v="title" italic center color={c.goldInk} style={{ fontSize: 28, lineHeight: 34 }} numberOfLines={1}>{name}</T> : null}
            <T v="caption" center color={c.ink3} style={{ marginTop: 8 }}>{date}</T>
          </View>
        </Arch>
      </View>

      <GoldRule />
      <View accessible accessibilityLabel={`${t(reminder.text)} ${t(reminder.who)}, ${citeText(reminder.src, reminder.text)}`} style={{ paddingHorizontal: 8 }}>
        {reminder.ar ? <Text style={{ fontFamily: fonts.arabic, fontSize: 21, lineHeight: 38, color: c.goldInk, textAlign: 'center', writingDirection: 'rtl', marginBottom: 8 }}>{reminder.ar}</Text> : null}
        <T v="writing" italic center color={c.ink2}>{t(reminder.text)}</T>
        <T v="caption" center color={c.ink3} style={{ marginTop: 8 }}>— {t(reminder.who)} · {citeText(reminder.src, reminder.text)}</T>
      </View>
    </View>
  );
}

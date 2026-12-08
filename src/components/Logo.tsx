import React from 'react';
import { Text, View } from 'react-native';
import { t } from '@/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { Arch } from './Arch';

/**
 * The Rah-e-Tazkiyah logo: تزكية inside the double gold arch, with TAZKIYAH beneath at larger sizes.
 * Drawn at the welcome screen's proportions (188 × 242) and scaled to `width`.
 */
export function Logo({ width = 188, label = true }: { width?: number; label?: boolean }) {
  const { c } = useTheme();
  const k = width / 188;
  const height = Math.round(242 * k);
  const showLatin = label && width >= 90;
  // Small marks drop TAZKIYAH and enlarge تزكية so it stays legible.
  const k2 = showLatin ? 1 : 1.6;
  return (
    <Arch width={width} height={height} double>
      <View accessible accessibilityRole="image" accessibilityLabel={t('Rah-e-Tazkiyah logo: Tazkiyah in Arabic, inside an arch')}
        style={{ height: '100%', alignItems: 'center', justifyContent: 'center', paddingTop: (showLatin ? 44 : 56) * k }}>
        <Text style={{ fontFamily: fonts.arabic, fontSize: 46 * k * k2, lineHeight: 80 * k * k2, color: c.goldInk }}>تزكية</Text>
        {showLatin ? <Text style={{ fontFamily: fonts.sansSemi, fontSize: 10.5 * k, letterSpacing: 3 * k, color: c.ink3, marginTop: 6 * k }}>TAZKIYAH</Text> : null}
      </View>
    </Arch>
  );
}

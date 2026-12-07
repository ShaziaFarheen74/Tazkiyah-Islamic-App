import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

/** The mihrab arch — Rah-e-Tazkiyah's only Islamic motif. A thin gold outline, at most once per screen. */
export function Arch({ width = 52, height = 68, double = false, color, children }: { width?: number; height?: number; double?: boolean; color?: string; children?: React.ReactNode }) {
  const { c } = useTheme();
  const stroke = color ?? c.gold;
  const path = (inset: number) => {
    const w = width - inset * 2, h = height - inset, r = w / 2;
    return `M ${inset} ${height} L ${inset} ${inset + r} A ${r} ${r} 0 0 1 ${inset + w} ${inset + r} L ${inset + w} ${height} Z`;
  };
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }}>
        <Path d={path(0.75)} stroke={stroke} strokeWidth={1.2} fill="none" />
        {double && <Path d={path(Math.max(8, width * 0.065))} stroke={stroke} strokeWidth={0.8} fill="none" opacity={0.75} />}
      </Svg>
      {children}
    </View>
  );
}

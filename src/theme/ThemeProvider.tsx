import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { dark, light, Palette } from './tokens';
import { useStore } from '@/store/useStore';

type ThemeCtx = { c: Palette; scheme: 'light' | 'dark' };
const Ctx = createContext<ThemeCtx>({ c: light, scheme: 'light' });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const pref = useStore(s => s.settings.theme);
  const system = useColorScheme();
  const scheme: 'light' | 'dark' = pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;
  const value = useMemo(() => ({ c: scheme === 'dark' ? dark : light, scheme }), [scheme]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);

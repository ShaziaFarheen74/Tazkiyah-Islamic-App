/**
 * Rah-e-Tazkiyah design tokens — mirrored 1:1 from "Muhasaba Design System v1.0".
 * Forest, paper and a little gold. Gold is an accent for sacred text and
 * source marks — never a button fill. Danger is for destructive actions only.
 */
export type Palette = {
  canvas: string; bg: string; surface: string; surface2: string; sand: string;
  ink: string; ink2: string; ink3: string;
  forest: string; forest2: string; onForest: string;
  sage: string; sageTint: string; sageInk: string;
  gold: string; goldInk: string;
  line: string; line2: string;
  hero: string; navBg: string; danger: string; dangerTint: string;
  /** text colour on top of the hero (always-dark) card */
  onHero: string; onHeroMuted: string;
};

export const light: Palette = {
  canvas: '#E6DFD0', bg: '#F8F6EF', surface: '#FFFFFF', surface2: '#F2EEE4', sand: '#E9E2D4',
  ink: '#252923', ink2: '#565B51', ink3: '#6A6F64',
  forest: '#173D32', forest2: '#22503F', onForest: '#F8F6EF',
  sage: '#A8B9A3', sageTint: '#E4EBE0', sageInk: '#173D32',
  gold: '#B99A5C', goldInk: '#86683A',
  line: 'rgba(37,41,35,0.09)', line2: 'rgba(37,41,35,0.17)',
  hero: '#173D32', navBg: 'rgba(248,246,239,0.92)', danger: '#983A2C', dangerTint: '#F5E4DF',
  onHero: '#F8F6EF', onHeroMuted: 'rgba(248,246,239,0.74)',
};

export const dark: Palette = {
  canvas: '#0A110E', bg: '#0F1915', surface: '#16231E', surface2: '#1A2924', sand: '#24332D',
  ink: '#EEEBE2', ink2: '#B6BBAF', ink3: '#959B8F',
  forest: '#B5C7AF', forest2: '#C9D7C4', onForest: '#0F1915',
  sage: '#869D80', sageTint: '#1F3329', sageInk: '#0F1915',
  gold: '#C9AD72', goldInk: '#CDB47E',
  line: 'rgba(238,235,226,0.08)', line2: 'rgba(238,235,226,0.16)',
  hero: '#1B4639', navBg: 'rgba(15,25,21,0.92)', danger: '#E39383', dangerTint: '#3A221D',
  onHero: '#F8F6EF', onHeroMuted: 'rgba(248,246,239,0.74)',
};

/** Font family names registered in src/theme/fonts.ts */
export const fonts = {
  serif: 'Newsreader_400Regular',
  serifItalic: 'Newsreader_400Regular_Italic',
  serifMedium: 'Newsreader_500Medium',
  sans: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemi: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
  arabic: 'Amiri_400Regular',
  arabicBold: 'Amiri_700Bold',
} as const;

/** Type scale (size / line-height) from the design system. */
export const type = {
  display: { fontFamily: fonts.serif, fontSize: 46, lineHeight: 47 },
  title: { fontFamily: fonts.serif, fontSize: 32, lineHeight: 36 },
  question: { fontFamily: fonts.serif, fontSize: 31, lineHeight: 37 },
  section: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 28 },
  writing: { fontFamily: fonts.serif, fontSize: 18, lineHeight: 28 },
  body: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 23 },
  label: { fontFamily: fonts.sansSemi, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: fonts.sansMedium, fontSize: 12, lineHeight: 17 },
  overline: { fontFamily: fonts.sansSemi, fontSize: 11, lineHeight: 15, letterSpacing: 1.5, textTransform: 'uppercase' as const },
} as const;

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 12: 48 } as const;
export const radius = { input: 12, tile: 16, card: 20, hero: 24, pill: 999 } as const;
export const screenPadding = 20;
export const sectionGap = 24;

export const shadow = {
  card: { shadowColor: '#173D32', shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 1 },
  hero: { shadowColor: '#173D32', shadowOpacity: 0.18, shadowRadius: 30, shadowOffset: { width: 0, height: 12 }, elevation: 6 },
};

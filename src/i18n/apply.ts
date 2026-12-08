/**
 * Puts a language into effect: the text (t()), the reading direction, and on the web the Urdu font.
 *
 * Web: the page direction follows the language at once. Urdu letters are drawn in Noto Nastaliq
 * Urdu through @font-face rules that cover only the Arabic-script range, so every existing font
 * name in the app (serif, sans) shows Latin text as before and Urdu text in Nastaliq, with no
 * change to individual screens. The font file is fetched only when Urdu text appears.
 * Phones: React Native mirrors the layout only after a restart; the text changes at once.
 */
import { I18nManager, Platform } from 'react-native';
import { fonts } from '@/theme/tokens';
import { isRTL, setLang, type Lang } from './index';

// U+FDFA (ﷺ) is left out: Noto Nastaliq draws it far taller than the line, so it keeps the font it has in English.
const URDU_RANGE = 'U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDF9, U+FDFB-FDFF, U+FE70-FEFF';
const FONT_URL = '/fonts/NotoNastaliqUrdu-Regular.ttf';
/** Nastaliq is very tall; these keep it inside the app's line heights. */
const METRICS = 'ascent-override: 105%; descent-override: 45%; line-gap-override: 0%; size-adjust: 108%;';

function injectWebStyles() {
  if (typeof document === 'undefined' || document.getElementById('rah-i18n')) return;
  const families = [...new Set(Object.entries(fonts).filter(([k]) => !k.startsWith('arabic')).map(([, v]) => v))];
  const faces = families.map(f => `@font-face { font-family: '${f}'; src: url('${FONT_URL}') format('truetype'); unicode-range: ${URDU_RANGE}; font-display: swap; ${METRICS} }`);
  faces.push(`@font-face { font-family: 'UrduNastaliq'; src: url('${FONT_URL}') format('truetype'); font-display: swap; ${METRICS} }`);
  // Letter-spacing breaks the joined Urdu letters, and Urdu has no italics.
  faces.push(`html[lang="ur"] * { letter-spacing: 0 !important; font-style: normal !important; }`);
  const el = document.createElement('style');
  el.id = 'rah-i18n';
  el.textContent = faces.join('\n');
  document.head.appendChild(el);
}

/** Returns true on a phone when the app must restart to change direction. */
export function applyLanguage(l: Lang): boolean {
  setLang(l);
  const rtl = isRTL(l);
  if (Platform.OS === 'web') {
    injectWebStyles();
    if (typeof document !== 'undefined') {
      document.documentElement.lang = l === 'ur' ? 'ur' : l === 'roman' ? 'ur-Latn' : 'en';
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    }
    return false;
  }
  if (I18nManager.isRTL === rtl) return false;
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  return true;
}

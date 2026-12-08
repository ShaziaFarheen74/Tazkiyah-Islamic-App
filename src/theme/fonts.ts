// Each weight is imported from its own folder. Importing from the package root would bundle every
// weight the family has (33 files instead of 9), which the installed web app would then download.
import { Platform } from 'react-native';
import { Amiri_400Regular } from '@expo-google-fonts/amiri/400Regular';
import { Amiri_700Bold } from '@expo-google-fonts/amiri/700Bold';
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { Newsreader_400Regular_Italic } from '@expo-google-fonts/newsreader/400Regular_Italic';
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader/500Medium';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';

export const fontAssets = {
  Newsreader_400Regular, Newsreader_400Regular_Italic, Newsreader_500Medium,
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold,
  Amiri_400Regular, Amiri_700Bold,
  // Urdu (Nastaliq). On the web it is served from /fonts and only fetched when Urdu text shows
  // (see src/i18n/apply.ts); phones bundle it.
  ...(Platform.OS === 'web' ? {} : { UrduNastaliq: require('@expo-google-fonts/noto-nastaliq-urdu/400Regular/NotoNastaliqUrdu_400Regular.ttf') }),
};

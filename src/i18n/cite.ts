/**
 * A source line ("Ṣaḥīḥ al-Bukhārī 6307 · Ṣaḥīḥ Muslim 2702") in the current language:
 * book names, sūrah names and grades are translated; numbers stay exactly as they are.
 * Use it wherever a citation is shown:  <T>{citeText(d.cite)}</T>
 *
 * Works part by part (parts are separated by " · "); a part it does not recognise stays in English.
 * Relative imports only, so Node scripts and tests can load it.
 */
import { getLang, hasT, t } from './index';

type L = 'ur' | 'roman';

/** The 114 sūrahs: [Urdu, Roman Urdu], by number. */
const SURAH: [string, string][] = [
  ['الفاتحہ', 'Al-Fatihah'], ['البقرہ', 'Al-Baqarah'], ['آل عمران', 'Aal-e-Imran'], ['النساء', 'An-Nisa'],
  ['المائدہ', 'Al-Maidah'], ['الانعام', 'Al-Anam'], ['الاعراف', 'Al-Aaraf'], ['الانفال', 'Al-Anfal'],
  ['التوبہ', 'At-Taubah'], ['یونس', 'Yunus'], ['ہود', 'Hud'], ['یوسف', 'Yusuf'],
  ['الرعد', 'Ar-Raad'], ['ابراہیم', 'Ibrahim'], ['الحجر', 'Al-Hijr'], ['النحل', 'An-Nahl'],
  ['بنی اسرائیل', 'Bani Israel'], ['الکہف', 'Al-Kahf'], ['مریم', 'Maryam'], ['طٰہٰ', 'Taha'],
  ['الانبیاء', 'Al-Anbiya'], ['الحج', 'Al-Hajj'], ['المؤمنون', 'Al-Muminoon'], ['النور', 'An-Noor'],
  ['الفرقان', 'Al-Furqan'], ['الشعراء', 'Ash-Shuara'], ['النمل', 'An-Naml'], ['القصص', 'Al-Qasas'],
  ['العنکبوت', 'Al-Ankaboot'], ['الروم', 'Ar-Room'], ['لقمان', 'Luqman'], ['السجدہ', 'As-Sajdah'],
  ['الاحزاب', 'Al-Ahzab'], ['سبا', 'Saba'], ['فاطر', 'Fatir'], ['یٰس', 'Yaseen'],
  ['الصافات', 'As-Saffat'], ['ص', 'Saad'], ['الزمر', 'Az-Zumar'], ['المؤمن', 'Al-Momin'],
  ['حٰم السجدہ', 'Ha Meem As-Sajdah'], ['الشوریٰ', 'Ash-Shura'], ['الزخرف', 'Az-Zukhruf'], ['الدخان', 'Ad-Dukhan'],
  ['الجاثیہ', 'Al-Jasiyah'], ['الاحقاف', 'Al-Ahqaf'], ['محمد', 'Muhammad'], ['الفتح', 'Al-Fath'],
  ['الحجرات', 'Al-Hujurat'], ['ق', 'Qaf'], ['الذاریات', 'Az-Zariyat'], ['الطور', 'At-Toor'],
  ['النجم', 'An-Najm'], ['القمر', 'Al-Qamar'], ['الرحمٰن', 'Ar-Rahman'], ['الواقعہ', 'Al-Waqiah'],
  ['الحدید', 'Al-Hadeed'], ['المجادلہ', 'Al-Mujadilah'], ['الحشر', 'Al-Hashr'], ['الممتحنہ', 'Al-Mumtahanah'],
  ['الصف', 'As-Saff'], ['الجمعہ', 'Al-Jumuah'], ['المنافقون', 'Al-Munafiqoon'], ['التغابن', 'At-Taghabun'],
  ['الطلاق', 'At-Talaq'], ['التحریم', 'At-Tahreem'], ['الملک', 'Al-Mulk'], ['القلم', 'Al-Qalam'],
  ['الحاقہ', 'Al-Haqqah'], ['المعارج', 'Al-Maarij'], ['نوح', 'Nooh'], ['الجن', 'Al-Jinn'],
  ['المزمل', 'Al-Muzzammil'], ['المدثر', 'Al-Muddassir'], ['القیامہ', 'Al-Qiyamah'], ['الدہر', 'Ad-Dahr'],
  ['المرسلات', 'Al-Mursalat'], ['النبا', 'An-Naba'], ['النازعات', 'An-Naziat'], ['عبس', 'Abasa'],
  ['التکویر', 'At-Takweer'], ['الانفطار', 'Al-Infitar'], ['المطففین', 'Al-Mutaffifeen'], ['الانشقاق', 'Al-Inshiqaq'],
  ['البروج', 'Al-Burooj'], ['الطارق', 'At-Tariq'], ['الاعلیٰ', 'Al-Aala'], ['الغاشیہ', 'Al-Ghashiyah'],
  ['الفجر', 'Al-Fajr'], ['البلد', 'Al-Balad'], ['الشمس', 'Ash-Shams'], ['اللیل', 'Al-Lail'],
  ['الضحیٰ', 'Ad-Duha'], ['الم نشرح', 'Alam Nashrah'], ['التین', 'At-Teen'], ['العلق', 'Al-Alaq'],
  ['القدر', 'Al-Qadr'], ['البینہ', 'Al-Bayyinah'], ['الزلزال', 'Az-Zalzalah'], ['العادیات', 'Al-Adiyat'],
  ['القارعہ', 'Al-Qariah'], ['التکاثر', 'At-Takasur'], ['العصر', 'Al-Asr'], ['الہمزہ', 'Al-Humazah'],
  ['الفیل', 'Al-Feel'], ['قریش', 'Quraish'], ['الماعون', 'Al-Maoon'], ['الکوثر', 'Al-Kausar'],
  ['الکافرون', 'Al-Kafiroon'], ['النصر', 'An-Nasr'], ['اللہب', 'Al-Lahab'], ['الاخلاص', 'Al-Ikhlas'],
  ['الفلق', 'Al-Falaq'], ['الناس', 'An-Nas'],
];

/** The sūrah's name for a number (1–114) in Urdu or Roman Urdu. */
export const surahName = (n: number, l: L): string | undefined => SURAH[n - 1]?.[l === 'ur' ? 0 : 1];

/** Whole parts with a fixed wording. */
const PART: Record<string, [string, string]> = {
  'Words of the Qur’an': ['قرآن کے الفاظ', 'Quran ke alfaaz'],
  'Traditional ṣalawāt compilation (non-ḥadīth)': ['روایتی درود کا مجموعہ (حدیث نہیں)', 'Riwayati durood ka majmua (hadees nahin)'],
  'Not from the Qur’an or Sunnah — a later devotional text': ['قرآن یا سنت سے نہیں — بعد کی ایک عقیدت بھری تحریر', 'Quran ya Sunnat se nahin — baad ki ek aqeedat bhari tehreer'],
  'Ṣaḥīḥ (authentic) — in al-Bukhārī’s collection': ['صحیح — صحیح بخاری میں', 'Sahih — Sahih Bukhari mein'],
  'Ṣaḥīḥ (authentic) — in Muslim’s collection': ['صحیح — صحیح مسلم میں', 'Sahih — Sahih Muslim mein'],
  'Ṣaḥīḥ chain (ṣaḥīḥ al-isnād) — al-Albānī': ['صحیح الاسناد (البانی)', 'Sahih al-isnad (Albani)'],
  'Al-Albānī: its chain is ḥasan (good)': ['اس کی سند حسن ہے (البانی)', 'Is ki sanad hasan hai (Albani)'],
  'Graded ṣaḥīḥ by al-Albānī (al-Silsilah al-Ṣaḥīḥah 199); Shuʿayb al-Arnaʾūṭ judged its chain weak':
    ['صحیح (البانی، السلسلۃ الصحیحۃ 199)؛ شعیب الارنؤوط نے اس کی سند کو ضعیف کہا', 'Sahih (Albani, al-Silsilah al-Sahihah 199); Shuaib al-Arnaut ne is ki sanad ko zaeef kaha'],
  'Graded ṣaḥīḥ by al-Albānī; al-Tirmidhī called it ḥasan (good)': ['صحیح (البانی)؛ امام ترمذی نے اسے حسن کہا', 'Sahih (Albani); Imam Tirmidhi ne ise hasan kaha'],
  'Graded ḍaʿīf (weak) by al-Albānī and Shuʿayb al-Arnaʾūṭ': ['ضعیف (البانی اور شعیب الارنؤوط)', 'Zaeef (Albani aur Shuaib al-Arnaut)'],
  'ʿAlī ibn Abī Ṭālib (raḍiya Allāhu ʿanhu)': ['حضرت علی بن ابی طالب رضی اللہ عنہ', 'Hazrat Ali ibn Abi Talib radiyallahu anhu'],
  'ʿUmar ibn al-Khaṭṭāb (raḍiya Allāhu ʿanhu)': ['حضرت عمر بن خطاب رضی اللہ عنہ', 'Hazrat Umar ibn al-Khattab radiyallahu anhu'],
  'reported by al-Bukhārī in Kitāb al-Riqāq, before ḥadīth 6417': ['صحیح بخاری، کتاب الرقاق، حدیث 6417 سے پہلے', 'Sahih Bukhari, Kitab ar-Riqaq, hadees 6417 se pehle'],
  'reported in Jāmiʿ al-Tirmidhī, following ḥadīth 2459': ['جامع ترمذی، حدیث 2459 کے بعد', 'Jami Tirmidhi, hadees 2459 ke baad'],
};

/** Book names (longest first, so "Jāmiʿ al-Tirmidhī" wins over "Tirmidhī"). */
const BOOKS: [RegExp, string, string][] = [
  [/Ṣaḥīḥ al-Bukhārī/g, 'صحیح بخاری', 'Sahih Bukhari'],
  [/Ṣaḥīḥ Muslim/g, 'صحیح مسلم', 'Sahih Muslim'],
  [/Sunan Abī Dāwūd|Sunan Abū Dāwūd/g, 'سنن ابو داؤد', 'Sunan Abu Dawood'],
  [/Jāmiʿ al-Tirmidhī/g, 'جامع ترمذی', 'Jami Tirmidhi'],
  [/Sunan al-Nasāʾī/g, 'سنن نسائی', 'Sunan Nasai'],
  [/Sunan Ibn Mājah/g, 'سنن ابن ماجہ', 'Sunan Ibn Majah'],
  [/Musnad Aḥmad/g, 'مسند احمد', 'Musnad Ahmad'],
  [/Ḥiṣn al-Muslim/g, 'حصن المسلم', 'Hisnul Muslim'],
  [/Riyāḍ al-Ṣāliḥīn/g, 'ریاض الصالحین', 'Riyaz us Saliheen'],
  [/al-Silsilah al-Ṣaḥīḥah/g, 'السلسلۃ الصحیحۃ', 'al-Silsilah al-Sahihah'],
  [/(^|\s)Abū Dāwūd(?= \d)/g, '$1ابو داؤد', '$1Abu Dawood'],
  [/(^|\s)Ibn Mājah(?= \d)/g, '$1ابن ماجہ', '$1Ibn Majah'],
  [/(^|\s)Tirmidhī(?= \d)/g, '$1ترمذی', '$1Tirmidhi'],
  [/(^|\s)Bukhārī(?= \d)/g, '$1بخاری', '$1Bukhari'],
];

/** Grades: the word, then who graded it. Glosses like "(authentic)" are dropped. */
const GRADE: [RegExp, string, string][] = [
  [/^ḥasan ṣaḥīḥ(?: \(good and authentic\))?/i, 'حسن صحیح', 'hasan sahih'],
  [/^ṣaḥīḥ(?: \(authentic\))?/i, 'صحیح', 'sahih'],
  [/^ḥasan(?: \(good\))?/i, 'حسن', 'hasan'],
  [/^(?:ḍaʿīf(?: \(weak\))?|weak)/i, 'ضعیف', 'zaeef'],
  [/^very weak/i, 'سخت ضعیف', 'sakht zaeef'],
];
const BY: Record<string, [string, string]> = {
  'al-Albānī': ['البانی', 'Albani'],
  'al-Tirmidhī': ['امام ترمذی', 'Imam Tirmidhi'],
};

const cap = (s: string, like: string) => (/^[A-ZĀĪŪḌḤṢṬẒʿ]/.test(like) ? s[0].toUpperCase() + s.slice(1) : s);

/** "[Graded] ṣaḥīḥ (authentic) [by al-Albānī]" → "صحیح (البانی)"; null if it is not a grade. */
function grade(s: string, l: L): string | null {
  const body = s.replace(/^graded /i, '');
  for (const [re, ur, ro] of GRADE) {
    const m = body.match(re);
    if (!m) continue;
    const rest = body.slice(m[0].length).trim();
    let who = '';
    if (rest) {
      const b = rest.match(/^by (.+)$/);
      if (!b || !BY[b[1]]) return null;
      who = ` (${BY[b[1]][l === 'ur' ? 0 : 1]})`;
    }
    return (l === 'ur' ? ur : cap(ro, s)) + who;
  }
  return null;
}

/** Keeps "20:25–28" reading left to right inside Urdu text. */
const ref = (r: string, l: L) => (l === 'ur' && /[–-]/.test(r) ? `⁦${r}⁩` : r);

function part(p: string, l: L): string {
  const i = l === 'ur' ? 0 : 1;
  if (PART[p]) return PART[p][i];
  // "the opening words of Ṣaḥīḥ al-Bukhārī 3370"
  const open = p.match(/^the opening words of (.+)$/);
  if (open) return l === 'ur' ? `${part(open[1], l)} کے ابتدائی الفاظ` : `${part(open[1], l)} ke ibtidai alfaaz`;
  // "Tirmidhī 3383 graded ḥasan (good) by al-Albānī"
  const g = p.match(/^(.+? \d+) graded (.+)$/);
  if (g) {
    const gr = grade(g[2], l);
    if (gr) return `${part(g[1], l)}: ${gr}`;
  }
  const gr = grade(p, l);
  if (gr) return gr;
  let s = p;
  // Sūrahs: "Sūrat al-Baqarah 2:255", "Qur’an 2:255", "Qurʾan 33:56"
  s = s.replace(/(?:Sūrat|Sūrah) [^\d·()]+? (\d+):(\d+(?:[–-]\d+)?)|Qur[’ʾ']an (\d+):(\d+(?:[–-]\d+)?)/g, (m, a, b, c, d) => {
    const n = Number(a ?? c), v = b ?? d;
    const name = surahName(n, l);
    if (!name) return m;
    return l === 'ur' ? `سورۃ ${name} ${ref(`${n}:${v}`, l)}` : `Surah ${name} ${n}:${v}`;
  });
  for (const [re, ur, ro] of BOOKS) s = s.replace(re, l === 'ur' ? ur : ro);
  return s;
}

/**
 * Translator credits. In Urdu the meaning shown comes from a published Urdu translation, so the
 * English translator's name would be wrong there; the credit follows whichever text is on screen.
 */
const CREDIT: Record<string, [string, string]> = {
  'Translation: Sahih International': ['اردو ترجمہ: مولانا محمد جوناگڑھی', 'Urdu tarjuma: Maulana Muhammad Junagarhi'],
  'English adapted from standard translations': ['اردو ترجمہ: شائع شدہ اردو نسخے سے', 'Urdu tarjuma: shaya shuda Urdu nuskhe se'],
  'English adapted': ['اردو ترجمہ: شائع شدہ اردو نسخے سے', 'Urdu tarjuma: shaya shuda Urdu nuskhe se'],
};

/**
 * @param shown the quotation or meaning this line is the source of. Pass it whenever the line can
 *   carry a translator credit: the Urdu credit is used only when that text is shown in Urdu;
 *   otherwise the English credit stays, because the English text is what is on screen.
 */
export function citeText(cite: string, shown?: string): string {
  const l = getLang();
  if (l === 'en' || !cite) return cite;
  const parts = cite.split(' · ');
  if (!parts.some(p => CREDIT[p])) return hasT(cite) ? t(cite) : parts.map(p => part(p, l)).join(' · ');
  const urduShown = !!shown && hasT(shown);
  const rest = parts.filter(p => !CREDIT[p]).join(' · ');
  const restText = rest ? (hasT(rest) ? t(rest) : rest.split(' · ').map(p => part(p, l)).join(' · ')) : '';
  const credits = parts.filter(p => CREDIT[p]).map(p => (urduShown ? CREDIT[p][l === 'ur' ? 0 : 1] : p));
  return [restText, ...credits].filter(Boolean).join(' · ');
}

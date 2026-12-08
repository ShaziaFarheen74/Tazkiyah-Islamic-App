# Translating Rah-e-Tazkiyah (Urdu · Roman Urdu)

Most of the people this app is for read Urdu far more easily than English. Write the way a
kind, educated Pakistani or Indian Muslim speaks: simple, warm, respectful. Short words over
literary ones. Never preachy.

## How the code works
- `t('English text')` returns the text in the chosen language. The English text **is** the key.
- Placeholders: `t('{n} pages', { n })`. Keep every `{name}` placeholder in the translation.
- Plurals are separate keys: `t(n === 1 ? '{n} page' : '{n} pages', { n })`.
- Only call `t()` while rendering (inside a component, or a function called from one),
  never at module top level or in a constant outside a component.
- Text that comes from content (e.g. `area.label`) is wrapped where it is shown: `t(area.label)`.
- Accessibility labels, placeholders, toasts and button labels are translated too.
- Keys must be plain string literals in `t('…')` so `npx tsx tests/i18n-check.ts` can find them.
- Each area has its own dictionary file: `src/i18n/ur/<area>.ts` and `src/i18n/roman/<area>.ts`.

## Never translate
- Arabic text of the Qur’an, duʿāʾ or dhikr, and transliterations (e.g. *Subḥān Allāh*).
- Qur’an and ḥadīth **quotations**. Wrap them in `t()` but do not add a dictionary entry:
  their Urdu comes word for word from published Urdu translations (`ur/scripture.ts`,
  verified by `tests/i18n.test.ts`). Roman Urdu shows that Urdu script too.
- Reference numbers and book names inside citations (handled by `citeText()` in one place).
- The user's own writing.

## Glossary (use these exactly)
| English | Urdu | Roman Urdu |
|---|---|---|
| Rah-e-Tazkiyah | راہِ تزکیہ | Rah-e-Tazkiyah |
| Allah | اللہ | Allah |
| the Prophet ﷺ | نبی کریم ﷺ | Nabi Kareem ﷺ |
| Ṣalāh / Salah / prayer (the five) | نماز | Namaz |
| duʿāʾ (personal prayer) | دعا | Dua |
| dhikr (remembrance) | ذکر | Zikr |
| adhkār | اذکار | Azkaar |
| morning & evening adhkār | صبح و شام کے اذکار | Subah-o-shaam ke azkaar |
| Qur’an | قرآن | Quran |
| āyah / āyāt | آیت / آیات | Ayat |
| ḥadīth | حدیث / احادیث | Hadees / Ahadees |
| Sunnah | سنت | Sunnat |
| durūd / ṣalawāt | درود | Durood |
| istighfār | استغفار | Istighfar |
| Muhasaba (self-reflection) | محاسبہ | Muhasaba |
| reflection | محاسبہ / غور و فکر | Muhasaba / ghaur-o-fikr |
| intention | نیت | niyyat |
| journal | ڈائری | diary |
| entry (journal) | تحریر | tehreer |
| journey | سفر | safar |
| character | کردار | kirdar |
| heart | دل | dil |
| knowledge (ʿilm) | علم | ilm |
| good deeds | نیک اعمال | naik aamaal |
| goal | ہدف | hadaf |
| settings / profile | ترتیبات / پروفائل | Settings / Profile |
| PIN | پن | PIN |
| backup | بیک اپ | backup |
| Log out | لاگ آؤٹ | Log out |
| Fajr, Dhuhr, ʿAṣr, Maghrib, ʿIshāʾ | فجر، ظہر، عصر، مغرب، عشاء | Fajr, Zuhr, Asr, Maghrib, Isha |
| Ramaḍān | رمضان | Ramzan |
| ʿIbādah (worship) | عبادت | Ibadat |
| Grow | نشوونما | Nashonuma |
| Reflect | محاسبہ | Muhasaba |
| My Journey | میرا سفر | Mera safar |
| Home | ہوم | Home |

- English glosses in brackets, like “duʿāʾ (personal prayer)”, are dropped in Urdu and
  Roman Urdu: the Urdu word is already clear. Keep a gloss only if it adds meaning.
- Address the reader as آپ / *aap*, with polite forms: کریں، کیجیے / *karein, kijiye*.
- Honorifics stay: ﷺ, رضی اللہ عنہ / *radiyallahu anhu*.
- Digits stay Western (1, 2, 3). Times stay as the app formats them.

## Roman Urdu spelling
Plain English letters, no accent marks, common everyday spelling:
*hai, hain, ka, ki, ke, mein, aur, se, ko, nahin, aap, apna, apni, karein, kijiye, shuru,
aaj, kal, waqt, din, raat, subah, shaam, dua, zikr, namaz.*
Sentences start with a capital letter. Islamic names as people write them: *Allah, Quran,
Hadees, Durood, Istighfar, Muhasaba*.

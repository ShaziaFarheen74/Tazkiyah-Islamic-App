/* Content library — extracted from the Muhasaba v2 prototype.
 * Every Qur’an and ḥadīth reference carries its full citation. Per the design system,
 * the "verified" mark should only be shown after scholarly sign-off (see docs/CONTENT_REVIEW.md). */
import type { Area, Question, Dim, Reminder, PrayerDef, Dhikr, QuranDua, ExtraDef, Journey, Lesson, RightsCat, MendType, Deed, HeartPage, Season, Virtue } from './types';

export const AREAS: Area[] = [
 {
  "id": "patience",
  "label": "Patience",
  "icon": "hourglass_empty",
  "v": "sabr",
  "sug": "Pause and breathe before replying when I feel rushed"
 },
 {
  "id": "honesty",
  "label": "Honesty",
  "icon": "verified",
  "v": "sidq",
  "sug": "Say “I don’t know” instead of guessing"
 },
 {
  "id": "gratitude",
  "label": "Gratitude",
  "icon": "volunteer_activism",
  "v": "shukr",
  "sug": "Thank one person properly, by name"
 },
 {
  "id": "anger",
  "label": "Anger management",
  "icon": "air",
  "v": "sabr",
  "sug": "Sit down and seek refuge in Allah when anger rises"
 },
 {
  "id": "kindness",
  "label": "Kindness",
  "icon": "favorite",
  "v": "rahmah",
  "sug": "Do one quiet kindness no one will see"
 },
 {
  "id": "family",
  "label": "Family relationships",
  "icon": "family_restroom",
  "v": "rahmah",
  "sug": "Call Mama after ʿAṣr and really listen"
 },
 {
  "id": "promises",
  "label": "Keeping promises",
  "icon": "handshake",
  "v": "amanah",
  "sug": "Write down every promise I make"
 },
 {
  "id": "speech",
  "label": "Controlling speech",
  "icon": "forum",
  "v": "adab",
  "sug": "Leave a conversation that turns to backbiting"
 },
 {
  "id": "salah",
  "label": "Salah (namaz)",
  "icon": "schedule",
  "v": "amanah",
  "sug": "Pray ʿAṣr within 15 minutes of its time",
  "tab": [
   "ibadah",
   "salah"
  ]
 },
 {
  "id": "quran",
  "label": "Qur’an recitation",
  "icon": "menu_book",
  "v": "shukr",
  "sug": "Read one page after Fajr, with its meaning",
  "tab": [
   "ibadah",
   "quran"
  ]
 },
 {
  "id": "zikr",
  "label": "Dhikr (remembrance)",
  "icon": "light_mode",
  "v": "shukr",
  "sug": "Say the morning adhkār before checking my phone",
  "tab": [
   "ibadah",
   "zikr"
  ]
 },
 {
  "id": "obedience",
  "label": "Obedience to Allah",
  "icon": "brightness_5",
  "v": "tawadu",
  "sug": "Choose one thing I know is right and do it promptly"
 }
];

export const Q14: Question[] = [
 {
  "id": "a1",
  "dim": "allah",
  "q": "Did I fulfil my obligatory prayers today?",
  "help": "Not to judge — just to notice what helped and what got in the way.",
  "chips": [
   "All of them",
   "Most of them",
   "I struggled today"
  ]
 },
 {
  "id": "a2",
  "dim": "allah",
  "q": "Did I make time for the Qur’an?",
  "help": "Even a few verses, read with attention, matter.",
  "chips": [
   "Yes",
   "A little",
   "Not today"
  ]
 },
 {
  "id": "a3",
  "dim": "allah",
  "q": "Did I remember Allah throughout my day?",
  "help": "In the car, in a queue, before eating, after a mistake.",
  "chips": [
   "Often",
   "Sometimes",
   "I forgot"
  ]
 },
 {
  "id": "a4",
  "dim": "allah",
  "q": "Did I make time for sincere duʿāʾ (personal prayer)?",
  "help": "What did you ask for? What do you wish you had asked for?",
  "chips": [
   "Yes",
   "Briefly",
   "Not yet"
  ]
 },
 {
  "id": "s1",
  "dim": "self",
  "q": "Did I control my anger?",
  "help": "Think of a moment it rose. What happened just before?",
  "chips": [
   "I stayed calm",
   "I struggled",
   "It didn’t come up"
  ]
 },
 {
  "id": "s2",
  "dim": "self",
  "q": "Was I honest, even when it was difficult?",
  "help": "Including the small moments that are easy to excuse.",
  "chips": [
   "Yes",
   "Mostly",
   "I fell short"
  ]
 },
 {
  "id": "s3",
  "dim": "self",
  "q": "Did I waste my time?",
  "help": "Gently: where did the hours go, and what would you keep?",
  "chips": [
   "Not really",
   "Some of it",
   "Quite a lot"
  ]
 },
 {
  "id": "s4",
  "dim": "self",
  "q": "Did I recognise my mistakes?",
  "help": "Noticing is the beginning of tawbah (returning to Allah).",
  "chips": [
   "Yes",
   "I think so",
   "I’m not sure"
  ]
 },
 {
  "id": "s5",
  "dim": "self",
  "q": "What could I improve tomorrow?",
  "help": "Write it as a hope for tomorrow, not a verdict on today.",
  "chips": []
 },
 {
  "id": "o1",
  "dim": "others",
  "q": "Did I hurt anyone through my words or actions?",
  "help": "Not to dwell — just to notice, and to mend where you can.",
  "chips": [
   "Not that I know of",
   "Yes, I think so",
   "I’m not sure"
  ]
 },
 {
  "id": "o2",
  "dim": "others",
  "q": "Did I fulfil my commitments?",
  "help": "Promises to others, to yourself, and to Allah.",
  "chips": [
   "Yes",
   "Partly",
   "Not today"
  ]
 },
 {
  "id": "o3",
  "dim": "others",
  "q": "Did I treat my family kindly?",
  "help": "A call, a gentle word, patience, a small help.",
  "chips": [
   "Yes",
   "A little",
   "I want to do more"
  ]
 },
 {
  "id": "o4",
  "dim": "others",
  "q": "Did I fulfil the rights of others?",
  "help": "Neighbours, colleagues, anyone who depends on you.",
  "chips": [
   "Yes",
   "Partly",
   "I’m not sure"
  ]
 },
 {
  "id": "o5",
  "dim": "others",
  "q": "Is there anyone I need to apologise to?",
  "help": "If so, you can add it to your Make Things Right plan.",
  "chips": [
   "No",
   "Yes",
   "Maybe"
  ]
 }
];

export const DIMS: Dim[] = [
 {
  "id": "allah",
  "label": "My relationship with Allah",
  "short": "With Allah",
  "icon": "brightness_5"
 },
 {
  "id": "self",
  "label": "My relationship with myself",
  "short": "With myself",
  "icon": "self_improvement"
 },
 {
  "id": "others",
  "label": "My relationship with others",
  "short": "With others",
  "icon": "diversity_3"
 }
];

export const REM: Reminder[] = [
 {
  "text": "“Whoever believes in Allah and the Last Day, let him speak good or remain silent.”",
  "who": "The Prophet Muḥammad ﷺ",
  "src": "Ṣaḥīḥ al-Bukhārī 6018 · Ṣaḥīḥ Muslim 47"
 },
 {
  "text": "“The most beloved of deeds to Allah are those done consistently, even if they are small.”",
  "who": "The Prophet Muḥammad ﷺ",
  "src": "Ṣaḥīḥ al-Bukhārī 6464 · Ṣaḥīḥ Muslim 783"
 },
 {
  "text": "“…who restrain anger and who pardon the people — and Allah loves the doers of good.”",
  "who": "Sūrat Āl ʿImrān 3:134",
  "src": "Translation: Sahih International"
 },
 {
  "text": "“Every son of Adam errs, and the best of those who err are those who repent.”",
  "who": "The Prophet Muḥammad ﷺ",
  "src": "Jāmiʿ al-Tirmidhī 2499 · graded ḥasan (good)"
 },
 {
  "text": "“The best of you are those who are best to their families.”",
  "who": "The Prophet Muḥammad ﷺ",
  "src": "Jāmiʿ al-Tirmidhī 3895 · graded ṣaḥīḥ (authentic)"
 }
];

export const PRAYERS: PrayerDef[] = [
 {
  "id": "fajr",
  "name": "Fajr",
  "ar": "الفجر"
 },
 {
  "id": "dhuhr",
  "name": "Dhuhr",
  "ar": "الظهر"
 },
 {
  "id": "asr",
  "name": "ʿAṣr",
  "ar": "العصر"
 },
 {
  "id": "maghrib",
  "name": "Maghrib",
  "ar": "المغرب"
 },
 {
  "id": "isha",
  "name": "ʿIshāʾ",
  "ar": "العشاء"
 }
];

export const ADHKAR: Dhikr[] = [
 {
  "id": "m1",
  "title": "Āyat al-Kursī (the Verse of the Throne)",
  "meaning": "“Allah — there is no deity except Him, the Ever-Living, the Sustainer of existence…”",
  "times": "Once",
  "count": 1,
  "cite": "Sūrat al-Baqarah 2:255"
 },
 {
  "id": "m2",
  "title": "Al-Ikhlāṣ, al-Falaq and al-Nās",
  "meaning": "The last three sūrahs (chapters) of the Qur’an.",
  "times": "3 times",
  "count": 3,
  "cite": "Sunan Abī Dāwūd 5082 · Jāmiʿ al-Tirmidhī 3575"
 },
 {
  "id": "m3",
  "title": "Sayyid al-Istighfār",
  "meaning": "The master supplication for forgiveness: “O Allah, You are my Lord, there is no deity except You…”",
  "times": "Once",
  "count": 1,
  "cite": "Ṣaḥīḥ al-Bukhārī 6306"
 },
 {
  "id": "m4",
  "title": "Bismillāhilladhī lā yaḍurru…",
  "meaning": "“In the name of Allah, with whose name nothing on earth or in the heavens can cause harm…”",
  "times": "3 times",
  "count": 3,
  "cite": "Sunan Abī Dāwūd 5088 · Jāmiʿ al-Tirmidhī 3388"
 },
 {
  "id": "m5",
  "title": "SubḥānAllāhi wa biḥamdih",
  "meaning": "“Glory be to Allah and praise be to Him.”",
  "times": "100 times",
  "count": 100,
  "cite": "Ṣaḥīḥ Muslim 2692"
 }
];

export const ADUA: QuranDua[] = [
 {
  "id": "q2201",
  "ar": "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
  "en": "“Our Lord, give us in this world [that which is] good and in the Hereafter [that which is] good and protect us from the punishment of the Fire.”",
  "cite": "Sūrat al-Baqarah 2:201",
  "grade": "Translation: Sahih International"
 },
 {
  "id": "q20114",
  "ar": "رَبِّ زِدْنِي عِلْمًا",
  "en": "“My Lord, increase me in knowledge.”",
  "cite": "Sūrat Ṭā Hā 20:114",
  "grade": "Translation: Sahih International"
 },
 {
  "id": "q2574",
  "ar": "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا",
  "en": "“Our Lord, grant us from among our wives and offspring comfort to our eyes and make us an example for the righteous.”",
  "cite": "Sūrat al-Furqān 25:74",
  "grade": "Translation: Sahih International"
 },
 {
  "id": "t3513",
  "ar": "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي",
  "en": "“O Allah, You are Pardoning and love to pardon, so pardon me.”",
  "cite": "Jāmiʿ al-Tirmidhī 3513",
  "grade": "Graded ḥasan ṣaḥīḥ (good and authentic) by al-Tirmidhī"
 },
 {
  "id": "t2140",
  "ar": "يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ",
  "en": "“O Turner of hearts, keep my heart firm upon Your religion.”",
  "cite": "Jāmiʿ al-Tirmidhī 2140",
  "grade": "Graded ḥasan (good) by al-Tirmidhī"
 }
];

export const EXTRA: ExtraDef[] = [
 {
  "id": "tahajjud",
  "label": "Tahajjud",
  "icon": "bedtime",
  "sub": "Late-night prayer — even two rakʿahs (units of prayer)"
 },
 {
  "id": "fast",
  "label": "Voluntary fast",
  "icon": "no_meals",
  "sub": "Mondays and Thursdays, or the white days (13th–15th of the lunar month)"
 },
 {
  "id": "charity",
  "label": "Charity",
  "icon": "volunteer_activism",
  "sub": "Any amount, kept private"
 },
 {
  "id": "sunnah",
  "label": "Sunnah practices",
  "icon": "spa",
  "sub": "Miswāk (tooth-stick), spreading salām (the greeting of peace), beginning with the right"
 },
 {
  "id": "other",
  "label": "Another good deed",
  "icon": "favorite",
  "sub": "Anything done for the sake of Allah"
 }
];

export const JOURNEYS: Journey[] = [
 {
  "id": "patience",
  "title": "Develop patience",
  "icon": "hourglass_empty",
  "v": "sabr",
  "objective": "Respond calmly when things don’t go your way — especially with the people closest to you.",
  "actions": [
   "Pause for one breath before replying when irritated",
   "Say “lā ḥawla wa lā quwwata illā billāh” (there is no power or strength except through Allah) when something goes wrong",
   "Notice one moment of patience tonight — yours or someone else’s"
  ],
  "challenge": "This week: wait until you are calm before raising one frustration.",
  "questions": [
   "When did I feel rushed today?",
   "What helped me stay calm, even briefly?"
  ]
 },
 {
  "id": "salah",
  "title": "Become consistent with Salah",
  "icon": "schedule",
  "v": "amanah",
  "objective": "Pray each prayer a little closer to its time, with a little more presence.",
  "actions": [
   "Stop what you’re doing when the time comes in",
   "Make wuḍūʾ (wuzu, washing before prayer) slowly and attentively",
   "Sit for one minute of dhikr after one prayer"
  ],
  "challenge": "This week: pray ʿAṣr within 15 minutes of its time on three days.",
  "questions": [
   "Which prayer was hardest today, and why?",
   "What made one prayer feel more present?"
  ]
 },
 {
  "id": "quran",
  "title": "Reconnect with the Qur’an",
  "icon": "menu_book",
  "v": "shukr",
  "objective": "Rebuild a daily connection with the Qur’an — small, consistent and with understanding.",
  "actions": [
   "Read one page after Fajr",
   "Read the translation of one verse slowly",
   "Write one sentence about what it means for you"
  ],
  "challenge": "This week: listen to one sūrah you love, with its translation.",
  "questions": [
   "Which verse stayed with me today?",
   "What got in the way of reading?"
  ]
 },
 {
  "id": "anger",
  "title": "Control anger",
  "icon": "air",
  "v": "hilm",
  "objective": "Notice anger early and choose a calmer response.",
  "actions": [
   "Name the feeling to yourself: “I’m getting angry”",
   "Change your position — sit if you are standing",
   "Seek refuge in Allah from Shayṭān"
  ],
  "challenge": "This week: apologise once for something said in anger.",
  "questions": [
   "What happened just before I got angry?",
   "What did I want in that moment?"
  ]
 },
 {
  "id": "backbiting",
  "title": "Stop backbiting",
  "icon": "voice_over_off",
  "v": "ghibah",
  "objective": "Protect the dignity of people who aren’t in the room.",
  "actions": [
   "Notice when a conversation turns to someone absent",
   "Steer it with a good word or a new topic",
   "Make duʿāʾ for anyone you spoke about"
  ],
  "challenge": "This week: say one genuinely good thing about someone in their absence.",
  "questions": [
   "Did I speak about anyone today in a way they’d dislike?",
   "What made it tempting?"
  ]
 },
 {
  "id": "family",
  "title": "Improve family relationships",
  "icon": "family_restroom",
  "v": "silah",
  "objective": "Bring more gentleness, attention and presence home.",
  "actions": [
   "Ask one family member a real question and listen",
   "Put your phone away during one meal",
   "Thank someone at home for something small"
  ],
  "challenge": "This week: call or visit a relative you rarely speak to.",
  "questions": [
   "Who at home needed more from me today?",
   "What did I give that felt good?"
  ]
 },
 {
  "id": "gratitude",
  "title": "Build gratitude",
  "icon": "volunteer_activism",
  "v": "shukr",
  "objective": "Notice blessings and acknowledge their Giver.",
  "actions": [
   "Write three specific blessings",
   "Say alḥamdulillāh out loud for one small thing",
   "Thank one person by name"
  ],
  "challenge": "This week: thank someone in detail for something they did long ago.",
  "questions": [
   "What did I take for granted today?",
   "Who made my day easier?"
  ]
 },
 {
  "id": "speech",
  "title": "Be mindful of speech",
  "icon": "forum",
  "v": "lisan",
  "objective": "Speak with intention — fewer careless words, more kind ones.",
  "actions": [
   "Pause before sending one message",
   "Replace one complaint with a duʿāʾ",
   "End one conversation with a kind word"
  ],
  "challenge": "This week: one day without complaining out loud.",
  "questions": [
   "Which words today do I wish I could take back?",
   "Which words helped someone?"
  ]
 }
];

export const ILMCATS: string[] = [
 "Qur’anic lessons",
 "Names of Allah",
 "Stories of the Prophets",
 "Seerah",
 "Authentic ḥadīth",
 "Islamic manners",
 "Daily Sunnah",
 "Repentance",
 "Forgiveness",
 "Rights & responsibilities",
 "Islamic history"
];

export const ILM: Lesson[] = [
 {
  "id": "ease",
  "cat": "Qur’anic lessons",
  "title": "Hardship is paired with ease",
  "body": "Allah repeats the promise twice in two verses. Scholars have long reflected that ease does not only come after hardship — it accompanies it.",
  "quote": "“For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease.”",
  "cite": "Sūrat al-Sharḥ 94:5–6",
  "grade": "Translation: Sahih International",
  "prompt": "Where has ease been present alongside a difficulty I am facing?"
 },
 {
  "id": "ghafur",
  "cat": "Names of Allah",
  "title": "Al-Ghafūr — The Ever-Forgiving",
  "body": "No sin is too great for Allah’s forgiveness when a person turns back to Him. This verse is addressed to those who have “transgressed against themselves”.",
  "quote": "“Do not despair of the mercy of Allah. Indeed, Allah forgives all sins. Indeed, it is He who is the Forgiving, the Merciful.”",
  "cite": "Sūrat al-Zumar 39:53",
  "grade": "Translation: Sahih International",
  "prompt": "What have I been afraid to ask Allah to forgive?"
 },
 {
  "id": "wadud",
  "cat": "Names of Allah",
  "title": "Al-Wadūd — The Loving",
  "body": "Al-Wadūd is the One who loves His servants and is loved by them. It appears alongside His forgiveness.",
  "quote": "“And He is the Forgiving, the Affectionate.”",
  "cite": "Sūrat al-Burūj 85:14",
  "grade": "Translation: Sahih International",
  "prompt": "How might I live today if I truly believed I am loved by Allah?"
 },
 {
  "id": "yunus",
  "cat": "Stories of the Prophets",
  "title": "Yūnus in the darkness",
  "body": "In the belly of the whale, within layers of darkness, Prophet Yūnus called out with words of praise and admission — not excuses.",
  "quote": "“There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.”",
  "cite": "Sūrat al-Anbiyāʾ 21:87",
  "grade": "Translation: Sahih International",
  "prompt": "What would it mean to own a mistake without excuses today?"
 },
 {
  "id": "yusuf",
  "cat": "Stories of the Prophets",
  "title": "Yūsuf forgives his brothers",
  "body": "After years of separation and injustice, Yūsuf met his brothers with power over them — and chose forgiveness without reproach.",
  "quote": "“No blame will there be upon you today. Allah will forgive you; and He is the most merciful of the merciful.”",
  "cite": "Sūrat Yūsuf 12:92",
  "grade": "Translation: Sahih International",
  "prompt": "Who could I meet with “no blame upon you today”?"
 },
 {
  "id": "taif",
  "cat": "Seerah",
  "title": "Mercy after Ṭāʾif",
  "body": "After being rejected and stoned at Ṭāʾif, the Prophet ﷺ was offered the chance to have the town destroyed. He refused, hoping their descendants would worship Allah.",
  "quote": "Narrated by ʿĀʾishah (raḍiya Allāhu ʿanhā) as the hardest day he faced.",
  "cite": "Ṣaḥīḥ al-Bukhārī 3231 · Ṣaḥīḥ Muslim 1795",
  "grade": "Ṣaḥīḥ (authentic)",
  "prompt": "How do I respond to people who have rejected me?"
 },
 {
  "id": "intentions",
  "cat": "Authentic ḥadīth",
  "title": "Actions are by intentions",
  "body": "The opening ḥadīth of Ṣaḥīḥ al-Bukhārī. The same outward act can carry very different worth depending on why it is done.",
  "quote": "“Actions are only by intentions, and every person will have only what they intended.”",
  "cite": "Ṣaḥīḥ al-Bukhārī 1 · Ṣaḥīḥ Muslim 1907",
  "grade": "Ṣaḥīḥ (authentic)",
  "prompt": "What intention could I bring to something ordinary tomorrow?"
 },
 {
  "id": "salam",
  "cat": "Islamic manners",
  "title": "Spreading salām (the greeting of peace)",
  "body": "The Prophet ﷺ connected faith, love between people, and the simple act of greeting with peace.",
  "quote": "“Shall I not tell you of something which, if you do it, you will love one another? Spread salām among yourselves.”",
  "cite": "Ṣaḥīḥ Muslim 54",
  "grade": "Ṣaḥīḥ (authentic)",
  "prompt": "Who could I greet first tomorrow?"
 },
 {
  "id": "smile",
  "cat": "Daily Sunnah",
  "title": "A smile is charity",
  "body": "Charity is not only money. Small acts of warmth are counted as ṣadaqah (charity).",
  "quote": "“Your smiling in the face of your brother is charity for you.”",
  "cite": "Jāmiʿ al-Tirmidhī 1956",
  "grade": "Graded ḥasan (good) by al-Tirmidhī",
  "prompt": "Whose day could I soften with warmth tomorrow?"
 },
 {
  "id": "joy",
  "cat": "Repentance",
  "title": "Allah’s joy at repentance",
  "body": "The Prophet ﷺ described Allah’s joy at a servant’s repentance as greater than that of a traveller who finds his lost camel, carrying all his provisions, in the desert.",
  "quote": "“Allah is more pleased with the repentance of His servant than one of you would be…”",
  "cite": "Ṣaḥīḥ al-Bukhārī 6309 · Ṣaḥīḥ Muslim 2747",
  "grade": "Ṣaḥīḥ (authentic)",
  "prompt": "What would I turn back to Allah about, if I knew He was waiting?"
 },
 {
  "id": "pardon",
  "cat": "Forgiveness",
  "title": "The reward of pardoning",
  "body": "Justice is permitted, but pardoning and reconciliation are praised — and their reward is with Allah Himself.",
  "quote": "“…but whoever pardons and makes reconciliation — his reward is [due] from Allah.”",
  "cite": "Sūrat al-Shūrā 42:40",
  "grade": "Translation: Sahih International",
  "prompt": "Is there a reconciliation I could begin this week?"
 },
 {
  "id": "six",
  "cat": "Rights & responsibilities",
  "title": "Six rights of a Muslim",
  "body": "Returning the greeting, accepting invitations, giving sincere advice, responding when someone sneezes, visiting the sick, and attending funerals.",
  "quote": "“The rights of a Muslim upon a Muslim are six…”",
  "cite": "Ṣaḥīḥ Muslim 2162",
  "grade": "Ṣaḥīḥ (authentic)",
  "prompt": "Which of these rights have I neglected lately?"
 },
 {
  "id": "hudaybiyyah",
  "cat": "Islamic history",
  "title": "The Treaty of Ḥudaybiyyah",
  "body": "Many Companions saw the treaty’s terms as a setback. The Qur’an described it as a clear victory — a lesson in patience when outcomes are hidden.",
  "quote": "“Indeed, We have given you, [O Muhammad], a clear conquest.”",
  "cite": "Sūrat al-Fatḥ 48:1 · Ṣaḥīḥ al-Bukhārī 2731",
  "grade": "Translation: Sahih International",
  "prompt": "What apparent setback in my life might hold good I can’t yet see?"
 }
];

export const RCATS: RightsCat[] = [
 {
  "id": "parents",
  "label": "Parents",
  "icon": "elderly"
 },
 {
  "id": "spouse",
  "label": "Spouse",
  "icon": "favorite"
 },
 {
  "id": "children",
  "label": "Children",
  "icon": "child_care"
 },
 {
  "id": "family",
  "label": "Wider family",
  "icon": "diversity_3"
 },
 {
  "id": "neighbours",
  "label": "Neighbours",
  "icon": "home_work"
 },
 {
  "id": "friends",
  "label": "Friends",
  "icon": "group"
 },
 {
  "id": "colleagues",
  "label": "Colleagues",
  "icon": "work"
 },
 {
  "id": "dependants",
  "label": "People who depend on me",
  "icon": "handshake"
 }
];

export const RPROMPTS: string[] = [
 "Did I fulfil someone’s right today?",
 "Did I neglect a responsibility?",
 "Did I speak unfairly about someone?",
 "Did I hurt someone’s feelings?",
 "Is there someone I need to apologise to?",
 "Is there a promise I need to fulfil?"
];

export const MENDTYPES: MendType[] = [
 {
  "id": "apologise",
  "label": "Apologise",
  "icon": "sentiment_satisfied"
 },
 {
  "id": "return",
  "label": "Return something",
  "icon": "undo"
 },
 {
  "id": "promise",
  "label": "Fulfil a promise",
  "icon": "handshake"
 },
 {
  "id": "check",
  "label": "Check on someone",
  "icon": "call"
 },
 {
  "id": "help",
  "label": "Help someone",
  "icon": "volunteer_activism"
 }
];

export const DEEDS: Deed[] = [
 {
  "t": "Smile at someone",
  "icon": "sentiment_satisfied",
  "src": "Jāmiʿ al-Tirmidhī 1956"
 },
 {
  "t": "Help my parents",
  "icon": "elderly",
  "src": ""
 },
 {
  "t": "Give charity",
  "icon": "volunteer_activism",
  "src": ""
 },
 {
  "t": "Visit someone unwell",
  "icon": "healing",
  "src": "Ṣaḥīḥ Muslim 2568"
 },
 {
  "t": "Speak gently",
  "icon": "record_voice_over",
  "src": ""
 },
 {
  "t": "Forgive someone",
  "icon": "handshake",
  "src": ""
 },
 {
  "t": "Help a neighbour",
  "icon": "home_work",
  "src": ""
 },
 {
  "t": "Make duʿāʾ for someone in their absence",
  "icon": "favorite",
  "src": "Ṣaḥīḥ Muslim 2733"
 },
 {
  "t": "Remove something harmful from a path",
  "icon": "cleaning_services",
  "src": "Ṣaḥīḥ Muslim 35"
 }
];

export const HEARTP: HeartPage[] = [
 {
  "id": "heart",
  "label": "What is on my heart today?",
  "icon": "favorite"
 },
 {
  "id": "grateful",
  "label": "Things I am grateful for",
  "icon": "volunteer_activism"
 },
 {
  "id": "struggle",
  "label": "Things I am struggling with",
  "icon": "cloud"
 },
 {
  "id": "people",
  "label": "People I want to make duʿāʾ (pray) for",
  "icon": "group"
 },
 {
  "id": "hopes",
  "label": "Hopes and intentions",
  "icon": "wb_twilight"
 },
 {
  "id": "notes",
  "label": "Private notes",
  "icon": "lock"
 }
];

export const SEASONS: Season[] = [
 {
  "id": "friday",
  "name": "Friday reflections",
  "icon": "event",
  "quote": "“O you who have believed, when [the adhān] is called for the prayer on the day of Jumuʿah, then proceed to the remembrance of Allah and leave trade.”",
  "cite": "Sūrat al-Jumuʿah 62:9",
  "prompts": [
   "What do I want to leave behind from this week?",
   "Whom will I make duʿāʾ for in the last hour of Friday?",
   "One intention for the week ahead"
  ]
 },
 {
  "id": "ramadan",
  "name": "Ramadan 1448",
  "icon": "dark_mode",
  "quote": "“O you who have believed, decreed upon you is fasting as it was decreed upon those before you that you may become righteous.”",
  "cite": "Sūrat al-Baqarah 2:183",
  "prompts": []
 },
 {
  "id": "last10",
  "name": "The last ten nights",
  "icon": "nights_stay",
  "quote": "“The Night of Decree is better than a thousand months.”",
  "cite": "Sūrat al-Qadr 97:3",
  "prompts": [
   "What will I ask Allah for on these nights?",
   "What will I set aside to make room for worship?",
   "Who will I remember in my duʿāʾ?"
  ]
 },
 {
  "id": "dhul",
  "name": "First ten days of Dhul Ḥijjah",
  "icon": "wb_sunny",
  "quote": "The Prophet ﷺ said there are no days in which righteous deeds are more beloved to Allah than these ten days.",
  "cite": "Ṣaḥīḥ al-Bukhārī 969",
  "prompts": [
   "Which good deed will I add on each of these days?",
   "Will I fast the Day of ʿArafah (9th of Dhul Ḥijjah)?",
   "How will I mark ʿĪd with family?"
  ]
 },
 {
  "id": "hajj",
  "name": "Hajj & ʿUmrah preparation",
  "icon": "luggage",
  "quote": "“And take provisions, but indeed, the best provision is fear of Allah.”",
  "cite": "Sūrat al-Baqarah 2:197",
  "prompts": [
   "Whom do I need to make amends with before I travel?",
   "Which debts or trusts must I settle?",
   "What do I hope to return home with?"
  ]
 },
 {
  "id": "newyear",
  "name": "Islamic New Year 1449",
  "icon": "calendar_month",
  "quote": "“Indeed, the number of months with Allah is twelve [lunar] months in the register of Allah…”",
  "cite": "Sūrat al-Tawbah 9:36",
  "prompts": [
   "What am I grateful for from the year that passed?",
   "Which habit will I carry into the new year?",
   "Which habit will I leave behind?"
  ]
 }
];

export const VIRTUES: Virtue[] = [
 {
  "id": "sabr",
  "ar": "صبر",
  "name": "Sabr",
  "en": "Patience · steadfastness",
  "desc": "Sabr is steadfastness — holding yourself back from despair, from complaint that turns bitter, and from acting on impulse. It is not passive endurance; it is choosing your response when something is hard.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“O you who have believed, seek help through patience and prayer. Indeed, Allah is with the patient.”",
    "cite": "Sūrat al-Baqarah 2:153",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Ḥadīth",
    "text": "“The strong one is not the one who overcomes people by strength, but the strong one is the one who controls himself when angry.”",
    "cite": "Ṣaḥīḥ al-Bukhārī 6114 · Ṣaḥīḥ Muslim 2609",
    "tr": "Ṣaḥīḥ (authentic) · English adapted from standard translations"
   }
  ],
  "prompts": [
   "When did I feel rushed today, and what did I do with that feeling?",
   "What am I waiting for right now — and how am I waiting?",
   "Who tested my patience this week, and what might they be carrying?"
  ],
  "ex": [
   {
    "text": "The ten-second pause: before replying when irritated, breathe and count to ten.",
    "src": ""
   },
   {
    "text": "When anger rises, change your position — if standing, sit; if sitting, lie down.",
    "src": "As advised in Sunan Abī Dāwūd 4782"
   },
   {
    "text": "Name one thing you are waiting for, and make duʿāʾ for it once a day this week.",
    "src": ""
   }
  ],
  "example": "A colleague takes credit for your idea in a meeting. Sabr is not pretending it didn’t happen — it is waiting until you are calm, then speaking to them privately and fairly."
 },
 {
  "id": "sidq",
  "ar": "صدق",
  "name": "Ṣidq",
  "en": "Truthfulness",
  "desc": "Ṣidq is truthfulness in speech, in intention and in action — being the same person in private as in public. It includes the small truths that are easiest to bend.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“O you who have believed, fear Allah and be with those who are true.”",
    "cite": "Sūrat al-Tawbah 9:119",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Ḥadīth",
    "text": "“Truthfulness leads to righteousness, and righteousness leads to Paradise.”",
    "cite": "Ṣaḥīḥ al-Bukhārī 6094 · Ṣaḥīḥ Muslim 2607",
    "tr": "Ṣaḥīḥ (authentic) · English adapted from standard translations"
   }
  ],
  "prompts": [
   "Was there a moment I softened the truth to avoid discomfort?",
   "Where do my words and my actions not yet match?"
  ],
  "ex": [
   {
    "text": "For one day, notice every exaggeration — and gently correct it.",
    "src": ""
   },
   {
    "text": "Keep one small promise you made to yourself.",
    "src": ""
   }
  ],
  "example": "Someone asks if you’ve finished a task you haven’t started. Ṣidq is saying “Not yet — I’ll have it by Thursday,” even though “nearly done” is easier."
 },
 {
  "id": "amanah",
  "ar": "أمانة",
  "name": "Amānah",
  "en": "Trustworthiness",
  "desc": "Amānah is faithfulness to what has been entrusted to you: people’s secrets and belongings, your responsibilities at work and at home, and the time and abilities you have been given.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“Indeed, Allah commands you to render trusts to whom they are due.”",
    "cite": "Sūrat al-Nisāʾ 4:58",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Ḥadīth",
    "text": "“The signs of a hypocrite are three: when he speaks, he lies; when he promises, he breaks it; and when he is entrusted, he betrays.”",
    "cite": "Ṣaḥīḥ al-Bukhārī 33 · Ṣaḥīḥ Muslim 59",
    "tr": "Ṣaḥīḥ (authentic) · English adapted from standard translations"
   }
  ],
  "prompts": [
   "What has been entrusted to me that I have been neglecting?",
   "Did I keep a confidence today, even when sharing would have been easy?"
  ],
  "ex": [
   {
    "text": "Write down every commitment you make this week. Review them on Friday.",
    "src": ""
   },
   {
    "text": "Return something you borrowed, or finish a task you promised.",
    "src": ""
   }
  ],
  "example": "A friend tells you something in confidence and the group starts guessing. Amānah is changing the subject, even when you could settle the debate."
 },
 {
  "id": "rahmah",
  "ar": "رحمة",
  "name": "Raḥmah",
  "en": "Compassion · mercy",
  "desc": "Raḥmah is mercy that reaches outward — to family, to strangers, to animals, and to yourself when you fall short.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“And We have not sent you, [O Muhammad], except as a mercy to the worlds.”",
    "cite": "Sūrat al-Anbiyāʾ 21:107",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Ḥadīth",
    "text": "“The merciful are shown mercy by the Most Merciful. Be merciful to those on the earth, and the One above the heavens will have mercy upon you.”",
    "cite": "Jāmiʿ al-Tirmidhī 1924 · Sunan Abī Dāwūd 4941",
    "tr": "Graded ḥasan ṣaḥīḥ (good and authentic) by al-Tirmidhī · English adapted"
   }
  ],
  "prompts": [
   "Who needed gentleness from me today?",
   "How do I speak to myself when I make a mistake?"
  ],
  "ex": [
   {
    "text": "Check in on someone who is going through something — with no agenda.",
    "src": ""
   },
   {
    "text": "Forgive one small thing without mentioning it.",
    "src": ""
   }
  ],
  "example": "Your child spills juice on the sofa after a long day. Raḥmah is seeing a small, tired person before you see the stain."
 },
 {
  "id": "shukr",
  "ar": "شكر",
  "name": "Shukr",
  "en": "Gratitude",
  "desc": "Shukr is recognising blessings, acknowledging their Giver, and using them well. It lives in the heart, on the tongue, and in what you do with what you have been given.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“If you are grateful, I will surely increase you [in favor].”",
    "cite": "Sūrat Ibrāhīm 14:7",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Ḥadīth",
    "text": "“Whoever does not thank people has not thanked Allah.”",
    "cite": "Sunan Abī Dāwūd 4811 · Jāmiʿ al-Tirmidhī 1954",
    "tr": "Graded ṣaḥīḥ (authentic) · English adapted from standard translations"
   }
  ],
  "prompts": [
   "What blessing did I overlook today?",
   "Who helped me this week that I have not thanked?"
  ],
  "ex": [
   {
    "text": "Write three specific blessings each evening this week.",
    "src": ""
   },
   {
    "text": "Thank one person in detail for something they did.",
    "src": ""
   }
  ],
  "example": "Your train is cancelled and you work from home. Shukr is noticing the extra hour with your family, not only the inconvenience."
 },
 {
  "id": "haya",
  "ar": "حياء",
  "name": "Ḥayāʾ",
  "en": "Modesty · dignity",
  "desc": "Ḥayāʾ is a dignified conscience that makes you hesitate before what is unbecoming, in public and in private. It shapes how you speak, what you look at, and how you carry yourself.",
  "refs": [
   {
    "kind": "Ḥadīth",
    "text": "“Ḥayāʾ is a branch of faith.”",
    "cite": "Ṣaḥīḥ al-Bukhārī 9 · Ṣaḥīḥ Muslim 35",
    "tr": "Ṣaḥīḥ (authentic) · English adapted from standard translations"
   },
   {
    "kind": "Ḥadīth",
    "text": "“Ḥayāʾ brings nothing but good.”",
    "cite": "Ṣaḥīḥ al-Bukhārī 6117 · Ṣaḥīḥ Muslim 37",
    "tr": "Ṣaḥīḥ (authentic) · English adapted from standard translations"
   }
  ],
  "prompts": [
   "Was there something I said or watched today that I would hesitate to share?",
   "Where do I seek attention, and why?"
  ],
  "ex": [
   {
    "text": "Before posting anything this week, ask: would I say this in person?",
    "src": ""
   },
   {
    "text": "Step away from one habit of mindless scrolling.",
    "src": ""
   }
  ],
  "example": "A video mocking someone is going around. Ḥayāʾ is the quiet hesitation that stops you from watching it or passing it on."
 },
 {
  "id": "adab",
  "ar": "أدب",
  "name": "Adab",
  "en": "Manners · beautiful conduct",
  "desc": "Adab is beautiful conduct — the courtesy, respect and care you bring to every relationship: with parents, elders, teachers, neighbours, and even in disagreement.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“And indeed, you are of a great moral character.”",
    "cite": "Sūrat al-Qalam 68:4",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Ḥadīth",
    "text": "“The best of you are those with the best character.”",
    "cite": "Ṣaḥīḥ al-Bukhārī 3559 · Ṣaḥīḥ Muslim 2321",
    "tr": "Ṣaḥīḥ (authentic) · English adapted from standard translations"
   }
  ],
  "prompts": [
   "How did I speak to someone I disagreed with?",
   "Did I listen fully, or wait for my turn to talk?"
  ],
  "ex": [
   {
    "text": "Greet first — offer salām before you are greeted.",
    "src": ""
   },
   {
    "text": "In one conversation, listen without interrupting.",
    "src": ""
   }
  ],
  "example": "At a family gathering an elder says something you disagree with. Adab is responding with respect — or choosing not to respond there at all."
 },
 {
  "id": "afw",
  "ar": "عفو",
  "name": "ʿAfw",
  "en": "Forgiveness · pardoning",
  "desc": "ʿAfw is letting go of what you are owed — pardoning someone’s wrong without holding it over them. It does not mean pretending harm didn’t happen; it means releasing your claim for the sake of Allah.",
  "example": "Your sister forgets your birthday again. ʿAfw is calling her anyway, without the sigh in your voice.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“And let them pardon and overlook. Would you not like that Allah should forgive you? And Allah is Forgiving and Merciful.”",
    "cite": "Sūrat al-Nūr 24:22",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Ḥadīth",
    "text": "“Charity does not decrease wealth, Allah increases a servant in honour when he forgives, and no one humbles himself for Allah except that Allah raises him.”",
    "cite": "Ṣaḥīḥ Muslim 2588",
    "tr": "Ṣaḥīḥ (authentic) · English adapted from standard translations"
   }
  ],
  "prompts": [
   "Is there someone I am still holding something against?",
   "What would it cost me to let it go?"
  ],
  "ex": [
   {
    "text": "Choose one old grievance and make duʿāʾ for that person tonight.",
    "src": ""
   },
   {
    "text": "Forgive one small thing today without mentioning it.",
    "src": ""
   }
  ]
 },
 {
  "id": "hilm",
  "ar": "حلم",
  "name": "Ḥilm",
  "en": "Controlling anger · forbearance",
  "desc": "Ḥilm is forbearance — the strength to stay composed when provoked, and to respond rather than react.",
  "example": "Someone cuts in front of you in traffic. Ḥilm is letting the car go — and letting go of the story you were about to tell yourself about them.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“…who restrain anger and who pardon the people — and Allah loves the doers of good.”",
    "cite": "Sūrat Āl ʿImrān 3:134",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Ḥadīth",
    "text": "“A man said to the Prophet ﷺ, ‘Advise me.’ He said, ‘Do not become angry.’ The man asked again several times, and each time he said, ‘Do not become angry.’”",
    "cite": "Ṣaḥīḥ al-Bukhārī 6116",
    "tr": "Ṣaḥīḥ (authentic) · English adapted from standard translations"
   }
  ],
  "prompts": [
   "What happened just before I last became angry?",
   "What was I really asking for in that moment?"
  ],
  "ex": [
   {
    "text": "When anger rises, change your position — if standing, sit; if sitting, lie down.",
    "src": "As advised in Sunan Abī Dāwūd 4782"
   },
   {
    "text": "Seek refuge in Allah from Shayṭān when you feel it begin.",
    "src": "Ṣaḥīḥ al-Bukhārī 6115"
   }
  ]
 },
 {
  "id": "lisan",
  "ar": "حفظ اللسان",
  "name": "Ḥifẓ al-Lisān",
  "en": "Guarding the tongue",
  "desc": "Guarding the tongue means choosing words with care — avoiding lies, mockery, harshness and idle talk, and saying what is good or staying silent.",
  "example": "A group chat turns to jokes about a colleague. Guarding the tongue is not adding the next joke — and perhaps saying something kind instead.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“Man does not utter any word except that with him is an observer prepared [to record].”",
    "cite": "Sūrat Qāf 50:18",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Ḥadīth",
    "text": "“Whoever guarantees me what is between his jaws and what is between his legs, I guarantee him Paradise.”",
    "cite": "Ṣaḥīḥ al-Bukhārī 6474",
    "tr": "Ṣaḥīḥ (authentic) · English adapted from standard translations"
   }
  ],
  "prompts": [
   "Which words today do I wish I could take back?",
   "When was silence the better choice?"
  ],
  "ex": [
   {
    "text": "Pause for three seconds before sending any message written while irritated.",
    "src": ""
   },
   {
    "text": "Go one day without complaining out loud.",
    "src": ""
   }
  ]
 },
 {
  "id": "tawadu",
  "ar": "تواضع",
  "name": "Tawāḍuʿ",
  "en": "Humility",
  "desc": "Tawāḍuʿ is humility — knowing that every ability is a gift from Allah, and treating no one as beneath you.",
  "example": "You are corrected by someone junior to you, and they are right. Tawāḍuʿ is thanking them, sincerely, in front of others.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“And the servants of the Most Merciful are those who walk upon the earth easily, and when the ignorant address them [harshly], they say [words of] peace.”",
    "cite": "Sūrat al-Furqān 25:63",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Ḥadīth",
    "text": "“No one who has an atom’s weight of arrogance in his heart will enter Paradise.”",
    "cite": "Ṣaḥīḥ Muslim 91",
    "tr": "Ṣaḥīḥ (authentic) · English adapted from standard translations"
   }
  ],
  "prompts": [
   "When did I want to be seen as right more than to be right?",
   "Whose help did I not acknowledge today?"
  ],
  "ex": [
   {
    "text": "Ask someone for advice on something you think you already know.",
    "src": ""
   },
   {
    "text": "Do one task at home that you usually leave to others.",
    "src": ""
   }
  ]
 },
 {
  "id": "silah",
  "ar": "صلة الرحم",
  "name": "Ṣilat al-Raḥim",
  "en": "Family ties",
  "desc": "Ṣilat al-raḥim is keeping and nurturing ties with family — calling, visiting, helping, and reconnecting even when it isn’t returned.",
  "example": "An uncle you haven’t spoken to since a family disagreement is unwell. Ṣilat al-raḥim is the phone call you have been putting off.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“Worship Allah and associate nothing with Him, and to parents do good, and to relatives…”",
    "cite": "Sūrat al-Nisāʾ 4:36",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Ḥadīth",
    "text": "“Whoever would like his provision to be increased and his life to be extended, let him maintain the ties of kinship.”",
    "cite": "Ṣaḥīḥ al-Bukhārī 5986 · Ṣaḥīḥ Muslim 2557",
    "tr": "Ṣaḥīḥ (authentic) · English adapted from standard translations"
   }
  ],
  "prompts": [
   "Which relative have I not spoken to in a long time?",
   "What is one small way I could reconnect?"
  ],
  "ex": [
   {
    "text": "Call one relative this week just to ask how they are.",
    "src": ""
   },
   {
    "text": "Send a message of duʿāʾ to someone in your extended family.",
    "src": ""
   }
  ]
 },
 {
  "id": "wafa",
  "ar": "الوفاء بالعهد",
  "name": "Wafāʾ",
  "en": "Keeping promises",
  "desc": "Wafāʾ is faithfulness to your word — keeping promises large and small, and being careful before you make them.",
  "example": "You told your son you’d play football on Saturday. Wafāʾ is going, even though a work email just arrived.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“And fulfill [every] commitment. Indeed, the commitment is ever [that about which one will be] questioned.”",
    "cite": "Sūrat al-Isrāʾ 17:34",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Qur’an",
    "text": "“O you who have believed, fulfill [all] contracts.”",
    "cite": "Sūrat al-Māʾidah 5:1",
    "tr": "Translation: Sahih International"
   }
  ],
  "prompts": [
   "Which promise have I been quietly hoping people forget?",
   "Did I promise anything today I can’t keep?"
  ],
  "ex": [
   {
    "text": "Write down every promise you make this week, and review on Friday.",
    "src": ""
   },
   {
    "text": "Say “I’ll try” instead of “I promise” when you aren’t sure.",
    "src": ""
   }
  ]
 },
 {
  "id": "ghibah",
  "ar": "اجتناب الغيبة",
  "name": "Avoiding Ghībah",
  "en": "Avoiding backbiting",
  "desc": "Ghībah is mentioning someone in their absence in a way they would dislike — even when it is true. Avoiding it protects their dignity and your heart.",
  "example": "Friends start discussing a cousin’s divorce. Avoiding ghībah is saying gently, “Let’s not — she’d hate this,” and changing the subject.",
  "refs": [
   {
    "kind": "Qur’an",
    "text": "“And do not spy or backbite each other. Would one of you like to eat the flesh of his brother when dead? You would detest it.”",
    "cite": "Sūrat al-Ḥujurāt 49:12",
    "tr": "Translation: Sahih International"
   },
   {
    "kind": "Ḥadīth",
    "text": "“Do you know what backbiting is? … It is mentioning your brother in a way he dislikes.”",
    "cite": "Ṣaḥīḥ Muslim 2589",
    "tr": "Ṣaḥīḥ (authentic) · English adapted from standard translations"
   }
  ],
  "prompts": [
   "Did I speak about anyone today in a way they would dislike?",
   "What made it tempting?"
  ],
  "ex": [
   {
    "text": "When a conversation turns to someone absent, steer it with a good word.",
    "src": ""
   },
   {
    "text": "Make duʿāʾ for anyone you have spoken badly about.",
    "src": ""
   }
  ]
 }
];

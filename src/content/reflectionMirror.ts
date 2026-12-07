/* Local "Reflection mirror" bank — used by src/services/localReflectionSummary.ts.
 *
 * Mirror, never judge: every line here reflects back, asks gently, or suggests one small step.
 * No rulings, no grading, and no Qur’an or ḥadīth text is added here — practices point to the
 * already-cited Akhlāq (good character), Quiet Deeds and ʿIlm (learning) content in library.ts.
 */

export type MirrorTheme = {
  id: string;
  /** Shown as a chip, e.g. "Patience". */
  label: string;
  /** Growth area ids (library AREAS) that count towards this theme. */
  areas: string[];
  /** Evening check-in question ids (library Q14) whose written answers count towards this theme. */
  questions: string[];
  /** Lower-case word starts matched against what the person wrote (diacritics removed first). */
  keywords: string[];
  /** Akhlāq trait (library VIRTUES id) whose prompts and everyday exercises fit this theme. */
  virtue: string;
  /** Extra gentle questions, used alongside the trait’s own prompts. */
  ask: string[];
  /** Quiet Deeds (library DEEDS) that fit, by exact text. */
  deeds: string[];
  /** ʿIlm lesson (library ILM id) that fits, if any. */
  lesson?: string;
};

export const MIRROR_THEMES: MirrorTheme[] = [
  {
    id: 'patience', label: 'Patience', areas: ['patience'], questions: [], virtue: 'sabr',
    keywords: ['patien', 'impatien', 'rush', 'hurr', 'wait', 'stress', 'overwhelm', 'tired', 'exhaust', 'pressure', 'calm'],
    ask: ['What helped me stay steady on a hard day this week — and could I lean on it again?'],
    deeds: [], lesson: 'ease',
  },
  {
    id: 'anger', label: 'Handling anger', areas: ['anger'], questions: ['s1'], virtue: 'hilm',
    keywords: ['anger', 'angry', 'irritat', 'annoy', 'snap', 'temper', 'frustrat', 'shout', 'yell', 'lost it', 'furious', 'upset', 'harsh'],
    ask: ['What was happening just before the moment I felt my temper rise?', 'What did I need in that moment that I didn’t ask for?'],
    deeds: ['Speak gently', 'Forgive someone'],
  },
  {
    id: 'speech', label: 'Words & speech', areas: ['speech'], questions: ['o1'], virtue: 'lisan',
    keywords: ['words', 'tongue', 'speech', 'gossip', 'backbit', 'complain', 'joke', 'mock', 'sarcas', 'rude', 'message', 'group chat', 'comment', 'argu'],
    ask: ['Which words this week am I glad I said — and which would I gently take back?'],
    deeds: ['Speak gently'], lesson: 'salam',
  },
  {
    id: 'family', label: 'Family', areas: ['family'], questions: ['o3'], virtue: 'silah',
    keywords: ['family', 'mum', 'mom', 'mama', 'mother', 'dad', 'abu', 'abba', 'father', 'parent', 'wife', 'husband', 'spouse', 'child', 'kids', 'son', 'daughter', 'brother', 'sister', 'aunt', 'uncle', 'khala', 'nani', 'dadi', 'grand', 'cousin'],
    ask: ['Who at home might need a little more of my attention this week?', 'What is one moment with family this week I want to remember?'],
    deeds: ['Help my parents'],
  },
  {
    id: 'kindness', label: 'Kindness', areas: ['kindness'], questions: [], virtue: 'rahmah',
    keywords: ['kind', 'help', 'gentle', 'smile', 'charity', 'sadaqah', 'gave', 'caring', 'cared', 'visit', 'neighbo', 'friend', 'listen'],
    ask: ['Where did kindness come easily this week, and where did it take effort?'],
    deeds: ['Smile at someone', 'Help a neighbour', 'Visit someone unwell'], lesson: 'smile',
  },
  {
    id: 'gratitude', label: 'Gratitude', areas: ['gratitude'], questions: [], virtue: 'shukr',
    keywords: ['grateful', 'gratitude', 'thank', 'blessing', 'blessed', 'alhamdulillah', 'alhamdulilah', 'appreciat', 'lucky', 'gift'],
    ask: ['What small blessing this week almost went unnoticed?'],
    deeds: [], lesson: 'wadud',
  },
  {
    id: 'honesty', label: 'Honesty', areas: ['honesty'], questions: ['s2'], virtue: 'sidq',
    keywords: ['honest', 'truth', 'lie', 'lied', 'lying', 'exaggerat', 'pretend', 'excuse', 'admit'],
    ask: ['When was it hard to be fully truthful this week, and what made it hard?'],
    deeds: [],
  },
  {
    id: 'promises', label: 'Keeping promises', areas: ['promises'], questions: ['o2'], virtue: 'wafa',
    keywords: ['promise', 'commit', 'deadline', 'late', 'forgot', 'on time', 'agreed', 'said i would', 'responsib'],
    ask: ['Which commitment this week felt heavy, and which did I keep with ease?'],
    deeds: [],
  },
  {
    id: 'time', label: 'Use of time', areas: [], questions: ['s3'], virtue: 'haya',
    keywords: ['time', 'phone', 'scroll', 'screen', 'social media', 'youtube', 'instagram', 'tiktok', 'distract', 'procrastinat', 'wasted', 'busy', 'sleep', 'late night'],
    ask: ['Which part of my day felt most mine this week, and what made it so?', 'What quietly took more of my time than I meant it to?'],
    deeds: [],
  },
  {
    id: 'salah', label: 'Salah (prayer)', areas: ['salah'], questions: ['a1'], virtue: 'amanah',
    keywords: ['pray', 'prayer', 'salah', 'salat', 'namaz', 'fajr', 'dhuhr', 'zuhr', 'asr', 'maghrib', 'isha', 'masjid', 'mosque', 'jumuah', 'jummah'],
    ask: ['Which prayer this week felt most present, and what was different about it?', 'What tends to stand between me and praying on time — and what has helped?'],
    deeds: [], lesson: 'intentions',
  },
  {
    id: 'quran', label: 'Qur’an', areas: ['quran'], questions: ['a2'], virtue: 'shukr',
    keywords: ['quran', 'qur an', 'recit', 'surah', 'ayah', 'verse', 'tafsir', 'mushaf'],
    ask: ['Was there a verse or a meaning that stayed with me this week?'],
    deeds: [], lesson: 'ease',
  },
  {
    id: 'remembrance', label: 'Remembrance & duʿāʾ', areas: ['zikr', 'obedience'], questions: ['a3', 'a4'], virtue: 'tawadu',
    keywords: ['dhikr', 'zikr', 'adhkar', 'remember allah', 'remembrance', 'dua', 'du a', 'istighfar', 'tasbih', 'subhanallah', 'bismillah'],
    ask: ['When did I remember Allah this week without being reminded?'],
    deeds: ['Make duʿāʾ for someone in their absence'], lesson: 'ghafur',
  },
  {
    id: 'mending', label: 'Making things right', areas: [], questions: ['s4', 'o5', 'o4'], virtue: 'afw',
    keywords: ['sorry', 'apolog', 'forgive', 'forgave', 'hurt', 'regret', 'mistake', 'wrong', 'make it right', 'reconcil'],
    ask: ['Is there one small step that would help something feel lighter between me and someone else?'],
    deeds: ['Forgive someone'], lesson: 'pardon',
  },
];

/** Used when nothing in particular stands out — the mirror still offers something gentle. */
export const MIRROR_GENERAL = {
  ask: [
    'What is one thing from this week I would like to carry into the next?',
    'When did I feel most like the person I hope to be this week?',
    'What would I like to be gentler with myself about this week?',
  ],
  practice: [
    'Each evening this week, write one sentence about a moment you are thankful for.',
    'Choose one small intention each morning, and look back on it kindly at night.',
  ],
};

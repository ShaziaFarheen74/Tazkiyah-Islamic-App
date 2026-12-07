/**
 * Sample data from the design prototype, re-dated relative to today.
 * Only reachable from Profile → "Load sample data" in development builds (or EXPO_PUBLIC_DEMO=1).
 */
import { addDays, todayKey, weekStartKey } from '@/lib/dates';
import { Q14 } from './library';
import { emptyData, useStore } from '@/store/useStore';
import type { Data, Entry } from '@/store/types';

const RAW: { off: number; id: string; type: 'muhasaba' | 'note'; time: string; title: string; body: string; areas: string[]; intention: string; qa: { q: string; chip: string; text: string }[] }[] = [
 {
  "off": -1,
  "id": "e1",
  "type": "muhasaba",
  "time": "9:48 pm",
  "title": "Friday evening",
  "body": "",
  "areas": [
   "speech",
   "family"
  ],
  "intention": "Speak gently with Mama when she calls, even if I’m tired.",
  "qa": [
   {
    "q": "Did I hurt anyone through my words or actions?",
    "chip": "Yes, I think so",
    "text": "I was sharp with Bilal when he asked for help with his homework. I was tired, but he didn’t deserve that tone. I apologised before he slept."
   },
   {
    "q": "Did I fulfil my commitments?",
    "chip": "Partly",
    "text": "Sent the quarterly report on time. Still haven’t called the bank like I promised Abu."
   },
   {
    "q": "Did I control my anger?",
    "chip": "I struggled",
    "text": "Traffic after Jumuʿah. I caught myself muttering at other drivers, then said astaghfirullāh and put Sūrat al-Kahf on."
   },
   {
    "q": "Was I honest, even when it was difficult?",
    "chip": "Yes",
    "text": "Told my manager the delay was my mistake, not the supplier’s. Uncomfortable, but it felt clean."
   },
   {
    "q": "Did I show kindness to my family?",
    "chip": "A little",
    "text": "Made chai for Mama and sat with her for ten minutes. I want it to be more than ten."
   },
   {
    "q": "What could I have done better today?",
    "chip": "",
    "text": "Pause before answering when I’m tired. Most of my sharpness comes from exhaustion, not anger."
   }
  ]
 },
 {
  "off": -2,
  "id": "e2",
  "type": "note",
  "time": "7:10 am",
  "title": "After Fajr",
  "body": "Read the ḥadīth of the man who asked the Prophet ﷺ for advice and was told, “Do not become angry” — again and again. As if that one sentence holds a whole path.",
  "areas": [
   "anger"
  ],
  "intention": "",
  "qa": []
 },
 {
  "off": -2,
  "id": "e3",
  "type": "muhasaba",
  "time": "10:05 pm",
  "title": "Thursday evening",
  "body": "",
  "areas": [
   "patience",
   "speech"
  ],
  "intention": "Leave my phone in the other room during dinner.",
  "qa": [
   {
    "q": "Did I hurt anyone through my words or actions?",
    "chip": "Not that I know of",
    "text": ""
   },
   {
    "q": "Did I fulfil my commitments?",
    "chip": "Yes",
    "text": "Picked up the kids on time and finished the dishes I said I’d do."
   },
   {
    "q": "Did I control my anger?",
    "chip": "I stayed calm",
    "text": "The delivery was late again. I noticed the irritation and let it pass."
   },
   {
    "q": "Was I honest, even when it was difficult?",
    "chip": "",
    "text": ""
   },
   {
    "q": "Did I show kindness to my family?",
    "chip": "Yes",
    "text": "Helped Sara revise for her test. She laughed at my chemistry."
   },
   {
    "q": "What could I have done better today?",
    "chip": "",
    "text": "Less phone at dinner."
   }
  ]
 },
 {
  "off": -3,
  "id": "e4",
  "type": "muhasaba",
  "time": "9:30 pm",
  "title": "Wednesday evening",
  "body": "",
  "areas": [
   "speech",
   "honesty"
  ],
  "intention": "Send Imran a kind, genuine message about his work.",
  "qa": [
   {
    "q": "Did I hurt anyone through my words or actions?",
    "chip": "I’m not sure",
    "text": "I made a joke about Imran’s presentation in the group chat. It might have stung."
   },
   {
    "q": "Did I fulfil my commitments?",
    "chip": "Partly",
    "text": ""
   },
   {
    "q": "Did I control my anger?",
    "chip": "It didn’t come up",
    "text": ""
   },
   {
    "q": "Was I honest, even when it was difficult?",
    "chip": "Mostly",
    "text": "Said I’d “nearly finished” when I’d barely started."
   },
   {
    "q": "Did I show kindness to my family?",
    "chip": "",
    "text": ""
   },
   {
    "q": "What could I have done better today?",
    "chip": "",
    "text": "Message Imran something kind tomorrow."
   }
  ]
 },
 {
  "off": -4,
  "id": "e5",
  "type": "muhasaba",
  "time": "9:55 pm",
  "title": "Tuesday evening",
  "body": "",
  "areas": [
   "family",
   "gratitude"
  ],
  "intention": "Say alḥamdulillāh out loud for small things.",
  "qa": [
   {
    "q": "Did I hurt anyone through my words or actions?",
    "chip": "Not that I know of",
    "text": ""
   },
   {
    "q": "Did I fulfil my commitments?",
    "chip": "Yes",
    "text": "Called Khala Rukhsana like I said I would. We talked for an hour."
   },
   {
    "q": "Did I control my anger?",
    "chip": "I stayed calm",
    "text": ""
   },
   {
    "q": "Was I honest, even when it was difficult?",
    "chip": "Yes",
    "text": ""
   },
   {
    "q": "Did I show kindness to my family?",
    "chip": "Yes",
    "text": "Took Mama to her appointment and waited without checking the time once."
   },
   {
    "q": "What could I have done better today?",
    "chip": "",
    "text": "Notice blessings out loud, not only in my head."
   }
  ]
 },
 {
  "off": -5,
  "id": "e6",
  "type": "note",
  "time": "8:20 pm",
  "title": "Three things",
  "body": "1. The rain stopped just as we left for the masjid.\n2. Sara’s message, out of nowhere.\n3. Hot water, a warm room, a full fridge.",
  "areas": [
   "gratitude"
  ],
  "intention": "",
  "qa": []
 },
 {
  "off": -6,
  "id": "e7",
  "type": "muhasaba",
  "time": "10:12 pm",
  "title": "Sunday evening",
  "body": "",
  "areas": [
   "patience",
   "family"
  ],
  "intention": "Sit down when I feel it rising.",
  "qa": [
   {
    "q": "Did I hurt anyone through my words or actions?",
    "chip": "Yes, I think so",
    "text": "Snapped at Yusuf for leaving the door open in the cold. He’s seven."
   },
   {
    "q": "Did I fulfil my commitments?",
    "chip": "Yes",
    "text": ""
   },
   {
    "q": "Did I control my anger?",
    "chip": "I struggled",
    "text": "Same moment. It came fast."
   },
   {
    "q": "Was I honest, even when it was difficult?",
    "chip": "Yes",
    "text": ""
   },
   {
    "q": "Did I show kindness to my family?",
    "chip": "A little",
    "text": ""
   },
   {
    "q": "What could I have done better today?",
    "chip": "",
    "text": "Sit down when I feel it rising."
   }
  ]
 },
 {
  "off": -11,
  "id": "e8",
  "type": "note",
  "time": "1:40 pm",
  "title": "At lunch",
  "body": "Caught myself joining in when they were talking about Imran. Left halfway through. Next time I want to steer the conversation before it starts, not just walk away from it.",
  "areas": [
   "speech"
  ],
  "intention": "",
  "qa": []
 },
 {
  "off": -15,
  "id": "e9",
  "type": "muhasaba",
  "time": "9:40 pm",
  "title": "Friday evening",
  "body": "",
  "areas": [
   "promises"
  ],
  "intention": "Put promises in my calendar the moment I make them.",
  "qa": [
   {
    "q": "Did I hurt anyone through my words or actions?",
    "chip": "Not that I know of",
    "text": ""
   },
   {
    "q": "Did I fulfil my commitments?",
    "chip": "Not today",
    "text": "Forgot to send the form to the school again."
   },
   {
    "q": "Did I control my anger?",
    "chip": "It didn’t come up",
    "text": ""
   },
   {
    "q": "Was I honest, even when it was difficult?",
    "chip": "Yes",
    "text": ""
   },
   {
    "q": "Did I show kindness to my family?",
    "chip": "Yes",
    "text": ""
   },
   {
    "q": "What could I have done better today?",
    "chip": "",
    "text": "Put promises in my calendar the moment I make them."
   }
  ]
 },
 {
  "off": -21,
  "id": "e10",
  "type": "note",
  "time": "11:02 pm",
  "title": "Can’t sleep",
  "body": "Thinking about how quickly I judge people — in traffic, in queues, in emails. I never know what someone is carrying.",
  "areas": [
   "patience",
   "kindness"
  ],
  "intention": "",
  "qa": []
 }
];

function iso(day: string, time: string) {
  const m = /(\d+):(\d+) (am|pm)/.exec(time)!;
  const h = (Number(m[1]) % 12) + (m[3] === 'pm' ? 12 : 0);
  return new Date(`${day}T${String(h).padStart(2, '0')}:${m[2]}:00`).toISOString();
}

export function demoData(): Data {
  const t = todayKey();
  const d = (off: number) => addDays(t, off);
  const entries: Entry[] = RAW.map(r => {
    const day = d(r.off), at = iso(day, r.time);
    return { id: r.id, date: day, createdAt: at, updatedAt: at, type: r.type, title: r.title, body: r.body, areas: r.areas, intention: r.intention, qa: r.qa.map(x => ({ ...x, qid: Q14.find(q => q.q === x.q)?.id })) };
  });
  const intentions: Data['intentions'] = {};
  for (const e of entries) if (e.intention) intentions[addDays(e.date, 1)] = { text: e.intention, createdAt: e.createdAt, source: e.id };
  const hist = [[1, 1, 1, 1, 1], [1, 1, 2, 1, 1], [0, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 0, 2, 1, 1], [1, 1, 1, 1, 1]];
  const ids = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
  const salah: Data['salah'] = { [t]: { fajr: 'prayed', dhuhr: 'prayed', asr: 'later', maghrib: 'prayed' } };
  hist.forEach((row, i) => { salah[d(i - 6)] = Object.fromEntries(row.map((v, j) => [ids[j], v === 1 ? 'prayed' : v === 2 ? 'later' : ''])); });
  const qHist = [3, 4, 0, 2, 5, 4];
  const log: Record<string, number> = { [t]: 2 }; qHist.forEach((v, i) => { log[d(i - 6)] = v; });
  const zm = [1, 1, 0, 1, 1, 1], ze = [1, 0, 1, 1, 0, 1];
  const all = { m1: true, m2: true, m3: true, m4: true, m5: true };
  const adhkar: Data['adhkar'] = { [t]: { morning: { m1: true, m2: true, m3: true, m4: true }, evening: { m1: true } } };
  zm.forEach((v, i) => { adhkar[d(i - 6)] = { morning: v ? all : {}, evening: ze[i] ? all : {} }; });
  const jd: Record<string, boolean> = {}; [1, 1, 0, 1, 1, 0].forEach((v, i) => { if (v) jd[d(i - 5)] = true; });
  return {
    ...emptyData(), entries: entries.sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt)), intentions,
    salah, sunnah: { [t]: { fajr2: true, witr: true } },
    salahNote: 'Put my prayer mat by the desk so ʿAṣr doesn’t slip past during meetings.', qada: ['2 × Fajr from last week — overslept'],
    quran: { goal: 4, unit: 'Pages', log, position: 'Sūrat Yūsuf · page 238', memo: { surah: 'Sūrat al-Mulk', total: 30, done: 18 } },
    verses: [
      { id: 'v1', ref: 'Sūrat al-Raʿd 13:28', text: '“Unquestionably, by the remembrance of Allah hearts are assured.”', lesson: 'My restlessness at night comes from scrolling, not from lack of rest.', apply: 'Replace ten minutes of my phone before sleep with dhikr.', date: d(-9) },
      { id: 'v2', ref: 'Sūrat al-Baqarah 2:286', text: '“Allah does not charge a soul except [with that within] its capacity.”', lesson: 'I keep treating every hard week as proof I’m failing.', apply: 'When overwhelmed, write down what is actually being asked of me today.', date: d(-16) },
    ],
    adhkar,
    customDhikrGoals: [
      { id: 'g1', title: 'Kalima Ṭayyibah', arabicText: 'لَا إِلَٰهَ إِلَّا ٱللَّٰهُ', currentCount: 14350, targetCount: 70000, lastAddedAmount: 100, status: 'active', createdAt: `${d(-40)}T08:00:00.000Z` },
      { id: 'g2', title: 'Istighfār', currentCount: 3420, targetCount: 10000, status: 'active', createdAt: `${d(-21)}T08:00:00.000Z` },
      { id: 'g3', title: 'Ṣalawāt on the walk to work', currentCount: 612, targetCount: null, status: 'active', createdAt: `${d(-14)}T08:00:00.000Z` },
      { id: 'g0', title: 'Ṣalawāt upon the Prophet ﷺ', currentCount: 1000, targetCount: 1000, status: 'completed', createdAt: `${d(-30)}T08:00:00.000Z`, completedAt: `${d(-12)}T19:30:00.000Z`, milestone: true },
    ],
    duas: [
      { id: 'd1', title: 'For Mama’s health', cat: 'Family', text: 'Yā Allah, grant Mama ease in her body and peace in her heart. Let me be a means of comfort to her, never a burden.', updated: d(-8) },
      { id: 'd2', title: 'Honesty at work', cat: 'Guidance', text: 'Make me honest when it is costly, and help me do my work as an amānah.', updated: d(-3) },
      { id: 'd3', title: 'For Bilal and Yusuf', cat: 'Family', text: 'Make them people of the Qur’an and of good character. Forgive me for my impatience with them.', updated: d(-1) },
      { id: 'd4', title: 'For what I said in anger', cat: 'Forgiveness', text: 'Forgive the words I said in anger this week, and soften the hearts I hurt.', updated: d(-6) },
    ],
    savedDua: { q2201: true, t3513: true },
    extra: { [t]: { charity: true, sunnah: true } }, extraNote: { [t]: 'Gave £10 to the masjid appeal after Jumuʿah.' },
    heart: {
      heart: [{ text: 'Worried about Mama’s test results. I keep rehearsing bad news in my head. I want to hand this to You.', date: d(-2) }],
      grateful: [{ text: 'Sara laughing at dinner. A warm house. That Mama is still here to call me.', date: d(-1) }],
      struggle: [{ text: 'Waking for Fajr in winter. And the way I speak when I’m tired.', date: d(-4) }],
      people: [{ text: 'Khala Rukhsana · Imran and his father · the family on our street who lost their son', date: d(-3) }],
      hopes: [{ text: 'To be someone my children remember as gentle.', date: d(-6) }],
    },
    plan: { text: 'I want to become more patient when someone disagrees with me.', steps: [{ t: 'Let them finish before I respond', doneOn: t }, { t: 'Say “that’s a fair point” when it is', doneOn: null }, { t: 'Make duʿāʾ for them afterwards', doneOn: null }] },
    vNotes: { sabr: [{ text: 'Patience isn’t not feeling it. It’s what I do in the three seconds after I feel it.', date: d(-3) }], amanah: [{ text: 'The bank call for Abu. Do it Monday.', date: d(-1) }] },
    vWeekly: { sabr: 'I’m most impatient in the mornings, before work. Evenings are easier.' },
    journeys: { current: 'patience', started: { patience: d(-5) }, days: { patience: jd }, checks: { patience: { [t]: { 0: true } } }, review: {}, paused: {} },
    ilmSaved: { yunus: true, intentions: true }, ilmReflections: {},
    rNotes: { parents: 'Mama has asked twice about the bank paperwork. Abu is too proud to ask again.' },
    mend: [
      { id: 'm1', type: 'apologise', t: 'Apologise to Bilal for my tone on Friday', done: true, date: d(-1) },
      { id: 'm2', type: 'promise', t: 'Call the bank for Abu', done: false, date: d(-1) },
      { id: 'm3', type: 'return', t: 'Return Imran’s book', done: false, date: d(-3) },
      { id: 'm4', type: 'check', t: 'Call Khala Rukhsana after her appointment', done: false, date: d(-4) },
    ],
    deeds: { [t]: { 0: true } },
    deedLog: [{ text: 'Smiled at the new neighbour', date: t }, { text: 'Helped Mama with her shopping', date: d(-2) }, { text: 'Made duʿāʾ for Sara before her exam', date: d(-3) }],
    weekly: {
      [addDays(weekStartKey(t), -7)]: { obs: 'I notice I’m kinder when I’ve slept. Protect the nights.', ach: ['Kept my word about the school form'], nextAreas: ['patience'], nextInt: 'Sleep by eleven.', savedAt: new Date(d(-7) + 'T21:00:00').toISOString() },
    },
    lastOpened: t,
  };
}

export function loadDemo() {
  const s = useStore.getState();
  s.replaceAll({ ...demoData(), settings: { ...s.settings, onboarded: true, name: s.settings.name || 'Amina', since: addDays(todayKey(), -65) } });
}

export const demoEnabled = __DEV__ || process.env.EXPO_PUBLIC_DEMO === '1';

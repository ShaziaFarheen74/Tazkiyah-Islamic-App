/* "Help me begin" — a local bank of gentle starting questions, grouped by how someone feels.
 *
 * Mirror, never judge: each question invites noticing, never grades, and assumes good faith.
 * No fatāwā (religious rulings), no Qur’an or ḥadīth text, no claims about reward or sin — those
 * belong with cited sources and scholars, not in a writing prompt. Arabic or Urdu words carry
 * their meaning in brackets.
 */

export type InnerState = {
  id: string;
  label: string;
  /** Plain-English meaning, shown under the label. */
  meaning: string;
  icon: string;
  prompts: string[];
};

export const INNER_STATES: InnerState[] = [
  {
    id: 'restless', label: 'Restless / distracted', icon: 'air',
    meaning: 'Your mind keeps jumping and it’s hard to settle.',
    prompts: [
      'What has been pulling at my attention today, and what might it be asking of me?',
      'If I could set one worry down for the next ten minutes, which would it be?',
      'When today did I feel most settled, even briefly? What was happening?',
      'What is one small thing I could finish tonight that would quiet my mind a little?',
    ],
  },
  {
    id: 'grateful', label: 'Grateful', icon: 'volunteer_activism',
    meaning: 'You notice good things and want to hold on to them.',
    prompts: [
      'What is one blessing from today I don’t want to forget?',
      'Who made today easier for me, and have I let them know?',
      'What do I have now that I once made duʿāʾ (personal prayer) for?',
      'Which ordinary moment today felt quietly special?',
    ],
  },
  {
    id: 'heavy', label: 'Heavy / overwhelmed', icon: 'cloud',
    meaning: 'There is a lot on your heart and it feels like too much.',
    prompts: [
      'What feels heaviest right now? I can name it without solving it.',
      'Which part of this is mine to carry, and which part can I put down for tonight?',
      'What is one kind thing I could do for myself before I sleep?',
      'Who could I share a little of this with, even just a few words?',
    ],
  },
  {
    id: 'impatient', label: 'Impatient / short-tempered', icon: 'hourglass_empty',
    meaning: 'Things or people have been getting under your skin.',
    prompts: [
      'What moment today tested my patience the most, and what was I feeling underneath?',
      'What did I need in that moment that I didn’t get?',
      'If I could replay one reaction from today, how would I gently do it differently?',
      'What might the other person have been carrying that I couldn’t see?',
    ],
  },
  {
    id: 'hopeful', label: 'Hopeful / starting fresh', icon: 'wb_twilight',
    meaning: 'You feel ready for a new beginning.',
    prompts: [
      'What am I hoping for, and what is one small first step towards it?',
      'What would I like to leave behind as I begin again?',
      'What intention would I like to carry into tomorrow, in shāʾ Allāh (if Allah wills)?',
      'What has already changed in me, even a little, that I can be thankful for?',
    ],
  },
  {
    id: 'disconnected', label: 'Disconnected', icon: 'cloud_off',
    meaning: 'You feel far — from Allah, from people, or from yourself.',
    prompts: [
      'When did I last feel close and at peace? What was different then?',
      'What has quietly come between me and the things that ground me?',
      'What is one small way I could reconnect tomorrow — a prayer, a call, a walk?',
      'What would help me feel a little closer to Allah again?',
    ],
  },
  {
    id: 'regretful', label: 'Regretful / remorseful', icon: 'undo',
    meaning: 'Something you did or said is weighing on you.',
    prompts: [
      'What happened, in plain words, without being harsh with myself?',
      'Is there anything I can still put right, even a little?',
      'What would I like to do differently next time this situation comes up?',
      'What would I say to a friend who felt what I feel right now?',
    ],
  },
  {
    id: 'unsure', label: 'Not sure what I feel', icon: 'help_outline',
    meaning: 'You want to write but don’t know where to start.',
    prompts: [
      'What is one moment from today that keeps coming back to me?',
      'What did I spend most of my energy on today?',
      'If today had a title, what would it be?',
      'What am I quietly hoping tomorrow will bring?',
    ],
  },
];

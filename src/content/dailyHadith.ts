/* The starter set for "today's ḥadīth" on Home: one a day, in turn.
 * Every English text is quoted word for word from the standard translation of the cited collection
 * (Muhsin Khan for al-Bukhārī, Siddiqui for Muslim, Darussalam for al-Tirmidhī); "…" marks a cut.
 * Muslim numbers follow Fuʾād ʿAbd al-Bāqī. Ḥadīth the admin posts from the app join this rotation
 * (see src/lib/postedContent.ts). */
import type { Reminder } from './types';
import { REM } from './library';

const P = 'The Prophet Muḥammad ﷺ';

export const STARTER_HADITH: Reminder[] = [
  ...REM,
  { text: '“The reward of deeds depends upon the intentions and every person will get the reward according to what he has intended.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 1' },
  { text: '“A Muslim is the one who avoids harming Muslims with his tongue and hands.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 10' },
  { text: '“None of you will have faith till he wishes for his (Muslim) brother what he likes for himself.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 13' },
  { text: '“The strong is not the one who overcomes the people by his strength, but the strong is the one who controls himself while in anger.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6114' },
  { text: '“Do not become angry and furious.”', who: `${P}, to a man who asked for advice`, src: 'Ṣaḥīḥ al-Bukhārī 6116' },
  { text: '“The best among you (Muslims) are those who learn the Qur’an and teach it.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 5027' },
  { text: '“There are two blessings that many people are deceived into losing: health and free time.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6412' },
  { text: '“Charity does not decrease wealth, no one forgives another except that Allah increases his honor, and no one humbles himself for the sake of Allah except that Allah raises his status.”', who: P, src: 'Ṣaḥīḥ Muslim 2588' },
  { text: '“Don’t consider anything insignificant out of good things even if it is that you meet your brother with a cheerful countenance.”', who: P, src: 'Ṣaḥīḥ Muslim 2626' },
  { text: '“The best among you are the best in character (having good manners).”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6035' },
  { text: '“The example of the one who celebrates the Praises of his Lord (Allah) in comparison to the one who does not celebrate the Praises of his Lord, is that of a living creature compared to a dead one.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6407' },
  { text: '“Be in this world as if you were a stranger or a traveler.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6416' },
  { text: '“He who alleviates the suffering of a brother out of the sufferings of the world, Allah would alleviate his suffering from the sufferings of the Day of Resurrection…”', who: P, src: 'Ṣaḥīḥ Muslim 2699' },
  { text: '“The similitude of believers in regard to mutual love, affection, fellow-feeling is that of one body; when any limb of it aches, the whole body aches, because of sleeplessness and fever.”', who: P, src: 'Ṣaḥīḥ Muslim 2586' },
  { text: '“When a man dies, his acts come to an end, but three, recurring charity, or knowledge (by which people) benefit, or a pious son, who prays for him (for the deceased).”', who: P, src: 'Ṣaḥīḥ Muslim 1631' },
  { text: '“Virtue is a kind disposition and vice is what rankles in your heart and that you disapprove that people should come to know of it.”', who: P, src: 'Ṣaḥīḥ Muslim 2553' },
  { text: '“Two words (sentences or utterances) that are very easy for the tongue to say, and very heavy in the balance (of reward), and most beloved to the Gracious Almighty (And they are): Subhan Allahi wa bi-hamdihi; Subhan Allahi-l-’Adhim.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6682' },
  { text: '“There is none amongst the Muslims who plants a tree or sows seeds, and then a bird, or a person or an animal eats from it, but is regarded as a charitable gift for him.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 2320' },
  { text: '“Save yourself from Hell-fire even by giving half a date-fruit in charity.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 1417' },
  { text: '“Kindness is not to be found in anything but that it adds to its beauty and it is not withdrawn from anything but it makes it defective.”', who: P, src: 'Ṣaḥīḥ Muslim 2594' },
  { text: '“Facilitate things to people (concerning religious matters), and do not make it hard for them and give them good tidings and do not make them run away (from Islam).”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 69' },
  { text: '“By Allah! I ask for forgiveness from Allah and turn to Him in repentance more than seventy times a day.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6307' },
  { text: '“Whoever says, ‘Subhan Allah wa bihamdihi,’ one hundred times a day, will be forgiven all his sins even if they were as much as the foam of the sea.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6405' },
  { text: '“A believer is like a brick for another believer, the one supporting the other.”', who: P, src: 'Ṣaḥīḥ Muslim 2585' },
  { text: '“Gabriel kept on recommending me about treating the neighbors in a kind and polite manner, so much so that I thought that he would order (me) to make them (my) heirs.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6015' },
  { text: '“Whoever loves that he be granted more wealth and that his lease of life be prolonged then he should keep good relations with his Kith and kin.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 5986' },
  { text: '“Wealth is not in having many possessions, but rather (true) wealth is feeling sufficiency in the soul.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6446' },
  { text: '“He is successful who has accepted Islam, who has been provided with sufficient for his want and been made contented by Allah with what He has given him.”', who: P, src: 'Ṣaḥīḥ Muslim 1054' },
  { text: '“If anyone of you looked at a person who was made superior to him in property and (in good) appearance, then he should also look at the one who is inferior to him.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6490' },
  { text: '“If Allah wants to do good to somebody, He afflicts him with trials.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 5645' },
  { text: '“Whoever can guarantee (the chastity of) what is between his two jaw-bones and what is between his two legs (i.e. his tongue and his private parts), I guarantee Paradise for him.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6474' },
  { text: '“There is (at times) some sort of shade upon my heart, and I seek forgiveness from Allah a hundred times a day.”', who: P, src: 'Ṣaḥīḥ Muslim 2702' },
  { text: '“Cleanliness is half of faith and al-Hamdu Lillah (all praise and gratitude is for Allah alone) fills the scale…”', who: P, src: 'Ṣaḥīḥ Muslim 223' },
  { text: '“Truthfulness leads to righteousness, and righteousness leads to Paradise.”', who: P, src: 'Ṣaḥīḥ al-Bukhārī 6094' },
  { text: '“Strange are the ways of a believer for there is good in every affair of his and this is not the case with anyone else except in the case of a believer…”', who: P, src: 'Ṣaḥīḥ Muslim 2999' },
  { text: '“Verily Allah does not look to your faces and your wealth but He looks to your heart and to your deeds.”', who: P, src: 'Ṣaḥīḥ Muslim 2564' },
  { text: '“The Religion is sincerity.” We said, “To whom?” He said “To Allah, to His Book, To His Messenger, and to the leaders of the Muslims and their masses.”', who: P, src: 'Ṣaḥīḥ Muslim 55' },
  { text: '“Say I affirm my faith in Allah and then remain steadfast to it.”', who: `${P}, to Sufyān ibn ʿAbdullāh al-Thaqafī`, src: 'Ṣaḥīḥ Muslim 38' },
  { text: '“Be mindful of Allah and He will protect you. Be mindful of Allah and you will find Him before you. When you ask, ask Allah, and when you seek aid, seek Allah’s aid.”', who: `${P}, to Ibn ʿAbbās`, src: 'Jāmiʿ al-Tirmidhī 2516 · graded ṣaḥīḥ (authentic)' },
  { text: '“Have Taqwa of Allah wherever you are, and follow an evil deed with a good one to wipe it out, and treat the people with good behavior.”', who: `${P}, to Abū Dharr`, src: 'Jāmiʿ al-Tirmidhī 1987 · graded ḥasan (good)' },
  { text: '“Indeed among the excellence of a person’s Islam is that he leaves what does not concern him.”', who: P, src: 'Jāmiʿ al-Tirmidhī 2317 · graded ṣaḥīḥ by al-Albānī' },
];

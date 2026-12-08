/* ur · scripture: Qur’an and ḥadīth in Urdu, cut word for word from published Urdu translations.
 * Never write, paraphrase or "improve" these by hand. Keys are the exact English shown in the app.
 * Sources: Qur’an — Maulana Muhammad Junagarhi; ḥadīth — the Urdu editions of al-Bukhārī, Muslim,
 * Abū Dāwūd, al-Tirmidhī, al-Nasāʾī and Ibn Mājah (hadith-api by fawazahmed0). Muslim numbers follow
 * Fuʾād ʿAbd al-Bāqī; "#n" is the sub-narration. Each value is an exact excerpt of the source named in
 * the comment above it (outer quote marks and a "…" that marks a cut aside; a value in several quoted
 * parts quotes each part exactly). Verified by the scripture verifier; see tests/i18n.test.ts. */
const d: Record<string, string> = {
  // src: abudawud 525
  "I bear witness that there is no god but Allah alone, without partner, and I bear witness that Muḥammad is His servant and Messenger.": "میں بھی اس بات کی گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود برحق نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں، اور میں بھی گواہی دیتا ہوں کہ محمد صلی اللہ علیہ وسلم اس کے بندے اور رسول ہیں",
  // src: bukhari 6403
  "There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over all things.": "اللہ کے سوا کوئی معبود نہیں، تنہا ہے اس کا کوئی شریک نہیں، اسی کے لیے بادشاہی ہے اور اسی کے لیے تعریفیں ہیں اور وہ ہر چیز پر قدرت رکھنے والا ہے۔",
  // src: bukhari 6306
  "O Allah, You are my Lord; there is no god but You. You created me and I am Your servant. I hold to Your covenant and promise as far as I am able. I seek refuge in You from the evil of what I have done. I acknowledge Your favour upon me and I acknowledge my sin, so forgive me — for no one forgives sins except You.": "اے اللہ! تو میرا رب ہے، تیرے سوا کوئی معبود نہیں۔ تو نے ہی مجھے پیدا کیا اور میں تیرا ہی بندہ ہوں میں اپنی طاقت کے مطابق تجھ سے کئے ہوئے عہد اور وعدہ پر قائم ہوں۔ ان بری حرکتوں کے عذاب سے جو میں نے کی ہیں تیری پناہ مانگتا ہوں مجھ پر نعمتیں تیری ہیں اس کا اقرار کرتا ہوں۔ میری مغفرت کر دے کہ تیرے سوا اور کوئی بھی گناہ نہیں معاف کرتا۔",
  // src: tirmidhi 3577
  "I seek the forgiveness of Allah — there is no god but He, the Ever-Living, the Sustainer of all — and I turn to Him in repentance.": "میں مغفرت مانگتا ہوں اس بزرگ و برتر اللہ سے جس کے سوا کوئی معبود برحق نہیں ہے، جو زندہ ہے اور ہر چیز کا نگہبان ہے اور میں اسی کی طرف رجوع کرتا ہوں",
  // src: bukhari 6307
  "I seek Allah’s forgiveness and I turn to Him in repentance.": "اللہ سے استغفار اور اس سے توبہ کرتا ہوں",
  // src: abudawud 1516
  "My Lord, forgive me and accept my repentance; You are the Ever-Relenting, the Most Merciful.": "اے میرے رب! مجھے بخش دے، میری توبہ قبول کر، تو ہی توبہ قبول کرنے والا اور رحم فرمانے والا ہے",
  // src: ibnmajah 3850
  "O Allah, You are Pardoning and You love to pardon, so pardon me.": "اے اللہ تو معاف کرنے والا ہے اور معافی و درگزر کو پسند کرتا ہے تو تو مجھ کو معاف فرما دے",
  // src: muslim 483
  "O Allah, forgive me all my sins — the small and the great, the first and the last, the open and the secret.": "اللہ! میرے سارے گناہ بخش دے ، چھوٹے بھی اور بڑے بھی ، پہلے بھی اور پچھلے بھی ، کھلے بھی اور چھپے بھی",
  // src: bukhari 834
  "O Allah, I have wronged myself greatly, and no one forgives sins except You. So grant me forgiveness from You and have mercy on me; You are the Forgiving, the Merciful.": "اے اللہ! میں نے اپنی جان پر ( گناہ کر کے ) بہت زیادہ ظلم کیا پس گناہوں کو تیرے سوا کوئی دوسرا معاف کرنے والا نہیں۔ مجھے اپنے پاس سے بھرپور مغفرت عطا فرما اور مجھ پر رحم کر کہ مغفرت کرنے والا اور رحم کرنے والا بیشک وشبہ تو ہی ہے۔",
  // src: tirmidhi 3433
  "Glory be to You, O Allah, and praise. I bear witness that there is no god but You. I seek Your forgiveness and turn to You in repentance.": "پاک ہے تو اے اللہ! اور سب تعریف تیرے لیے ہے، میں گواہی دیتا ہوں کہ تیرے سوا کوئی معبود برحق نہیں، میں تجھ سے مغفرت چاہتا ہوں اور تیری طرف رجوع کرتا ہوں",
  // src: bukhari 6398
  "My Lord, forgive my mistakes, my ignorance and my excess in all my affairs, and what You know better than I. O Allah, forgive my errors, what I did deliberately, out of ignorance and in jest — all of that is in me. O Allah, forgive what I have done before and what I may do after, what I hid and what I made public. You are the One who brings forward and the One who holds back, and You have power over all things.": "میرے رب! میری خطا، میری نادانی اور تمام معاملات میں میرے حد سے تجاوز کرنے میں میری مغفرت فرما اور وہ گناہ بھی جن کو تو مجھ سے زیادہ جاننے والا ہے۔ اے اللہ! میری مغفرت کر، میری خطاؤں میں، میرے بالا ارادہ اور بلا ارادہ کاموں میں اور میرے ہنسی مزاح کے کاموں میں اور یہ سب میری ہی طرف سے ہیں۔ اے اللہ! میری مغفرت کر ان کاموں میں جو میں کر چکا ہوں اور انہیں جو کروں گا اور جنہیں میں نے چھپایا اور جنہیں میں نے ظاہر کیا ہے، تو سب سے پہلے ہے اور تو ہی سب سے بعد میں ہے اور تو ہر چیز پر قدرت رکھنے والا ہے۔",
  // src: quran 3:16
  "“Our Lord, indeed we have believed, so forgive us our sins and protect us from the punishment of the Fire.”": "”اے ہمارے رب! ہم ایمان ﻻ چکے اس لئے ہمارے گناه معاف فرما اور ہمیں آگ کے عذاب سے بچا“",
  // src: quran 7:23
  "“Our Lord, we have wronged ourselves, and if You do not forgive us and have mercy upon us, we will surely be among the losers.”": "”اے ہمارے رب! ہم نے اپنا بڑا نقصان کیا اور اگر تو ہماری مغفرت نہ کرے گا اور ہم پر رحم نہ کرے گا تو واقعی ہم نقصان پانے والوں میں سے ہوجائیں گے“",
  // src: quran 71:28
  "“My Lord, forgive me and my parents and whoever enters my house a believer, and the believing men and believing women.”": "”اے میرے پروردگار! تو مجھے اور میرے ماں باپ اور جو بھی ایمان کی حالت میں میرے گھر میں آئے اور تمام مومن مردوں اور عورتوں کو بخش دے“",
  // src: quran 28:16
  "“My Lord, indeed I have wronged myself, so forgive me” — and He forgave him.": "اے پروردگار! میں نے خود اپنے اوپر ﻇلم کیا، تو مجھے معاف فرما دے، اللہ تعالیٰ نے اسے بخش دیا",
  // src: quran 23:118
  "“My Lord, forgive and have mercy, and You are the best of the merciful.”": "”اے میرے رب! تو بخش اور رحم کر اور تو سب مہربانوں سے بہتر مہربانی کرنے واﻻ ہے“",
  // src: quran 2:286
  "“Our Lord, do not impose blame upon us if we have forgotten or erred. Our Lord, and lay not upon us a burden like that which You laid upon those before us. Our Lord, and burden us not with that which we have no ability to bear. And pardon us; and forgive us; and have mercy upon us. You are our protector, so give us victory over the disbelieving people.”": "”اے ہمارے رب! اگر ہم بھول گئے ہوں یا خطا کی ہو تو ہمیں نہ پکڑنا، اے ہمارے رب! ہم پر وه بوجھ نہ ڈال جو ہم سے پہلے لوگوں پر ڈاﻻ تھا، اے ہمارے رب! ہم پر وه بوجھ نہ ڈال جس کی ہمیں طاقت نہ ہو اور ہم سے درگزر فرما! اور ہمیں بخش دے اور ہم پر رحم کر! تو ہی ہمارا مالک ہے، ہمیں کافروں کی قوم پر غلبہ عطا فرما“",
  // src: quran 59:10
  "“Our Lord, forgive us and our brothers who preceded us in faith and put not in our hearts any resentment toward those who have believed. Our Lord, indeed You are Kind and Merciful.”": "”اے ہمارے پروردگار ہمیں بخش دے اور ہمارے ان بھائیوں کو بھی جو ہم سے پہلے ایمان ﻻچکے ہیں اور ایمان داروں کی طرف سے ہمارے دل میں کینہ (اور دشمنی) نہ ڈال، اے ہمارے رب بیشک تو شفقت ومہربانی کرنے واﻻ ہے“",
  // src: quran 14:41
  "“Our Lord, forgive me and my parents and the believers the Day the account is established.”": "”اے ہمارے پروردگار! مجھے بخش دے اور میرے ماں باپ کو بھی بخش اور دیگر مومنوں کو بھی بخش جس دن حساب ہونے لگے“",
  // src: muslim 2722
  "O Allah, give my soul its taqwā (God-consciousness) and purify it — You are the best to purify it; You are its Guardian and its Master. O Allah, I seek refuge in You from knowledge that does not benefit, from a heart that is not humble, from a soul that is never satisfied, and from a supplication that is not answered.": "اے اللہ! میرے دل کو تقویٰ دے ، اس کو پاکیزہ کر دے ، تو ہی اس ( دل ) کو سب سے بہتر پاک کرنے والا ہے ، تو ہی اس کا رکھوالا اور اس کا مددگار ہے ۔ اے اللہ! میں تجھ سے ایسے علم سے تیری پناہ مانگتا ہوں جو کوئی فائدہ نہ دے اور ایسے دل سے جو ( تیرے آگے ) جھک کر مطمئن نہ ہوتا ہو اور ایسے من سے جو سیر نہ ہو اور ایسی دعا سے جسے شرف قبولیت نصیب نہ ہو",
  // src: tirmidhi 2140
  "O Turner of hearts, keep my heart firm upon Your religion.": "اے دلوں کے الٹنے پلٹنے والے میرے دل کو اپنے دین پر ثابت رکھ",
  // src: tirmidhi 2140
  "“O Turner of hearts, keep my heart firm upon Your religion.”": "”اے دلوں کے الٹنے پلٹنے والے میرے دل کو اپنے دین پر ثابت رکھ“",
  // src: muslim 2654
  "O Allah, Turner of hearts, turn our hearts to Your obedience.": "اے اللہ! اے دلوں کو پھیرنے والے! ہمارے دلوں کو اپنی اطاعت پر پھیر دے",
  // src: tirmidhi 3591
  "O Allah, I seek refuge in You from blameworthy character, deeds and desires.": "اے اللہ! میں تجھ سے بری عادتوں، برے کاموں اور بری خواہشوں سے پناہ مانگتا ہوں",
  // src: muslim 2721
  "O Allah, I ask You for guidance, piety, chastity and self-sufficiency.": "اے اللہ! میں تجھ سے ہدایت ، تقویٰ ، پاک دامنی ، اور ( دل کا ) غنا مانگتا ہوں",
  // src: abudawud 1522
  "O Allah, help me to remember You, to thank You, and to worship You well.": "اے اللہ! اپنے ذکر، شکر اور اپنی بہترین عبادت کے سلسلہ میں میری مدد فرما",
  // src: muslim 2720
  "O Allah, set right for me my religion, which is the safeguard of my affairs; set right for me my worldly life, in which is my livelihood; set right for me my Hereafter, to which is my return. Make life an increase for me in every good, and make death a rest for me from every evil.": "اے اللہ! میرے دین کو درست کر دے ، جو میرے ( دین و دنیا کے ) ہر کام کے تحفظ کا ذریعہ ہے اور میری دنیا کو درست کر دے جس میں میری گزران ہے اور میری آخرت کو درست کر دے جس میں میرا ( اپنی منزل کی طرف ) لوٹنا ہے اور میری زندگی کو میرے لیے ہر بھلائی میں اضافے کا سبب بنا دے اور میری وفات کو میرے لیے ہر شر سے راحت بنا دے",
  // src: quran 3:8
  "“Our Lord, let not our hearts deviate after You have guided us and grant us from Yourself mercy. Indeed, You are the Bestower.”": "”اے ہمارے رب! ہمیں ہدایت دینے کے بعد ہمارے دل ٹیڑھے نہ کردے اور ہمیں اپنے پاس سے رحمت عطا فرما، یقیناً تو ہی بہت بڑی عطا دینے واﻻ ہے“",
  // src: quran 20:114
  "“My Lord, increase me in knowledge.”": "”پروردگار! میرا علم بڑھا“",
  // src: quran 28:24
  "“My Lord, indeed I am, for whatever good You would send down to me, in need.”": "”اے پروردگار! تو جو کچھ بھلائی میری طرف اتارے میں اس کا محتاج ہوں“",
  // src: ibnmajah 925
  "O Allah, I ask You for beneficial knowledge, good and pure provision, and deeds that are accepted.": "اے اللہ! میں تجھ سے نفع بخش علم، پاکیزہ روزی اور مقبول عمل کا سوال کرتا ہوں",
  // src: abudawud 5090
  "O Allah, grant me well-being in my body. O Allah, grant me well-being in my hearing. O Allah, grant me well-being in my sight. There is no god but You.": "اے اللہ! تو میرے جسم کو عافیت نصیب کر، اے اللہ! تو میرے کان کو عافیت عطا کر، اے اللہ! تو میری نگاہ کو عافیت سے نواز دے، تیرے سوا کوئی معبود برحق نہیں",
  // src: ibnmajah 3871
  "O Allah, I ask You for pardon and well-being in this world and the Hereafter. O Allah, I ask You for pardon and well-being in my religion and my worldly life, my family and my wealth. O Allah, cover my faults and calm my fears, and guard me from in front of me and behind me, from my right and my left, and from above me; and I seek refuge in You from being taken unawares from beneath me.": "اے اللہ! میں تجھ سے دنیا اور آخرت میں عفو اور عافیت کا طالب ہوں، اے اللہ! میں تجھ سے اپنے دین و دنیا اور اپنے اہل و مال میں معافی اور عافیت کا طالب ہوں، اے اللہ! میرے عیوب چھپا دے، میرے دل کو مامون کر دے، اور میرے آگے پیچھے، دائیں بائیں، اور اوپر سے میری حفاظت فرما، اور میں تیری پناہ چاہتا ہوں نیچے سے ہلاک کئے جانے سے",
  // src: tirmidhi 3563
  "O Allah, suffice me with what You have made lawful instead of what You have forbidden, and make me independent, by Your bounty, of all besides You.": "اے اللہ! تو ہمیں حلال دے کر حرام سے کفایت کر دے، اور اپنے فضل ( رزق، مال و دولت ) سے نواز کر اپنے سوا کسی اور سے مانگنے سے بے نیاز کر دے",
  // src: quran 2:201
  "“Our Lord, give us in this world [that which is] good and in the Hereafter [that which is] good and protect us from the punishment of the Fire.”": "”اے ہمارے رب! ہمیں دنیا میں نیکی دے اور آخرت میں بھی بھلائی عطا فرما اور ہمیں عذاب جہنم سے نجات دے“",
  // src: bukhari 5675
  "Remove the harm, Lord of mankind, and heal — You are the Healer; there is no healing except Your healing — a healing that leaves no illness behind.": "اے پروردگار لوگوں کے! بیماری دور کر دے، اے انسانوں کے پالنے والے! شفاء عطا فرما، تو ہی شفاء دینے والا ہے۔ تیری شفاء کے سوا اور کوئی شفاء نہیں، ایسی شفاء دے جس میں مرض بالکل باقی نہ رہے۔",
  // src: abudawud 3106
  "I ask Allah the Magnificent, Lord of the Magnificent Throne, to heal you.": "میں عظمت والے اللہ جو عرش عظیم کا مالک ہے سے دعا کرتا ہوں کہ وہ تم کو شفاء دے",
  // src: muslim 2202
  "In the name of Allah (three times). I seek refuge in Allah and His power from the evil of what I feel and what I fear (seven times).": "میں اللہ تعالیٰ کی پناہ مانگتا ہوں اس چیز کی برائی سے جس کو پاتا ہوں اور جس سے ڈرتا ہوں",
  // src: quran 21:83
  "“Indeed, adversity has touched me, and You are the Most Merciful of the merciful.”": "”مجھے یہ بیماری لگ گئی ہے اور تو رحم کرنے والوں سے زیاده رحم کرنے واﻻ ہے“",
  // src: quran 25:74
  "“Our Lord, grant us from among our wives and offspring comfort to our eyes and make us an example for the righteous.”": "”اے ہمارے پروردگار! تو ہمیں ہماری بیویوں اور اوﻻد سے آنکھوں کی ٹھنڈک عطا فرما اور ہمیں پرہیزگاروں کا پیشوا بنا“",
  // src: quran 14:40
  "“My Lord, make me an establisher of prayer, and [many] from my descendants. Our Lord, and accept my supplication.”": "”اے میرے پالنے والے! مجھے نماز کا پابند رکھ اور میری اوﻻد سے بھی، اے ہمارے رب میری دعا قبول فرما“",
  // src: quran 17:24
  "“My Lord, have mercy upon them as they brought me up [when I was] small.”": "”اے میرے پروردگار! ان پر ویسا ہی رحم کر جیسا انہوں نے میرے بچپن میں میری پرورش کی ہے“",
  // src: quran 27:19
  "“My Lord, enable me to be grateful for Your favour which You have bestowed upon me and upon my parents and to do righteousness of which You approve. And admit me by Your mercy into [the ranks of] Your righteous servants.”": "”اے پروردگار! تو مجھے توفیق دے کہ میں تیری ان نعمتوں کا شکر بجا ﻻؤں جو تو نے مجھ پر انعام کی ہیں اور میرے ماں باپ پر اور میں ایسے نیک اعمال کرتا رہوں جن سے تو خوش رہے مجھے اپنی رحمت سے نیک بندوں میں شامل کر لے“",
  // src: bukhari 6369
  "O Allah, I seek refuge in You from worry and grief, from incapacity and laziness, from cowardice and miserliness, from the burden of debt and from being overpowered by others.": "اے اللہ! میں تیری پناہ مانگتا ہوں غم و الم سے، عاجزی سے، سستی سے، بزدلی سے، بخل، قرض چڑھ جانے اور لوگوں کے غلبہ سے۔",
  // src: quran 21:87
  "“There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.”": "”تیرے سوا کوئی معبود نہیں تو پاک ہے، بیشک میں ﻇالموں میں ہو گیا“",
  // src: quran 3:173
  "“Sufficient for us is Allah, and [He is] the best Disposer of affairs.”": "”ہمیں اللہ کافی ہے اور وه بہت اچھا کارساز ہے“",
  // src: bukhari 6346
  "There is no god but Allah, the Magnificent, the Forbearing. There is no god but Allah, Lord of the Magnificent Throne. There is no god but Allah, Lord of the heavens, Lord of the earth, and Lord of the Noble Throne.": "اللہ صاحب عظمت اور بردبار کے سوا کوئی معبود نہیں، اللہ کے سوا کوئی معبود نہیں جو عرش عظیم کا رب ہے، اللہ کے سوا کوئی معبود نہیں جو آسمانوں اور زمینوں کا رب ہے اور عرش عظیم کا رب ہے۔",
  // src: abudawud 5090
  "O Allah, it is Your mercy that I hope for, so do not leave me to myself even for the blink of an eye, and set right all my affairs. There is no god but You.": "اے اللہ! میں تیری ہی رحمت چاہتا ہوں، تو مجھے ایک لمحہ بھی نظر انداز نہ کر، اور میرے تمام کام درست فرما دے، تیرے سوا کوئی معبود برحق نہیں ہے",
  // src: muslim 918
  "Indeed we belong to Allah and to Him we will return. O Allah, reward me in my affliction and replace it for me with something better.": "یقینا ہم اللہ کے ہیں اور اسی کی طرف لوٹنے والے ہیں ، اے اللہ!مجھے میری مصیبت پر اجر دے اور مجھے ( اس کا ) اس سے بہتر بدل عطا فرما",
  // src: quran 20:25-28
  "“My Lord, expand for me my breast, and ease for me my task, and untie the knot from my tongue, that they may understand my speech.”": "”اے میرے پروردگار! میرا سینہ میرے لئے کھول دے اور میرے کام کو مجھ پر آسان کر دے اور میری زبان کی گره بھی کھول دے تاکہ لوگ میری بات اچھی طرح سمجھ سکیں“",
  // src: quran 2:250
  "“Our Lord, pour upon us patience and plant firmly our feet and give us victory over the disbelieving people.”": "”اے پروردگار ہمیں صبر دے، ﺛابت قدمی دے اور قوم کفار پر ہماری مدد فرما“",
  // src: quran 12:86
  "“I only complain of my suffering and my grief to Allah.”": "”میں تو اپنی پریشانیوں اور رنج کی فریاد اللہ ہی سے کر رہا ہوں“",
  // src: quran 18:10
  "“Our Lord, grant us from Yourself mercy and prepare for us from our affair right guidance.”": "”اے ہمارے پروردگار! ہمیں اپنے پاس سے رحمت عطا فرما اور ہمارے کام میں ہمارے لئے راه یابی کو آسان کردے“",
  // src: bukhari 3370
  "O Allah, send prayers upon Muḥammad and upon the family of Muḥammad, as You sent prayers upon Ibrāhīm and the family of Ibrāhīm; You are Praiseworthy, Glorious. O Allah, send blessings upon Muḥammad and the family of Muḥammad, as You sent blessings upon Ibrāhīm and the family of Ibrāhīm; You are Praiseworthy, Glorious.": "اے اللہ! اپنی رحمت نازل فرما محمد صلی اللہ علیہ وسلم پر اور آل محمد صلی اللہ علیہ وسلم پر جیسا کہ تو نے اپنی رحمت نازل فرمائی ابراہیم پر اور آل ابراہیم علیہ السلام پر۔ بیشک تو بڑی خوبیوں والا اور بزرگی والا ہے۔ اے اللہ! برکت نازل فرما محمد پر اور آل محمد پر جیسا کہ تو نے برکت نازل فرمائی ابراہیم پر اور آل ابراہیم پر۔ بیشک تو بڑی خوبیوں والا اور بڑی عظمت والا ہے۔",
  // src: nasai 1292
  "O Allah, send prayers upon Muḥammad and upon the family of Muḥammad.": "اے اللہ! صلاۃ ( درود و رحمت ) بھیج محمد پر اور آل محمد پر",
  // src: bukhari 3369
  "O Allah, send prayers upon Muḥammad, his wives and his descendants, as You sent prayers upon the family of Ibrāhīm; and send blessings upon Muḥammad, his wives and his descendants, as You sent blessings upon the family of Ibrāhīm. You are Praiseworthy, Glorious.": "اے اللہ! رحمت نازل فرما محمد پر اور ان کی بیویوں پر اور ان کی اولاد پر جیسا کہ تو نے رحمت نازل فرمائی ابراہیم پر اور اپنی برکت نازل فرما محمد پر اور ان کی بیویوں اور اولاد پر جیسا کہ تو نے برکت نازل فرمائی آل ابراہیم پر۔ بیشک تو انتہائی خوبیوں والا اور عظمت والا ہے۔",
  // src: bukhari 6358
  "O Allah, send prayers upon Muḥammad, Your servant and Messenger, as You sent prayers upon Ibrāhīm; and send blessings upon Muḥammad and the family of Muḥammad, as You sent blessings upon Ibrāhīm and the family of Ibrāhīm.": "اے اللہ! اپنی رحمت نازل کر محمد ( صلی اللہ علیہ وسلم ) پر جو تیرے بندے ہیں اور تیرے رسول ہیں جس طرح تو نے رحمت نازل کی ابراہیم پر اور برکت بھیج محمد ( صلی اللہ علیہ وسلم ) پر اور ان کی آل پر جس طرح برکت بھیجی تو نے ابراہم پر اور آل ابراہیم پر۔",
  // src: muslim 405
  "O Allah, send prayers upon Muḥammad and upon the family of Muḥammad, as You sent prayers upon the family of Ibrāhīm; and send blessings upon Muḥammad and upon the family of Muḥammad, as You sent blessings upon the family of Ibrāhīm among all the worlds. You are Praiseworthy, Glorious.": "اے اللہ! رحمت فرما محمد اور محمد کی آل پر ، جیسے تو نے رحمت فرمائی ابراہیم کی آل پر اور برکت نازل فرما محمد اور محمد کی آل پر ، جیسے تو نے سب جہانوں میں برکت نازل فرمائی ابراہیم کی آل پر ، بلاشبہ تو سزا وار حمد ہے ، عظمتوں والا ہے",
  // src: muslim 406
  "O Allah, send prayers upon Muḥammad and upon the family of Muḥammad, as You sent prayers upon the family of Ibrāhīm; You are Praiseworthy, Glorious. O Allah, send blessings upon Muḥammad and upon the family of Muḥammad, as You sent blessings upon the family of Ibrāhīm; You are Praiseworthy, Glorious.": "اے اللہ! محمد اور محمد کی آل پر رحمت فرما ، جیسے تو نے ابراہیم کی آل پر رحمت فرمائی ، بلاشبہ تو سزاوار حمد ، عظمتوں والا ہے ۔ اے اللہ! محمد پر اور محمد کی آل پر برکت نازل فرما ، جیسے تو نے ابراہیم کی آل پر برکت نازل فرمائی ، بلاشبہ تو سزاوار حمد ہے ، عظمتوں والا ہے",
  // src: nasai 1286
  "O Allah, send prayers upon Muḥammad, as You sent prayers upon the family of Ibrāhīm. O Allah, send blessings upon Muḥammad, as You sent blessings upon the family of Ibrāhīm.": "اے اللہ! محمد پر تو اسی طرح صلاۃ ( درود ) و رحمت بھیج جس طرح تو نے آل ابراہیم پر بھیجا ہے، اے اللہ! محمد پر تو اسی طرح برکتیں نازل فرما جس طرح تو نے آل ابراہیم پر برکتیں نازل فرمائی ہیں",
  // src: abudawud 981
  "O Allah, send prayers upon Muḥammad, the unlettered Prophet, and upon the family of Muḥammad.": "اے اللہ! نبی امی محمد اور آپ کی آل پر اپنی رحمت نازل فرما",
  // src: ibnmajah 906
  "O Allah, grant Your prayers, Your mercy and Your blessings to the master of the Messengers, the leader of the God-fearing and the Seal of the Prophets, Muḥammad, Your servant and Messenger — the leader of good, the guide to good and the Messenger of mercy. O Allah, raise him to a praised station that the first and the last will long for. O Allah, send prayers upon Muḥammad and upon the family of Muḥammad, as You sent prayers upon Ibrāhīm and the family of Ibrāhīm; You are Praiseworthy, Glorious. O Allah, send blessings upon Muḥammad and upon the family of Muḥammad, as You sent blessings upon Ibrāhīm and the family of Ibrāhīm; You are Praiseworthy, Glorious.": "اے اللہ! اپنی عنایتیں، رحمتیں اور برکتیں رسولوں کے سردار، متقیوں کے امام خاتم النبیین محمد ( صلی اللہ علیہ وسلم ) پر نازل فرما، جو کہ تیرے بندے اور رسول ہیں، خیر کے امام و قائد اور رسول رحمت ہیں، اے اللہ! ان کو مقام محمود پر فائز فرما، جس پہ اولین و آخرین رشک کریں گے، اے اللہ! محمد صلی اللہ علیہ وسلم اور آل محمد پر اپنی رحمت نازل فرما جیسا کہ تو نے ابراہیم ( علیہ السلام ) اور آل ابراہیم پہ اپنی رحمت نازل فرمائی ہے، بیشک تو تعریف اور بزرگی والا ہے، اے اللہ! تو محمد صلی اللہ علیہ وسلم اور آل محمد پہ برکت نازل فرما جیسا کہ تو نے ابراہیم ( علیہ السلام ) اور آل ابراہیم پہ نازل فرمائی ہے، بیشک تو تعریف والا اور بزرگی والا ہے",
  // src: quran 33:56
  "“Indeed, Allah confers blessing upon the Prophet, and His angels [ask Him to do so]. O you who have believed, ask [Allah to confer] blessing upon him and ask [Allah to grant him] peace.”": "”اللہ تعالیٰ اور اس کے فرشتے اس نبی پر رحمت بھیجتے ہیں۔ اے ایمان والو! تم (بھی) ان پر درود بھیجو اور خوب سلام (بھی) بھیجتے رہا کرو“",
  // src: tirmidhi 3388
  "In the name of Allah, with whose name nothing on earth or in the heavens can cause harm, and He is the All-Hearing, the All-Knowing.": "میں اس اللہ کے نام کے ذریعہ سے پناہ مانگتا ہوں جس کے نام کی برکت سے زمین و آسمان کی کوئی چیز نقصان نہیں پہنچا سکتی، اور وہ سننے والا جاننے والا ہے",
  // src: muslim 2709
  "I seek refuge in the perfect words of Allah from the evil of what He has created.": "میں ہر اس چیز کے شر سے جو اللہ نے پیدا کی ، اس نے مکمل ترین کلمات کی پناہ میں آتا ہوں",
  // src: abudawud 1529
  "I am pleased with Allah as my Lord, with Islam as my religion, and with Muḥammad as my Messenger.": "میں اللہ کے رب ہونے، اسلام کے دین ہونے اور محمد صلی اللہ علیہ وسلم کے رسول ہونے پر راضی ہوا",
  // src: quran 9:129
  "“Sufficient for me is Allah; there is no deity except Him. On Him I have relied, and He is the Lord of the Great Throne.”": "”میرے لیے اللہ کافی ہے، اس کے سوا کوئی معبود نہیں۔ میں نے اسی پر بھروسہ کیا اور وه بڑے عرش کا مالک ہے“",
  // src: abudawud 5073
  "O Allah, whatever blessing has come to me this morning is from You alone, without partner, so Yours is all praise and Yours is all thanks.": "اے اللہ! صبح کو جو نعمتیں میرے پاس ہیں وہ تیری ہی دی ہوئی ہیں، تو اکیلا ہے۔ تیرا کوئی شریک نہیں ہے، تو ہی ہر طرح کی تعریف کا مستحق ہے، اور میں تیرا ہی شکر گزار ہوں",
  // src: abudawud 1555
  "O Allah, I seek refuge in You from worry and grief; I seek refuge in You from incapacity and laziness; I seek refuge in You from cowardice and miserliness; and I seek refuge in You from being overcome by debt and overpowered by others.": "اے اللہ! میں غم اور حزن سے تیری پناہ مانگتا ہوں، عاجزی و سستی سے تیری پناہ مانگتا ہوں، بزدلی اور کنجوسی سے تیری پناہ مانگتا ہوں اور قرض کے غلبہ اور لوگوں کے تسلط سے تیری پناہ مانگتا ہوں",
  // src: abudawud 5075
  "Glory and praise be to Allah. There is no strength except through Allah. What Allah wills happens, and what He does not will does not happen. I know that Allah has power over all things, and that Allah encompasses all things in knowledge.": "میں اللہ کی پاکی بیان کرتا، اور اس کی تعریف کرتا ہوں، کسی میں طاقت نہیں سوائے اللہ کے، جو اللہ چاہے گا وہی ہو گا، اور جو وہ نہیں چاہے وہ نہیں ہو گا، میں جانتا ہوں کہ اللہ ہر چیز پر قادر ہے، اور اللہ اپنے علم سے ہر چیز کو محیط ہے",
  // src: quran 59:22-24
  "“He is Allah, other than whom there is no deity, Knower of the unseen and the witnessed. He is the Entirely Merciful, the Especially Merciful.” “He is Allah, other than whom there is no deity, the Sovereign, the Pure, the Perfection, the Bestower of Faith, the Overseer, the Exalted in Might, the Compeller, the Superior. Exalted is Allah above whatever they associate with Him.” “He is Allah, the Creator, the Inventor, the Fashioner; to Him belong the best names. Whatever is in the heavens and earth is exalting Him. And He is the Exalted in Might, the Wise.”": "”وہی اللہ ہے جس کے سوا کوئی معبود نہیں، چھپے کھلے کا جاننے واﻻ مہربان اور رحم کرنے واﻻ“ ”وہی اللہ ہے جس کے سوا کوئی معبود نہیں، بادشاه، نہایت پاک، سب عیبوں سے صاف، امن دینے واﻻ، نگہبان، غالب زورآور، اور بڑائی واﻻ، پاک ہے اللہ ان چیزوں سے جنہیں یہ اس کا شریک بناتے ہیں“ ”وہی اللہ ہے پیدا کرنے واﻻ وجود بخشنے واﻻ، صورت بنانے واﻻ، اسی کے لیے (نہایت) اچھے نام ہیں، ہر چیز خواه وه آسمانوں میں ہو خواه زمین میں ہو اس کی پاکی بیان کرتی ہے، اور وہی غالب حکمت واﻻ ہے“",
  // src: abudawud 5069
  "O Allah, I have entered the morning (evening) calling You to witness, and calling the bearers of Your Throne, Your angels and all Your creation to witness, that You are Allah — there is no god but You — and that Muḥammad is Your servant and Messenger.": "اے اللہ! میں نے صبح کی، میں تجھے اور تیرے عرش کے اٹھانے والوں کو تیرے فرشتوں کو اور تیری ساری مخلوقات کو گواہ بناتا ہوں کہ: تو ہی اللہ ہے، تیرے سوا کوئی معبود برحق نہیں ہے، محمد صلی اللہ علیہ وسلم تیرے بندے اور رسول ہیں",
  // src: abudawud 5079
  "O Allah, protect me from the Fire.": "اے اللہ مجھے جہنم سے بچا لے",
  // src: quran 30:17-19
  "“So exalted is Allah when you reach the evening and when you reach the morning.” “And to Him is [due all] praise throughout the heavens and the earth. And [exalted is He] at night and when you are at noon.” “He brings the living out of the dead and brings the dead out of the living and brings to life the earth after its lifelessness. And thus will you be brought out.”": "”پس اللہ تعالیٰ کی تسبیح پڑھا کرو جب کہ تم شام کرو اور جب صبح کرو“ ”تمام تعریفوں کے ﻻئق آسمان وزمین میں صرف وہی ہے تیسرے پہر کو اور ﻇہر کے وقت بھی (اس کی پاکیزگی بیان کرو)“ ”(وہی) زنده کو مرده سے اور مرده کو زنده سے نکالتا ہے۔ اور وہی زمین کو اس کی موت کے بعد زنده کرتا ہے اسی طرح تم (بھی) نکالے جاؤ گے“",
  // src: quran 2:255 + quran 40:1-3
  "“Allah - there is no deity except Him, the Ever-Living, the Sustainer of [all] existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that can intercede with Him except by His permission? He knows what is [presently] before them and what will be after them, and they encompass not a thing of His knowledge except for what He wills. His Kursi extends over the heavens and the earth, and their preservation tires Him not. And He is the Most High, the Most Great.” “Ha, Meem.” “The revelation of the Book is from Allah, the Exalted in Might, the Knowing.” “The forgiver of sin, acceptor of repentance, severe in punishment, owner of abundance. There is no deity except Him; to Him is the destination.”": "”اللہ تعالیٰ ہی معبود برحق ہے جس کے سوا کوئی معبود نہیں جو زنده اور سب کا تھامنے واﻻ ہے، جسے نہ اونگھ آئے نہ نیند، اس کی ملکیت میں زمین اور آسمانوں کی تمام چیزیں ہیں۔ کون ہے جو اس کی اجازت کے بغیر اس کے سامنے شفاعت کرسکے، وه جانتا ہے جو ان کے سامنے ہے اور جو ان کے پیچھے ہے اور وه اس کے علم میں سے کسی چیز کا احاطہ نہیں کرسکتے مگر جتنا وه چاہے، اس کی کرسی کی وسعت نے زمین و آسمان کو گھیر رکھا ہے اور اللہ تعالیٰ ان کی حفاﻇت سے نہ تھکتا اور نہ اکتاتا ہے، وه تو بہت بلند اور بہت بڑا ہے“ ”حٰم“ ”اس کتاب کا نازل فرمانا اس اللہ کی طرف سے ہے جو غالب اور دانا ہے“ ”گناه کا بخشنے واﻻ اور توبہ کا قبول فرمانے واﻻ سخت عذاب واﻻ انعام و قدرت واﻻ، جس کے سوا کوئی معبود نہیں۔ اسی کی طرف واپس لوٹنا ہے“",
  // src: muslim 47
  "“Whoever believes in Allah and the Last Day, let him speak good or remain silent.”": "”جو کوئی اللہ اور آخرت کے دن پر ایمان رکھتا ہے ، وہ خیر کی بات کہے یا خاموش رہے“",
  // src: muslim 783
  "“The most beloved of deeds to Allah are those done consistently, even if they are small.”": "”اللہ تعا لیٰ کے ہاں محبوب ترین کا م وہ ہے جس پر ہمیشہ عمل کیا جا ئے اگرچہ وہ قلیل ہو“",
  // src: quran 3:134
  "“…who restrain anger and who pardon the people — and Allah loves the doers of good.”": "”…غصہ پینے والے اور لوگوں سے درگزر کرنے والے ہیں، اللہ تعالیٰ ان نیک کاروں سے محبت کرتا ہے“",
  // src: tirmidhi 2499
  "“Every son of Adam errs, and the best of those who err are those who repent.”": "”سارے انسان خطاکار ہیں اور خطا کاروں میں سب سے بہتر وہ ہیں جو توبہ کرنے والے ہیں“",
  // src: tirmidhi 3895
  "“The best of you are those who are best to their families.”": "”تم میں سے بہتر وہ ہے جو اپنے گھر والوں کے لیے بہتر ہو“",
  // src: bukhari 1
  "“The reward of deeds depends upon the intentions and every person will get the reward according to what he has intended.”": "”تمام اعمال کا دارومدار نیت پر ہے اور ہر عمل کا نتیجہ ہر انسان کو اس کی نیت کے مطابق ہی ملے گا“",
  // src: bukhari 10
  "“A Muslim is the one who avoids harming Muslims with his tongue and hands.”": "”مسلمان وہ ہے جس کی زبان اور ہاتھ سے مسلمان بچے رہیں“",
  // src: bukhari 13
  "“None of you will have faith till he wishes for his (Muslim) brother what he likes for himself.”": "”تم میں سے کوئی شخص ایماندار نہ ہو گا جب تک اپنے بھائی کے لیے وہ نہ چاہے جو اپنے نفس کے لیے چاہتا ہے“",
  // src: bukhari 6114
  "“The strong is not the one who overcomes the people by his strength, but the strong is the one who controls himself while in anger.”": "”پہلوان وہ نہیں ہے جو کشتی لڑنے میں غالب ہو جائے بلکہ اصلی پہلوان تو وہ ہے جو غصہ کی حالت میں اپنے آپ پر قابو پائے بے قابو نہ ہو جائے“",
  // src: bukhari 6116
  "“Do not become angry and furious.”": "”غصہ نہ ہوا کر“",
  // src: bukhari 5027
  "“The best among you (Muslims) are those who learn the Qur’an and teach it.”": "”تم میں سب سے بہتر وہ ہے جو قرآن مجید پڑھے اور پڑھائے“",
  // src: bukhari 6412
  "“There are two blessings that many people are deceived into losing: health and free time.”": "”دو نعمتیں ایسی ہیں کہ اکثر لوگ ان کی قدر نہیں کرتے، صحت اور فراغت“",
  // src: muslim 2588
  "“Charity does not decrease wealth, no one forgives another except that Allah increases his honor, and no one humbles himself for the sake of Allah except that Allah raises his status.”": "”صدقے نے مال میں کبھی کوئی کمی نہیں کی اور معاف کرنے سے اللہ تعالیٰ بندے کو عزت ہی میں بڑھاتا ہے اور کوئی شخص ( صرف اور صرف ) اللہ کی خاطر تواضع ( انکسار ) اختیار نہیں کرتا مگر اللہ تعالیٰ اس کا مقام بلند کر دیتا ہے“",
  // src: muslim 2626
  "“Don’t consider anything insignificant out of good things even if it is that you meet your brother with a cheerful countenance.”": "”نیکی میں کسی چیز کو حقیر نہ سمجھو ، چاہے یہی ہو کہ تم اپنے ( مسلمان ) بھائی کو کھلتے ہوئے چہرے سے ملو“",
  // src: bukhari 6035
  "“The best among you are the best in character (having good manners).”": "”تم میں سب سے زیادہ بہتر وہ ہے جس کے اخلاق سب سے اچھے ہوں“",
  // src: bukhari 6407
  "“The example of the one who celebrates the Praises of his Lord (Allah) in comparison to the one who does not celebrate the Praises of his Lord, is that of a living creature compared to a dead one.”": "”اس شخص کی مثال جو اپنے رب کو یاد کرتا ہے اور اس کی مثال جو اپنے رب کو یاد نہیں کرتا زندہ اور مردہ جیسی ہے“",
  // src: bukhari 6416
  "“Be in this world as if you were a stranger or a traveler.”": "”دنیا میں اس طرح ہو جا جیسے تو مسافر یا راستہ چلنے والا ہو“",
  // src: muslim 2699
  "“He who alleviates the suffering of a brother out of the sufferings of the world, Allah would alleviate his suffering from the sufferings of the Day of Resurrection…”": "”جس شخص نے کسی مسلمان کی دنیاوی تکلیفوں میں سے کوئی تکلیف دور کی ، اللہ تعالیٰ اس کی قیامت کی تکلیفوں میں سے کوئی تکلیف دور کرے گا…“",
  // src: muslim 2586
  "“The similitude of believers in regard to mutual love, affection, fellow-feeling is that of one body; when any limb of it aches, the whole body aches, because of sleeplessness and fever.”": "”مسلمانوں کی ایک دوسرے سے محبت ، ایک دوسرے کے ساتھ رحم دلی اور ایک دوسرے کی طرف التفات و تعاون کی مثال ایک جسم کی طرح ہے ، جب اس کے ایک عضو کو تکلیف ہوتی ہے تو باقی سارا جسم بیداری اور بخار کے ذریعے سے ( سب اعضاء کو ایک دوسرے کے ساتھ ملا کر ) اس کا ساتھ دیتا ہے“",
  // src: muslim 1631
  "“When a man dies, his acts come to an end, but three, recurring charity, or knowledge (by which people) benefit, or a pious son, who prays for him (for the deceased).”": "”جب انسان فوت ہو جائے تو اس کا عمل منقطع ہو جاتا ہے سوائے تین اعمال کے ( وہ منقطع نہیں ہوتے ) : صدقہ جاریہ یا ایسا علم جس سے فائدہ اٹھایا جائے یا نیک بیٹا جو اس کے لیے دعا کرے“",
  // src: muslim 2553
  "“Virtue is a kind disposition and vice is what rankles in your heart and that you disapprove that people should come to know of it.”": "”نیکی اچھا خلق ہے ، اور گناہ وہ ہے جو تمہارے دل میں کھٹکے اور تم ناپسند کرو کہ لوگوں کو اس کا پتہ چلے“",
  // src: bukhari 6682
  "“Two words (sentences or utterances) that are very easy for the tongue to say, and very heavy in the balance (of reward), and most beloved to the Gracious Almighty (And they are): Subhan Allahi wa bi-hamdihi; Subhan Allahi-l-’Adhim.”": "”دو کلمے جو زبان پر ہلکے ہیں لیکن ترازو پر ( آخرت میں ) بھاری ہیں اور اللہ رحمن کے یہاں پسندیدہ ہیں وہ یہ ہیں «سبحان الله وبحمده،‏‏‏‏ سبحان الله العظيم‏ ‏‏.»“",
  // src: bukhari 2320
  "“There is none amongst the Muslims who plants a tree or sows seeds, and then a bird, or a person or an animal eats from it, but is regarded as a charitable gift for him.”": "”کوئی بھی مسلمان جو ایک درخت کا پودا لگائے یا کھیتی میں بیج بوئے، پھر اس میں سے پرند یا انسان یا جانور جو بھی کھاتے ہیں وہ اس کی طرف سے صدقہ ہے“",
  // src: bukhari 1417
  "“Save yourself from Hell-fire even by giving half a date-fruit in charity.”": "”جہنم سے بچو اگرچہ کھجور کا ایک ٹکڑا دے کر ہی سہی“",
  // src: muslim 2594
  "“Kindness is not to be found in anything but that it adds to its beauty and it is not withdrawn from anything but it makes it defective.”": "”نرمی جس چیز میں بھی ہوتی ہے اس کو زینت بخش دیتی ہے اور جس چیز سے بھی نرمی نکال دی جاتی ہے اسے بدصورت کر دیتی ہے“",
  // src: bukhari 69
  "“Facilitate things to people (concerning religious matters), and do not make it hard for them and give them good tidings and do not make them run away (from Islam).”": "”آسانی کرو اور سختی نہ کرو اور خوش کرو اور نفرت نہ دلاؤ“",
  // src: bukhari 6307
  "“By Allah! I ask for forgiveness from Allah and turn to Him in repentance more than seventy times a day.”": "”اللہ کی قسم میں دن میں ستر مرتبہ سے زیادہ اللہ سے استغفار اور اس سے توبہ کرتا ہوں“",
  // src: bukhari 6405
  "“Whoever says, ‘Subhan Allah wa bihamdihi,’ one hundred times a day, will be forgiven all his sins even if they were as much as the foam of the sea.”": "”جس نے «سبحان الله وبحمده‏.‏» دن میں سو مرتبہ کہا، اس کے گناہ معاف کر دئیے جاتے ہیں، خواہ سمندر کی جھاگ کے برابر ہی کیوں نہ ہوں“",
  // src: muslim 2585
  "“A believer is like a brick for another believer, the one supporting the other.”": "”ایک مسلمان دوسرے مسلمان کے لیے ایک عمارت کے مانند ہے ، جس کی ایک ( اینٹ ) دوسری ( اینٹ ) کو مضبوط کرتی ہے“",
  // src: bukhari 6015
  "“Gabriel kept on recommending me about treating the neighbors in a kind and polite manner, so much so that I thought that he would order (me) to make them (my) heirs.”": "”جبرائیل علیہ السلام مجھے اس طرح باربار پڑوسی کے حق میں وصیت کرتے رہے کہ مجھے خیال گزرا کہ شاید پڑوسی کو وراثت میں شریک نہ کر دیں“",
  // src: bukhari 5986
  "“Whoever loves that he be granted more wealth and that his lease of life be prolonged then he should keep good relations with his Kith and kin.”": "”جو چاہتا ہو کہ اس کے رزق میں فراخی ہو اور اس کی عمردراز ہو تو وہ صلہ رحمی کیا کرے“",
  // src: bukhari 6446
  "“Wealth is not in having many possessions, but rather (true) wealth is feeling sufficiency in the soul.”": "”تونگری یہ نہیں ہے کہ سامان زیادہ ہو، بلکہ امیری یہ ہے کہ دل غنی ہو“",
  // src: muslim 1054
  "“He is successful who has accepted Islam, who has been provided with sufficient for his want and been made contented by Allah with what He has given him.”": "”وہ انسان کا میاب و بامراد ہو گیا جو مسلمان ہو گیا اور اسے گزر بسر کے بقدر روزی ملی اور اللہ تعا لیٰ نے اسے جو دیا اس پر قناعت کی تو فیق بخشی“",
  // src: bukhari 6490
  "“If anyone of you looked at a person who was made superior to him in property and (in good) appearance, then he should also look at the one who is inferior to him.”": "”جب تم میں نے کوئی شخص کسی ایسے آدمی کو دیکھے جو مال اور شکل و صورت میں اس سے بڑھ کر ہے تو اسے ایسے شخص کا دھیان کرنا چاہئے جو اس سے کم درجہ کا ہے“",
  // src: bukhari 5645
  "“If Allah wants to do good to somebody, He afflicts him with trials.”": "”اللہ تعالیٰ جس کے ساتھ خیر و بھلائی کرنا چاہتا ہے اسے بیماری کی تکالیف اور دیگر مصیبتوں میں مبتلا کر دیتا ہے“",
  // src: bukhari 6474
  "“Whoever can guarantee (the chastity of) what is between his two jaw-bones and what is between his two legs (i.e. his tongue and his private parts), I guarantee Paradise for him.”": "”میرے لیے جو شخص دونوں جبڑوں کے درمیان کی چیز ( زبان ) اور دونوں ٹانگوں کے درمیان کی چیز ( شرمگاہ ) کی ذمہ داری دیدے میں اس کے لیے جنت کی ذمہ داری دیتا ہوں“",
  // src: muslim 2702
  "“There is (at times) some sort of shade upon my heart, and I seek forgiveness from Allah a hundred times a day.”": "”میرے دل پر غبار سا چھا جاتا ہے تو میں ( اس کیفیت کے ازالے کے لیے ) ایک دن میں سو بار اللہ سے استغفار کرتا ہوں“",
  // src: muslim 223
  "“Cleanliness is half of faith and al-Hamdu Lillah (all praise and gratitude is for Allah alone) fills the scale…”": "”پاکیزگی نصف ایمان ہے ۔ الحمد لله ترازو کو بھر دیتا ہے…“",
  // src: bukhari 6094
  "“Truthfulness leads to righteousness, and righteousness leads to Paradise.”": "”بلاشبہ سچ آدمی کو نیکی کی طرف بلاتا ہے اور نیکی جنت کی طرف لے جاتی ہے“",
  // src: muslim 2999
  "“Strange are the ways of a believer for there is good in every affair of his and this is not the case with anyone else except in the case of a believer…”": "”مومن کا معاملہ عجیب ہے ۔ اس کا ہرمعاملہ اس کے لیے بھلائی کا ہے ۔ اور یہ بات مومن کے سوا کسی اور کومیسر نہیں…“",
  // src: muslim 2564
  "“Verily Allah does not look to your faces and your wealth but He looks to your heart and to your deeds.”": "”اللہ تعالیٰ تمہاری صورتوں اور تمہارے اموال کی طرف نہیں دیکھتا ، لیکن وہ تمہارے دلوں اور اعمال کی طرف دیکھتا ہے“",
  // src: muslim 55
  "“The Religion is sincerity.” We said, “To whom?” He said “To Allah, to His Book, To His Messenger, and to the leaders of the Muslims and their masses.”": "’’ دین خیر خواہی کا نام ہے ۔ ‘ ‘ ہم ( صحابہ ‌رضی ‌اللہ ‌عنہ ‌ ‌ ) نے پوچھا : کس کی ( خیر خواہی؟ ) آپ نے فرمایا : ’’ اللہ کی ، اس کی کتاب کی ، اس کے رسول کی ، مسلمانوں کے امیروں کی اور عام مسلمانون کی ( خیرخواہی ۔ ) ‘ ‘",
  // src: muslim 38
  "“Say I affirm my faith in Allah and then remain steadfast to it.”": "”کہو : آمنت باللہ ( میں اللہ پر ایمان لایا ) ، پھر اس پر پکے ہو جاؤ“",
  // src: tirmidhi 2516
  "“Be mindful of Allah and He will protect you. Be mindful of Allah and you will find Him before you. When you ask, ask Allah, and when you seek aid, seek Allah’s aid.”": "”تم اللہ کے احکام کی حفاظت کرو، وہ تمہاری حفاظت فرمائے گا، تو اللہ کے حقوق کا خیال رکھو اسے تم اپنے سامنے پاؤ گے، جب تم کوئی چیز مانگو تو صرف اللہ سے مانگو، جب تو مدد چاہو تو صرف اللہ سے مدد طلب کرو“",
  // src: tirmidhi 1987
  "“Have Taqwa of Allah wherever you are, and follow an evil deed with a good one to wipe it out, and treat the people with good behavior.”": "”جہاں بھی رہو اللہ سے ڈرو، برائی کے بعد ( جو تم سے ہو جائے ) بھلائی کرو جو برائی کو مٹا دے ۱؎ اور لوگوں کے ساتھ حسن اخلاق سے پیش آؤ“",
  // src: tirmidhi 2317
  "“Indeed among the excellence of a person’s Islam is that he leaves what does not concern him.”": "”کسی شخص کے اسلام کی خوبی یہ ہے کہ وہ لایعنی اور فضول باتوں کو چھوڑ دے“",
  // src: quran 94:5-6
  "“For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease.”": "”پس یقیناً مشکل کے ساتھ آسانی ہے“ ”بیشک مشکل کے ساتھ آسانی ہے“",
  // src: quran 39:53
  "“Do not despair of the mercy of Allah. Indeed, Allah forgives all sins. Indeed, it is He who is the Forgiving, the Merciful.”": "”تم اللہ کی رحمت سے ناامید نہ ہو جاؤ، بالیقین اللہ تعالیٰ سارے گناہوں کو بخش دیتا ہے، واقعی وه بڑی بخشش بڑی رحمت واﻻ ہے“",
  // src: quran 85:14
  "“And He is the Forgiving, the Affectionate.”": "”وه بڑا بخشش کرنے واﻻ اور بہت محبت کرنے واﻻ ہے“",
  // src: quran 12:92
  "“No blame will there be upon you today. Allah will forgive you; and He is the most merciful of the merciful.”": "”آج تم پر کوئی ملامت نہیں ہے۔ اللہ تمہیں بخشے، وه سب مہربانوں سے بڑا مہربان ہے“",
  // src: muslim 1907
  "“Actions are only by intentions, and every person will have only what they intended.”": "”اعمال کا مدار نیت پر ہی ہے ، اور آدمی کے لیے وہی ( اجر ) ہے جس کی اس نے نیت کی“",
  // src: muslim 54
  "“Shall I not tell you of something which, if you do it, you will love one another? Spread salām among yourselves.”": "”کیا تمہیں ایسی چیز نہ بتاؤں کہ جب تم اس پر عمل کرو تو ایک دوسرے کے ساتھ محبت کرنے لگو ، آپس میں سلام عام کرو“",
  // src: tirmidhi 1956
  "“Your smiling in the face of your brother is charity for you.”": "”اپنے بھائی کے سامنے تمہارا مسکرانا تمہارے لیے صدقہ ہے“",
  // src: bukhari 6309
  "“Allah is more pleased with the repentance of His servant than one of you would be…”": "”اللہ تعالیٰ اپنے بندے کی توبہ سے تم میں سے اس شخص سے بھی زیادہ خوش ہوتا ہے…“",
  // src: quran 42:40
  "“…but whoever pardons and makes reconciliation — his reward is [due] from Allah.”": "”…اور جو معاف کر دے اور اصلاح کرلے اس کا اجر اللہ کے ذمے ہے“",
  // src: muslim 2162
  "“The rights of a Muslim upon a Muslim are six…”": "”مسلمان کے دوسرے مسلمان پر چھ حق ہیں…“",
  // src: quran 48:1
  "“Indeed, We have given you, [O Muhammad], a clear conquest.”": "”بیشک (اے نبی) ہم نے آپ کو ایک کھلم کھلا فتح دی ہے“",
  // src: quran 62:9
  "“O you who have believed, when [the adhān] is called for the prayer on the day of Jumuʿah, then proceed to the remembrance of Allah and leave trade.”": "”اے وه لوگو جو ایمان ﻻئے ہو! جمعہ کے دن نماز کی اذان دی جائے تو تم اللہ کے ذکر کی طرف دوڑ پڑو اور خرید وفروخت چھوڑ دو“",
  // src: quran 2:183
  "“O you who have believed, decreed upon you is fasting as it was decreed upon those before you that you may become righteous.”": "”اے ایمان والو! تم پر روزے رکھنا فرض کیا گیا جس طرح تم سے پہلے لوگوں پر فرض کئے گئے تھے، تاکہ تم تقویٰ اختیار کرو“",
  // src: quran 97:3
  "“The Night of Decree is better than a thousand months.”": "”شب قدر ایک ہزار مہینوں سے بہتر ہے“",
  // src: quran 2:197
  "“And take provisions, but indeed, the best provision is fear of Allah.”": "”اور اپنے ساتھ سفر خرچ لے لیا کرو، سب سے بہتر توشہ اللہ تعالیٰ کا ڈر ہے“",
  // src: quran 9:36
  "“Indeed, the number of months with Allah is twelve [lunar] months in the register of Allah…”": "”مہینوں کی گنتی اللہ کے نزدیک کتاب اللہ میں باره کی ہے…“",
  // src: quran 2:153
  "“O you who have believed, seek help through patience and prayer. Indeed, Allah is with the patient.”": "”اے ایمان والو! صبر اور نماز کے ذریعہ مدد چاہو، اللہ تعالی صبر والوں کا ساتھ دیتا ہے“",
  // src: bukhari 6114
  "“The strong one is not the one who overcomes people by strength, but the strong one is the one who controls himself when angry.”": "”پہلوان وہ نہیں ہے جو کشتی لڑنے میں غالب ہو جائے بلکہ اصلی پہلوان تو وہ ہے جو غصہ کی حالت میں اپنے آپ پر قابو پائے بے قابو نہ ہو جائے“",
  // src: quran 9:119
  "“O you who have believed, fear Allah and be with those who are true.”": "”اے ایمان والو! اللہ تعالیٰ سے ڈرو اور سچوں کے ساتھ رہو“",
  // src: quran 4:58
  "“Indeed, Allah commands you to render trusts to whom they are due.”": "”اللہ تعالیٰ تمہیں تاکیدی حکم دیتا ہے کہ امانت والوں کی امانتیں انہیں پہنچاؤ!“",
  // src: bukhari 33
  "“The signs of a hypocrite are three: when he speaks, he lies; when he promises, he breaks it; and when he is entrusted, he betrays.”": "”منافق کی علامتیں تین ہیں۔ جب بات کرے جھوٹ بولے، جب وعدہ کرے اس کے خلاف کرے اور جب اس کو امین بنایا جائے تو خیانت کرے“",
  // src: quran 21:107
  "“And We have not sent you, [O Muhammad], except as a mercy to the worlds.”": "”اور ہم نے آپ کو تمام جہان والوں کے لئے رحمت بنا کر ہی بھیجا ہے“",
  // src: tirmidhi 1924
  "“The merciful are shown mercy by the Most Merciful. Be merciful to those on the earth, and the One above the heavens will have mercy upon you.”": "”رحم کرنے والوں پر رحمن رحم کرتا ہے، تم لوگ زمین والوں پر رحم کرو تم پر آسمان والا رحم کرے گا“",
  // src: quran 14:7
  "“If you are grateful, I will surely increase you [in favor].”": "”اگر تم شکر گزاری کرو گے تو بیشک میں تمہیں زیاده دوں گا“",
  // src: abudawud 4811
  "“Whoever does not thank people has not thanked Allah.”": "”جو لوگوں کا شکر ادا نہیں کرتا اللہ کا ( بھی ) شکر ادا نہیں کرتا“",
  // src: bukhari 9
  "“Ḥayāʾ is a branch of faith.”": "”حیاء ( شرم ) بھی ایمان کی ایک شاخ ہے“",
  // src: bukhari 6117
  "“Ḥayāʾ brings nothing but good.”": "”حیاء سے ہمیشہ بھلائی پیدا ہوتی ہے“",
  // src: quran 68:4
  "“And indeed, you are of a great moral character.”": "”اور بیشک تو بہت بڑے (عمده) اخلاق پر ہے“",
  // src: bukhari 3559
  "“The best of you are those with the best character.”": "”تم میں سب سے بہتر وہ شخص ہے جس کے اخلاق سب سے اچھے ہوں“",
  // src: quran 24:22
  "“And let them pardon and overlook. Would you not like that Allah should forgive you? And Allah is Forgiving and Merciful.”": "”بلکہ معاف کردینا اور درگزر کرلینا چاہیئے۔ کیا تم نہیں چاہتے کہ اللہ تعالیٰ تمہارے قصور معاف فرما دے؟ اللہ قصوروں کو معاف فرمانے واﻻ مہربان ہے“",
  // src: muslim 2588
  "“Charity does not decrease wealth, Allah increases a servant in honour when he forgives, and no one humbles himself for Allah except that Allah raises him.”": "”صدقے نے مال میں کبھی کوئی کمی نہیں کی اور معاف کرنے سے اللہ تعالیٰ بندے کو عزت ہی میں بڑھاتا ہے اور کوئی شخص ( صرف اور صرف ) اللہ کی خاطر تواضع ( انکسار ) اختیار نہیں کرتا مگر اللہ تعالیٰ اس کا مقام بلند کر دیتا ہے“",
  // src: bukhari 6116
  "“A man said to the Prophet ﷺ, ‘Advise me.’ He said, ‘Do not become angry.’ The man asked again several times, and each time he said, ‘Do not become angry.’”": "”ایک شخص نے نبی کریم صلی اللہ علیہ وسلم سے عرض کیا کہ مجھے آپ کوئی نصیحت فرما دیجئیے۔ نبی کریم صلی اللہ علیہ وسلم نے فرمایا کہ غصہ نہ ہوا کر۔ انہوں نے کئی مرتبہ یہ سوال کیا اور نبی کریم صلی اللہ علیہ وسلم نے فرمایا کہ غصہ نہ ہوا کر“",
  // src: quran 50:18
  "“Man does not utter any word except that with him is an observer prepared [to record].”": "”(انسان) منھ سے کوئی لفﻆ نکال نہیں پاتا مگر کہ اس کے پاس نگہبان تیار ہے“",
  // src: bukhari 6474
  "“Whoever guarantees me what is between his jaws and what is between his legs, I guarantee him Paradise.”": "”میرے لیے جو شخص دونوں جبڑوں کے درمیان کی چیز ( زبان ) اور دونوں ٹانگوں کے درمیان کی چیز ( شرمگاہ ) کی ذمہ داری دیدے میں اس کے لیے جنت کی ذمہ داری دیتا ہوں“",
  // src: quran 25:63
  "“And the servants of the Most Merciful are those who walk upon the earth easily, and when the ignorant address them [harshly], they say [words of] peace.”": "”رحمٰن کے (سچے) بندے وه ہیں جو زمین پر فروتنی کے ساتھ چلتے ہیں اور جب بے علم لوگ ان سے باتیں کرنے لگتے ہیں تو وه کہہ دیتے ہیں کہ سلام ہے“",
  // src: muslim 91
  "“No one who has an atom’s weight of arrogance in his heart will enter Paradise.”": "”ایسا شخص جنت میں داخل نہ ہو گا جس کے دل میں ذرہ برابر تکبر ہو گا“",
  // src: quran 4:36
  "“Worship Allah and associate nothing with Him, and to parents do good, and to relatives…”": "”اور اللہ تعالیٰ کی عبادت کرو اور اس کے ساتھ کسی کو شریک نہ کرو اور ماں باپ کے ساتھ سلوک واحسان کرو اور رشتہ داروں سے…“",
  // src: bukhari 5986
  "“Whoever would like his provision to be increased and his life to be extended, let him maintain the ties of kinship.”": "”جو چاہتا ہو کہ اس کے رزق میں فراخی ہو اور اس کی عمردراز ہو تو وہ صلہ رحمی کیا کرے“",
  // src: quran 17:34
  "“And fulfill [every] commitment. Indeed, the commitment is ever [that about which one will be] questioned.”": "”اور وعدے پورے کرو کیونکہ قول وقرار کی باز پرس ہونے والی ہے“",
  // src: quran 5:1
  "“O you who have believed, fulfill [all] contracts.”": "”اے ایمان والو! عہد و پیماں پورے کرو“",
  // src: quran 49:12
  "“And do not spy or backbite each other. Would one of you like to eat the flesh of his brother when dead? You would detest it.”": "”اور بھید نہ ٹٹوﻻ کرو اور نہ تم میں سے کوئی کسی کی غیبت کرے۔ کیا تم میں سے کوئی بھی اپنے مرده بھائی کا گوشت کھانا پسند کرتا ہے؟ تم کو اس سے گھن آئے گی“",
  // src: muslim 2589
  "“Do you know what backbiting is? … It is mentioning your brother in a way he dislikes.”": "”کیا تم جانتے ہو کہ غیبت کیا ہے؟“ … ”اپنے بھائی کا اس طرح تذکرہ کرنا جو اسے ناپسند ہو“",
  // src: quran 2:255
  "“Allah — there is no deity except Him, the Ever-Living, the Sustainer of existence…”": "”اللہ تعالیٰ ہی معبود برحق ہے جس کے سوا کوئی معبود نہیں جو زنده اور سب کا تھامنے واﻻ ہے…“",
  // src: tirmidhi 3388
  "“In the name of Allah, with whose name nothing on earth or in the heavens can cause harm…”": "”میں اس اللہ کے نام کے ذریعہ سے پناہ مانگتا ہوں جس کے نام کی برکت سے زمین و آسمان کی کوئی چیز نقصان نہیں پہنچا سکتی…“",
  // src: tirmidhi 3513
  "“O Allah, You are Pardoning and love to pardon, so pardon me.”": "”اے اللہ! تو عفو و درگزر کرنے والا مہربان ہے، اور عفو و درگزر کرنے کو تو پسند کرتا ہے، اس لیے تو ہمیں معاف و درگزر کر دے“",
  // src: quran 39:53
  "“Do not despair of the mercy of Allah. Indeed, Allah forgives all sins.”": "”تم اللہ کی رحمت سے ناامید نہ ہو جاؤ، بالیقین اللہ تعالیٰ سارے گناہوں کو بخش دیتا ہے“",
  // src: bukhari 1
  "“Actions are only by intentions.”": "”تمام اعمال کا دارومدار نیت پر ہے“",
  // src: tirmidhi 1956
  "“Your smiling in the face of your brother is charity.”": "”اپنے بھائی کے سامنے تمہارا مسکرانا تمہارے لیے صدقہ ہے“",
  // src: quran 59:18
  "“O you who have believed, fear Allah. And let every soul look to what it has put forth for tomorrow.”": "”اے ایمان والو! اللہ سے ڈرتے رہو اور ہر شخص دیکھ (بھال) لے کہ کل (قیامت) کے واسطے اس نے (اعمال کا) کیا (ذخیره) بھیجا ہے“",
  // src: tirmidhi 2459
  "“Take account of yourselves before you are taken to account.”": "”اپنے نفس کا محاسبہ کرو قبل اس کے کہ تمہارا محاسبہ کیا جائے“",
  // src: quran 13:28
  "“Unquestionably, by the remembrance of Allah hearts are assured.”": "”یاد رکھو اللہ کے ذکر سے ہی دلوں کو تسلی حاصل ہوتی ہے“",
  // src: quran 2:286
  "“Allah does not charge a soul except [with that within] its capacity.”": "”اللہ تعالیٰ کسی جان کو اس کی طاقت سے زیاده تکلیف نہیں دیتا“",
  // src: tirmidhi 3383
  "“The best remembrance is lā ilāha illā-llāh.”": "”سب سے بہتر ذکر «لا إلہ إلا اللہ» ہے“",
  // src: bukhari 6307
  "The Prophet ﷺ said: “By Allah, I seek Allah’s forgiveness and turn to Him in repentance more than seventy times a day.”": "نبی کریم صلی اللہ علیہ وسلم نے فرمایا کہ اللہ کی قسم میں دن میں ستر مرتبہ سے زیادہ اللہ سے استغفار اور اس سے توبہ کرتا ہوں",
  // src: tirmidhi 3505
  "“No Muslim ever calls upon Allah with it for anything except that Allah answers him.”": "”جب بھی کوئی مسلمان شخص اسے پڑھ کر دعا کرے گا تو اللہ تعالیٰ اس کی دعا قبول فرمائے گا“",
  // src: bukhari 6384
  "“A treasure from the treasures of Paradise.”": "”جنت کے خزانوں میں سے ایک خزانہ ہے“",
  // src: abudawud 982
  "“Whoever would be pleased to receive the fullest measure when he sends ṣalāh upon us, the people of the house, let him say…”": "”جسے یہ بات خوش کرتی ہو کہ اسے پورا پیمانہ بھر کر دیا جائے تو وہ ہم اہل بیت پر جب درود بھیجے تو کہے…“",
  // src: abudawud 5082
  "“They will suffice you against everything.”": "”یہ تمہیں ( ہر طرح کی پریشانیوں سے بچاؤ کے لیے ) کافی ہوں گی“",
  // src: abudawud 1529
  "“Paradise becomes due for him.”": "”جنت اس کے لیے واجب گئی“",
  // src: tirmidhi 3464
  "“Whoever says it, a palm tree is planted for him in Paradise.”": "”جس نے: «سبحان الله العظيم وبحمده» کہا، اس کے لیے جنت میں کھجور کا ایک درخت لگا دیا جائے گا“",
  // src: bukhari 6406
  "“Two words light on the tongue, heavy on the Scale, beloved to the Most Merciful.”": "”دو کلمے جو زبان پر ہلکے ہیں ترازو میں بہت بھاری اور رحمان کو عزیز ہیں“",
};
export default d;

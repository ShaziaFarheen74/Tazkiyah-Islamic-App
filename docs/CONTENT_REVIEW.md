# Content review

The design system's fourth principle is **"Sources you can trust"**: every Qur'an and ḥadīth
reference shows its full citation and passes scholarly review before it ships.

All content lives in `src/content/library.ts` and was carried over verbatim from the approved
prototype: 14 character qualities, 14 reflection questions, morning/evening adhkār, 5 duʿāʾs,
13 ʿilm lessons, 8 journeys, 6 seasons and the daily reminders.

Before public release, a qualified reviewer should confirm for each item:

1. the wording of the translation (Qur'an translations are Sahih International; ḥadīth English is
   "adapted from standard translations"),
2. the collection and number in the citation,
3. the stated grading (ṣaḥīḥ / ḥasan), and
4. that the short explanatory text does not go beyond the source.

The ʿIlm library shows **"Review pending"** on each lesson until this is done. Hijri dates use the
tabular calendar with a user-adjustable ±2-day offset, and future dates are always labelled
"expected around … depending on moon sighting". Prayer times are calculated on-device with the
`adhan` library; the calculation method and madhhab are user settings.

The Reflection assistant is separately constrained never to quote scripture or give rulings — see
`docs/AI_INTEGRATION.md`.

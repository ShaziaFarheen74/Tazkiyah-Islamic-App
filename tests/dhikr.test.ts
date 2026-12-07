// Run with:  npx tsx tests/dhikr.test.ts
// The counting rules behind the Dhikr screen: long-term goals that only ever accumulate, and the
// per-day counter for the built-in adhkār.
import assert from 'node:assert/strict';
import { addCount, adhkarTaps, clearAdhkarTaps, completeGoal, editGoal, fmtCount, isReached, MAX_COUNT, newGoal, nextCycle, parseCount, progressOf, resetCount, tapAdhkar, undoLast, upgradeData } from '../src/store/dhikr';
import type { AdhkarCount, DhikrGoal } from '../src/store/types';

const NOW = '2026-12-07T09:00:00.000Z';
let n = 0;
const makeId = () => `id${++n}`;

// --- creating ---
const g0 = newGoal('g', { title: '  Kalima Ṭayyibah ', arabicText: ' لَا إِلَٰهَ إِلَّا ٱللَّٰهُ ', targetCount: 70000 }, NOW);
assert.deepEqual(g0, { id: 'g', title: 'Kalima Ṭayyibah', arabicText: 'لَا إِلَٰهَ إِلَّا ٱللَّٰهُ', currentCount: 0, targetCount: 70000, status: 'active', createdAt: NOW });
const open = newGoal('o', { title: 'Istighfār', arabicText: '   ', targetCount: null }, NOW);
assert.equal(open.targetCount, null);
assert.ok(!('arabicText' in open), 'blank Arabic text is not stored');
assert.equal(newGoal('x', { title: 't', targetCount: 0 }, NOW).targetCount, null, 'a target below 1 means open-ended');
assert.equal(newGoal('x', { title: 't', targetCount: 1e12 }, NOW).targetCount, MAX_COUNT);

// --- counting accumulates and remembers only the last addition ---
let g = addCount(g0, 1);
assert.equal(g.currentCount, 1); assert.equal(g.lastAddedAmount, 1);
g = addCount(g, 500);
assert.equal(g.currentCount, 501); assert.equal(g.lastAddedAmount, 500);
assert.equal(addCount(g, 0), g, 'adding nothing changes nothing');
assert.equal(addCount(g, -5), g);
assert.equal(addCount(g, NaN), g);
assert.equal(addCount(g, 2.9).currentCount, 503, 'fractions are dropped');

// --- undo takes back exactly the last tap or batch, once ---
let u = undoLast(g);
assert.equal(u.currentCount, 1); assert.ok(!('lastAddedAmount' in u));
assert.equal(undoLast(u), u, 'nothing further to undo');

// --- the count is bounded, and undo reverts what was really added ---
const nearMax = { ...g0, currentCount: MAX_COUNT - 10 };
const capped = addCount(nearMax, 1000);
assert.equal(capped.currentCount, MAX_COUNT); assert.equal(capped.lastAddedAmount, 10);
assert.equal(undoLast(capped).currentCount, MAX_COUNT - 10);
assert.equal(addCount(capped, 1), capped);

// --- reaching the target ---
const almost = { ...g0, currentCount: 69_990 };
assert.equal(isReached(almost), false);
const over = addCount(almost, 33);
assert.equal(over.currentCount, 70_023, 'a batch may pass the target; nothing is thrown away');
assert.equal(isReached(over), true);
assert.equal(progressOf(over), 1);
assert.equal(progressOf(almost) < 1, true);
assert.equal(isReached(undoLast(over)), false, 'undoing a mistaken batch leaves the completed state');
assert.equal(isReached({ ...open, currentCount: 5_000_000 }), false, 'open-ended goals are never "reached"');
assert.equal(progressOf(open), 0);

// --- completing, and nothing counts on a completed goal ---
const done = completeGoal(over, NOW, true);
assert.equal(done.status, 'completed'); assert.equal(done.completedAt, NOW); assert.equal(done.milestone, true);
assert.equal(done.currentCount, 70_023); assert.ok(!('lastAddedAmount' in done));
assert.ok(!('milestone' in completeGoal(over, NOW, false)), 'the My Journey note is opt-in');
assert.equal(addCount(done, 1), done);

// --- another cycle starts from zero with the same name and target ---
const again = nextCycle(done, 'g2', '2026-12-08T09:00:00.000Z');
assert.deepEqual(again, { id: 'g2', title: 'Kalima Ṭayyibah', arabicText: 'لَا إِلَٰهَ إِلَّا ٱللَّٰهُ', currentCount: 0, targetCount: 70000, status: 'active', createdAt: '2026-12-08T09:00:00.000Z' });

// --- reset and edit ---
const r = resetCount(g);
assert.equal(r.currentCount, 0); assert.ok(!('lastAddedAmount' in r)); assert.equal(r.status, 'active');
const e = editGoal(g, { title: 'Tahlīl', arabicText: '', targetCount: 1000 });
assert.equal(e.title, 'Tahlīl'); assert.equal(e.targetCount, 1000); assert.equal(e.currentCount, 501, 'editing keeps the count'); assert.ok(!('arabicText' in e));
assert.equal(editGoal(g, { title: '   ', targetCount: null }).title, g.title, 'a blank name keeps the old one');

// --- no pace, deadline or streak is ever stored on a goal ---
const allowed = new Set(['id', 'title', 'arabicText', 'currentCount', 'targetCount', 'lastAddedAmount', 'status', 'createdAt', 'completedAt', 'milestone']);
for (const x of [g0, g, u, over, done, again, r, e]) for (const k of Object.keys(x)) assert.ok(allowed.has(k), `unexpected field on a goal: ${k}`);

// --- numbers ---
assert.equal(fmtCount(0), '0'); assert.equal(fmtCount(999), '999'); assert.equal(fmtCount(1000), '1,000');
assert.equal(fmtCount(14350), '14,350'); assert.equal(fmtCount(70000), '70,000'); assert.equal(fmtCount(MAX_COUNT), '99,999,999');
assert.equal(parseCount('250'), 250); assert.equal(parseCount(' 1,000 '), 1000);
assert.equal(parseCount(''), null); assert.equal(parseCount('0'), null); assert.equal(parseCount('abc'), null);
assert.equal(parseCount('999999999999'), null);

// --- built-in adhkār: counted per local day ---
const D1 = '2026-12-07', D2 = '2026-12-08';
let c: AdhkarCount | undefined;
let t = tapAdhkar(c, D1, 'morning', 'm2', 3); c = t.count;
assert.equal(t.done, false); assert.equal(adhkarTaps(c, D1, 'morning', 'm2'), 1);
t = tapAdhkar(c, D1, 'morning', 'm2', 3); c = t.count;
assert.equal(adhkarTaps(c, D1, 'morning', 'm2'), 2);
assert.equal(adhkarTaps(c, D1, 'evening', 'm2'), 0, 'morning and evening are counted separately');
t = tapAdhkar(c, D1, 'morning', 'm2', 3); c = t.count;
assert.equal(t.done, true, 'the third of three completes it');
assert.equal(tapAdhkar(c, D1, 'morning', 'm2', 3).count.morning.m2, 3, 'never counts past the target');
// the next day starts from zero, and the first tap of the day drops yesterday's taps
assert.equal(adhkarTaps(c, D2, 'morning', 'm2'), 0);
t = tapAdhkar(c, D2, 'evening', 'm5', 100);
assert.deepEqual(t.count, { day: D2, morning: {}, evening: { m5: 1 } });
assert.deepEqual(clearAdhkarTaps(t.count, D2, 'evening', 'm5'), { day: D2, morning: {}, evening: {} });
assert.deepEqual(clearAdhkarTaps(c, D2, 'morning', 'm2'), { day: D2, morning: {}, evening: {} });

// --- older data: the tick-list becomes open-ended goals; untouched examples are dropped ---
const legacy = { entries: [], zikrGoals: [{ t: 'Istighfār on the walk to work', on: true }, { t: ' Yā Laṭīf after Fajr ', on: false }, { t: '', on: true }, null] };
const up = upgradeData(legacy as any, makeId, NOW) as any;
assert.ok(!('zikrGoals' in up));
assert.equal(up.customDhikrGoals.length, 1);
assert.deepEqual(up.customDhikrGoals[0], { id: 'id1', title: 'Yā Laṭīf after Fajr', currentCount: 0, targetCount: null, status: 'active', createdAt: NOW });
assert.deepEqual(up.entries, []);
// current data passes through unchanged, and a stray old list never overwrites real goals
const goals: DhikrGoal[] = [g];
const kept = upgradeData({ customDhikrGoals: goals, zikrGoals: [{ t: 'Something old', on: true }] } as any, makeId, NOW) as any;
assert.equal(kept.customDhikrGoals, goals); assert.ok(!('zikrGoals' in kept));
assert.deepEqual(upgradeData({} as any, makeId, NOW), { customDhikrGoals: [] });

console.log('dhikr: all checks passed');

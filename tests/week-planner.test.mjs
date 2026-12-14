import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planWeek, reorganize, mondayOf, recentLoad, toMin, addDays } from '../src/utils/week-planner.js';

// Week of Monday 2026-09-28. Class IFRS on Monday and Wednesday 08:30-10:30,
// an exam on Friday 2026-10-02 (weight 40 %).
const monday = '2026-09-28';
const course = {
  id: 'c1', name: 'IFRS', kind: 'academic', status: 'active', coefficient: 2,
  slots: [{ id: 's1', day: 1, start: '08:30', end: '10:30' }, { id: 's2', day: 3, start: '08:30', end: '10:30' }],
  evaluations: [{ id: 'e1', name: 'Examen', type: 'final', date: '2026-10-02', weight: 40 }],
};
const base = {
  monday, today: '2026-09-27', courses: [course], academic: { settings: {} },
  habits: [], habitLogs: [], sessions: [], workouts: [], trading: false,
  settings: { busy: [{ id: 'b1', label: 'Travail', days: [2, 4], start: '09:00', end: '17:00' }], sportDays: [2, 4, 6], sportTime: '18:00', sportMin: 60 },
};
const inter = (a, b) => a.day === b.day && toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end);

test('mondays', () => {
  assert.equal(mondayOf('2026-10-04'), '2026-09-28');
  assert.equal(mondayOf('2026-09-28'), '2026-09-28');
});

test('fixed first, then sport and revision in the gaps, nothing overlaps', () => {
  const { blocks } = planWeek(base);
  const classes = blocks.filter((b) => b.kind === 'class');
  assert.equal(classes.length, 2);
  assert.equal(blocks.filter((b) => b.kind === 'busy').length, 2);
  assert.deepEqual(blocks.filter((b) => b.kind === 'sport').map((b) => [b.day, b.start]), [['2026-09-29', '18:00'], ['2026-10-01', '18:00'], ['2026-10-03', '18:00']]);
  const study = blocks.filter((b) => b.kind === 'study');
  assert.ok(study.length > 0);
  assert.ok(study.every((b) => b.day < '2026-10-02'), 'revision before the exam');
  for (let i = 0; i < blocks.length; i += 1) for (let j = i + 1; j < blocks.length; j += 1) assert.ok(!inter(blocks[i], blocks[j]), `${blocks[i].id} / ${blocks[j].id}`);
  // travel time: nothing proposed within 20 min of a class
  for (const s of study) for (const c of classes) if (s.day === c.day) assert.ok(toMin(s.start) >= toMin(c.end) + 20 || toMin(s.end) <= toMin(c.start) - 20);
});

test('daily focus limit and chunks', () => {
  const { blocks } = planWeek({ ...base, settings: { ...base.settings, maxFocusMin: 60, chunkMin: 45 } });
  const byDay = {};
  for (const b of blocks.filter((x) => x.kind === 'study')) { byDay[b.day] = (byDay[b.day] || 0) + b.minutes; assert.ok(b.minutes <= 45); }
  assert.ok(Object.values(byDay).every((m) => m <= 60));
});

test('load cap: never more than recent weeks + 10 %', () => {
  const sessions = [{ date: addDays(monday, -7), durationMinutes: 100 }, { date: addDays(monday, -14), durationMinutes: 100 }];
  const workouts = [{ date: addDays(monday, -3) }];
  assert.deepEqual(recentLoad({ sessions, workouts }, monday), { studyCap: 110, sportCap: 2 });
  const r = planWeek({ ...base, sessions, workouts });
  assert.equal(r.blocks.filter((b) => b.kind === 'sport').length, 2);
  assert.ok(r.unplaced.some((u) => /plafond/.test(u.reason)));
  assert.ok(r.caps.plannedStudy <= 110 + 25 * 6, 'scaled down to the cap (25 min minimum per session)');
});

test('past days of the current week get no new blocks', () => {
  const { blocks } = planWeek({ ...base, today: '2026-10-01', nowMin: toMin('12:00') });
  assert.ok(blocks.filter((b) => !b.fixed).every((b) => b.day > '2026-10-01' || (b.day === '2026-10-01' && toMin(b.start) >= toMin('12:00'))));
});

test('habits with a time, only when free', () => {
  const habits = [{ id: 'h1', name: 'Méditation', reminderTime: '07:30', frequency: 'daily' }, { id: 'h2', name: 'Lecture', reminderTime: '09:30', frequency: 'daily' }];
  const { blocks } = planWeek({ ...base, habits });
  assert.equal(blocks.filter((b) => b.habitId === 'h1').length, 7);
  assert.ok(!blocks.some((b) => b.habitId === 'h2' && ['2026-09-28', '2026-09-29'].includes(b.day)), 'not during class or work');
});

test('reorganize: a missed session moves to a free time later in the week', () => {
  const blocks = [
    { id: 'a', day: '2026-09-29', start: '18:00', end: '19:00', kind: 'study', minutes: 60, status: 'planned' },
    { id: 'b', day: '2026-09-30', start: '09:00', end: '12:00', kind: 'busy', fixed: true, minutes: 180, status: 'planned' },
    { id: 'c', day: '2026-10-04', start: '07:00', end: '07:15', kind: 'habit', minutes: 15, status: 'planned' },
  ];
  const r = reorganize(blocks, { today: '2026-09-30', nowMin: toMin('08:50'), settings: { wake: '07:00' } });
  assert.deepEqual(r.moves, [{ id: 'a', day: '2026-09-30', start: '12:00', end: '13:00' }]);
  const none = reorganize(blocks.map((b) => (b.id === 'a' ? { ...b, status: 'done' } : b)), { today: '2026-09-30', nowMin: 600 });
  assert.equal(none.moves.length, 0);
});

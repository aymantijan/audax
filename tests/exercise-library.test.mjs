import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EXERCISE_LIBRARY,
  MUSCLE_GROUPS,
  EQUIPMENT_OPTIONS,
  searchExercises,
} from '../src/utils/exercise-library.js';

test('exercise library has unique ids and valid muscleGroup & equipment', () => {
  const ids = EXERCISE_LIBRARY.map((ex) => ex.id);
  assert.equal(new Set(ids).size, ids.length, 'no duplicate exercise ids');

  const validGroups = new Set(MUSCLE_GROUPS.map((g) => g.value));
  const validEquip = new Set(EQUIPMENT_OPTIONS.map((e) => e.value));
  for (const ex of EXERCISE_LIBRARY) {
    assert.ok(validGroups.has(ex.muscleGroup), `valid muscleGroup for ${ex.name}: ${ex.muscleGroup}`);
    assert.ok(validEquip.has(ex.equipment), `valid equipment for ${ex.name}: ${ex.equipment}`);
  }
});

test('searchExercises finds expanded English lifts and gym aliases', () => {
  const queries = [
    ['pendulum squat', 'Pendulum Squat'],
    ['ohp', 'Standing Barbell Overhead Press'],
    ['katana', 'Katana Cable Tricep Extension'],
    ['egyptian lateral raise', 'Egyptian Cable Lateral Raise'],
    ['hammer strength', 'Hammer Strength Iso-Lateral Row'],
    ['dumbbell rdl', 'Dumbbell Romanian Deadlift'],
    ['kas glute bridge', 'Kas Glute Bridge'],
    ['hollow body', 'Hollow Body Hold'],
    ['incline cable fly', 'Incline Cable Fly'],
    ['safety bar squat', 'Safety Bar Squat'],
    ['bench press', 'Barbell Bench Press'],
  ];
  for (const [q, expected] of queries) {
    const res = searchExercises(q);
    assert.ok(res.some((ex) => ex.name === expected), `"${q}" should match "${expected}"`);
  }
});

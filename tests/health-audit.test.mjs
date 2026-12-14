import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSleepScore } from '../src/utils/sleep-quality.js';
import { computeSleepConsistency } from '../src/utils/health-chrono.js';
import { bestSleepWindow, recentWakeTimeAnchor, computeDailyTrainingLoad, getSleepLoadTarget } from '../src/utils/health-science.js';
import { checkTrendingOvertrainingRisk } from '../src/utils/health-predictions.js';
import { AppleHealthParser, mergeHealthImport } from '../src/utils/health-import.js';
import { BADGE_DEFS } from '../src/store/health/helpers.js';
import { useHealthStore } from '../src/store/healthStore.js';

test('calculateSleepScore awards 2.0 timing pts for 23:00–23:30 (not 1.5)', () => {
  const s2315 = calculateSleepScore('23:15', '07:15'); // 8h → duration 5, bed 23:15 → 2, wake 07:15 → 2.5 => 9.5
  const s2345 = calculateSleepScore('23:45', '07:45'); // 8h → duration 5, bed 23:45 → 1.5, wake 07:45 → 2.5 => 9.0
  assert.equal(s2315.score, 9.5);
  assert.equal(s2345.score, 9);
});

test('computeSleepConsistency handles bedtimes crossing midnight', () => {
  const today = new Date();
  const fmt = (offset) => {
    const d = new Date(today);
    d.setDate(d.getDate() - offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const logs = [
    { date: fmt(4), sleepData: { sleepStartTime: '23:30', wakeTime: '07:15' } },
    { date: fmt(3), sleepData: { sleepStartTime: '00:15', wakeTime: '07:30' } },
    { date: fmt(2), sleepData: { sleepStartTime: '23:45', wakeTime: '07:20' } },
    { date: fmt(1), sleepData: { sleepStartTime: '00:00', wakeTime: '07:25' } },
  ];
  const res = computeSleepConsistency(logs, 14);
  assert.ok(res);
  // Spread between 23:30 and 00:15 is ~17 min stdDev, NOT ~690 min.
  assert.ok(res.bedtimeStdDevMinutes < 30, `expected < 30min, got ${res.bedtimeStdDevMinutes}`);
});

test('bestSleepWindow preserves half-hour wake anchor and handles midnight wrap', () => {
  const logs = [
    { date: '2026-10-01', sleepData: { sleepStartTime: '23:30', wakeTime: '07:30', sleepQualityScore: 9 } },
    { date: '2026-10-02', sleepData: { sleepStartTime: '23:45', wakeTime: '07:30', sleepQualityScore: 8.5 } },
    { date: '2026-10-03', sleepData: { sleepStartTime: '00:00', wakeTime: '07:30', sleepQualityScore: 8 } },
  ];
  const w = bestSleepWindow(logs);
  assert.equal(w.wakeTime, '07:30');
  assert.equal(w.bedtime, '23:45');
});

test('getSleepLoadTarget accounts for training 1–3 days ago, sport, bodyweight, and sleep debt', () => {
  // Trained 3 days ago: rest day should be recovery (8.5h → 22:30 for 07:00 wake), NOT 23:00!
  const workouts3dAgo = [
    { date: '2026-10-07', type: 'strength', sets: [{ reps: 10, weight: 80, rpe: 8 }] },
  ];
  const target3d = getSleepLoadTarget(workouts3dAgo, '2026-10-10', '07:00', null);
  assert.equal(target3d.tier, 'recovery');
  assert.equal(target3d.targetMax, 8.5);
  assert.equal(target3d.bedtimeSuggestion, '22:30');

  // Trained 3 days in a row before today: higher recovery target (9.5h → 21:30 for 07:00 wake)
  const workouts3Days = [
    { date: '2026-10-07', type: 'strength', sets: [{ reps: 10, weight: 80, rpe: 8 }] },
    { date: '2026-10-08', type: 'cardio', durationMin: 45, sessionType: 'zone3' },
    { date: '2026-10-09', type: 'sport', durationMin: 60, avgRpe: 8 },
  ];
  const targetBlock = getSleepLoadTarget(workouts3Days, '2026-10-10', '07:00', null);
  assert.equal(targetBlock.tier, 'recovery');
  assert.equal(targetBlock.targetMax, 9.5);
  assert.equal(targetBlock.bedtimeSuggestion, '21:30');

  // Sport & bodyweight strength both register non-zero training load
  assert.ok(computeDailyTrainingLoad([{ date: '2026-10-10', type: 'sport', durationMin: 45 }], '2026-10-10') > 0);
  assert.ok(computeDailyTrainingLoad([{ date: '2026-10-10', type: 'strength', sets: [{ reps: 15, weight: 0, rpe: 8 }] }], '2026-10-10') > 0);

  // Recent sleep debt (<7h avg) bumps target by +0.5h even on a true rest day
  const restWithDebt = getSleepLoadTarget([], '2026-10-10', '07:00', null, {
    recentEnergyLogs: [
      { date: '2026-10-08', sleepData: { sleepHours: 5.5 } },
      { date: '2026-10-09', sleepData: { sleepHours: 6.0 } },
    ],
  });
  assert.equal(restWithDebt.sleepDebtApplied, true);
  assert.equal(restWithDebt.targetMax, 8.5);
  assert.equal(restWithDebt.bedtimeSuggestion, '22:30');
});

test('getSleepLoadTarget anticipates planned program sessions, high-step days, and custom wake anchor', () => {
  // Planned heavy session today (not yet logged) raises rest day to 8-9h (planned tier)
  const planned = getSleepLoadTarget([], '2026-12-13', '09:00', null, {
    plannedSessions: [{ session: { name: 'LEGS B', category: 'strength', estimated_duration_min: 65 }, cancelled: false, moved: false, logged: null }],
  });
  assert.equal(planned.tier, 'planned');
  assert.equal(planned.plannedApplied, true);
  assert.deepEqual(planned.plannedSessionNames, ['LEGS B']);
  assert.equal(planned.targetMin, 8);
  assert.equal(planned.targetMax, 9);
  assert.equal(planned.bedtimeSuggestion, '00:00');

  // High-step imported day (>=10k steps) is not treated as a sedentary rest day
  const active = getSleepLoadTarget([], '2026-12-13', '07:00', null, {
    activityDays: [{ date: '2026-12-13', steps: 12400, activeKcal: 420 }],
  });
  assert.equal(active.activeDayDetected, true);
  assert.equal(active.tier, 'light');
  assert.equal(active.targetMax, 8.5);
  assert.equal(active.bedtimeSuggestion, '22:30');

  // recentWakeTimeAnchor falls back to median of recent nights regardless of score
  const anchor = recentWakeTimeAnchor([
    { date: '2026-12-11', sleepData: { wakeTime: '11:00', sleepQualityScore: 5.5 } },
    { date: '2026-12-12', sleepData: { wakeTime: '09:30', sleepQualityScore: 7 } },
    { date: '2026-12-13', sleepData: { wakeTime: '10:00', sleepQualityScore: 5 } },
  ]);
  assert.equal(anchor, '10:00');

  // Store-level getSleepTarget respects custom wakeTimeTarget and programDaysPerWeek >= 5
  const s = useHealthStore.getState();
  s.resetAll();
  s.setHealthProfile({ wakeTimeTarget: '08:30' });
  const t = useHealthStore.getState().getSleepTarget({
    programDaysPerWeek: 6,
    plannedSessions: [{ session: { name: 'LEGS B', estimated_duration_min: 65 } }],
  });
  assert.equal(t.wakeTimeUsed, '08:30');
  assert.equal(t.wakeTimeSource, 'custom');
  assert.equal(t.targetMax, 9);
  assert.equal(t.bedtimeSuggestion, '23:30');
});

test('deadlift-king badge checks sets[].weight and French name', () => {
  const badge = BADGE_DEFS.find((b) => b.id === 'deadlift-king');
  assert.equal(badge.check({ workouts: [{ exercise: 'Deadlift', sets: [{ reps: 5, weight: 145 }] }] }), true);
  assert.equal(badge.check({ workouts: [{ exercise: 'Soulevé de terre', sets: [{ reps: 3, weight: 140 }] }] }), true);
  assert.equal(badge.check({ workouts: [{ exercise: 'Deadlift', sets: [{ reps: 5, weight: 100 }] }] }), false);
});

test('water reset/decrement keeps waterLogs and recoveryLogs.waterMl in sync', () => {
  const s = useHealthStore.getState();
  s.resetAll();
  s.logWater(500, '2026-10-10');
  s.logWater(250, '2026-10-10');
  assert.equal(useHealthStore.getState().getTodayWaterMl('2026-10-10'), 750);
  assert.equal(useHealthStore.getState().waterLogs.reduce((a, w) => a + w.amountMl, 0), 750);

  s.logWater(-250, '2026-10-10');
  assert.equal(useHealthStore.getState().getTodayWaterMl('2026-10-10'), 500);
  assert.equal(useHealthStore.getState().waterLogs.reduce((a, w) => a + w.amountMl, 0), 500);

  s.logWater(-500, '2026-10-10');
  assert.equal(useHealthStore.getState().getTodayWaterMl('2026-10-10'), 0);
  assert.equal(useHealthStore.getState().waterLogs.filter((w) => w.date === '2026-10-10').length, 0);
});

test('getWorkoutVolumeSeries includes date/weekStart so declining volume alert works', () => {
  const s = useHealthStore.getState();
  s.resetAll();
  const series = s.getWorkoutVolumeSeries();
  assert.equal(series.length, 12);
  assert.ok(series[0].weekStart && series[0].date);

  const declining = [
    { date: '2026-09-20', volume: 10000 },
    { date: '2026-09-27', volume: 8000 },
    { date: '2026-10-04', volume: 6000 },
  ];
  const alerts = checkTrendingOvertrainingRisk([], declining);
  assert.ok(alerts.some((a) => a.id === 'volume-declining'));
});

test('Apple Health cardio import sets cardio.distance for cardio charts', () => {
  const p = new AppleHealthParser();
  p.feed('<Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="30" durationUnit="min" totalDistance="5.5" totalDistanceUnit="km" startDate="2026-09-21 18:00:00 +0100" endDate="2026-09-21 18:30:00 +0100"/>');
  const m = mergeHealthImport({ bodyComp: [], energyLogs: [], workouts: [], activityDays: [] }, p.result());
  assert.equal(m.workouts[0].cardio.distance, 5.5);
});

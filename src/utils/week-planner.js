// Semaine planifiée (phase 2, partie 12): a reasonable week, proposed by plain
// rules — never an "optimal" one, always adjustable by hand, never imposed.
// Pure: tests/week-planner.test.mjs.
//
// Fixed (never moved): classes of the timetable (+ travel time around them)
// and the person's busy slots. Proposed in the gaps: habits that have a time,
// trading windows, sport sessions, then revision sessions (utils/revision-plan.js).
// Load cap: never more study or sport than actually done in recent weeks + 10 %.
//
// Days use JS numbering (0 = Sunday … 6 = Saturday), like timetable slots.
// Block: { id, day: 'YYYY-MM-DD', start: 'HH:MM', end, kind, title, fixed, courseId?, habitId?, minutes, status: 'planned'|'done'|'removed' }
import { classesOn } from './attendance.js';
import { revisionPlan } from './revision-plan.js';
import { DEFAULT_ACADEMIC_SETTINGS } from './academic.js';
import { isHabitDueOn } from './calculations.js';

export const DEFAULT_PLANNER_SETTINGS = {
  wake: '07:00', sleep: '23:00',
  travelMin: 20,
  busy: [], // [{ id, label, days: [1..5], start, end }]
  sportDays: [], sportTime: '18:00', sportMin: 60,
  tradingSlots: [], // [{ id, days, start, end }]
  studyFrom: '09:00', maxFocusMin: 180, chunkMin: 90,
};

export const KIND = {
  class: { label: 'Cours' }, busy: { label: 'Occupé' }, study: { label: 'Révision' },
  sport: { label: 'Sport' }, trading: { label: 'Trading' }, habit: { label: 'Habitude' },
};

export const toMin = (hm) => { const [h, m] = String(hm || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
export const toHM = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
export const addDays = (key, n) => { const d = new Date(`${key}T12:00:00`); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const dowOf = (key) => new Date(`${key}T12:00:00`).getDay();
export function mondayOf(key) { const dow = dowOf(key); return addDays(key, dow === 0 ? -6 : 1 - dow); }
export const weekDays = (monday) => Array.from({ length: 7 }, (_, i) => addDays(monday, i));

const STEP = 15;
const overlaps = (a, b) => a[0] < b[1] && b[0] < a[1];

// Earliest-to-preferred free start of `len` minutes inside [from, to].
function findSlot(occupied, len, from, to, prefer = from) {
  let best = null;
  for (let s = Math.ceil(from / STEP) * STEP; s + len <= to; s += STEP) {
    if (occupied.some((o) => overlaps([s, s + len], o))) continue;
    const d = Math.abs(s - prefer) + (s < prefer ? 1 : 0); // ties go to the later (≥ prefer) slot
    if (best == null || d < best.d) best = { s, d };
  }
  return best ? best.s : null;
}

// Minutes actually done per week, over the 3 weeks before `monday`.
export function recentLoad({ sessions = [], workouts = [] }, monday) {
  const weeks = [1, 2, 3].map((k) => ({ from: addDays(monday, -7 * k), to: addDays(monday, -7 * k + 6) }));
  const study = weeks.map((w) => sessions.filter((s) => s.date >= w.from && s.date <= w.to).reduce((a, s) => a + (Number(s.durationMinutes) || 0), 0));
  const sport = weeks.map((w) => workouts.filter((x) => x.date >= w.from && x.date <= w.to).length);
  const avg = (xs) => { const used = xs.filter((x) => x > 0); return used.length ? used.reduce((a, b) => a + b, 0) / used.length : null; };
  const s = avg(study); const p = avg(sport);
  return {
    studyCap: s == null ? null : Math.max(60, Math.round((s * 1.1) / 5) * 5),
    sportCap: p == null ? null : Math.max(1, Math.ceil(p * 1.1)),
  };
}

/**
 * @param input { monday, today, nowMin?, settings, courses, academic, habits, habitLogs, sessions, workouts, trading: bool }
 * @returns { blocks, unplaced: [{ title, minutes, reason }], caps }
 */
export function planWeek(input) {
  const st = { ...DEFAULT_PLANNER_SETTINGS, ...(input.settings || {}) };
  const { monday, today } = input;
  const days = weekDays(monday);
  const acad = { ...DEFAULT_ACADEMIC_SETTINGS, ...(input.academic?.settings || {}) };
  const blocks = [];
  const occ = Object.fromEntries(days.map((d) => [d, []]));
  const focus = Object.fromEntries(days.map((d) => [d, 0]));
  const unplaced = [];
  let n = 0;
  const id = (k) => `${k}-${monday}-${(n += 1)}`;
  const wake = toMin(st.wake); const sleep = toMin(st.sleep) || 24 * 60;
  const startOf = (d) => (d === today && input.nowMin != null ? Math.max(wake, Math.ceil(input.nowMin / STEP) * STEP) : wake);
  const open = (d) => d >= today;
  const add = (b, pad = 0) => {
    blocks.push({ status: 'planned', ...b, minutes: toMin(b.end) - toMin(b.start) });
    occ[b.day].push([toMin(b.start) - pad, toMin(b.end) + pad]);
  };

  // 1. Fixed: classes (with travel time around) and busy slots.
  for (const d of days) {
    for (const o of classesOn(input.courses || [], input.academic || {}, d)) {
      add({ id: `class-${o.key}`, day: d, start: o.start, end: o.end, kind: 'class', title: o.course.name, courseId: o.course.id, fixed: true }, Number(st.travelMin) || 0);
    }
    for (const b of st.busy || []) {
      if ((b.days || []).includes(dowOf(d)) && toMin(b.end) > toMin(b.start)) add({ id: `busy-${b.id}-${d}`, day: d, start: b.start, end: b.end, kind: 'busy', title: b.label || 'Occupé', fixed: true });
    }
  }

  const place = (d, len, prefer, from = startOf(d)) => {
    const s = findSlot(occ[d], len, from, sleep, prefer);
    return s == null ? null : { start: toHM(s), end: toHM(s + len) };
  };

  // 2. Habits that have a time: exactly at that time, only if free.
  for (const h of (input.habits || []).filter((x) => !x.archived && x.reminderTime && x.kind !== 'quit' && x.frequency !== 'weekly')) {
    for (const d of days.filter(open)) {
      if (!isHabitDueOn(h, d)) continue;
      const s = toMin(h.reminderTime);
      if (s < startOf(d) || occ[d].some((o) => overlaps([s, s + 15], o))) continue;
      add({ id: id('habit'), day: d, start: toHM(s), end: toHM(s + 15), kind: 'habit', title: h.name, habitId: h.id, fixed: false });
    }
  }

  // 3. Trading windows: as set, trimmed to what is free.
  if (input.trading) {
    for (const t of st.tradingSlots || []) {
      for (const d of days.filter((x) => open(x) && (t.days || []).includes(dowOf(x)))) {
        const a = Math.max(toMin(t.start), startOf(d)); const b = toMin(t.end);
        if (b - a < 30) continue;
        const s = findSlot(occ[d], b - a, a, b, a);
        if (s != null) add({ id: id('trading'), day: d, start: toHM(s), end: toHM(b), kind: 'trading', title: 'Trading', fixed: false });
        else unplaced.push({ title: `Trading ${d}`, minutes: b - a, reason: 'créneau occupé' });
      }
    }
  }

  const load = recentLoad(input, monday);

  // 4. Sport: on the chosen days, near the preferred time; capped by recent weeks.
  let sportDays = days.filter((d) => open(d) && (st.sportDays || []).includes(dowOf(d)));
  if (load.sportCap != null && sportDays.length > load.sportCap) {
    for (const d of sportDays.slice(load.sportCap)) unplaced.push({ title: `Sport ${d}`, minutes: st.sportMin, reason: 'plafond : ce que tu as tenu ces dernières semaines + 10 %' });
    sportDays = sportDays.slice(0, load.sportCap);
  }
  for (const d of sportDays) {
    const len = Number(st.sportMin) || 60;
    const p = place(d, len, toMin(st.sportTime));
    if (p) add({ id: id('sport'), day: d, ...p, kind: 'sport', title: 'Séance de sport', fixed: false });
    else unplaced.push({ title: `Sport ${d}`, minutes: len, reason: 'pas de créneau libre' });
  }

  // 5. Revision sessions from the plan, on their day or earlier in the week.
  let study = revisionPlan({ courses: input.courses || [], settings: acad, today, horizonDays: 21 })
    .filter((x) => x.date >= monday && x.date <= days[6] && x.date >= today);
  const total = study.reduce((a, x) => a + x.minutes, 0);
  if (load.studyCap != null && total > load.studyCap) {
    const k = load.studyCap / total;
    study = study.map((x) => ({ ...x, minutes: Math.max(25, Math.round((x.minutes * k) / 5) * 5) }));
  }
  const maxFocus = Number(st.maxFocusMin) || 180;
  const chunk = Math.max(25, Number(st.chunkMin) || 90);
  for (const x of study) {
    let left = x.minutes;
    const candidates = [x.date, ...days.filter((d) => open(d) && d < x.date).reverse()];
    for (const d of candidates) {
      while (left > 0 && focus[d] < maxFocus) {
        const len = Math.min(left, chunk, maxFocus - focus[d]);
        if (len < 20) break;
        const p = place(d, len, toMin(st.studyFrom));
        if (!p) break;
        add({ id: id('study'), day: d, ...p, kind: 'study', title: `${x.course.name} · ${x.label}`, courseId: x.course.id, note: x.content, fixed: false });
        occ[d].push([toMin(p.end), toMin(p.end) + 15]); // a break after each session
        focus[d] += len; left -= len;
      }
      if (left <= 0) break;
    }
    if (left > 0) unplaced.push({ title: `${x.course.name} · ${x.label}`, minutes: left, reason: 'pas assez de temps libre avant l’évaluation' });
  }

  blocks.sort((a, b) => a.day.localeCompare(b.day) || a.start.localeCompare(b.start));
  const plannedStudy = blocks.filter((b) => b.kind === 'study').reduce((a, b) => a + b.minutes, 0);
  return { blocks, unplaced, caps: { ...load, plannedStudy, plannedSport: blocks.filter((b) => b.kind === 'sport').length } };
}

// Blocks missed (still "planned" after their end) → proposed new places later
// in the same week, in the time still free. Only study and sport move.
export function reorganize(blocks, { today, nowMin, settings }) {
  const st = { ...DEFAULT_PLANNER_SETTINGS, ...(settings || {}) };
  const wake = toMin(st.wake); const sleep = toMin(st.sleep) || 24 * 60;
  const live = blocks.filter((b) => b.status !== 'removed');
  const missed = live.filter((b) => ['study', 'sport'].includes(b.kind) && b.status === 'planned' && (b.day < today || (b.day === today && toMin(b.end) <= nowMin)));
  if (!missed.length) return { moves: [], stuck: [] };
  const lastDay = blocks.reduce((m, b) => (b.day > m ? b.day : m), today);
  const occ = {}; const focus = {};
  for (const b of live) {
    if (missed.includes(b)) continue;
    (occ[b.day] ||= []).push([toMin(b.start), toMin(b.end) + (b.kind === 'study' ? 15 : 0)]);
    if (b.kind === 'study') focus[b.day] = (focus[b.day] || 0) + b.minutes;
  }
  const moves = []; const stuck = [];
  for (const b of missed) {
    let done = false;
    for (let d = today; d <= lastDay && !done; d = addDays(d, 1)) {
      if (b.kind === 'study' && (focus[d] || 0) + b.minutes > (Number(st.maxFocusMin) || 180)) continue;
      const from = d === today ? Math.max(wake, Math.ceil(nowMin / STEP) * STEP) : wake;
      const s = findSlot(occ[d] || [], b.minutes, from, sleep, from);
      if (s == null) continue;
      moves.push({ id: b.id, day: d, start: toHM(s), end: toHM(s + b.minutes) });
      (occ[d] ||= []).push([s, s + b.minutes + 15]);
      if (b.kind === 'study') focus[d] = (focus[d] || 0) + b.minutes;
      done = true;
    }
    if (!done) stuck.push(b.id);
  }
  return { moves, stuck };
}

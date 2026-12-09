import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { uid, todayKey } from '../utils/formatters';
import { GRADE_XP } from '../utils/constants';
import { calculateCourseProgress } from '../utils/course-progress';
import { advance, preview, freshMomentumState, LEARNING_MOMENTUM_CONFIG } from '../utils/momentum';
import { useSkillStore } from './skillStore';
import { toast } from './uiStore';
import { endRecurringEvent, deleteCalendarEvent } from '../services/google-calendar';
import { DEFAULT_ACADEMIC_SETTINGS, EVALUATION_PRESETS, subjectResult, letterFor, isAcademic } from '../utils/academic';
import { resourcesOf } from '../utils/tracks';
import { checkInStatus, ATTENDANCE_STATUS, fmtClock, arriveBy, arrivalError } from '../utils/attendance';

export const useLearningStore = create(
  persist(
    (set, get) => ({
      courses: [],
      momentum: freshMomentumState(), // learning momentum — see utils/momentum.js
      // Academic curriculum (Cursus): grading rules + semesters + modules.
      // Subjects themselves are `courses` with kind: 'academic' and
      // termId / moduleId / coefficient / evaluations[] / slots[].
      academic: { settings: { ...DEFAULT_ACADEMIC_SETTINGS }, terms: [], modules: [] },
      // Class attendance: { 'courseId|slotId|YYYY-MM-DD': { status, at } } — see utils/attendance.js.
      attendance: {},
      // Notes taken right after a class: { 'courseId|slotId|date': { courseId, date, points[], cards, at } }.
      classNotes: {},
      // Weekly review snapshots: { 'YYYY-MM-DD' (Monday): { forecastAvg, onTimeRate, minutes, win, change, at } }.
      weeklyReviews: {},

      addCourse: (data) => {
        const course = {
          ...data,
          id: uid(),
          status: 'active',
          actualGrade: null,
          chapters: (data.chapters || []).map((ch) => ({
            id: uid(),
            axisId: ch.axisId || null,
            title: ch.title,
            url: ch.url || null,
            coefficient: Number(ch.coefficient) || 1,
            checklistItems: (ch.checklistItems || []).map((it) => ({
              id: uid(),
              title: it.title,
              url: it.url || null,
              points: Array.isArray(it.points) ? it.points : [],
              coefficient: Number(it.coefficient) || 1,
              completed: false,
              completedDate: null,
            })),
          })),
          axes: (data.axes || []).map((ax) => ({
            id: ax.id || uid(),
            title: ax.title,
            description: ax.description || '',
            coefficient: Number(ax.coefficient) || 1,
          })),
          readings: data.readings || [],
          assignments: data.assignments || [],
          evaluations: (data.evaluations || []).map((e) => ({ id: uid(), grade: null, date: '', ...e })),
          slots: (data.slots || []).map((sl) => ({ id: uid(), ...sl })),
          createdAt: Date.now(),
        };
        delete course.silent;
        set({ courses: [...get().courses, course] });
        if (!data.silent) toast(`${course.kind === 'academic' ? 'Matière' : 'Cours'} ajouté : ${course.name}`, 'success');
        return course.id;
      },

      // Toggling a task ON records a learning-momentum activity event for today
      // (see utils/momentum.js) — this is the single place that feeds the
      // course score's "reasonable pace" mechanic. Toggling OFF just removes
      // the task's weighted contribution to the raw score; it never touches
      // momentum (unchecking isn't cheating your streak, it's just undoing).
      toggleChecklistItem: (courseId, chapterId, itemId) => {
        let completingNow = false;
        set({
          courses: get().courses.map((c) => {
            if (c.id !== courseId) return c;
            return {
              ...c,
              chapters: c.chapters.map((ch) => {
                if (ch.id !== chapterId) return ch;
                return {
                  ...ch,
                  checklistItems: ch.checklistItems.map((it) => {
                    if (it.id !== itemId) return it;
                    completingNow = !it.completed;
                    return { ...it, completed: !it.completed, completedDate: !it.completed ? Date.now() : null };
                  }),
                };
              }),
            };
          }),
        });
        if (completingNow) set({ momentum: advance(get().momentum, todayKey(), LEARNING_MOMENTUM_CONFIG) });
      },

      // Same momentum bump as completing a checklist item, for activity that
      // legitimately advances a tracked course but isn't itself a checklist
      // tick — currently: engineeringStore.addLabEntry, when a lab entry's
      // free-text "course" field matches a real tracked course name (see the
      // comment there). Exposed as its own action (not exported internals) so
      // another store can record it without reaching into this one's shape.
      recordActivity: () => set({ momentum: advance(get().momentum, todayKey(), LEARNING_MOMENTUM_CONFIG) }),

      // Live learning-momentum multiplier (0.4–1.0) and current streak, reflecting
      // decay accrued since the last completed task even before the next one.
      getLearningMomentum: () => preview(get().momentum, todayKey(), LEARNING_MOMENTUM_CONFIG),

      // The "reasonable score" for one course: raw coefficient-weighted checklist
      // progress, discounted by how consistently you've actually been studying.
      getCourseScore: (course) => Math.round(calculateCourseProgress(course) * get().getLearningMomentum().momentum),

      editCourse: (id, updates) =>
        set({ courses: get().courses.map((c) => (c.id === id ? { ...c, ...updates, updatedAt: Date.now() } : c)) }),
      updateCourse: (id, updates) => get().editCourse(id, updates), // spec alias

      completeCourse: (id, gradeArg) => {
        const course = get().courses.find((c) => c.id === id);
        if (!course) return;
        // Numerically graded subjects: the letter is derived from the final
        // average so GPA / skill XP keep working.
        let grade = gradeArg;
        if (isAcademic(course)) {
          const settings = get().academic.settings;
          grade = letterFor(subjectResult(course, settings).value, settings) || gradeArg || 'C';
        }
        set({
          courses: get().courses.map((c) =>
            c.id === id ? { ...c, status: 'completed', actualGrade: grade, progressPercent: 100, completedAt: Date.now() } : c
          ),
        });
        const xp = GRADE_XP[grade] ?? 0;
        if (xp > 0 && course.linkedSkills?.length) {
          const award = useSkillStore.getState().awardXP;
          for (const skillId of course.linkedSkills) award(skillId, xp, `course: ${course.name}`);
        }
        if (course.googleEventId) endRecurringEvent(course.googleEventId);
        toast(`${course.name} terminé${xp ? ` · +${xp} XP par compétence liée` : ''}`, 'success');
      },

      dropCourse: (id) => {
        const course = get().courses.find((c) => c.id === id);
        set({ courses: get().courses.map((c) => (c.id === id ? { ...c, status: 'dropped' } : c)) });
        if (course?.googleEventId) endRecurringEvent(course.googleEventId);
        toast('Cours abandonné', 'info');
      },

      deleteCourse: (id) => {
        const course = get().courses.find((c) => c.id === id);
        set({ courses: get().courses.filter((c) => c.id !== id) });
        if (course?.googleEventId) deleteCalendarEvent(course.googleEventId);
        toast('Cours supprimé', 'info');
      },

      // Records the Google Calendar event a course's "Schedule sessions" action created.
      setCourseCalendarEvent: (id, { eventId, htmlLink }) =>
        set({ courses: get().courses.map((c) => (c.id === id ? { ...c, googleEventId: eventId, googleEventLink: htmlLink } : c)) }),

      toggleReading: (courseId, index) =>
        set({
          courses: get().courses.map((c) => {
            if (c.id !== courseId) return c;
            const readings = c.readings.map((r, i) => (i === index ? { ...r, completed: !r.completed } : r));
            return { ...c, readings };
          }),
        }),

      addReading: (courseId, reading) =>
        set({
          courses: get().courses.map((c) =>
            c.id === courseId ? { ...c, readings: [...(c.readings || []), { ...reading, completed: false }] } : c
          ),
        }),

      reopenCourse: (id) =>
        set({ courses: get().courses.map((c) => (c.id === id ? { ...c, status: 'active', completedAt: null, actualGrade: null } : c)) }),

      // ── Cursus (academic) ──
      updateAcademicSettings: (updates) =>
        set({ academic: { ...get().academic, settings: { ...get().academic.settings, ...updates } } }),

      addTerm: (data) => {
        const term = { id: uid(), name: data.name || 'Semestre', year: data.year || '', startDate: data.startDate || '', endDate: data.endDate || '', midtermsDate: data.midtermsDate || '', createdAt: Date.now() };
        const a = get().academic;
        set({ academic: { ...a, terms: [...a.terms, term], settings: { ...a.settings, activeTermId: term.id } } });
        return term.id;
      },
      editTerm: (id, updates) => {
        const a = get().academic;
        set({ academic: { ...a, terms: a.terms.map((t) => (t.id === id ? { ...t, ...updates } : t)) } });
      },
      // Deleting a semester keeps its subjects (they become unfiled) — grades are never lost silently.
      deleteTerm: (id) => {
        const a = get().academic;
        const terms = a.terms.filter((t) => t.id !== id);
        set({
          academic: {
            ...a,
            terms,
            modules: a.modules.filter((m) => m.termId !== id),
            settings: { ...a.settings, activeTermId: a.settings.activeTermId === id ? terms[terms.length - 1]?.id || null : a.settings.activeTermId },
          },
          courses: get().courses.map((c) => (c.termId === id ? { ...c, termId: null, moduleId: null } : c)),
        });
      },
      setActiveTerm: (id) => get().updateAcademicSettings({ activeTermId: id }),
      // « Recopier ce semestre » (chantier 9): same modules, subjects, evaluation
      // split and plan, without grades, dates, attendance or done tasks.
      duplicateTerm: (id, name) => {
        const a = get().academic;
        const src = a.terms.find((t) => t.id === id);
        if (!src) return null;
        const term = { id: uid(), name: name || `${src.name} (copie)`, year: '', startDate: '', endDate: '', midtermsDate: '', createdAt: Date.now() };
        const moduleIds = {};
        const modules = a.modules.filter((m) => m.termId === id).map((m) => { const nm = { ...m, id: uid(), termId: term.id }; moduleIds[m.id] = nm.id; return nm; });
        const courses = get().courses.filter((c) => c.termId === id && c.status !== 'dropped').map((c) => {
          const axisMap = {};
          const axes = (c.axes || []).map((ax) => {
            const nextId = uid();
            axisMap[ax.id] = nextId;
            return { ...ax, id: nextId };
          });
          return {
            ...c,
            id: uid(), termId: term.id, moduleId: c.moduleId ? moduleIds[c.moduleId] || null : null,
            status: 'active', actualGrade: null, targetGrade: null, completedAt: null, googleEventLink: null, updatedAt: Date.now(), createdAt: Date.now(),
            slots: [], folderUrl: null,
            axes,
            evaluations: (c.evaluations || []).map((ev) => ({ ...ev, id: uid(), grade: null, retakeGrade: null, date: '' })),
            chapters: (c.chapters || []).map((ch) => ({ ...ch, id: uid(), axisId: ch.axisId ? axisMap[ch.axisId] || null : null, checklistItems: (ch.checklistItems || []).map((it) => ({ ...it, id: uid(), points: Array.isArray(it.points) ? [...it.points] : [], completed: false, completedDate: null })) })),
            resources: [],
          };
        });
        set({ academic: { ...a, terms: [...a.terms, term], modules: [...a.modules, ...modules], settings: { ...a.settings, activeTermId: term.id } }, courses: [...get().courses, ...courses] });
        return { termId: term.id, courses: courses.length };
      },

      addModule: (data) => {
        const a = get().academic;
        const module = {
          id: uid(), termId: data.termId, name: data.name || 'Module', coefficient: Number(data.coefficient) || 1,
          credits: data.credits === '' || data.credits == null ? null : Number(data.credits),
          order: a.modules.filter((m) => m.termId === data.termId).length,
        };
        set({ academic: { ...a, modules: [...a.modules, module] } });
        return module.id;
      },
      editModule: (id, updates) => {
        const a = get().academic;
        set({ academic: { ...a, modules: a.modules.map((m) => (m.id === id ? { ...m, ...updates } : m)) } });
      },
      deleteModule: (id) => {
        const a = get().academic;
        set({
          academic: { ...a, modules: a.modules.filter((m) => m.id !== id) },
          courses: get().courses.map((c) => (c.moduleId === id ? { ...c, moduleId: null } : c)),
        });
      },

      // Bulk import of subjects into a semester (modules created on the fly by name).
      importSubjects: (termId, rows, presetKey) => {
        const preset = EVALUATION_PRESETS.find((p) => p.key === presetKey) || EVALUATION_PRESETS[0];
        const moduleIds = {};
        for (const r of rows) {
          let moduleId = null;
          if (r.module) {
            const key = r.module.toLowerCase();
            const existing = get().academic.modules.find((m) => m.termId === termId && m.name.toLowerCase() === key);
            moduleId = existing?.id || moduleIds[key] || get().addModule({ termId, name: r.module });
            moduleIds[key] = moduleId;
          }
          get().addCourse({
            kind: 'academic', silent: true, name: r.name, termId, moduleId,
            coefficient: r.coefficient || 1, credits: r.credits ?? 0,
            institution: get().academic.settings.institution || '', professor: '',
            targetGrade: null, linkedSkills: [], chapters: [],
            evaluations: preset.evals.map(([type, name, weight]) => ({ type, name, weight })),
          });
        }
        toast(`${rows.length} matière(s) ajoutée(s)`, 'success');
      },

      // Same evaluation split for every subject of a semester. Subjects that
      // already have a grade keep theirs (never overwrite results silently).
      applyEvaluationPreset: (termId, presetKey) => {
        const preset = EVALUATION_PRESETS.find((p) => p.key === presetKey);
        if (!preset) return;
        let applied = 0; const skipped = [];
        set({
          courses: get().courses.map((c) => {
            if (!isAcademic(c) || c.termId !== termId) return c;
            if ((c.evaluations || []).some((e) => e.grade != null && e.grade !== '')) { skipped.push(c.name); return c; }
            applied += 1;
            return { ...c, evaluations: preset.evals.map(([type, name, weight]) => ({ id: uid(), type, name, weight, date: '', grade: null })), updatedAt: Date.now() };
          }),
        });
        get().updateAcademicSettings({ defaultEvalPreset: presetKey });
        toast(`${preset.label} appliqué à ${applied} matière(s)${skipped.length ? ` · ${skipped.length} déjà notée(s) inchangée(s)` : ''}`, 'success');
      },

      // Timetable import: one row per weekly slot. Rows sharing a subject name are
      // grouped; a subject already in the semester gets the new slots (identical
      // day+start skipped, so re-importing is harmless) instead of a duplicate.
      importTimetable: (termId, rows, presetKey) => {
        const preset = EVALUATION_PRESETS.find((p) => p.key === presetKey) || EVALUATION_PRESETS[0];
        const groups = new Map();
        for (const r of rows) {
          const key = r.name.toLowerCase();
          if (!groups.has(key)) groups.set(key, { name: r.name, professor: r.professor, slots: [] });
          const g = groups.get(key);
          if (!g.professor && r.professor) g.professor = r.professor;
          g.slots.push({ day: r.day, start: r.start, end: r.end, kind: r.kind, room: r.room });
        }
        let created = 0; let added = 0;
        for (const g of groups.values()) {
          const existing = get().courses.find((c) => isAcademic(c) && c.termId === termId && c.name.toLowerCase() === g.name.toLowerCase());
          if (existing) {
            const fresh = g.slots.filter((s) => !(existing.slots || []).some((x) => Number(x.day) === s.day && x.start === s.start));
            added += fresh.length;
            set({
              courses: get().courses.map((c) => (c.id === existing.id ? {
                ...c,
                professor: c.professor || g.professor,
                slots: [...(c.slots || []), ...fresh.map((s) => ({ id: uid(), ...s }))],
              } : c)),
            });
          } else {
            get().addCourse({
              kind: 'academic', silent: true, name: g.name, termId, moduleId: null,
              coefficient: 1, credits: 0,
              institution: get().academic.settings.institution || '', professor: g.professor,
              targetGrade: null, linkedSkills: [], chapters: [],
              evaluations: preset.evals.map(([type, name, weight]) => ({ type, name, weight })),
              slots: g.slots,
            });
            created += 1; added += g.slots.length;
          }
        }
        toast(`${added} créneau(x) importé(s)${created ? ` · ${created} matière(s) créée(s)` : ''}`, 'success');
      },

      // Evaluations (CC, partiel, examen…) of a subject.
      addEvaluation: (courseId, ev) =>
        set({ courses: get().courses.map((c) => (c.id === courseId ? { ...c, evaluations: [...(c.evaluations || []), { id: uid(), type: 'cc', name: '', weight: 0, date: '', grade: null, ...ev }], updatedAt: Date.now() } : c)) }),
      editEvaluation: (courseId, evId, updates) =>
        set({ courses: get().courses.map((c) => (c.id === courseId ? { ...c, evaluations: (c.evaluations || []).map((e) => (e.id === evId ? { ...e, ...updates } : e)), updatedAt: Date.now() } : c)) }),
      deleteEvaluation: (courseId, evId) =>
        set({ courses: get().courses.map((c) => (c.id === courseId ? { ...c, evaluations: (c.evaluations || []).filter((e) => e.id !== evId) } : c)) }),

      // ── Attendance ──
      // "Je suis en salle": on time when done `arriveBeforeMin` before the start.
      // Check in with the time the student was really in the room (defaults to
      // now). Also used to edit that time later: the status follows the time.
      checkInClass: (occ, arrivedMs = Date.now()) => {
        if (arrivalError(occ, arrivedMs)) return;
        const prev = get().attendance[occ.key];
        const status = checkInStatus(occ, get().academic.settings, arrivedMs);
        set({ attendance: { ...get().attendance, [occ.key]: { status, at: arrivedMs, checkedAt: Date.now() } } });
        if (status === 'on_time') {
          if (prev?.status !== 'on_time') get().recordActivity();
          toast(`${prev ? 'Heure corrigée' : 'Présent'} : à l’heure (${fmtClock(arrivedMs)}) ✓`, 'success');
        } else {
          toast(`En retard : en salle à ${fmtClock(arrivedMs)}, il fallait être là à ${fmtClock(arriveBy(occ, get().academic.settings))}`, 'info');
        }
      },
      saveClassNotes: (occ, points, cards = 0) => {
        const clean = points.map((p) => p.trim()).filter(Boolean);
        if (!clean.length && !cards) return;
        const prev = get().classNotes[occ.key];
        set({ classNotes: { ...get().classNotes, [occ.key]: { courseId: occ.course.id, date: occ.date, points: clean, cards: (prev?.cards || 0) + cards, at: Date.now() } } });
        get().recordActivity();
      },
      saveWeeklyReview: (weekStart, data) => {
        set({ weeklyReviews: { ...get().weeklyReviews, [weekStart]: { ...data, at: Date.now() } } });
        toast('Semaine close — bon courage pour la suivante 💪', 'success');
      },
      deleteClassNotes: (key) => { const n = { ...get().classNotes }; delete n[key]; set({ classNotes: n }); },

      // Manual correction (status null = back to automatic).
      setAttendance: (key, status) => {
        const next = { ...get().attendance };
        if (!status) delete next[key];
        else if (ATTENDANCE_STATUS[status]) next[key] = { status, at: Date.now(), manual: true };
        set({ attendance: next });
      },

      // Weekly timetable slots of a subject.
      addSlot: (courseId, slot) =>
        set({ courses: get().courses.map((c) => (c.id === courseId ? { ...c, slots: [...(c.slots || []), { id: uid(), day: 1, start: '08:30', end: '10:30', kind: 'Cours', room: '', ...slot }] } : c)) }),
      editSlot: (courseId, slotId, updates) =>
        set({ courses: get().courses.map((c) => (c.id === courseId ? { ...c, slots: (c.slots || []).map((sl) => (sl.id === slotId ? { ...sl, ...updates } : sl)) } : c)) }),
      deleteSlot: (courseId, slotId) =>
        set({ courses: get().courses.map((c) => (c.id === courseId ? { ...c, slots: (c.slots || []).filter((sl) => sl.id !== slotId) } : c)) }),

      // ── Resources (books from the Library, videos, courses, links…) ──
      // Materialises legacy `readings` into `resources` on first write.
      addResource: (courseId, res) =>
        set({ courses: get().courses.map((c) => (c.id === courseId ? { ...c, resources: [...resourcesOf(c), { id: uid(), type: 'link', status: 'todo', url: '', ...res, addedAt: Date.now() }] } : c)) }),
      editResource: (courseId, resId, updates) =>
        set({ courses: get().courses.map((c) => (c.id === courseId ? { ...c, resources: resourcesOf(c).map((r) => (r.id === resId ? { ...r, ...updates } : r)) } : c)) }),
      deleteResource: (courseId, resId) =>
        set({ courses: get().courses.map((c) => (c.id === courseId ? { ...c, resources: resourcesOf(c).filter((r) => r.id !== resId) } : c)) }),

      // Track level (CEFR for languages) — history kept for the progress timeline.
      setTrackLevel: (courseId, level) => {
        set({
          courses: get().courses.map((c) => (c.id === courseId
            ? { ...c, level, levelHistory: [...(c.levelHistory || []), { level, date: todayKey() }], updatedAt: Date.now() }
            : c)),
        });
        get().recordActivity();
        toast(`Nouveau niveau : ${level} 🎉`, 'success');
      },

      resetAll: () => set({ attendance: {}, classNotes: {}, weeklyReviews: {}, courses: [], momentum: freshMomentumState(), academic: { settings: { ...DEFAULT_ACADEMIC_SETTINGS }, terms: [], modules: [] } }),
    }),
    {
      name: 'audax-learning',
      // Deep-merge `academic` so older saves without it (or without newer
      // settings keys) pick up the defaults.
      merge: (persisted, current) => ({
        ...current,
        ...persisted,
        academic: {
          ...current.academic,
          ...(persisted?.academic || {}),
          settings: { ...current.academic.settings, ...(persisted?.academic?.settings || {}) },
        },
      }),
    }
  )
);

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateAxisProgress, calculateChapterProgress, calculateCourseProgress } from '../src/utils/course-progress.js';
import { nextTaskOf } from '../src/utils/study.js';
import { useLearningStore } from '../src/store/learningStore.js';

test('calculateAxisProgress, calculateChapterProgress and calculateCourseProgress compute weighted progress across axes', () => {
  const course = {
    axes: [
      { id: 'ax1', title: 'Axe 1' },
      { id: 'ax2', title: 'Axe 2' },
    ],
    chapters: [
      {
        id: 'ch1',
        axisId: 'ax1',
        coefficient: 1,
        checklistItems: [
          { id: 'i1', title: 'S1.1', coefficient: 1, completed: true },
          { id: 'i2', title: 'S1.2', coefficient: 1, completed: false },
        ],
      },
      {
        id: 'ch2',
        axisId: 'ax2',
        coefficient: 1,
        checklistItems: [
          { id: 'i3', title: 'S2.1', coefficient: 1, completed: true },
        ],
      },
      {
        id: 'ch3',
        axisId: null,
        coefficient: 1,
        checklistItems: [
          { id: 'i4', title: 'Extra', coefficient: 1, completed: false },
        ],
      },
    ],
  };

  assert.deepEqual(calculateChapterProgress(course.chapters[0]), { pct: 50, done: 1, total: 2, weight: 2, doneWeight: 1 });
  assert.deepEqual(calculateAxisProgress(course, 'ax1'), { pct: 50, done: 1, total: 2, chapterCount: 1 });
  assert.deepEqual(calculateAxisProgress(course, 'ax2'), { pct: 100, done: 1, total: 1, chapterCount: 1 });
  assert.deepEqual(calculateAxisProgress(course, 'missing'), { pct: 0, done: 0, total: 0, chapterCount: 0 });
  assert.equal(calculateCourseProgress(course), 50);
});

test('nextTaskOf orders by axes first, then ungrouped chapters', () => {
  const course = {
    axes: [
      { id: 'ax1', title: 'Axe 1' },
      { id: 'ax2', title: 'Axe 2' },
    ],
    chapters: [
      { id: 'ch-free', axisId: null, title: 'Hors axe', checklistItems: [{ id: 'f1', title: 'Libre', completed: false }] },
      { id: 'ch2', axisId: 'ax2', title: 'Chap 2', checklistItems: [{ id: 's2', title: 'Sec 2', completed: false }] },
      { id: 'ch1', axisId: 'ax1', title: 'Chap 1', checklistItems: [{ id: 's1', title: 'Sec 1', completed: false }] },
    ],
  };
  const first = nextTaskOf(course);
  assert.equal(first.axis.id, 'ax1');
  assert.equal(first.chapter.id, 'ch1');
  assert.equal(first.item.id, 's1');

  course.chapters[2].checklistItems[0].completed = true;
  const second = nextTaskOf(course);
  assert.equal(second.axis.id, 'ax2');
  assert.equal(second.chapter.id, 'ch2');

  course.chapters[1].checklistItems[0].completed = true;
  const third = nextTaskOf(course);
  assert.equal(third.axis, null);
  assert.equal(third.chapter.id, 'ch-free');
});

test('learningStore addCourse and duplicateTerm preserve axes, axisId, and points', () => {
  const s = useLearningStore;
  s.getState().resetAll();
  const t1 = s.getState().addTerm({ name: 'S1' });
  const cId = s.getState().addCourse({
    name: 'Finance',
    kind: 'academic',
    termId: t1,
    silent: true,
    axes: [{ id: 'ax-src', title: 'Axe 1', description: 'Bloc 1', coefficient: 1.5 }],
    chapters: [
      {
        axisId: 'ax-src',
        title: 'Chapitre 1',
        checklistItems: [{ title: 'Section 1.1', points: ['Point A', 'Point B'] }],
      },
    ],
  });

  const saved = s.getState().courses.find((c) => c.id === cId);
  assert.equal(saved.axes.length, 1);
  assert.equal(saved.axes[0].id, 'ax-src');
  assert.equal(saved.chapters[0].axisId, 'ax-src');
  assert.deepEqual(saved.chapters[0].checklistItems[0].points, ['Point A', 'Point B']);

  const dup = s.getState().duplicateTerm(t1, 'S2');
  const copy = s.getState().courses.find((c) => c.termId === dup.termId);
  assert.equal(copy.axes.length, 1);
  assert.notEqual(copy.axes[0].id, 'ax-src');
  assert.equal(copy.chapters[0].axisId, copy.axes[0].id);
  assert.deepEqual(copy.chapters[0].checklistItems[0].points, ['Point A', 'Point B']);
});

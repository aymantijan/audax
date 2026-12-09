// Course progress = coefficient-weighted average of chapter progress.
// Chapter progress = coefficient-weighted checklist completion.
// Returns 0-100 (rounded to nearest whole percent, per spec).
export function calculateChapterProgress(chapter) {
  const items = chapter?.checklistItems || [];
  const weight = items.reduce((s, it) => s + (Number(it.coefficient) || 1), 0);
  const doneWeight = items.reduce((s, it) => s + (it.completed ? Number(it.coefficient) || 1 : 0), 0);
  const done = items.filter((it) => it.completed).length;
  const pct = weight === 0 ? 0 : Math.round((doneWeight / weight) * 100);
  return { pct, done, total: items.length, weight, doneWeight };
}

export function calculateAxisProgress(course, axisId) {
  const chapters = (course?.chapters || []).filter((ch) => ch.axisId === axisId);
  if (!chapters.length) return { pct: 0, done: 0, total: 0, chapterCount: 0 };
  let totalCoeff = 0;
  let weighted = 0;
  let done = 0;
  let total = 0;
  for (const ch of chapters) {
    const { weight, doneWeight, done: chDone, total: chTotal } = calculateChapterProgress(ch);
    const chPct = weight === 0 ? 0 : (doneWeight / weight) * 100;
    const coeff = Number(ch.coefficient) || 1;
    totalCoeff += coeff;
    weighted += chPct * coeff;
    done += chDone;
    total += chTotal;
  }
  const pct = totalCoeff ? Math.round(weighted / totalCoeff) : 0;
  return { pct, done, total, chapterCount: chapters.length };
}

export function calculateCourseProgress(course) {
  const chapters = course?.chapters || [];
  if (!chapters.length) return Number(course?.progressPercent) || 0; // pre-chapters courses
  const chapterProgresses = chapters.map((ch) => {
    const { weight, doneWeight } = calculateChapterProgress(ch);
    const progress = weight === 0 ? 0 : (doneWeight / weight) * 100;
    return { progress, coefficient: Number(ch.coefficient) || 1 };
  });
  const totalCoeff = chapterProgresses.reduce((s, c) => s + c.coefficient, 0);
  if (!totalCoeff) return 0;
  const weighted = chapterProgresses.reduce((s, c) => s + c.progress * c.coefficient, 0);
  return Math.round(weighted / totalCoeff);
}

// Suggested grade from progress at completion time.
export function gradeForProgress(progress) {
  if (progress >= 90) return 'A';
  if (progress >= 85) return 'B+';
  if (progress >= 75) return 'B';
  if (progress >= 70) return 'C+';
  if (progress >= 60) return 'C';
  if (progress >= 50) return 'D';
  return 'F';
}

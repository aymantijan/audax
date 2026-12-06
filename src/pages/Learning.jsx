import { useSearchParams } from 'react-router-dom';
import { Sun, GraduationCap, CalendarDays, CalendarClock, Library, BookOpen, Brain, Compass } from 'lucide-react';
import { useFlashcardStore, buildQueue } from '../store/flashcardStore';
import { useLearningStore } from '../store/learningStore';
import { SegmentedTabs, useAcademicSettings } from '../components/learning/design';
import TodayView from '../components/learning/TodayView';
import CursusView from '../components/learning/CursusView';
import TimetableView from '../components/learning/TimetableView';
import ExamsView from '../components/learning/ExamsView';
import CoursesView from '../components/learning/CoursesView';
import ReviewView from '../components/learning/ReviewView';
import TracksView from '../components/learning/TracksView';
import Readings from './Readings';
import { upcomingEvaluations, normGrade, isAcademic } from '../utils/academic';
import { useAuthStore } from '../store/authStore';
import { todayKey } from '../utils/formatters';

const TABS = [
  { key: 'today', label: 'Aujourd’hui', icon: Sun, Component: TodayView },
  { key: 'cursus', label: 'Cursus', icon: GraduationCap, Component: CursusView },
  { key: 'tracks', label: 'Parcours', icon: Compass, Component: TracksView },
  { key: 'timetable', label: 'Emploi du temps', icon: CalendarDays, Component: TimetableView },
  { key: 'exams', label: 'Évaluations', icon: CalendarClock, Component: ExamsView },
  { key: 'review', label: 'Révisions', icon: Brain, Component: ReviewView },
  { key: 'readings', label: 'Lectures', icon: BookOpen, Component: () => <Readings embedded /> },
  { key: 'courses', label: 'Tous les cours', icon: Library, Component: CoursesView },
];

export default function Learning() {
  const [params, setParams] = useSearchParams();
  const courses = useLearningStore((s) => s.courses);
  const settings = useAcademicSettings();
  // Not a student (E2): learning outside school comes first — tracks
  // (a language, an instrument, the driving code…), readings and reviews; the
  // school tabs move to the end.
  const situation = useAuthStore((st) => st.user?.situation);
  const student = situation === 'student' || situation === 'training' || courses.some(isAcademic);
  const ordered = student ? TABS : [...TABS.filter((t) => ['tracks', 'readings', 'review'].includes(t.key)), ...TABS.filter((t) => !['tracks', 'readings', 'review'].includes(t.key))];
  const tab = ordered.find((t) => t.key === params.get('tab')) || ordered[0];
  const Active = tab.Component;

  const today = todayKey();
  const upcomingCount = upcomingEvaluations(courses, today).filter((x) => !x.past && normGrade(x.ev, settings) == null).length;
  const activeCount = courses.filter((c) => c.status === 'active').length;
  const fc = useFlashcardStore();
  const reviewCount = buildQueue({ cards: fc.cards, decks: fc.decks, reviewLog: fc.reviewLog, settings: fc.settings }).length;
  // Hide the duplicate 'readings' tab from the inner bar (already in PoleSubNav above), unless opened via ?tab=readings
  const visibleTabs = ordered.filter((t) => t.key !== 'readings' || tab.key === 'readings');
  const tabs = visibleTabs.map((t) => ({
    ...t,
    count: t.key === 'exams' ? upcomingCount || null : t.key === 'courses' ? activeCount || null : t.key === 'review' ? reviewCount || null : null,
  }));

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-ink">Apprentissage</h1>
          <p className="text-mute text-sm mt-1">{student ? 'Études, parcours et lectures : notes, échéances, révisions et progression au même endroit.' : 'Ce que tu apprends : une langue, un instrument, le code de la route, une compétence, tes lectures.'}</p>
        </div>
      </div>
      <SegmentedTabs tabs={tabs} value={tab.key} onChange={(k) => setParams(k === ordered[0].key ? {} : { tab: k }, { replace: true })} />
      <div key={tab.key} className="animate-in">
        <Active />
      </div>
    </div>
  );
}

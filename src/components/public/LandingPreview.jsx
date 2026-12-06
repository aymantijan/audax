import { useState } from 'react';
import { Check, Droplets, Flame, Plus, Sparkles } from 'lucide-react';
import { ProgressRing } from '../common/ui';
import { t } from '../../i18n';

const initialHabits = () => [
  { id: 'walk', label: t('Marcher 20 minutes'), streak: 6, done: true },
  { id: 'water', label: t('Boire 2 L d’eau'), streak: 4, done: false },
  { id: 'read', label: t('Lire 15 minutes'), streak: 8, done: false },
];

// Live interactive miniature of the Aujourd'hui screen on /decouvrir, so
// visitors can tick habits, add water and feel the UI before signing up.
export default function LandingPreview() {
  const [habits, setHabits] = useState(initialHabits);
  const [popId, setPopId] = useState(null);
  const [waterMl, setWaterMl] = useState(1250);
  const [mood, setMood] = useState('good');

  const moods = [
    { key: 'great', label: t('En forme') },
    { key: 'good', label: t('Bien') },
    { key: 'tired', label: t('Fatigué') },
  ];

  const doneCount = habits.filter((h) => h.done).length;
  const toggleHabit = (id) => {
    setPopId(id);
    setHabits((list) => list.map((h) => (h.id === id ? { ...h, done: !h.done } : h)));
  };
  const addWater = () => setWaterMl((v) => (v >= 2000 ? 250 : v + 250));
  const waterPct = Math.min(100, Math.round((waterMl / 2000) * 100));

  return (
    <div className="relative">
      <div
        className="pointer-events-none absolute -inset-4 rounded-3xl opacity-35 blur-2xl"
        style={{ background: 'radial-gradient(circle at 60% 30%, color-mix(in srgb, var(--accent-primary) 28%, transparent), transparent 70%)' }}
        aria-hidden="true"
      />
      <div className="relative rounded-3xl border border-line bg-card p-5 sm:p-6 glow space-y-4">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-line">
          <div>
            <div className="text-xs font-medium text-accent flex items-center gap-1.5">
              <Sparkles size={13} /> {t('Aujourd’hui')}
            </div>
            <div className="text-lg font-bold text-ink mt-0.5">{t('Ta journée en un coup d’œil')}</div>
            <div className="text-xs text-mute mt-0.5">
              {doneCount === habits.length
                ? t('Toutes tes habitudes du jour sont faites.')
                : t('{done} sur {total} habitudes cochées', { done: doneCount, total: habits.length })}
            </div>
          </div>
          <ProgressRing value={doneCount} max={habits.length} size={68} stroke={6} label={`${doneCount}/${habits.length}`} />
        </div>

        <div className="space-y-2">
          {habits.map((h) => {
            const streak = h.streak + (h.done ? 1 : 0);
            return (
              <button
                key={h.id}
                type="button"
                aria-pressed={h.done}
                onClick={() => toggleHabit(h.id)}
                className={`btn-press w-full flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left cursor-pointer ${
                  h.done ? 'border-accent/35 bg-accent/8' : 'border-line bg-surface/60 hover:border-accent/50'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                      h.done ? 'bg-accent border-accent text-on-accent' : 'border-line bg-card text-transparent'
                    } ${popId === h.id ? 'check-pop' : ''}`}
                  >
                    <Check size={14} strokeWidth={2.5} />
                  </span>
                  <span className={`text-sm font-medium truncate transition-colors ${h.done ? 'text-mute line-through' : 'text-ink'}`}>
                    {h.label}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-card border border-line px-2 py-0.5 text-xs font-data text-mute shrink-0">
                  <Flame size={12} style={{ color: 'var(--domain-habits)' }} /> {streak} {t('j')}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid sm:grid-cols-2 gap-3 pt-1">
          <div className="rounded-2xl border border-line bg-surface/60 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-ink flex items-center gap-1.5">
                <Droplets size={14} className="text-accent" /> {t('Eau du jour')}
              </span>
              <span className="text-xs font-data font-semibold text-ink">{(waterMl / 1000).toFixed(2).replace('.', ',')} / 2 L</span>
            </div>
            <div className="h-2 rounded-full bg-card overflow-hidden mb-2.5">
              <div className="h-full rounded-full transition-all duration-300" style={{ width: `${waterPct}%`, background: 'var(--domain-health)' }} />
            </div>
            <button
              type="button"
              onClick={addWater}
              className="btn-press w-full inline-flex items-center justify-center gap-1 rounded-xl border border-line bg-card px-2.5 py-1.5 text-xs font-medium text-ink hover:border-accent cursor-pointer"
            >
              <Plus size={13} /> + 250 ml
            </button>
          </div>

          <div className="rounded-2xl border border-line bg-surface/60 p-3">
            <div className="text-xs font-medium text-ink mb-2">{t('Énergie ce matin')}</div>
            <div className="flex flex-wrap gap-1.5">
              {moods.map((m) => {
                const active = mood === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMood(m.key)}
                    className={`btn-press flex-1 rounded-xl border px-2 py-1.5 text-xs font-medium cursor-pointer ${
                      active ? 'border-accent bg-accent/10 text-accent' : 'border-line bg-card text-mute hover:text-ink'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="text-xs text-mute text-center pt-1">{t('Touche une case pour essayer en direct.')}</p>
      </div>
    </div>
  );
}

import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Moon, BedDouble, AlarmClock, RotateCcw } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell } from 'recharts';
import { useHabitStore } from '../../store/habitStore';
import { useHealthStore } from '../../store/healthStore';
import { useProgramStore } from '../../store/programStore';
import { SLEEP_BAND_COLOR } from '../../utils/sleep-quality';
import { todayKey } from '../../utils/formatters';
import { Card, Button, EmptyState, Input } from '../../components/common/ui';
import { tooltipStyle } from '../../components/common/chart-theme';


const TIER_COPY = {
  high: { label: 'Grosse journée d\'entraînement', color: 'var(--warning)', note: "Ta charge d'aujourd'hui (Muscu + Cardio + Sport) est nettement au-dessus de ta moyenne récente — la littérature sur les athlètes situe le besoin réel de récupération plutôt entre 9 et 10h ces jours-là, contre 7-9h en général." },
  normal: { label: 'Journée d\'entraînement normale', color: 'var(--accent-primary)', note: "Charge dans ta moyenne habituelle — vise 7,5 à 9h cette nuit pour bien récupérer." },
  light: { label: 'Journée légère', color: 'var(--text-secondary)', note: "Charge en dessous de ta moyenne récente — vise plutôt le bas de la fourchette ci-dessus." },
  planned: { label: 'Séance prévue aujourd\'hui', color: 'var(--accent-primary)', note: "Tu n'as pas encore enregistré ta séance du jour, mais ton programme prévoit de l'entraînement aujourd'hui — la cible de sommeil anticipe déjà ta récupération de ce soir." },
  recovery: { label: 'Récupération post-entraînement', color: 'var(--accent-primary)', note: "Pas de séance aujourd'hui, mais tu t'es entraîné sur les 1 à 3 derniers jours — la récupération musculaire et nerveuse s'étale sur 24 à 72h, d'où une cible de sommeil relevée ce soir." },
  rest: { label: 'Jour de repos', color: 'var(--text-secondary)', note: "Aucune séance enregistrée sur les 3 derniers jours." },
};

// Sleep is entered once per day on the Habits page's morning check-in (bedtime +
// wake time → auto-scored) — reused here rather than duplicated, since burnout.js
// and the synergy score already depend on that single entry point.
export default function SleepTracker() {
  const energyLogs = useHabitStore((s) => s.energyLogs);
  const { getSleepWindow, getSleepTarget, healthProfile, setHealthProfile, getPregnancyInfo } = useHealthStore();
  const activeProgram = useProgramStore((s) => s.activeProgram);
  const phases = useProgramStore((s) => s.phases);
  const weeklyByPhase = useProgramStore((s) => s.weeklyByPhase);
  const getScheduleForDate = useProgramStore((s) => s.getScheduleForDate);
  const navigate = useNavigate();

  const today = todayKey();
  const plannedSessions = useMemo(() => {
    if (!activeProgram) return [];
    return getScheduleForDate(today) || [];
  }, [activeProgram, phases, weeklyByPhase, getScheduleForDate, today]);

  const programDaysPerWeek = useMemo(() => {
    if (!activeProgram || !phases?.length) return null;
    const phase = phases.find((p) => p.start_date <= today && p.end_date >= today) || phases[0];
    const weekly = phase ? weeklyByPhase[phase.id] || [] : [];
    const count = weekly.filter((d) => !d.is_rest_day && (d.session_ids || []).length > 0).length;
    return count > 0 ? count : null;
  }, [activeProgram, phases, weeklyByPhase, today]);

  const window_ = getSleepWindow();
  const target = getSleepTarget({ plannedSessions, programDaysPerWeek });
  const tierInfo = TIER_COPY[target.tier] || TIER_COPY.rest;
  const pregnancyInfo = getPregnancyInfo();
  const wakeSourceLabel =
    target.wakeTimeSource === 'custom'
      ? `réveil visé ${target.wakeTimeUsed}`
      : target.wakeTimeSource === 'recent'
      ? `réveil récent ${target.wakeTimeUsed}`
      : `réveil habituel ${target.wakeTimeUsed} inchangé`;
  const lifeStageSleepNote =
    pregnancyInfo?.trimester === 3
      ? "3e trimestre : le sommeil continu est souvent plus difficile (inconfort physique, envies fréquentes) — la durée cible reste la même, mais des réveils fréquents ne sont pas un échec de discipline."
      : healthProfile.lifeStage === 'perimenopause' || healthProfile.lifeStage === 'menopause'
      ? "Les bouffées de chaleur nocturnes perturbent souvent la continuité du sommeil à cette période — si le score de qualité baisse sans changement d'habitudes, ce n'est probablement pas lié à ce que tu contrôles directement."
      : null;

  const history = useMemo(
    () =>
      [...energyLogs]
        .sort((a, b) => (a.date > b.date ? 1 : -1))
        .slice(-7)
        .map((l) => ({
          date: l.date.slice(5),
          score: l.sleepData?.sleepQualityScore ?? 0,
          hours: l.sleepData?.sleepHours ?? 0,
          band: l.sleepData?.sleepQualityScore >= 9 ? 'excellent' : l.sleepData?.sleepQualityScore >= 7 ? 'good' : l.sleepData?.sleepQualityScore >= 5 ? 'poor' : 'critical',
        })),
    [energyLogs]
  );

  const avg = history.length ? Math.round((history.reduce((a, h) => a + h.score, 0) / history.length) * 10) / 10 : null;

  return (
    <div className="space-y-6">
      <Card title="Sommeil recommandé ce soir" action={<span className="text-xs font-medium" style={{ color: tierInfo.color }}>{tierInfo.label}</span>}>
        <div className="flex items-center justify-between gap-6 flex-wrap">
          <div className="flex items-center gap-6 flex-wrap">
            <div className="flex items-center gap-2">
              <Moon size={20} className="text-accent shrink-0" />
              <div>
                <div className="text-xl font-bold">{target.targetMin}–{target.targetMax}h</div>
                <div className="text-xs text-mute">cette nuit</div>
              </div>
            </div>
            {target.bedtimeSuggestion && (
              <div className="flex items-center gap-2">
                <BedDouble size={20} className="text-accent shrink-0" />
                <div>
                  <div className="text-xl font-bold">{target.bedtimeSuggestion}</div>
                  <div className="text-xs text-mute">coucher suggéré ({wakeSourceLabel})</div>
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <AlarmClock size={16} className="text-mute shrink-0" />
            <label className="text-xs text-mute whitespace-nowrap" htmlFor="wake-time-target">Réveil cible</label>
            <Input
              id="wake-time-target"
              type="time"
              className="w-28"
              value={healthProfile.wakeTimeTarget || target.wakeTimeUsed || ''}
              onChange={(e) => setHealthProfile({ wakeTimeTarget: e.target.value || null })}
            />
            {healthProfile.wakeTimeTarget && (
              <button
                type="button"
                onClick={() => setHealthProfile({ wakeTimeTarget: null })}
                title="Revenir au réveil détecté automatiquement"
                aria-label="Revenir au réveil détecté automatiquement"
                className="p-1.5 rounded-lg border border-line text-mute hover:text-ink hover:border-accent transition-colors cursor-pointer"
              >
                <RotateCcw size={14} />
              </button>
            )}
          </div>
        </div>
        <p className="text-xs text-mute mt-3">{tierInfo.note}</p>
        {target.plannedApplied && target.plannedSessionNames?.length > 0 && (
          <p className="text-xs text-accent mt-1">
            Programme du jour pris en compte : <span className="font-medium">{target.plannedSessionNames.join(', ')}</span>.
          </p>
        )}
        {target.activeDayDetected && target.todayLoad === 0 && (
          <p className="text-xs text-mute mt-1">
            Journée active détectée via tes pas / calories actives importées.
          </p>
        )}
        {target.sleepDebtApplied && (
          <p className="text-xs text-warning mt-1">
            Dette de sommeil récente détectée (moyenne &lt; 7h sur tes dernières nuits) : +30 min ajoutées à la cible ce soir.
          </p>
        )}
        {target.floorApplied && (
          <p className="text-xs text-mute mt-1">
            Plancher relevé car <span className="font-medium">{target.floorReasons?.join(' + ')}</span> — même une journée "normale" justifie plus de sommeil que la moyenne générale, pas seulement les pics au-dessus de ta propre moyenne.
          </p>
        )}
        {target.avgLoad > 0 && (
          <p className="text-xs text-mute mt-1">
            Charge estimée aujourd'hui vs moyenne des 14 derniers jours : {target.todayLoad} vs {target.avgLoad}
            {target.todayLoad === 0 && target.recentTrainingDays > 0 ? ` · ${target.recentTrainingDays} jour${target.recentTrainingDays > 1 ? 's' : ''} d'entraînement sur les 3 derniers jours (charge résiduelle ${target.residualLoad}).` : '.'}
          </p>
        )}
        {lifeStageSleepNote && <p className="text-xs text-mute mt-2 border-t border-line pt-2">{lifeStageSleepNote}</p>}
      </Card>

      {window_ && (
        <Card title="Ta fenêtre de sommeil optimale">
          <div className="flex items-center gap-6">
            <div>
              <div className="text-xs text-mute mb-1">Coucher</div>
              <div className="text-xl font-bold">{window_.bedtime}</div>
            </div>
            <div>
              <div className="text-xs text-mute mb-1">Heure de réveil</div>
              <div className="text-xl font-bold">{window_.wakeTime}</div>
            </div>
            <div className="text-xs text-mute">Basé sur {window_.sampleSize} de tes meilleures nuits (moy. {window_.avgQuality}/10)</div>
          </div>
        </Card>
      )}

      <Card title="Qualité du sommeil sur 7 jours" action={<Button variant="secondary" onClick={() => navigate('/habits')}>Enregistrer ma nuit</Button>}>
        {history.length ? (
          <>
            <div className="text-sm text-mute mb-3">Moyenne 7 jours : <span className="text-ink font-semibold">{avg}/10</span></div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={history}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                <YAxis domain={[0, 10]} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                  {history.map((h, i) => (
                    <Cell key={i} fill={SLEEP_BAND_COLOR[h.band]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </>
        ) : (
          <EmptyState>Pas encore de données — renseigne ton heure de coucher et de réveil dans le check-in du jour (Aujourd’hui).</EmptyState>
        )}
      </Card>
    </div>
  );
}

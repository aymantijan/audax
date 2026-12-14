import { useState, useMemo, useEffect } from 'react';
import { Trash2, FileDown, Camera, Pencil } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { useHealthStore } from '../../store/healthStore';
import { computeBMR, computeTDEE, ACTIVITY_MULTIPLIERS, bodyFatNavyMale, bodyFatNavyFemale } from '../../utils/health-science';
import { todayKey } from '../../utils/formatters';
import { Card, Button, Field, Input, Select, EmptyState } from '../../components/common/ui';
import { tooltipStyle } from '../../components/common/chart-theme';

import { deleteWithUndo } from '../../services/undo';
import EntityFormModal from '../../components/common/EntityFormModal';
import Term from '../../components/common/Term';
const MAX_PHOTO_BYTES = 1.5 * 1024 * 1024;
const CALORIE_GOALS = [
  { key: 'cut20', label: 'Déficit marqué', pct: -0.2 },
  { key: 'cut10', label: 'Déficit léger', pct: -0.1 },
  { key: 'maintain', label: 'Maintien', pct: 0 },
  { key: 'bulk10', label: 'Surplus léger', pct: 0.1 },
  { key: 'bulk20', label: 'Surplus marqué', pct: 0.2 },
];

function readPhotoAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_PHOTO_BYTES) return reject(new Error('Photo is too large (max 1.5MB) — try a smaller image.'));
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}


// jsPDF is loaded on demand (dynamic import) so its ~200KB (incl. html2canvas/
// purify deps it pulls transitively) doesn't bloat the Health page's initial chunk.
async function exportMonthlyReportPDF(bodyComp, prediction, extra = {}) {
  const { default: jsPDF } = await import('jspdf');
  const doc = new jsPDF();
  const monthAgo = Date.now() - 30 * 86400000;
  const monthEntries = [...bodyComp].filter((b) => new Date(b.date).getTime() >= monthAgo).sort((a, b) => (a.date < b.date ? -1 : 1));
  const latest = monthEntries[monthEntries.length - 1];
  const first = monthEntries[0];

  let y = 20;
  doc.setFontSize(18);
  doc.text('VAUDAX — Bilan santé mensuel', 14, y);
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(`Généré le ${new Date().toLocaleDateString('fr-FR')} · ${monthEntries.length} mesure(s) sur les 30 derniers jours`, 14, y);
  y += 12;

  doc.setTextColor(0);
  doc.setFontSize(13);
  doc.text('Résumé', 14, y);
  y += 7;
  doc.setFontSize(10);
  const lines = [
    `Poids actuel : ${latest?.weightKg ?? '—'} kg`,
    `Évolution du poids ce mois-ci : ${first && latest && first.weightKg && latest.weightKg ? (latest.weightKg - first.weightKg).toFixed(1) : '—'} kg`,
    `Masse grasse actuelle : ${latest?.bodyFatPct ?? '—'}% (${latest?.bodyFatMethod ?? 'n/a'})`,
    `Tour de taille actuel : ${latest?.waistCm ?? '—'} cm`,
    '',
    `Rythme prévu (réaliste) : ${prediction.weeklyRateKg.realistic} kg/sem.`,
    `Évolution prévue sur 12 semaines : prudente ${prediction.projectedChangeKg.conservative['12w']} kg · réaliste ${prediction.projectedChangeKg.realistic['12w']} kg · optimiste ${prediction.projectedChangeKg.optimistic['12w']} kg`,
    `Confiance de la prévision : ${prediction.confidence} %`,
  ];
  for (const line of lines) {
    doc.text(line, 14, y);
    y += 6;
  }

  if (extra.program || extra.plan) {
    y += 6;
    doc.setFontSize(13);
    doc.text('Plan entraînement & nutrition', 14, y);
    y += 7;
    doc.setFontSize(10);
    const planLines = [];
    if (extra.program) {
      planLines.push(`Programme : ${extra.program.splitType.replace('_', ' ')}, ${extra.program.daysPerWeek}x/semaine`);
      if (extra.adherence?.percent != null) planLines.push(`Assiduité : ${extra.adherence.percent} % des exercices prévus enregistrés (semaine ${extra.adherence.weeksElapsed}/${extra.adherence.totalWeeks})`);
    }
    if (extra.plan) {
      planLines.push(`Objectif nutrition : ${extra.plan.targetKcal} kcal/jour (${extra.plan.targetMacros.proteinG}P / ${extra.plan.targetMacros.carbsG}C / ${extra.plan.targetMacros.fatG}F)`);
    }
    for (const line of planLines) { doc.text(line, 14, y); y += 6; }
  }

  y += 6;
  doc.setFontSize(13);
  doc.text('Mesures (30 derniers jours)', 14, y);
  y += 7;
  doc.setFontSize(9);
  doc.text('Date', 14, y);
  doc.text('Poids (kg)', 60, y);
  doc.text('Taille (cm)', 110, y);
  doc.text('Masse grasse %', 160, y);
  y += 5;
  doc.setDrawColor(200);
  doc.line(14, y, 196, y);
  y += 5;
  for (const b of monthEntries) {
    if (y > 280) { doc.addPage(); y = 20; }
    doc.text(b.date, 14, y);
    doc.text(String(b.weightKg ?? '—'), 60, y);
    doc.text(String(b.waistCm ?? '—'), 110, y);
    doc.text(String(b.bodyFatPct ?? '—'), 160, y);
    y += 6;
  }

  doc.save(`audax-body-comp-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export default function BodyComposition() {
  const { bodyComp, logBodyComp, deleteBodyComp, getWeightPrediction, getBodyCompPrecision, getSmoothedBodyCompTrend, getActiveNutritionPlan, getCyclePhaseCoaching, isCyclePhaseHormonallyReliable, setManualNutritionTarget } = useHealthStore();
  const editBodyComp = useHealthStore((st) => st.editBodyComp);
  const [editing, setEditing] = useState(null); // « rien n'est définitif »: any entry can be corrected
  const activePlan = getActiveNutritionPlan();
  const cycleCoaching = getCyclePhaseCoaching();
  // Progesterone peaks mid-luteal and promotes fluid retention — a well-
  // documented ~0.5-1.4kg (up to ~2.3kg) scale increase that's water, not
  // fat, and resolves once the period starts. Shown so a normal premenstrual
  // fluctuation doesn't get misread as the diet/program failing. The luteal
  // mechanism assumes a real progesterone surge, generally suppressed under
  // hormonal contraception — menstrual-window bloating stays regardless.
  const showWaterRetentionNote = cycleCoaching?.phase === 'menstrual' || (cycleCoaching?.phase === 'luteal' && isCyclePhaseHormonallyReliable());
  const latest = [...bodyComp].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const precision = getBodyCompPrecision();
  const smoothed = getSmoothedBodyCompTrend();

  const [form, setForm] = useState({
    weightKg: latest?.weightKg || '',
    waistCm: latest?.waistCm || '',
    neckCm: latest?.neckCm || '',
    hipCm: latest?.hipCm || '',
    heightCm: latest?.heightCm || '',
    chestCm: latest?.chestCm || '',
    armCm: latest?.armCm || '',
    thighCm: latest?.thighCm || '',
    calfCm: latest?.calfCm || '',
    ageYears: latest?.ageYears || '',
    sex: latest?.sex || 'male',
    absRating: latest?.absRating || 5,
    visualBodyFatPct: '',
    photo: null,
    date: todayKey(),
  });
  const [photoError, setPhotoError] = useState('');
  const [activityLevel, setActivityLevel] = useState('moderate');
  // Manual kcal/macro target — prefilled from whatever plan is already
  // active (auto-generated or previously set manually here) so opening this
  // card shows the real current targets, not blank fields.
  const [targetForm, setTargetForm] = useState({
    kcal: activePlan?.targetKcal ?? '',
    proteinG: activePlan?.targetMacros?.proteinG ?? '',
    carbsG: activePlan?.targetMacros?.carbsG ?? '',
    fatG: activePlan?.targetMacros?.fatG ?? '',
  });
  useEffect(() => {
    if (!activePlan) return;
    setTargetForm({
      kcal: activePlan.targetKcal ?? '',
      proteinG: activePlan.targetMacros?.proteinG ?? '',
      carbsG: activePlan.targetMacros?.carbsG ?? '',
      fatG: activePlan.targetMacros?.fatG ?? '',
    });
  }, [activePlan?.id, activePlan?.targetKcal, activePlan?.targetMacros?.proteinG, activePlan?.targetMacros?.carbsG, activePlan?.targetMacros?.fatG]);
  const submitTarget = (e) => {
    e.preventDefault();
    setManualNutritionTarget(targetForm);
  };
  // 4 kcal/g protein & carbs, 9 kcal/g fat — cross-check only, never blocks
  // saving (some people deliberately round loosely, that's their call).
  const kcalFromMacros = (Number(targetForm.proteinG) || 0) * 4 + (Number(targetForm.carbsG) || 0) * 4 + (Number(targetForm.fatG) || 0) * 9;
  const kcalMismatch = targetForm.kcal && kcalFromMacros && Math.abs(kcalFromMacros - Number(targetForm.kcal)) > Number(targetForm.kcal) * 0.1;

  // The Navy formula's own [2, 60] clamp (health-science.js) exists so a bad
  // measurement never produces NaN/Infinity on screen — but it also means a
  // transposed digit or a neck/waist mix-up (e.g. neck typed where waist
  // goes) silently lands EXACTLY on that 2% or 60% floor/ceiling and gets
  // displayed as if it were a real reading, with zero indication anything
  // was off. Real body fat essentially never measures at those extremes
  // (2% is below what's survivable; 60% is not a Navy-formula-plausible
  // reading either) — landing there is the tell that something was
  // mistyped, not a genuine result.
  const isImplausibleBodyFat = (pct) => pct != null && (pct <= 3 || pct >= 58);

  const submit = (e) => {
    e.preventDefault();
    const bf =
      form.sex === 'female'
        ? bodyFatNavyFemale({ waistCm: form.waistCm, hipCm: form.hipCm, neckCm: form.neckCm, heightCm: form.heightCm })
        : bodyFatNavyMale({ waistCm: form.waistCm, neckCm: form.neckCm, heightCm: form.heightCm });
    if (
      isImplausibleBodyFat(bf) &&
      !confirm(`Le calcul donne ${bf}% de masse grasse, ce qui n'est pas plausible — vérifie tes mesures (cou/taille/hanche potentiellement inversées ou une unité incorrecte). Enregistrer quand même ?`)
    ) {
      return;
    }
    logBodyComp(form);
    setForm((f) => ({ ...f, photo: null, date: todayKey() }));
  };

  const onPhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    try {
      const dataUrl = await readPhotoAsDataUrl(file);
      setForm((f) => ({ ...f, photo: dataUrl }));
    } catch (err) {
      setPhotoError(err.message);
    }
  };

  const prediction = getWeightPrediction();

  const bmr = latest ? computeBMR({ weightKg: latest.weightKg, heightCm: latest.heightCm, age: latest.ageYears, sex: latest.sex }) : null;
  const tdee = bmr ? computeTDEE(bmr, activityLevel) : null;

  const trend = useMemo(() => {
    const weightMA = Object.fromEntries(smoothed.weight.map((e) => [e.date, e.weightKgMA]));
    const bodyFatMA = Object.fromEntries(smoothed.bodyFat.map((e) => [e.date, e.bodyFatPctMA]));
    return [...bodyComp]
      .sort((a, b) => (a.date > b.date ? 1 : -1))
      .map((b) => ({
        date: b.date.slice(5),
        weight: b.weightKg,
        bodyFat: b.bodyFatPct,
        waist: b.waistCm,
        weightMA: weightMA[b.date] ?? null,
        bodyFatMA: bodyFatMA[b.date] ?? null,
      }));
  }, [bodyComp, smoothed]);

  return (
    <div className="space-y-6">
      {showWaterRetentionNote && (
        <div className="flex items-start gap-3 border border-line rounded-lg px-4 py-3 bg-card">
          <div className="text-sm text-mute">
            <span className="font-medium text-ink">{cycleCoaching.phase === 'luteal' ? 'Phase lutéale' : 'Phase menstruelle'} :</span>{' '}
            une prise de 0.5-1.4kg sur la balance (jusqu'à ~2.3kg selon les personnes) est normale à ce moment du cycle — c'est de la rétention d'eau liée à la progestérone, pas de la graisse. Ça se résorbe après le début des règles ; pas un signal d'échec du programme ou du plan nutritionnel.
          </div>
        </div>
      )}

      <Card title="Nouvelle mesure">
        <form onSubmit={submit} className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Field label="Poids (kg)">
            <Input type="number" step="0.1" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} />
          </Field>
          <Field label="Date" hint="Antidater une saisie oubliée">
            <Input type="date" value={form.date} max={todayKey()} onChange={(e) => e.target.value && setForm({ ...form, date: e.target.value })} />
          </Field>
          <Field label="Sexe (pour la formule Navy)">
            <Select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} />
          </Field>
          <Field label="Height (cm)">
            <Input type="number" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value })} />
          </Field>
          <Field label="Age (years)" hint="Pour l’estimation BMR/TDEE ci-dessous">
            <Input type="number" min="10" max="100" value={form.ageYears} onChange={(e) => setForm({ ...form, ageYears: e.target.value })} />
          </Field>
          <Field label="Waist (cm)">
            <Input type="number" step="0.1" value={form.waistCm} onChange={(e) => setForm({ ...form, waistCm: e.target.value })} />
          </Field>
          <Field label="Neck (cm)">
            <Input type="number" step="0.1" value={form.neckCm} onChange={(e) => setForm({ ...form, neckCm: e.target.value })} />
          </Field>
          {form.sex === 'female' && (
            <Field label="Hip (cm)">
              <Input type="number" step="0.1" value={form.hipCm} onChange={(e) => setForm({ ...form, hipCm: e.target.value })} />
            </Field>
          )}
          <Field label="Chest (cm, optional)">
            <Input type="number" step="0.1" value={form.chestCm} onChange={(e) => setForm({ ...form, chestCm: e.target.value })} />
          </Field>
          <Field label="Arm (cm, optional)">
            <Input type="number" step="0.1" value={form.armCm} onChange={(e) => setForm({ ...form, armCm: e.target.value })} />
          </Field>
          <Field label="Thigh (cm, optional)">
            <Input type="number" step="0.1" value={form.thighCm} onChange={(e) => setForm({ ...form, thighCm: e.target.value })} />
          </Field>
          <Field label="Calf (cm, optional)">
            <Input type="number" step="0.1" value={form.calfCm} onChange={(e) => setForm({ ...form, calfCm: e.target.value })} />
          </Field>
          <Field label={`Visual abs rating: ${form.absRating}/10`}>
            <input type="range" min="1" max="10" value={form.absRating} onChange={(e) => setForm({ ...form, absRating: Number(e.target.value) })} className="w-full mt-2" />
          </Field>
          <Field label="Estimation visuelle de masse grasse % (facultatif)">
            <Input type="number" step="0.1" value={form.visualBodyFatPct} onChange={(e) => setForm({ ...form, visualBodyFatPct: e.target.value })} placeholder="Used only if Navy formula inputs are incomplete" />
          </Field>
          <Field label="Photo de progression (facultatif)" hint="Stored locally, max 1.5MB">
            <label className="flex items-center gap-2 border border-line rounded-lg px-3 py-2 text-xs text-mute cursor-pointer hover:text-ink">
              <Camera size={14} />
              {form.photo ? 'Photo attached ✓' : 'Choose photo…'}
              <input type="file" accept="image/*" className="hidden" onChange={onPhotoChange} />
            </label>
            {photoError && <p className="text-bad text-xs mt-1">{photoError}</p>}
          </Field>
          <div className="col-span-2 md:col-span-4">
            <Button type="submit" className="w-full">{form.date === todayKey() ? 'Enregistrer aujourd’hui' : `Enregistrer pour le ${form.date}`}</Button>
          </div>
        </form>
      </Card>

      {latest && (
        <Card title="Estimation actuelle">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-xs text-mute mb-1">Poids</div>
              <div className="text-xl font-bold">{latest.weightKg ?? '—'} kg</div>
            </div>
            <div>
              <div className="text-xs text-mute mb-1">Masse grasse %</div>
              <div className="text-xl font-bold">{latest.bodyFatPct ?? '—'}%</div>
              <div className="text-xs text-mute">{latest.bodyFatMethod === 'navy' ? 'Navy method' : latest.bodyFatMethod === 'visual' ? 'Visual estimate' : ''}</div>
            </div>
            <div>
              <div className="text-xs text-mute mb-1">Waist</div>
              <div className="text-xl font-bold">{latest.waistCm ?? '—'} cm</div>
            </div>
          </div>
          {latest.bodyFatMethod === 'navy' && isImplausibleBodyFat(latest.bodyFatPct) && (
            <p className="text-xs text-warning mt-3">
              {latest.bodyFatPct}% n'est pas un résultat plausible pour la méthode Navy — cette entrée ({latest.date}) a probablement une mesure inversée ou mal saisie (cou/taille/hanche). Modifie et resauvegarde l'entrée ci-dessous, ou dans l'historique.
            </p>
          )}
        </Card>
      )}

      {precision && (Object.values(precision.methods).some((v) => v != null) || precision.ffmi) && (
        <Card title="Précision — méthodes multiples">
          <div className="grid grid-cols-3 gap-3 text-center mb-3">
            {[['navy', 'Navy'], ['ymca', 'YMCA'], ['deurenberg', 'Deurenberg']].map(([key, label]) => (
              <div key={key} className="bg-surface border border-line rounded-lg p-2.5">
                <div className="text-xs text-mute mb-1">{label}</div>
                <div className="text-sm font-semibold">{precision.methods[key] != null ? `${precision.methods[key]}%` : '—'}</div>
              </div>
            ))}
          </div>
          {precision.ffmi && (
            <div className="grid grid-cols-3 gap-3 text-center">
              <div><div className="text-xs text-mute mb-1">Masse maigre</div><div className="text-sm font-semibold">{precision.leanMassKg} kg</div></div>
              <div><div className="text-xs text-mute mb-1">FFMI</div><div className="text-sm font-semibold">{precision.ffmi.ffmi}</div></div>
              <div><div className="text-xs text-mute mb-1">FFMI normalisé</div><div className="text-sm font-semibold">{precision.ffmi.normalizedFfmi}</div></div>
            </div>
          )}
          <p className="text-xs text-mute mt-3">Le FFMI (masse maigre normalisée par la taille) est l'indicateur le plus fiable pour suivre la construction musculaire dans le temps — un FFMI qui monte à BF% stable ou en baisse = vrai gain musculaire.</p>
        </Card>
      )}

      {latest && (
        <Card title="Besoins énergétiques (BMR / TDEE)">
          {bmr ? (
            <>
              <div className="grid grid-cols-2 gap-4 text-center mb-4">
                <div>
                  <div className="text-xs text-mute mb-1"><Term id="bmr" /></div>
                  <div className="text-xl font-bold">{bmr} kcal/day</div>
                  <div className="text-xs text-mute">Mifflin-St Jeor, au repos</div>
                </div>
                <div>
                  <div className="text-xs text-mute mb-1"><Term id="tdee" /></div>
                  <div className="text-xl font-bold">{tdee} kcal/day</div>
                  <div className="text-xs text-mute"><Term id="bmr" /> × niveau d’activité</div>
                </div>
              </div>
              <Field label="Niveau d’activité">
                <Select
                  value={activityLevel}
                  onChange={(e) => setActivityLevel(e.target.value)}
                  options={Object.entries(ACTIVITY_MULTIPLIERS).map(([value, v]) => ({ value, label: v.label }))}
                />
              </Field>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-4">
                {CALORIE_GOALS.map((g) => (
                  <div key={g.key} className="bg-surface border border-line rounded-lg p-2.5 text-center">
                    <div className="text-xs text-mute mb-1">{g.label}</div>
                    <div className="text-sm font-semibold">{Math.round(tdee * (1 + g.pct))}</div>
                    <div className="text-[0.6875rem] text-mute">kcal/day</div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-mute mt-3">
                Une estimation, pas une prescription — la maintenance réelle varie selon chacun. Suis la tendance du poids 2-3 semaines à une cible donnée, puis ajuste.
              </p>
            </>
          ) : (
            <EmptyState>Renseigne poids, taille, âge et sexe ci-dessus pour estimer tes besoins énergétiques.</EmptyState>
          )}
        </Card>
      )}

      <Card title="Cibles nutritionnelles (kcal & macros)">
        <p className="text-xs text-mute mb-3">
          Choisis directement tes calories et macros quotidiennes — pas besoin de repasser par le questionnaire complet. {activePlan ? 'Modifie le plan actif ci-dessous.' : "Aucun plan actif pour l'instant : ceci en crée un minimal (sans repas types)."}
        </p>
        <form onSubmit={submitTarget} className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Field label="Calories (kcal/jour)">
            <Input type="number" min="0" value={targetForm.kcal} onChange={(e) => setTargetForm({ ...targetForm, kcal: e.target.value })} />
          </Field>
          <Field label="Protéines (g/jour)">
            <Input type="number" min="0" value={targetForm.proteinG} onChange={(e) => setTargetForm({ ...targetForm, proteinG: e.target.value })} />
          </Field>
          <Field label="Glucides (g/jour)">
            <Input type="number" min="0" value={targetForm.carbsG} onChange={(e) => setTargetForm({ ...targetForm, carbsG: e.target.value })} />
          </Field>
          <Field label="Lipides (g/jour)">
            <Input type="number" min="0" value={targetForm.fatG} onChange={(e) => setTargetForm({ ...targetForm, fatG: e.target.value })} />
          </Field>
          <div className="col-span-2 md:col-span-4">
            {kcalMismatch && (
              <p className="text-xs text-warning mb-2">
                Ces macros représentent ~{Math.round(kcalFromMacros)} kcal, assez loin des {targetForm.kcal} kcal indiqués — vérifie si c'est voulu (ex. marge d'alcool/fibres non comptée) avant d'enregistrer.
              </p>
            )}
            <Button type="submit" className="w-full">Enregistrer mes cibles</Button>
          </div>
        </form>
      </Card>

      <Card title="Prévision de poids" action={<Button variant="secondary" className="!px-3 !py-1.5 text-xs" onClick={() => exportMonthlyReportPDF(bodyComp, prediction, { program: null, plan: getActiveNutritionPlan(), adherence: null })}><span className="flex items-center gap-2"><FileDown size={13} /> Bilan du mois (PDF)</span></Button>}>
        <div className="text-xs text-mute mb-3">Confidence: {prediction.confidence}% (based on days logged) · Efficiency multiplier: {prediction.efficiency}%</div>
        <div className="grid grid-cols-3 gap-3 text-center mb-3">
          {['conservative', 'realistic', 'optimistic'].map((k) => (
            <div key={k} className="bg-surface border border-line rounded-lg p-3">
              <div className="text-xs text-mute capitalize mb-1">{k}</div>
              <div className="text-sm font-semibold">{prediction.weeklyRateKg[k]} kg/wk</div>
            </div>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-mute text-left">
                <th className="py-1">Horizon</th>
                <th>Conservative</th>
                <th>Realistic</th>
                <th>Optimistic</th>
              </tr>
            </thead>
            <tbody>
              {['4w', '8w', '12w', '26w'].map((h) => (
                <tr key={h} className="border-t border-line">
                  <td className="py-1.5">{h}</td>
                  <td>{prediction.projectedChangeKg.conservative[h]} kg</td>
                  <td>{prediction.projectedChangeKg.realistic[h]} kg</td>
                  <td>{prediction.projectedChangeKg.optimistic[h]} kg</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Trends">
        {trend.length > 1 ? (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trend}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
              <Tooltip {...tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="weight" stroke="var(--accent-primary)" strokeWidth={1.5} strokeOpacity={0.4} dot={false} name="Poids (brut)" connectNulls />
              <Line type="monotone" dataKey="bodyFat" stroke="#ff6b6b" strokeWidth={1.5} strokeOpacity={0.4} dot={false} name="Masse grasse (brut)" connectNulls />
              <Line type="monotone" dataKey="waist" stroke="var(--success)" strokeWidth={1.5} strokeOpacity={0.4} dot={false} name="Tour de taille (brut)" connectNulls />
              <Line type="monotone" dataKey="weightMA" stroke="var(--accent-primary)" strokeWidth={2.5} dot={false} name="Poids (moy. 7j)" connectNulls />
              <Line type="monotone" dataKey="bodyFatMA" stroke="#ff6b6b" strokeWidth={2.5} dot={false} name="Masse grasse (moy. 7j)" connectNulls />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState>Ajoute quelques mesures pour voir les tendances.</EmptyState>
        )}
      </Card>

      {bodyComp.some((b) => b.photo) && (
        <Card title="Photo Timeline">
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
            {[...bodyComp].filter((b) => b.photo).sort((a, b) => (a.date < b.date ? -1 : 1)).map((b) => (
              <div key={b.id} className="text-center">
                <img src={b.photo} alt={b.date} className="w-full aspect-square rounded-lg object-cover border border-line" />
                <div className="text-[0.6875rem] text-mute mt-1">{b.date.slice(5)}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {bodyComp.length > 0 && (
        <Card title="Historique">
          <ul className="space-y-1.5">
            {[...bodyComp].sort((a, b) => (a.date < b.date ? 1 : -1)).map((b) => (
              <li key={b.id} className="flex items-center justify-between text-sm bg-surface border border-line rounded-lg px-3 py-2">
                <span className="flex items-center gap-2">
                  {b.photo && <img src={b.photo} alt="" className="w-8 h-8 rounded object-cover" />}
                  <span className="text-mute text-xs">{b.date}</span>
                </span>
                <span>{b.weightKg ?? '—'}kg · BF {b.bodyFatPct ?? '—'}%</span>
                <span className="flex items-center gap-2 shrink-0">
                  <button onClick={() => setEditing(b)} aria-label={`Modifier ${`mesures du ${b.date}`}`} className="ui-icon-btn inline-flex items-center justify-center text-mute hover:text-ink cursor-pointer"><Pencil size={13} /></button>
                  <button aria-label="Supprimer" onClick={() => deleteWithUndo(null, () => deleteBodyComp(b.id))} className="ui-icon-btn inline-flex items-center justify-center text-mute hover:text-bad cursor-pointer"><Trash2 size={13} /></button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <EntityFormModal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={`Modifier les mesures du ${editing?.date || ''}`}
        initial={editing}
        fields={[
          { name: 'date', label: 'Jour', type: 'date', max: todayKey() },
          { name: 'weightKg', label: 'Poids (kg)', type: 'number', step: '0.1' },
          { name: 'waistCm', label: 'Tour de taille (cm)', type: 'number', step: '0.1' },
          { name: 'neckCm', label: 'Tour de cou (cm)', type: 'number', step: '0.1' },
          ...(editing?.sex === 'female' ? [{ name: 'hipCm', label: 'Tour de hanches (cm)', type: 'number', step: '0.1' }] : []),
        ]}
        onSave={(v) => editBodyComp(editing.id, { date: v.date, weightKg: v.weightKg, waistCm: v.waistCm, neckCm: v.neckCm, hipCm: v.hipCm })}
        onDelete={() => deleteBodyComp(editing.id)}
      />
    </div>
  );
}

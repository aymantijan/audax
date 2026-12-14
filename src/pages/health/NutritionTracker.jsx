import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Plus, ScanBarcode, Repeat, RefreshCw, Salad, AlertTriangle, Pencil, Zap, Copy } from 'lucide-react';
import { useHealthStore } from '../../store/healthStore';
import { frequentFoods } from '../../utils/quick-entries';
import { useAuthStore } from '../../store/authStore';
import { FOOD_DB, getFoodVariants, getServingOptions, estimateMacros, foodQualityScore } from '../../utils/nutrition-db';
import { getFoodMicros } from '../../utils/food-micronutrients';
import FoodNutritionPreview from '../../components/health/FoodNutritionPreview';
import { todayKey } from '../../utils/formatters';
import { MICRONUTRIENT_LABELS, getMicronutrientRDA, convertMicroValue } from '../../utils/micronutrients';
import { Card, Button, Field, Input, Select, ProgressBar, EmptyState, Badge, Wizard } from '../../components/common/ui';
import EntityFormModal from '../../components/common/EntityFormModal';
import BarcodeScanner from '../../components/health/BarcodeScanner';
import IronTracking from '../../components/health/IronTracking';
import { NUTRITION_STEPS } from './nutrition-wizard-steps';

import { deleteWithUndo } from '../../services/undo';
// Scales a per-100g micros map to an actual logged portion.
function scaleMicros(micros, grams) {
  if (!micros) return null;
  const factor = grams / 100;
  return Object.fromEntries(Object.entries(micros).map(([k, v]) => [k, { value: Math.round(v.value * factor * 100) / 100, unit: v.unit }]));
}

// Sums today's logged micros across entries that have them (barcode-scanned
// only), converting each entry's unit to the RDA table's unit for that
// nutrient first — sources (OpenFoodFacts included) don't always report a
// given nutrient in the same unit the RDA table uses.
function sumMicros(entries, rda) {
  const totals = {};
  for (const e of entries) {
    if (!e.micros) continue;
    for (const [k, v] of Object.entries(e.micros)) {
      const targetUnit = rda[k]?.unit || v.unit;
      if (!totals[k]) totals[k] = { value: 0, unit: targetUnit };
      totals[k].value += convertMicroValue(v.value, v.unit, targetUnit);
    }
  }
  return totals;
}

// "63g" doesn't mean much on its own — shows the nearest natural unit too
// ("≈0.4 cuisse") when the food has one defined (getServingOptions), so the
// user can picture the actual portion instead of doing gram math.
function naturalUnitHint(name, grams) {
  const options = getServingOptions(name);
  const serving = options[1]; // index 0 is always the plain "g" option
  if (!serving) return null;
  const count = grams / serving.grams;
  return `≈${Math.round(count * 10) / 10} ${serving.label}${count >= 1.5 ? 's' : ''}`;
}

// Rough daily macro targets derived from the protein target (spec: progress bars
// for Protein/Carbs/Fats/Calories) — carbs/fat/kcal are simple ratios, not a full
// TDEE calculator, since no bodyweight/activity intake exists yet.
function macroTargets(proteinTargetG) {
  const kcalFromProtein = proteinTargetG * 4;
  const kcal = Math.round(kcalFromProtein / 0.3); // assume protein ≈ 30% of calories
  return { protein: proteinTargetG, carbs: Math.round((kcal * 0.4) / 4), fat: Math.round((kcal * 0.3) / 9), kcal };
}

export default function NutritionTracker({ pendingPrompt }) {
  const { nutritionLogs, mealTemplates, proteinTargetG, logMeal, deleteMeal, setProteinTarget, saveMealTemplate, deleteMealTemplate, logMealTemplate, getTodayNutrition, getActiveNutritionPlan, logPlanMeal, getSwapOptionsForItem, swapPlanMealItem, healthProfile, completeHealthProfile, generatePlan, deleteNutritionPlan, getCyclePhaseCoaching, addCustomFood, customFoods } = useHealthStore();
  const user = useAuthStore((s) => s.user);
  const gender = user?.gender;
  const profileComplete = !!(user?.gender && user?.heightCm && user?.dobYear);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [name, setName] = useState('');
  const [variant, setVariant] = useState('');
  const [amount, setAmount] = useState(100);
  const [unit, setUnit] = useState('g');
  const [templateName, setTemplateName] = useState('');
  const [logDate, setLogDate] = useState(todayKey());
  const [scanOpen, setScanOpen] = useState(false);
  const [scannedProduct, setScannedProduct] = useState(null);
  const [scanQty, setScanQty] = useState(100);
  const [swapFor, setSwapFor] = useState(null); // { mealSlot, itemIndex } | null
  const [microsFor, setMicrosFor] = useState(null); // { mealSlot, itemIndex } | null — which item's micro breakdown is expanded

  const { entries } = getTodayNutrition();
  const editMeal = useHealthStore((st) => st.editMeal);
  const [editingMeal, setEditingMeal] = useState(null);
  // The list, macros and micros all follow the day chosen in the form so a forgotten day can be checked and corrected.
  const isLogToday = logDate === todayKey();
  const dayEntries = useMemo(() => (isLogToday ? entries : nutritionLogs.filter((n) => n.date === logDate)), [isLogToday, entries, nutritionLogs, logDate]);
  const totals = useMemo(
    () => dayEntries.reduce((a, n) => ({ protein: a.protein + (Number(n.protein) || 0), carbs: a.carbs + (Number(n.carbs) || 0), fat: a.fat + (Number(n.fat) || 0), kcal: a.kcal + (Number(n.kcal) || 0) }), { protein: 0, carbs: 0, fat: 0, kcal: 0 }),
    [dayEntries]
  );
  const quality = useMemo(() => foodQualityScore(dayEntries), [dayEntries]);
  // One-tap logging (chantier 9): usual foods, and the day before copied in one go.
  const usualFoods = useMemo(() => frequentFoods(nutritionLogs, 8), [nutritionLogs]);
  const prevDay = (() => { const d = new Date(`${logDate}T12:00:00`); d.setDate(d.getDate() - 1); return todayKey(d); })();
  const prevDayEntries = nutritionLogs.filter((n) => n.date === prevDay);
  const copyPrevDay = () => {
    for (const en of prevDayEntries) logMeal(en.name, en.amount ?? en.grams, en.unit || 'g', undefined, logDate, en.time);
  };
  const activePlan = getActiveNutritionPlan();
  const planDirty = activePlan && healthProfile.lastRecomputedAt && healthProfile.lastRecomputedAt > activePlan.generatedAt;
  const microRDA = useMemo(() => getMicronutrientRDA(gender, healthProfile.lifeStage, !!healthProfile.breastfeeding), [gender, healthProfile.lifeStage, healthProfile.breastfeeding]);
  const microTotals = useMemo(() => sumMicros(dayEntries, microRDA), [dayEntries, microRDA]);
  // Prefer the generated plan's real TDEE-based targets over the rough
  // protein-ratio heuristic below, while letting the user's proteinTargetG override stay live.
  const targets = activePlan
    ? { protein: proteinTargetG || activePlan.targetMacros.proteinG, carbs: activePlan.targetMacros.carbsG, fat: activePlan.targetMacros.fatG, kcal: activePlan.targetKcal }
    : macroTargets(proteinTargetG);

  // Iron needs are higher during menstruation (blood loss) — the RDA table
  // already accounts for this (18mg vs 8mg, see micronutrients.js), but a
  // number alone doesn't help someone decide what to actually eat. Surfaces
  // the plan's own best iron sources instead of a generic list, so it's
  // something to act on today, not just informational text.
  const cycleCoaching = gender === 'female' ? getCyclePhaseCoaching() : null;
  const ironHighlights = useMemo(() => {
    if (cycleCoaching?.phase !== 'menstrual' || !activePlan) return [];
    const items = activePlan.sampleMeals.flatMap((m) => m.items.map((it) => ({ ...it, mealSlot: m.mealSlot })));
    return items
      .map((it) => ({ ...it, iron: getFoodMicros(it.name, it.grams)?.iron?.value || 0 }))
      .filter((it) => it.iron > 0)
      .sort((a, b) => b.iron - a.iron)
      .slice(0, 3);
  }, [cycleCoaching?.phase, activePlan]);

  // Unit choices update as the food name changes — e.g. typing "egg" reveals
  // an "egg" option alongside the always-available "g", so 100g of guessing
  // isn't the only way to log a natural-serving food.
  const variants = useMemo(() => getFoodVariants(name), [name]);
  const servingOptions = useMemo(() => getServingOptions(name, variant || null), [name, variant]);
  const liveEst = useMemo(
    () => (name.trim() ? estimateMacros(name.trim(), amount, unit, variant || null) : null),
    [name, amount, unit, variant]
  );

  const changeName = (v) => {
    setName(v);
    setVariant('');
    // Default to the food's natural serving when it has one (e.g. "egg" →
    // unit "egg", amount 1) rather than making the user guess grams — 'g' is
    // always still available in the dropdown if they'd rather use it.
    const opts = getServingOptions(v);
    if (opts.length > 1) {
      setUnit(opts[1].label);
      setAmount(1);
    } else {
      setUnit('g');
      setAmount(100);
    }
  };

  const changeVariant = (nextBrand) => {
    setVariant(nextBrand);
    const opts = getServingOptions(name, nextBrand || null);
    if (!opts.some((o) => o.label === unit)) {
      if (opts.length > 1) {
        setUnit(opts[1].label);
        setAmount(1);
      } else {
        setUnit('g');
        setAmount(100);
      }
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const est = variant ? estimateMacros(name.trim(), amount, unit, variant) : undefined;
    logMeal(name.trim(), amount, unit, pendingPrompt?.id, logDate, undefined, est);
    setName('');
    setVariant('');
    setAmount(100);
    setUnit('g');
  };

  const saveTemplate = () => {
    if (!templateName.trim() || !dayEntries.length) return;
    saveMealTemplate(templateName.trim(), dayEntries.map((e) => ({ name: e.name, amount: e.amount, unit: e.unit })));
    setTemplateName('');
  };

  const finishNutrition = (data) => {
    completeHealthProfile(data);
    generatePlan();
    setWizardOpen(false);
  };

  const onScannedProduct = (product) => {
    setScannedProduct(product);
    setScanQty(100);
    setScanOpen(false);
  };

  const confirmScannedProduct = () => {
    if (!scannedProduct) return;
    const factor = scanQty / 100;
    logMeal(scannedProduct.name, scanQty, 'g', pendingPrompt?.id, logDate, undefined, {
      grams: scanQty,
      protein: Math.round(scannedProduct.protein * factor * 10) / 10,
      carbs: Math.round(scannedProduct.carbs * factor * 10) / 10,
      fat: Math.round(scannedProduct.fat * factor * 10) / 10,
      kcal: Math.round(scannedProduct.kcal * factor),
      whole: false,
      micros: scaleMicros(scannedProduct.micros, scanQty),
      barcode: scannedProduct.barcode,
    });
    setScannedProduct(null);
  };

  if (wizardOpen) {
    return <Wizard steps={NUTRITION_STEPS} initialData={healthProfile} onComplete={finishNutrition} onCancel={() => setWizardOpen(false)} />;
  }

  return (
    <div className="space-y-6">
      {!profileComplete && (
        <div className="flex items-center gap-2 text-sm text-warning bg-warning/10 border border-warning/30 rounded-lg px-4 py-3">
          <AlertTriangle size={14} className="shrink-0" />
          Complète ton profil (genre, taille, année de naissance) dans <Link to="/settings" className="underline font-medium">Réglages</Link> pour générer un plan nutritionnel.
        </div>
      )}

      {!activePlan ? (
        <Card title="Plan nutritionnel">
          <EmptyState>
            <Salad size={24} className="mx-auto mb-2 opacity-50" />
            Pas encore de plan nutritionnel.
            <div className="mt-3"><Button onClick={() => setWizardOpen(true)} disabled={!profileComplete}>Créer mon plan</Button></div>
          </EmptyState>
        </Card>
      ) : planDirty ? (
        <div className="flex items-center gap-2 text-xs text-warning bg-warning/10 border border-warning/30 rounded-lg px-3 py-2">
          <AlertTriangle size={13} /> Ton profil a changé depuis la génération — régénère si besoin.
        </div>
      ) : null}

      <Card title="Saisie rapide" action={<Button variant="secondary" className="!px-3 !py-1.5 text-xs" onClick={() => setScanOpen(true)}><span className="flex items-center gap-1.5"><ScanBarcode size={13} /> Scanner un code-barres</span></Button>}>
        {(usualFoods.length > 0 || prevDayEntries.length > 0) && (
          <div className="mb-4 space-y-2">
            {usualFoods.length > 0 && (
              <div>
                <div className="text-xs text-mute mb-1.5 flex items-center gap-1"><Zap size={12} /> Tes aliments habituels : un appui suffit</div>
                <div className="flex flex-wrap gap-1.5">
                  {usualFoods.map((f) => (
                    <button key={f.name} type="button" onClick={() => logMeal(f.name, f.amount, f.unit, pendingPrompt?.id, logDate)}
                      className="ui-btn rounded-full border border-line px-3 py-1.5 text-xs hover:border-accent cursor-pointer">
                      + {f.name} <span className="text-mute">· {f.amount}{f.unit === 'g' ? ' g' : ` ${f.unit}`}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {prevDayEntries.length > 0 && dayEntries.length === 0 && (
              <Button type="button" variant="secondary" className="!px-3 !py-1.5 text-xs" onClick={copyPrevDay}>
                <span className="flex items-center gap-1.5"><Copy size={13} /> Comme la veille ({prevDayEntries.length} aliment{prevDayEntries.length > 1 ? 's' : ''})</span>
              </Button>
            )}
          </div>
        )}
        <form onSubmit={submit} className="flex flex-wrap gap-3 items-end">
          <Field label="Aliment">
            <Input list="food-db" value={name} onChange={(e) => changeName(e.target.value)} placeholder="ex. riz, poulet, flocons d’avoine, perly…" />
            <datalist id="food-db">
              {FOOD_DB.map((f) => <option key={f.name} value={f.name} />)}
            </datalist>
          </Field>
          {variants.length > 0 && (
            <Field label="Marque / Variante">
              <Select
                value={variant}
                onChange={(e) => changeVariant(e.target.value)}
                options={[
                  { value: '', label: 'Générique (CIQUAL / USDA)' },
                  ...variants.map((v) => ({ value: v.brand, label: v.brand })),
                ]}
                className="w-56"
              />
            </Field>
          )}
          <Field label="Quantité">
            <Input type="number" min="0.1" step="any" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="w-24" />
          </Field>
          <Field label="Unité">
            <Select value={unit} onChange={(e) => setUnit(e.target.value)} options={servingOptions.map((o) => ({ value: o.label, label: o.label }))} className="w-32" />
          </Field>
          <Field label="Date" hint="Antidater un repas oublié">
            <Input type="date" value={logDate} max={todayKey()} onChange={(e) => e.target.value && setLogDate(e.target.value)} />
          </Field>
          <Button type="submit">Ajouter le repas</Button>
        </form>
        <FoodNutritionPreview estimate={liveEst} rda={microRDA} />
      </Card>

      <BarcodeScanner open={scanOpen} onClose={() => setScanOpen(false)} onProduct={onScannedProduct} />

      {scannedProduct && (
        <Card title="Produit scanné">
          <div className="flex items-start gap-3">
            {scannedProduct.imageUrl && <img src={scannedProduct.imageUrl} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" />}
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm">{scannedProduct.name}</div>
              <div className="text-xs text-mute mt-0.5">
                Pour 100g — {scannedProduct.kcal} kcal · {scannedProduct.protein}g P · {scannedProduct.carbs}g G · {scannedProduct.fat}g L
              </div>
              {Object.keys(scannedProduct.micros || {}).length > 0 && (
                <div className="text-xs text-mute mt-1">
                  {Object.entries(scannedProduct.micros).slice(0, 6).map(([k, v]) => `${MICRONUTRIENT_LABELS[k] || k}: ${v.value}${v.unit}`).join(' · ')}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-end gap-3 mt-3">
            <Field label="Quantité (g)">
              <Input type="number" min="1" value={scanQty} onChange={(e) => setScanQty(Number(e.target.value) || 0)} className="w-28" />
            </Field>
            <Button onClick={confirmScannedProduct}>Logger ce produit</Button>
            <Button
              variant="secondary"
              disabled={customFoods.some((f) => f.name === scannedProduct.name)}
              onClick={() => {
                // OpenFoodFacts doesn't classify by macro-category the way the
                // generator's food pools need — a rough heuristic from the
                // product's own macro balance beats defaulting every scan to
                // "protein" regardless of what it actually is.
                const { protein, carbs, fat } = scannedProduct;
                const category = fat >= protein && fat >= carbs ? 'fat' : carbs >= protein * 2 ? 'carb' : 'protein';
                addCustomFood({
                  name: scannedProduct.name, category,
                  protein, carbs, fat, kcal: scannedProduct.kcal,
                  barcode: scannedProduct.barcode,
                });
              }}
            >
              {customFoods.some((f) => f.name === scannedProduct.name) ? 'Déjà dans mes aliments' : 'Ajouter à mes aliments'}
            </Button>
            <Button variant="secondary" onClick={() => setScannedProduct(null)}>Annuler</Button>
          </div>
        </Card>
      )}

      {gender === 'female' && <IronTracking />}

      {ironHighlights.length > 0 && (
        <Card title="Fer & phase menstruelle">
          <p className="text-sm text-mute mb-2">
            Les pertes de sang augmentent le besoin en fer pendant les règles (RDA à 18mg au lieu de 8mg). Tes meilleures sources dans le plan d'aujourd'hui :
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ironHighlights.map((it, i) => (
              <span key={i} className="text-xs bg-panel border border-line rounded-full px-2.5 py-1">
                {it.name} ({it.mealSlot}) — {it.iron}mg
              </span>
            ))}
          </div>
        </Card>
      )}

      {healthProfile.reminderPrefs?.mealWindows?.length > 0 && (
        <Card title="Timing recommandé">
          <p className="text-sm text-mute">
            Basé sur ton planning de programme : {healthProfile.reminderPrefs.mealWindows.join(' · ')}.
            Répartir les repas sur ces créneaux (plutôt que tout en 1-2 gros repas) aide à la fois la digestion pendant l'entraînement et l'apport régulier en protéines/micronutriments dans la journée.
          </p>
        </Card>
      )}

      {activePlan && (
        <Card title="Plan nutritionnel actif" action={
          <div className="flex items-center gap-2">
            <Badge>{activePlan.targetKcal} kcal/j</Badge>
            <button aria-label="Régénérer" title="Régénérer" onClick={() => setWizardOpen(true)} className="ui-icon-btn inline-flex items-center justify-center text-mute hover:text-accent cursor-pointer"><RefreshCw size={13} /></button>
            <button aria-label="Supprimer le plan" title="Supprimer le plan" onClick={() => deleteWithUndo(null, () => deleteNutritionPlan(activePlan.id))} className="ui-icon-btn inline-flex items-center justify-center text-mute hover:text-bad cursor-pointer"><Trash2 size={13} /></button>
          </div>
        }>
          <div className="space-y-2">
            {activePlan.sampleMeals.map((m) => (
              <div key={m.mealSlot} className="bg-surface border border-line rounded-lg px-3 py-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">{m.mealSlot}</span>
                  <Button variant="secondary" className="!px-2 !py-1 text-xs shrink-0" onClick={() => logPlanMeal(m.mealSlot, logDate)}>Logger</Button>
                </div>
                <div className="mt-1.5 space-y-1">
                  {m.items.map((it, i) => {
                    const est = estimateMacros(it.name, it.grams, 'g');
                    const micros = getFoodMicros(it.name, it.grams);
                    const unitHint = naturalUnitHint(it.name, it.grams);
                    const isSwapping = swapFor?.mealSlot === m.mealSlot && swapFor?.itemIndex === i;
                    const isShowingMicros = microsFor?.mealSlot === m.mealSlot && microsFor?.itemIndex === i;
                    return (
                      <div key={i} className="bg-panel border border-line rounded-lg px-2.5 py-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="min-w-0">
                            <span className="font-medium">{it.name}</span>{' '}
                            <span className="text-mute">{it.grams}g{unitHint ? ` (${unitHint})` : ''}</span>
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            {micros && (
                              <button title="Vitamines & minéraux" onClick={() => setMicrosFor((s) => (isShowingMicros ? null : { mealSlot: m.mealSlot, itemIndex: i }))} className="text-mute hover:text-ink cursor-pointer text-[0.6875rem] underline">
                                micros
                              </button>
                            )}
                            {it.category && (
                              <button aria-label="Remplacer" title="Remplacer" onClick={() => setSwapFor((s) => (isSwapping ? null : { mealSlot: m.mealSlot, itemIndex: i }))} className="ui-icon-btn inline-flex items-center justify-center text-mute hover:text-ink cursor-pointer">
                                <Repeat size={11} />
                              </button>
                            )}
                          </span>
                        </div>
                        {est && (
                          <div className="text-[0.6875rem] text-mute mt-0.5">{est.kcal} kcal · {est.protein}g P · {est.carbs}g G · {est.fat}g L</div>
                        )}
                        {isShowingMicros && micros && (
                          <div className="text-[0.6875rem] text-mute mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 border-t border-line pt-1.5">
                            {Object.entries(micros).filter(([, v]) => v.value > 0).map(([k, v]) => (
                              <span key={k}>{MICRONUTRIENT_LABELS[k] || k}: {v.value}{v.unit}</span>
                            ))}
                          </div>
                        )}
                        {isSwapping && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5 border-t border-line pt-1.5">
                            {getSwapOptionsForItem(it).map((alt) => (
                              <button
                                key={alt.name}
                                onClick={() => { swapPlanMealItem(activePlan.id, m.mealSlot, i, alt.name); setSwapFor(null); }}
                                className="text-xs px-2 py-1 rounded-full bg-surface border border-line hover:border-accent-primary cursor-pointer"
                              >
                                {alt.name}
                              </button>
                            ))}
                            {!getSwapOptionsForItem(it).length && <span className="text-xs text-mute">Aucune alternative pour ce budget.</span>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {Object.keys(microTotals).length > 0 && (
        <Card title="Micronutriments du jour">
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            {Object.entries(microRDA).map(([key, rda]) => {
              const logged = microTotals[key]?.value ?? 0;
              if (!logged) return null;
              return (
                <div key={key}>
                  <div className="flex justify-between text-xs mb-1">
                    <span>{MICRONUTRIENT_LABELS[key] || key}</span>
                    <span className="text-mute">{Math.round(logged * 100) / 100}{rda.unit} / {rda.value}{rda.unit}</span>
                  </div>
                  <ProgressBar value={logged} max={rda.value} color={logged >= rda.value ? 'var(--success)' : 'var(--accent-primary)'} />
                </div>
              );
            })}
          </div>
          <p className="text-xs text-mute mt-3">Estimation basée sur les tables CIQUAL / USDA, les variantes de marques et les produits scannés (OpenFoodFacts).</p>
        </Card>
      )}

      <Card title="Macros du jour" action={quality != null && <Badge color={quality >= 70 ? 'var(--success)' : quality >= 40 ? 'var(--warning)' : 'var(--error)'}>{quality}% whole foods</Badge>}>
        <div className="space-y-3">
          {[
            { key: 'protein', label: 'Protéines', unit: 'g' },
            { key: 'carbs', label: 'Glucides', unit: 'g' },
            { key: 'fat', label: 'Lipides', unit: 'g' },
            { key: 'kcal', label: 'Calories', unit: 'kcal' },
          ].map((m) => (
            <div key={m.key}>
              <div className="flex justify-between text-xs mb-1">
                <span>{m.label}</span>
                <span className="text-mute">{Math.round(totals[m.key])} / {targets[m.key]}{m.unit}</span>
              </div>
              <ProgressBar value={totals[m.key]} max={targets[m.key]} color={totals[m.key] >= targets[m.key] ? 'var(--success)' : 'var(--accent-primary)'} />
            </div>
          ))}
        </div>
        <div className="mt-4">
          <Field label="Objectif protéines (g/jour)">
            <Input type="number" min="0" value={proteinTargetG} onChange={(e) => setProteinTarget(e.target.value)} className="w-32" />
          </Field>
        </div>
      </Card>

      <Card title={isLogToday ? 'Enregistré aujourd’hui' : `Enregistré le ${new Date(logDate + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`}>
        {dayEntries.length ? (
          <ul className="space-y-1.5">
            {dayEntries.map((en) => (
              <li key={en.id} className="flex items-center justify-between text-sm bg-surface border border-line rounded-lg px-3 py-2">
                <span>{en.name} {en.brand && <Badge>{en.brand}</Badge>} <span className="text-mute text-xs">({en.amount ?? en.grams}{en.unit && en.unit !== 'g' ? ` ${en.unit}${en.amount > 1 ? 's' : ''}` : 'g'}{en.unit && en.unit !== 'g' ? ` · ${en.grams}g` : ''})</span></span>
                <span className="flex items-center gap-3">
                  <span className="text-mute text-xs">{en.kcal} kcal · {en.protein}g P {!en.matched && '· non reconnu'}</span>
                  <button onClick={() => setEditingMeal(en)} aria-label={`Modifier ${en.name}`} className="ui-icon-btn inline-flex items-center justify-center text-mute hover:text-ink cursor-pointer"><Pencil size={13} /></button>
                  <button onClick={() => deleteWithUndo(null, () => deleteMeal(en.id))} aria-label={`Supprimer ${en.name}`} className="ui-icon-btn inline-flex items-center justify-center text-mute hover:text-bad cursor-pointer"><Trash2 size={13} /></button>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>{isLogToday ? 'Aucun repas enregistré aujourd’hui.' : 'Aucun repas enregistré ce jour-là.'}</EmptyState>
        )}
        {dayEntries.length > 0 && (
          <div className="flex gap-2 mt-3">
            <Input value={templateName} onChange={(e) => setTemplateName(e.target.value)} placeholder="Nom du modèle (ex. Petit-déjeuner habituel)" />
            <Button variant="secondary" onClick={saveTemplate}><span className="flex items-center gap-2"><Plus size={14} /> Enregistrer comme modèle</span></Button>
          </div>
        )}
      </Card>

      {mealTemplates.length > 0 && (
        <Card title="Modèles de repas">
          <ul className="space-y-1.5">
            {mealTemplates.map((t) => (
              <li key={t.id} className="flex items-center justify-between text-sm bg-surface border border-line rounded-lg px-3 py-2">
                <span>{t.name} <span className="text-mute text-xs">({t.items.length} items)</span></span>
                <span className="flex items-center gap-3">
                  <Button variant="secondary" className="!px-2 !py-1 text-xs" onClick={() => logMealTemplate(t.id, logDate)}>Ajouter</Button>
                  <button onClick={() => deleteWithUndo(null, () => deleteMealTemplate(t.id))} className="ui-icon-btn inline-flex items-center justify-center text-mute hover:text-bad cursor-pointer"><Trash2 size={13} /></button>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <EntityFormModal
        open={!!editingMeal}
        onClose={() => setEditingMeal(null)}
        title={`Modifier « ${editingMeal?.name || ''} »`}
        initial={editingMeal}
        fields={[
          { name: 'date', label: 'Jour', type: 'date', max: todayKey() },
          { name: 'time', label: 'Heure', type: 'time' },
          { name: 'amount', label: `Quantité (${editingMeal?.unit || 'g'})`, type: 'number', step: 'any', min: 0.1, hint: 'Les calories et les protéines suivent la quantité.' },
        ]}
        onSave={(v) => editMeal(editingMeal.id, { date: v.date, time: v.time, amount: Number(v.amount) })}
        onDelete={() => deleteMeal(editingMeal.id)}
      />
    </div>
  );
}

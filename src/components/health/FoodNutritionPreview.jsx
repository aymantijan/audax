import { useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import { MICRONUTRIENT_LABELS, convertMicroValue } from '../../utils/micronutrients';

// Live macro, fiber, source and expandable vitamin/mineral preview shown
// underneath the quick-log form in NutritionTracker.
export default function FoodNutritionPreview({ estimate, rda }) {
  const [open, setOpen] = useState(false);
  if (!estimate) return null;

  const microRows = Object.entries(estimate.micros || {})
    .filter(([, v]) => (Number(v?.value) || 0) > 0)
    .map(([key, v]) => {
      const target = rda?.[key];
      const pct = target ? Math.round((convertMicroValue(v.value, v.unit, target.unit) / target.value) * 100) : null;
      return { key, label: MICRONUTRIENT_LABELS[key] || key, value: v.value, unit: v.unit, pct };
    });

  return (
    <div className="mt-3 rounded-xl border border-line bg-surface/80 px-3.5 py-2.5 text-xs space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-ink">{estimate.matchedName}</span>
          <span className="font-data text-ink">
            {estimate.grams} g · <b>{estimate.kcal} kcal</b> · {estimate.protein}g P · {estimate.carbs}g G · {estimate.fat}g L
            {estimate.fiber != null && ` · ${estimate.fiber}g fibres`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-card border border-line px-2 py-0.5 text-[0.6875rem] text-mute">
            {estimate.brand || estimate.source}
          </span>
          {microRows.length > 0 && (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              className="btn-press inline-flex items-center gap-1 text-accent hover:underline font-medium cursor-pointer"
            >
              <Sparkles size={12} />
              Vitamines & minéraux ({microRows.length})
              <ChevronDown size={12} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {open && microRows.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-1.5 pt-2 border-t border-line/70">
          {microRows.map((m) => (
            <div key={m.key} className="flex items-center justify-between gap-2">
              <span className="text-mute truncate">{m.label}</span>
              <span className="font-data text-ink whitespace-nowrap">
                {m.value}{m.unit}{m.pct != null && m.pct > 0 ? <span className="text-mute"> ({m.pct}%)</span> : null}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Monitor, Sun, Moon, Contrast } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { TEXT_SIZES, resolveDisplay, saveLocalDisplay, applyDisplay } from '../../utils/display';
import { LANGUAGES, t } from '../../i18n';

const chip = (active) => `ui-btn btn-press flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm cursor-pointer ${active ? 'border-accent bg-accent/10 text-accent font-semibold' : 'border-line text-mute hover:text-ink'}`;

// Language, text size, theme and contrast in one place (A4, G4). Shown on the very first
// screen and in Paramètres → Affichage. Applies at once; saved on the profile
// when there is one, and on this device either way.
export default function DisplayControls({ compact = false }) {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const [d, setD] = useState(() => resolveDisplay(user));

  const set = (patch) => {
    const next = { ...d, ...patch };
    setD(next);
    saveLocalDisplay(patch);
    if (user) updateProfile(patch);
    applyDisplay(next);
  };

  const themes = [
    { value: 'auto', label: t('Auto'), Icon: Monitor },
    { value: 'light', label: t('Clair'), Icon: Sun },
    { value: 'dark', label: t('Sombre'), Icon: Moon },
  ];

  return (
    <div className={compact ? 'space-y-2' : 'space-y-4'}>
      <div>
        {!compact && <div className="text-sm font-medium mb-1.5">{t('Langue')}</div>}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label={t('Langue')}>
          {LANGUAGES.map((l) => (
            <button key={l.value} type="button" lang={l.value} aria-pressed={d.language === l.value} onClick={() => set({ language: l.value })} className={chip(d.language === l.value)}>
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        {!compact && <div className="text-sm font-medium mb-1.5">{t('Taille du texte')}</div>}
        <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('Taille du texte')}>
          {TEXT_SIZES.map((s, i) => (
            <button key={s.value} type="button" aria-pressed={d.textSize === s.value} onClick={() => set({ textSize: s.value })} className={chip(d.textSize === s.value)}>
              <span style={{ fontSize: `${1 + i * 0.2}em` }} aria-hidden="true">Aa</span>
              {!compact && <span className="text-xs">{t(s.label)}</span>}
              {compact && <span className="sr-only">{t(s.label)}</span>}
            </button>
          ))}
        </div>
      </div>
      <div className={compact ? 'space-y-2' : 'grid sm:grid-cols-2 gap-2 items-end'}>
        <div>
          {!compact && <div className="text-sm font-medium mb-1.5">{t('Thème')}</div>}
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={t('Thème')}>
            {themes.map(({ value, label, Icon }) => (
              <button key={value} type="button" aria-pressed={d.theme === value} onClick={() => set({ theme: value })} className={chip(d.theme === value)}>
                <Icon size={15} /> <span className="text-xs sm:text-sm">{label}</span>
              </button>
            ))}
          </div>
        </div>
        <button type="button" aria-pressed={d.contrast === 'high'} onClick={() => set({ contrast: d.contrast === 'high' ? 'normal' : 'high' })} className={chip(d.contrast === 'high')}>
          <Contrast size={15} /> {t('Contraste fort')}
        </button>
      </div>
    </div>
  );
}

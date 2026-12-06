// « Lisible par tous » (chantier 4): text size, contrast and theme.
// Saved on the profile (every device follows) and on this device, so the very
// first screen — before any account exists — already uses them.
// The CSS lives in styles/globals.css ([data-text], [data-contrast], [data-theme]).
// The language (chantier 6b) travels with them.
import { setLanguage } from '../i18n/index.js';

export const THEME_MODES = [
  { value: 'auto', label: 'Auto' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
];

export function effectiveTheme(theme) {
  if (theme === 'light' || theme === 'dark') return theme;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  return 'light';
}

export const TEXT_SIZES = [
  { value: 'normal', label: 'Normal', sample: 'Aa' },
  { value: 'grand', label: 'Grand', sample: 'Aa' },
  { value: 'tres-grand', label: 'Très grand', sample: 'Aa' },
];

const KEY = 'audax-display';

export function readLocalDisplay() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export function saveLocalDisplay(patch) {
  const next = { ...readLocalDisplay(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
  return next;
}

// Profile values win; the device values cover the time before an account.
export function resolveDisplay(user) {
  const local = readLocalDisplay();
  return {
    theme: user?.theme || local.theme || 'auto',
    textSize: user?.textSize || local.textSize || 'normal',
    contrast: user?.contrast || local.contrast || 'normal',
    language: user?.language || local.language || 'fr',
  };
}

export function applyDisplay({ theme, textSize, contrast, language }) {
  const root = document.documentElement;
  setLanguage(language || 'fr'); // sets lang/dir and loads the dictionary (i18n/index.js)
  const eff = effectiveTheme(theme);
  root.dataset.theme = eff;
  root.dataset.text = textSize || 'normal';
  root.dataset.contrast = contrast || 'normal';
  const meta = document.querySelector?.('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', eff === 'dark' ? '#0b0e14' : '#f7f6f2');
}

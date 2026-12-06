import { useNavigate, Link } from 'react-router-dom';
import { Flame, HeartPulse, GraduationCap, ShieldCheck, Type, RotateCcw, Smartphone, Eye, Check, ArrowRight } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { canOfferDemo, startDemo } from '../../services/demo';
import PublicPage from '../../components/layout/PublicPage';
import LandingPreview from '../../components/public/LandingPreview';
import DisplayControls from '../../components/common/DisplayControls';
import { Button, Card } from '../../components/common/ui';
import { t } from '../../i18n';
import { PILLARS, FOR_WHOM, PROMISES } from '../../utils/landing-content';

const ICONS = {
  habits: Flame,
  health: HeartPulse,
  learn: GraduationCap,
  type: Type,
  undo: RotateCcw,
  phone: Smartphone,
  shield: ShieldCheck,
};

export default function Landing() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const demoOk = !user && canOfferDemo();
  const tryDemo = () => { startDemo(); navigate('/today', { replace: true }); };

  return (
    <PublicPage narrow={false}>
      <section className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-4 pb-8">
        <div className="lg:col-span-6 animate-in">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs font-medium text-mute mb-5">
            <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
            {t('Gratuit · Sans pub · Téléphone et ordinateur')}
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold leading-[1.12] tracking-tight text-ink">
            {t('Un seul écran chaque matin pour tes habitudes et ta santé.')}
          </h1>
          <p className="text-mute mt-4 text-[1.05rem] leading-relaxed max-w-xl">
            {t('Coche tes habitudes, suis ton énergie et ton sport, et garde tes études organisées si tu en as besoin — simplement, à ton rythme.')}
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-7">
            <Button onClick={() => navigate(user ? '/today' : '/welcome')} className="!px-5 !py-3">
              <span className="flex items-center gap-2">
                {user ? t('Ouvrir VAUDAX') : t('Créer mon compte')}
                <ArrowRight size={16} />
              </span>
            </Button>
            {demoOk && (
              <Button variant="secondary" onClick={tryDemo} className="!px-5 !py-3">
                <span className="flex items-center gap-2"><Eye size={16} /> {t('Essayer sans compte')}</span>
              </Button>
            )}
          </div>
          {demoOk && <p className="text-xs text-mute mt-3">{t('L’exemple s’ouvre sans compte et s’efface quand tu le quittes.')}</p>}
        </div>

        <div className="lg:col-span-6 animate-in stagger-1">
          <LandingPreview />
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-5 mt-12">
        {PILLARS.map((p, idx) => {
          const Icon = ICONS[p.icon];
          return (
            <div key={p.title} className={`rounded-2xl border border-line bg-card p-6 card-surface hover:-translate-y-0.5 animate-in stagger-${idx + 1}`}>
              <div className="flex items-center gap-3 mb-3">
                <span
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: `color-mix(in srgb, ${p.color} 14%, transparent)`, color: p.color }}
                >
                  <Icon size={20} />
                </span>
                <h2 className="text-lg font-semibold text-ink">{t(p.title)}</h2>
              </div>
              <p className="text-sm text-mute leading-relaxed">{t(p.text)}</p>
            </div>
          );
        })}
      </section>

      <section className="grid md:grid-cols-2 gap-6 mt-12">
        <Card title={t('Pour qui ?')}>
          <ul className="space-y-2.5 text-sm">
            {FOR_WHOM.map((x) => (
              <li key={x} className="flex gap-2.5">
                <Check size={17} className="text-good shrink-0 mt-0.5" />
                <span>{t(x)}</span>
              </li>
            ))}
          </ul>
          <p className="text-mute text-xs mt-4">{t('Tu choisis ce qui t’aide : le reste reste caché.')}</p>
        </Card>
        <Card title={t('Ce qui ne change jamais')}>
          <ul className="space-y-3 text-sm">
            {PROMISES.map((p) => {
              const Icon = ICONS[p.icon];
              return (
                <li key={p.text} className="flex gap-2.5">
                  <Icon size={17} className="text-accent shrink-0 mt-0.5" />
                  <span>{t(p.text)}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>

      <section className="mt-10 rounded-2xl border border-line bg-card p-5 card-surface" aria-label={t('Langue et confort de lecture')}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="text-sm font-semibold text-ink">{t('Langue et confort de lecture')}</div>
          <div className="text-xs text-mute">{t('Thème clair, sombre ou automatique selon ton téléphone.')}</div>
        </div>
        <DisplayControls compact />
      </section>

      <Card variant="featured" className="mt-10 text-center p-6 sm:p-8">
        <h2 className="text-xl sm:text-2xl font-bold text-ink">{t('Gratuit, en français, anglais, espagnol et arabe')}</h2>
        <p className="text-mute mt-2 max-w-xl mx-auto text-sm leading-relaxed">
          {t('Pas d’application à télécharger dans un magasin : VAUDAX s’installe depuis le navigateur, en deux gestes.')}
        </p>
        <div className="flex flex-wrap justify-center gap-3 mt-5">
          <Button onClick={() => navigate(user ? '/today' : '/welcome')}>{user ? t('Ouvrir VAUDAX') : t('Créer mon compte')}</Button>
          <Link to="/installer" className="ui-btn btn-press inline-flex items-center rounded-xl border border-line bg-card px-4 py-2 text-sm font-medium text-ink hover:border-accent">
            {t('Comment l’installer sur mon téléphone')}
          </Link>
        </div>
      </Card>
    </PublicPage>
  );
}

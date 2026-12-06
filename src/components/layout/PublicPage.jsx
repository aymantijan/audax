import { Link } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { FEEDBACK_EMAIL } from '../../utils/feedback';
import { t } from '../../i18n';
import { PUBLIC_LINKS } from '../../utils/landing-content';

// Frame of the pages anyone can open without an account (chantier 8):
// présentation, installation, confidentialité, conditions, accessibilité.
export function PublicFooter() {
  return (
    <footer className="border-t border-line mt-12 pt-6 pb-10 text-sm text-mute">
      <nav aria-label={t('Liens utiles')} className="flex flex-wrap gap-x-5 gap-y-2">
        {PUBLIC_LINKS.map((l) => <Link key={l.to} to={l.to} className="hover:text-ink underline-offset-4 hover:underline">{t(l.label)}</Link>)}
        <a href={`mailto:${FEEDBACK_EMAIL}`} className="hover:text-ink underline-offset-4 hover:underline">{t('Contact')}</a>
      </nav>
      <p className="mt-4 text-xs">{t('VAUDAX est gratuit, sans publicité, et ne vend aucune donnée.')}</p>
    </footer>
  );
}

export default function PublicPage({ children, narrow = true }) {
  const user = useAuthStore((s) => s.user);
  return (
    <div className="min-h-screen bg-base text-ink">
      <header className="sticky top-0 z-40 border-b border-line glass-bar">
        <div className={`${narrow ? 'max-w-3xl' : 'max-w-6xl'} mx-auto px-4 h-16 flex items-center justify-between gap-3`}>
          <Link to="/decouvrir" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shadow-sm"><Zap size={16} className="text-on-accent" /></span>
            <span className="font-display text-xl tracking-widest">VAUDAX</span>
          </Link>
          <Link to={user ? '/today' : '/welcome'} className="ui-btn btn-press rounded-xl border border-line bg-card px-3.5 py-2 text-sm font-medium hover:border-accent transition-colors">{user ? t('Ouvrir VAUDAX') : t('Se connecter')}</Link>
        </div>
      </header>
      <main className={`${narrow ? 'max-w-3xl' : 'max-w-6xl'} mx-auto px-4 py-8 sm:py-10`}>
        {children}
        <PublicFooter />
      </main>
    </div>
  );
}

import { Link, useLocation } from 'react-router-dom';
import { MOBILE_POLES, poleByKey, poleOfPath } from '../../utils/navigation';
import { t } from '../../i18n';

// Phone bottom bar: the sections. Aujourd'hui is raised only when it sits in
// the exact middle (odd number of sections).
// Inside a section, the sub-menu under the top bar reaches its pages.
export default function MobileTabBar() {
  const location = useLocation();
  const activePole = poleOfPath(location.pathname);
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-50 glass-bar border-t border-line flex items-stretch"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label={t('Sections')}
    >
      {MOBILE_POLES.map((key, i) => {
        const pole = poleByKey(key);
        const active = activePole?.key === key;
        const center = key === 'today' && MOBILE_POLES.length % 2 === 1 && i === (MOBILE_POLES.length - 1) / 2;
        return (
          <Link
            key={key}
            to={pole.home}
            aria-current={active ? 'page' : undefined}
            className={`btn-press flex flex-col items-center justify-center gap-0.5 flex-1 min-h-[56px] py-1.5 text-[0.6875rem] ${active ? 'text-accent font-semibold' : 'text-mute'}`}
          >
            {center ? (
              <span className={`-mt-5 mb-0.5 w-12 h-12 rounded-full flex items-center justify-center shadow-lg border-4 border-base ${active ? 'bg-accent text-on-accent' : 'bg-card text-ink'}`}>
                <pole.icon size={21} />
              </span>
            ) : (
              <pole.icon size={20} />
            )}
            {t(pole.short)}
          </Link>
        );
      })}
    </nav>
  );
}

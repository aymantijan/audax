import { useState } from 'react';
import { Zap } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { isSupabaseConfigured } from '../services/supabase';
import CloudAuthPanel from '../components/auth/CloudAuthPanel';
import DisplayControls from '../components/common/DisplayControls';
import { Button, Field, Input, Select } from '../components/common/ui';
import { t } from '../i18n';
import { Link } from 'react-router-dom';
import { PublicFooter } from '../components/layout/PublicPage';
import { FINANCE_PAUSED } from '../utils/navigation';

// When Supabase is configured, cloud accounts are the ONLY path — a local-only
// "just type a name" fallback next to it would let anyone on a shared deployed
// URL spin up an indistinguishable, unsynced, device-local profile (which is
// exactly what happened in production: every visitor looked like they had the
// same default $52k demo account, because they did — nothing tied it to them).
// The local-only flow still exists for people running AUDAX purely offline
// with no Supabase project at all.
export default function Welcome() {
  const register = useAuthStore((s) => s.register);
  const [form, setForm] = useState({ name: '', email: '', primaryDomain: 'learning', gender: '' });
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError(t('Indique ton prénom pour continuer.'));
    register(form); // takes the reading comfort chosen above (authStore → readLocalDisplay)
  };

  return (
    <div className="min-h-screen bg-base text-ink flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2.5 mb-2">
          <span className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center shadow-sm">
            <Zap size={20} className="text-on-accent" />
          </span>
          <h1 className="text-3xl font-bold tracking-widest">VAUDAX</h1>
        </div>
        <p className="text-center text-mute mb-8 text-sm">
          {isSupabaseConfigured
            ? t('Habitudes, santé, études : organise tes journées au même endroit. Connecte-toi ou crée ton compte.')
            : t('Habitudes, santé, études : organise tes journées au même endroit. Tout reste sur cet appareil.')}
        </p>

        {/* Confort de lecture dès le premier écran (A4) */}
        <div className="mb-4 rounded-xl border border-line bg-card p-3 card-surface">
          <div className="text-xs text-mute mb-2">{t('Langue et confort de lecture')}</div>
          <DisplayControls compact />
        </div>

        <p className="text-center text-sm mb-4"><Link to="/decouvrir" className="text-accent hover:underline">{t('Découvrir VAUDAX avant de commencer')}</Link></p>

        {isSupabaseConfigured ? (
          <CloudAuthPanel />
        ) : (
          <form onSubmit={submit} className="bg-card border border-line rounded-2xl p-6 space-y-4 card-surface">
            <Field label={t('Prénom')}>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('Ton prénom')} autoFocus />
            </Field>
            <Field label={t('E-mail (facultatif)')}>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder={t('toi@exemple.com')} />
            </Field>
            <Field label={t('Ce qui compte le plus pour toi en ce moment')} hint={t('Pèse davantage dans ton score global. Modifiable dans les paramètres.')}>
              <Select
                value={form.primaryDomain}
                onChange={(e) => setForm({ ...form, primaryDomain: e.target.value })}
                options={[
                  { value: 'learning', label: t('Études et apprentissage') },
                  ...(FINANCE_PAUSED ? [] : [{ value: 'finance', label: t('Argent et finances') }]),
                  { value: 'health', label: t('Santé et forme') },
                  { value: 'growthOutput', label: t('Progression et création') },
                ]}
              />
            </Field>
            <Field label={t('Sexe (facultatif)')} hint={t('Sert seulement aux calculs Santé (calories, cycle). Tu peux le donner plus tard.')}>
              <Select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                options={[{ value: '', label: t('Je préfère ne pas dire') }, { value: 'female', label: t('Femme') }, { value: 'male', label: t('Homme') }]}
              />
            </Field>
            {error && <p className="text-bad text-sm">{error}</p>}
            <Button type="submit" className="w-full">
              {t('Commencer')}
            </Button>
          </form>
        )}
        <PublicFooter />
      </div>
    </div>
  );
}

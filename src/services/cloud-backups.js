// Hourly cloud snapshots (supabase/migrations/012_app_state_backups.sql).
// Users can only read and restore their own snapshots (enforced by RLS + auth.uid()).
import { supabase, isSupabaseConfigured } from './supabase';
import { stopCloudSync } from './cloud-sync';
import { baseStoreFor } from './sync-base-store';
import { DATA_STORES } from '../store/registry';
import { getSession } from './auth-supabase';

export async function listCloudBackups(limit = 24) {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('app_state_backups')
    .select('id, snapshot_at')
    .order('snapshot_at', { ascending: false })
    .limit(limit);
  if (error) return [];
  return data || [];
}

export async function restoreCloudBackup(backupId) {
  if (!isSupabaseConfigured) throw new Error('Cloud sync non configuré.');
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) throw new Error('Connecte-toi pour restaurer une sauvegarde cloud.');

  // Pause live sync before overwriting server rows so this tab doesn't race with old state.
  stopCloudSync();
  const { data, error } = await supabase.rpc('restore_app_state_backup', { backup_id: backupId });
  if (error) throw new Error(error.message || 'Restauration impossible.');

  // Clear local sync bases and seen flags so the reload pulls the restored server rows cleanly.
  const bases = baseStoreFor(userId);
  for (const { name, store } of DATA_STORES) {
    await bases.set(name, null);
    if (name !== 'auth' && store.getInitialState) store.setState(store.getInitialState(), true);
  }
  try { localStorage.removeItem(`audax-sync-seen:${userId}`); } catch { /* ignore */ }
  return Number(data) || 0;
}

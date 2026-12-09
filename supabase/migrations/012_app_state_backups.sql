-- Automatic hourly snapshots of every user's `app_state` (runs every hour via pg_cron).
-- Deduplicated per user (only inserts when data changed since the last snapshot),
-- with automatic retention (7 days of hourly snapshots + 30 days of daily snapshots),
-- strict per-user RLS (read-only for users so a client bug can never erase backups),
-- and an RPC to restore any snapshot safely.
-- Safe to re-run.

create extension if not exists pg_cron;

create table if not exists public.app_state_backups (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  snapshot_at timestamptz not null default now(),
  stores jsonb not null,
  data_hash text not null
);

create index if not exists idx_app_state_backups_user_time
  on public.app_state_backups (user_id, snapshot_at desc);

alter table public.app_state_backups enable row level security;

drop policy if exists "select own app_state_backups" on public.app_state_backups;
create policy "select own app_state_backups"
  on public.app_state_backups for select
  using (auth.uid() = user_id);

-- Snapshot every user's current `app_state` if anything changed since their last snapshot,
-- then prune snapshots older than 30 days (keeping all hourly snapshots for the last 7 days
-- and 1 per day between 7 and 30 days).
create or replace function public.take_hourly_app_state_backups()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted_count integer := 0;
begin
  with current_snapshots as (
    select
      user_id,
      jsonb_object_agg(store_name, data order by store_name) as stores
    from public.app_state
    group by user_id
  ),
  hashed as (
    select
      user_id,
      stores,
      md5(stores::text) as data_hash
    from current_snapshots
  ),
  latest as (
    select distinct on (user_id)
      user_id,
      data_hash
    from public.app_state_backups
    order by user_id, snapshot_at desc
  ),
  ins as (
    insert into public.app_state_backups (user_id, stores, data_hash)
    select h.user_id, h.stores, h.data_hash
    from hashed h
    left join latest l on l.user_id = h.user_id
    where l.data_hash is null or l.data_hash <> h.data_hash
    returning 1
  )
  select count(*) into inserted_count from ins;

  -- Retention: delete anything older than 30 days.
  delete from public.app_state_backups
  where snapshot_at < now() - interval '30 days';

  -- Between 7 and 30 days, keep only the latest snapshot per user per UTC day.
  delete from public.app_state_backups b
  where b.snapshot_at < now() - interval '7 days'
    and b.id not in (
      select distinct on (user_id, date_trunc('day', snapshot_at at time zone 'UTC')) id
      from public.app_state_backups
      where snapshot_at < now() - interval '7 days'
      order by user_id, date_trunc('day', snapshot_at at time zone 'UTC'), snapshot_at desc
    );

  return inserted_count;
end;
$$;

-- Restore one of the caller's own hourly snapshots back into `app_state`.
-- Takes a safety snapshot of current state first so even a restore is reversible.
create or replace function public.restore_app_state_backup(backup_id bigint)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  snap jsonb;
  restored_count integer := 0;
  k text;
  v jsonb;
begin
  if uid is null then
    raise exception 'Authentication required';
  end if;

  select stores into snap
  from public.app_state_backups
  where id = backup_id and user_id = uid;

  if snap is null then
    raise exception 'Backup not found';
  end if;

  -- Safety net: capture current state before overwriting.
  perform public.take_hourly_app_state_backups();

  for k, v in select key, value from jsonb_each(snap)
  loop
    insert into public.app_state (user_id, store_name, data, updated_at)
    values (uid, k, v, now())
    on conflict (user_id, store_name)
    do update set data = excluded.data, updated_at = now();
    restored_count := restored_count + 1;
  end loop;

  return restored_count;
end;
$$;

grant execute on function public.restore_app_state_backup(bigint) to authenticated;

-- Schedule every hour at minute 0.
select cron.unschedule(jobid) from cron.job where jobname = 'audax-hourly-backups';

select cron.schedule(
  'audax-hourly-backups',
  '0 * * * *',
  $$select public.take_hourly_app_state_backups();$$
);

-- Take an initial snapshot immediately.
select public.take_hourly_app_state_backups();

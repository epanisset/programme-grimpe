-- Une ligne par utilisateur : toute sa progression et son programme en JSON.
create table if not exists public.grimpe_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.grimpe_state enable row level security;
create policy "grimpe_select_own" on public.grimpe_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "grimpe_insert_own" on public.grimpe_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "grimpe_update_own" on public.grimpe_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "grimpe_delete_own" on public.grimpe_state for delete to authenticated using ((select auth.uid()) = user_id);

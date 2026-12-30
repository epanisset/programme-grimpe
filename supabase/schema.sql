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

-- Compteur d'usage de la fonction Gemini (plafond quotidien par utilisateur)
create table if not exists public.grimpe_gemini_usage (
  user_id uuid not null,
  day date not null,
  n int not null default 0,
  primary key (user_id, day)
);
alter table public.grimpe_gemini_usage enable row level security;
create or replace function public.grimpe_gemini_bump(p_user uuid) returns int
language plpgsql security definer set search_path = public as $$
declare c int;
begin
  insert into public.grimpe_gemini_usage(user_id, day, n) values (p_user, current_date, 1)
  on conflict (user_id, day) do update set n = public.grimpe_gemini_usage.n + 1
  returning n into c;
  return c;
end $$;
revoke execute on function public.grimpe_gemini_bump(uuid) from public, anon, authenticated;
grant execute on function public.grimpe_gemini_bump(uuid) to service_role;

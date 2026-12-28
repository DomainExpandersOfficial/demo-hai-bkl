-- Phase 8: keep public.creator_profiles in sync for every creator account.
-- Root cause: signup/onboarding inserts into private public.profiles only, so new
-- creators stay invisible in Explore / Home / Messaging until they manually save
-- /dashboard/freelancer/profile once.
-- Safe to re-run (idempotent). Run in Supabase SQL Editor for ptwxmhcvmhgmglzhuziy.

begin;

-- 1. Backfill any existing creator accounts missing from creator_profiles.
insert into public.creator_profiles (id, full_name)
select p.id, coalesce(nullif(trim(p.full_name), ''), 'WellCraft Creator')
from public.profiles p
where p.role = 'creator'
  and not exists (
    select 1 from public.creator_profiles cp where cp.id = p.id
  )
on conflict (id) do nothing;

-- 2. Auto-create a public creator_profiles row whenever a creator profile is inserted or updated.
create or replace function public.sync_creator_profile_on_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role = 'creator' then
    insert into public.creator_profiles (id, full_name)
    values (new.id, coalesce(nullif(trim(new.full_name), ''), 'WellCraft Creator'))
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_sync_creator_profile on public.profiles;
create trigger profiles_sync_creator_profile
  after insert or update of role, full_name on public.profiles
  for each row execute function public.sync_creator_profile_on_change();

commit;

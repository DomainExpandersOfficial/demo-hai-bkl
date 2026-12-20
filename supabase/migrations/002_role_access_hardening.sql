-- Phase 3: role immutability, private profiles and strictly two roles.
-- Run after 001_auth_profiles.sql.

-- Exactly two roles, even if the table was created by an older migration.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_role_check'
  ) then
    alter table public.profiles
      add constraint profiles_role_check check (role in ('client', 'creator'));
  end if;
end $$;

-- Private user data: anonymous users get no table access at all.
grant usage on schema public to authenticated;
revoke all on public.profiles from anon;
revoke update, delete on public.profiles from authenticated;
grant select, insert on public.profiles to authenticated;
-- Ordinary profile updates are limited to the display name. Role is not writable.
grant update (full_name) on public.profiles to authenticated;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (
    auth.uid() = id
    and char_length(trim(full_name)) > 0
    and role = coalesce(nullif(auth.jwt() -> 'user_metadata' ->> 'role', ''), 'client')
  );

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Defense in depth: even a privileged update path cannot change a role.
create or replace function public.enforce_profile_role_immutable()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    raise exception 'Role cannot be changed through profile updates';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_role_immutable on public.profiles;
create trigger profiles_role_immutable
  before update on public.profiles
  for each row execute function public.enforce_profile_role_immutable();

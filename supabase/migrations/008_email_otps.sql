-- Phase 9: Auth.js Email OTP storage & O(1) service-role helpers.
-- Safe to re-run (idempotent). RLS enabled with NO anon/authenticated policies:
-- only the server-side SUPABASE_SERVICE_ROLE_KEY may access email_otps or call these RPCs.

create extension if not exists pgcrypto;

create table if not exists public.email_otps (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code_hash text not null,
  intent text not null default 'login' check (intent in ('login', 'signup')),
  full_name text not null default '',
  role text not null default 'client' check (role in ('client', 'creator')),
  attempts integer not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists email_otps_email_created_idx
  on public.email_otps (lower(email), created_at desc);

create index if not exists email_otps_expires_idx
  on public.email_otps (expires_at);

alter table public.email_otps enable row level security;
revoke all on table public.email_otps from anon, authenticated;

-- O(1) indexed lookup in auth.users so we never paginate admin.listUsers().
create or replace function public.find_auth_user_by_email(p_email text)
returns table(id uuid, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb)
language sql
security definer
set search_path = auth, public
stable
as $$
  select u.id, u.email::text, u.email_confirmed_at, u.raw_user_meta_data
  from auth.users u
  where lower(u.email) = lower(trim(p_email))
  limit 1;
$$;

revoke all on function public.find_auth_user_by_email(text) from public, anon, authenticated;
grant execute on function public.find_auth_user_by_email(text) to service_role;

-- Atomic single-use OTP verification with brute-force attempt cap (max 5 tries).
-- Locks the latest unconsumed OTP row for this email (FOR UPDATE) to prevent race conditions.
create or replace function public.consume_email_otp(p_email text, p_code_hash text)
returns table(ok boolean, reason text, intent text, full_name text, role text)
language plpgsql
security definer
set search_path = public
as $$
declare
  rec public.email_otps%rowtype;
begin
  select *
    into rec
  from public.email_otps o
  where lower(o.email) = lower(trim(p_email))
    and o.consumed_at is null
  order by o.created_at desc
  limit 1
  for update;

  if not found then
    return query select false, 'no_code'::text, null::text, null::text, null::text;
    return;
  end if;

  if rec.expires_at < now() then
    update public.email_otps set consumed_at = now() where id = rec.id;
    return query select false, 'expired'::text, null::text, null::text, null::text;
    return;
  end if;

  if rec.attempts >= 5 then
    update public.email_otps set consumed_at = now() where id = rec.id;
    return query select false, 'too_many_attempts'::text, null::text, null::text, null::text;
    return;
  end if;

  if rec.code_hash <> p_code_hash then
    update public.email_otps
       set attempts = attempts + 1,
           consumed_at = case when attempts + 1 >= 5 then now() else null end
     where id = rec.id;
    return query select false, 'invalid'::text, null::text, null::text, null::text;
    return;
  end if;

  update public.email_otps
     set consumed_at = now(),
         attempts = attempts + 1
   where id = rec.id;

  return query select true, 'ok'::text, rec.intent, rec.full_name, rec.role;
end;
$$;

revoke all on function public.consume_email_otp(text, text) from public, anon, authenticated;
grant execute on function public.consume_email_otp(text, text) to service_role;

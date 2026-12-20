-- Phase 5: client booking lifecycle, status transitions and real reviews.
-- Run after 003_creator_workspace.sql. Safe to re-run.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Booking lifecycle columns
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'booking_leads' and column_name = 'budget'
  ) then
    alter table public.booking_leads add column budget numeric(12, 2);
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'booking_leads' and column_name = 'deadline'
  ) then
    alter table public.booking_leads add column deadline date;
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'booking_leads' and column_name = 'started_at'
  ) then
    alter table public.booking_leads add column started_at timestamptz;
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'booking_leads' and column_name = 'completed_at'
  ) then
    alter table public.booking_leads add column completed_at timestamptz;
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'booking_leads' and column_name = 'cancelled_at'
  ) then
    alter table public.booking_leads add column cancelled_at timestamptz;
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'booking_leads' and column_name = 'updated_at'
  ) then
    alter table public.booking_leads add column updated_at timestamptz not null default now();
  end if;
end $$;

-- Map Phase 4 statuses onto the Phase 5 vocabulary.
update public.booking_leads set status = 'pending' where status = 'new';
update public.booking_leads set status = 'accepted' where status = 'contacted';
update public.booking_leads set status = 'rejected' where status = 'declined';

alter table public.booking_leads drop constraint if exists booking_leads_status_check;
alter table public.booking_leads add constraint booking_leads_status_check
  check (status in ('pending', 'accepted', 'rejected', 'in_progress', 'completed', 'cancelled'));

alter table public.booking_leads drop constraint if exists booking_leads_budget_check;
alter table public.booking_leads add constraint booking_leads_budget_check
  check (budget is null or budget >= 0);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists booking_leads_updated_at on public.booking_leads;
create trigger booking_leads_updated_at
  before update on public.booking_leads
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Status transition enforcement (runs with the caller's identity)
-- ---------------------------------------------------------------------------

create or replace function public.validate_booking_transition()
returns trigger
language plpgsql
security invoker
as $$
declare
  actor uuid := auth.uid();
  by_creator boolean := actor = new.creator_id;
  by_client boolean := actor = new.client_id;
begin
  if not (by_creator or by_client) then
    raise exception 'You are not a participant in this booking';
  end if;

  -- Booking facts are fixed at submission; only status may move.
  if new.creator_id is distinct from old.creator_id
     or new.client_id is distinct from old.client_id
     or new.service_id is distinct from old.service_id
     or new.subject is distinct from old.subject
     or new.message is distinct from old.message
     or new.budget is distinct from old.budget
     or new.deadline is distinct from old.deadline then
    raise exception 'Booking details cannot be changed after submission';
  end if;

  if new.status is distinct from old.status then
    if by_creator then
      if not (
        (old.status = 'pending' and new.status in ('accepted', 'rejected', 'cancelled'))
        or (old.status = 'accepted' and new.status in ('in_progress', 'completed', 'cancelled'))
        or (old.status = 'in_progress' and new.status in ('completed', 'cancelled'))
      ) then
        raise exception 'Invalid creator status transition';
      end if;
    elsif not (
      new.status = 'cancelled' and old.status in ('pending', 'accepted', 'in_progress')
    ) then
      raise exception 'Clients may only cancel an active booking';
    end if;
  end if;

  if new.status = 'in_progress' and old.status is distinct from 'in_progress' then
    new.started_at := now();
  end if;
  if new.status = 'completed' and old.status is distinct from 'completed' then
    new.completed_at := now();
  end if;
  if new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    new.cancelled_at := now();
  end if;

  return new;
end;
$$;

drop trigger if exists booking_leads_transition on public.booking_leads;
create trigger booking_leads_transition
  before update on public.booking_leads
  for each row execute function public.validate_booking_transition();

-- ---------------------------------------------------------------------------
-- Booking RLS: participants see their bookings, only status is updateable
-- ---------------------------------------------------------------------------

drop policy if exists "Creators update lead status" on public.booking_leads;
drop policy if exists "Participants update booking status" on public.booking_leads;
create policy "Participants update booking status"
  on public.booking_leads for update
  to authenticated
  using (auth.uid() = creator_id or auth.uid() = client_id)
  with check (auth.uid() = creator_id or auth.uid() = client_id);

drop policy if exists "Clients insert own leads" on public.booking_leads;
create policy "Clients insert own leads"
  on public.booking_leads for insert
  to authenticated
  with check (auth.uid() = client_id and status = 'pending');

-- ---------------------------------------------------------------------------
-- Reviews: a client may review only their own completed booking, once
-- ---------------------------------------------------------------------------

create table if not exists public.project_reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.booking_leads(id) on delete cascade,
  creator_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references auth.users(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists project_reviews_creator_idx on public.project_reviews (creator_id);

alter table public.project_reviews enable row level security;

grant select on public.project_reviews to anon, authenticated;
grant insert, update, delete on public.project_reviews to authenticated;

drop trigger if exists project_reviews_updated_at on public.project_reviews;
create trigger project_reviews_updated_at
  before update on public.project_reviews
  for each row execute function public.set_updated_at();

drop policy if exists "Reviews are public" on public.project_reviews;
create policy "Reviews are public"
  on public.project_reviews for select
  to anon, authenticated
  using (true);

drop policy if exists "Clients review own completed bookings" on public.project_reviews;
create policy "Clients review own completed bookings"
  on public.project_reviews for insert
  to authenticated
  with check (
    auth.uid() = client_id
    and exists (
      select 1 from public.booking_leads b
      where b.id = booking_id
        and b.client_id = auth.uid()
        and b.status = 'completed'
    )
  );

drop policy if exists "Clients update own reviews" on public.project_reviews;
create policy "Clients update own reviews"
  on public.project_reviews for update
  to authenticated
  using (auth.uid() = client_id)
  with check (auth.uid() = client_id);

drop policy if exists "Clients delete own reviews" on public.project_reviews;
create policy "Clients delete own reviews"
  on public.project_reviews for delete
  to authenticated
  using (auth.uid() = client_id);

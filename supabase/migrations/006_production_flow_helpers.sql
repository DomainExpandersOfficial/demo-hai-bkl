-- Phase 7: real public reviewer display names + real creator completed counts.
-- Safe to re-run (idempotent). Run in Supabase SQL Editor for ptwxmhcvmhgmglzhuziy.

begin;

-- 1. Store public display name snapshot on each review (keeps public.profiles private).
alter table public.project_reviews
  add column if not exists reviewer_name text;

-- Backfill existing reviews from profiles (runs with SQL Editor privileges).
update public.project_reviews pr
set reviewer_name = coalesce(nullif(trim(p.full_name), ''), 'WellCraft Client')
from public.profiles p
where p.id = pr.client_id
  and (pr.reviewer_name is null or trim(pr.reviewer_name) = '');

-- Automatically stamp reviewer_name on insert when caller doesn't pass one.
create or replace function public.stamp_review_author_name()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select coalesce(nullif(trim(p.full_name), ''), new.reviewer_name, 'WellCraft Client')
    into new.reviewer_name
  from public.profiles p
  where p.id = new.client_id;

  if new.reviewer_name is null or trim(new.reviewer_name) = '' then
    new.reviewer_name := 'WellCraft Client';
  end if;
  return new;
end;
$$;

drop trigger if exists project_reviews_stamp_author on public.project_reviews;
create trigger project_reviews_stamp_author
  before insert on public.project_reviews
  for each row execute function public.stamp_review_author_name();

-- 2. Public aggregate RPC for completed order counts (never exposes private booking rows).
create or replace function public.get_creator_completed_counts(creator_ids uuid[])
returns table(creator_id uuid, completed_orders bigint)
language sql
security definer
set search_path = public
stable
as $$
  select b.creator_id, count(*)::bigint as completed_orders
  from public.booking_leads b
  where b.status = 'completed'
    and b.creator_id = any(creator_ids)
  group by b.creator_id;
$$;

grant execute on function public.get_creator_completed_counts(uuid[]) to anon, authenticated;

commit;

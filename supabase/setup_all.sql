-- Phase 2: real Supabase Auth profiles.
-- Run this in the Supabase SQL editor (or via the Supabase CLI) before testing signup.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) > 0),
  role text not null check (role in ('client', 'creator')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Public can view creator profiles" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
  );

-- Created by the auth hook below with role/full_name supplied at signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'WellCraft User'),
    case when new.raw_user_meta_data ->> 'role' = 'creator' then 'creator' else 'client' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();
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
-- Phase 4: creator workspace, showcase, services, leads and media storage.
-- Run after 001_auth_profiles.sql and 002_role_access_hardening.sql.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.creator_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) > 0),
  headline text not null default '',
  bio text not null default '',
  location text not null default '',
  avatar_url text not null default '',
  skills text[] not null default '{}',
  equipment text[] not null default '{}',
  category text not null default '',
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.showcase_posts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  category text not null default '',
  tags text[] not null default '{}',
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.showcase_media (
  id uuid primary key default gen_random_uuid(),
  showcase_id uuid not null references public.showcase_posts(id) on delete cascade,
  media_type text not null check (media_type in ('image', 'video')),
  storage_path text not null,
  public_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.creator_services (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  category text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  delivery_days integer not null check (delivery_days > 0),
  is_active boolean not null default true,
  image_url text not null default '',
  includes text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.booking_leads (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references auth.users(id) on delete cascade,
  client_name text not null default '',
  service_id uuid references public.creator_services(id) on delete set null,
  subject text not null check (char_length(trim(subject)) > 0),
  message text not null check (char_length(trim(message)) > 0),
  status text not null default 'new' check (status in ('new', 'contacted', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);

create index if not exists showcase_posts_creator_idx on public.showcase_posts (creator_id);
create index if not exists showcase_posts_published_idx on public.showcase_posts (is_published, published_at desc);
create index if not exists showcase_media_showcase_idx on public.showcase_media (showcase_id, sort_order);
create index if not exists creator_services_creator_idx on public.creator_services (creator_id);
create index if not exists booking_leads_creator_idx on public.booking_leads (creator_id, created_at desc);
create index if not exists booking_leads_client_idx on public.booking_leads (client_id);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists creator_profiles_updated_at on public.creator_profiles;
create trigger creator_profiles_updated_at
  before update on public.creator_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists showcase_posts_updated_at on public.showcase_posts;
create trigger showcase_posts_updated_at
  before update on public.showcase_posts
  for each row execute function public.set_updated_at();

drop trigger if exists creator_services_updated_at on public.creator_services;
create trigger creator_services_updated_at
  before update on public.creator_services
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.creator_profiles enable row level security;
alter table public.showcase_posts enable row level security;
alter table public.showcase_media enable row level security;
alter table public.creator_services enable row level security;
alter table public.booking_leads enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.creator_profiles, public.showcase_posts, public.showcase_media,
  public.creator_services to anon, authenticated;
grant insert, update, delete on public.creator_profiles, public.showcase_posts,
  public.showcase_media, public.creator_services to authenticated;
grant select, insert on public.booking_leads to authenticated;
grant update (status) on public.booking_leads to authenticated;

-- Professional creator details are public; auth email and app role stay private.
drop policy if exists "Creator profiles are public" on public.creator_profiles;
create policy "Creator profiles are public"
  on public.creator_profiles for select
  to anon, authenticated
  using (true);

drop policy if exists "Creators insert own profile" on public.creator_profiles;
create policy "Creators insert own profile"
  on public.creator_profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Creators update own profile" on public.creator_profiles;
create policy "Creators update own profile"
  on public.creator_profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Creators delete own profile" on public.creator_profiles;
create policy "Creators delete own profile"
  on public.creator_profiles for delete
  to authenticated
  using (auth.uid() = id);

-- Showcase: public sees published only; creator sees and owns every own post.
drop policy if exists "Published showcase is public" on public.showcase_posts;
create policy "Published showcase is public"
  on public.showcase_posts for select
  to anon, authenticated
  using (is_published or auth.uid() = creator_id);

drop policy if exists "Creators insert own showcase" on public.showcase_posts;
create policy "Creators insert own showcase"
  on public.showcase_posts for insert
  to authenticated
  with check (auth.uid() = creator_id);

drop policy if exists "Creators update own showcase" on public.showcase_posts;
create policy "Creators update own showcase"
  on public.showcase_posts for update
  to authenticated
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

drop policy if exists "Creators delete own showcase" on public.showcase_posts;
create policy "Creators delete own showcase"
  on public.showcase_posts for delete
  to authenticated
  using (auth.uid() = creator_id);

-- Media visibility follows its parent post.
drop policy if exists "Showcase media follows post visibility" on public.showcase_media;
create policy "Showcase media follows post visibility"
  on public.showcase_media for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.showcase_posts p
      where p.id = showcase_id and (p.is_published or p.creator_id = auth.uid())
    )
  );

drop policy if exists "Creators insert own showcase media" on public.showcase_media;
create policy "Creators insert own showcase media"
  on public.showcase_media for insert
  to authenticated
  with check (
    exists (
      select 1 from public.showcase_posts p
      where p.id = showcase_id and p.creator_id = auth.uid()
    )
  );

drop policy if exists "Creators update own showcase media" on public.showcase_media;
create policy "Creators update own showcase media"
  on public.showcase_media for update
  to authenticated
  using (
    exists (
      select 1 from public.showcase_posts p
      where p.id = showcase_id and p.creator_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.showcase_posts p
      where p.id = showcase_id and p.creator_id = auth.uid()
    )
  );

drop policy if exists "Creators delete own showcase media" on public.showcase_media;
create policy "Creators delete own showcase media"
  on public.showcase_media for delete
  to authenticated
  using (
    exists (
      select 1 from public.showcase_posts p
      where p.id = showcase_id and p.creator_id = auth.uid()
    )
  );

-- Services: active services are public discovery data; only the creator writes.
drop policy if exists "Active services are public" on public.creator_services;
create policy "Active services are public"
  on public.creator_services for select
  to anon, authenticated
  using (is_active or auth.uid() = creator_id);

drop policy if exists "Creators insert own services" on public.creator_services;
create policy "Creators insert own services"
  on public.creator_services for insert
  to authenticated
  with check (auth.uid() = creator_id);

drop policy if exists "Creators update own services" on public.creator_services;
create policy "Creators update own services"
  on public.creator_services for update
  to authenticated
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

drop policy if exists "Creators delete own services" on public.creator_services;
create policy "Creators delete own services"
  on public.creator_services for delete
  to authenticated
  using (auth.uid() = creator_id);

-- Leads are private to the sender and receiver. Only status is writable by receiver.
drop policy if exists "Leads visible to sender and receiver" on public.booking_leads;
create policy "Leads visible to sender and receiver"
  on public.booking_leads for select
  to authenticated
  using (auth.uid() = creator_id or auth.uid() = client_id);

drop policy if exists "Clients insert own leads" on public.booking_leads;
create policy "Clients insert own leads"
  on public.booking_leads for insert
  to authenticated
  with check (auth.uid() = client_id);

drop policy if exists "Creators update lead status" on public.booking_leads;
create policy "Creators update lead status"
  on public.booking_leads for update
  to authenticated
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

-- ---------------------------------------------------------------------------
-- Storage buckets and ownership policies
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/webp']),
  ('showcase-media', 'showcase-media', true, 52428800, array['image/webp', 'video/webm'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public buckets: anyone may read a known object URL.
drop policy if exists "Public avatar read" on storage.objects;
create policy "Public avatar read"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "Public showcase media read" on storage.objects;
create policy "Public showcase media read"
  on storage.objects for select
  using (bucket_id = 'showcase-media');

-- Writes are restricted to a folder named after the authenticated user.
drop policy if exists "Users manage own avatars" on storage.objects;
create policy "Users manage own avatars"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Creators manage own showcase media" on storage.objects;
create policy "Creators manage own showcase media"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'showcase-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.showcase_posts p
      where p.id::text = (storage.foldername(name))[2] and p.creator_id = auth.uid()
    )
  )
  with check (
    bucket_id = 'showcase-media'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.showcase_posts p
      where p.id::text = (storage.foldername(name))[2] and p.creator_id = auth.uid()
    )
  );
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
-- Phase 6: real client-creator messaging with RLS and Supabase Realtime.
-- Run after 004_client_workspace.sql. Safe to re-run.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references auth.users(id) on delete cascade,
  creator_id uuid not null references auth.users(id) on delete cascade,
  booking_id uuid references public.booking_leads(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  constraint conversations_distinct_participants check (client_id <> creator_id)
);

-- One thread per booking, and one general thread per client-creator pair.
create unique index if not exists conversations_booking_unique
  on public.conversations (booking_id) where booking_id is not null;
create unique index if not exists conversations_general_pair_unique
  on public.conversations (client_id, creator_id) where booking_id is null;
create index if not exists conversations_client_idx
  on public.conversations (client_id, last_message_at desc);
create index if not exists conversations_creator_idx
  on public.conversations (creator_id, last_message_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at);
create index if not exists messages_unread_idx
  on public.messages (conversation_id, sender_id, read_at) where read_at is null;

alter table public.conversations enable row level security;
alter table public.messages enable row level security;

grant select, insert, update on public.conversations to authenticated;
grant select, insert, update on public.messages to authenticated;

-- ---------------------------------------------------------------------------
-- Helpers and write guards
-- ---------------------------------------------------------------------------

create or replace function public.is_conversation_participant(conv_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = conv_id and auth.uid() in (c.client_id, c.creator_id)
  );
$$;

grant execute on function public.is_conversation_participant(uuid) to authenticated;

create or replace function public.validate_conversation_change()
returns trigger
language plpgsql
as $$
begin
  if new.id is distinct from old.id
     or new.client_id is distinct from old.client_id
     or new.creator_id is distinct from old.creator_id
     or new.booking_id is distinct from old.booking_id then
    raise exception 'Conversation participants and booking link cannot be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists conversations_immutable on public.conversations;
create trigger conversations_immutable
  before update on public.conversations
  for each row execute function public.validate_conversation_change();

create or replace function public.validate_message_change()
returns trigger
language plpgsql
as $$
begin
  if new.id is distinct from old.id
     or new.conversation_id is distinct from old.conversation_id
     or new.sender_id is distinct from old.sender_id
     or new.body is distinct from old.body
     or new.created_at is distinct from old.created_at then
    raise exception 'Only the read status of a message can be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists messages_immutable on public.messages;
create trigger messages_immutable
  before update on public.messages
  for each row execute function public.validate_message_change();

create or replace function public.touch_conversation_on_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
     set last_message_at = new.created_at,
         updated_at = now()
   where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists messages_touch_conversation on public.messages;
create trigger messages_touch_conversation
  after insert on public.messages
  for each row execute function public.touch_conversation_on_message();

-- ---------------------------------------------------------------------------
-- RLS: participants only. Cold general threads start on the client side;
-- creator threads are rooted in a booking the creator actually belongs to.
-- ---------------------------------------------------------------------------

drop policy if exists "Participants read conversations" on public.conversations;
create policy "Participants read conversations"
  on public.conversations for select
  to authenticated
  using (auth.uid() in (client_id, creator_id));

drop policy if exists "Clients start general conversations" on public.conversations;
create policy "Clients start general conversations"
  on public.conversations for insert
  to authenticated
  with check (
    auth.uid() = client_id
    and booking_id is null
    and exists (select 1 from public.creator_profiles cp where cp.id = creator_id)
  );

drop policy if exists "Participants start booking conversations" on public.conversations;
create policy "Participants start booking conversations"
  on public.conversations for insert
  to authenticated
  with check (
    booking_id is not null
    and auth.uid() in (client_id, creator_id)
    and exists (
      select 1 from public.booking_leads b
      where b.id = booking_id
        and b.client_id = conversations.client_id
        and b.creator_id = conversations.creator_id
        and auth.uid() in (b.client_id, b.creator_id)
    )
  );

drop policy if exists "Participants update conversations" on public.conversations;
create policy "Participants update conversations"
  on public.conversations for update
  to authenticated
  using (auth.uid() in (client_id, creator_id))
  with check (auth.uid() in (client_id, creator_id));

drop policy if exists "Participants read messages" on public.messages;
create policy "Participants read messages"
  on public.messages for select
  to authenticated
  using (public.is_conversation_participant(conversation_id));

drop policy if exists "Authenticated participants send messages" on public.messages;
create policy "Authenticated participants send messages"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_conversation_participant(conversation_id)
  );

drop policy if exists "Recipients mark messages read" on public.messages;
create policy "Recipients mark messages read"
  on public.messages for update
  to authenticated
  using (
    public.is_conversation_participant(conversation_id)
    and sender_id <> auth.uid()
  )
  with check (
    public.is_conversation_participant(conversation_id)
    and sender_id <> auth.uid()
  );

-- ---------------------------------------------------------------------------
-- Realtime: RLS applies to subscribers on these tables.
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public' and tablename = 'messages'
    ) then
      alter publication supabase_realtime add table public.messages;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public' and tablename = 'conversations'
    ) then
      alter publication supabase_realtime add table public.conversations;
    end if;
  end if;
end $$;

alter table public.messages replica identity full;
alter table public.conversations replica identity full;

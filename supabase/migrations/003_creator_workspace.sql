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

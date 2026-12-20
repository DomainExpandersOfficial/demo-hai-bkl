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

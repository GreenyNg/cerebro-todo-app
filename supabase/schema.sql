-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.

create table if not exists public.lists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id         uuid primary key default gen_random_uuid(),
  list_id    uuid not null references public.lists (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  text       text not null check (char_length(btrim(text)) between 1 and 300),
  done       boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists lists_user_id_idx on public.lists (user_id);
create index if not exists items_list_id_idx on public.items (list_id);
create index if not exists items_user_id_idx on public.items (user_id);

-- Row level security: the database itself refuses cross-user access,
-- even if someone edits URLs or calls the API directly.
alter table public.lists enable row level security;
alter table public.items enable row level security;

drop policy if exists "lists: owner only" on public.lists;
create policy "lists: owner only" on public.lists
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "items: owner only" on public.items;
create policy "items: owner only" on public.items
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.lists l
      where l.id = list_id and l.user_id = (select auth.uid())
    )
  );

-- Signed-out visitors (anon role) get no policy, so they can read nothing.

-- ============================================================================
-- Planora 0003: tags
-- ----------------------------------------------------------------------------
-- How to apply: Supabase dashboard -> SQL Editor -> New query -> paste -> Run.
-- Run it once. (Running it a second time fails with "already exists", which is harmless.)
--
-- tags      : a user's labels, e.g. "errands". Names are unique per user,
--             ignoring upper/lower case ("Errands" and "errands" are the same tag).
-- task_tags : which tags are on which task (many-to-many).
--
-- Deleting a task or a tag also removes the links between them (on delete
-- cascade), but never the other side: deleting a tag does not delete tasks.
-- ============================================================================

create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index tags_user_name_idx on public.tags (user_id, lower(name));

create table public.task_tags (
  task_id    uuid not null references public.tasks (id) on delete cascade,
  tag_id     uuid not null references public.tags (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (task_id, tag_id)
);

create index task_tags_tag_idx  on public.task_tags (tag_id);
create index task_tags_user_idx on public.task_tags (user_id);

create trigger tags_set_updated_at before update on public.tags
  for each row execute function public.set_updated_at();

-- ---------- Row Level Security ----------
alter table public.tags      enable row level security;
alter table public.task_tags enable row level security;

create policy "tags_select_own" on public.tags
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "tags_insert_own" on public.tags
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "tags_update_own" on public.tags
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "tags_delete_own" on public.tags
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "task_tags_select_own" on public.task_tags
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- A link may only join a task and a tag that both belong to you.
create policy "task_tags_insert_own" on public.task_tags
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.tasks t where t.id = task_tags.task_id and t.user_id = (select auth.uid()))
    and exists (select 1 from public.tags g  where g.id = task_tags.tag_id  and g.user_id = (select auth.uid()))
  );

create policy "task_tags_delete_own" on public.task_tags
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------- Table privileges (see 0002_grants.sql for why these are needed) ----------
grant select, insert, update, delete on public.tags      to authenticated;
grant select, insert, delete         on public.task_tags to authenticated;

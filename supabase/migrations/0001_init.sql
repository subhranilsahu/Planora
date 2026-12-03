-- ============================================================================
-- Planora 0001: core schema (profiles, projects, tasks) + Row Level Security
-- ----------------------------------------------------------------------------
-- How to apply: Supabase dashboard -> SQL Editor -> New query -> paste -> Run.
-- (Later we can switch to the Supabase CLI so migrations apply automatically.)
--
-- Security model: every table has Row Level Security (RLS) enabled. Signed-out
-- visitors can read and write nothing. A signed-in user can only touch rows
-- that belong to them. The browser holds only the public anon key, so these
-- policies are what actually protect the data.
-- ============================================================================

-- ---------- Types ----------
create type public.task_priority as enum ('none', 'low', 'medium', 'high');

-- ---------- Helper: keep updated_at fresh ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- profiles (one row per user; extends auth.users) ----------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  timezone     text not null default 'UTC',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------- projects ----------
create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  color       text not null default '#6B665E' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  position    double precision not null default 0,
  archived_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index projects_user_idx on public.projects (user_id, position);

-- ---------- tasks ----------
-- project_id NULL means the task lives in the Inbox.
-- Deleting a project moves its tasks back to the Inbox instead of deleting them.
-- position is a float so a task can be dropped between two others without
-- renumbering the whole list (used by drag-and-drop later).
-- due_has_time distinguishes "due Friday" from "due Friday 5pm".
-- recurrence_rule will hold an iCalendar RRULE string (Phase 6).
create table public.tasks (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id      uuid references public.projects (id) on delete set null,
  title           text not null check (char_length(btrim(title)) between 1 and 500),
  description     text not null default '' check (char_length(description) <= 10000),
  priority        public.task_priority not null default 'none',
  due_at          timestamptz,
  due_has_time    boolean not null default false,
  completed_at    timestamptz,
  position        double precision not null default 0,
  recurrence_rule text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index tasks_user_completed_idx on public.tasks (user_id, completed_at);
create index tasks_user_due_idx       on public.tasks (user_id, due_at);
create index tasks_user_project_idx   on public.tasks (user_id, project_id);

-- ---------- updated_at triggers ----------
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();
create trigger tasks_set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

-- ---------- Auto-create a profile when someone signs up ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      split_part(new.email, '@', 1)
    )
  );
  return new;
end;
$$;

-- This function is only meant to run from the trigger below, never from the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- Row Level Security
-- (select auth.uid()) is wrapped in a subselect so Postgres evaluates it once
-- per query instead of once per row.
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.tasks    enable row level security;

-- profiles: read and update your own. Rows are created by the trigger above.
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- projects: full control over your own.
create policy "projects_select_own" on public.projects
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "projects_insert_own" on public.projects
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "projects_update_own" on public.projects
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "projects_delete_own" on public.projects
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- tasks: full control over your own. On insert/update the task may only point
-- at a project you own, so nobody can attach tasks to someone else's project.
create policy "tasks_select_own" on public.tasks
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "tasks_insert_own" on public.tasks
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      project_id is null
      or exists (
        select 1 from public.projects p
        where p.id = tasks.project_id and p.user_id = (select auth.uid())
      )
    )
  );

create policy "tasks_update_own" on public.tasks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      project_id is null
      or exists (
        select 1 from public.projects p
        where p.id = tasks.project_id and p.user_id = (select auth.uid())
      )
    )
  );

create policy "tasks_delete_own" on public.tasks
  for delete to authenticated
  using ((select auth.uid()) = user_id);

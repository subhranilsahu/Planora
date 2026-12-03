-- ============================================================================
-- Planora 0005: background push reminders
-- ----------------------------------------------------------------------------
-- push_subscriptions: one row per browser/device that allowed notifications.
--   The browser gives us an endpoint plus two keys; the send-reminders edge
--   function uses them to push a message even when Planora is closed.
-- sent_reminders: remembers which reminder was already pushed, so the same
--   one is never sent twice. Only the edge function (service role) uses it.
-- ============================================================================

create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_id_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

create policy "push_subscriptions_select_own" on public.push_subscriptions
  for select to authenticated using (user_id = auth.uid());
create policy "push_subscriptions_insert_own" on public.push_subscriptions
  for insert to authenticated with check (user_id = auth.uid());
create policy "push_subscriptions_update_own" on public.push_subscriptions
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "push_subscriptions_delete_own" on public.push_subscriptions
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.push_subscriptions to authenticated;

create table public.sent_reminders (
  task_id        uuid not null references public.tasks (id) on delete cascade,
  due_at         timestamptz not null,
  offset_minutes integer not null,
  sent_at        timestamptz not null default now(),
  primary key (task_id, due_at, offset_minutes)
);

-- RLS on with no policies: signed-in users cannot touch this table at all.
-- The edge function uses the service role, which bypasses RLS.
alter table public.sent_reminders enable row level security;

-- The edge function runs as service_role. Grants are explicit in this project,
-- so give it exactly what it needs and nothing more.
grant select on public.tasks to service_role;
grant select, delete on public.push_subscriptions to service_role;
grant select, insert on public.sent_reminders to service_role;

-- ============================================================================
-- Planora 0004: task reminders
-- ----------------------------------------------------------------------------
-- remind_minutes: how many minutes before the due time to remind (0 = at the
-- due time). NULL means no reminder. Only meaningful when due_has_time is true.
-- Existing RLS policies and grants on public.tasks already cover the new column.
-- ============================================================================
alter table public.tasks
  add column remind_minutes integer
  check (remind_minutes is null or (remind_minutes >= 0 and remind_minutes <= 10080));

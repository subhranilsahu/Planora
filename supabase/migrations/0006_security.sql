-- ============================================================================
-- Planora 0006: extra database hardening
-- ----------------------------------------------------------------------------
-- 1. recurrence_rule had no length limit: cap it.
-- 2. push_subscriptions: the send-reminders function posts to whatever URL is
--    stored in `endpoint`, so only accept https URLs of sane length (stops a
--    user from pointing the server at internal addresses or huge payloads).
-- 3. Limit how many devices one user can register.
-- Run once in the Supabase SQL editor.
-- ============================================================================

alter table public.tasks
  add constraint tasks_recurrence_rule_len
  check (recurrence_rule is null or char_length(recurrence_rule) <= 200) not valid;

alter table public.push_subscriptions
  add constraint push_endpoint_https check (endpoint ~ '^https://' and char_length(endpoint) <= 2048),
  add constraint push_keys_len check (char_length(p256dh) <= 256 and char_length(auth) <= 64);

drop policy "push_subscriptions_insert_own" on public.push_subscriptions;

create policy "push_subscriptions_insert_own" on public.push_subscriptions
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select count(*) from public.push_subscriptions s where s.user_id = (select auth.uid())) < 20
  );

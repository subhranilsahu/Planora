-- ============================================================================
-- Planora 0007: let a signed-in user delete their own account
-- ----------------------------------------------------------------------------
-- Deleting the auth user removes everything they own, because profiles,
-- projects, tasks, tags, task_tags and push_subscriptions all reference
-- auth.users with ON DELETE CASCADE (and sent_reminders cascades from tasks).
-- After this the same email can sign up again as a brand-new account.
--
-- Only the signed-in user can call it, and it can only ever delete THEIR OWN
-- row: the id comes from the session (auth.uid()), never from an argument.
-- ============================================================================

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

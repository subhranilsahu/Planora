-- ============================================================================
-- Planora 0002: table privileges
-- ----------------------------------------------------------------------------
-- Newer Supabase projects do not automatically give API roles access to tables
-- created through the SQL editor, so we grant it explicitly.
--
-- Two layers protect the data:
--   1. GRANTs (this file): which database roles may touch a table at all.
--   2. Row Level Security (0001): which ROWS each role may touch.
--
-- Signed-in users ("authenticated") get access, and RLS then limits them to
-- their own rows. Signed-out visitors ("anon") get no grants, so they can
-- never read or write anything.
-- ============================================================================

grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.tasks    to authenticated;
grant select, update                 on public.profiles to authenticated;

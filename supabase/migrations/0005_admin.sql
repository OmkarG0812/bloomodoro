-- Bloomodoro database, part 5: admin accounts.
--
-- An admin is a normal account with "admin": true in its app_metadata.
-- app_metadata can only be changed by the project owner (in this SQL editor
-- or with the secret key), never by the student, so nobody can make
-- themselves an admin. The website reads it to unlock every garden reward
-- and add sample trees, for checking how everything looks.

-- Admins can clear their own island, to try new layouts again and again.
-- Students still can't delete plots: a planted tree stays planted.
create policy "admins can clear their own island"
  on public.garden_plots for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    and coalesce((select auth.jwt() -> 'app_metadata' ->> 'admin'), '') = 'true'
  );

-- Everyone gets the DELETE permission, but the rule above only lets it
-- remove anything for admins (for students it deletes nothing).
grant delete on public.garden_plots to authenticated;

-- To make an account an admin, run this on its own with the right email.
-- They need to log out and in again before the website notices.
--
--   update auth.users
--   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"admin": true}'
--   where email = 'someone@example.com';
--
-- And to take it away again:
--
--   update auth.users
--   set raw_app_meta_data = raw_app_meta_data - 'admin'
--   where email = 'someone@example.com';

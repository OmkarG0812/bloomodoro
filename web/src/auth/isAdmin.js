// Is this account an admin? Admins have "admin": true in their app_metadata,
// which only the project owner can set (see supabase/migrations/0005_admin.sql).
// Students can change their own user_metadata (their name, for example) but
// never app_metadata, so nobody can make themselves an admin.
export function isAdmin(user) {
  return user?.app_metadata?.admin === true
}

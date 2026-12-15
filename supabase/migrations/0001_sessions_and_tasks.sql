-- Bloomodoro database, part 1: focus sessions and daily tasks.
--
-- Row Level Security (RLS) is what keeps this safe: the publishable key in the
-- website is public, so the database itself checks that every row a student
-- reads or writes belongs to them (user_id = the logged-in user's id).

-- ---------------------------------------------------------------------------
-- Focus sessions: one row per Pomodoro. A completed session can be planted
-- as a tree in the Study Forest; tree_seed decides how that tree looks.
-- ---------------------------------------------------------------------------
create table public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz not null default now(),
  planned_minutes integer not null check (planned_minutes between 1 and 180),
  focused_seconds integer not null check (focused_seconds between 0 and 10800),
  subject text check (char_length(subject) <= 40),
  completed boolean not null default false,
  planted boolean not null default false,
  tree_seed integer not null default floor(random() * 2147483647)::integer,
  created_at timestamptz not null default now()
);

-- The dashboard always asks "this student's sessions, newest first"
create index focus_sessions_user_started_idx
  on public.focus_sessions (user_id, started_at desc);

alter table public.focus_sessions enable row level security;

create policy "Students can read their own sessions"
  on public.focus_sessions for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Students can add their own sessions"
  on public.focus_sessions for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Students can update their own sessions"
  on public.focus_sessions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Tasks: the small daily study missions on the dashboard.
-- due_date is sent by the website in the student's own time zone.
-- ---------------------------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  done boolean not null default false,
  due_date date not null default current_date,
  created_at timestamptz not null default now()
);

create index tasks_user_due_idx on public.tasks (user_id, due_date);

alter table public.tasks enable row level security;

create policy "Students can read their own tasks"
  on public.tasks for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Students can add their own tasks"
  on public.tasks for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Students can update their own tasks"
  on public.tasks for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Students can delete their own tasks"
  on public.tasks for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Table permissions: logged-in students may use these tables (RLS above still
-- limits them to their own rows); logged-out visitors get nothing at all.
-- ---------------------------------------------------------------------------
revoke all on public.focus_sessions from anon;
revoke all on public.tasks from anon;
grant select, insert, update on public.focus_sessions to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;

-- Bloomodoro database, part 6: the leaderboard.
--
-- Students only appear on the leaderboard after they choose a nickname, and
-- only their nickname and totals are ever shown: never their real name,
-- their subjects or their individual sessions.

-- ---------------------------------------------------------------------------
-- Players: one row per student who joined, with the nickname they chose.
-- ---------------------------------------------------------------------------
create table public.leaderboard_players (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nickname text not null check (
    char_length(nickname) between 3 and 20
    and nickname = btrim(nickname) -- no spaces at the start or end
    and nickname !~ '[[:cntrl:]]' -- no invisible control characters
  ),
  joined_at timestamptz not null default now()
);

-- Two students can't share a nickname, not even as "Koi" and "koi"
create unique index leaderboard_players_nickname_unique
  on public.leaderboard_players (lower(nickname));

alter table public.leaderboard_players enable row level security;

-- Students can only see and change their own row here. Everyone else's
-- nickname comes through the leaderboard() function below.
create policy "Students can read their own player row"
  on public.leaderboard_players for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Students can join the leaderboard"
  on public.leaderboard_players for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Students can change their nickname"
  on public.leaderboard_players for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Students can leave the leaderboard"
  on public.leaderboard_players for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.leaderboard_players from anon;
grant select, insert, update, delete on public.leaderboard_players to authenticated;

-- ---------------------------------------------------------------------------
-- leaderboard(board): the top 50 students on one board, plus your own row.
--   'week'    focus minutes since Monday 12 am (India time)
--   'trees'   trees planted, all time
--   'streak'  days in a row with a finished session, ending today or
--             yesterday (the same rule as the Home page)
--
-- "security definer" lets it add up every player's sessions even though
-- Row Level Security hides other students' rows; it only ever returns
-- nicknames and totals. An empty search_path stops anyone from swapping in
-- their own tables or functions with the same names.
-- ---------------------------------------------------------------------------
create function public.leaderboard(board text)
returns table (place integer, nickname text, score integer, is_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with
  players as (
    select p.user_id, p.nickname, p.joined_at
    from public.leaderboard_players p
    where (select auth.uid()) is not null -- logged-in students only
  ),
  bounds as (
    select
      date_trunc('week', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata' as week_start,
      (now() at time zone 'Asia/Kolkata')::date as today
  ),
  -- Focus minutes per day this week. A day counts at most 16 hours, so a
  -- broken or faked session can't put someone miles ahead.
  week_days as (
    select s.user_id, least(sum(s.focused_seconds) / 60, 960) as minutes
    from public.focus_sessions s, bounds b
    where s.started_at >= b.week_start and s.started_at <= now()
    group by s.user_id, (s.started_at at time zone 'Asia/Kolkata')::date
  ),
  week as (
    select user_id, sum(minutes) as score from week_days group by user_id
  ),
  trees as (
    select user_id, count(*) as score from public.focus_sessions where planted group by user_id
  ),
  -- Streaks: number each student's study days in order. Days in a row all
  -- give the same (day - number), so each run of days shares one run_id.
  study_days as (
    select distinct user_id, (started_at at time zone 'Asia/Kolkata')::date as day
    from public.focus_sessions
    where completed
  ),
  runs as (
    select user_id, day, day - (row_number() over (partition by user_id order by day))::integer as run_id
    from study_days
  ),
  streak as (
    select r.user_id, count(*) as score
    from runs r
    group by r.user_id, r.run_id
    having max(r.day) >= (select today - 1 from bounds)
  ),
  scores as (
    select
      p.user_id,
      p.nickname,
      p.joined_at,
      coalesce(case board
        when 'week' then (select w.score from week w where w.user_id = p.user_id)
        when 'trees' then (select t.score from trees t where t.user_id = p.user_id)
        when 'streak' then (select s.score from streak s where s.user_id = p.user_id)
      end, 0)::integer as score
    from players p
  ),
  ranked as (
    select
      (rank() over (order by s.score desc))::integer as place,
      s.nickname,
      s.score,
      s.user_id = (select auth.uid()) as is_me,
      s.joined_at
    from scores s
    where s.score > 0
  )
  select r.place, r.nickname, r.score, r.is_me
  from (
    select place, nickname, score, is_me, joined_at from ranked where place <= 50 or is_me
    union all
    -- your own row when you haven't scored yet, so you can still see yourself
    select null, s.nickname, 0, true, s.joined_at
    from scores s
    where s.user_id = (select auth.uid()) and s.score = 0
  ) r
  order by r.place nulls last, r.joined_at
$$;

revoke execute on function public.leaderboard(text) from public, anon;
grant execute on function public.leaderboard(text) to authenticated;

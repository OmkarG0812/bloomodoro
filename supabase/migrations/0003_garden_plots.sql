-- Bloomodoro database, part 3: where everything stands on the garden island.
--
-- The island is a grid of plots. Each row here says "this tree (or this
-- garden reward) is planted on plot (x, y)". The two unique rules mean one
-- thing per plot, and each thing on only one plot.

create table public.garden_plots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('tree', 'reward')),
  -- for a tree: the focus session's id; for a reward: its name, e.g. 'lantern'
  item text not null check (char_length(item) between 1 and 60),
  x integer not null check (x between -100 and 100),
  y integer not null check (y between -100 and 100),
  placed_at timestamptz not null default now(),
  constraint garden_plots_one_thing_per_plot unique (user_id, x, y),
  constraint garden_plots_one_plot_per_thing unique (user_id, kind, item)
);

alter table public.garden_plots enable row level security;

create policy "Students can see their own garden" on public.garden_plots
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Students can plant in their own garden" on public.garden_plots
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Students can move things in their own garden" on public.garden_plots
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Nothing for logged-out visitors. No delete: a planted tree stays planted.
revoke all on public.garden_plots from anon;
grant select, insert, update on public.garden_plots to authenticated;

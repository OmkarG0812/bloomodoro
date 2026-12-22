-- Bloomodoro database, part 4: moving and swapping things on the island.
--
-- Swapping two trees means each takes the other's plot. If the database
-- checked "one thing per plot" after every single row, the first move would
-- clash with the tree still standing there. Making the rule DEFERRABLE lets
-- it be checked once the whole change is done, when everything fits again.
-- (It's still checked straight after each statement, so it's just as strict.)

alter table public.garden_plots
  drop constraint garden_plots_one_thing_per_plot,
  add constraint garden_plots_one_thing_per_plot
    unique (user_id, x, y) deferrable initially immediate;

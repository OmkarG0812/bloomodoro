-- Bloomodoro database, part 2: active recall (flashcards and blurts) and
-- memory game scores. Same rule as part 1: Row Level Security makes sure
-- every student only ever sees and changes their own rows.

-- ---------------------------------------------------------------------------
-- Flashcard decks, usually one per subject ("DBMS", "Java").
-- ---------------------------------------------------------------------------
create table public.decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  created_at timestamptz not null default now()
);

create index decks_user_idx on public.decks (user_id);

-- ---------------------------------------------------------------------------
-- Flashcards. "box" is the Leitner box (1 to 5): a card moves up a box each
-- time you remember it and back to box 1 when you don't. Higher boxes wait
-- longer before they are due again (due_date).
-- ---------------------------------------------------------------------------
create table public.cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  deck_id uuid not null references public.decks (id) on delete cascade,
  front text not null check (char_length(front) between 1 and 300),
  back text not null check (char_length(back) between 1 and 600),
  box integer not null default 1 check (box between 1 and 5),
  due_date date not null default current_date,
  created_at timestamptz not null default now()
);

create index cards_user_deck_idx on public.cards (user_id, deck_id);

-- ---------------------------------------------------------------------------
-- One row per flashcard answer, kept even if the card is deleted later, so
-- garden rewards (and future reports) never go backwards.
-- ---------------------------------------------------------------------------
create table public.recall_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  card_id uuid references public.cards (id) on delete set null,
  remembered boolean not null,
  reviewed_at timestamptz not null default now()
);

create index recall_reviews_user_idx on public.recall_reviews (user_id, reviewed_at desc);

-- ---------------------------------------------------------------------------
-- Blurts: write down everything you remember about a topic, then check your
-- notes and write what you missed.
-- ---------------------------------------------------------------------------
create table public.blurts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  topic text not null check (char_length(topic) between 1 and 80),
  recalled text not null check (char_length(recalled) <= 5000),
  missed text not null default '' check (char_length(missed) <= 2000),
  minutes integer not null check (minutes between 1 and 30),
  created_at timestamptz not null default now()
);

create index blurts_user_idx on public.blurts (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Memory game results: one row per finished game.
-- ---------------------------------------------------------------------------
create table public.game_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  game text not null check (game in ('pairs', 'says', 'numbers')),
  score integer not null check (score between 0 and 10000),
  played_at timestamptz not null default now()
);

create index game_scores_user_game_idx on public.game_scores (user_id, game, score);

-- ---------------------------------------------------------------------------
-- Row Level Security: the same four rules for every table above.
-- ---------------------------------------------------------------------------
alter table public.decks enable row level security;
alter table public.cards enable row level security;
alter table public.recall_reviews enable row level security;
alter table public.blurts enable row level security;
alter table public.game_scores enable row level security;

create policy "Students can read their own decks" on public.decks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Students can add their own decks" on public.decks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Students can rename their own decks" on public.decks
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Students can delete their own decks" on public.decks
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Students can read their own cards" on public.cards
  for select to authenticated using ((select auth.uid()) = user_id);
-- A card may only go into a deck that belongs to the same student
create policy "Students can add cards to their own decks" on public.cards
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.decks d where d.id = deck_id and d.user_id = (select auth.uid()))
  );
create policy "Students can update their own cards" on public.cards
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.decks d where d.id = deck_id and d.user_id = (select auth.uid()))
  );
create policy "Students can delete their own cards" on public.cards
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Students can read their own reviews" on public.recall_reviews
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Students can add their own reviews" on public.recall_reviews
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Students can read their own blurts" on public.blurts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Students can add their own blurts" on public.blurts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Students can delete their own blurts" on public.blurts
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Students can read their own scores" on public.game_scores
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Students can add their own scores" on public.game_scores
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Table permissions: nothing for logged-out visitors. Reviews and scores
-- can't be edited or deleted, so rewards stay honest.
-- ---------------------------------------------------------------------------
revoke all on public.decks, public.cards, public.recall_reviews, public.blurts, public.game_scores from anon;
grant select, insert, update, delete on public.decks, public.cards to authenticated;
grant select, insert on public.recall_reviews, public.game_scores to authenticated;
grant select, insert, delete on public.blurts to authenticated;

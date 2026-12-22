# Bloomodoro

A calm, sakura-themed study website where your focus grows a garden.

Each focus session fills the five petals of a cherry blossom while a little tree grows from a seed to full bloom. Finish the session and you can plant that tree wherever you like on your garden island. Keep going and your garden earns lanterns, a koi pond, a red bridge and more.

## What works so far

- Sign up, log in and log out (Supabase)
- Focus timer (15, 25 or 50 minutes) drawn as a blossom, with a tree that grows in five stages
- The timer keeps running through reloads and closed tabs
- 5-minute breaks with a sleepy Sakuroo
- Study Forest: a painted island you can drag and zoom, where you choose the spot for every tree and reward. It grows a new ring of land when it fills up
- Move or swap anything on the island: press, hold and drag it, or tap it and press Move
- A living garden: soft shadows, trees that sway and bend as gusts of wind roll across, butterflies, flickering lanterns, rippling water, a rocking owl, a swinging wind chime and swing, and a little reaction and sound when you tap anything
- Garden rewards: 16 pieces unlocked by trees planted, hours focused, study streaks, finished tasks, flashcard reviews and games played
- Home page with today's minutes, finished sessions, streak, today's tasks and the next reward
- Ticking a task gives a petal burst, a sound, and counts towards garden rewards
- Tasks page: plan tasks for any day, catch up on unfinished ones from earlier days, move, rename or delete them, and start a focus session for a task in one click
- Active recall: flashcard decks with spaced repetition (Leitner boxes), and timed "blurting"
- Memory games: Petal Pairs, Sakuroo Says and Number Bloom, with best scores
- Leaderboard for this week's focus minutes, trees planted and study streaks. Students join with a nickname, and real names are never shown
- Cute sound effects made in code with the Web Audio API (no audio files), with an on/off switch
- The end-of-session chime rings on time even when the tab is in the background

## Coming next

- Goals, and reports of study hours by week and month
- Settings
- Sakuroo, a mascot chatbot that helps with study doubts

## Running it on your computer

You need Node.js 22.22 or newer.

1. In the `web` folder, create a file called `.env.local` with your Supabase project's URL and publishable key (see `.env.example`).
2. Run each SQL file in `supabase/migrations`, in order, in the Supabase SQL editor (once each).
3. Then, in the `web` folder:

```
npm install
npm run dev
```

### Admin accounts

An admin account has every garden reward unlocked, a sample of every tree drawing in all three sizes, and a button to clear its island, for checking how everything looks. To make an account an admin, run the `update auth.users` line at the bottom of `supabase/migrations/0005_admin.sql` in the Supabase SQL editor with its email, then log out and in again. Only the project owner can do this.

`npm test` runs the unit tests (timer maths, streaks, rewards, the forest layout, flashcard scheduling and the game rules).

## Design

Concept art, the mascot, the trees, the growth stages and the garden pieces were made with ChatGPT image generation. The original sheets are in `design/`, and `design/tools/split_sheets.py` cuts them into the single images the website uses. `design/tools/cut_parts.py` then cuts the moving parts (the owl, the wind chime, the swing seat and the teahouse lantern) out of their pictures so they can move on their own.

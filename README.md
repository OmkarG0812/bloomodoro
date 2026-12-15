# Bloomodoro

A calm, sakura-themed study website where your focus grows a garden.

Each focus session fills the five petals of a cherry blossom while a little tree grows from a seed to full bloom. Finish the session and you can plant that tree in your Study Forest. Keep going and your garden earns lanterns, a koi pond, a red bridge and more.

## What works so far

- Sign up, log in and log out (Supabase)
- Focus timer (15, 25 or 50 minutes) drawn as a blossom, with a tree that grows in five stages
- The timer keeps running through reloads and closed tabs
- 5-minute breaks with a sleepy Sakuroo
- Study Forest: every planted tree, month by month
- Garden rewards: 8 structures unlocked by trees planted, hours focused and study streaks
- Home page with today's minutes, finished sessions, streak, today's tasks and the next reward

## Coming next

- Active recall tools, memory mini games and a full tasks page
- Reports of study hours by week and month
- Sakuroo, a mascot chatbot that helps with study doubts
- Cute sound effects

## Running it on your computer

You need Node.js 22.22 or newer.

1. In the `web` folder, create a file called `.env.local` with your Supabase project's URL and publishable key (see `.env.example`).
2. Run the SQL in `supabase/migrations` in the Supabase SQL editor, once.
3. Then, in the `web` folder:

```
npm install
npm run dev
```

`npm test` runs the unit tests (timer maths, streaks, rewards, the forest layout).

## Design

Concept art, the mascot, the trees, the growth stages and the garden structures were made with ChatGPT image generation. The original sheets are in `design/`, and `design/tools/split_sheets.py` cuts them into the single images the website uses.

# Lure

A free daily word game set in a bioluminescent night ocean: name something rare and watch it sink. You get 7 everyday prompts ("Name a soup").
Any correct answer counts, but rarer answers sink deeper and score more.

## How it runs

Lure is hosted on Vercel with a Supabase database.

- `public/`: the game itself (HTML, CSS, JavaScript, art). It never contains answers.
- `api/`: small server routes on Vercel. `prompts` lists prompts, `answer` checks a guess, `finish` saves a dive, `curve` returns scores to compare against.
- `lib/`: server code shared by the routes: answer matching and rarity, database access, the Gemini check.
- `data/prompts.js`: the original prompt and answer lists, kept as the source for the CSVs. Not served by the site.
- `supabase/`: the database setup SQL. `scripts/export-csv.mjs` rebuilds the import CSVs from `data/prompts.js`.

Answers live in Supabase (schema `lure`), so they cannot be found with Inspect Element. Answers that are not on the list are saved to `lure.misses` with a counter; Gemini judges each one once. Set a row's `status` to `approved` and it joins the answer list.

Environment variables on Vercel: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`. Optional: `GEMINI_MODEL`, `GEMINI_DAILY_CAP`.

## Adding prompts and answers

Add rows in Supabase: a row in `lure.prompts` (new id, pack, prompt), then its answers in `lure.answers` with `rank` 0 for the most common. Changes reach the game within about five minutes.

## Developer mode

Settings → Developer mode lets you preview other days' daily dives and replay dailies.
Set `showDevToggle: false` in `js/config.js` before a public launch.

## Roadmap

- Supabase: accounts (anonymous, then nickname + password), live answer counts for real rarity, stats sync, leaderboard.
- Answer checker: a serverless function calling a free AI model to judge answers missing from the lists, with cached verdicts.

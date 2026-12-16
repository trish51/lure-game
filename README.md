# Lure

A free daily word game set in a bioluminescent night ocean: name something rare and watch it sink. You get 7 everyday prompts ("Name a soup").
Any correct answer counts, but rarer answers sink deeper and score more.

## Play locally

The game uses ES modules, so it needs a local web server (opening `index.html` directly won't work):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Host on GitHub Pages

Settings → Pages → Deploy from a branch → `main` / `(root)` → Save. The site appears at
`https://trish51.github.io/lure-game/` after a minute.

## Project structure

```
index.html            markup for every screen
css/style.css         all styles
assets/icon.svg       favicon
js/main.js            entry point
js/config.js          answer checker URL, developer-mode switch
js/util.js            helpers, storage, settings, dates
js/audio.js           synthesized sounds
js/ui.js              home, menu, settings, packs, archive, party, results
js/game/game.js       turn flow: prompt, answer, sink, reveal
js/game/scoring.js    answer matching, tiers, points, prompt picking
js/data/prompts.js    the prompt bank (70 prompts, 8 packs)
js/scene/scene.js     sky, camera, effects, tier lines, plankton
js/scene/water.js     WebGL water shader (caustics, light shafts, haze)
js/scene/angler.js    the animated anglerfish
js/scene/life.js      ledges, anemones, sea fans, jellyfish, fish
```

## Adding prompts

Each entry in `js/data/prompts.js` is `[pack, prompt, answers, wordsToIgnore]`.
Answers are listed from most to least common, separated by commas. Use `|` for aliases
(`coca cola|coke`), a leading `~` for fictional answers (fiction bonus) and a leading `!` for
offensive ones (half points).

## Developer mode

Settings → Developer mode lets you preview other days' daily dives and replay dailies.
Set `showDevToggle: false` in `js/config.js` before a public launch.

## Roadmap

- Supabase: accounts (anonymous, then nickname + password), live answer counts for real rarity, stats sync, leaderboard.
- Answer checker: a serverless function calling a free AI model to judge answers missing from the lists, with cached verdicts.

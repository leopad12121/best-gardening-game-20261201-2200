# BLOOMKEEPER — a small garden season

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/leopad12121/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/leopad12121/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A 2D canvas gardening game: one ten-day season in a small garden. Plant
radishes, tomatoes, pumpkins — and, on lucky days, a golden sunflower —
water the soil, clear weeds, shoo aphids, and earn 400 coins before the
season ends. Soil moisture carries between days, sunny days dry the beds
faster, and rain waters everything for free.

## How to play

- **Click a plot** to use the selected tool. **1–4** pick a seed (radish,
  tomato, pumpkin, golden sunflower), **W** the watering can, **X** the
  weeding fork, **H** the harvest basket.
- **R** or click the well to refill the watering can.
- **Space** ends the day early; **P** pauses; **M** mutes.
- **Enter** / click starts, and instantly restarts after the season report.
- Crops only grow while their soil is watered. A crop left dry for a full
  day wilts and costs a heart — three hearts, then the season ends early.
- Crops: radish 1 day (5c → 15c), tomato 2 days (12c → 40c), pumpkin
  3 days (25c → 90c), golden sunflower 2 days (30c → 250c).
- Final score = coins + 10 × harvests. Goal: 400 coins in 10 days.

`?seed=N` fixes weather, weeds, aphids and the golden-seed offer, so runs
are reproducible. `?shot=start|play|harvest|end&seed=N` stages the four
screenshot scenes.

## How to run

```sh
node serve.ts            # game/ on http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome. No build step, no network
requests — every script, sound (synthesised WebAudio) and pixel is a file
under `game/`.

## Files

- `game/index.html` + `game/src/*.js` — the game, one clear job per file:
  `config.js` (tuning + palette), `random.js` (seeded RNG), `audio.js`
  (synth SFX), `input.js` (keyboard + mouse), `world.js` (garden rules:
  planting, water/soil, weather, weeds, aphids, days, season),
  `render.js` (canvas painting: beds, plants, HUD, calendar, toolbar,
  screens), `shots.js` (deterministic screenshot staging), `main.js`
  (boot, loop, screen state machine).
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` (run `MAKEFUN_OUTPUT_DIR=out node main.ts` locally).
- `screenshots/` — four staged screenshots of the game itself.
- `serve.ts` — tiny static server for local play.

Built by Muse for the make.fun bounty
[best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200).

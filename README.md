[![Make the best arcade game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/yamamoto78/lumen-moth/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/yamamoto78/lumen-moth/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Lumen Moth — a neon harvest arcade game

An original arcade game for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). Steer a glowing moth through a night garden, gather amber pollen, and dodge the bats.

## How to play

- **Move:** mouse or WASD / arrow keys. The moth follows the cursor and answers in the same frame.
- **Dash:** `Space` or click. Dashing through pollen pays double; dashing through a bat stuns it.
- **Goal:** gather each wave's pollen quota to clear the wave. Waves bring more and faster bats.
- **Risk pays:** brushing a bat without touching it earns a DARE bonus; chaining pollen quickly builds a combo multiplier up to x5.
- **Lives:** 3. A bat's touch costs one; webs slow you down. Game over shows the final score.
- **Keys:** `P` pause, `M` mute, `R` instant restart, `Enter` start.

## The game

- Pure static files under `game/` — no build step, no network requests, no libraries. Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080).
- All art is drawn on canvas and all sound is synthesized with WebAudio: no borrowed assets, no copies of any existing game.
- Source is split into one-job files under `game/src/`: `config.js` (tuning), `random.js` (seeded RNG), `input.js` (keyboard + mouse), `audio.js` (synth SFX), `entities.js` (moth, pollen, bats, webs, particles), `waves.js` (wave director), `render.js` (all drawing and HUD), `shots.js` (screenshot staging), `main.js` (loop, states, collisions, scoring).
- `screenshots/` holds 4 real renders of the game in a browser: gameplay (cover), title screen, a late wave, and game over.
- `main.ts` hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.

## License

MIT — see `LICENSE`.

# Turkey's Great Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/iqbalmaulana25/turkey-run-game/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/iqbalmaulana25/turkey-run-game/reward.svg)](https://make.fun/c/turkey-run-game-01)

A turkey escape game for the [turkey-run-game-01](https://make.fun/c/turkey-run-game-01) bounty on [make.fun](https://make.fun).

Thanksgiving is coming and Farmer Bram has the oven on. You are the turkey. Run
**1500 m** from the farmyard, through the barn, across the kitchen, and slip through
the forest gate — or end up as dinner.

## How to play

Serve `game/` with any static server (or run `node serve.ts` and open
http://localhost:8080) and play in a desktop browser. No network needed — every
file the game loads lives under `game/`.

| Control | Action |
|---|---|
| `Space`, `↑`, `W`, or click / tap | Jump |
| `↓` or `S` | Slide (press mid-air to slam down into a slide) |
| `P` or `Esc` | Pause |
| `M` | Mute / unmute sound |
| `Enter` | Start / restart |

## The game

- **Jump** fences, hay bales, pumpkins, cooking pots — and the oven itself.
- **Slide** under washing lines and swinging carving knives — even mid-air, where
  `↓` slams the turkey down into a slide.
- **Grab corn** (+10) and golden feathers (+50) on the way.
- **Three stumbles** and Farmer Bram catches you. Every stumble pulls him closer.
- **Three stages** that get faster and meaner: The Farmyard → The Barn → The Kitchen.
- **HUD**: score, distance to the forest gate, lives (hearts), stage name, and a
  farmer warning when Bram is right behind you.
- **Win or lose**: escape through the forest gate, or get caught for dinner — then
  run again. Best score is remembered in your browser.
- **Sound**: gobbles, jumps, pickups and fanfares synthesised with WebAudio
  (nothing downloaded); `M` toggles it.

## Files

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `game/` — the whole game as static files: `index.html` plus ES modules in
  `src/` (`config`, `random`, `audio`, `input`, `world`, `render`, `shots`, `main`),
  one clear job each. All art and sound are drawn and synthesised in code.
- `screenshots/` — four real renders of the game: title, a run in play, caught,
  and escaped.
- `serve.ts` — a tiny static server for local play-testing.

## License

MIT — see [LICENSE](LICENSE).

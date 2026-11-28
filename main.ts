// Turkey's Great Escape — a turkey-run-game-01 entry (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop browser loads
// offline (game/index.html and its ES modules, no library and no network request). The
// program hands it in: it copies game/ and screenshots/ from beside this file to /output
// and writes /output/dossier.json, the summary the judge reads, with the vendored make.fun
// library.
//
// The game: a side-scrolling turkey escape. The turkey sprints from the farmyard through
// the barn to the kitchen, jumping fences, hay bales, pumpkins and the oven, sliding under
// washing lines and swinging carving knives, grabbing corn, while Farmer Bram chases from
// behind. Three stumbles and he catches you; reach the forest gate at 1500 m and you
// escape. Title screen, HUD (score, distance, lives, stage, farmer warning), paused,
// caught and escaped screens, keyboard + mouse controls, WebAudio sound with a mute toggle.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly rather than hand in an empty game: the entry is only valid with its
// index.html and at least its three required screenshots (start, play, end) present.
if (!existsSync(join(here, 'game', 'index.html'))) {
  throw new Error('game/index.html is missing: refusing to hand in an empty game');
}
const shotNames = ['1-start.jpg', '2-play.jpg', '3-caught.jpg', '4-escaped.jpg'];
for (const shot of shotNames) {
  if (!existsSync(join(here, 'screenshots', shot))) {
    throw new Error(`screenshots/${shot} is missing: take the game's screenshots first`);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

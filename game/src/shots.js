// Lumen Moth — screenshot staging. Opening the game with ?shot=title|play|
// wave|over renders a fixed scene with a seeded layout, so the screenshots
// are real renders of the game's own code, taken in a browser, and repeatable.
// Staging never changes the rules: it only sets the state the real game would
// reach, then lets the normal loop draw it.
import { CONFIG } from './config.js';
import { mulberry32, range } from './random.js';
import { makeBat, makeOrb, makeWeb } from './entities.js';

export function stageScene(game, kind) {
  const rng = mulberry32(kind === 'over' ? 41 : kind === 'wave' ? 17 : 7);
  const g = game;
  if (kind === 'title') {
    g.state = 'title';
    g.score = 0;
    g.lives = CONFIG.LIVES;
    return;
  }
  if (kind === 'play') {
    g.startGame();
    g.waves.banner = 0; // startGame raised the WAVE 1 banner; the staged wave is 2
    g.score = 1240;
    g.combo = 3;
    g.waves.wave = 2;
    g.waves.collectedThisWave = 5;
    g.waves.quota = 12;
    g.player.x = 640;
    g.player.y = 380;
    g.orbs.length = 0;
    for (let i = 0; i < 9; i++) g.orbs.push(makeOrb(rng, g.w, g.h, CONFIG.HUD_HEIGHT));
    g.bats.length = 0;
    for (let i = 0; i < 3; i++) {
      const b = makeBat(rng, g.w, g.h, CONFIG.HUD_HEIGHT, 2);
      b.x = 220 + i * 300 + range(rng, -60, 60);
      b.y = 200 + range(rng, -40, 120);
      g.bats.push(b);
    }
    g.webs.length = 0;
    g.webs.push(makeWeb(rng, g.w, g.h, CONFIG.HUD_HEIGHT));
    return;
  }
  if (kind === 'wave') {
    g.startGame();
    g.waves.banner = 0; // staged wave is 5, not the WAVE 1 banner startGame raised
    g.score = 4860;
    g.combo = 5;
    g.waves.wave = 5;
    g.waves.collectedThisWave = 16;
    g.waves.quota = 18;
    g.player.x = 500;
    g.player.y = 430;
    g.player.dashTime = 0.1;
    g.orbs.length = 0;
    for (let i = 0; i < 11; i++) g.orbs.push(makeOrb(rng, g.w, g.h, CONFIG.HUD_HEIGHT));
    g.bats.length = 0;
    for (let i = 0; i < 5; i++) {
      const b = makeBat(rng, g.w, g.h, CONFIG.HUD_HEIGHT, 5);
      b.x = 150 + i * 230 + range(rng, -50, 50);
      b.y = 180 + range(rng, -30, 160);
      g.bats.push(b);
    }
    g.webs.length = 0;
    g.webs.push(makeWeb(rng, g.w, g.h, CONFIG.HUD_HEIGHT));
    g.webs.push(makeWeb(rng, g.w, g.h, CONFIG.HUD_HEIGHT));
    return;
  }
  if (kind === 'over') {
    g.startGame();
    g.score = 7320;
    g.lives = 0;
    g.waves.wave = 6;
    g.endGame();
  }
}

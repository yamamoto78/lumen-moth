// Lumen Moth — the wave director. Each wave sets a pollen quota and a bat
// budget; the wave clears when the quota is met, pays a bonus, and the next
// wave starts harder: more bats, faster bats, more webs, faster pollen.
import { CONFIG } from './config.js';
import { makeBat, makeOrb, makeWeb } from './entities.js';

export class WaveDirector {
  constructor(game) {
    this.game = game;
    this.wave = 0;
    this.collectedThisWave = 0;
    this.quota = 0;
    this.orbTimer = 0;
    this.batTimer = 0;
    this.batsSpawned = 0;
    this.batsBudget = 0;
    this.banner = 0; // seconds the wave banner shows
    this.bannerText = '';
  }

  startWave(n) {
    const g = this.game;
    this.wave = n;
    this.collectedThisWave = 0;
    this.quota = CONFIG.ORBS_PER_WAVE + CONFIG.ORBS_PER_WAVE_EXTRA * (n - 1);
    this.batsBudget = 2 + n; // bats released across the wave
    this.batsSpawned = 0;
    this.orbTimer = 0;
    this.batTimer = 1.2;
    // Fresh webs each wave, placed away from the moth's spawn.
    g.webs.length = 0;
    const webs = Math.min(CONFIG.WEBS_PER_WAVE + Math.floor(n / 3), 5);
    for (let i = 0; i < webs; i++) {
      const web = makeWeb(Math.random, g.w, g.h, CONFIG.HUD_HEIGHT);
      const dx = web.x - g.player.x;
      const dy = web.y - g.player.y;
      if (Math.hypot(dx, dy) < 180) { i--; continue; }
      g.webs.push(web);
    }
    this.showBanner(`WAVE ${n}`);
  }

  showBanner(text) {
    this.bannerText = text;
    this.banner = CONFIG.WAVE_BANNER_MS / 1000;
  }

  get batsLeft() {
    return this.batsBudget - this.batsSpawned;
  }

  update(dt) {
    const g = this.game;
    if (this.banner > 0) this.banner -= dt;

    // Pollen keeps arriving until the arena is full.
    this.orbTimer -= dt * 1000;
    if (this.orbTimer <= 0 && g.orbs.length < CONFIG.ORB_MAX) {
      g.orbs.push(makeOrb(Math.random, g.w, g.h, CONFIG.HUD_HEIGHT));
      // Later waves feed pollen faster, so the pace never stalls.
      const interval = Math.max(420, CONFIG.ORB_SPAWN_MS - this.wave * 60);
      this.orbTimer = interval;
    }

    // Bats arrive in a trickle across the wave, never all at once.
    this.batTimer -= dt;
    if (this.batTimer <= 0 && this.batsSpawned < this.batsBudget) {
      g.bats.push(makeBat(Math.random, g.w, g.h, CONFIG.HUD_HEIGHT, this.wave));
      this.batsSpawned++;
      const interval = Math.max(1.6, CONFIG.BAT_SPAWN_MS / 1000 - this.wave * 0.25);
      this.batTimer = interval;
    }

    // Quota met: pay the wave bonus and roll into the next wave.
    if (this.collectedThisWave >= this.quota) {
      const bonus = CONFIG.WAVE_CLEAR_BONUS * this.wave;
      g.addScore(bonus, g.player.x, g.player.y - 40, `WAVE ${this.wave} CLEAR  +${bonus}`, CONFIG.COLORS.gold);
      g.sounds.waveClear();
      g.bats.length = 0; // the night resets; the next wave brings its own bats
      this.startWave(this.wave + 1);
    }
  }
}

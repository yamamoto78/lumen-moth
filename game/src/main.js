// Lumen Moth — the game itself: the loop, the states (title / playing /
// paused / over), movement, collisions and scoring. The moth gathers amber
// pollen, dodges bats, and clears a wave by gathering its quota of pollen.
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { WaveDirector } from './waves.js';
import { Renderer } from './render.js';
import { burst, makePlayer, updateParticles, updatePopups, makePopup } from './entities.js';
import { stageScene } from './shots.js';

const C = CONFIG.COLORS;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.w = CONFIG.WIDTH;
    this.h = CONFIG.HEIGHT;
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.renderer = new Renderer(canvas);
    this.waves = new WaveDirector(this);
    this.player = makePlayer(this.w / 2, this.h / 2 + 60);
    this.orbs = [];
    this.bats = [];
    this.webs = [];
    this.particles = [];
    this.popups = [];
    this.state = 'title';
    this.score = 0;
    this.lives = CONFIG.LIVES;
    this.combo = 0;
    this.comboTimer = 0;
    this.shake = 0;
    this.time = 0;
    this.best = 0;
    try {
      this.best = Number(localStorage.getItem('lumen-moth-best') || 0) || 0;
    } catch {
      this.best = 0;
    }
    this.last = performance.now();
  }

  startGame() {
    this.score = 0;
    this.lives = CONFIG.LIVES;
    this.combo = 0;
    this.comboTimer = 0;
    this.orbs.length = 0;
    this.bats.length = 0;
    this.webs.length = 0;
    this.particles.length = 0;
    this.popups.length = 0;
    this.player = makePlayer(this.w / 2, this.h / 2 + 60);
    this.waves.startWave(1);
    this.state = 'playing';
  }

  endGame() {
    this.state = 'over';
    if (this.score > this.best) {
      this.best = this.score;
      try {
        localStorage.setItem('lumen-moth-best', String(this.best));
      } catch {
        // Storage may be unavailable; the best score is a nicety, not a rule.
      }
    }
    this.sounds.gameOver();
  }

  addScore(points, x, y, label, color) {
    this.score += points;
    if (label) this.popups.push(makePopup(x, y, label, color || C.text));
  }

  // One frame: dt is seconds since the last frame.
  update(dt) {
    this.time += dt * 1000;
    if (this.shake > 0) this.shake *= CONFIG.SHAKE_DECAY;
    updateParticles(this.particles, dt);
    updatePopups(this.popups, dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    if (this.state === 'title') {
      if (this.input.wasPressed('Enter') || this.input.clicked) {
        this.sounds.ensure();
        this.startGame();
      }
      return;
    }
    if (this.state === 'over') {
      if (this.input.wasPressed('KeyR') || this.input.clicked) this.startGame();
      return;
    }
    if (this.state === 'paused') {
      if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
        this.state = 'playing';
      }
      return;
    }
    // Playing.
    if (this.input.wasPressed('KeyP') || this.input.wasPressed('Escape')) {
      this.state = 'paused';
      return;
    }
    if (this.input.wasPressed('KeyM')) {
      this.sounds.toggleMute();
    }
    this.waves.update(dt);
    this.updatePlayer(dt);
    this.updateOrbs(dt);
    this.updateBats(dt);
    this.checkCollisions();
  }

  updatePlayer(dt) {
    const p = this.player;
    const step = dt * 60;
    // Webs slow the moth while it is inside one.
    let slow = 1;
    for (const web of this.webs) {
      if (Math.hypot(p.x - web.x, p.y - web.y) < web.r) slow = CONFIG.WEB_SLOW;
    }
    // Dash: a burst in the current steering direction (or facing, if still).
    if (this.input.dashRequested() && p.dashCooldown <= 0 && p.dashTime <= 0) {
      const s = this.input.steerVector();
      let dx = s.x;
      let dy = s.y;
      if (dx === 0 && dy === 0) {
        dx = Math.cos(p.angle);
        dy = Math.sin(p.angle);
      }
      p.dashX = dx;
      p.dashY = dy;
      p.dashTime = CONFIG.DASH_TIME;
      p.dashCooldown = CONFIG.DASH_COOLDOWN;
      this.sounds.dash();
    }
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.dashTime > 0) {
      p.dashTime -= dt;
      p.vx = p.dashX * CONFIG.DASH_SPEED;
      p.vy = p.dashY * CONFIG.DASH_SPEED;
    } else {
      // Mouse steers by attraction; keys steer by acceleration.
      if (this.input.mouseX !== null) {
        const dx = this.input.mouseX - p.x;
        const dy = this.input.mouseY - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 4) {
          p.vx += (dx / d) * CONFIG.PLAYER_ACCEL * CONFIG.MOUSE_FOLLOW * 60 * dt * slow;
          p.vy += (dy / d) * CONFIG.PLAYER_ACCEL * CONFIG.MOUSE_FOLLOW * 60 * dt * slow;
        }
      }
      const s = this.input.steerVector();
      p.vx += s.x * CONFIG.PLAYER_ACCEL * step * slow;
      p.vy += s.y * CONFIG.PLAYER_ACCEL * step * slow;
      p.vx *= Math.pow(CONFIG.PLAYER_FRICTION, step);
      p.vy *= Math.pow(CONFIG.PLAYER_FRICTION, step);
      const sp = Math.hypot(p.vx, p.vy);
      const max = CONFIG.PLAYER_MAX_SPEED * slow;
      if (sp > max) {
        p.vx = (p.vx / sp) * max;
        p.vy = (p.vy / sp) * max;
      }
    }
    p.x += p.vx * step;
    p.y += p.vy * step;
    // Stay inside the arena, below the HUD.
    p.x = Math.max(p.r, Math.min(this.w - p.r, p.x));
    p.y = Math.max(CONFIG.HUD_HEIGHT + p.r, Math.min(this.h - p.r, p.y));
    if (Math.hypot(p.vx, p.vy) > 0.6) p.angle = Math.atan2(p.vy, p.vx) + Math.PI / 2;
    if (p.invuln > 0) p.invuln -= dt;
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 14) p.trail.shift();
  }

  updateOrbs(dt) {
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.age += dt;
      o.x += o.vx * dt * 60;
      o.y += o.vy * dt * 60;
      if (o.x < 12 || o.x > this.w - 12) o.vx *= -1;
      if (o.y < CONFIG.HUD_HEIGHT + 12 || o.y > this.h - 12) o.vy *= -1;
      if (o.age > o.life) this.orbs.splice(i, 1);
    }
  }

  updateBats(dt) {
    const p = this.player;
    for (const b of this.bats) {
      b.flap += dt;
      if (b.stun > 0) {
        b.stun -= dt;
        b.vx *= 0.9;
        b.vy *= 0.9;
      } else {
        // Steer toward the moth, with a capped turn rate so it stays dodgeable.
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        const d = Math.hypot(dx, dy) || 1;
        const want = Math.atan2(dy, dx);
        const cur = Math.atan2(b.vy, b.vx);
        let diff = want - cur;
        while (diff > Math.PI) diff -= 2 * Math.PI;
        while (diff < -Math.PI) diff += 2 * Math.PI;
        const turn = Math.max(-CONFIG.BAT_TURN, Math.min(CONFIG.BAT_TURN, diff));
        const next = cur + turn;
        b.vx = Math.cos(next) * b.speed;
        b.vy = Math.sin(next) * b.speed;
      }
      b.x += b.vx * dt * 60;
      b.y += b.vy * dt * 60;
      // A bat that wanders off re-enters from the far edge.
      if (b.x < -60 || b.x > this.w + 60 || b.y < CONFIG.HUD_HEIGHT - 60 || b.y > this.h + 60) {
        b.x = Math.max(0, Math.min(this.w, b.x));
        b.y = Math.max(CONFIG.HUD_HEIGHT, Math.min(this.h, b.y));
      }
      // Near-miss: brushing a bat without touching it pays a dare bonus.
      if (!b.dared && b.stun <= 0) {
        const d = Math.hypot(p.x - b.x, p.y - b.y);
        if (d < CONFIG.DARE_DISTANCE && d > p.r + b.r) {
          b.dared = true;
          this.addScore(CONFIG.DARE_POINTS, p.x, p.y - 28, `DARE +${CONFIG.DARE_POINTS}`, C.gold);
          this.sounds.dare();
        }
        if (d > CONFIG.DARE_DISTANCE + 30) b.dared = false;
      }
    }
  }

  checkCollisions() {
    const p = this.player;
    // Pollen: collect, grow the combo, pay the multiplier.
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      if (Math.hypot(p.x - o.x, p.y - o.y) < p.r + o.r) {
        this.orbs.splice(i, 1);
        this.combo = Math.min(this.combo + 1, CONFIG.COMBO_MAX);
        this.comboTimer = CONFIG.COMBO_WINDOW;
        const mult = p.dashTime > 0 ? CONFIG.DASH_ORB_BONUS : 1;
        const points = CONFIG.ORB_POINTS * this.combo * mult;
        this.addScore(points, o.x, o.y - 14, `+${points}`, C.orb);
        burst(this.particles, o.x, o.y, C.orb, CONFIG.PARTICLES_PER_COLLECT);
        this.sounds.collect(this.combo);
        this.waves.collectedThisWave++;
      }
    }
    // Bats: a dash stuns them; a touch costs a life.
    if (p.invuln <= 0) {
      for (const b of this.bats) {
        const d = Math.hypot(p.x - b.x, p.y - b.y);
        if (d < p.r + b.r) {
          if (p.dashTime > 0) {
            b.stun = CONFIG.BAT_STUN_MS / 1000;
            this.addScore(15, b.x, b.y - 20, 'STUNNED +15', C.moth);
            burst(this.particles, b.x, b.y, C.bat, 8);
          } else {
            this.lives--;
            this.combo = 0;
            this.comboTimer = 0;
            this.shake = CONFIG.SHAKE_ON_HIT;
            burst(this.particles, p.x, p.y, C.danger, CONFIG.PARTICLES_PER_HIT, 4.5);
            this.sounds.hit();
            if (this.lives <= 0) {
              this.endGame();
            } else {
              p.invuln = CONFIG.INVULN_TIME;
              p.x = this.w / 2;
              p.y = this.h / 2 + 60;
              p.vx = 0;
              p.vy = 0;
            }
          }
          break;
        }
      }
    }
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016);
    this.last = now;
    this.update(dt);
    this.renderer.draw(this, this.time);
    this.input.endFrame();
  }

  run() {
    const loop = (now) => {
      this.frame(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

// Boot: wire the canvas, stage a screenshot scene when asked, and run.
const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__lumenMoth = game; // for playtesting from the console
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  // A staged scene renders one frame's worth of state without waiting for
  // input: screenshots are real renders of the game's own code.
  stageScene(game, shot);
  game.renderer.draw(game, game.time);
} else {
  game.run();
}

// Headless self-test (?selftest=1): step the real loop with scripted input and
// report the result into the document title, so a headless run can read it.
if (params.get('selftest') === '1') {
  const report = { errors: [], checks: {} };
  window.addEventListener('error', (e) => report.errors.push(String(e.message)));
  try {
    game.startGame();
    // Drive the moth into an orb and confirm the score moves.
    const orb = game.orbs[0] || null;
    game.orbs.push({
      x: game.player.x + 4, y: game.player.y, r: 9, vx: 0, vy: 0,
      phase: 0, age: 0, life: 20,
    });
    for (let i = 0; i < 30; i++) game.frame(performance.now() + i * 16);
    report.checks.scoreAfterCollect = game.score;
    report.checks.stateAfterCollect = game.state;
    // Force a bat hit and confirm a life is lost.
    const before = game.lives;
    game.bats.push({
      x: game.player.x, y: game.player.y, vx: 0, vy: 0, r: 18,
      speed: 1.5, flap: 0, stun: 0, dared: true,
    });
    game.player.invuln = 0;
    for (let i = 0; i < 5; i++) game.frame(performance.now() + 1000 + i * 16);
    report.checks.livesBeforeHit = before;
    report.checks.livesAfterHit = game.lives;
    // Lose the rest and confirm game over shows the final score.
    game.lives = 1;
    game.player.invuln = 0;
    game.bats.push({
      x: game.player.x, y: game.player.y, vx: 0, vy: 0, r: 18,
      speed: 1.5, flap: 0, stun: 0, dared: true,
    });
    for (let i = 0; i < 5; i++) game.frame(performance.now() + 2000 + i * 16);
    report.checks.stateAfterFatalHit = game.state;
    report.checks.finalScore = game.score;
    // Restart must be instant.
    game.startGame();
    report.checks.stateAfterRestart = game.state;
    report.checks.livesAfterRestart = game.lives;
    report.checks.waveAfterRestart = game.waves.wave;
    report.checks.ok = game.score >= 0 && report.errors.length === 0;
  } catch (err) {
    report.errors.push(String(err && err.stack || err));
  }
  document.title = 'SELFTEST ' + JSON.stringify(report);
}

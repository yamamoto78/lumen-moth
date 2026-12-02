// Lumen Moth — everything the eye sees: the night sky, the moth, pollen,
// bats, webs, particles, the HUD (score on top, lives in a corner, wave
// number), and the title / pause / game-over screens. Canvas 2D only.
import { CONFIG } from './config.js';

const TAU = Math.PI * 2;
const C = CONFIG.COLORS;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    // A fixed starfield, drawn once into the background each frame.
    this.stars = [];
    for (let i = 0; i < 110; i++) {
      this.stars.push({
        x: Math.random() * CONFIG.WIDTH,
        y: Math.random() * CONFIG.HEIGHT,
        r: 0.5 + Math.random() * 1.4,
        tw: Math.random() * TAU,
      });
    }
  }

  draw(game, time) {
    const ctx = this.ctx;
    const { w, h } = game;
    ctx.save();
    if (game.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    }
    this.drawBackground(ctx, w, h, time);
    for (const web of game.webs) this.drawWeb(ctx, web, time);
    for (const orb of game.orbs) this.drawOrb(ctx, orb, time);
    for (const bat of game.bats) this.drawBat(ctx, bat, time);
    this.drawPlayer(ctx, game, time);
    this.drawParticles(ctx, game.particles);
    this.drawPopups(ctx, game.popups);
    ctx.restore();
    // The title screen has its own overlay; the HUD belongs to gameplay.
    if (game.state !== 'title') this.drawHud(ctx, game);
    if (game.state === 'title') this.drawTitle(ctx, game);
    if (game.state === 'over') this.drawGameOver(ctx, game);
    if (game.state === 'paused') this.drawPaused(ctx, game);
    if (game.waves.banner > 0 && game.state === 'playing') {
      this.drawBanner(ctx, game.waves.bannerText, game.waves.banner);
    }
  }

  drawBackground(ctx, w, h, time) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, C.bgTop);
    g.addColorStop(1, C.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, w + 40, h + 40);
    for (const s of this.stars) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time / 900 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = C.star;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawWeb(ctx, web, time) {
    ctx.save();
    ctx.translate(web.x, web.y);
    ctx.strokeStyle = C.web;
    ctx.globalAlpha = 0.5 + 0.18 * Math.sin(time / 700 + web.phase);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + web.phase * 0.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * web.r, Math.sin(a) * web.r);
      ctx.stroke();
    }
    for (const rr of [0.35, 0.65, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * TAU;
        const x = Math.cos(a) * web.r * rr;
        const y = Math.sin(a) * web.r * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  drawOrb(ctx, orb, time) {
    const pulse = 1 + 0.18 * Math.sin(time / 280 + orb.phase);
    const r = orb.r * pulse;
    ctx.save();
    ctx.shadowColor = C.orb;
    ctx.shadowBlur = 18;
    ctx.fillStyle = C.orb;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, r, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = C.orbCore;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, r * 0.45, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawBat(ctx, bat, time) {
    ctx.save();
    ctx.translate(bat.x, bat.y);
    const flap = Math.sin(time / 90 + bat.flap) * 0.55;
    ctx.rotate(Math.atan2(bat.vy, bat.vx) + Math.PI / 2);
    ctx.fillStyle = bat.stun > 0 ? '#9aa3c7' : C.batWing;
    // Two wings, flapping.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * (0.5 + flap));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * 26, -8);
      ctx.lineTo(side * 20, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = bat.stun > 0 ? '#c3c9e0' : C.bat;
    ctx.beginPath();
    ctx.arc(0, 0, bat.r * 0.72, 0, TAU);
    ctx.fill();
    // Ears and eyes: the bat reads as a bat at a glance.
    ctx.fillStyle = C.batWing;
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(-12, -18);
    ctx.lineTo(-3, -11);
    ctx.moveTo(8, -8);
    ctx.lineTo(12, -18);
    ctx.lineTo(3, -11);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-4, -2, 2.6, 0, TAU);
    ctx.arc(4, -2, 2.6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1a1030';
    ctx.beginPath();
    ctx.arc(-4, -2, 1.3, 0, TAU);
    ctx.arc(4, -2, 1.3, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawPlayer(ctx, game, time) {
    const p = game.player;
    if (game.state === 'title' || game.state === 'over') return;
    // Blinking while invulnerable after a hit.
    if (p.invuln > 0 && Math.floor(time / 110) % 2 === 0) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    // Wing-glow trail.
    for (let i = 0; i < p.trail.length; i++) {
      const t = p.trail[i];
      ctx.globalAlpha = (i / p.trail.length) * 0.22;
      ctx.fillStyle = C.moth;
      ctx.beginPath();
      ctx.arc(t.x - p.x, t.y - p.y, p.r * (0.4 + 0.5 * (i / p.trail.length)), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.rotate(p.angle);
    ctx.shadowColor = C.moth;
    ctx.shadowBlur = 22;
    // Wings: two big rounded shapes that beat as the moth moves.
    const beat = Math.sin(time / 70) * 0.35 + (p.dashTime > 0 ? 0.5 : 0);
    ctx.fillStyle = '#c9f6ff';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * (0.35 + beat * 0.4));
      ctx.beginPath();
      ctx.ellipse(side * 11, -4, 13, 8, side * 0.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.shadowBlur = 0;
    // Body and head.
    ctx.fillStyle = '#e8fbff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.5, 11, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = C.mothCore;
    ctx.beginPath();
    ctx.arc(0, -11, 4.5, 0, TAU);
    ctx.fill();
    // Antennae.
    ctx.strokeStyle = '#e8fbff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2, -14);
    ctx.quadraticCurveTo(-7, -22, -11, -24);
    ctx.moveTo(2, -14);
    ctx.quadraticCurveTo(7, -22, 11, -24);
    ctx.stroke();
    ctx.restore();
  }

  drawParticles(ctx, particles) {
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(ctx, popups) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    for (const p of popups) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, game) {
    const { w } = game;
    ctx.save();
    // Score, big, at the top centre.
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.text;
    ctx.shadowColor = C.gold;
    ctx.shadowBlur = 12;
    ctx.fillText(String(game.score).padStart(6, '0'), w / 2, 44);
    ctx.shadowBlur = 0;
    // Combo under the score while it lives.
    if (game.combo > 1) {
      ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = C.gold;
      ctx.fillText(`COMBO x${game.combo}`, w / 2, 64);
    }
    // Lives, counted as moths in the top-left corner.
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.dim;
    ctx.fillText('LIVES', 18, 30);
    for (let i = 0; i < game.lives; i++) {
      const x = 78 + i * 26;
      ctx.fillStyle = C.moth;
      ctx.beginPath();
      ctx.ellipse(x, 24, 7, 4.5, 0.4, 0, TAU);
      ctx.ellipse(x, 24, 7, 4.5, -0.4, 0, TAU);
      ctx.fill();
    }
    // Wave number, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = C.text;
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`WAVE ${Math.max(1, game.waves.wave)}`, w - 18, 34);
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.dim;
    const quota = game.waves.quota - game.waves.collectedThisWave;
    ctx.fillText(`pollen ${Math.max(0, quota)} to go`, w - 18, 56);
    // Dash cooldown, a thin bar under the HUD.
    const p = game.player;
    const frac = 1 - Math.max(0, p.dashCooldown) / 1.15;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(w / 2 - 70, 70, 140, 4);
    ctx.fillStyle = frac >= 1 ? C.moth : '#5f6b8f';
    ctx.fillRect(w / 2 - 70, 70, 140 * frac, 4);
    ctx.restore();
  }

  drawBanner(ctx, text, left) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, left * 2);
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.text;
    ctx.shadowColor = C.moth;
    ctx.shadowBlur = 24;
    ctx.fillText(text, 640, 300);
    ctx.restore();
  }

  drawTitle(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 6, 15, 0.55)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.gold;
    ctx.shadowColor = C.gold;
    ctx.shadowBlur = 26;
    ctx.font = 'bold 74px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('LUMEN MOTH', 640, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = C.text;
    ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('A neon harvest arcade game', 640, 292);
    ctx.fillStyle = C.dim;
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Steer with the mouse or WASD — gather the amber pollen, dodge the bats.', 640, 340);
    ctx.fillText('SPACE or CLICK to dash: dash through pollen for double, through a bat to stun it.', 640, 368);
    ctx.fillText('Brush a bat without touching it for a DARE bonus. Webs slow you down.', 640, 396);
    ctx.fillStyle = C.moth;
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('CLICK or press ENTER to start', 640, 470);
    ctx.fillStyle = C.dim;
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST  ${String(game.best).padStart(6, '0')}`, 640, 516);
    ctx.fillText('Original game — code, art and sound made for this bounty.', 640, 560);
    ctx.restore();
  }

  drawGameOver(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 6, 15, 0.62)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.danger;
    ctx.shadowColor = C.danger;
    ctx.shadowBlur = 24;
    ctx.font = 'bold 62px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('GAME OVER', 640, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = C.text;
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`FINAL SCORE  ${String(game.score).padStart(6, '0')}`, 640, 320);
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.gold;
    ctx.fillText(`WAVE ${Math.max(1, game.waves.wave)}  •  BEST ${String(game.best).padStart(6, '0')}`, 640, 360);
    ctx.fillStyle = game.score >= game.best && game.score > 0 ? C.gold : C.dim;
    if (game.score >= game.best && game.score > 0) ctx.fillText('NEW BEST!', 640, 398);
    ctx.fillStyle = C.moth;
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Press R or CLICK to play again', 640, 470);
    ctx.restore();
  }

  drawPaused(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 6, 15, 0.55)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.text;
    ctx.font = 'bold 46px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PAUSED', 640, 340);
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.dim;
    ctx.fillText('Press P to resume', 640, 382);
    ctx.restore();
  }
}

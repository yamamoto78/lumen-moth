// Lumen Moth — the things that live in the arena: the moth, pollen orbs, bats,
// webs, and the short-lived sparks and floating score popups. Plain data plus
// small update/draw helpers; the rules that move them live in main.js.
import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

export function makePlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    r: CONFIG.PLAYER_RADIUS,
    angle: -Math.PI / 2, // faces where it is going
    dashTime: 0, // seconds of dash left
    dashCooldown: 0,
    dashX: 0, dashY: 0, // dash direction
    invuln: 0, // seconds of post-hit blinking left
    trail: [], // past positions for the wing glow trail
  };
}

export function makeOrb(rng, w, h, hudH) {
  const margin = 30;
  return {
    x: margin + rng() * (w - margin * 2),
    y: hudH + margin + rng() * (h - hudH - margin * 2),
    r: CONFIG.ORB_RADIUS,
    vx: (rng() - 0.5) * CONFIG.ORB_DRIFT,
    vy: (rng() - 0.5) * CONFIG.ORB_DRIFT,
    phase: rng() * TAU, // pulse phase, so orbs shimmer out of step
    age: 0,
    life: CONFIG.ORB_LIFE_MS / 1000,
  };
}

export function makeBat(rng, w, h, hudH, wave) {
  // Bats enter from a random edge, outside the visible arena.
  const side = Math.floor(rng() * 4);
  let x, y;
  if (side === 0) { x = -30; y = hudH + rng() * (h - hudH); }
  else if (side === 1) { x = w + 30; y = hudH + rng() * (h - hudH); }
  else if (side === 2) { x = rng() * w; y = hudH - 30; }
  else { x = rng() * w; y = h + 30; }
  return {
    x, y,
    vx: 0, vy: 0,
    r: CONFIG.BAT_RADIUS,
    speed: CONFIG.BAT_BASE_SPEED + CONFIG.BAT_SPEED_PER_WAVE * (wave - 1),
    flap: rng() * TAU, // wing-beat phase
    stun: 0, // seconds left stunned (dashed through)
    dared: false, // already paid its near-miss bonus this pass
  };
}

export function makeWeb(rng, w, h, hudH) {
  return {
    x: 120 + rng() * (w - 240),
    y: hudH + 100 + rng() * (h - hudH - 200),
    r: CONFIG.WEB_RADIUS,
    phase: rng() * TAU,
  };
}

export function makeParticle(x, y, color, speed, life) {
  const a = Math.random() * TAU;
  const s = speed * (0.4 + Math.random() * 0.8);
  return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, life, maxLife: life };
}

export function makePopup(x, y, text, color) {
  return { x, y, text, color, life: 1.1, maxLife: 1.1 };
}

export function burst(particles, x, y, color, count, speed = 3.2) {
  for (let i = 0; i < count; i++) {
    particles.push(makeParticle(x, y, color, speed, 0.5 + Math.random() * 0.5));
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt * 60;
    p.y += p.vy * dt * 60;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

export function updatePopups(popups, dt) {
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.y -= 34 * dt;
    p.life -= dt;
    if (p.life <= 0) popups.splice(i, 1);
  }
}

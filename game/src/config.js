// Lumen Moth — tuning constants. One place for every number the game balances on,
// so a wave or a feel change is a single edit here, never a hunt through the code.
export const CONFIG = {
  // Logical playfield (canvas is fixed at this size; CSS scales it to the window).
  WIDTH: 1280,
  HEIGHT: 720,
  HUD_HEIGHT: 64,

  // Player: the moth.
  PLAYER_RADIUS: 16,
  PLAYER_ACCEL: 0.55,
  PLAYER_MAX_SPEED: 7.2,
  PLAYER_FRICTION: 0.88,
  MOUSE_FOLLOW: 0.16,
  DASH_SPEED: 17,
  DASH_TIME: 0.16,
  DASH_COOLDOWN: 1.15,
  DASH_ORB_BONUS: 2, // dashing through an orb pays double
  INVULN_TIME: 2.0,

  // Lives and scoring.
  LIVES: 3,
  ORB_POINTS: 10,
  COMBO_WINDOW: 2.5, // seconds between collects to keep the combo alive
  COMBO_MAX: 5,
  DARE_POINTS: 5, // near-miss bonus for brushing a bat without touching it
  DARE_DISTANCE: 46,
  WAVE_CLEAR_BONUS: 50, // times the wave number

  // Orbs ("pollen"): spawn, drift and lifetime.
  ORB_RADIUS: 9,
  ORB_SPAWN_MS: 950,
  ORB_MAX: 14,
  ORB_LIFE_MS: 14000,
  ORB_DRIFT: 0.35,

  // Bats: the chasers.
  BAT_RADIUS: 18,
  BAT_BASE_SPEED: 1.55,
  BAT_SPEED_PER_WAVE: 0.22,
  BAT_SPAWN_MS: 4200,
  BAT_TURN: 0.045, // how fast a bat steers toward the moth
  BAT_STUN_MS: 2000, // stun when the moth dashes through one

  // Webs: static slow zones laid down at wave start.
  WEB_RADIUS: 64,
  WEB_SLOW: 0.45, // speed multiplier while inside a web
  WEBS_PER_WAVE: 2,

  // Waves: quota of orbs to collect before the wave clears.
  ORBS_PER_WAVE: 8,
  ORBS_PER_WAVE_EXTRA: 2,
  WAVE_BANNER_MS: 2200,

  // Feel: shake, particles, floating text.
  SHAKE_ON_HIT: 14,
  SHAKE_DECAY: 0.88,
  PARTICLES_PER_COLLECT: 10,
  PARTICLES_PER_HIT: 26,

  // Palette: deep indigo night, warm amber pollen, magenta bats.
  COLORS: {
    bgTop: '#0b1030',
    bgBottom: '#05060f',
    star: '#cdd7ff',
    moth: '#aef3ff',
    mothCore: '#ffffff',
    orb: '#ffc857',
    orbCore: '#fff3c4',
    bat: '#ff5da2',
    batWing: '#c2185b',
    web: '#8f7bff',
    text: '#f2f5ff',
    dim: '#8a93b8',
    danger: '#ff4d6d',
    gold: '#ffd166',
  },
};

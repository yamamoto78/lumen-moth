// Lumen Moth — seeded random numbers (mulberry32).
// Gameplay runs on Math.random; screenshot staging seeds this one so a staged
// scene renders the same way every time it is opened.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick a random element with a supplied random function.
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Random number in [min, max) with a supplied random function.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

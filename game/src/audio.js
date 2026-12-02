// Lumen Moth — synthesized sound effects with WebAudio. No audio files: every
// sound is an oscillator (and a little filtered noise for the dash), so the game
// ships no assets and loads nothing over the network.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Browsers only let audio start after a user gesture; create lazily then.
  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freq, dur, type, vol, when = 0) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // Collect: a bright pluck that climbs with the combo multiplier.
  collect(combo) {
    const base = 520 * Math.pow(1.122, Math.min(combo, 8));
    this.blip(base, 0.14, 'sine', 0.16);
    this.blip(base * 1.5, 0.1, 'triangle', 0.07, 0.02);
  }

  // Dash: a short breath of filtered noise.
  dash() {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const dur = 0.18;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    const gain = ctx.createGain();
    gain.gain.value = 0.12;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
  }

  // Hit: a low thud plus a falling tone.
  hit() {
    this.blip(160, 0.28, 'sawtooth', 0.16);
    this.blip(90, 0.3, 'sine', 0.2, 0.02);
  }

  // Wave clear: a rising three-note arpeggio.
  waveClear() {
    [523, 659, 784].forEach((f, i) => this.blip(f, 0.16, 'triangle', 0.12, i * 0.09));
  }

  // Game over: a short descending line.
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.blip(f, 0.24, 'triangle', 0.12, i * 0.16));
  }

  // Near-miss dare bonus: a quick high tick.
  dare() {
    this.blip(1180, 0.07, 'square', 0.05);
  }
}

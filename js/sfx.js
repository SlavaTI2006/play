// ============================================================
// KNIGHTFALL: THE IRON KINGDOM - sfx.js
// Sound effects synthesized with the Web Audio API - no audio
// files needed. Every effect is a couple of oscillators or a
// short noise burst, styled to match the cartoon look.
// ============================================================

const SFX = {
  ctx: null,

  // The audio context may only fully run after a user gesture,
  // so every effect tries to create/resume it first.
  _ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) { /* no audio support - stay silent */ }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  },

  // One oscillator sweeping from freqStart to freqEnd.
  _tone(freqStart, freqEnd, dur, type, vol, delay = 0) {
    const ctx = this._ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, freqStart), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  // A short burst of fading white noise (splat/pop textures).
  _noise(dur, vol, delay = 0) {
    const ctx = this._ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(gain).connect(ctx.destination);
    src.start(t0);
  },

  // ------------------- the effects -------------------

  shoot() {
    this._tone(880, 220, 0.12, 'square', 0.10);
  },

  coin() {
    this._tone(988, 988, 0.07, 'square', 0.09);
    this._tone(1319, 1319, 0.24, 'square', 0.09, 0.07);
  },

  hurt() {
    this._tone(300, 90, 0.22, 'sawtooth', 0.14);
  },

  heal() {
    this._tone(523, 523, 0.09, 'sine', 0.13);
    this._tone(784, 784, 0.18, 'sine', 0.13, 0.09);
  },

  enemyDie() {
    this._noise(0.18, 0.14);
    this._tone(400, 70, 0.2, 'triangle', 0.11);
  },

  playerDie() {
    [392, 330, 262, 196].forEach((f, i) =>
      this._tone(f, f, 0.18, 'triangle', 0.13, i * 0.16));
  },

  victory() {
    [523, 659, 784, 1047].forEach((f, i) =>
      this._tone(f, f, i === 3 ? 0.5 : 0.14, 'square', 0.10, i * 0.13));
  },

  portal() {
    this._tone(220, 1200, 0.5, 'sine', 0.11);
    this._tone(330, 1800, 0.5, 'sine', 0.07, 0.05);
  },

  // ------------------- boss sounds -------------------

  slam() {
    this._noise(0.25, 0.2);
    this._tone(150, 40, 0.28, 'sine', 0.2);
  },

  bossHit() {
    this._tone(200, 120, 0.1, 'square', 0.12);
  },

  bossFire() {
    this._noise(0.18, 0.1);
    this._tone(300, 90, 0.22, 'sawtooth', 0.09);
  },

  bossLaser() {
    this._tone(1400, 300, 0.16, 'sawtooth', 0.09);
  },

  bossDie() {
    this._noise(0.6, 0.25);
    [880, 660, 440, 220].forEach((f, i) =>
      this._tone(f, f * 0.5, 0.3, 'sawtooth', 0.12, i * 0.15));
  },

  unlock() {
    this._tone(784, 784, 0.1, 'sine', 0.12);
    this._tone(1175, 1175, 0.25, 'sine', 0.12, 0.1);
  },
};

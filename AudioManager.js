/**
 * Fully procedural audio (Web Audio API) - no asset files needed.
 * Master -> (sfxBus | musicBus) -> destination.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = 1;
    this.musicVol = 0.6;
    this.sfxVol = 0.8;
    this.muted = false;
    this.musicMode = null; // 'menu' | 'game' | null
    this.step = 0;
    this.nextStepTime = 0;
    this.timer = null;
    this.intensity = 0; // 0..1, speeds up the music
  }

  /** Must be called from a user gesture at least once. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.sfxBus.connect(this.masterGain);
      this.musicBus.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.master, t, 0.02);
    this.sfxBus.gain.setTargetAtTime(this.sfxVol, t, 0.02);
    this.musicBus.gain.setTargetAtTime(this.musicVol * 0.5, t, 0.02);
  }

  setVolumes({ master, music, sfx, muted }) {
    if (master !== undefined) this.master = master;
    if (music !== undefined) this.musicVol = music;
    if (sfx !== undefined) this.sfxVol = sfx;
    if (muted !== undefined) this.muted = muted;
    this.applyVolumes();
  }

  // ---- sound effects -------------------------------------------------
  tone({ type = 'square', f0, f1 = f0, dur = 0.15, gain = 0.3, delay = 0, bus = 'sfx' }) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(bus === 'music' ? this.musicBus : this.sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur = 0.3, gain = 0.3, cutoff = 1200) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(this.sfxBus);
    src.start(t);
  }

  play(name) {
    if (!this.ctx) return;
    switch (name) {
      case 'jump': this.tone({ type: 'square', f0: 300, f1: 640, dur: 0.14, gain: 0.18 }); break;
      case 'land': this.tone({ type: 'triangle', f0: 180, f1: 70, dur: 0.1, gain: 0.25 }); break;
      case 'slide': this.noise(0.28, 0.25, 2400); this.tone({ type: 'sawtooth', f0: 220, f1: 80, dur: 0.25, gain: 0.08 }); break;
      case 'lane': this.tone({ type: 'sine', f0: 520, f1: 760, dur: 0.07, gain: 0.1 }); break;
      case 'coin':
        this.tone({ type: 'sine', f0: 988, dur: 0.07, gain: 0.22 });
        this.tone({ type: 'sine', f0: 1480, dur: 0.16, gain: 0.22, delay: 0.06 });
        break;
      case 'powerup':
        [523, 659, 784, 1047].forEach((f, i) => this.tone({ type: 'triangle', f0: f, dur: 0.14, gain: 0.22, delay: i * 0.07 }));
        break;
      case 'shield': this.tone({ type: 'sawtooth', f0: 900, f1: 120, dur: 0.35, gain: 0.2 }); this.noise(0.2, 0.2, 3000); break;
      case 'hit': this.noise(0.5, 0.5, 900); this.tone({ type: 'sawtooth', f0: 140, f1: 40, dur: 0.5, gain: 0.35 }); break;
      case 'gameover':
        [392, 311, 261, 196].forEach((f, i) => this.tone({ type: 'sawtooth', f0: f, f1: f * 0.97, dur: 0.4, gain: 0.2, delay: 0.25 + i * 0.22 }));
        break;
      case 'click': this.tone({ type: 'sine', f0: 880, f1: 1100, dur: 0.06, gain: 0.15 }); break;
      case 'countdown': this.tone({ type: 'square', f0: 660, dur: 0.1, gain: 0.15 }); break;
    }
  }

  // ---- music: tiny step sequencer with look-ahead ---------------------
  startMusic(mode) {
    if (!this.ctx) return;
    this.musicMode = mode;
    this.step = 0;
    this.nextStepTime = this.ctx.currentTime + 0.05;
    if (!this.timer) this.timer = setInterval(() => this.schedule(), 60);
  }

  stopMusic() {
    this.musicMode = null;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }

  setIntensity(v) { this.intensity = Math.max(0, Math.min(1, v)); }

  schedule() {
    if (!this.ctx || !this.musicMode) return;
    const game = this.musicMode === 'game';
    const bpm = game ? 118 + this.intensity * 38 : 84;
    const stepLen = 60 / bpm / 4; // 16th notes
    // A minor - F - C - G, one bar each
    const roots = [55, 43.65, 65.41, 49];
    const arp = [1, 1.5, 2, 3, 2, 1.5, 2, 1.5];
    while (this.nextStepTime < this.ctx.currentTime + 0.25) {
      const t = this.nextStepTime - this.ctx.currentTime;
      const bar = Math.floor(this.step / 16) % 4;
      const s = this.step % 16;
      const root = roots[bar];
      if (game) {
        if (s % 4 === 0) this.tone({ type: 'sine', f0: 120, f1: 45, dur: 0.14, gain: 0.7, delay: t, bus: 'music' }); // kick
        if (s % 2 === 0) this.tone({ type: 'sawtooth', f0: root, dur: stepLen * 1.8, gain: 0.22, delay: t, bus: 'music' }); // bass
        if (s % 8 === 4) this.tone({ type: 'square', f0: 2000, f1: 900, dur: 0.06, gain: 0.12, delay: t, bus: 'music' }); // snare-ish
        this.tone({ type: 'square', f0: root * 4 * arp[s % 8], dur: stepLen * 0.9, gain: 0.07, delay: t, bus: 'music' });
      } else {
        if (s % 8 === 0) this.tone({ type: 'sine', f0: root * 2, dur: stepLen * 7, gain: 0.3, delay: t, bus: 'music' });
        if (s % 4 === 2) this.tone({ type: 'triangle', f0: root * 8 * arp[(s >> 1) % 8], dur: stepLen * 3, gain: 0.07, delay: t, bus: 'music' });
      }
      this.nextStepTime += stepLen;
      this.step++;
    }
  }
}

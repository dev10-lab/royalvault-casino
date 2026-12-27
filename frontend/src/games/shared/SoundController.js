// Lightweight Web Audio API sound synthesizer — zero external assets, mute persisted.
const STORAGE_KEY = 'rv_sound_muted';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem(STORAGE_KEY) === 'true';
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  setMuted(val) {
    this.muted = Boolean(val);
    try {
      localStorage.setItem(STORAGE_KEY, String(this.muted));
    } catch {
      // ignore
    }
    return this.muted;
  }

  toggle() {
    return this.setMuted(!this.muted);
  }

  _tone(freq, duration = 0.08, type = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  chip() {
    this._tone(1100, 0.05, 'triangle', 0.07);
    this._tone(1650, 0.04, 'sine', 0.04, 0.02);
  }

  card() {
    this._tone(240, 0.06, 'sawtooth', 0.035);
    this._tone(480, 0.04, 'triangle', 0.03, 0.02);
  }

  spin() {
    for (let i = 0; i < 6; i += 1) {
      this._tone(320 + i * 35, 0.04, 'triangle', 0.04, i * 0.065);
    }
  }

  dice() {
    this._tone(180, 0.06, 'square', 0.035);
    this._tone(270, 0.06, 'triangle', 0.04, 0.07);
    this._tone(210, 0.08, 'triangle', 0.04, 0.15);
  }

  win() {
    this._tone(523.25, 0.14, 'triangle', 0.08, 0);
    this._tone(659.25, 0.14, 'triangle', 0.08, 0.09);
    this._tone(783.99, 0.18, 'triangle', 0.09, 0.18);
    this._tone(1046.5, 0.28, 'sine', 0.1, 0.28);
  }

  loss() {
    this._tone(240, 0.16, 'sine', 0.07, 0);
    this._tone(180, 0.25, 'sine', 0.06, 0.12);
  }
}

export const soundController = new SoundEngine();

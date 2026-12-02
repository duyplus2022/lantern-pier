/**
 * SoundEngine — 100% copyright-clean, zero-asset Web Audio API synthesizer.
 * Three independent layers with individual mute toggles:
 *   1. Ambience: gentle pier water ripples & soft dusk breeze (filtered noise + slow LFO)
 *   2. Music: warm pentatonic music-box / electric-piano notes (pure Web Audio oscillators)
 *   3. SFX: cast whoosh, bobber plop, nibble, bite chime, reel click, catch fanfare, lantern bell, camera shutter
 */

export class SoundEngine {
  constructor(initialSettings = {}) {
    this.ctx = null;
    this.ambienceEnabled = initialSettings.soundAmbience !== false;
    this.musicEnabled = initialSettings.soundMusic !== false;
    this.sfxEnabled = initialSettings.soundSfx !== false;

    this.ambienceGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    this._ambienceStarted = false;
    this._musicTimer = null;
    this._musicStep = 0;

    // Warm D-major pentatonic frequencies across 2 gentle octaves
    this._scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0];
    this._chords = [
      [146.83, 220.0, 293.66, 369.99], // Dmaj7 warmth
      [123.47, 185.0, 246.94, 329.63], // Bm7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 220.0, 293.66, 329.63], // A6sus4
    ];
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = this.ambienceEnabled ? 0.16 : 0;
      this.ambienceGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.12 : 0;
      this.musicGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.28 : 0;
      this.sfxGain.connect(this.ctx.destination);

      this._startAmbience();
      this._startMusicLoop();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setLayer(layer, enabled) {
    const on = Boolean(enabled);
    if (layer === 'ambience') {
      this.ambienceEnabled = on;
      if (this.ambienceGain && this.ctx) {
        this.ambienceGain.gain.setTargetAtTime(on ? 0.16 : 0, this.ctx.currentTime, 0.15);
      }
    } else if (layer === 'music') {
      this.musicEnabled = on;
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(on ? 0.12 : 0, this.ctx.currentTime, 0.15);
      }
    } else if (layer === 'sfx') {
      this.sfxEnabled = on;
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(on ? 0.28 : 0, this.ctx.currentTime, 0.05);
      }
    }
  }

  _startAmbience() {
    if (!this.ctx || this._ambienceStarted) return;
    this._ambienceStarted = true;

    // 4-second looping pink/brown-like gentle water buffer
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = lastOut * 2.2;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    // Slow ocean/lake lap LFO modulating filter frequency
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    source.connect(filter);
    filter.connect(this.ambienceGain);
    source.start();
    lfo.start();
  }

  _startMusicLoop() {
    if (this._musicTimer) return;
    this._musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || !this.musicEnabled) return;
      this._playMusicBeat();
    }, 1750);
  }

  _playMusicBeat() {
    const now = this.ctx.currentTime;
    const step = this._musicStep;
    this._musicStep += 1;

    // Soft warm pad chord every 4 steps
    if (step % 4 === 0) {
      const chord = this._chords[Math.floor(step / 4) % this._chords.length];
      for (const freq of chord) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.08, now + 0.9);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 6.4);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 6.5);
      }
    }

    // Gentle melody bell note ~70% of beats
    if (Math.random() < 0.72) {
      const freq = this._scale[Math.floor(Math.random() * this._scale.length)];
      const delay = Math.random() * 0.22;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.value = 1400;

      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(0.14, now + delay + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 2.4);

      osc.connect(filter);
      filter.connect(g);
      g.connect(this.musicGain);
      osc.start(now + delay);
      osc.stop(now + delay + 2.5);
    }
  }

  _tone(freq, duration, { type = 'sine', gain = 0.25, delay = 0, slideTo = null } = {}) {
    if (!this.ctx || !this.sfxEnabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  playCast(isSweet = false) {
    this._tone(240, 0.24, { type: 'sine', gain: 0.22, slideTo: 540 });
    if (isSweet) {
      this._tone(659.25, 0.35, { type: 'triangle', gain: 0.2, delay: 0.12 });
      this._tone(880.0, 0.4, { type: 'triangle', gain: 0.18, delay: 0.22 });
    }
  }

  playPlop() {
    this._tone(360, 0.14, { type: 'sine', gain: 0.26, slideTo: 165 });
    this._tone(520, 0.1, { type: 'sine', gain: 0.14, delay: 0.05, slideTo: 290 });
  }

  playNibble() {
    this._tone(440, 0.09, { type: 'sine', gain: 0.16, slideTo: 320 });
  }

  playBite(isRare = false) {
    this._tone(587.33, 0.22, { type: 'triangle', gain: 0.32 });
    this._tone(880.0, 0.32, { type: 'triangle', gain: 0.28, delay: 0.08 });
    if (isRare) {
      this._tone(1174.66, 0.45, { type: 'sine', gain: 0.26, delay: 0.16 });
    }
  }

  playReelTick() {
    this._tone(310 + Math.random() * 50, 0.045, { type: 'triangle', gain: 0.09 });
  }

  playCatch(rarity = 'common') {
    const notesByRarity = {
      common: [440, 587.33],
      uncommon: [440, 554.37, 659.25],
      rare: [440, 587.33, 739.99, 880],
      legendary: [440, 587.33, 739.99, 880, 1174.66],
    };
    const notes = notesByRarity[rarity] || notesByRarity.common;
    notes.forEach((n, idx) => {
      this._tone(n, 0.48, { type: 'triangle', gain: 0.22, delay: idx * 0.09 });
    });
  }

  playLanternHang() {
    this._tone(587.33, 0.9, { type: 'sine', gain: 0.22 });
    this._tone(880.0, 1.0, { type: 'triangle', gain: 0.18, delay: 0.12 });
    this._tone(1174.66, 1.2, { type: 'sine', gain: 0.16, delay: 0.24 });
  }

  playCoin() {
    this._tone(987.77, 0.16, { type: 'sine', gain: 0.18 });
    this._tone(1318.51, 0.24, { type: 'sine', gain: 0.18, delay: 0.07 });
  }

  playShutter() {
    this._tone(1200, 0.04, { type: 'square', gain: 0.1 });
    this._tone(700, 0.06, { type: 'triangle', gain: 0.14, delay: 0.045 });
  }

  playSoftMiss() {
    this._tone(310, 0.22, { type: 'sine', gain: 0.15, slideTo: 210 });
  }
}

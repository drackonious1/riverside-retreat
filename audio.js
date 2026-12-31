// Gentle generated ambience: warm pad chords, soft wind, river, birds and night crickets.
// No audio files are needed. Everything is built with the Web Audio API.
import { CONFIG } from './config.js';

export class Ambience {
  constructor() {
    this.ctx = null;
    this.started = false;
    this.volume = CONFIG.start.volume;
    this.timeOfDayMood = 0.2; // 0 = day, 1 = night
    this.nextChord = 0;
    this.chordIndex = 0;
    this.nextBird = 0;
    this.nextCricket = 0;
    this._timer = null;
  }

  // Must be called from a user gesture (click / key press).
  start() {
    if (this.started) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.started = true;
    const ctx = this.ctx;

    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(ctx.destination);

    // ---- Pad bus ----
    this.padGain = ctx.createGain();
    this.padGain.gain.value = 0;
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 900;
    padFilter.Q.value = 0.4;
    this.padGain.connect(padFilter).connect(this.master);

    // ---- Continuous noise sources: wind + river ----
    this.noiseBuffer = this._makeNoise(4);
    this.wind = this._noiseLayer('lowpass', 420, CONFIG.audio.windVolume, 0.7);
    this.river = this._noiseLayer('bandpass', 1100, CONFIG.audio.waterVolume, 0.55);
    this.cricketBus = ctx.createGain();
    this.cricketBus.gain.value = 0;
    this.cricketBus.connect(this.master);

    this._slowLfo(this.wind.gain.gain, 0.12, 0.25, 0.02);
    this._slowLfo(this.river.gain.gain, 0.22, 0.3, 0.02);
    this._slowLfo(padFilter.frequency, 0.07, 0.35, 500);
  }

  _makeNoise(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;        // brown-ish noise for softness
      d[i] = last * 3.2 + white * 0.05;
    }
    return buf;
  }

  _noiseLayer(type, freq, vol, q) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    return { src, filter, gain };
  }

  _slowLfo(param, rate, depth, offset) {
    const ctx = this.ctx;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rate;
    const lg = ctx.createGain();
    lg.gain.value = param.value * depth;
    lfo.connect(lg).connect(param);
    lfo.start();
  }

  setVolume(v) {
    this.volume = v;
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
  }

  // mood: 0 day (birds), 1 night (crickets). Called each frame with a smoothed value.
  setMood(mood) { this.timeOfDayMood = mood; }

  update(now) {
    if (!this.started || !this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const ctx = this.ctx;
    if (now >= this.nextChord) {
      this._playChord(CONFIG.audio.chordProgression[this.chordIndex % CONFIG.audio.chordProgression.length]);
      this.chordIndex++;
      this.nextChord = now + CONFIG.audio.chordSeconds;
    }
    // Night crickets fade in, birds fade out.
    this.cricketBus.gain.setTargetAtTime(CONFIG.audio.cricketVolume * 4.5 * this.timeOfDayMood, ctx.currentTime, 1.2);
    if (now >= this.nextBird) {
      if (this.timeOfDayMood < 0.6 && Math.random() < 0.8) this._chirp();
      this.nextBird = now + 1.4 + Math.random() * 3.6;
    }
    if (now >= this.nextCricket) {
      if (this.timeOfDayMood > 0.35) this._cricket();
      this.nextCricket = now + 0.35 + Math.random() * 0.7;
    }
  }

  _playChord(freqs) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const dur = CONFIG.audio.chordSeconds;
    this.padGain.gain.cancelScheduledValues(t);
    this.padGain.gain.setValueAtTime(this.padGain.gain.value, t);
    this.padGain.gain.linearRampToValueAtTime(CONFIG.audio.padVolume, t + 2.2);
    this.padGain.gain.setValueAtTime(CONFIG.audio.padVolume, t + dur - 2.4);
    this.padGain.gain.linearRampToValueAtTime(0.0001, t + dur - 0.05);
    freqs.forEach((f, i) => {
      for (const det of [-4, 4]) {
        const o = ctx.createOscillator();
        o.type = i === 0 ? 'sine' : 'triangle';
        o.frequency.value = f;
        o.detune.value = det + (Math.random() * 6 - 3);
        const g = ctx.createGain();
        g.gain.value = i === 0 ? 0.4 : 0.16;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(i === 0 ? 0.4 : 0.16, t + 2.4 + i * 0.25);
        g.gain.setValueAtTime(i === 0 ? 0.4 : 0.16, t + dur - 2.2);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(this.padGain);
        o.start(t); o.stop(t + dur + 0.1);
      }
    });
  }

  _chirp() {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const notes = 1 + Math.floor(Math.random() * 3);
    const base = 2200 + Math.random() * 1600;
    for (let n = 0; n < notes; n++) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      const g = ctx.createGain();
      const st = t + n * (0.11 + Math.random() * 0.05);
      const f0 = base * (0.9 + Math.random() * 0.25);
      o.frequency.setValueAtTime(f0, st);
      o.frequency.exponentialRampToValueAtTime(f0 * (1.25 + Math.random() * 0.3), st + 0.07);
      o.frequency.exponentialRampToValueAtTime(f0 * 0.95, st + 0.13);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(CONFIG.audio.birdVolume * (0.6 + Math.random() * 0.5), st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.16);
      o.connect(g).connect(this.master);
      o.start(st); o.stop(st + 0.2);
    }
  }

  _cricket() {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const base = 4300 + Math.random() * 500;
    const pulses = 4 + Math.floor(Math.random() * 4);
    for (let p = 0; p < pulses; p++) {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = base;
      const g = ctx.createGain();
      const st = t + p * 0.055;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.25, st + 0.008);
      g.gain.linearRampToValueAtTime(0.0001, st + 0.035);
      o.connect(g).connect(this.cricketBus);
      o.start(st); o.stop(st + 0.05);
    }
  }
}

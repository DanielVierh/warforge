'use strict';
/* Synthetisierte Sound-Effekte und Hintergrundmusik (Web Audio) */

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.s = { sfx: true, music: true, sfxVol: 0.7, musicVol: 0.5 };
    this.last = {};
    this.voices = 0;
    this.listener = { x: 0, y: 0, range: 1200 };
    this.intensity = 0;
    this.step = 0; this.nextT = 0; this.timer = null; this.engineLevel = 0;
    this.song = 0;
    this.songCount = 3;
  }

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor();
    this.master.connect(comp); comp.connect(c.destination);
    this.sfxG = c.createGain(); this.sfxG.connect(this.master);
    this.musG = c.createGain(); this.musG.connect(this.master);
    const len = c.sampleRate * 2;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // Motorengeräusch (Dauerrauschen, wird per Pegel gesteuert)
    this.engSrc = c.createBufferSource(); this.engSrc.buffer = this.noiseBuf; this.engSrc.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140;
    this.engG = c.createGain(); this.engG.gain.value = 0;
    this.engSrc.connect(lp); lp.connect(this.engG); this.engG.connect(this.sfxG);
    this.engSrc.start();
    this.apply();
    this.startMusic();
  }

  setSettings(s) { Object.assign(this.s, s); this.apply(); }
  apply() {
    if (!this.ctx) return;
    this.sfxG.gain.value = this.s.sfx ? this.s.sfxVol : 0;
    this.musG.gain.value = this.s.music ? this.s.musicVol * 0.55 : 0;
  }

  noise(dur, type, f0, f1, gain, q, delay) {
    const c = this.ctx, t = c.currentTime + (delay || 0);
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    src.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q || 0.7;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.out || this.sfxG);
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }

  tone(type, f0, f1, dur, gain, delay) {
    const c = this.ctx, t = c.currentTime + (delay || 0);
    const o = c.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.out || this.sfxG);
    o.start(t); o.stop(t + dur + 0.05);
  }

  play(name, x, y, vol) {
    if (!this.ctx || !this.s.sfx) return;
    const c = this.ctx;
    const gap = { rifle: 0.07, mg: 0.09, rocket: 0.1, cannon: 0.1, cannon_heavy: 0.15, art: 0.2, sniper: 0.2, explode: 0.08, explode_big: 0.15, hit_big: 0.08, die: 0.1, coin: 0.12, alarm: 3 }[name] || 0.03;
    if (c.currentTime - (this.last[name] || 0) < gap) return;
    if (this.voices > 28) return;
    let v = vol == null ? 1 : vol;
    this.out = this.sfxG;
    if (x != null) {
      const d = dist(x, y, this.listener.x, this.listener.y);
      const f = 1 - d / this.listener.range;
      if (f <= 0.02) return;
      v *= f * f * 1.2;
      if (v > 1) v = 1;
      const pan = c.createStereoPanner ? c.createStereoPanner() : null;
      const g = c.createGain(); g.gain.value = v;
      if (pan) { pan.pan.value = clamp((x - this.listener.x) / (this.listener.range * 0.6), -0.9, 0.9); g.connect(pan); pan.connect(this.sfxG); }
      else g.connect(this.sfxG);
      this.out = g;
    } else if (v !== 1) {
      const g = c.createGain(); g.gain.value = v; g.connect(this.sfxG); this.out = g;
    }
    this.last[name] = c.currentTime;
    this.voices++;
    setTimeout(() => { this.voices--; }, 250);
    const fn = this['s_' + name];
    if (fn) fn.call(this);
    this.out = null;
  }

  s_rifle() { this.noise(0.08, 'highpass', 1800, 900, 0.3, 0.8); this.tone('square', 260, 70, 0.05, 0.08); }
  s_mg() { this.noise(0.05, 'bandpass', 2000, 1500, 0.25, 1); }
  s_rocket() { this.noise(0.5, 'bandpass', 500, 2400, 0.3, 0.8); this.tone('sawtooth', 200, 90, 0.3, 0.08); }
  s_sniper() { this.noise(0.18, 'highpass', 2400, 600, 0.5, 0.7); this.tone('sawtooth', 1200, 90, 0.22, 0.12); }
  s_cannon() { this.noise(0.3, 'lowpass', 1200, 120, 0.7, 0.8); this.tone('sine', 140, 40, 0.3, 0.6); }
  s_cannon_heavy() { this.noise(0.45, 'lowpass', 1000, 80, 0.9, 0.8); this.tone('sine', 110, 30, 0.45, 0.8); }
  s_art() { this.noise(0.6, 'lowpass', 700, 60, 0.9, 0.8); this.tone('sine', 90, 28, 0.55, 0.9); }
  s_explode() { this.noise(0.7, 'lowpass', 1400, 70, 1.0, 0.7); this.tone('sine', 80, 25, 0.5, 0.7); }
  s_explode_big() { this.noise(1.2, 'lowpass', 1500, 50, 1.2, 0.7); this.tone('sine', 70, 20, 0.9, 1.0); this.noise(0.4, 'bandpass', 400, 100, 0.5, 1, 0.08); }
  s_hit_big() { this.noise(0.18, 'lowpass', 1800, 300, 0.5, 0.8); }
  s_die() { this.tone('triangle', 330, 110, 0.18, 0.15); this.noise(0.1, 'bandpass', 800, 400, 0.12, 1); }
  s_build() { for (let i = 0; i < 3; i++) { this.tone('square', 900, 420, 0.06, 0.12, i * 0.13); this.noise(0.05, 'highpass', 3000, 2000, 0.15, 1, i * 0.13); } }
  s_sell() { this.tone('sine', 1100, 500, 0.25, 0.2); }
  s_coin() { this.tone('sine', 1300, 1800, 0.07, 0.12); }
  s_ready() { this.tone('triangle', 523, 523, 0.14, 0.25); this.tone('triangle', 784, 784, 0.25, 0.25, 0.13); }
  s_unit_ready() { this.tone('triangle', 660, 880, 0.1, 0.18); }
  s_tech_done() { [523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, f, 0.2, 0.22, i * 0.1)); }
  s_alarm() { for (let i = 0; i < 4; i++) this.tone('square', i % 2 ? 660 : 880, i % 2 ? 660 : 880, 0.16, 0.16, i * 0.2); }
  s_ui_click() { this.tone('sine', 700, 900, 0.05, 0.18); }
  s_ui_ok() { this.tone('sine', 520, 820, 0.09, 0.2); }
  s_ui_err() { this.tone('square', 200, 150, 0.14, 0.14); }
  s_victory() { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, f, 0.35, 0.3, i * 0.15)); }
  s_defeat() { [392, 330, 262, 196].forEach((f, i) => this.tone('sawtooth', f, f * 0.95, 0.5, 0.2, i * 0.25)); }

  /* Motorengeräusch: level 0..1 */
  setEngine(level) {
    if (!this.ctx) return;
    this.engineLevel += (level - this.engineLevel) * 0.1;
    this.engG.gain.value = this.s.sfx ? this.engineLevel * 0.35 : 0;
  }

  /* ---------- Musik ---------- */
  startMusic() {
    if (this.timer) return;
    this.nextT = this.ctx.currentTime + 0.1; this.step = 0;
    this.timer = setInterval(() => this.schedule(), 40);
  }

  schedule() {
    const c = this.ctx;
    if (!c || !this.s.music || c.state !== 'running' || document.hidden) { if (c) this.nextT = Math.max(this.nextT, c.currentTime); return; }
    const spb = 60 / 100 / 4;
    while (this.nextT < c.currentTime + 0.25) {
      this.musicStep(this.step, this.nextT);
      this.nextT += spb;
      this.advanceMusicStep();
    }
  }

  advanceMusicStep() {
    this.step++;
    if (this.step >= 128) {
      this.step = 0;
      this.song = (this.song + 1) % this.songCount;
    }
  }

  mTone(type, f, t, dur, gain, cutoff) {
    const c = this.ctx;
    const o = c.createOscillator(); o.type = type; o.frequency.value = f;
    const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cutoff || 1500;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(this.musG);
    o.start(t); o.stop(t + dur + 0.05);
  }

  mNoise(t, dur, type, f, gain) {
    const c = this.ctx;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(this.musG);
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }

  musicStep(step, t) {
    if (this.song === 1) return this.musicStepIronMarch(step, t);
    if (this.song === 2) return this.musicStepSteelConvoy(step, t);
    return this.musicStepFrontline(step, t);
  }

  musicStepFrontline(step, t) {
    const bar = Math.floor(step / 16) % 8, s16 = step % 16;
    const roots = [110, 110, 87.31, 87.31, 130.81, 130.81, 98, 98];
    const root = roots[bar];
    const I = this.intensity;
    // Bass: Achtelnoten, im Kampf treibender
    if (s16 % 2 === 0) this.mTone('sawtooth', root * (s16 === 6 || s16 === 14 ? 1.5 : 1), t, 0.2, 0.2, 380);
    if (I > 0.35 && s16 % 2 === 1) this.mTone('sawtooth', root, t, 0.1, 0.12, 300);
    // Pad
    if (s16 === 0) {
      const minor = bar < 2 || bar >= 6 ? 1.1892 : 1.2599;
      [2, 2 * minor, 3].forEach(m => this.mTone('triangle', root * m, t, 1.5, 0.07, 900));
    }
    // Schlagzeug
    if (s16 === 0 || s16 === 8) { this.mTone('sine', 110, t, 0.18, 0.5, 400); }
    if (I > 0.3 && (s16 === 6 || s16 === 14)) this.mTone('sine', 100, t, 0.15, 0.4, 400);
    if (s16 === 4 || s16 === 12) this.mNoise(t, 0.14, 'bandpass', 1800, 0.35);
    if ((bar % 4 === 3) && s16 >= 12) this.mNoise(t, 0.06, 'bandpass', 2200, 0.25);
    if (I > 0.2 && s16 % 2 === 0) this.mNoise(t, 0.03, 'highpass', 7000, 0.12);
    // Marschtrommel-Motiv
    if ((s16 === 2 || s16 === 3 || s16 === 10 || s16 === 11) && I > 0.1) this.mNoise(t, 0.05, 'bandpass', 1500, 0.18);
    // Fanfaren-Melodie (jede zweite Phrase)
    if (bar >= 4) {
      const mel = { 4: [[0, 12, 4], [6, 14, 2], [8, 12, 4], [12, 10, 4]], 5: [[0, 8, 6], [8, 10, 4], [12, 12, 4]], 6: [[0, 14, 4], [6, 12, 2], [8, 10, 4], [12, 7, 4]], 7: [[0, 5, 8], [8, 7, 8]] }[bar] || [];
      for (const m of mel) if (m[0] === s16) {
        const f = 110 * Math.pow(2, (m[1] + (I > 0.5 ? 0 : -12)) / 12);
        this.mTone('sawtooth', f, t, m[2] * 0.15, 0.1 + I * 0.05, 1800);
        this.mTone('square', f * 2, t, m[2] * 0.12, 0.03, 2200);
      }
    }
  }

  musicStepIronMarch(step, t) {
    const bar = Math.floor(step / 16) % 8, s16 = step % 16;
    const roots = [98, 98, 82.41, 82.41, 110, 110, 92.5, 92.5];
    const root = roots[bar];
    const I = this.intensity;
    if (s16 % 2 === 0) this.mTone('square', root, t, 0.16, 0.2, 480);
    if (s16 === 7 || s16 === 15) this.mTone('sawtooth', root * 2, t, 0.08, 0.11, 1400);
    if (s16 === 0) {
      const chord = [1, 1.2599, 1.4983];
      for (const mul of chord) this.mTone('triangle', root * mul, t, 1.2, 0.06, 1100);
    }
    if (s16 === 0 || s16 === 8) this.mTone('sine', 95, t, 0.2, 0.52, 420);
    if (s16 === 4 || s16 === 12) this.mNoise(t, 0.14, 'bandpass', 1700, 0.38);
    if (s16 % 2 === 1) this.mNoise(t, 0.045, 'bandpass', 1450, 0.2 + I * 0.05);
    if (I > 0.25 && s16 % 4 === 2) this.mNoise(t, 0.05, 'highpass', 6500, 0.14);
    if (bar >= 4) {
      const lead = { 4: [[0, 7, 4], [4, 10, 4], [8, 12, 4], [12, 10, 4]], 5: [[0, 7, 6], [8, 5, 4], [12, 7, 4]], 6: [[0, 10, 4], [4, 12, 4], [8, 14, 4], [12, 12, 4]], 7: [[0, 10, 8], [8, 7, 8]] }[bar] || [];
      for (const n of lead) if (n[0] === s16) {
        const f = root * Math.pow(2, n[1] / 12);
        this.mTone('sawtooth', f, t, n[2] * 0.14, 0.12 + I * 0.04, 2100);
      }
    }
  }

  musicStepSteelConvoy(step, t) {
    const bar = Math.floor(step / 16) % 8, s16 = step % 16;
    const roots = [92.5, 92.5, 87.31, 87.31, 98, 98, 82.41, 82.41];
    const root = roots[bar];
    const I = this.intensity;
    if (s16 % 4 === 0) this.mTone('sawtooth', root, t, 0.24, 0.23, 420);
    if (s16 % 4 === 2) this.mTone('square', root * 2, t, 0.11, 0.1, 1200);
    if (s16 === 0 || s16 === 8) this.mTone('sine', 85, t, 0.22, 0.54, 360);
    if (s16 === 4 || s16 === 12) this.mNoise(t, 0.14, 'bandpass', 1850, 0.34);
    if (s16 % 2 === 1) this.mNoise(t, 0.04, 'highpass', 7600, 0.1 + I * 0.06);
    if (s16 === 0 || s16 === 8) {
      const fifth = 1.4983;
      this.mTone('triangle', root * 2, t, 0.9, 0.06, 1000);
      this.mTone('triangle', root * 2 * fifth, t, 0.9, 0.05, 1000);
    }
    if (bar >= 4) {
      const riff = { 4: [[0, 0, 2], [2, 3, 2], [4, 5, 4], [10, 3, 2], [12, 0, 4]], 5: [[0, -2, 4], [6, 0, 2], [8, 3, 2], [10, 5, 2], [12, 3, 4]], 6: [[0, 0, 2], [2, 3, 2], [4, 7, 4], [10, 5, 2], [12, 3, 4]], 7: [[0, -2, 6], [8, 0, 8]] }[bar] || [];
      for (const n of riff) if (n[0] === s16) {
        const f = root * Math.pow(2, n[1] / 12);
        this.mTone('sawtooth', f * 2, t, n[2] * 0.12, 0.1 + I * 0.05, 1900);
      }
    }
  }
}

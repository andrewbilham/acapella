// Acapella flutter detector.
// The Acapella's valve opens and shuts roughly 8-25 times a second while you breathe out,
// so the sound's loudness pulses at that rate. We band-pass the audio, take its loudness
// envelope at 400 Hz, and look for a strong, regular pulse in that envelope.
// It also cuts the audio into "sound events" (anything clearly louder than the room) and
// describes each one, so the game can recognise a huff or a cough.
class FlutterDetector {
  constructor(sampleRate, opts = {}) {
    this.sr = sampleRate;
    this.envRate = 400;
    this.block = Math.round(sampleRate / this.envRate);
    this.blockAcc = 0; this.blockHi = 0; this.blockN = 0;
    this.envLen = 256;                       // 0.64 s of envelope
    this.env = new Float32Array(this.envLen); this.envPos = 0; this.envFilled = 0;
    this.hop = 20;                           // analyse every 50 ms
    this.sinceHop = 0;
    this.hp = FlutterDetector.biquad('hp', 300, sampleRate);
    this.lp = FlutterDetector.biquad('lp', 3000, sampleRate);
    this.hp2 = FlutterDetector.biquad('hp', 2500, sampleRate);   // "hiss" band for huffs
    this.hann = new Float32Array(this.envLen);
    for (let i = 0; i < this.envLen; i++) this.hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (this.envLen - 1));
    this.freqs = []; for (let f = 3; f <= 45; f += 0.5) this.freqs.push(f);
    this.cos = this.freqs.map(f => { const a = new Float32Array(this.envLen); for (let i = 0; i < this.envLen; i++) a[i] = Math.cos(2 * Math.PI * f * i / this.envRate); return a; });
    this.sin = this.freqs.map(f => { const a = new Float32Array(this.envLen); for (let i = 0; i < this.envLen; i++) a[i] = Math.sin(2 * Math.PI * f * i / this.envRate); return a; });
    this.floor = null;
    this.profile = opts.profile || null;
    this.setSensitivity(opts.sensitivity ?? 5);
    this.active = false; this.activeSince = 0; this.lastActive = -1; this.loudSince = null;
    this.t = 0;                              // seconds of audio processed
    this.onFrame = opts.onFrame || null;     // ({t, score, rate, level, floor, active, held}) every 50 ms
    this.onBreath = opts.onBreath || null;   // ({start, end, duration})
    this.onStart = opts.onStart || null;
    this.onSound = opts.onSound || null;     // ({start, duration, peakRatio, rise, hiss, flutter})
    this.fast = 0; this.ev = null;
  }
  // A taught profile: { rateLo, rateHi, scoreOn, levelRatio }
  setProfile(p) { this.profile = p || null; this.setSensitivity(this.sens); }
  // sensitivity 1 (strict) .. 10 (easy); 5 = as taught / default
  setSensitivity(s) {
    this.sens = s;
    const base = this.profile || { rateLo: 7, rateHi: 25, scoreOn: 4.7, levelRatio: 1.9 };
    const k = 1 + (5 - s) * 0.07;            // 1: x1.28 stricter, 10: x0.65 easier
    this.rateLo = base.rateLo; this.rateHi = base.rateHi;
    this.scoreOn = Math.max(2.6, base.scoreOn * k);
    this.scoreOff = this.scoreOn - 1.4;
    this.levelRatio = Math.max(1.25, base.levelRatio * k);
  }
  static biquad(type, f0, fs) {
    const w = 2 * Math.PI * f0 / fs, c = Math.cos(w), al = Math.sin(w) / (2 * Math.SQRT1_2);
    let b0, b1, b2; const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; }
    else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
    return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
  }
  static run(q, x) {
    const y = q.b0 * x + q.b1 * q.x1 + q.b2 * q.x2 - q.a1 * q.y1 - q.a2 * q.y2;
    q.x2 = q.x1; q.x1 = x; q.y2 = q.y1; q.y1 = y; return y;
  }
  process(samples) {
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const y = FlutterDetector.run(this.lp, FlutterDetector.run(this.hp, s));
      const h = FlutterDetector.run(this.hp2, s);
      this.blockAcc += y * y; this.blockHi += h * h; this.blockN++;
      if (this.blockN >= this.block) {
        const e = Math.sqrt(this.blockAcc / this.blockN), eh = Math.sqrt(this.blockHi / this.blockN);
        this.blockAcc = 0; this.blockHi = 0; this.blockN = 0;
        this.env[this.envPos] = e; this.envPos = (this.envPos + 1) % this.envLen;
        if (this.envFilled < this.envLen) this.envFilled++;
        this.t += 1 / this.envRate;
        this.events(e, eh);
        if (++this.sinceHop >= this.hop) { this.sinceHop = 0; if (this.envFilled === this.envLen) this.analyse(); }
      }
    }
  }
  // Cut the sound into events: start when clearly above the room, end after 150 ms back near it.
  events(e, eh) {
    this.fast += (e - this.fast) * 0.25;     // ~10 ms smoothing
    if (!this.floor) return;
    const r = this.fast / this.floor;
    const ev = this.ev;
    if (!ev) {
      if (r > 3 && this.fast > 1e-4) this.ev = { start: this.t, peak: r, peakT: this.t, quietFor: 0, e2: 0, h2: 0, flutter: this.active, lastLoud: this.t };
      return;
    }
    ev.e2 += e * e; ev.h2 += eh * eh;
    if (this.active) ev.flutter = true;
    if (r > ev.peak) { ev.peak = r; ev.peakT = this.t; }
    if (r > 1.8) { ev.quietFor = 0; ev.lastLoud = this.t; }
    else if ((ev.quietFor += 1 / this.envRate) >= 0.15) {
      this.ev = null;
      const out = { start: ev.start, duration: ev.lastLoud - ev.start, peakRatio: ev.peak, rise: ev.peakT - ev.start,
        hiss: Math.sqrt(ev.h2 / (ev.e2 + 1e-12)), flutter: ev.flutter || this.active };
      this.onSound && this.onSound(out);
    }
    if (ev && this.t - ev.start > 6) this.ev = null;   // something continuous, not an event
  }
  analyse() {
    const n = this.envLen, x = new Float32Array(n);
    let mean = 0;
    for (let i = 0; i < n; i++) { x[i] = this.env[(this.envPos + i) % n]; mean += x[i]; }
    mean /= n;
    let recent = 0; for (let i = n - 120; i < n; i++) recent += x[i]; recent /= 120; // last 0.3 s
    for (let i = 0; i < n; i++) x[i] = (x[i] - mean) * this.hann[i];
    let sum = 0, peak = 0, peakF = 0, slow = 0;
    const mags = new Float32Array(this.freqs.length);
    for (let k = 0; k < this.freqs.length; k++) {
      let re = 0, im = 0; const c = this.cos[k], s = this.sin[k];
      for (let i = 0; i < n; i++) { re += x[i] * c[i]; im += x[i] * s[i]; }
      const m = Math.sqrt(re * re + im * im); sum += m; mags[k] = m;
      const f = this.freqs[k];
      if (f >= this.rateLo && f <= this.rateHi && m > peak) { peak = m; peakF = f; }
    }
    // A slower beat underneath (like syllables in speech, 3-6 a second) means the pulse we found
    // is just its echo. The Acapella's pulse is smooth and is the strongest rhythm there is.
    for (let k = 0; k < this.freqs.length; k++) {
      const f = this.freqs[k];
      if (f >= 3 && f < Math.min(this.rateLo, peakF - 1.5) ) slow = Math.max(slow, mags[k]);
    }
    const half = peakF / 2 >= 3 ? mags[Math.round((peakF / 2 - 3) / 0.5)] : 0;
    this.slowRatio = Math.max(slow, half) / (peak + 1e-12);
    let score = peak / (sum / this.freqs.length + 1e-12);
    if (this.slowRatio > 0.75) score *= Math.max(0, 1 - (this.slowRatio - 0.75) * 2);
    const level = recent;
    if (this.floor === null) this.floor = level;
    if (!this.active && !this.ev) {
      if (level < this.floor) this.floor += (level - this.floor) * 0.3;
      else this.floor += (level - this.floor) * 0.01;
    }
    const loudEnough = level > this.floor * this.levelRatio && level > 2e-4;
    if (loudEnough && this.loudSince === null) this.loudSince = this.t;
    if (!loudEnough) this.loudSince = null;
    const flutter = this.active ? score > this.scoreOff : score > this.scoreOn;
    const on = loudEnough && flutter;
    if (on) {
      if (!this.active) { this.active = true; this.activeSince = Math.max(this.t - 0.6, this.loudSince ?? this.t); this.onStart && this.onStart({ t: this.t }); }
      this.lastActive = this.t;
    } else if (this.active && this.t - this.lastActive > 0.2) {
      this.active = false;
      const d = this.lastActive - this.activeSince + 0.05;
      this.onBreath && this.onBreath({ start: this.activeSince, end: this.lastActive, duration: d });
    }
    this.onFrame && this.onFrame({ t: this.t, score, rate: peakF, level, floor: this.floor, active: this.active,
      held: this.active ? this.t - this.activeSince : 0 });
  }
}

// Decide whether a sound event is a huff or a cough.
// Without teaching: must be much louder than the room, start suddenly, last a sensible time,
// and must not be an Acapella breath. With teaching: must also resemble the taught huff/cough.
FlutterDetector.matchesBlast = function (ev, kind, taught) {
  if (ev.flutter) return { ok: false, why: 'rattle' };
  const minDur = kind === 'huff' ? 0.25 : 0.12, maxDur = kind === 'huff' ? 2.5 : 1.5;
  if (ev.duration < minDur) return { ok: false, why: 'short' };
  if (ev.duration > maxDur) return { ok: false, why: 'long' };
  if (ev.rise > 0.4) return { ok: false, why: 'slow' };
  if (taught) {
    if (ev.peakRatio < taught.peakRatio * 0.4) return { ok: false, why: 'quiet' };
    if (ev.duration < taught.duration * 0.35 || ev.duration > taught.duration * 2.8 + 0.2) return { ok: false, why: 'length' };
    if (ev.hiss < taught.hiss * 0.45) return { ok: false, why: 'tone' };
    return { ok: true };
  }
  if (ev.peakRatio < 12) return { ok: false, why: 'quiet' };
  if (ev.hiss < 0.35) return { ok: false, why: 'tone' };   // voices and bangs lack the airy hiss of a huff
  return { ok: true };
};

// Build a profile from the teach-mode recordings.
// breaths: [{score75, rate, levelRatio, duration}], huff/cough: sound events.
FlutterDetector.makeProfile = function (breaths, huff, cough) {
  const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const rate = med(breaths.map(b => b.rate));
  return {
    rate,
    rateLo: clamp(Math.min(rate * 0.65, rate - 3), 4, 30),
    rateHi: clamp(Math.max(rate * 1.45, rate + 4), 8, 40),
    scoreOn: clamp(Math.min(...breaths.map(b => b.score75)) * 0.7, 3.6, 6.0),
    levelRatio: clamp(Math.min(...breaths.map(b => b.levelRatio)) * 0.45, 1.4, 3.0),
    breathLen: med(breaths.map(b => b.duration)),
    huff: huff ? { peakRatio: huff.peakRatio, duration: huff.duration, hiss: huff.hiss } : null,
    cough: cough ? { peakRatio: cough.peakRatio, duration: cough.duration, hiss: cough.hiss } : null,
    when: Date.now()
  };
};
if (typeof module !== 'undefined') module.exports = FlutterDetector;

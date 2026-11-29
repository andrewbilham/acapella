// Checks the listening code with made-up sounds. Run with:  node tests/detector.test.js
// No libraries needed. Every sound is generated here, so no recordings live in the repo.
const FlutterDetector = require('../js/detector.js');

const SR = 48000;
let seed = 1;
const rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());

// Build a signal of `secs` seconds: quiet room noise plus fn(t) for each sample.
function signal(secs, fn) {
  const x = new Float32Array(Math.round(secs * SR));
  for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = 0.002 * gauss() + fn(t); }
  return x;
}
const env = (t, a, len, decay) => t < 0 ? 0 : t < a ? t / a : t < len ? 1 : Math.exp(-(t - len) / decay);
const harmonics = (t, f0) => { let v = 0; for (let k = 1; k < 12; k++) v += Math.sin(2 * Math.PI * f0 * k * t) / k; return v; };

function run(x, opts = {}) {
  const out = { breaths: [], sounds: [] };
  const d = new FlutterDetector(SR, { sensitivity: 5, ...opts,
    onBreath: b => out.breaths.push(b), onSound: e => out.sounds.push(e) });
  for (let i = 0; i < x.length; i += 2048) d.process(x.subarray(i, i + 2048));
  return out;
}

let failed = 0;
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`);
  if (!ok) failed++;
}

// --- Breaths ---
// Acapella-like: breathy noise whose loudness pulses 13 times a second, for 1.5 s.
const flutter = (t, at) => (t > at && t < at + 1.5) ? 0.02 * gauss() * (0.55 + 0.45 * Math.sin(2 * Math.PI * 13 * t)) : 0;
let r = run(signal(10, t => flutter(t, 2) + flutter(t, 6)));
check('two Acapella breaths are counted', r.breaths.length === 2, `${r.breaths.length} breaths, ${r.breaths.map(b => b.duration.toFixed(2) + 's').join(', ')}`);
check('breath length is about right', r.breaths.every(b => b.duration > 1.0 && b.duration < 2.0));

r = run(signal(6, t => (t > 2 && t < 4) ? 0.02 * gauss() : 0));
check('plain blowing (no rattle) is not counted', r.breaths.length === 0);
r = run(signal(6, t => (t > 2 && t < 4) ? 0.02 * Math.sin(2 * Math.PI * 600 * t) : 0));
check('a steady hum is not counted', r.breaths.length === 0);
r = run(signal(6, t => (t > 1 && t < 5) ? 0.03 * harmonics(t, 160) * Math.max(0, Math.sin(2 * Math.PI * 3.5 * t)) : 0));
check('talking is not counted', r.breaths.length === 0);

// --- Huff and cough (untaught: the strict default rules) ---
const blast = (name, fn) => {
  const evs = run(signal(4, t => fn(t - 1.5))).sounds;
  const ev = evs.reduce((a, b) => (!a || b.peakRatio > a.peakRatio ? b : a), null);
  return { name, ev, huff: !!ev && FlutterDetector.matchesBlast(ev, 'huff').ok, cough: !!ev && FlutterDetector.matchesBlast(ev, 'cough').ok };
};
const huff = blast('huff', t => 0.08 * gauss() * env(t, 0.03, 0.28, 0.15));
const cough = blast('cough', t => 0.12 * (0.7 * gauss() + 0.15 * harmonics(t, 180)) * env(t, 0.01, 0.09, 0.07));
const clap = blast('clap', t => 0.2 * gauss() * env(t, 0.002, 0.007, 0.01));
const bang = blast('door bang', t => (t > 0 && t < 0.3) ? 0.3 * Math.sin(2 * Math.PI * 90 * t) * env(t, 0.003, 0.013, 0.05) : 0);
const shout = blast('shout', t => 0.12 * harmonics(t, 260) * env(t, 0.03, 0.33, 0.06));
check('a huff counts as a huff', huff.huff);
check('a cough counts as a cough', cough.cough);
for (const b of [clap, bang, shout]) check(`a ${b.name} does not count`, !b.huff && !b.cough);

// --- Teach mode profile ---
const p = FlutterDetector.makeProfile(
  [{ score75: 7, rate: 12.5, levelRatio: 3.5, duration: 1.2 }, { score75: 6.5, rate: 12, levelRatio: 3, duration: 1.1 }, { score75: 8, rate: 13, levelRatio: 4, duration: 1.4 }],
  huff.ev, cough.ev);
check('profile listens around the taught rattle speed', p.rateLo < 12.5 && p.rateHi > 12.5, `${p.rateLo.toFixed(1)}–${p.rateHi.toFixed(1)} per second`);
check('taught huff still counts', FlutterDetector.matchesBlast(huff.ev, 'huff', p.huff).ok);
check('shout still ignored after teaching', !FlutterDetector.matchesBlast(shout.ev, 'huff', p.huff).ok);
r = run(signal(10, t => flutter(t, 2) + flutter(t, 6)), { profile: p });
check('breaths still counted with a taught profile', r.breaths.length === 2);

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);

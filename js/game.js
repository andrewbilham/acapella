// Game flow, drawing, teach mode and settings. Uses FlutterDetector (detector.js) and WORLDS (worlds.js).
(() => {
const world = () => WORLDS[cfg.world] || WORLDS.ocean;
function sprite(item) {
  if (!item) return '';
  if (item.ball) return `<span class="spr ball roller" role="img" aria-label="${item.n}" style="--c1:${item.ball[0]};--c2:${item.ball[1]}"></span>`;
  if (item.car) return `<span class="spr car roller" role="img" aria-label="${item.n}">${vehicleSVG(item.car)}</span>`;
  if (item.sleigh) return `<span class="spr sleigh" role="img" aria-label="${item.n}"><span class="rider" style="--tf:${item.tf || 'scale(1)'}">${item.e}</span>${sleighSVG()}</span>`;
  return `<span class="spr" role="img" aria-label="${item.n}" style="--tf:${item.tf || world().tf}">${item.e}</span>`;
}
const goalHTML = (big, id) => `<div class="goal${big ? ' big' : ''}"${id ? ` id="${id}"` : ''} aria-hidden="true">${world().goal || ''}</div>`;
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// Each world keeps a shuffled queue on this device, so every character turns up before any repeats.
function pickOrder() {
  const W = world(), n = W.items.length, key = 'queue.' + (cfg.world || 'ocean');
  let q = (store.get(key, []) || []).filter(i => Number.isInteger(i) && i >= 0 && i < n);
  const out = []; let guard = 0;
  while (out.length < cfg.sets && guard++ < 400) {
    if (!q.length) q = shuffle([...Array(n).keys()]);
    const i = q.shift();
    if (out.includes(i) && out.length < n) { q.push(i); continue; }
    out.push(i);
  }
  store.set(key, q);
  return out.map(i => W.items[i]);
}
const cur = (k = S.set) => (S.order.length ? S.order[k % S.order.length] : world().items[k % world().items.length]);
const $ = id => document.getElementById(id);
const store = {
  get(k, d){ try { const v = localStorage.getItem('bubblereef.'+k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v){ try { localStorage.setItem('bubblereef.'+k, JSON.stringify(v)); } catch {} }
};
const cfg = Object.assign({ len: 0.8, sens: 5, breaths: 7, sets: 10, huff: true, sound: true, world: 'ocean', vol: 8 }, store.get('cfg', {}));
const S = { phase:'intro', set:0, breath:0, huffStep:0, startedAt:0, phaseAt:0, holding:false, held:0, order: [] };
function setWorld(id) {
  if (!WORLDS[id]) id = 'ocean';
  cfg.world = id; store.set('cfg', cfg);
  document.body.dataset.world = id;
  const b = WORLDS[id].brand; $('brand').innerHTML = `${b[0]} <span>${b[1]}</span>`;
  $('reef').setAttribute('aria-label', WORLDS[id].collection);
}
let profile = store.get('profile', null);
let det = null, ac = null, stream = null, wakeLock = null, micOK = false;
const T = { step: 'intro', breaths: [], frames: [], huff: null, cough: null, msg: '', timer: 0 };
let lastSoundText = '';
let lastFrame = null; const scopeHist = [];

/* ---------- ambient bubbles ---------- */
(function ambient(){
  const box = $('ambient');
  for (let i = 0; i < 14; i++) {
    const b = document.createElement('div'); b.className = 'amb';
    const s = 6 + Math.random() * 22;
    b.style.cssText = `width:${s}px;height:${s}px;left:${Math.random()*100}%;--dx:${(Math.random()-.5)*80}px;animation-duration:${9+Math.random()*12}s;animation-delay:${-Math.random()*20}s`;
    box.appendChild(b);
  }
})();

/* ---------- sounds ---------- */
// Every sound goes through one master volume and a compressor, so it can play loud on a phone
// speaker without crackling. Phones also turn web audio down while the microphone is on.
function out() {
  if (!ac.__out) {
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -24; comp.knee.value = 6; comp.ratio.value = 10; comp.attack.value = 0.002; comp.release.value = 0.12;
    const master = ac.createGain(), makeup = ac.createGain();
    makeup.gain.value = 2.0;
    master.connect(comp).connect(makeup).connect(ac.destination);
    ac.__out = master;
  }
  ac.__out.gain.value = (cfg.vol ?? 8) / 10 * 1.6;
  return ac.__out;
}
// One note sliding from f1 to f2 Hz. Soft waveforms get an extra layer an octave up,
// because small phone speakers play higher pitches much louder.
function voice(f1, f2, t0, dur, type, vol) {
  const layers = (type === 'sine' || type === 'triangle') ? [[1, 1], [2, 0.45]] : [[1, 1]];
  for (const [mult, v] of layers) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f1 * mult, t0); o.frequency.exponentialRampToValueAtTime(f2 * mult, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol * v, t0 + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g).connect(out()); o.start(t0); o.stop(t0 + dur + .02);
  }
}
function blip(freqs, dur = .12, type = 'triangle', vol = .5) {
  if (!cfg.sound || !ac) return;
  const t0 = ac.currentTime;
  freqs.forEach((f, i) => voice(f, f * 1.5, t0 + i * dur * .8, dur, type, vol));
}
// a sliding tone from f1 to f2 Hz
function tone(f1, f2, dur, type = 'triangle', vol = .5, delay = 0) {
  if (!cfg.sound || !ac) return;
  voice(f1, f2, ac.currentTime + delay, dur, type, vol);
}
// Silly sounds for each world: step = a good breath, oops = a breath that was too short.
const SILLY = {
  ocean: { step: () => blip([660, 990], .12), oops: () => tone(900, 180, .75, 'triangle', .55) },
  race: { step: () => { [0, .2].forEach(d => { tone(440, 440, .13, 'square', .22, d); tone(554, 554, .13, 'square', .22, d); }); },
    oops: () => [0, .3, .6].forEach(d => tone(1000, 1000, .15, 'square', .26, d)) },
  bowling: { step: () => { tone(620, 300, .14, 'triangle', .6); tone(1800, 900, .05, 'square', .12); },
    oops: () => tone(520, 150, .9, 'sawtooth', .28) },
  xmas: { step: () => [1568, 1976, 2349, 1976, 2637].forEach((f, i) => tone(f, f * 0.98, .24, 'triangle', .3, i * .07)),
    oops: () => tone(1400, 300, .85, 'triangle', .5) },
  space: { step: () => tone(1600, 380, .2, 'square', .22), oops: () => { tone(560, 460, .32, 'sawtooth', .26); tone(500, 280, .55, 'sawtooth', .26, .34); } }
};
const sfx = {
  pop: () => blip([660, 990], .12),
  set: () => blip([523, 659, 784, 1046], .16, 'triangle', .45),
  huff: () => blip([600], .15, 'triangle', .5),
  win: () => blip([523, 659, 784, 659, 784, 1046, 1318], .18, 'triangle', .42)
};
function renderSoundBtn(){
  $('soundBtn').innerHTML = cfg.sound
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>';
  $('soundBtn').setAttribute('aria-label', cfg.sound ? 'Sound on' : 'Sound off');
}
$('soundBtn').onclick = () => { cfg.sound = !cfg.sound; store.set('cfg', cfg); renderSoundBtn(); };

/* ---------- microphone ---------- */
async function startMic() {
  ac = ac || new (window.AudioContext || window.webkitAudioContext)();
  await ac.resume();
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('nomedia');
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation:false, noiseSuppression:false, autoGainControl:false } });
  const src = ac.createMediaStreamSource(stream);
  const proc = ac.createScriptProcessor(2048, 1, 1);
  const mute = ac.createGain(); mute.gain.value = 0;
  det = new FlutterDetector(ac.sampleRate, {
    sensitivity: cfg.sens, profile,
    onFrame: onFrame, onStart: onBreathStart, onBreath: onBreathEnd, onSound: onSound
  });
  proc.onaudioprocess = e => det.process(e.inputBuffer.getChannelData(0));
  src.connect(proc); proc.connect(mute); mute.connect(ac.destination);
  micOK = true;
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch {}
}
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible' && micOK) { try { wakeLock = await navigator.wakeLock?.request('screen'); } catch {} ac?.resume(); }
});

/* ---------- detector events ---------- */
function onFrame(f) {
  lastFrame = f;
  scopeHist.push(f); if (scopeHist.length > 120) scopeHist.shift();
  if (S.phase === 'teach' && T.step === 'breath') {
    if (f.level > f.floor * 1.4) T.frames.push(f);
    if (T.frames.length > 400) T.frames.shift();
    teachMeter(f);
  }
  if (S.phase === 'breathe') {
    S.held = f.active ? f.held : 0;
    drawBreath();
  }
  if (!$('sheet').hidden) drawLive();
}
function onBreathStart() { if (S.phase === 'breathe') { S.holding = true; setSub('Keep it rattling…'); } }
function onBreathEnd(b) {
  if (S.phase !== 'breathe') return;
  S.holding = false; S.held = 0;
  if (b.duration >= cfg.len) countBreath();
  else { oops(b.duration); drawBreath(); }
}
function onSound(ev) {
  if (S.phase === 'teach') { teachSound(ev); return; }
  if (S.phase !== 'huff' || !cfg.huff) return;
  if (performance.now() - S.phaseAt < 900) return;
  const kind = S.huffStep === 0 ? 'huff' : 'cough';
  const r = FlutterDetector.matchesBlast(ev, kind, profile?.[kind]);
  const reasons = { rattle: 'that was an Acapella breath', short: 'too short (a clap or knock?)', long: 'too long', slow: 'did not start suddenly enough',
    quiet: 'not loud enough', length: 'a different length from the taught one', tone: 'did not sound airy (a voice or a bang?)' };
  lastSoundText = `Last sound: ${ev.duration.toFixed(2)}s, ×${ev.peakRatio.toFixed(0)} louder than the room, hiss ${ev.hiss.toFixed(2)} → ` + (r.ok ? `counted as ${kind}` : `ignored, ${reasons[r.why]}`);
  if (r.ok) huffDone();
}

/* ---------- game flow ---------- */
function setSub(t){ const el = $('sub'); if (el) el.textContent = t; }
function toast(t){ const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1600); }

function renderReef() {
  const reef = $('reef'); reef.innerHTML = '';
  reef.style.gridTemplateColumns = `repeat(${cfg.sets},1fr)`;
  for (let i = 0; i < cfg.sets; i++) {
    const c = cur(i);
    const d = document.createElement('div'); d.className = 'shell';
    if (i < S.set || S.phase === 'done') { d.classList.add('won'); d.title = c.n; d.innerHTML = sprite(c); }
    else { if (i === S.set && S.phase !== 'intro') d.classList.add('now'); d.innerHTML = '<div class="closed"></div>'; }
    reef.appendChild(d);
  }
}
function renderSlots() {
  const el = $('slots'); el.innerHTML = '';
  for (let i = 0; i < cfg.breaths; i++) { const s = document.createElement('div'); s.className = 'slot' + (i < S.breath ? ' on' : ''); el.appendChild(s); }
}
function renderPill() {
  const p = $('setpill');
  p.hidden = S.phase === 'intro' || S.phase === 'teach';
  p.textContent = S.phase === 'done' ? 'All done!' : `Set ${Math.min(S.set + 1, cfg.sets)} of ${cfg.sets}`;
}

function show(phase) {
  S.phase = phase; S.phaseAt = performance.now();
  const st = $('stage');
  $('slots').hidden = !(phase === 'breathe' || phase === 'huff');
  $('reef').hidden = phase === 'teach';
  renderPill(); renderReef(); renderSlots();
  if (phase === 'intro') {
    const done = store.get('history', []);
    const week = done.filter(d => Date.now() - d < 7 * 864e5).length;
    const W = world();
    st.innerHTML = `<div class="intro" style="display:grid;gap:16px">
      <div class="worlds" role="group" aria-label="Choose a world">${Object.entries(WORLDS).map(([id, w]) =>
        `<button class="world-btn" data-world="${id}" aria-pressed="${id === cfg.world}"><span class="ico">${w.icon}</span>${w.label}</button>`).join('')}</div>
      <p class="prompt">${W.intro}</p>
      <ol>
        <li>Breathe out through the Acapella until it <b>rattles</b>.</li>
        <li><b>${cfg.breaths} good breaths</b> get you to the finish.</li>
        <li>Then one big <b>huff</b> and a <b>cough</b>.</li>
        <li>${W.introStep}. Do all <b>${cfg.sets}</b>!</li>
      </ol>
      <div class="actions"><button class="btn" id="go">Start</button>
        <button class="btn ghost" id="teachIntro">${profile ? 'Teach again' : 'Teach it first (1 min)'}</button></div>
      <p class="note">${profile ? 'Tuned to your Acapella in teach mode.' : 'Teach mode learns how your Acapella, huff and cough sound, so it counts more accurately.'}</p>
      ${week ? `<p class="note">Sessions finished this week: <b>${week}</b></p>` : ''}
      <div id="micErr"></div>
    </div>`;
    $('go').onclick = begin;
    $('teachIntro').onclick = startTeach;
    st.querySelectorAll('.world-btn').forEach(b => b.onclick = () => { setWorld(b.dataset.world); show('intro'); });
  }
  if (phase === 'breathe') {
    st.innerHTML = `
      <p class="prompt" id="prompt">${world().go(cur().n)}</p>
      <div class="lane" id="lane" aria-hidden="true">
        <span class="lane-tag">${world().tag}</span>
        <div class="deco"></div>
        ${Array.from({ length: cfg.breaths }, (_, i) => `<div class="wp ${i < S.breath ? 'gone' : ''}" style="left:calc(8px + ${(i + 1) / cfg.breaths} * (100% - 110px) + 24px)"></div>`).join('')}
        ${goalHTML(false)}
        <div class="swimmer" id="swimmer">${sprite(cur())}</div>
      </div>
      <div class="bubble-wrap">
        <svg viewBox="0 0 300 300" aria-hidden="true">
          <defs>
            <radialGradient id="bg" cx="35%" cy="30%" r="75%">
              <stop offset="0" stop-color="#ffffff" stop-opacity=".9"/>
              <stop offset=".12" stop-color="#d8f7ff" stop-opacity=".55"/>
              <stop offset=".6" stop-color="#3fb0cc" stop-opacity=".28"/>
              <stop offset="1" stop-color="#9ef0ff" stop-opacity=".6"/>
            </radialGradient>
          </defs>
          <circle class="ring-bg" cx="150" cy="150" r="140"/>
          <circle id="ring" cx="150" cy="150" r="140" stroke-dasharray="879.6" stroke-dashoffset="879.6"/>
          <g id="bubble">
            <circle cx="150" cy="150" r="112" fill="url(#bg)" stroke="#eafcff" stroke-opacity=".7" stroke-width="2"/>
            <ellipse cx="110" cy="100" rx="26" ry="14" fill="#fff" fill-opacity=".55" transform="rotate(-35 110 100)"/>
          </g>
        </svg>
        <div class="count"><div><span id="cnt">${S.breath}</span><small>of ${cfg.breaths}</small></div></div>
      </div>
      <div class="meter" title="How strongly the Acapella is rattling"><span>Rattle</span><div class="bar"><div class="fill" id="mfill"></div><div class="mark" id="mmark"></div></div></div>
      <p class="sub" id="sub">${micOK ? 'Listening…' : 'Tap “Count it” after each good breath'}</p>
      <div class="actions">
        <button class="btn ghost" id="manual">Count it</button>
        <button class="btn ghost" id="undo" ${S.breath ? '' : 'disabled'}>Undo</button>
      </div>`;
    $('manual').onclick = countBreath;
    $('undo').onclick = () => { if (S.breath > 0) { S.breath--; show('breathe'); } };
    drawBreath();
  }
  if (phase === 'huff') {
    S.huffStep = 0; renderHuff();
  }
  if (phase === 'teach') renderTeach();
  if (phase === 'reward') {
    const c = cur(S.set - 1);
    st.innerHTML = `
      <div class="creature celebrate">${sprite(c)}</div>
      <p class="prompt">${world().reward(c.n)}</p>
      <p class="sub">${S.set} of ${cfg.sets} sets done. Have a little rest.</p>
      <div class="actions"><button class="btn" id="next">Start set ${S.set + 1}</button></div>`;
    $('next').onclick = () => { S.breath = 0; show('breathe'); };
    $('next').focus();
  }
  if (phase === 'done') {
    const mins = Math.round((Date.now() - S.startedAt) / 60000);
    const h = store.get('history', []); h.push(Date.now()); store.set('history', h.slice(-60));
    st.innerHTML = `
      <p class="prompt">${world().done}</p>
      <p class="sub">${cfg.sets} sets, ${cfg.sets * cfg.breaths} breaths, ${cfg.sets} huffs and coughs${mins ? ` in ${mins} minute${mins === 1 ? '' : 's'}` : ''}. Amazing work.</p>
      <div class="creature" aria-hidden="true">${world().trophy || '🏆'}</div>
      <div class="actions"><button class="btn" id="again">Back to start</button></div>`;
    $('again').onclick = () => { S.set = 0; S.breath = 0; show('intro'); };
  }
}

function renderHuff() {
  const word = S.huffStep === 0 ? 'HUFF!' : 'COUGH!';
  $('stage').innerHTML = `
    <div class="steps"><span class="step ${S.huffStep === 0 ? 'on' : 'done'}">Huff</span><span class="step ${S.huffStep === 1 ? 'on' : ''}">Cough</span></div>
    <div class="huff-pair"><div class="creature" id="hcreature">${sprite(cur())}</div>${goalHTML(true, 'hgoal')}</div>
    <p class="huff-word go">${word}</p>
    <p class="sub" id="sub">${S.huffStep === 0 ? world().huffIntro : ''}${S.huffStep === 0 ? 'Take a breath in and give a big huff' : 'Now a good cough'}</p>
    <div class="actions"><button class="btn" id="hdone">${S.huffStep === 0 ? 'I huffed' : 'I coughed'}</button></div>
    ${cfg.huff && micOK ? '<p class="note">Listening for it, or tap the button.</p>' : ''}`;
  $('hdone').onclick = huffDone;
}
function huffDone() {
  if (S.phase !== 'huff') return;           // already celebrating (double tap)
  sfx.huff();
  S.phaseAt = performance.now();
  if (S.huffStep === 0) { S.huffStep = 1; renderHuff(); $('hcreature')?.classList.add('jump'); return; }
  S.phase = 'opening';                       // ignore further sounds while it celebrates
  $('hcreature')?.classList.add('jump');
  $('hgoal')?.classList.add('open');
  setTimeout(() => {
    S.set++;
    sfx.set();
    if (S.set >= cfg.sets) { sfx.win(); show('done'); } else show('reward');
  }, 650);
}

function countBreath() {
  if (S.phase !== 'breathe') return;
  S.breath++; S.holding = false; S.held = 0;
  (SILLY[cfg.world] || SILLY.ocean).step();
  const praise = ['Great rattle!', 'Lovely!', 'Brilliant!', 'Super breath!', 'Nice one!', 'Woohoo!'];
  if (S.breath >= cfg.breaths) { show('huff'); return; }
  const cnt = $('cnt'); if (cnt) cnt.textContent = S.breath;
  document.querySelectorAll('#lane .wp')[S.breath - 1]?.classList.add('gone');
  const W = world(); say(W.cheers[Math.floor(Math.random() * W.cheers.length)]);
  const sw = $('swimmer'); if (sw) { sw.classList.remove('hop'); void sw.offsetWidth; sw.classList.add('hop'); }
  renderSlots();
  $('undo').disabled = false;
  setSub(praise[Math.floor(Math.random() * praise.length)] + `  ${cfg.breaths - S.breath} to go`);
  drawBreath();
}

let lastTrail = 0, wasHolding = false;
// A speech bubble over the character.
function say(text) {
  const sw = $('swimmer'), lane = $('lane'); if (!sw || !lane) return;
  lane.querySelectorAll('.say').forEach(e => e.remove());
  const b = document.createElement('div'); b.className = 'say'; b.textContent = text;
  b.style.left = Math.min(sw.offsetLeft + 10, lane.clientWidth - 110) + 'px';
  lane.appendChild(b); setTimeout(() => b.remove(), 1500);
}
function oops(d) {
  const W = world();
  (SILLY[cfg.world] || SILLY.ocean).oops();
  say(W.oopsSay);
  const sw = $('swimmer'); if (sw) { sw.classList.remove('oops'); void sw.offsetWidth; sw.classList.add('oops'); setTimeout(() => sw.classList.remove('oops'), 1300); }
  setSub(`${W.oops(cur().n)} Blow a bit longer! (${(Math.floor(d * 10) / 10).toFixed(1)}s of ${cfg.len.toFixed(1)}s)`);
}
// Wheels and balls turn by how far they have actually moved, forwards or backwards.
(function rollLoop() {
  const sw = $('swimmer'), spr = sw?.querySelector('.roller');
  if (spr && spr.offsetWidth) sw.style.setProperty('--roll', (sw.offsetLeft / spr.offsetWidth).toFixed(4));
  requestAnimationFrame(rollLoop);
})();
function drawSwimmer(p) {
  const sw = $('swimmer'); if (!sw) return;
  const prog = Math.min(1, (S.breath + (S.holding ? p : 0)) / cfg.breaths);
  sw.classList.toggle('back', wasHolding && !S.holding);   // drift back smoothly after a short breath
  wasHolding = S.holding;
  sw.style.setProperty('--p', prog);
  const strength = lastFrame && det ? Math.min(2, lastFrame.score / det.scoreOn) : 0;
  sw.classList.toggle('go', S.holding);
  sw.classList.toggle('boost', S.holding && strength > 1.5);
  const tag = document.querySelector('#lane .lane-tag'); if (tag) tag.hidden = S.breath > 0 || S.holding;   // makes room for speech bubbles
  sw.style.setProperty('--sp', (0.42 - 0.18 * Math.min(1, Math.max(0, strength - 0.8))).toFixed(2) + 's');
  const now = performance.now();
  if (S.holding && now - lastTrail > 260 - 110 * Math.min(1, strength - 0.8)) {
    lastTrail = now;
    const lane = $('lane'), r = sw.getBoundingClientRect(), lr = lane.getBoundingClientRect();
    const t = document.createElement('div'); t.className = 'trail';
    const sz = 5 + Math.random() * 8;
    t.style.cssText = `width:${sz}px;height:${sz}px;left:${r.left - lr.left + 4}px;top:${r.top - lr.top + r.height * (0.3 + Math.random() * 0.3)}px`;
    lane.appendChild(t); setTimeout(() => t.remove(), 1200);
  }
}
function drawBreath() {
  const b = $('bubble'); if (!b) return;
  const p = Math.min(1, S.held / cfg.len);
  drawSwimmer(p);
  b.style.transform = `scale(${0.35 + 0.65 * p})`;
  const ring = $('ring');
  ring.setAttribute('stroke-dashoffset', 879.6 * (1 - p));
  ring.classList.toggle('done', p >= 1);
  if (p >= 1 && S.holding) setSub('Perfect! Let it finish…');
  if (lastFrame && det) {
    const max = det.scoreOn * 1.8;
    const loud = lastFrame.level > lastFrame.floor * det.levelRatio;
    $('mfill').style.width = (loud ? Math.min(100, lastFrame.score / max * 100) : Math.min(25, lastFrame.score / max * 100)) + '%';
    $('mmark').style.left = (det.scoreOn / max * 100) + '%';
  } else { $('mfill').style.width = '0%'; $('mmark').style.left = '55%'; }
}

async function begin() {
  S.set = 0; S.breath = 0; S.startedAt = Date.now(); S.order = pickOrder();
  try { if (!micOK) await startMic(); }
  catch (e) {
    const why = location.protocol === 'file:'
      ? 'Your browser blocked the microphone because this page was opened as a file. Open it from a web address (https) instead, or use Chrome on a computer.'
      : 'The microphone could not start. Check that this site is allowed to use the microphone in your browser settings, then try again.';
    $('micErr').innerHTML = `<div class="err"><b>Microphone not available.</b> ${why}</div>
      <div class="actions" style="margin-top:10px"><button class="btn ghost" id="tapMode">Play by tapping instead</button></div>`;
    $('tapMode').onclick = () => show('breathe');
    return;
  }
  show('breathe');
}

/* ---------- teach mode ---------- */
async function startTeach() {
  $('sheet').hidden = true;
  try { if (!micOK) await startMic(); }
  catch (e) { show('intro'); $('micErr').innerHTML = '<div class="err"><b>Microphone not available.</b> Teach mode needs the microphone. Check the browser has permission to use it.</div>'; return; }
  Object.assign(T, { step: 'quiet', breaths: [], frames: [], huff: null, cough: null, msg: '' });
  show('teach');
  clearTimeout(T.timer);
  T.timer = setTimeout(() => { if (S.phase === 'teach' && T.step === 'quiet') { T.step = 'breath'; T.frames = []; renderTeach(); } }, 3500);
}
function teachDots(n, total) {
  return '<div class="dots">' + Array.from({ length: total }, (_, i) => `<span class="dot ${i < n ? 'on' : i === n ? 'cur' : ''}"></span>`).join('') + '</div>';
}
function renderTeach() {
  const st = $('stage');
  const skip = '<button class="btn ghost" id="tSkip">Skip this step</button>';
  let h = '';
  if (T.step === 'quiet') h = `<p class="prompt">Shh… listening to the room</p><p class="sub">Stay quiet for a few seconds so I can learn what “quiet” sounds like here.</p>`;
  if (T.step === 'breath') h = `<p class="prompt">Breath ${T.breaths.length + 1} of 3</p>${teachDots(T.breaths.length, 3)}
      <p class="sub">Do a normal Acapella breath, just like in physio.</p>
      <div class="meter"><span>Rattle</span><div class="bar"><div class="fill" id="mfill"></div></div></div>
      <p class="sub" id="tmsg">${T.msg}</p>`;
  if (T.step === 'huff') h = `<p class="huff-word go">HUFF!</p><p class="sub">Do one real huff, the way the physio showed you.</p><p class="sub" id="tmsg">${T.msg}</p><div class="actions">${skip}</div>`;
  if (T.step === 'cough') h = `<p class="huff-word go">COUGH!</p><p class="sub">Now one real cough.</p><p class="sub" id="tmsg">${T.msg}</p><div class="actions">${skip}</div>`;
  if (T.step === 'done') {
    const p = T.result;
    h = `<p class="prompt">All learned!</p>
      <dl class="summary">
        <dt>Rattle speed</dt><dd>${p.rate.toFixed(1)} per second</dd>
        <dt>Typical breath</dt><dd>${p.breathLen.toFixed(1)} seconds</dd>
        <dt>Huff</dt><dd>${p.huff ? 'learned' : 'skipped'}</dd>
        <dt>Cough</dt><dd>${p.cough ? 'learned' : 'skipped'}</dd>
      </dl>
      ${p.breathLen < cfg.len ? `<p class="note">His breaths were shorter than the breath length in settings (${cfg.len.toFixed(1)}s), so they won't count yet. You can lower it in settings.</p>` : ''}
      <div class="actions"><button class="btn" id="tSave">Save and play</button><button class="btn ghost" id="tRedo">Start again</button></div>`;
  }
  st.innerHTML = `<div class="teach-card"><p class="note" style="margin:0;text-transform:uppercase;letter-spacing:.1em;font-weight:800">Teach mode</p>${h}
    ${T.step !== 'done' ? '<div class="actions"><button class="btn ghost" id="tCancel">Cancel</button></div>' : ''}</div>`;
  $('tCancel') && ($('tCancel').onclick = () => show('intro'));
  $('tSkip') && ($('tSkip').onclick = () => teachAdvance());
  $('tRedo') && ($('tRedo').onclick = startTeach);
  $('tSave') && ($('tSave').onclick = () => {
    profile = T.result; store.set('profile', profile); det?.setProfile(profile); renderTaught();
    toast('Saved. Tuned to your Acapella'); show('intro');
  });
}
function teachMeter(f) {
  const el = $('mfill'); if (el) el.style.width = Math.min(100, f.score / 9 * 100) + '%';
}
function teachMsg(t) { T.msg = t; const el = $('tmsg'); if (el) el.textContent = t; }
function teachAdvance() {
  T.msg = '';
  if (T.step === 'huff') { T.step = 'cough'; S.phaseAt = performance.now(); }
  else if (T.step === 'cough') {
    T.step = 'done';
    T.result = FlutterDetector.makeProfile(T.breaths, T.huff, T.cough);
  }
  renderTeach();
}
function teachSound(ev) {
  if (T.step === 'breath') {
    if (ev.duration < 0.5) return;                       // a knock or click, ignore
    const fr = T.frames.filter(f => f.t >= ev.start && f.t <= ev.start + ev.duration + 0.4);
    T.frames = [];
    if (fr.length < 4) return;
    const sorted = fr.map(f => f.score).sort((a, b) => a - b);
    const score75 = sorted[Math.floor(sorted.length * 0.75)];
    const strong = fr.filter(f => f.score >= sorted[Math.floor(sorted.length / 2)]).map(f => f.rate).sort((a, b) => a - b);
    const rate = strong[Math.floor(strong.length / 2)];
    const lv = fr.map(f => f.level / f.floor).sort((a, b) => a - b);
    const levelRatio = lv[Math.floor(lv.length / 2)];
    if (score75 < 3.2) { teachMsg("I heard breathing but not the rattle. Check the Acapella's dial, or hold the phone a little closer, then try again."); return; }
    T.breaths.push({ score75, rate, levelRatio, duration: ev.duration });
    sfx.pop();
    if (T.breaths.length >= 3) { T.step = 'huff'; T.msg = ''; S.phaseAt = performance.now(); }
    else T.msg = 'Got it!';
    renderTeach();
    return;
  }
  if (T.step === 'huff' || T.step === 'cough') {
    if (performance.now() - S.phaseAt < 700) return;
    if (ev.flutter) { teachMsg('That sounded like an Acapella breath. Put it down and do a huff without it.'); return; }
    if (ev.duration < 0.1) return;                       // click or knock
    if (ev.peakRatio < 5) { teachMsg('A bit louder please!'); return; }
    T[T.step] = ev;
    sfx.huff();
    teachAdvance();
  }
}
function renderTaught() {
  const el = $('taughtInfo'); if (!el) return;
  el.innerHTML = profile
    ? `<b>Taught on ${new Date(profile.when).toLocaleDateString()}.</b> Rattle ${profile.rate.toFixed(1)}/sec. Huff ${profile.huff ? 'learned' : 'not learned'}, cough ${profile.cough ? 'learned' : 'not learned'}.`
    : '<b>Not taught yet.</b> Teach mode takes about a minute and makes counting more accurate.';
  $('forgetBtn').hidden = !profile;
}
$('teachBtn').onclick = startTeach;
$('forgetBtn').onclick = () => { profile = null; store.set('profile', null); det?.setProfile(null); renderTaught(); toast('Teaching forgotten'); if (S.phase === 'intro') show('intro'); };

/* ---------- settings ---------- */
const fields = [['sVol','vol','oVol',v => v],['sLen','len','oLen',v => v.toFixed(1)+'s'],['sSens','sens','oSens',v => v],['sBreaths','breaths','oBreaths',v => v],['sSets','sets','oSets',v => v]];
fields.forEach(([id, key, out, fmt]) => {
  const el = $(id); el.value = cfg[key]; $(out).textContent = fmt(+cfg[key]);
  el.oninput = () => {
    cfg[key] = +el.value; $(out).textContent = fmt(cfg[key]); store.set('cfg', cfg);
    if (key === 'sens' && det) det.setSensitivity(cfg.sens);
    if (key === 'vol' && ac) out();
    if (key === 'sets' && S.order.length && S.order.length < cfg.sets) S.order = S.order.concat(pickOrder()).slice(0, cfg.sets);
    if (key === 'breaths' || key === 'sets') { if (S.phase === 'intro') show('intro'); else { renderSlots(); renderReef(); renderPill(); } }
  };
});
$('testSound').onclick = async () => {
  ac = ac || new (window.AudioContext || window.webkitAudioContext)();
  try { await ac.resume(); } catch {}
  if (!cfg.sound) { cfg.sound = true; store.set('cfg', cfg); renderSoundBtn(); }
  (SILLY[cfg.world] || SILLY.ocean).step();
};
$('sHuff').checked = cfg.huff; $('sHuff').onchange = () => { cfg.huff = $('sHuff').checked; store.set('cfg', cfg); };
$('settingsBtn').onclick = () => { $('sheet').hidden = false; drawLive(); };
$('closeSettings').onclick = () => { $('sheet').hidden = true; };
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').hidden = true; };
$('restartBtn').onclick = () => { $('sheet').hidden = true; S.set = 0; S.breath = 0; show('intro'); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') $('sheet').hidden = true;
  if (e.key === ' ' && S.phase === 'breathe' && $('sheet').hidden && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); countBreath(); }
});

function drawLive() {
  const live = $('live');
  if (!lastFrame || !det) { live.textContent = 'Microphone not started yet. Press Start on the main screen.'; return; }
  const f = lastFrame;
  live.textContent = (lastSoundText ? lastSoundText + '\n' : '') + `listening for ${det.rateLo.toFixed(0)}–${det.rateHi.toFixed(0)} rattles/sec  ·  rattle ${f.score.toFixed(1)} (needs ${det.scoreOn.toFixed(1)})  ·  ${f.rate ? f.rate.toFixed(1) + ' per sec' : '—'}  ·  loudness ×${(f.level / f.floor).toFixed(1)} (needs ×${det.levelRatio.toFixed(1)})  ·  ${f.active ? 'BREATH ' + f.held.toFixed(1) + 's' : 'quiet'}`;
  const cv = $('scope'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  const max = det.scoreOn * 2;
  const y = v => H - Math.min(1, v / max) * (H - 6) - 3;
  g.strokeStyle = '#ffd166'; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(0, y(det.scoreOn)); g.lineTo(W, y(det.scoreOn)); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(95,211,168,.18)';
  scopeHist.forEach((h, i) => { if (h.active) g.fillRect(i * W / 120, 0, W / 120 + 1, H); });
  g.strokeStyle = '#5fd3a8'; g.lineWidth = 2; g.beginPath();
  scopeHist.forEach((h, i) => { const x = i * W / 120; i ? g.lineTo(x, y(h.score)) : g.moveTo(x, y(h.score)); }); g.stroke();
}

renderSoundBtn();
renderTaught();
setWorld(cfg.world);
show('intro');
window.bubbleDebug = () => ({ world: cfg.world, order: S.order.map(o => o.n) });   // for testing
})();

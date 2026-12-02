// Drawn vehicles for the race track, all facing right, with wheels that turn.
// Each wheel is a <g class="wheel">; CSS rotates it by --rot, which the game sets from how far
// the vehicle has travelled, so the wheels roll forward when it drives and backward when it reverses.
// vehicleSVG({ type, color, extra }) returns the SVG. Each wheel turns at its own rate for its size.
(() => {
  const W = 120, H = 70;
  const GLASS = '#bfe6ff', DARK = '#1f222b', LINE = 'rgba(0,0,0,.28)';

  function wheel(cx, cy, r) {
    const s = r * 0.55, w = (r * 0.2).toFixed(1);
    // --k turns "distance travelled, in drawing-widths" into degrees for this wheel's size
    return `<g class="wheel" style="--k:${(W / r * 57.2958).toFixed(1)}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="#16171d"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${(r * 0.6).toFixed(1)}" fill="#cfd3dd"/>` +
      `<path d="M${cx - s} ${cy}H${cx + s}M${cx} ${cy - s}V${cy + s}" stroke="#5b606e" stroke-width="${w}" stroke-linecap="round"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${(r * 0.16).toFixed(1)}" fill="#ff5a5a"/></g>`;
  }
  const body = (d, c) => `<path d="${d}" fill="${c}" stroke="${LINE}" stroke-width="1.5" stroke-linejoin="round"/>`;
  const glass = d => `<path d="${d}" fill="${GLASS}" stroke="${LINE}" stroke-width="1"/>`;
  const light = (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#ffe27a"/>`;

  // Each shape: draw(color) returns the body; wheels lists [cx, cy, r].
  const SHAPES = {
    racer: {
      wheels: [[28, 54, 11], [94, 54, 11]],
      draw: c => `<rect x="6" y="28" width="14" height="5" rx="1.5" fill="${DARK}"/><rect x="11" y="32" width="3" height="10" fill="${DARK}"/>` +
        body('M8 52 L12 42 L40 39 L52 31 L72 31 L80 39 L108 43 L115 52 Z', c) +
        `<circle cx="61" cy="30" r="7" fill="#ffd166" stroke="${LINE}"/><path d="M61 26h7v5h-7z" fill="${DARK}"/>` +
        `<text x="38" y="49" font-size="9" font-weight="700" fill="#fff" font-family="sans-serif">7</text>`
    },
    car: {
      wheels: [[32, 55, 10], [92, 55, 10]],
      draw: c => body('M10 53 L10 41 Q12 36 20 35 L34 34 L46 21 L80 21 L94 34 L108 37 Q115 39 115 46 L115 53 Z', c) +
        glass('M49 25 L62 25 L62 34 L39 34 Z') + glass('M65 25 L79 25 L89 34 L65 34 Z') + light(111, 42)
    },
    jeep: {
      wheels: [[32, 55, 11], [92, 55, 11]],
      draw: c => `<circle cx="9" cy="38" r="9" fill="#16171d"/>` + body('M10 53 L10 22 L72 22 L84 35 L113 38 L113 53 Z', c) +
        glass('M16 27 h22 v10 h-22z') + glass('M44 27 h24 l8 10 h-32z') + light(110, 43)
    },
    van: {
      wheels: [[28, 55, 10], [94, 55, 10]],
      draw: c => body('M8 53 L8 18 Q8 13 13 13 L84 13 L100 31 L113 35 L113 53 Z', c) +
        glass('M14 19 h20 v11 h-20z') + glass('M40 19 h20 v11 h-20z') + glass('M66 19 h16 l12 12 h-28z') + light(110, 41)
    },
    bus: {
      wheels: [[24, 56, 9], [96, 56, 9]],
      draw: c => body('M4 54 L4 14 Q4 9 9 9 L108 9 Q115 9 115 16 L115 54 Z', c) +
        [10, 30, 50, 70].map(x => glass(`M${x} 16 h16 v14 h-16z`)).join('') + glass('M92 16 h18 v20 h-18z') + light(111, 46) +
        `<rect x="4" y="38" width="88" height="3" fill="rgba(255,255,255,.6)"/>`
    },
    truck: {
      wheels: [[20, 56, 9], [52, 56, 9], [98, 56, 9]],
      draw: (c, x) => body('M4 51 V12 H78 V51 Z', x?.box || '#f1f1f4') + body('M80 51 V24 H100 L113 37 V51 Z', c) +
        glass('M86 28 h12 l9 9 h-21z') + light(110, 45)
    },
    pickup: {
      wheels: [[28, 55, 10], [94, 55, 10]],
      draw: c => body('M6 51 V34 H56 V51 Z', c) + body('M56 51 V20 H84 L96 33 L113 36 V51 Z', c) +
        glass('M61 24 h21 l9 9 h-30z') + light(110, 42)
    },
    tractor: {
      wheels: [[34, 50, 18], [97, 56, 10]],
      draw: c => body('M44 47 V28 H97 L106 37 V47 Z', c) + `<rect x="82" y="12" width="4" height="16" fill="${DARK}"/>` +
        `<path d="M24 46 V9 H56 V46" fill="none" stroke="${DARK}" stroke-width="3"/>` + glass('M27 12 h26 v20 h-26z') + light(104, 40)
    },
    motorbike: {
      wheels: [[24, 52, 13], [96, 52, 13]],
      draw: c => `<path d="M24 52 L50 33 L84 33 L96 52 M50 33 L62 52" fill="none" stroke="${DARK}" stroke-width="4" stroke-linecap="round"/>` +
        body('M44 34 Q46 24 60 24 L80 26 Q86 28 84 34 Z', c) +
        `<path d="M58 24 L66 8" stroke="${c}" stroke-width="7" stroke-linecap="round"/>` +
        `<circle cx="68" cy="6" r="7" fill="${c}" stroke="${LINE}"/><path d="M69 3h6v5h-6z" fill="${DARK}"/>` + light(92, 30)
    },
    scooter: {
      wheels: [[26, 55, 9], [94, 55, 9]],
      draw: c => body('M14 50 Q14 38 30 38 L60 38 L66 46 L82 46 L90 22 L96 22 L98 46 Q98 52 92 52 L20 52 Z', c) +
        `<rect x="28" y="31" width="24" height="6" rx="3" fill="${DARK}"/><path d="M93 22 h10" stroke="${DARK}" stroke-width="3" stroke-linecap="round"/>` + light(97, 30)
    },
    bike: {
      wheels: [[26, 50, 15], [94, 50, 15]],
      draw: c => `<path d="M26 50 L48 26 L82 26 L94 50 M48 26 L58 50 L82 26 M26 50 L58 50" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>` +
        `<path d="M44 20 h12" stroke="${DARK}" stroke-width="4" stroke-linecap="round"/><path d="M80 26 L84 16 h8" fill="none" stroke="${DARK}" stroke-width="3" stroke-linecap="round"/>`
    },
    tuktuk: {
      wheels: [[34, 56, 9], [98, 56, 9]],
      draw: (c, x) => body('M18 52 V20 Q18 10 30 10 H92 Q102 10 104 20 L112 52 Z', x?.roof || '#ffd166') +
        body('M18 52 V34 H112 V52 Z', c) + glass('M86 16 h12 l6 16 h-18z') + light(109, 44)
    },
    kick: {
      wheels: [[22, 58, 7], [98, 58, 7]],
      draw: c => `<path d="M20 52 H90 L98 58 M90 52 L96 8 M88 8 h16" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
    }
  };

  // Extras: police lights and stripe, taxi sign, ambulance cross, fire-engine ladder.
  const EXTRAS = {
    police: s => `<rect x="54" y="${s === 'car' ? 15 : 7}" width="16" height="6" rx="2" fill="#2f6bff"/><rect x="62" y="${s === 'car' ? 15 : 7}" width="8" height="6" rx="2" fill="#ff3b3b"/>` +
      `<rect x="10" y="42" width="105" height="4" fill="#2f6bff"/>`,
    taxi: () => `<rect x="54" y="13" width="18" height="8" rx="2" fill="#fff" stroke="${LINE}"/><text x="63" y="19.5" font-size="6" text-anchor="middle" font-weight="700" fill="#222" font-family="sans-serif">TAXI</text>` +
      `<rect x="10" y="44" width="105" height="3" fill="url(#chk)"/>`,
    ambulance: () => `<rect x="44" y="6" width="14" height="7" rx="2" fill="#2f6bff"/><path d="M28 34 h6 v-6 h6 v6 h6 v6 h-6 v6 h-6 v-6 h-6z" fill="#e63946"/>` +
      `<rect x="8" y="44" width="105" height="3" fill="#e63946"/>`,
    ladder: () => `<path d="M8 8 H76 M8 3 H76" stroke="#d9d9de" stroke-width="2.5"/>` +
      [12, 22, 32, 42, 52, 62, 72].map(x => `<path d="M${x} 3 V8" stroke="#d9d9de" stroke-width="2"/>`).join('') + `<rect x="84" y="18" width="10" height="6" rx="2" fill="#2f6bff"/>`
  };

  // Santa-style sleigh, facing right, for the Christmas world (the rider is an emoji placed on top by the game).
  window.sleighSVG = function (color = '#d62839') {
    return `<svg viewBox="0 0 120 70" aria-hidden="true">` +
      `<path d="M6 62 H96 Q112 62 112 50 Q112 42 104 42" fill="none" stroke="#ffd166" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M24 62 V54 M78 62 V54" stroke="#ffd166" stroke-width="3"/>` +
      body('M8 54 Q4 30 14 22 Q20 18 24 26 L30 38 L84 38 Q96 38 98 30 L104 30 Q104 54 84 54 Z', color) +
      `<path d="M14 24 Q18 36 30 40 L84 40" fill="none" stroke="#ffd166" stroke-width="2.5"/>` +
      `<path d="M30 46 h50" stroke="#ffd166" stroke-width="2" stroke-dasharray="4 4"/>` +
      `<rect x="10" y="12" width="14" height="12" rx="2" fill="#3fbf6a" stroke="${LINE}"/><path d="M17 12 V24 M10 18 H24" stroke="#ffd166" stroke-width="2"/></svg>`;
  };

  window.vehicleSVG = function ({ type, color, extra, box, roof }) {
    const sh = SHAPES[type] || SHAPES.car;
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">` +
      `<defs><pattern id="chk" width="6" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#222"/><rect x="3" width="3" height="3" fill="#fff"/></pattern></defs>` +
      sh.draw(color, { box, roof }) + (extra && EXTRAS[extra] ? EXTRAS[extra](type) : '') +
      sh.wheels.map(w => wheel(...w)).join('') + `</svg>`;
  };
})();

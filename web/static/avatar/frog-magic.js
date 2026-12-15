// frog-magic.js: HER MAGIC, the page's (HER FROG CHANGE, UPDATE 31 of the frog, 26 Nov 2026, E), drawn on two canvases of the frog's page:
// one under her and the frog (the sparkles behind them), one over them (the sparkles in front of them, and the light in their outlines:
// UPDATE 10 of the behaviour round, below). Albert on part 2: "the effects are still kind of lame, and it kind of feels super repetitive, for the
// stars. So make sure that the stars are not as repetitive. And they don't look all the same, and also in general the effect, the way the
// stars move toward her and then pop out, is kind of lame. How they like blip, and the end that's fine, but yeah, just rework the effect so
// it looks better ... the transform back effect again has the same issue."
// What it takes from good changes (the report of UPDATE 31 says more):
//   magical-girl transformations  the light rises from the feet and goes round the body, the body is lost in one bright soft light at
//                                 the height of it, the new shape is left standing in glitter
//   fairy dust                    a few large sparkles among very many small ones, each of its own shape, twinkling at its own rate and
//                                 turning its own way, growing and shrinking as it twinkles in and out, falling slowly and fluttering, fading
//                                 where they fall
//   cartoon and game "poof"       the swap inside the brightest picture, the new shape there as the light clears
//   effects animation             a gathering, one climax, a long falling off; nothing evenly spaced, nothing in step, every sparkle
//                                 easing in and out over several pictures (never there in one picture and gone the next)
// A swap: { at (seconds of the page's clock: the very picture of the swap), x (page px: the middle of who is there just before it), from
// ('her' | 'frog': whose size the magic starts at; it always ends at hers or is hers), seed }. Every number comes from the swap's seed
// (never Math.random): any picture can be drawn at any moment, forward or back, and is the same each time.
// frogMagic({ stage, W, H, unit, feetY, ratio }) -> { set(swaps), draw(t, seen), canvases, kinds(t), pace, LEAD, rise, morph, fade };
// unit: page px of her unit, feetY: her floor's line, ratio: canvas pixels to a page pixel; seen: { her, frog }, the canvases her picture
// and the frog's are drawn in (its light reads them). The change's length: PACE below.
//
// THE LIGHT: HER OUTLINE TURNS INTO THE FROG'S (his pick, UPDATE 10 of the behaviour round, Sat 28 Nov 2026: "I like the option three"; the
// ellipse, the uneven light and no big light, his other options of UPDATE 6, are in git at bda97c8). The light in the exact outline of who
// goes (what its canvas has drawn, read back each picture), rising from its feet, white at its heart, her eyes' cyan and her blue at its
// edge, a soft glow just outside it, and covering it; then it changes shape into the exact outline of who comes, where it will be and
// turned as it will be (the two outlines' distance fields blended: a change of shape, never one picture fading into the other) over `morph`
// seconds; then that light fades (FADE) and who comes is there. A swap's `at` is its reveal and its peak is `morph` before it: from the
// peak who goes is hidden and who comes is drawn hidden (the page's part), so that both pictures are there for their outlines.
//
// THE CHANGE SHORTER (UPDATE 10, his words: "the transformation might be little too long, so make sure that the process of her like lighting
// up and turning into a frog should be like shorter"). From the light's first light to the reveal it was 1.25 s (its rise 0.85 s to its
// peak, its change of shape 0.4 s), the sparkles from 1.4 s. He picked B of the two levels shown (UPDATE 14, 28 Nov; A, a third shorter,
// is in git at 37463bb): about half, 0.65 s, its rise 0.383 s and its change of shape 0.267 s (8 pictures: it reads as one change, never a
// cut), the sparkles beginning with the light (LEAD: its first light, seconds before the reveal, every time from here: her.js reads it
// from the page, never a copied number), its fade after the reveal as it was (FADE).
export const PACE = { name: 'b', rise: 0.65 - 8 / 30, morph: 8 / 30, lead: 0.65 };
export const FADE = 0.46;                                        // (its fade after the reveal, seconds: as it was)
const RISE0 = 0.85, UP0 = 0.22;                                  // (the rise it had, and its core's climb to its peak within it: scaled to the pace's rise)
const TILT = 0.2;                                                // (her floor seen a little from above: what is nearer is that much lower)
const COLOURS = { white: [244, 255, 255], pale: [214, 236, 255], cyan: [150, 236, 240], teal: [98, 228, 223], blue: [118, 173, 252] };
const ease = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
const easeOut = (u) => { u = Math.min(1, Math.max(0, u)); return 1 - (1 - u) * (1 - u); };
// (chance numbers, the same at every run, for a seed, a sparkle and a salt)
function chance(seed, k, salt) {
  let h = Math.imul((seed * 7919 + k * 104729) | 0, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b);
  h ^= h >>> 15; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 13; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const pick = (u, list) => list[Math.min(list.length - 1, Math.floor(u * list.length))];
const smooth = (e0, e1, x) => { const u = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return u * u * (3 - 2 * u); };
// (an exact distance transform, Felzenszwalb and Huttenlocher's, along one line: d[q], the squared distance to the nearest cell whose f
// is 0, f being 0 or very far)
function edt1(f, n, d, v, z) {
  let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
    k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
}
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(4)})`;
const whiter = (c, k) => c.map((v) => Math.round(v + (255 - v) * k));

// ---- the sparkles' drawings: each kind in several shapes, each shape in several of her colours, drawn once (a soft glow under a
// shape that is whiter at its heart) and laid on the canvases turned, sized and as bright as each sparkle is at each picture ----
const SHAPES = {
  // four-pointed stars of different proportions: [its long arms, its short arms, how thin its waist is, little arms between (0: none)]
  star4: [[1, 0.62, 0.11, 0], [1, 1, 0.085, 0], [1, 0.8, 0.15, 0], [1, 0.48, 0.07, 0], [1, 0.9, 0.1, 0.42], [1, 0.7, 0.12, 0.3]],
  // five-pointed stars: [inner radius, roundness]
  star5: [[0.42, 0.06], [0.5, 0.1], [0.36, 0.04]],
  // thin cross glints: [the short ray's length, the rays' width, little diagonal rays (0: none)]
  glint: [[1, 0.055, 0], [0.62, 0.05, 0], [0.85, 0.045, 0.4]],
  ring: [[0.055], [0.04]],
  streak: [[1]],
  dot: [[1]],
  dust: [[1]],
};
function drawShape(g, kind, s, R, c) {
  const hot = whiter(c, 0.62);
  g.save();
  // (the glow round it, soft)
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, R * (kind === 'dust' || kind === 'dot' ? 1 : 0.95));
  glow.addColorStop(0, rgba(c, kind === 'dust' ? 0.55 : kind === 'dot' ? 0.5 : 0.3));
  glow.addColorStop(0.35, rgba(c, kind === 'dust' || kind === 'dot' ? 0.22 : 0.12));
  glow.addColorStop(1, rgba(c, 0));
  g.fillStyle = glow; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
  g.shadowColor = rgba(c, 0.9); g.shadowBlur = R * 0.28;
  g.fillStyle = rgba(hot, 1); g.strokeStyle = rgba(hot, 1);
  const r = R * 0.58;                                              // (the shape's own reach inside its drawing)
  if (kind === 'star4') {
    const [ay, ax, w, d] = s;
    const star = (L1, L2, wide) => {
      g.beginPath();
      g.moveTo(0, -r * L1);
      g.quadraticCurveTo(r * wide, -r * wide, r * L2, 0);
      g.quadraticCurveTo(r * wide, r * wide, 0, r * L1);
      g.quadraticCurveTo(-r * wide, r * wide, -r * L2, 0);
      g.quadraticCurveTo(-r * wide, -r * wide, 0, -r * L1);
      g.closePath(); g.fill();
    };
    star(ay, ax, w);
    if (d) { g.save(); g.rotate(Math.PI / 4); star(d, d, w * 0.7); g.restore(); }
  } else if (kind === 'star5') {
    const [inner, round] = s;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.86 * inner : r * 0.86;
      if (i) g.lineTo(rr * Math.cos(a), rr * Math.sin(a)); else g.moveTo(rr * Math.cos(a), rr * Math.sin(a));
    }
    g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * round; g.fill(); g.stroke();
  } else if (kind === 'glint') {
    const [short, wide, d] = s;
    const ray = (len, w, turn) => {
      g.save(); g.rotate(turn); g.beginPath();
      g.moveTo(0, -r * len); g.lineTo(r * w, 0); g.lineTo(0, r * len); g.lineTo(-r * w, 0); g.closePath(); g.fill();
      g.restore();
    };
    ray(1.05, wide, 0); ray(1.05 * short, wide, Math.PI / 2);
    if (d) { ray(d, wide * 0.8, Math.PI / 4); ray(d, wide * 0.8, -Math.PI / 4); }
    g.shadowBlur = 0; g.fillStyle = rgba(whiter(c, 0.85), 1); g.beginPath(); g.arc(0, 0, r * 0.1, 0, Math.PI * 2); g.fill();
  } else if (kind === 'ring') {
    // (a soft ring: a band of light without an edge, never an outlined bubble)
    g.shadowBlur = 0;
    const band = g.createRadialGradient(0, 0, r * (0.82 - s[0] * 2.2), 0, 0, r * (0.82 + s[0] * 2.2));
    band.addColorStop(0, rgba(c, 0)); band.addColorStop(0.5, rgba(whiter(c, 0.35), 0.55)); band.addColorStop(1, rgba(c, 0));
    g.fillStyle = band; g.beginPath(); g.arc(0, 0, r * (0.82 + s[0] * 2.2), 0, Math.PI * 2); g.fill();
  } else if (kind === 'streak') {
    // (a thin streak of light: drawn round in a square drawing, laid stretched up: lay())
    const core = g.createRadialGradient(0, 0, 0, 0, 0, r);
    core.addColorStop(0, rgba(whiter(c, 0.85), 1)); core.addColorStop(0.35, rgba(hot, 0.7)); core.addColorStop(1, rgba(c, 0));
    g.shadowBlur = 0; g.fillStyle = core; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  } else {
    const core = g.createRadialGradient(0, 0, 0, 0, 0, r * (kind === 'dust' ? 0.42 : 0.5));
    core.addColorStop(0, rgba(whiter(c, 0.9), 1)); core.addColorStop(0.5, rgba(hot, 0.85)); core.addColorStop(1, rgba(c, 0));
    g.shadowBlur = 0; g.fillStyle = core; g.beginPath(); g.arc(0, 0, r * 0.5, 0, Math.PI * 2); g.fill();
  }
  // (a whiter heart: the shape again, smaller, without its glow)
  if (kind === 'star4' || kind === 'star5') {
    g.shadowBlur = 0; g.globalAlpha = 0.85; g.fillStyle = rgba(whiter(c, 0.92), 1); g.scale(0.5, 0.5); g.globalCompositeOperation = 'lighter';
    if (kind === 'star4') {
      const [ay, ax, w] = s;
      g.beginPath(); g.moveTo(0, -r * ay); g.quadraticCurveTo(r * w, -r * w, r * ax, 0); g.quadraticCurveTo(r * w, r * w, 0, r * ay);
      g.quadraticCurveTo(-r * w, r * w, -r * ax, 0); g.quadraticCurveTo(-r * w, -r * w, 0, -r * ay); g.closePath(); g.fill();
    } else {
      g.beginPath(); g.arc(0, 0, r * 0.36, 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
}
function makeDrawings() {
  const out = {};
  for (const [kind, shapes] of Object.entries(SHAPES)) {
    out[kind] = shapes.map((s) => Object.fromEntries(Object.entries(COLOURS).map(([name, c]) => {
      const N = kind === 'dust' || kind === 'dot' ? 64 : 160, R = N / 2;
      const cv = document.createElement('canvas'); cv.width = cv.height = N;
      const g = cv.getContext('2d'); g.translate(R, R); drawShape(g, kind, s, R, c);
      return [name, cv];
    })));
  }
  return out;
}

// ---- one swap's sparkles: their kinds, shapes, colours, sizes, births, lives, ways and twinkles, from its seed ----
// (how many of each kind: many small, few large)
const RISE = { dust: 46, dot: 19, star4: 15, star5: 9, glint: 13, ring: 1, streak: 14 };
const SETTLE = { dust: 44, dot: 15, star4: 10, star5: 7, glint: 9, ring: 1 };
const SIZE = { dust: [0.0055, 0.011], dot: [0.011, 0.02], star4: [0.03, 0.072], star5: [0.026, 0.05], glint: [0.04, 0.085], ring: [0.03, 0.05], streak: [0.012, 0.02] };      // (her units: each drawing's half width)
const HUES = { dust: ['white', 'pale', 'cyan', 'blue', 'teal', 'white'], dot: ['white', 'cyan', 'pale', 'teal'], star4: ['white', 'cyan', 'pale', 'white', 'teal'],
  star5: ['white', 'pale', 'cyan'], glint: ['white', 'cyan', 'white', 'pale'], ring: ['cyan', 'blue', 'teal'], streak: ['pale', 'cyan', 'white', 'teal'] };
// (each kind's twinkle: its rate in a second from, to, and how deep it goes from, to; slow enough to be a twinkle, never a blink)
const TWINKLE = { dust: [2.5, 6, 0.4, 0.75], dot: [1.5, 4, 0.3, 0.55], star4: [1.0, 2.8, 0.2, 0.42], star5: [0.9, 2.5, 0.2, 0.38], glint: [1.6, 4.2, 0.5, 0.85], ring: [0, 0, 0, 0], streak: [0, 0, 0, 0] };
// (LEAD: the light's first light, seconds before the reveal: the sparkles begin with it, UPDATE 10; it was 1.4 s, 0.15 s before the light)
function sparklesOf(swap, LEAD) {
  const { at: T, seed } = swap, list = [];
  const frog = swap.from === 'frog';
  let k = 0;
  const h = (salt) => chance(seed, k, salt);
  const common = (kind) => {
    const [s0, s1] = SIZE[kind], [f0, f1, d0, d1] = TWINKLE[kind];
    return { kind, shape: Math.floor(h(1) * SHAPES[kind].length), hue: pick(h(2), HUES[kind]),
      size: s0 + (s1 - s0) * Math.pow(h(3), 1.8),                 // (most of them small)
      rot0: h(4) * Math.PI * 2, spin: (h(5) < 0.5 ? -1 : 1) * (kind === 'star4' || kind === 'star5' ? 0.3 + 1.9 * h(6) : kind === 'glint' ? 0.5 * h(6) : 0),
      tf: f0 + (f1 - f0) * h(7), tph: h(8), tdeep: d0 + (d1 - d0) * h(9), flareF: 0.35 + 0.9 * h(10), flarePh: h(11), flare: kind === 'star4' || kind === 'star5' || kind === 'glint' ? 0.3 + 0.5 * h(12) : 0 };
  };
  // the light rising from her floor round her (or round the frog, widening to her size as it rises), each on its own loose spiral
  for (const [kind, n] of Object.entries(RISE)) for (let i = 0; i < n; i++, k++) {
    const c = common(kind);
    const born = T - LEAD + (LEAD - 0.14) * (1 - Math.pow(1 - h(20), 1.5));      // (more of them as the swap nears)
    const life = Math.max(0.4, Math.min(0.55 + 0.7 * h(21), T + 0.32 - born));
    const dir = h(22) < 0.78 ? 1 : -1;
    list.push({ ...c, way: 'rise', born, life, fadeIn: 0.16 + 0.2 * h(23), fadeOut: Math.min(0.2 + 0.25 * h(24), life * 0.5),
      a0: h(25) * Math.PI * 2, w: dir * (1.4 + 2.2 * h(26)),
      r0: frog ? 0.14 + 0.13 * h(27) : 0.27 + 0.22 * h(27), r1: 0.24 + 0.24 * h(28),
      y0: 0.02 + 0.12 * h(29), y1: (frog ? 0.4 : 0.42) + 0.9 * h(30), rise: 0.75 + 0.6 * h(31), wob: 0.04 + 0.08 * h(32), wobF: 0.4 + 0.8 * h(33), wobPh: h(34),
      });
    if (kind === 'streak') {                                       // (a streak: up fast from her floor, turning slowly round them)
      const q = list[list.length - 1];
      q.born = T - 0.75 * LEAD + 0.68 * LEAD * Math.pow(h(36), 0.8); q.life = 0.38 + 0.32 * h(37); q.fadeIn = 0.12; q.fadeOut = 0.2;      // (as it was, 1.05 to 0.1 s before the reveal with a LEAD of 1.4, in the same share of a shorter one)
      q.w = dir * (0.4 + 0.6 * h(38)); q.y0 = -0.02; q.y1 = q.y0 + (1.1 + 0.9 * h(39)) * q.life * (frog ? 0.85 : 1); q.rise = 1; q.wob = 0.02;
      q.len = 0.1 + 0.16 * h(54);
    }
    if (kind === 'ring') { const q = list[list.length - 1]; q.life = Math.min(q.life, 0.75); q.fadeOut = Math.min(q.fadeOut, q.life * 0.6); }
  }
  // the glitter left in the light, settling: drifting out a little and down, fluttering, twinkling away slowly, some onto her floor
  for (const [kind, n] of Object.entries(SETTLE)) for (let i = 0; i < n; i++, k++) {
    const c = common(kind);
    const born = T - 0.05 + 0.4 * Math.pow(h(40), 1.3);
    const life = (kind === 'dust' ? 1.1 : 0.9) + 1.5 * h(41);
    const up = 0.08 + 1.02 * h(42);                                 // (how high in her it is left: her units over her floor)
    const across = (h(43) - 0.5) * 2 * (0.16 + 0.3 * Math.sin(Math.PI * Math.min(1, up / 1.1)) ** 0.6);
    list.push({ ...c, way: 'settle', born, life: kind === 'ring' ? 0.7 + 0.3 * h(41) : life, fadeIn: 0.16 + 0.18 * h(44), fadeOut: Math.min(0.4 + 0.55 * h(45), (kind === 'ring' ? 0.7 : life) * 0.6),
      x0: across, y0: up, depth: (h(46) - 0.5) * 0.5, vx: across * (0.25 + 0.6 * h(47)), vy: -0.05 + 0.35 * h(48), drag: 0.35 + 0.35 * h(49),
      fall: (kind === 'dust' ? 0.035 : 0.06) + 0.15 * h(50), flut: 0.006 + 0.026 * h(51), flutF: 0.45 + 1.1 * h(52), flutPh: h(53) });
  }
  return list;
}
// (where a sparkle is, how big and how bright, a seconds after its birth; null: not drawn)
function sparkleAt(p, a, X, unit, feetY) {
  if (a < 0 || a > p.life) return null;
  const env = ease(a / p.fadeIn) * (1 - ease((a - (p.life - p.fadeOut)) / p.fadeOut));
  let bright = env;
  if (bright <= 0.002) return null;
  const tw = p.tdeep ? 1 - p.tdeep * Math.pow(0.5 - 0.5 * Math.cos(Math.PI * 2 * (p.tf * a + p.tph)), 1.4) : 1;
  const flare = p.flare ? p.flare * Math.pow(Math.max(0, Math.sin(Math.PI * 2 * (p.flareF * a + p.flarePh))), 6) : 0;
  // (as it comes and goes it grows and shrinks as well as brightening and dimming: a sparkle twinkles in and out, it never greys)
  let x, y, z, s = p.size * (1 + 0.55 * flare) * (p.kind === 'streak' || p.kind === 'ring' ? 1 : 0.45 + 0.55 * env), rot = p.rot0 + p.spin * a;
  if (p.way === 'rise') {
    const u = a / p.life, k = p.kind === 'streak' ? u : 1 - Math.pow(1 - Math.min(1, u * p.rise), 1.7);
    const r = (p.r0 + (p.r1 - p.r0) * k) * (1 + p.wob * Math.sin(Math.PI * 2 * (p.wobF * a + p.wobPh)));
    const ang = p.a0 + p.w * a;
    x = X + r * Math.cos(ang) * unit; z = r * Math.sin(ang);
    y = feetY - (p.y0 + (p.y1 - p.y0) * k) * unit + z * TILT * unit;
    s *= 1 + 0.15 * z / 0.4; bright *= 0.88 + 0.12 * Math.max(-1, Math.min(1, z / 0.35));
  } else {
    const e = p.drag * (1 - Math.exp(-a / p.drag));
    z = p.depth;
    x = X + (p.x0 + p.vx * e + p.flut * Math.sin(Math.PI * 2 * (p.flutF * a + p.flutPh))) * unit;
    const floor = feetY + z * TILT * unit;
    y = feetY - (p.y0 + p.vy * e) * unit + p.fall * (a - e) * unit + z * TILT * unit;
    if (y > floor) y = floor;                                       // (on her floor it lies where it fell, and twinkles away there)
    s *= 1 + 0.12 * z / 0.25;
  }
  if (p.kind === 'ring') s *= 1 + 0.7 * easeOut(a / p.life);       // (a soft ring opens slowly as it fades)
  const big = p.kind === 'star4' || p.kind === 'star5' || p.kind === 'glint';
  if (big) s *= p.kind === 'glint' ? 0.5 + 0.5 * tw : 0.62 + 0.38 * tw;      // (a star or a glint twinkles by its size: it opens and closes)
  return { x, y, z, s, rot, bright: bright * (big ? 0.82 + 0.18 * tw : tw) * (1 + 0.5 * flare) };
}

export function frogMagic({ stage, W, H, unit, feetY, ratio = 1 }) {
  const P = PACE, { rise, morph, lead: LEAD } = P, kr = rise / RISE0, UP = UP0 * kr;      // (its rise's parts in the share they had of 0.85 s)
  const layer = (z) => {
    const cv = document.createElement('canvas');
    cv.width = Math.round(W * ratio); cv.height = Math.round(H * ratio);
    cv.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;z-index:${z}`;
    stage.append(cv);
    return cv;
  };
  const back = layer(0), front = layer(6);
  const gb = back.getContext('2d'), gf = front.getContext('2d');
  const drawings = makeDrawings();
  let swaps = [];
  const set = (list) => { swaps = (list || []).filter((s) => s && Number.isFinite(s.at) && Number.isFinite(s.x)).map((s) => ({ ...s, sparkles: sparklesOf(s, LEAD) })); };
  function lay(g, p, q) {
    const cv = drawings[p.kind][p.shape][p.hue], half = q.s * unit * 1.72;       // (the shape's reach is 0.58 of its drawing's half)
    if (half < 0.3 || q.bright <= 0.003) return;
    g.save(); g.globalAlpha = Math.min(1, q.bright); g.translate(q.x, q.y);
    if (p.kind === 'streak') { const tall = p.len * unit * 0.5 / 0.58; g.drawImage(cv, -half, -tall, half * 2, tall * 2); }
    else { g.rotate(q.rot); g.drawImage(cv, -half, -half, half * 2, half * 2); }
    g.restore();
  }
  // ---- its light, drawn cell by cell on a grid over the stage ----
  // (D: its depth inside its shape, her units, negative outside; S: how strong it is in each cell, 0..1; c: how white its heart is, 0..1; w:
  // how far it is dying, its white going to her eyes' cyan. Inside: her blue at its edge, cyan within, white at its heart; outside: a soft
  // glow just beyond its edge. Laid on the front canvas, over them)
  const cells = document.createElement('canvas'), gc = cells.getContext('2d');
  let cellsImage = null;
  const work = { n: 0 };
  function grids(n) {
    if (work.n < n) Object.assign(work, { n, mA: new Uint8Array(n), mB: new Uint8Array(n), sA: new Float32Array(n), sB: new Float32Array(n), t1: new Float32Array(n),
      D: new Float32Array(n), S: new Float32Array(n), g: new Float64Array(n) });
    return work;
  }
  function paintCells(G, D, S, c, w) {
    if (cells.width !== G.nx || cells.height !== G.ny) { cells.width = G.nx; cells.height = G.ny; cellsImage = null; }
    if (!cellsImage) cellsImage = gc.createImageData(G.nx, G.ny);
    const P = cellsImage.data, B = COLOURS.blue, C = COLOURS.cyan, Wh = [246, 255, 255];
    for (let i = 0, n = G.nx * G.ny; i < n; i++) {
      const d = D[i], s = S[i], o = i * 4;
      if (s <= 0.002) { P[o + 3] = 0; continue; }
      let r, g, b, al;
      if (d >= 0) {
        const e = smooth(0, 0.012, d), heart = smooth(0.008, 0.05, d) * c * (1 - 0.85 * w);
        r = B[0] + (C[0] - B[0]) * e; g = B[1] + (C[1] - B[1]) * e; b = B[2] + (C[2] - B[2]) * e;
        r += (Wh[0] - r) * heart; g += (Wh[1] - g) * heart; b += (Wh[2] - b) * heart;
        al = s * (0.78 + 0.22 * smooth(0, 0.008, d));
      } else {
        const k = smooth(0, 0.05, -d);
        r = C[0] + (B[0] - C[0]) * k; g = C[1] + (B[1] - C[1]) * k; b = C[2] + (B[2] - C[2]) * k;
        al = s * 0.5 * Math.exp(d / 0.02);
      }
      P[o] = r; P[o + 1] = g; P[o + 2] = b; P[o + 3] = Math.round(255 * Math.min(1, al));
    }
    gc.putImageData(cellsImage, 0, 0);
    gf.save(); gf.globalCompositeOperation = 'source-over'; gf.imageSmoothingEnabled = true; gf.imageSmoothingQuality = 'high';
    gf.drawImage(cells, G.x0, G.y0, G.nx * G.cs, G.ny * G.cs); gf.restore();
  }
  // ---- the outline light ----
  // (what a canvas has drawn just now, on a grid of cells: 1 where it is drawn (alpha 128 and up), and its lowest and highest point, her
  // units up from her floor. Its page draws it in the same step as the light, so its picture is there to be read)
  const maskCanvas = document.createElement('canvas'), gm = maskCanvas.getContext('2d', { willReadFrequently: true });
  const boxOf = (cv) => { const r = cv.getBoundingClientRect(), o = stage.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.width, r.height]; };
  function maskOf(cv, G, into) {
    const [x, y, bw, bh] = boxOf(cv);
    if (maskCanvas.width !== G.nx || maskCanvas.height !== G.ny) { maskCanvas.width = G.nx; maskCanvas.height = G.ny; }
    gm.clearRect(0, 0, G.nx, G.ny); gm.imageSmoothingEnabled = true; gm.imageSmoothingQuality = 'high';
    gm.drawImage(cv, (x - G.x0) / G.cs, (y - G.y0) / G.cs, bw / G.cs, bh / G.cs);
    const A = gm.getImageData(0, 0, G.nx, G.ny).data;
    let n = 0, top = -1, low = -1, left = Infinity, right = -1;
    for (let r = 0; r < G.ny; r++) for (let k = 0, i = r * G.nx; k < G.nx; k++, i++) {
      const on = A[i * 4 + 3] >= 128 ? 1 : 0; into[i] = on;
      if (on) { n++; if (top < 0) top = r; low = r; if (k < left) left = k; if (k > right) right = k; }
    }
    return n ? { n, top: (feetY - (G.y0 + top * G.cs)) / unit, low: (feetY - (G.y0 + (low + 1) * G.cs)) / unit, left: G.x0 + left * G.cs, right: G.x0 + (right + 1) * G.cs } : null;
  }
  function sampleAt(F, G, x, y) {                                // (a grid's value at a page point, between its cells; beyond it: far outside)
    const gx = (x - G.x0) / G.cs - 0.5, gy = (y - G.y0) / G.cs - 0.5, ix = Math.floor(gx), iy = Math.floor(gy);
    if (ix < 0 || iy < 0 || ix >= G.nx - 1 || iy >= G.ny - 1) return 1;
    const fx = gx - ix, fy = gy - iy, i = iy * G.nx + ix;
    return (F[i] * (1 - fx) + F[i + 1] * fx) * (1 - fy) + (F[i + G.nx] * (1 - fx) + F[i + G.nx + 1] * fx) * fy;
  }
  function distanceTo(mask, want, G, out) {                      // (each cell's distance, in cells, to the nearest cell whose mask is `want`)
    const { nx, ny } = G, Q = work.g, L = Math.max(nx, ny) + 2;
    if (!work.f || work.f.length < L) Object.assign(work, { f: new Float64Array(L), d: new Float64Array(L), v: new Int32Array(L), z: new Float64Array(L + 1) });
    const { f, d, v, z } = work;
    for (let i = 0; i < nx * ny; i++) Q[i] = mask[i] === want ? 0 : 1e20;
    for (let x = 0; x < nx; x++) { for (let y = 0; y < ny; y++) f[y] = Q[y * nx + x]; edt1(f, ny, d, v, z); for (let y = 0; y < ny; y++) Q[y * nx + x] = d[y]; }
    for (let y = 0, o = 0; y < ny; y++, o += nx) { for (let x = 0; x < nx; x++) f[x] = Q[o + x]; edt1(f, nx, d, v, z); for (let x = 0; x < nx; x++) out[o + x] = Math.sqrt(d[x]); }
  }
  function sdfOf(mask, G, out) {                                 // (how far each cell is from the outline, her units: negative inside)
    distanceTo(mask, 1, G, out); distanceTo(mask, 0, G, work.t1);
    const k = G.cs / unit;
    for (let i = 0, n = G.nx * G.ny; i < n; i++) out[i] = (mask[i] ? 0.5 - work.t1[i] : out[i] - 0.5) * k;
  }
  // Before its peak, in the outline of who goes: a light rising from its feet to its top (from `rise` seconds before its peak: its front a
  // brighter band), then its core (UP, to its peak, white at its heart); from its peak to its reveal (`morph`) its shape changes from who
  // goes to who comes, at its full strength; from its reveal, in the outline of who comes, it fades (FADE) and its white goes to cyan. Its
  // rise's parts keep the shares of it they had when it was 0.85 s (kr). Its grid: both canvases' boxes, 220 cells to her unit.
  function outline(s, t, seen) {
    // (seconds from its reveal and from its peak; a millionth early, as her.js and the page take each moment: a picture's moment may lie
    // a hair under it)
    const a = t - s.at + 1e-6, ap = a + morph;
    if (ap < -rise - 0.01 || a > FADE + 0.02 || !seen) return;
    const fromHer = s.from !== 'frog', src = fromHer ? seen.her : seen.frog, dst = fromHer ? seen.frog : seen.her;
    let needA = a < 0, needB = ap >= 0;
    if ((needA && !src) || (needB && !dst)) return;
    const boxes = [needA ? boxOf(src) : null, needB ? boxOf(dst) : null].filter(Boolean);
    const x0 = Math.max(0, Math.min(...boxes.map((b) => b[0]))), y0 = Math.max(0, Math.min(...boxes.map((b) => b[1])));
    const x1 = Math.min(W, Math.max(...boxes.map((b) => b[0] + b[2]))), y1 = Math.min(H, Math.max(...boxes.map((b) => b[1] + b[3])));
    const cs = unit / 220, G = { x0, y0, cs, nx: Math.max(1, Math.ceil((x1 - x0) / cs)), ny: Math.max(1, Math.ceil((y1 - y0) / cs)) };
    const w = grids(G.nx * G.ny), n = G.nx * G.ny, D = w.D, S = w.S;
    let A = needA ? maskOf(src, G, w.mA) : null, B = needB ? maskOf(dst, G, w.mB) : null;
    // (if one of the two has nothing drawn on this picture, the light keeps the other's outline rather than going out for a picture)
    if (needA && needB && (!A || !B)) { if (!A && !B) return; if (!A) { A = B; w.mA.set(w.mB); } else { B = A; w.mB.set(w.mA); } }
    if ((needA && !A) || (needB && !B)) return;
    if (needA) sdfOf(w.mA, G, w.sA);
    if (needB) sdfOf(w.mB, G, w.sB);
    let c = 1, dying = 0;
    if (ap < 0) {
      c = Math.pow(ease((ap + UP) / UP), 1.5);
      const lit = 0.6 * ease((ap + rise) / (0.6 * kr)), band = 0.35 * ease((ap + rise) / (0.5 * kr)), front = A.low + (A.top + 0.06 - A.low) * ease((ap + rise) / (0.7 * kr));
      for (let r = 0; r < G.ny; r++) {
        const v = (feetY - (G.y0 + (r + 0.5) * G.cs)) / unit;
        const sr = Math.min(1, Math.max(c, lit * (1 - smooth(front - 0.05, front + 0.03, v)) + band * Math.exp(-(((v - front) / 0.035) ** 2))));
        for (let k = 0, i = r * G.nx; k < G.nx; k++, i++) { D[i] = -w.sA[i]; S[i] = sr; }
      }
    } else if (a < 0) {
      // (each outline first brought to the size the shape has just now, up from her floor and across from the swap's place, so that the
      // shape shrinks into the frog's or grows into hers as it changes, instead of one outline dying away from the top where the other is not)
      const k = ease(ap / morph), half = (M) => Math.max(0.04, Math.abs(M.left - s.x), Math.abs(M.right - s.x)) / unit;
      const hA = Math.max(0.05, A.top), hB = Math.max(0.05, B.top), xA = half(A), xB = half(B), h = hA + (hB - hA) * k, x = xA + (xB - xA) * k;
      const syA = hA / h, sxA = xA / x, syB = hB / h, sxB = xB / x, gA = Math.sqrt(syA * sxA), gB = Math.sqrt(syB * sxB);
      for (let r = 0; r < G.ny; r++) {
        const v = (feetY - (G.y0 + (r + 0.5) * G.cs)) / unit;
        for (let q = 0, i = r * G.nx; q < G.nx; q++, i++) {
          const u = (G.x0 + (q + 0.5) * G.cs - s.x) / unit;
          const dA = sampleAt(w.sA, G, s.x + u * sxA * unit, feetY - v * syA * unit) / gA, dB = sampleAt(w.sB, G, s.x + u * sxB * unit, feetY - v * syB * unit) / gB;
          D[i] = -((1 - k) * dA + k * dB); S[i] = 1;
        }
      }
    } else {
      dying = ease(a / FADE);
      for (let i = 0; i < n; i++) { D[i] = -w.sB[i]; S[i] = 1 - dying; }
    }
    paintCells(G, D, S, c, dying);
  }
  function draw(t, seen) {
    gb.setTransform(ratio, 0, 0, ratio, 0, 0); gf.setTransform(ratio, 0, 0, ratio, 0, 0);
    gb.clearRect(0, 0, W, H); gf.clearRect(0, 0, W, H);
    let shown = 0;
    for (const s of swaps) {
      const a = t - s.at;
      if (a < -LEAD - 0.05 || a > 3.2) continue;
      outline(s, t, seen);
      gb.globalCompositeOperation = gf.globalCompositeOperation = 'lighter';
      for (const p of s.sparkles) {
        const q = sparkleAt(p, t - p.born, s.x, unit, feetY);
        if (!q) continue;
        const g = q.z < 0 ? gb : gf;
        lay(g, p, q);
        shown++;
      }
      gb.globalCompositeOperation = gf.globalCompositeOperation = 'source-over';
    }
    return shown;
  }
  // (for checks: how many of each kind are drawn at t, and how bright the core is)
  function kinds(t) {
    const out = {};
    for (const s of swaps) for (const p of s.sparkles) if (sparkleAt(p, t - p.born, s.x, unit, feetY)) out[p.kind] = (out[p.kind] || 0) + 1;
    return out;
  }
  // (pace: its name; LEAD: its first light, seconds before a reveal (the sparkles begin with it); rise: to its peak; morph: its change of
  // shape, peak to reveal; fade: after the reveal)
  return { set, draw, kinds, canvases: [back, front], pace: P.name, LEAD, rise, morph, fade: FADE };
}

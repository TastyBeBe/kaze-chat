// frog-trip.js: HER LSD TRIP, from her menu (kaze-player-138, 12 Dec 2026). The brief: "The LSD frog in her menu on the Mac (desk.html) and
// on the phone (the home screen's float.html) ... The whole sequence as on frog-change.html: the tab, her trip with the LSD pupils, her change
// into the frog, the frog's own moves and sounds, her way back. Started from the menu, ending cleanly by itself and when he closes it or picks
// something else; sounds only when her sound is on." Albert, 11 Dec: "the LSD is like one of my favorite animations, so it needs to work."
//
// frog-change.html's scene, its approved look and moves (UPDATE 31 of the frog; UPDATE 10 and 14 of the behaviour round), on her own page:
// her frog A9 alive (frog-rig.js), its plan after the swap, her magic (frog-magic.js), the frog's body in her depth (kaze.frogDepth), her
// glitches held and her place and turn when she is back (her.js HER FROG CHANGE). It begins whenever her activity 'frog' begins (her menu's
// "LSD trip", menu.js; and by herself every 20 to 40 minutes on screen, life.js trip clock, 17 Dec 2026), on her own clock, live or in a film, and goes with her pictures (her.js
// kaze.onPicture: the frog before her picture, as frog-change.html draws it first; her magic after it, reading both pictures).
//
// ONE WebGL CONTEXT (docs/CHARACTER.md point 10; Kaze main, 11 Dec: "NO second WebGL context on the phone"): the frog is drawn with her
// renderer (her.js HER FROG ON HER OWN RENDERER, options.host = kaze.share()), its own canvas a 2D one. It is made with her page and kept for
// its whole life, its shaders made with its first picture then (her.js draw's warm-up), so nothing is made later; her magic is 2D canvases.
//
// makeFrogTrip({ kaze, herEl, host, under, over, scale, samples, free, room }) -> { ready (a promise: the frog made), end(why), state(), log }
//   kaze      her body, made with options.frogTab
//   herEl     her container: the frog's box goes into its parent (whose pixels are "stage pixels" here), just under her
//   host      an element that is neither scaled nor turned and lies over her container on the screen: her magic's two layers go into it,
//             the one under her and the frog before `under`, the one over them after `over` (float.html: #space, #stage, #stage;
//             desk.html: #stage, her container, her container)
//   scale     () => her body's scale just now (her stage pixels: one of her units is 270 * scale / 1.62 of them)
//   samples   her picture's samples (the frog's are the same)
//   free      () => whether her trip may go on (her page: she is shown, not in the dock, not being sized)
//   room      () => [left, right]: where on her container's parent the frog can be seen (the screen), stage pixels
// Ends: by itself once her way out is over (her magic's glitter gone too); at once (she is drawn again where she is, the frog and the magic
// gone, her activity ended) when her page says she may not go on, his hand takes her, her loop slept, or she is no longer on her floor;
// picked away from her menu before her magic began, her body finishes it its own way without the frog (her way in, then her way out); picked
// away later, as at once, and her body goes on to what he picked.
import { createKaze } from '/static/avatar/her.js';
import { PAINT } from '/static/avatar/paint.js';
import { frogMagic, PACE, FADE } from '/static/avatar/frog-magic.js';

const SHIFT = PACE.morph;                   // (the light's change of shape before each swap: frog-change.html SHIFT)
const WAY_IN = 11.2;                        // (her way in, frog_in, seconds from its start to the light's peak)
const HER_FEET = 0.0027, FROG_START = HER_FEET, GROW = 0.014, K = 0.3;      // (frog-change.html: her ankles' middle; the frog's start; its depth's ink; its brush)
const GLITTER = 3.2;                        // (frog-magic.js draw: a swap's sparkles are drawn until this long after it)
const PRE = 3;                              // (the frog's life is taken along with hers from this long before its plan)
const DEG = 180 / Math.PI, wrapDeg = (d) => d - 360 * Math.round(d / 360);
// THE FROG'S PLAN (frog-change.html AFTER, UPDATE 31): it shakes itself, turns to the picture's right and hops, looks at you, hops on, turns
// round in the air, croaks, hops back, catches a fly and croaks. `turn`: turnL, as approved; turnR (its mirror) only where the frog would
// otherwise hop off the screen (her page's room), its hops then to the picture's left
const AFTER = (turn, fly) => [['idle', 0.4 + SHIFT], ['shake'], ['idle', 0.3], [turn], ['hop'], ['idle', 0.50], ['look'], ['hop'], ['idle', 0.40],
  ['turn180'], ['idle', 0.60], ['croak'], ['hop'], ['idle', 0.60], [fly], ['croak'], ['idle', 16 / 30 + SHIFT]];

export function makeFrogTrip({ kaze, herEl, host, under, over, scale, samples = 2, free = () => true, room = null }) {
  if (!kaze || typeof kaze.share !== 'function' || typeof kaze.onPicture !== 'function' || !kaze.activities.includes('frog')) return null;
  const share = kaze.share();
  if (!share) return null;
  const log = [];                                                // (what happened, for checks: the last 200)
  const note = (what, more) => { log.push({ what, t: +(kaze.time || 0).toFixed(3), ...(more || {}) }); if (log.length > 200) log.splice(0, 100); };
  const stagePx = () => {                                        // (her container's left, top, width, height in its parent's pixels)
    const s = herEl.style, l = parseFloat(s.left), t = parseFloat(s.top);
    return [Number.isFinite(l) ? l : herEl.offsetLeft, Number.isFinite(t) ? t : herEl.offsetTop, herEl.offsetWidth, parseFloat(s.height) || herEl.offsetHeight];
  };
  const ratioNow = () => { const r = kaze.ratio(); return r && r.now > 0 ? r.now : 1; };

  // ---- the frog: frog-change.html's, at her size and her picture, drawn with her renderer; its box just under her container ----
  const box = document.createElement('div');
  box.className = 'kaze-frog';
  box.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none';
  herEl.parentNode.insertBefore(box, herEl);
  let size = scale(), CW = 200 * size;
  const layBox = () => {
    const [, top, , tall] = stagePx();
    box.style.top = `${top}px`; box.style.height = `${tall}px`; box.style.width = `${Math.ceil(CW)}px`;
  };
  layBox();
  // (17 Dec 2026, Albert: "the animation got interrupted out of nowhere ... it shouldn't get randomly interrupted") a page that slept
  // ends the trip; one slow picture of hers (a computer drawing her frog for the first time) is no sleep: the trip goes on from there
  let slept = false;
  document.addEventListener('visibilitychange', () => { if (document.hidden) slept = true; });
  let trip = null, pending = null, begun = null;                 // (the trip under way; her activity begun before the frog was made; the last one taken)
  // (its moments, told on its own clock, to her player on hers, only those of its plan: frog-change.html frogSound)
  const frogSound = (type, data) => {
    if (type !== 'frog' || !trip || !kaze.sounds || !kaze.sound || !data || !(data.t >= 0)) return;
    const d = { ...data };
    if (Number.isFinite(d.t)) d.t += trip.zero;
    if (Number.isFinite(d.at)) d.at += trip.zero;
    kaze.sounds.her('frog', d);
  };
  let frog = null, rig = null, CLIPS = {}, WAYS = [], depthOf = [], frogRatio = 0, herRatio = 0, lastFly = null, failed = null, gone = false;
  const ready = createKaze(box, { mode: 'app', model: 'frog-a9', eyeSheet: 'frog-a9-eyes-hers', mouthSheet: 'frog-a9-mouths', look: 'paint',
    centre: true, still: true, lift: 0, inner: 0, holoTall: kaze.tall, faces: false, wardrobe: false, fx: false, props: false, dress: false, lifeFaces: false,
    high: false, hair: 'hull', bodyLines: 'old', ears: true, scale: size, ratio: kaze.ratio().most || ratioNow(), samples, occ: false, skinGpu: false,
    sound: frogSound, host: share,
    brush: { cell: PAINT.cell * K, dots: [PAINT.dots[0] * K, PAINT.dots[1]], hatch: [PAINT.hatch[0] * K, PAINT.hatch[1]] } }).then((made) => {
    if (gone) { made.destroy(); return null; }                  // (her body went before its frog was made)
    const r = made.frogRig();
    const ways = r ? Object.keys(r.clips).filter((n) => /^fly\d+$/.test(n)).sort() : [];
    if (!r || !ways.length || !r.clips.turnL || !r.clips.hop || !r.clips.turn180) { made.destroy(); throw new Error('the frog has not its clips'); }
    herRatio = ratioNow();
    frogRatio = made.setRatio(herRatio);
    // (its first picture now, with her page: its shaders are made with it (her.js draw), never in the middle of her life on his phone)
    made.stepTo(0);
    made.seenFrom(0, null, 'draw');
    // (its body in her depth: frog-change.html frogDepthParts, its fill and its tail's first, each point pushed out across the picture)
    const FM = made.meshes();
    depthOf = [FM.fill, FM.tail && FM.tail[0]].filter(Boolean).map((mesh) => ({ mesh, out: new Float32Array(mesh.geometry.attributes.position.count * 3),
      index: mesh.geometry.index ? mesh.geometry.index.array : null }));
    frog = made; rig = r; CLIPS = r.clips; WAYS = ways;
    note('ready', { ratio: +frogRatio.toFixed(4), scale: size });
    return made;
  }).catch((error) => { failed = String((error && error.message) || error).slice(0, 200); box.remove(); note('failed', { failed }); return null; });

  function depthParts(dx) {
    return depthOf.map((d) => {
      d.mesh.updateMatrixWorld(true);
      const g = d.mesh.geometry, P = g.attributes.position.array, N = g.attributes.normal ? g.attributes.normal.array : null, e = d.mesh.matrixWorld.elements, o = d.out;
      for (let i = 0; i < o.length; i += 3) {
        const x = P[i], y = P[i + 1], z = P[i + 2];
        let nx = 0, ny = 0, nz = 0;
        if (N) {
          nx = e[0] * N[i] + e[4] * N[i + 1] + e[8] * N[i + 2]; ny = e[1] * N[i] + e[5] * N[i + 1] + e[9] * N[i + 2]; nz = e[2] * N[i] + e[6] * N[i + 1] + e[10] * N[i + 2];
          const l = Math.hypot(nx, ny, nz) || 1;
          nx *= GROW / l; ny *= GROW / l; nz = 0;
        }
        o[i] = e[0] * x + e[4] * y + e[8] * z + e[12] + dx + nx;
        o[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13] + ny;
        o[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14] + nz;
      }
      return { position: o, index: d.index };
    });
  }
  function planOf(list, from) {                                  // (frog-change.html's: each part's travel and turn carried on to the next)
    const out = [];
    let t = 0, x = from.x, z = from.z, h = from.h;
    for (const [name, seconds] of list) {
      const c = CLIPS[name], length = c.loop ? seconds : c.seconds;
      out.push({ name, from: t, to: t + length, loop: c.loop, x, z, h });
      t += length;
      const r = h * Math.PI / 180, [dx, dz] = c.travel || [0, 0];
      x += dx * Math.cos(r) + dz * Math.sin(r); z += -dx * Math.sin(r) + dz * Math.cos(r); h += c.heading || 0;
    }
    return out;
  }
  // (the plan from the way she faces, h0 degrees: turnL as approved, unless the frog would leave the screen that way and not the other)
  function setPlan(T, h0) {
    const make = (turn) => planOf(AFTER(turn, T.fly).filter(([name]) => CLIPS[name]), { x: FROG_START, z: 0, h: h0 });
    const off = (plan) => {                                      // (how far it would be drawn off the screen, stage pixels)
      if (!room) return 0;
      const [x0, x1] = room(), xs = plan.map((p) => T.herX + p.x * T.unit), half = 0.3 * T.unit;
      return Math.max(0, x0 - (Math.min(...xs) - half)) + Math.max(0, Math.max(...xs) + half - x1);
    };
    let plan = make('turnL'), mirror = false;
    if (CLIPS.turnR && off(plan) > 0) { const other = make('turnR'); if (off(other) < off(plan)) { plan = other; mirror = true; } }
    T.plan = plan; T.mirror = mirror; T.end = plan[plan.length - 1];
    T.length = T.end.to;                                         // (frog-change.html BACK: her magic back when the frog's plan ends)
    T.at = T.post + (T.end.x - HER_FEET) * T.unit;
  }

  // ---- her magic (frog-magic.js): made for each trip, on two layers over a band of the screen round her floor where she and the frog are ----
  function magicFor(T) {
    const hr = host.getBoundingClientRect(), pr = herEl.parentNode.getBoundingClientRect(), k = T.k, u = T.unit * k;
    const left = Math.max(0, Math.floor(pr.left + (T.herX - 1.3 * T.unit) * k - hr.left)), right = Math.min(host.clientWidth, Math.ceil(pr.left + (T.herX + 1.3 * T.unit) * k - hr.left));
    const feet = pr.top + T.feetY * k - hr.top;
    const top = Math.max(0, Math.floor(feet - 1.75 * u)), bottom = Math.min(host.clientHeight || Infinity, Math.ceil(feet + 0.4 * u));
    const W = Math.max(1, right - left), H = Math.max(1, bottom - top);
    const layer = () => { const el = document.createElement('div'); el.className = 'kaze-magic'; el.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${W}px;height:${H}px;pointer-events:none`; return el; };
    const back = layer(), front = layer();
    host.insertBefore(back, under === herEl ? box : under);
    over.after(front);
    const M = frogMagic({ stage: back, W, H, unit: u, feetY: feet - top, ratio: Math.min(2, window.devicePixelRatio || 1) });
    front.append(M.canvases[1]);
    for (const c of M.canvases) c.style.zIndex = '';            // (each layer where it lies among her page's own: under and over her and the frog)
    const xm = (x) => pr.left + x * k - hr.left - left;           // (stage pixels to the magic's)
    return { M, back, front, drew: false, box: [left, top, W, H],
      swaps: () => [{ at: T.away, x: xm(T.herX + HER_FEET * T.unit), from: 'her', seed: 3101 }, { at: T.back, x: xm(T.herX + T.end.x * T.unit), from: 'frog', seed: 3102 }] };
  }
  const magicOn = (T, t) => [T.away, T.back].some((at) => t >= at - PACE.lead - 0.06 && t <= at + GLITTER + 0.05);

  // ---- a trip: its moments, from her activity's start ----
  function begin(start, t) {
    const s = scale();
    if (s !== size) { size = s; CW = 200 * size; frog.setScale(size); }
    layBox();
    const [l, top, , tall] = stagePx(), unit = 270 * size / 1.62, post = kaze.where().x, herCW = kaze.canvas.offsetWidth || 270 * size;
    const hr = herEl.getBoundingClientRect();
    const T = { start, zero: 0, away: start + WAY_IN + SHIFT, back: 0, unit, post, herX: l + post + herCW / 2, herLeft: l + Math.round(post), herCW,
      feetY: top + tall - 27 * size, k: herEl.offsetWidth ? hr.width / herEl.offsetWidth : 1, fly: null, plan: null, end: null, length: 0, at: 0, mirror: false,
      hop: 0, seg: -1, shown: false, turns: { away: null, back: null }, left: false, lastBefore: -Infinity, lastAfter: -Infinity, last: t, rolled: false, magic: null };
    const ways = WAYS.length > 1 ? WAYS.filter((w) => w !== lastFly) : WAYS;      // (never the same fly twice running)
    T.fly = lastFly = ways[Math.floor(Math.random() * ways.length)];
    setPlan(T, 0);
    T.zero = T.away - SHIFT; T.back = T.away - SHIFT + T.length;
    T.hop = (T.plan.filter((p) => p.name === 'hop').map((p) => p.from)[0] ?? 2.6 + SHIFT) - SHIFT;      // (its first hop: her glitches held off her until then)
    kaze.frogChange({ away: T.away, back: T.back, at: T.at, hop: T.hop, early: SHIFT, lead: PACE.lead, fade: FADE, turn: wrapDeg(T.end.h) / DEG });
    T.magic = magicFor(T);
    T.magic.M.set(T.magic.swaps());
    frog.restart();                                              // (its life from its beginning, on its own clock: seconds from T.zero)
    trip = T;
    note('begin', { start: +start.toFixed(3), away: +T.away.toFixed(3), back: +T.back.toFixed(3), fly: T.fly, mirror: T.mirror });
  }
  // (UPDATE 10: the frog's plan again from the way she faces in her last picture before the light's peak, and so where she comes back)
  function replan(T) {
    const h = wrapDeg(kaze.heading().body * DEG);
    T.turns.away = { her: h, herFace: wrapDeg(kaze.heading().head * DEG) };
    setPlan(T, h);
    kaze.frogBack({ at: T.at });
    T.magic.M.set(T.magic.swaps());
  }
  function finish(T, why) {
    if (trip !== T) return;
    trip = null;
    kaze.frogDepth(null);
    const F = kaze.frogChange(undefined);
    if (F && F.away !== null) kaze.frogChange(null);             // (her.js: she is drawn again if she was gone)
    kaze.canvas.style.visibility = '';
    box.style.visibility = 'hidden';
    if (T.magic) { T.magic.back.remove(); T.magic.front.remove(); T.magic = null; }
    note('end', { why });
  }
  // (cut short: she is drawn again at once where she is; her activity, if it is still the trip, ends as her body ends it)
  function cut(T, why) {
    finish(T, why);
    if (kaze.activity === 'frog') kaze.setActivity(null);
  }

  // ---- each picture of hers: the frog first, then her picture, then her magic over both (frog-change.html sceneAt) ----
  // (no trip: its picture as large as hers just now (her.js HER PICTURE AS LARGE AS IT IS SHOWN), drawn once at once at each change, so that
  // its passes are made for it then and not in the middle of her trip)
  function keepUp() {
    if (!frog) return;
    const r0 = ratioNow();
    if (r0 === herRatio) return;                                 // (its own ratio is whole pixels across ITS width: never the same number as hers)
    herRatio = r0;
    const was = frogRatio;
    frogRatio = frog.setRatio(r0);
    if (frogRatio !== was) frog.seenFrom(0, null, 'draw');
  }
  function before(t) {
    const T = trip;
    if (!T) { keepUp(); return; }
    if (t <= T.lastBefore + 1e-9) return;
    T.lastBefore = t;
    const a = t - T.zero;                                        // (the frog's clock: seconds from its plan's start, SHIFT before the swap)
    if (a < -1e-6) {
      // (before its plan: its life taken along with hers from PRE seconds before it, a picture at a time, so that nothing is caught up at once)
      if (a > -PRE) frog.stepTo(a); else if (!T.rolled) { frog.stepTo(-PRE); T.rolled = true; }
      return;
    }
    const on = a < T.length, seen = on && a >= SHIFT - 1e-6 && a < T.length - SHIFT - 1e-6;
    box.style.visibility = seen ? 'visible' : 'hidden';
    if (!on) { kaze.frogDepth(null); return; }
    const r0 = ratioNow();
    if (r0 !== herRatio) { herRatio = r0; frogRatio = frog.setRatio(r0); }      // (her picture as large as it is shown: the frog's too)
    if (T.turns.away === null) replan(T);
    const i = Math.max(0, T.plan.findIndex((p) => a >= p.from && a < p.to)), p = T.plan[i];
    if (i !== T.seg || !T.shown) { T.seg = i; frog.frogPlay(p.name, p.from, p.loop, i === 0 && !T.shown ? { blend: 0 } : {}); }
    T.shown = true;
    const hd = p.h + rig.heading(a), r = hd * Math.PI / 180;
    // (its box on whole pixels at the part's place; what is left over, the rig nudges the frog by in its own space: frog-alive.html)
    const want = T.herX + p.x * T.unit, left = Math.round(want - CW / 2), rest = (want - CW / 2 - left) / T.unit;
    box.style.left = `${left}px`;
    rig.shift(rest * Math.cos(r), rest * Math.sin(r));
    frog.setTurn(r); frog.stepTo(a); frog.seenFrom(r, null, 'draw');
    // (its canvas under hers: anything of hers in front of it is drawn over it, what is behind it hidden by its body in her depth)
    kaze.frogDepth(seen ? depthParts((left + CW / 2 - (T.herLeft + T.herCW / 2)) / T.unit) : null);
    // (UPDATE 10: at the light's peak before the swap back she is drawn again, hidden, turned as the frog is in this picture)
    if (T.turns.back === null && t >= T.back - SHIFT - 1e-6) {
      T.turns.back = { frog: wrapDeg(hd), frogHead: wrapDeg(frog.heading().head * DEG) };
      kaze.frogBack({ turn: wrapDeg(hd) / DEG });
    }
  }
  const canGo = () => free() && kaze.surface() === 'floor' && !(kaze.ragdoll && kaze.ragdoll.busy);
  function after(t) {
    const T = trip;
    if (!T) {
      const d = kaze.doing();
      if (d && d.activity === 'frog' && d.phase === 'enter' && d.start !== begun) { begun = d.start; pending = d.start; }
      if (pending === null) return;
      if (!d || d.activity !== 'frog' || kaze.activity !== 'frog') { pending = null; return; }      // (over before it could begin)
      if (frog && canGo() && t < pending + WAY_IN - PRE - 0.2) { const start = pending; pending = null; begin(start, t); return; }
      if (failed || t >= pending + WAY_IN - PRE - 0.2) {         // (no frog in time, or none at all: she ends it her own way, without it)
        note('refused', { why: failed || (frog ? 'page' : 'frog not made yet') });
        pending = null;
        kaze.setActivity(null);
      }
      return;
    }
    if (t <= T.lastAfter + 1e-9) return;
    T.lastAfter = t;
    if (!free()) return cut(T, 'page');
    if (kaze.ragdoll && kaze.ragdoll.busy) return cut(T, 'hand');
    if (t - T.last > 0.5 && (slept || t - T.last > 5)) return cut(T, 'asleep');
    slept = false;
    if (kaze.surface() !== 'floor') return cut(T, 'surface');
    if (t < T.back && kaze.activity !== 'frog') {                // (his pick from her menu before she was back)
      if (t < T.away - PACE.lead - 0.06) { finish(T, 'picked'); return; }      // (before her magic: her body finishes it its own way, without the frog)
      return cut(T, 'picked');
    }
    T.last = t;
    if (t >= T.back && !T.left) {                                // (she is back: her way out, frog_back, once she has turned round)
      T.left = true;
      if (kaze.activity === 'frog') kaze.setActivity(null);
    }
    // (from the light's peak to its reveal at each swap she is hidden here while her picture is drawn, for its outline)
    const veil = (t >= T.away - SHIFT - 1e-6 && t < T.away - 1e-6) || (t >= T.back - SHIFT - 1e-6 && t < T.back - 1e-6);
    kaze.canvas.style.visibility = veil ? 'hidden' : '';
    const m = T.magic, lit = magicOn(T, t);
    if (m && (lit || m.drew)) { m.drew = lit; m.M.draw(t, { her: kaze.canvas, frog: frog.canvas }); }
    // (over: her magic's glitter gone and her way out over, her glitches her own again: her.js frogChange's hold)
    const F = kaze.frogChange(undefined), out = F && F.hold && F.hold[1] ? F.hold[1][1] : null;
    if (t >= T.back + GLITTER + 0.1 && ((out !== null && t >= out) || t >= T.back + 15)) finish(T, 'done');
  }
  kaze.onPicture({ before, after });
  return {
    ready,
    log,
    get frog() { return frog; },
    end(why = 'page') { pending = null; if (trip) cut(trip, why); },
    // (her body goes: the trip ends, and the frog with it (it draws with her renderer), before her body is ended)
    destroy() {
      if (gone) return;
      pending = null;
      if (trip) cut(trip, 'gone');
      gone = true;
      kaze.onPicture(null);
      if (frog) { frog.destroy(); frog = null; }
      box.remove();
    },
    state: () => (trip ? { on: true, frog: trip.last >= trip.away - 0.25 && trip.last < trip.back + 0.25, start: trip.start, away: trip.away, back: trip.back, zero: trip.zero, fly: trip.fly, mirror: trip.mirror, at: trip.at,
      herX: trip.herX, unit: trip.unit, feetY: trip.feetY, k: trip.k, plan: trip.plan.map((p) => [p.name, +p.from.toFixed(3), +p.x.toFixed(4), +p.h.toFixed(1)]),
      turns: trip.turns, left: trip.left, magic: trip.magic ? { drew: trip.magic.drew, box: trip.magic.box } : null, box: box.style.left }
      : { on: false, pending, ready: !!frog, failed }),
  };
}

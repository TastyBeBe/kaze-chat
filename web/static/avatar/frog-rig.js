// HER FROG ALIVE (UPDATE 18 of the frog, 25 Nov 2026). Albert on the gate 1 film: "there's no like frog walking animation or any
// sort of animation when she's standing still and it looks like a statue. So make sure you make proper animations for the frog ...
// the frog front legs don't even move ... she should also have like idle animation and also ... her tail ... doesn't seem to move."
//
// Frog A9's rig, its clips and its living layer. her.js loads this module for a frog whose model carries `frogRig2`
// (tools/model/frog_alive.py made it) and calls makeFrogRig({ THREE, info, model, geometry, finMeshes, meshes }) once:
//   - 21 bones (frogRig2.bones: name, parent, joint), each turned every way by a quaternion about its joint, its joint moved (t)
//     and scaled about it (s); a child's joint rides on its parent's scale, the scale itself is the bone's own. Skinned on the
//     processor as the old frog rig did (her.js "her frog A4, UPDATE E"): four bones a point, positions and normals; at rest every
//     matrix is exactly the identity, so the sitting pose is A8's to the byte.
//   - clips (frogRig2.clips: first picture, pictures, fps, loop, travel, heading) baked at 30 pictures a second in the model's .bin
//     after its index (frogRig2.data): per picture every bone's turn, the hips' move, the hips' and spine's scale, the tail's 34
//     rings (each one's way from its resting place in the hips' own frame), the page's heading and the travel since the clip
//     began, the throat, the belly, the lids, and how much of the living layer each part takes. Between pictures the numbers are
//     mixed (turns along the sphere).
//   - the living layer (frogRig2.life), on her clock t, on top of whatever plays, so that it runs on through every clip and every
//     change of clip: the throat's flutter, the flanks' breath, blinks, the head's small moves. Never random: the same moment always
//     gives the same picture.
//   - THE FROG'S BLINK (UPDATE 21 of the frog, Albert: "make sure that if the frog is blinking, she's blinking, like frogs blink";
//     how frogs blink, with its sources: character/frog/motion-study.md, "How a frog blinks"). A frog has no blink of its upper lid:
//     it pulls its eyes down into its head (the retractor bulbi), and the pull draws a see-through third lid, the nictitating
//     membrane, up over each eye from below; the upper lid rides down with the eye. So two numbers each picture, a clip's own or the
//     living layer's: `sink`, how far each eye's dome is drawn down into the head (1: a blink's pull, frogRig2.life.map.eyeT, the
//     right eye's move in the head's own frame, the left eye's mirrored; the dome moves whole, never squashed), eased in and out;
//     and `memb`, how far the membrane has risen (0 folded away under the eye, 1 up to the upper lid's line), shown by the eye
//     sheet's drawings of it in steps (frogRig2.life.membrane: tools/model/frog_alive_face.py draws them). The membrane follows the
//     eye down and the eye leads it back up, as in a frog.
//   - play(name, from, loop, how): a clip from moment `from` of her clock (held at its end, or round and round with loop); how:
//     { blend: seconds } over which it takes over from what played before (that one goes on meanwhile, held at its end; a clip
//     that travelled or turned is taken back by its travel first, as the page has moved the frog on by it; nothing given: the
//     clip's own blendIn, 0.25 s);
//     set(name): 'sit' (the resting pose, nothing alive: A8's picture exactly) or 'clip@seconds' (that picture of a clip, still).
//   - the whole frog's turn and place on her floor are the page's (setTurn, its box): a clip that turns or travels says how far at
//     each moment (api.heading, api.travel; a clip's totals in api.clips); inside the rig it keeps only the small moves.
export function makeFrogRig({ THREE, info, model, geometry, finMeshes, meshes, tell = null }) {
  const R2 = info.frogRig2, B = R2.bones, nb = B.length, LAY = R2.layout, WIDTH = LAY.width, LIFE = R2.life || {};
  const data = new Float32Array(model.bin, R2.data.offset, R2.data.floats);
  const index = Object.fromEntries(B.map((b, i) => [b.name, i]));
  const at = B.map((b) => new THREE.Vector3(...b.at));
  const tIndex = LAY.tBones.map((n) => index[n]), sIndex = LAY.sBones.map((n) => index[n]);
  const meta = Object.fromEntries(LAY.meta_names.map((n, i) => [n, LAY.meta + i]));
  const throatBone = index.throat, bellyBone = index.belly, eyeBones = [index.eyeR, index.eyeL], hips = index.hips, head = index.head;
  const MAP = LIFE.map || {};
  // THE PROPS (UPDATE 23 of the frog: the fly, its tongue, the drops it shakes off) are points of the frog's own model on bones of
  // their own (frogRig2.props; tools/model/frog_alive.py props_mesh), drawn by her look as the frog is; a clip that shows them says
  // where in its bake, and wherever nothing shows them (the frog at rest, a clip without them) they are carried off the stage
  const PROPS = R2.props || null;
  const propRoots = PROPS ? PROPS.roots.map((n) => index[n]).filter((i) => i !== undefined) : [];
  // (kaze-sound, 28 Nov 2026, Albert: "when the frog shakes after the transformation, there shouldn't be any droplets flying out of
  // her. It should just shake": its drops are never drawn. Their numbers stay in the bake, so its shake keeps its moment (moments
  // below: the first picture a drop would show) and its sound, a dry wobble of its skin; compose() carries them off the stage)
  const dropRoots = PROPS ? ['drop1', 'drop2', 'drop3', 'drop4'].map((n) => index[n]).filter((i) => i !== undefined) : [];
  // (UPDATE 28 of the frog, A2, Albert: "the frog's tongue when she fires it should be slightly thinner": the bake has its body and its
  // tip's pad at frogRig2.props.tongueWidth of their width before (0.8); api.tongue(w) asks another share, his pick between 0.8 and
  // 0.65 (frog-alive.html ?tongue=), across only: its length, and so the fly on its tip, as baked)
  const TONGUE_BAKED = PROPS && PROPS.tongueWidth > 0 ? PROPS.tongueWidth : 1;
  const tongueBones = PROPS ? ['tongue', 'tongueTip'].map((n) => index[n]).filter((i) => i !== undefined) : [];
  let tongueK = 1;
  function hideProps(p) {
    if (!PROPS) return;
    for (const i of propRoots) { p.t[i].set(...PROPS.hide.t); p.s[i].setScalar(PROPS.hide.s); }
  }
  // (the membrane's drawings: each step's share of the way up and the eye sheet's drawing of it, her.js EYES names; a model made
  // before UPDATE 21 has none, and its lid shuts from above as it always did)
  const MEMB = LIFE.membrane || null;
  // the pose: each bone's own turn, move and scale; then each bone's world turn, joint and skinning matrix
  const pose = { q: B.map(() => new THREE.Quaternion()), t: B.map(() => new THREE.Vector3()), s: B.map(() => new THREE.Vector3(1, 1, 1)),
    tail: new Float32Array(LAY.tailRings * 3), m: {} };
  const other = { q: B.map(() => new THREE.Quaternion()), t: B.map(() => new THREE.Vector3()), s: B.map(() => new THREE.Vector3(1, 1, 1)),
    tail: new Float32Array(LAY.tailRings * 3), m: {} };
  const Rw = B.map(() => new THREE.Quaternion()), pw = B.map(() => new THREE.Vector3());
  const mats = B.map(() => new THREE.Matrix4()), nmats = B.map(() => new THREE.Matrix4());
  const hipsRigid = new THREE.Matrix4();
  const pos = geometry.attributes.position, nor = geometry.attributes.normal, rest = model.position, restN = model.normal, Jt = model.joints, Wt = model.weights;
  const m4 = new THREE.Matrix4(), s4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler();
  // the tail's resting rings exactly as her.js makes them (makeTail: the curve's spaced points, then its anchor)
  const tm = (info.anchors || {}).tail || {};
  const tailRest = Array.isArray(tm.curve)
    ? new THREE.CatmullRomCurve3(tm.curve.map((p) => new THREE.Vector3(...p))).getSpacedPoints(LAY.tailRings - 1).map((p) => p.add(new THREE.Vector3(...tm.at)))
    : null;
  // each eyeliner stroke rides on its eye's dome (its side by where its points lie)
  const finBone = finMeshes.map((mesh) => {
    const p = mesh.geometry.attributes.position;
    let x = 0;
    for (let i = 0; i < p.count; i++) x += p.getX(i);
    return x < 0 ? index.eyeR : index.eyeL;
  });

  // ---- reading a clip ----
  // (UPDATE 23 B5: after a clip that ends, the bake holds `tailHold` pictures more, the body as it ends and the tail settling on, so
  // that a clip held at its end while the next takes over does not freeze its tail mid-swing; its own pictures end at `frames`)
  const last = (clip) => clip.frames - 1 + (clip.loop ? 0 : clip.tailHold || 0);
  function sample(clip, tau, out) {
    const n = clip.frames;
    let f = tau * clip.fps;
    if (clip.loop) f = ((f % n) + n) % n;
    else f = Math.min(Math.max(f, 0), last(clip));
    const k = Math.floor(f), u = f - k, k2 = clip.loop ? (k + 1) % n : Math.min(k + 1, last(clip));
    const A = (clip.first + k) * WIDTH, C = (clip.first + k2) * WIDTH;
    for (let i = 0; i < nb; i++) {
      const a = A + LAY.q + i * 4, c = C + LAY.q + i * 4;
      out.q[i].set(data[a], data[a + 1], data[a + 2], data[a + 3]);
      if (u > 0) out.q[i].slerp(q4.set(data[c], data[c + 1], data[c + 2], data[c + 3]), u);
      out.t[i].set(0, 0, 0);
      out.s[i].set(1, 1, 1);
    }
    const mix = (o) => data[A + o] + (data[C + o] - data[A + o]) * u;
    tIndex.forEach((b, j) => out.t[b].set(mix(LAY.t + j * 3), mix(LAY.t + j * 3 + 1), mix(LAY.t + j * 3 + 2)));
    sIndex.forEach((b, j) => out.s[b].set(mix(LAY.s + j * 3), mix(LAY.s + j * 3 + 1), mix(LAY.s + j * 3 + 2)));
    for (let i = 0; i < LAY.tailRings * 3; i++) out.tail[i] = mix(LAY.tail + i);
    for (const [name, o] of Object.entries(meta)) out.m[name] = mix(o);
    if (clip.loop && k2 === 0 && u > 0) {                    // (a loop's heading and travel come back to 0 at its end anyway)
      out.m.heading = data[A + meta.heading] * (1 - u); out.m.travelX = data[A + meta.travelX] * (1 - u); out.m.travelZ = data[A + meta.travelZ] * (1 - u);
    }
    return out;
  }
  function blendInto(out, from, w, wTail = w) {               // out = from mixed toward out by w (0: all `from`); its tail by wTail
    if (w < 1) {
      for (let i = 0; i < nb; i++) {
        out.q[i].copy(q4.copy(from.q[i]).slerp(out.q[i], w));
        out.t[i].lerpVectors(from.t[i], out.t[i], w);
        out.s[i].lerpVectors(from.s[i], out.s[i], w);
      }
      for (const name of Object.keys(out.m)) out.m[name] = from.m[name] + (out.m[name] - from.m[name]) * w;
    }
    for (let i = 0; i < out.tail.length; i++) out.tail[i] = from.tail[i] + (out.tail[i] - from.tail[i]) * wTail;
  }

  // ---- the living layer, on her clock ----
  const wave = (list, t) => (list || []).reduce((sum, [a, period, phase]) => sum + a * Math.sin(2 * Math.PI * t / period + phase), 0);
  function throatLife(t) {
    const L = LIFE.throat;
    if (!L) return 0;
    const phase = 2 * Math.PI * (L.rate * t + L.wander * Math.sin(2 * Math.PI * t / 5.1));
    const u = ((t / L.every) % 1 + 1) % 1, boost = u < 0.25 ? Math.sin(Math.PI * u / 0.25) ** 2 : 0;
    return L.amp * (0.5 - 0.5 * Math.cos(phase)) * (1 + (L.big - 1) * boost);
  }
  function breathLife(t) {
    const L = LIFE.breath;
    if (!L) return 0;
    return L.amp * -0.5 * Math.cos(2 * Math.PI * (t / L.period + L.wander * Math.sin(2 * Math.PI * t / 11.3)));
  }
  const hash = (k, seed) => { const x = Math.sin(k * 12.9898 + seed * 78.233) * 43758.5453; return x - Math.floor(x); };
  const blinks = { k: 0, at: null };
  // a blink of the living layer, dt seconds after it began: [sink, memb]. The eye is pulled down in `sink[0]` (a frog's retraction
  // is abrupt; eased in and out over three pictures, it never pops), held `sink[1]`, and let back up more slowly over `sink[2]`
  // (quick to leave, settling softly: `back`); the membrane begins to rise `memb[0]` after the pull and is up `memb[1]` later, and
  // goes down `memb[2]` after the eye has begun to rise, over `memb[3]`. (A model made before UPDATE 21: close, hold, open, both
  // numbers the same, its lid from above)
  const back = (u) => ease(1 - (1 - Math.min(1, Math.max(0, u))) ** 1.6);
  function blinkShape(L, dt, out) {
    if (!L.sink) {
      const v = dt < 0 ? 0 : dt < L.close ? ease(dt / L.close) : dt < L.close + L.hold ? 1
        : dt < L.close + L.hold + L.open ? 1 - ease((dt - L.close - L.hold) / L.open) : 0;
      out[0] = Math.max(out[0], v); out[1] = Math.max(out[1], v);
      return;
    }
    if (dt < 0) return;
    const [sIn, sHold, sOut] = L.sink, [mDelay, mIn, mLag, mOut] = L.memb, up = sIn + sHold, fall = up + mLag;
    const s = dt < sIn ? ease(dt / sIn) : dt < up ? 1 : 1 - back((dt - up) / sOut);
    const m = dt < fall ? ease((dt - mDelay) / mIn) : ease((fall - mDelay) / mIn) * (1 - back((dt - fall) / mOut));
    out[0] = Math.max(out[0], s); out[1] = Math.max(out[1], m);
  }
  const blinkNow = [0, 0], one = [0, 0];
  // (each blink of the living layer is taken whole, or as much of it as the clip that was playing when it began takes: its
  // lifeBlink then, nothing while that clip held its eyes itself (lidOwn). Weighed moment by moment instead, a blink could fade in
  // or be cut off as a clip handed over, and one that began just as a clip's own blink opened again dipped the eyes twice)
  function blinkAt(t) {
    const L = LIFE.blink;
    blinkNow[0] = blinkNow[1] = 0;
    if (!L) return blinkNow;
    if (blinks.at === null || t < blinks.at - 1e-9) { blinks.k = 0; blinks.at = L.first; }
    while (blinks.at + L.gap[1] + 2 < t) { blinks.at += L.gap[0] + (L.gap[1] - L.gap[0]) * hash(blinks.k, 1); blinks.k++; }
    let k = blinks.k, when = blinks.at;
    const add = (begun) => {
      if (begun > t) return;
      one[0] = one[1] = 0;
      blinkShape(L, t - begun, one);
      if (one[0] <= 0 && one[1] <= 0) return;
      const w = blinkTaken(begun);
      blinkNow[0] = Math.max(blinkNow[0], w * one[0]); blinkNow[1] = Math.max(blinkNow[1], w * one[1]);
    };
    for (let n = 0; n < 6 && when <= t + 0.01; n++) {
      add(when);
      if (hash(k, L.seed ?? 2) < L.double) add(when + L.again);      // (`seed`: the draw for a second blink; nothing given, as before)
      when += L.gap[0] + (L.gap[1] - L.gap[0]) * hash(k, 1); k++;
    }
    return blinkNow;
  }
  // one number of a clip's bake at its moment tau (as sample() mixes it); a clip without it: nothing
  function metaAt(clip, tau, name) {
    const o = meta[name];
    if (o === undefined) return 0;
    const n = clip.frames;
    let f = tau * clip.fps;
    if (clip.loop) f = ((f % n) + n) % n;
    else f = Math.min(Math.max(f, 0), last(clip));
    const k = Math.floor(f), u = f - k, k2 = clip.loop ? (k + 1) % n : Math.min(k + 1, last(clip));
    const A = (clip.first + k) * WIDTH + o, C = (clip.first + k2) * WIDTH + o;
    return data[A] + (data[C] - data[A]) * u;
  }
  function blinkTaken(when) {
    for (const c of [cur, prev]) {
      if (c && when >= c.from - 1e-9) return metaAt(c.clip, when - c.from, 'lifeBlink') * (metaAt(c.clip, when - c.from, 'lidOwn') > 0.5 ? 0 : 1);
    }
    return 1;
  }
  const ease = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
  // the membrane's drawing for a share of the way up: the nearest of its steps
  function membCell(memb) {
    if (!MEMB) return memb < 0.25 ? 'open' : memb < 0.7 ? 'half' : 'closed';
    let best = 0;
    for (let i = 1; i < MEMB.steps.length; i++) if (Math.abs(MEMB.steps[i] - memb) < Math.abs(MEMB.steps[best] - memb) - 1e-9) best = i;
    return MEMB.cells[best];
  }

  // ---- what plays ----
  const clips = R2.clips;
  // ---- HER FROG'S SOUNDS (kaze-sound, 27 Nov 2026; Albert: "make sure that all the sounds match. The movements and the actual
  // actions, and they are a hundred percent synchronized with the actions which are happening with the visuals") ----
  // Each clip's moments that make a sound, read once from its own bake: its feet's contacts (`steps`: the front feet landing from a
  // hop, as one landing, the hind feet following within 30 ms; the hind feet's push; a front foot set down in a turn's shuffle), its
  // throat (`throat`: each pulse of a croak, where the swell first grows by 0.05 or more in a picture after a still one, and its size),
  // its props (its shake: the first drop flicking off its skin; the fly: on the stage until it is caught) and a fly clip's own moments
  // (`fly`: the tongue's shot, the catch, the gulp). tick() tells `tell` each moment on the very picture that reaches it, never one twice
  // and never ahead of it; her player (sound.js, frog()) sounds it there. api.moments(name): a clip's list, for checks and films.
  const moments = {};
  const sAt = Object.fromEntries(LAY.sBones.map((n, j) => [n, LAY.s + j * 3]));
  for (const [name, c] of Object.entries(clips)) {
    const list = [], n = c.frames, value = (k, o) => data[(c.first + k) * WIDTH + o], steps = c.steps || [];
    const lands = steps.filter((s) => s[2] === 'down' && s[3] === 'land' && s[1][0] === 'F');
    if (lands.length) list.push({ at: Math.min(...lands.map((s) => s[0])), kind: 'land', speed: Math.max(...lands.map((s) => s[4])) });
    const pushes = steps.filter((s) => s[2] === 'up' && s[3] === 'push');
    // (its push: its take-off, as big as the flight it begins, its landing's speed: kaze-sound, 28 Nov 2026)
    if (pushes.length) list.push({ at: Math.min(...pushes.map((s) => s[0])), kind: 'push', speed: Math.max(...pushes.map((s) => s[4])), flight: lands.length ? Math.max(...lands.map((s) => s[4])) : 0 });
    for (const s of steps) if (s[2] === 'down' && s[3] === 'step' && s[1][0] === 'F') list.push({ at: s[0], kind: 'step', foot: s[1], speed: s[4] });
    if (meta.throat !== undefined) {
      let count = 0;
      for (let k = 1; k < n; k++) {
        const d = value(k, meta.throat) - value(k - 1, meta.throat), before = k > 1 ? value(k - 1, meta.throat) - value(k - 2, meta.throat) : 0;
        if (d < 0.05 || before >= 0.05) continue;
        let top = 0;
        for (let j = k; j < Math.min(n, k + 6); j++) top = Math.max(top, value(j, meta.throat));
        if (top >= 0.3) list.push({ at: k / c.fps, kind: 'croak', n: ++count, size: +top.toFixed(3) });
      }
    }
    const firstShown = (bones) => { for (let k = 0; k < n; k++) if (bones.some((b) => sAt[b] !== undefined && value(k, sAt[b]) > 0.01)) return k; return -1; };
    const drop = firstShown(['drop1', 'drop2', 'drop3', 'drop4']);
    if (drop >= 0) list.push({ at: drop / c.fps, kind: 'shake' });
    if (c.fly) {
      const fly = firstShown(['fly']);
      if (fly >= 0) list.push({ at: fly / c.fps, kind: 'buzz', on: true });
      list.push({ at: c.fly.shot, kind: 'shot' }, { at: c.fly.caught, kind: 'buzz', on: false }, { at: c.fly.caught, kind: 'catch' }, { at: c.fly.gulp, kind: 'gulp' });
    }
    moments[name] = list.sort((a, b) => a.at - b.at);
  }
  // ---- its throat's puffs (kaze-sound, 28 Nov 2026; Albert: "the frog sometimes does an action with her throat, like when it kind of
  // like blows ... there sometimes seems to be missing a sound effect") ----
  // Read from what is drawn: swellAt(t) is the throat's swell exactly as pose() draws it at moment t of her clock (the playing clip's own
  // number, blended from the clip before while it takes over, and the living layer's flutter). Each pulse of it, from its trough to its
  // peak, that grows by PUFF.rise or more to PUFF.top or more is a puff, told on the picture where it has first grown by PUFF.grow, its
  // size its rise: the look's slow puff (0.30), the flutter where its boost swells it (0.15 to 0.22, about one to two pulses every 4.3 s
  // when it is still). Its breathing flutter (0.10, 2.6 times a second) stays quiet, as does a pulse that is a croak (told above) or a part
  // of another action with its own sound: within PUFF.near s of its push, landing, shake, a croak, the tongue's shot, the catch or the gulp.
  const PUFF = { rise: 0.15, top: 0.15, grow: 0.02, near: 0.15, step: 1 / 120, ahead: 0.6 };
  const SQUASH = new Set(['push', 'land', 'shake', 'croak', 'shot', 'catch', 'gulp']);
  function swellAt(t) {
    let th = metaAt(cur.clip, t - cur.from, 'throat'), lw = metaAt(cur.clip, t - cur.from, 'lifeThroat');
    if (prev && cur.blend > 0 && t < cur.from + cur.blend) {
      const w = ease((t - cur.from) / cur.blend), pt = metaAt(prev.clip, t - prev.from, 'throat'), pl = metaAt(prev.clip, t - prev.from, 'lifeThroat');
      th = pt + (th - pt) * w; lw = pl + (lw - pl) * w;
    }
    return th + (lifeOn ? 1 : 0) * lw * throatLife(t);
  }
  // (an action with its own sound of a clip near moment span [a, b] of her clock: its moments, every round of a clip that loops)
  function squashNear(c, a, b) {
    const list = moments[c.name];
    if (!list) return false;
    const L = c.clip.frames / c.clip.fps;
    for (const m of list) {
      if (!SQUASH.has(m.kind)) continue;
      const lo = a - PUFF.near - c.from, hi = b + PUFF.near - c.from;
      if (!c.loop) { if (m.at >= lo && m.at <= hi) return true; continue; }
      if (Math.floor((hi - m.at) / L) >= Math.ceil((lo - m.at) / L)) return true;
    }
    return false;
  }
  // the puffs whose growth shows in (t0, t1] of her clock: [{ at, size, top }] (a pulse's trough on a grid of PUFF.step from her clock's 0)
  function puffsIn(t0, t1) {
    const h = PUFF.step, D = new Map(), d = (j) => { if (!D.has(j)) D.set(j, swellAt(j * h)); return D.get(j); };
    const out = [];
    for (let j = Math.ceil((t0 - PUFF.ahead) / h); j * h <= t1; j++) {
      if (!(d(j) <= d(j - 1) && d(j + 1) > d(j) + 1e-6)) continue;               // (a trough: the swell turns to grow)
      let i = j + 1;
      while (d(i) < d(j) + PUFF.grow && d(i + 1) >= d(i) && (i - j) * h < PUFF.ahead) i++;  // (while it still grows)
      if (d(i) < d(j) + PUFF.grow || i * h <= t0 + 1e-9 || i * h > t1 + 1e-9) continue;  // (too small, or it shows in another picture)
      let p = i;
      while (d(p + 1) >= d(p) && (p - j) * h < PUFF.ahead) p++;                  // (on to its peak)
      const rise = d(p) - d(j);
      if (rise < PUFF.rise || d(p) < PUFF.top) continue;
      if (squashNear(cur, j * h, p * h) || (prev && cur.blend > 0 && j * h < cur.from + cur.blend && squashNear(prev, j * h, p * h))) continue;
      out.push({ at: i * h, size: rise, top: d(p) });
    }
    return out;
  }
  let heard = null;                                          // (the clip that played at the last picture that told, and its moment)
  function hear(t) {
    if (!tell || !cur || !alive) { heard = null; return; }
    const list = moments[cur.name];
    // (from the last picture of this clip, or from the clip's start on its first picture; a picture drawn back in time, or much
    // later, tells nothing: a still page drawing a moment out of its order)
    const from = !heard || heard.cur !== cur ? -1e-6 : heard.t - cur.from, to = t - cur.from;
    if (list && list.length && to >= 0 && to > from && to - from < 0.5) {
      const L = cur.clip.frames / cur.clip.fps;
      for (const m of list) {
        if (!cur.loop) { if (m.at > from + 1e-9 && m.at <= to + 1e-9) tell({ ...m, clip: cur.name, t, at: +(cur.from + m.at).toFixed(4) }); continue; }
        for (let k = Math.ceil((from - m.at) / L - 1e-9); m.at + k * L <= to + 1e-9; k++) {
          if (m.at + k * L > from + 1e-9) tell({ ...m, clip: cur.name, t, at: +(cur.from + m.at + k * L).toFixed(4) });
        }
      }
    }
    // (its throat's puffs, from the last picture on, those in the playing clip's own time: a clip set to begin later, as a page holds
    // its frog hidden until then, tells none before it begins, as its moments above)
    if (heard && t > heard.t && t - heard.t < 0.5 && to >= 0) {
      for (const p of puffsIn(heard.t, t)) if (p.at >= cur.from - 1e-9) tell({ kind: 'puff', clip: cur.name, t, at: +p.at.toFixed(4), size: +p.size.toFixed(3), top: +p.top.toFixed(3) });
    }
    heard = { cur, t };
  }
  let cur = null, prev = null, alive = false, lifeOn = true;
  const shift = new THREE.Vector3();                         // (the page's own nudge of the frog in frog space: api.shift)
  const lidNow = { lid: 0, sink: 0, memb: 0, cell: 'open' };
  let held = null;                                           // (for checks only: api.hold({ sink, memb }) holds the eyes so)
  const turnY = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  function compose(t) {
    sample(cur.clip, t - cur.from, pose);
    const blending = !!(prev && cur.blend > 0 && t < cur.from + cur.blend);
    // (UPDATE 23 B5: the tail takes over more slowly than the body, over life.tailBlend if the clip before baked its tail settling
    // on after it (tailHold), so that a tail still swinging as its clip ends swings on and settles while the next one's comes in)
    const tailBlend = prev && prev.clip.tailHold && LIFE.tailBlend > cur.blend ? LIFE.tailBlend : cur.blend;
    const tailing = !!(prev && tailBlend > 0 && t < cur.from + tailBlend);
    if (blending || tailing) {
      sample(prev.clip, t - prev.from, other);
      // (what played before, as it stands now in the new clip's frame: when the page moved the frog on by the travel and turn
      // that clip made, its hips are taken back by that travel, so that nothing slides while one hands over to the other)
      const h = other.m.heading * Math.PI / 180;
      other.t[hips].sub(v3.set(other.m.travelX, 0, other.m.travelZ).applyQuaternion(turnY.setFromAxisAngle(up, -h)));
      other.m.heading = other.m.travelX = other.m.travelZ = 0;
      const w = blending ? ease((t - cur.from) / cur.blend) : 1;
      blendInto(pose, other, w, ease((t - cur.from) / tailBlend));
    }
    pose.t[hips].add(shift);
    for (const i of propRoots) pose.t[i].add(shift);            // (the props in the frog's space go with the page's nudge too)
    for (const i of dropRoots) { pose.t[i].set(...PROPS.hide.t); pose.s[i].setScalar(PROPS.hide.s); }      // (its drops: never drawn)
    if (tongueK !== 1) for (const i of tongueBones) { pose.s[i].x *= tongueK; pose.s[i].y *= tongueK; }      // (UPDATE 28: api.tongue)
    const m = pose.m, on = lifeOn ? 1 : 0;
    // the throat, the belly and the eyes: the clip's own numbers and the living layer's (its blinks each taken as the clip playing
    // when it began says: blinkTaken; a clip made before UPDATE 21 has no membrane of its own: it follows the eye)
    const sw = m.throat + on * m.lifeThroat * throatLife(t), bb = m.belly + on * m.lifeBreath * breathLife(t);
    sacNow = sw;
    const blink = blinkAt(t);
    const clipMemb = m.memb === undefined ? m.lid : m.memb;
    let sink = Math.max(m.lid, on * blink[0]), memb = Math.max(clipMemb, on * blink[1]);
    if (held) { sink = held.sink; memb = held.memb; }
    const T = MAP.throatT || [0, 0, 0], S = MAP.throatS || [0, 0, 0], ET = MAP.eyeT || [0, 0, 0], ES = MAP.eyeS || [0, 0, 0], BS = MAP.bellyS || [0, 0, 0];
    pose.t[throatBone].set(T[0] * sw, T[1] * sw, T[2] * sw);
    pose.s[throatBone].set(1 + S[0] * sw, 1 + S[1] * sw, 1 + S[2] * sw);
    // (each eye's dome pulled down into the head by `sink`: the right eye's move, the left eye's the same mirrored across the
    // frog's middle, in the head's own frame; ES is the dome's squash, nothing since UPDATE 20: the eye stays round)
    eyeBones.forEach((e, j) => {
      const side = j === 0 ? 1 : -1;
      pose.t[e].set(side * ET[0] * sink, ET[1] * sink, ET[2] * sink);
      pose.s[e].set(1 + ES[0] * sink, 1 + ES[1] * sink, 1 + ES[2] * sink);
    });
    pose.s[bellyBone].set(1 + BS[0] * bb, 1 + BS[1] * bb, 1 + BS[2] * bb);
    if (on && m.lifeHead > 0) {
      const H = LIFE.head || {}, k = m.lifeHead * Math.PI / 180;
      e3.set(wave(H.pitch, t) * k, wave(H.yaw, t) * k, wave(H.roll, t) * k, 'YXZ');
      pose.q[head].multiply(q4.setFromEuler(e3));
    }
    lidNow.lid = lidNow.sink = sink;
    lidNow.memb = memb;
    lidNow.cell = membCell(memb);
    return blending;
  }
  function apply(planted = false) {
    pose_mats();
    if (planted) { plantLegs(); pose_mats(); }
    skinned();
  }
  function pose_mats() {
    for (let i = 0; i < nb; i++) {
      const p = B[i].parent;
      if (p < 0) { Rw[i].copy(pose.q[i]); pw[i].copy(at[i]).add(pose.t[i]); }
      else { Rw[i].multiplyQuaternions(Rw[p], pose.q[i]); pw[i].copy(at[i]).applyMatrix4(mats[p]).add(v3.copy(pose.t[i]).applyQuaternion(Rw[p])); }
      const s = pose.s[i];
      // M = T(pw) R S T(-at); the normals' matrix R S^-1 (exactly R when nothing is scaled)
      mats[i].makeRotationFromQuaternion(Rw[i]).multiply(s4.makeScale(s.x, s.y, s.z));
      v3.copy(at[i]).applyMatrix4(mats[i]);
      mats[i].setPosition(pw[i].x - v3.x, pw[i].y - v3.y, pw[i].z - v3.z);
      nmats[i].makeRotationFromQuaternion(Rw[i]).multiply(s4.makeScale(1 / s.x, 1 / s.y, 1 / s.z));
    }
    hipsRigid.makeRotationFromQuaternion(Rw[hips]);
    v3.copy(at[hips]).applyMatrix4(hipsRigid);
    hipsRigid.setPosition(pw[hips].x - v3.x, pw[hips].y - v3.y, pw[hips].z - v3.z);
  }
  // THE VOCAL SAC'S NORMALS (UPDATE 22). Skinning turns a point's normal with its bones but cannot bend it to the bubble the throat's
  // shares make of the skin, and her outline is pushed out along the normals: on the swollen sac the resting normals drew a point
  // in the ink. So for each point of the throat's skin, the change of its own faces' normal since rest (the faces' normal now,
  // against the resting one turned by the point's bones) is added to its skinned normal, the more as the throat swells (all of it
  // from a tenth of the croak's biggest pulse up). While the throat is still nothing changes, and points without a throat share never.
  const sac = (() => {
    if (throatBone === undefined || !geometry.index) return null;
    const n = rest.length / 3, ids = [];
    for (let v = 0; v < n; v++) for (let k = 0; k < 4; k++) if (Jt[v * 4 + k] === throatBone && Wt[v * 4 + k] > 0) { ids.push(v); break; }
    if (!ids.length) return null;
    const mark = new Int32Array(n).fill(-1);
    ids.forEach((v, i) => { mark[v] = i; });
    const ix = geometry.index.array, tris = [];
    for (let t = 0; t < ix.length; t += 3) if (mark[ix[t]] >= 0 || mark[ix[t + 1]] >= 0 || mark[ix[t + 2]] >= 0) tris.push(ix[t], ix[t + 1], ix[t + 2]);
    const faces = (P, out) => {                              // (each marked point's faces' normal, weighted by their size)
      out.fill(0);
      for (let t = 0; t < tris.length; t += 3) {
        const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
        const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
        const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
        for (const v of [tris[t], tris[t + 1], tris[t + 2]]) {
          const i = mark[v];
          if (i < 0) continue;
          out[i * 3] += fx; out[i * 3 + 1] += fy; out[i * 3 + 2] += fz;
        }
      }
      for (let i = 0; i < out.length; i += 3) {
        const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1;
        out[i] /= l; out[i + 1] /= l; out[i + 2] /= l;
      }
    };
    const rest0 = new Float32Array(ids.length * 3);
    faces(rest, rest0);
    return { ids, faces, rest0, now: new Float32Array(ids.length * 3) };
  })();
  let sacNow = 0;                                            // (the throat's swell this picture: pose())
  function sacNormals(pa, na, e, en) {
    const { ids, faces, rest0, now } = sac;
    faces(pa, now);
    const g = Math.min(1, sacNow / 0.112);
    for (let i = 0; i < ids.length; i++) {
      const v = ids[i], qx = rest0[i * 3], qy = rest0[i * 3 + 1], qz = rest0[i * 3 + 2];
      let rx = 0, ry = 0, rz = 0;
      for (let k = 0; k < 4; k++) {
        const w = Wt[v * 4 + k] / 255;
        if (!w) continue;
        const n = en[Jt[v * 4 + k]];
        rx += w * (n[0] * qx + n[4] * qy + n[8] * qz); ry += w * (n[1] * qx + n[5] * qy + n[9] * qz); rz += w * (n[2] * qx + n[6] * qy + n[10] * qz);
      }
      const rl = Math.hypot(rx, ry, rz) || 1;
      const nx = na[v * 3] + g * (now[i * 3] - rx / rl), ny = na[v * 3 + 1] + g * (now[i * 3 + 1] - ry / rl), nz = na[v * 3 + 2] + g * (now[i * 3 + 2] - rz / rl);
      const l = Math.hypot(nx, ny, nz) || 1;
      na[v * 3] = nx / l; na[v * 3 + 1] = ny / l; na[v * 3 + 2] = nz / l;
    }
  }
  function skinned() {
    const pa = pos.array, na = nor.array, e = mats.map((mm) => mm.elements), en = nmats.map((mm) => mm.elements);
    for (let v = 0; v < rest.length / 3; v++) {
      const rx = rest[v * 3], ry = rest[v * 3 + 1], rz = rest[v * 3 + 2], qx = restN[v * 3], qy = restN[v * 3 + 1], qz = restN[v * 3 + 2];
      let px = 0, py = 0, pz = 0, nx = 0, ny = 0, nz = 0;
      for (let k = 0; k < 4; k++) {
        const w = Wt[v * 4 + k] / 255;
        if (!w) continue;
        const mm = e[Jt[v * 4 + k]], n = en[Jt[v * 4 + k]];
        px += w * (mm[0] * rx + mm[4] * ry + mm[8] * rz + mm[12]); py += w * (mm[1] * rx + mm[5] * ry + mm[9] * rz + mm[13]); pz += w * (mm[2] * rx + mm[6] * ry + mm[10] * rz + mm[14]);
        nx += w * (n[0] * qx + n[4] * qy + n[8] * qz); ny += w * (n[1] * qx + n[5] * qy + n[9] * qz); nz += w * (n[2] * qx + n[6] * qy + n[10] * qz);
      }
      const l = Math.hypot(nx, ny, nz) || 1;
      pa[v * 3] = px; pa[v * 3 + 1] = py; pa[v * 3 + 2] = pz; na[v * 3] = nx / l; na[v * 3 + 1] = ny / l; na[v * 3 + 2] = nz / l;
    }
    if (sac && sacNow > 0) sacNormals(pa, na, e, en);
    pos.needsUpdate = nor.needsUpdate = true;
    finMeshes.forEach((mesh, i) => { mesh.matrixAutoUpdate = false; mesh.matrix.copy(mats[finBone[i]]); mesh.matrixWorldNeedsUpdate = true; });
  }
  // ---- the legs while one clip hands over to another ----
  // (mixing two poses bone by bone keeps no foot where it stood; but at a hand-over every foot stands where it sits (each clip
  // begins and ends sitting, the one before taken back by its travel), so for that while each leg is solved again onto its foot's
  // resting place, the body being the mixed one: two-bone IK toward the leg's pole as tools/model/frog_alive.py solves it)
  const legs = ['L', 'R'].flatMap((s) => [true, false].map((front) => {
    const names = front ? ['frontUpper', 'frontLower', 'frontFoot'] : ['thigh', 'shin', 'hop', 'foot'];
    const bones = names.map((n) => index[n + s]), root = at[bones[0]], mid = at[bones[1]], end = at[bones[2]];
    const l1 = root.distanceTo(mid), l2 = mid.distanceTo(end), d0 = end.clone().sub(root).normalize();
    const perp = (v, d) => v.clone().addScaledVector(d, -v.dot(d)).normalize();
    const pole0 = front ? perp(new THREE.Vector3(s === 'L' ? 0.3 : -0.3, 0, -1), d0) : perp(mid.clone().sub(root), d0);
    const n0 = new THREE.Vector3().crossVectors(pole0, d0).normalize();
    const reach = Math.max((l1 + l2) * 0.9995, root.distanceTo(end) + 1e-7);
    return { bones, parent: B[bones[0]].parent, root, mid, end, l1, l2, reach, pole0, F1: basis(mid.clone().sub(root), n0), F2: basis(end.clone().sub(mid), n0) };
  }));
  function basis(x, n) {                                     // (columns: x, n cross x, n)
    const X = x.clone().normalize(), N = n.clone().addScaledVector(X, -n.dot(X)).normalize();
    return new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(N, X), N);
  }
  const ikV = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const ikM = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()], ikQ = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
  function plantLegs() {
    for (const L of legs) {
      const [root, target, d, pole, mid] = ikV;
      root.copy(L.root).applyMatrix4(mats[L.parent]);
      target.copy(L.end).add(shift);
      d.subVectors(target, root);
      const D = d.length();
      d.divideScalar(D || 1);
      const Dc = Math.min(Math.max(D, Math.abs(L.l1 - L.l2) + 1e-6), L.reach);
      const a = (L.l1 * L.l1 - L.l2 * L.l2 + Dc * Dc) / (2 * Dc), h = Math.sqrt(Math.max(L.l1 * L.l1 - a * a, 0));
      pole.copy(L.pole0).applyQuaternion(Rw[L.parent]);
      pole.addScaledVector(d, -pole.dot(d)).normalize();
      mid.copy(root).addScaledVector(d, a).addScaledVector(pole, h);
      const n = pole.clone().cross(d).normalize();
      const R1 = ikM[0].copy(basis(mid.clone().sub(root), n)).multiply(ikM[2].copy(L.F1).transpose());
      const end = root.clone().addScaledVector(d, Dc);
      const R2 = ikM[1].copy(basis(end.sub(mid), n)).multiply(ikM[2].copy(L.F2).transpose());
      const q1 = ikQ[0].setFromRotationMatrix(R1), q2 = ikQ[1].setFromRotationMatrix(R2);
      pose.q[L.bones[0]].copy(Rw[L.parent]).invert().multiply(q1);
      pose.q[L.bones[1]].copy(q1).invert().multiply(q2);
      pose.q[L.bones[2]].copy(q2).invert();                // (the foot as it rests: no turn of its own in the frog's space)
      if (L.bones[3] !== undefined) pose.q[L.bones[3]].identity();
    }
  }
  function restPose() {
    for (let i = 0; i < nb; i++) { pose.q[i].identity(); pose.t[i].set(0, 0, 0); pose.s[i].set(1, 1, 1); }
    hideProps(pose);
    pose.tail.fill(0);
    sacNow = 0;
  }

  const rig = {
    name: 'sit', poses: ['sit'], clips: Object.keys(clips), clip: null,
    set(name) {
      const [clipName, when] = String(name).split('@');
      if (name === 'sit') { cur = prev = null; alive = false; restPose(); apply(); this.name = 'sit'; this.clip = null; return true; }
      if (!clips[clipName] || !Number.isFinite(Number(when))) return false;
      cur = { name: clipName, clip: clips[clipName], from: 0, loop: false, blend: 0 }; prev = null;
      compose(Number(when)); apply();
      alive = false; this.name = name; this.clip = null;
      return true;
    },
    play(name, from, loop = false, how = {}) {
      const clip = clips[name];
      if (!clip) return false;
      if (cur && alive && cur.name === name && cur.from === from && cur.loop === !!loop) return true;      // (the same call again: nothing changes)
      const blend = how && Number.isFinite(how.blend) ? how.blend : cur && alive ? (clip.blendIn ?? 0.25) : 0;
      prev = cur && alive ? cur : null;
      cur = { name, clip: { ...clip, loop: !!loop || clip.loop }, from, loop: !!loop, blend };
      alive = true; this.name = name; this.clip = cur;
      return true;
    },
    tick(t) {
      if (!alive) { heard = null; return; }
      apply(compose(t));
      hear(t);                                               // (its sounds' moments: HER FROG'S SOUNDS above)
    },
    bone(name) { const i = index[name]; return mats[i === undefined ? 0 : i]; },
    carry(point) { return point.applyMatrix4(mats[hips]); },
    tailPoints(points, matrixWorld) {
      if (!alive || !tailRest || points.length !== tailRest.length) return false;
      for (let i = 0; i < points.length; i++) {
        points[i].set(tailRest[i].x + pose.tail[i * 3], tailRest[i].y + pose.tail[i * 3 + 1], tailRest[i].z + pose.tail[i * 3 + 2])
          .applyMatrix4(hipsRigid).applyMatrix4(matrixWorld);
      }
      return true;
    },
    eyes() { return alive || held ? [lidNow.cell, true] : null; },
    api: null,
  };
  rig.api = {
    // (UPDATE 28: each clip's feet's contacts with the floor, `steps` [seconds, foot, 'down' | 'up', 'step' | 'push' | 'land', speed],
    // for its sounds; a fly's moments, `fly`)
    clips: Object.fromEntries(Object.entries(clips).map(([name, c]) => [name, { seconds: (c.frames - (c.loop ? 0 : 1)) / c.fps, loop: c.loop,
      travel: c.travel, heading: c.heading, about: c.about, steps: c.steps || [], fly: c.fly || null }])),
    // (UPDATE 28 A2: the tongue's width across, a share of its width before UPDATE 28; nothing given: what it is)
    tongue(w) { if (Number(w) > 0) tongueK = Number(w) / TONGUE_BAKED; return tongueK * TONGUE_BAKED; },
    // (kaze-sound: the moments of a clip that make a sound, seconds into it: HER FROG'S SOUNDS above)
    moments(name) { return (moments[name] || []).map((m) => ({ ...m })); },
    // the page's turn and place for the frog at moment t of her clock: the playing clip's heading (degrees) and travel (stage x and
    // z, her units) since it began
    heading(t) { if (!cur || !alive) return 0; const c = cur.clip; return sample(c, t - cur.from, other).m.heading; },
    travel(t) { if (!cur || !alive) return [0, 0]; const m = sample(cur.clip, t - cur.from, other).m; return [m.travelX, m.travelZ]; },
    now() { return cur ? { name: cur.name, from: cur.from, loop: cur.loop, blend: cur.blend, prev: prev ? prev.name : null, alive, lid: lidNow.lid,
      sink: lidNow.sink, memb: lidNow.memb, cell: lidNow.cell, throat: sacNow } : null; },
    // (for checks only: the eyes held at { sink, memb } whatever plays, from the next picture on; null lets them go)
    hold(v) { held = v && Number.isFinite(v.sink) && Number.isFinite(v.memb) ? { sink: v.sink, memb: v.memb } : null; return held; },
    // (for checks: the living layer's blink at moment t of her clock, [sink, memb], as it would be laid on a clip that takes it whole)
    blinkAt(t) { const b = blinkAt(t); return [b[0], b[1]]; },
    life(on) { if (on !== undefined) lifeOn = !!on; return lifeOn; },
    // the page's nudge of the whole frog in its own space (x, z, her units): what its box, placed on whole pixels, could not
    // place (so that a frog moved along by its clips never jumps by a pixel when the page moves its box on)
    shift(x, z) { shift.set(x || 0, 0, z || 0); return true; },
    // for checks: every point of the frog as it is just now (frog space; its props' points left out, UPDATE 23: propPoints), and
    // each bone's matrix
    points() { return Array.from(PROPS ? pos.array.subarray(0, PROPS.first * 3) : pos.array); },
    propPoints() { return PROPS ? Array.from(pos.array.subarray(PROPS.first * 3)) : []; },
    // (UPDATE 23: where each prop's own middle is just now, frog space, and whether it is on the stage: for the cues and close-ups)
    props() {
      if (!PROPS) return {};
      const out = {};
      for (const name of PROPS.bones) { const i = index[name], e = mats[i].elements; v3.copy(at[i]).applyMatrix4(mats[i]); out[name] = { at: [v3.x, v3.y, v3.z], on: v3.y > -50 && e[0] * e[0] + e[1] * e[1] + e[2] * e[2] > 1e-4 }; }
      return out;
    },
    matrices() { return mats.map((mm) => Array.from(mm.elements)); },
    bones: B.map((b) => b.name),
  };
  rig.set('sit');
  for (const mesh of meshes) mesh.frustumCulled = false;
  return rig;
}

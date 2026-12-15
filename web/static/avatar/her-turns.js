// her-turns.js: FOR CHECKS ONLY (nothing here runs unless it is called; the app never loads it).
// Her motions seen from every side (the angles round, 20 Nov 2026; Albert: "make sure that all the animations are properly
// made with their effect from all the angles. So there are no issues when I rotate her with the animations glitching").
// The page's part of tools/model/turn_check.py (the gate: every thing she holds and every drawn effect, with her standing
// turn set from the start to 0, 30 ... 330 degrees, against the same motion at turn 0) and of the angle sheets.
// her.html loads it; a page of an older build gets it with a script tag (turn_check.py says how).
//   turns.check(folder)            the gate's numbers, one file a motion into that folder of the receiver's (port 8790)
//   turns.check(folder, ['kiss'])  only the motions named
//   turns.shoot(folder, plan)      the sheets' pictures: plan [[motion, [picture numbers at 30 a second]], ...]
//   turns.state()                  how far it is
// Both run by themselves in pieces (a page that is not on screen may not run one script for long) and end with the
// file `finished` in the folder.
(() => {
  const TURNS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
  // (her.html FILMS: how long each film is; a tease's and a gesture's length comes from its motion)
  const ACTIVITY = { music: 21.4, thinking: 18.5, smoking: 28.9, cigarette: 14.6, video: 19.6, video2: 19.6, coding: 21, phone: 19.9, nails: 12.8, stretch: 12.6,
    lounge: 20.8, lounge2: 21.8, sleep: 15.6, doze: 17.2, reading: 20.4, gaming: 27.6, dancing: 20.6 };
  const TEASE = ['clap', 'eyeroll', 'point', 'beckon', 'kiss', 'wag', 'shoulder', 'shoulder2', 'shrug', 'tap', 'lean', 'lean2'];
  const GESTURE = { greet: 'greet_01', wave: 'wave_goodbye_01', agree: 'agree', laugh: 'laugh_01', complain: 'complain_01' };
  const NAMES = [...Object.keys(ACTIVITY), ...TEASE, ...Object.keys(GESTURE)];
  const kindOf = (name) => (name in ACTIVITY ? 'activity' : TEASE.includes(name) ? 'tease' : name in GESTURE ? 'gesture' : null);
  const seconds = (name) => (name in ACTIVITY ? ACTIVITY[name] : TEASE.includes(name) ? 1.7 + (kaze.clipInfo()['tease_' + name] || { length: 3 }).length
    : 1.4 + (kaze.clipInfo()[GESTURE[name]] || { length: 3 }).length);
  // THE TABLE (her.js FX: "seen from every side"; tools/model/turn_check.py prints it). A drawn effect is a flat mark that
  // faces the viewer at every turn and is never mirrored; its PLACE is a place in the scene, which is turned with her.
  //   RIM     a flat mark stands this far before its place at least, toward the viewer, so that it is not cut by the part
  //           it is born on; its own standoff (`near`) is a step along the way the scene faces: near x cos(turn)
  //   (a burst's strokes, a clap's two arcs, a burst of squares: ONE mark of several pieces: whole in the picture at every
  //   turn round its middle and NEVER turned over; a fan with a way of its own, the three strokes beside her head, is turned
  //   about its middle as cos(turn): upright from her side, its own mirror picture from behind; a beamed pair's MIDDLE is
  //   its place, half its width out from its cup; her ring seen from behind is turned over about its own steepest line, so
  //   it is never seen turning over. All since T2, 20 Nov: until then each of them jumped in one picture, THE DRAG below)
  //   RING    her ring of smoke is a ring in the air with a way of its own: an oval as narrow as it is seen, never under this
  //   SHAPE   the ripple on the glass: a ring that lies on the glass before her: narrowed by cos(turn), never under this
  const RIM = 0.03, RING = 0.3, SHAPE = 0.25, LIFT = 0.02;
  const MODE = { ray: 1, smack: 1, bit: 1, arc: 2 }, NARROW = { ripple: SHAPE }, CLOUD = { smoke: 1, arc: 1, wisp: 1 };
  const W = 16;                                   // kaze.fxWhere(): numbers a copy: its place (3), its group's middle (3), its own way (3), the place its depth is taken at (x, z), its standoff, a shift in the picture, its side of her head, a beamed pair's width with the way it goes out, 1 if its drift is the picture's (a sigh)
  const tick = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  const post = (name, body, folder) => { const q = new XMLHttpRequest(); q.open('POST', 'http://127.0.0.1:8790/save?name=' + name + '&dir=' + folder, false); q.send(body); return q.status === 200; };
  const S = { doing: null, at: '', done: 0, of: 0, err: null, t0: 0, finished: true };

  // What a row of kaze.trace() holds, and where.
  const layout = () => {
    const head = kaze.traceHead(), at = {};
    let o = 0;
    for (const [name, count] of head.fields) { at[name] = o; o += count; }
    const things = head.props.filter((p) => p.rides !== 'fx'), copies = head.props.filter((p) => p.rides === 'fx');
    return { head, at, width: head.width, things, copies, kinds: copies.map((c) => c.name.split('.')[0]), nT: things.length, nC: copies.length };
  };
  // a 3 x 4 (rows) times a 3 x 4 at o in b, into out
  const mul = (a, ao, b, bo, out) => {
    for (let r = 0; r < 3; r++) {
      const x = a[ao + r * 4], y = a[ao + r * 4 + 1], z = a[ao + r * 4 + 2];
      for (let c = 0; c < 4; c++) out[r * 4 + c] = x * b[bo + c] + y * b[bo + 4 + c] + z * b[bo + 8 + c] + (c === 3 ? a[ao + r * 4 + 3] : 0);
    }
    return out;
  };
  // Where the table puts a copy at the turn A: [x, y, depth as drawn, depth of its place] on the stage. w: its 13 numbers at
  // o; baked: they were read off the picture of turn 0 (a build whose page does not say them): its standoff is in its place.
  const expected = (A, w, o, kind, layer, baked, out) => {
    const s = Math.sin(A), c = Math.cos(A), px = w[o], py = w[o + 1], pz = w[o + 2], near = w[o + 11];
    let x = px * c + pz * s, y = py;
    const mode = baked ? 0 : MODE[kind] || 0;
    if (mode === 1) {
      // (one mark of several pieces: whole in the picture round its middle, never turned over; a fan, whose own way the
      // page says (w 6, 7), is turned about its middle by (up - its way) x (1 - cos(turn)): her.js fxSwing)
      let dx = px - w[o + 3], dy = py - w[o + 4];
      if (w[o + 6] || w[o + 7]) { const a = Math.atan2(w[o + 7], w[o + 6]), d = ((a < 0 ? -HALF : HALF) - a) * (1 - c), cd = Math.cos(d), sd = Math.sin(d), x0 = dx; dx = x0 * cd - dy * sd; dy = x0 * sd + dy * cd; }
      x = w[o + 3] * c + w[o + 5] * s + dx + (pz - w[o + 5]) * s; y = w[o + 4] + dy;
    } else if (mode === 2) {
      const nx = w[o + 6], ny = w[o + 7], nz = w[o + 8], rho = -nx * s + nz * c;
      let dx = px - w[o + 3], dy = py - w[o + 4], dz = pz - w[o + 5];
      if (rho < 0) {                                              // (seen from behind: turned over about its own steepest line, her.js fxRingSeen)
        const h = Math.hypot(nx, nz) || 1, vx = -nz / h, vz = nx / h;
        let ax = ny * vz, ay = nz * vx - nx * vz, az = -ny * vx;
        const al = Math.hypot(ax, ay, az) || 1;
        ax /= al; ay /= al; az /= al;
        const k = 2 * (dx * ax + dy * ay + dz * az);
        dx = k * ax - dx; dy = k * ay - dy; dz = k * az - dz;
      }
      let ux = ny * c, uy = -nz * s - nx * c, uz = ny * s;         // n x (the way to the viewer, in the scene: -s, 0, c)
      const ul = Math.hypot(ux, uy, uz);
      if (Math.abs(rho) < RING && ul > 1e-6) {
        ux /= ul; uy /= ul; uz /= ul;
        const wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux;      // n x u
        const a = dx * ux + dy * uy + dz * uz, b = (dx * wx + dy * wy + dz * wz) * (rho < 0 ? -1 : 1);
        x = w[o + 3] * c + w[o + 5] * s + a * (ux * c + uz * s) + b * RING * (nx * c + nz * s) / ul; y = w[o + 4] + a * uy + b * RING * ny / ul;
      } else { x = (w[o + 3] + dx) * c + (w[o + 5] + dz) * s; y = w[o + 4] + dy; }
    }
    x += w[o + 12] + (w[o + 14] ? 0.5 * (w[o + 14] * c - Math.abs(w[o + 14])) : 0);      // (and a beamed pair's MIDDLE is the place, half its width out from its cup: it is drawn from its first note on)
    // (its standoff: along the way the scene faces, and out from its side of her head; the rim at least, toward the viewer)
    const rim = Math.min(near, RIM), faces = c - w[o + 13] * s, stand = baked ? 0 : Math.max(near * faces, rim);
    const hair = (CLOUD[kind] ? 0.00002 : 0.0012 * (baked ? 1 : Math.max(c, 1 / 3))) * layer;
    out[0] = x; out[1] = y; out[2] = -w[o + 9] * s + w[o + 10] * c + stand + hair; out[3] = -w[o + 9] * s + w[o + 10] * c + (baked ? 0 : near * Math.max(faces, 0));
    return out;
  };

  // One film lived once, her standing turn set from the start; each(i, row) after every thirtieth of a second from moment 0.
  const live = (name, degrees, each) => {
    const steps = window.films.steps(name), total = Math.round(seconds(name) * 30), A = degrees * Math.PI / 180;
    kaze.restart(); kaze.setTurn(A);
    let next = 0;
    for (let i = 0; i < total; i++) {
      while (next < steps.length && steps[next][0] <= i / 30 + 1e-9) { steps[next++][1](kaze); kaze.setTurn(A); }
      const rows = kaze.trace(i / 30), n = rows.length;
      if (each && n) each(i, rows.subarray(n - S.L.width, n), total);
    }
    window.films.reset(); kaze.setTurn(0);
  };

  // Her body as she is just now, on the stage: each point of her; and, a picture of 0.008 a cell, how near the viewer she
  // is in each cell (as she is: bt; as she is drawn, her head 0.02 nearer: bd).
  const G = { x0: -0.9, y0: -0.15, cell: 0.008, nx: 225, ny: 235 };
  const body = { n: 0, at: null, bt: new Float32Array(G.nx * G.ny), bd: new Float32Array(G.nx * G.ny), headFrom: 0, part: null };
  const bodyNow = (K) => {
    const fill = kaze.meshes().fill, p = fill.geometry.attributes.position.array, n = p.length / 3;
    if (!body.at) {
      body.n = n; body.at = new Float32Array(n * 3); body.part = new Uint8Array(n);
      const index = fill.geometry.index.array;
      for (const g of fill.geometry.groups) for (let i = g.start; i < g.start + g.count; i++) body.part[index[i]] = g.materialIndex;
      let first = n;
      for (let v = 0; v < n; v++) if (body.part[v] === 5 && v < first) first = v;
      body.headFrom = first;
    }
    body.bt.fill(-1e9); body.bd.fill(-1e9);
    const at = body.at, { x0, y0, cell, nx, ny } = G;
    for (let v = 0; v < n; v++) {
      const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2];
      const sx = K[0] * x + K[1] * y + K[2] * z + K[3], sy = K[4] * x + K[5] * y + K[6] * z + K[7], sz = K[8] * x + K[9] * y + K[10] * z + K[11];
      at[v * 3] = sx; at[v * 3 + 1] = sy; at[v * 3 + 2] = sz;
      const ix = Math.floor((sx - x0) / cell), iy = Math.floor((sy - y0) / cell);
      if (ix < 1 || iy < 1 || ix >= nx - 1 || iy >= ny - 1) continue;
      const zd = sz + (body.part[v] === 5 ? LIFT : 0);
      for (const c of [iy * nx + ix, iy * nx + ix - 1, iy * nx + ix + 1, iy * nx + ix - nx, iy * nx + ix + nx]) { if (sz > body.bt[c]) body.bt[c] = sz; if (zd > body.bd[c]) body.bd[c] = zd; }
    }
  };
  const cellOf = (x, y) => { const ix = Math.floor((x - G.x0) / G.cell), iy = Math.floor((y - G.y0) / G.cell); return ix < 0 || iy < 0 || ix >= G.nx || iy >= G.ny ? -1 : iy * G.nx + ix; };

  // REPORTED, not this gate's to judge (her tail is the walk helper's): how far her tail's tube is in her legs or her body,
  // from its middle line (the trace's), its own radius (read off its mesh once) and the nearest point of her skin with the
  // way that point faces. The first third of it is left out: its root lies in her seat on purpose (her.js TAIL_ROOT).
  const tailR = { r: null };
  const tailIn = (row, K) => {
    const L = S.L, rings = L.head.rings, T = L.at.tail, out = { deep: 0, part: -1 };
    if (!tailR.r) {
      const tp = kaze.meshes().tail[0].geometry.attributes.position.array, r = new Float32Array(rings);
      for (let i = 0; i < tp.length; i += 3) {
        let best = 1e9, which = 0;
        for (let k = 0; k < rings; k++) { const d = Math.hypot(tp[i] - row[T + k * 3], tp[i + 1] - row[T + k * 3 + 1], tp[i + 2] - row[T + k * 3 + 2]); if (d < best) { best = d; which = k; } }
        if (best < 0.06 && best > r[which]) r[which] = best;
      }
      tailR.r = r;
    }
    const normal = kaze.meshes().fill.geometry.attributes.normal.array, at = body.at;
    for (let k = Math.ceil(rings / 3); k < rings; k++) {
      const x = row[T + k * 3], y = row[T + k * 3 + 1], z = row[T + k * 3 + 2];
      let best = 0.0036, v = -1;                               // (within 0.06 of her skin)
      for (let i = 0; i < body.n; i++) {                        // (her torso and her legs only: her hand hangs beside her tail by design)
        const part = body.part[i];
        if (part !== 0 && part !== 3 && part !== 4) continue;
        const dx = at[i * 3] - x, dy = at[i * 3 + 1] - y;
        if (dy > 0.06 || dy < -0.06 || dx > 0.06 || dx < -0.06) continue;
        const d = dx * dx + dy * dy + (at[i * 3 + 2] - z) ** 2;
        if (d < best) { best = d; v = i; }
      }
      if (v < 0) continue;
      const nx = normal[v * 3], ny = normal[v * 3 + 1], nz = normal[v * 3 + 2];
      const out3 = (K[0] * nx + K[1] * ny + K[2] * nz) * (x - at[v * 3]) + (K[4] * nx + K[5] * ny + K[6] * nz) * (y - at[v * 3 + 1]) + (K[8] * nx + K[9] * ny + K[10] * nz) * (z - at[v * 3 + 2]);
      const deep = tailR.r[k] - out3;                          // (how far its tube reaches under her skin there)
      if (deep > out.deep) { out.deep = deep; out.part = body.part[v]; out.ring = k; }
    }
    return out;
  };

  // How far a thing reaches out of her canvas to either side (her canvas is 1.2 of her units wide; under 0: inside it).
  const edgeD = new Float32Array(12);
  const edgeOf = (K, row, o, probes) => {
    mul(K, 0, row, o, edgeD);
    let far = 0;
    for (const q of probes) far = Math.max(far, Math.abs(edgeD[0] * q[0] + edgeD[1] * q[1] + edgeD[2] * q[2] + edgeD[3]));
    return far - 0.6;
  };
  // The gate's numbers for one motion.
  const checkOne = async (name, folder, turns) => {
    const L = S.L, { at, nT, nC, kinds } = L, P0 = at.props, F0 = P0 + nT * 13, says = typeof kaze.fxWhere === 'function';
    const strict = new URLSearchParams(location.search).get('lookback') === '0';
    const rows0 = [], where0 = [], D = new Float32Array(12), D0 = new Float32Array(12), E = new Float32Array(4), Wb = new Float32Array(W), Rk = new Float32Array(12);
    const out = { name, kind: kindOf(name), host: location.host, lookback: !strict, says, seconds: seconds(name), turns: {}, kinds: {}, things: {}, table: { RIM, RING, SHAPE } };
    // turn 0: kept, row by row
    live(name, 0, (i, row) => { rows0.push(row.slice()); where0.push(says ? kaze.fxWhere().slice() : null); });
    await tick();
    // what there is to see in it, and when: for the sheets' moments
    const total = rows0.length, feats = {}, age = new Int32Array(nC);
    for (let i = 0; i < total; i++) {
      const r = rows0[i], seen = {};
      // (an effect counts three times: there at all; just born, within 0.3 s; grown, 0.8 s old and more: a sheet then has it both ways)
      for (let c = 0; c < nC; c++) {
        age[c] = r[F0 + c * 13] > 0 ? age[c] + 1 : 0;
        if (age[c] > 0 && age[c] <= 9) seen['fx:' + kinds[c] + ':new'] = 1;
        if (age[c] >= 24) seen['fx:' + kinds[c] + ':old'] = 1;
      }
      for (let j = 0; j < nT; j++) {
        const f = r[P0 + j * 13];
        if (f < 1) continue;
        seen['thing:' + L.things[j].name] = 1;
        for (let b = 0; b < 6; b++) if ((f - 1) & (1 << b)) seen['part:' + L.things[j].name + ':' + b] = 1;
      }
      for (let c = 0; c < nC; c++) if (r[F0 + c * 13] > 0) seen['fx:' + kinds[c]] = (seen['fx:' + kinds[c]] || 0) + 1;
      for (const f in seen) (feats[f] = feats[f] || new Float32Array(total))[i] = seen[f];
    }
    for (const f in feats) if (!f.startsWith('fx:') || f.split(':').length === 2) (f.startsWith('fx:') ? out.kinds : out.things)[f.slice(f.indexOf(':') + 1)] = Array.from(feats[f]).filter((x) => x > 0).length;
    out.moments = moments(feats, total);
    // every turn against it
    for (const degrees of turns) {
      const A = degrees * Math.PI / 180, sA = Math.sin(A), cA = Math.cos(A);
      const T = { world: 0, pose: 0, bits: 0, thing: 0, thingAt: null, edge: 0, edgeAt: null, born: 0, bornAt: [], mirror: 0, flat: 0, own: 0, kinds: {}, tail: { deep: 0 } };
      const K0t = new Float32Array(12);
      S.at = name + ' ' + degrees;
      live(name, degrees, (i, row) => {
        const r0 = rows0[i], K = row.subarray(at.world, at.world + 12), K0 = r0.subarray(at.world, at.world + 12), t = i / 30;
        // her own place: turn 0's, turned
        for (let c = 0; c < 4; c++) { K0t[c] = K0[c] * cA + K0[8 + c] * sA; K0t[4 + c] = K0[4 + c]; K0t[8 + c] = -K0[c] * sA + K0[8 + c] * cA; }
        for (let k = 0; k < 12; k++) T.world = Math.max(T.world, Math.abs(K[k] - K0t[k]));
        if (strict) for (let k = at.skin; k < at.q; k++) { const d = Math.abs(row[k] - r0[k]); if (d > T.pose) T.pose = d; }
        const turned = Math.abs(Math.atan2(K0[2], K0[10])) > 0.1;      // (she is turned by herself just now: her screen, a turn of her dance, over her shoulder)
        // her things
        for (let j = 0; j < nT; j++) {
          const o = P0 + j * 13;
          if (row[o] !== r0[o]) { T.bits++; continue; }
          if (strict && row[o] > 0) for (let k = 1; k < 13; k++) { const d = Math.abs(row[o + k] - r0[o + k]); if (d > T.thing) { T.thing = d; T.thingAt = [L.things[j].name, +t.toFixed(2)]; } }
          // (and it stays in her canvas, 0.6 to either side of its middle, where it is inside it at turn 0)
          if (row[o] > 0 && edgeOf(K0, r0, o + 1, L.things[j].probes) <= 0) { const e = edgeOf(K, row, o + 1, L.things[j].probes); if (e > T.edge) { T.edge = e; T.edgeAt = [L.things[j].name, +t.toFixed(2)]; } }
        }
        // her drawn effects
        const whereA = says ? kaze.fxWhere() : null, sample = i % 3 === 0;
        let any = false;
        for (let c = 0; c < nC; c++) {
          const o = F0 + c * 13, f = row[o] > 0, f0 = r0[o] > 0;
          if (f !== f0) { T.born++; if (T.bornAt.length < 4) T.bornAt.push([L.copies[c].name, +t.toFixed(2), f ? 'only now' : 'only at 0']); }
          if (!f) continue;
          const kind = kinds[c], Q = T.kinds[kind] || (T.kinds[kind] = { n: 0, scene: 0, place: 0, placeAt: null, depth: 0, narrow: 0, through: 0, throughAt: null, lost: 0, lostAt: null, covered: 0 });
          mul(K, 0, row, o + 1, D);
          const det = D[0] * D[5] - D[1] * D[4];
          T.flat = Math.max(T.flat, Math.abs(D[2]), Math.abs(D[6]), Math.abs(D[8]), Math.abs(D[9]));
          if (!(det > 0)) T.mirror++;
          // (its place: the page's own word for it at this turn; else turn 0's; else read off turn 0's picture)
          let w = null, wo = 0, baked = false;
          if (says && !strict) { w = whereA; wo = c * W; }
          else if (says && f0) {
            w = where0[i]; wo = c * W;
            // (a sigh goes aside to where her face points in the PICTURE: its drift is taken as the page has it at this turn;
            // `scene` below holds it to the length it has at turn 0)
            if (whereA[c * W + 15] > 0) { Wb.set(w.subarray(wo, wo + W)); Wb[12] = whereA[c * W + 12]; w = Wb; wo = 0; }
          }
          else if (f0) {
            mul(K0, 0, r0, o + 1, D0);
            const hair = (CLOUD[kind] ? 0.00002 : 0.0012) * (c + 1);
            Wb.fill(0); Wb[0] = Wb[3] = Wb[9] = D0[3]; Wb[1] = Wb[4] = D0[7]; Wb[2] = Wb[5] = Wb[10] = D0[11] - hair;
            w = Wb; wo = 0; baked = true;
          }
          if (!w) continue;
          Q.n++;
          if (says && strict && f0) for (let k = 0; k < W; k++) {
            const a = whereA[c * W + k], b = where0[i][c * W + k];
            // (a sigh's drift: as long as at turn 0, whichever side it goes to, give or take its sway of 0.012 either way)
            Q.scene = Math.max(Q.scene, k === 12 && whereA[c * W + 15] > 0 ? Math.max(0, Math.abs(Math.abs(a) - Math.abs(b)) - 0.025) : Math.abs(a - b));
          }
          expected(A, w, wo, kind, c + 1, baked, E);
          const off = Math.hypot(D[3] - E[0], D[7] - E[1]), deep = Math.abs(D[11] - E[2]);
          if (off > Q.place) { Q.place = off; Q.placeAt = [L.copies[c].name, +t.toFixed(2)]; }
          if (turned && off > T.own) T.own = off;
          if (deep > Q.depth) Q.depth = deep;
          if (f0 && kind !== 'arc') {
            mul(K0, 0, r0, o + 1, D0);
            const ratio = (Math.hypot(D[0], D[4]) / Math.hypot(D[1], D[5])) / (Math.hypot(D0[0], D0[4]) / Math.hypot(D0[1], D0[5]));
            const want = NARROW[kind] ? Math.max(Math.abs(cA), NARROW[kind]) : 1;
            Q.narrow = Math.max(Q.narrow, Math.abs(ratio / want - 1));
          }
          // covering: how much of it is seen over her, as drawn and as its place says
          if (!sample) continue;
          if (!any) { bodyNow(K); any = true; }
          const probes = L.copies[c].probes;
          let sd = 0, hi = 0, lo = 0;
          for (const q of probes) {
            const lx = D[0] * q[0] + D[1] * q[1] + D[2] * q[2], ly = D[4] * q[0] + D[5] * q[1] + D[6] * q[2], lz = D[8] * q[0] + D[9] * q[1] + D[10] * q[2];
            const cd = cellOf(D[3] + lx, D[7] + ly), ct = cellOf(E[0] + lx, E[1] + ly);
            if (cd < 0 || D[11] + lz > body.bd[cd]) sd++;
            if (ct < 0 || E[3] + lz + 0.12 > body.bt[ct]) hi++;
            if (ct < 0 || E[3] + lz > body.bd[ct] + 0.01) lo++;
          }
          const n = probes.length, through = (sd - hi) / n, lost = (lo - sd) / n;
          if (through > Q.through) { Q.through = through; Q.throughAt = [L.copies[c].name, +t.toFixed(2), +(sd / n).toFixed(2), +(hi / n).toFixed(2)]; }
          if (lost > Q.lost) { Q.lost = lost; Q.lostAt = [L.copies[c].name, +t.toFixed(2), +(sd / n).toFixed(2), +(lo / n).toFixed(2)]; }
          Q.covered = Math.max(Q.covered, 1 - sd / n);
        }
        if (i % 6 === 0) {
          if (!any) bodyNow(K);
          const tail = tailIn(row, K);
          if (tail.deep > T.tail.deep) T.tail = { deep: +tail.deep.toFixed(4), part: tail.part, ring: tail.ring, t: +t.toFixed(2) };
        }
      });
      for (const Q of Object.values(T.kinds)) for (const k of ['scene', 'place', 'depth', 'narrow', 'through', 'lost', 'covered']) Q[k] = +Q[k].toFixed(5);
      for (const k of ['world', 'pose', 'thing', 'flat', 'own']) T[k] = +T[k].toFixed(6);
      out.turns[degrees] = T;
      await tick();
    }
    post('turn-' + name, JSON.stringify(out), folder);
  };

  // The moments of a film that show every drawn effect and every thing of it at least once, three to six: each time the
  // moment that shows most of what has not been shown yet, well inside the stretch each is there for. As picture numbers.
  const moments = (feats, total) => {
    const names = Object.keys(feats), inside = {}, most = {};
    for (const f of names) {
      const a = feats[f], c = new Float32Array(total);
      let run = 0;
      for (let i = 0; i < total; i++) { run = a[i] > 0 ? run + 1 : 0; c[i] = run; }
      run = 0;
      for (let i = total - 1; i >= 0; i--) { run = a[i] > 0 ? run + 1 : 0; c[i] = Math.min(c[i], run); }
      inside[f] = c; most[f] = Math.max(...a);
    }
    const left = new Set(names), picked = [];
    while (left.size && picked.length < 6) {
      let best = -1, at = -1;
      for (let i = 0; i < total; i++) {
        let score = 0;
        for (const f of left) if (feats[f][i] > 0) score += 1 + Math.min(inside[f][i], 20) / 20 + 0.5 * feats[f][i] / most[f];
        if (score > best + 1e-9) { best = score; at = i; }
      }
      if (at < 0 || best <= 0) break;
      picked.push({ i: at, shows: [...left].filter((f) => feats[f][at] > 0) });
      for (const f of names) if (feats[f][at] > 0) left.delete(f);
    }
    for (const share of [0.5, 0.25, 0.75, 0.12, 0.88]) {       // (a film with little to show: moments spread over it)
      if (picked.length >= 3) break;
      const i = Math.round(share * (total - 1));
      if (picked.every((p) => Math.abs(p.i - i) > 20)) picked.push({ i, shows: names.filter((f) => feats[f][i] > 0) });
    }
    return picked.sort((a, b) => a.i - b.i).map((p) => ({ i: p.i, t: +(p.i / 30).toFixed(2), shows: p.shows }));
  };

  // (How long a job takes is the machine's doing: a film's pass is 0.4 s while a call waits in the page and nothing else
  // loads the Mac, six times that in a hidden pane with no call waiting, and 9 s and more while another helper's gate
  // runs: one step of her life then takes 10 ms instead of 0.7. Measured on 20 Nov. Nothing in the page mends that.)
  const run = (what, folder, work) => {
    if (!S.finished) return 'busy: ' + S.doing + ' ' + S.at;
    Object.assign(S, { doing: what, at: '', done: 0, err: null, t0: Date.now(), finished: false, L: layout() });
    (async () => {
      try { await work(); } catch (e) { S.err = String((e && e.stack) || e).slice(0, 600); post('error', S.err, folder); }
      S.finished = true;
      post('finished', JSON.stringify({ what, done: S.done, of: S.of, err: S.err, seconds: Math.round((Date.now() - S.t0) / 1000) }), folder);
    })();
    return 'started ' + what + ' into ' + folder;
  };
  // ---- THE DRAG (20 Nov, the round's second part): he drags her round while her effects are in the air ----
  // "At exactly 90 and 270 degrees, while he drags her through the side view, a beamed pair of notes jumps by its width, and
  // the burst, the clap's arcs and the three strokes flip left to right." The runs above turn her once, from the start, and
  // look at 12 turns 30 degrees apart: a jump between two of them is not seen there. Here a film is lived with her standing
  // turn at `from` up to a moment while its effects live, and she is then turned once right round in steps of `step` degrees,
  // her life going on a ten-millionth of a second a step (0.036 ms a round: the fastest note drifts 0.00001 in that; at a
  // millionth it was 0.0001. What did change by more between the first turn and the same turn a round later was her clock's
  // doing, a drawing on twos or a square's turn, and that copy is left out of that round: `unsteady`).
  // Between two NEIGHBOURING turns, for every copy that lives (tools/model/turn_check.py --drag judges; DRAG there has the limits):
  //   jump    how far it went in the picture, beyond what her turn explains: (how far its place is from her upright + pi/2
  //           x how far it is from its mark's middle or half a beamed pair's width) x the step, and beyond what the page
  //           says its place moved by itself (kaze.fxWhere: her head turning back to him, as he sees her); raw: the move itself
  //   rot     how far its own turn went, beyond 2 x the step;  size: its width and its height, beyond 4 x the step
  //   born    it is there at one turn and not at the next (a copy that comes or goes ONCE in a round did so by her clock)
  //   over    a mark of several pieces (the copies of one kind round one middle): turning its pieces OVER (left to right)
  //           gives the next turn's pieces better than turning them does; over0: the same against the first turn
  //   mirror  its own drawing is mirrored;  thin: a mark of three pieces and more is so much narrower for its length than at
  //           the first turn;  narrow: a copy's own width for its height against the first turn;  moved: what the page says
  //           its place moved by itself at most, a step (reported: with her look back on that is her head)
  const DRAG = { dt: 1e-7, most: 8, named: { notes: 1, ray: 1, smack: 1, bit: 1, arc: 1 } }, HALF = Math.PI / 2;
  // a film lived from its start to the picture `pic` (30 a second), her standing turn A all the way; each(i, row) after every step
  const liveTo = (name, A, pic, each) => {
    const steps = window.films.steps(name);
    kaze.restart(); kaze.setTurn(A);
    let next = 0;
    for (let i = 0; i <= pic; i++) {
      while (next < steps.length && steps[next][0] <= i / 30 + 1e-9) { steps[next++][1](kaze); kaze.setTurn(A); }
      const rows = kaze.trace(i / 30), n = rows.length;
      if (each && n) each(i, rows.subarray(n - S.L.width, n));
    }
  };
  // every life of every copy in that film: [which copy, the first picture it is there, the last]
  const livesOf = (name, A) => {
    const L = S.L, { at, nT, nC } = L, F0 = at.props + nT * 13, since = new Int32Array(nC).fill(-1), out = [];
    let last = 0;
    liveTo(name, A, Math.round(seconds(name) * 30) - 1, (i, row) => {
      for (let c = 0; c < nC; c++) {
        const there = row[F0 + c * 13] > 0;
        if (there && since[c] < 0) since[c] = i;
        if (!there && since[c] >= 0) { out.push([c, since[c], i - 1]); since[c] = -1; }
      }
      last = i;
    });
    for (let c = 0; c < nC; c++) if (since[c] >= 0) out.push([c, since[c], last]);
    window.films.reset(); kaze.setTurn(0);
    return out;
  };
  // the moments to turn her at: each time the picture inside the most lives not shown yet (a kind not shown yet counts 20
  // lives, a life of a kind that jumped on f4fb961 four), well inside them; `most` moments at most (8)
  const momentsOf = (all, kinds, most) => {
    const left = new Set(all.map((_, j) => j)), kindsLeft = new Set(all.map((l) => kinds[l[0]])), picked = [], total = Math.max(0, ...all.map((l) => l[2])) + 1;
    while (left.size && picked.length < most) {
      let best = 0, at = -1;
      for (let i = 1; i < total; i++) {
        let score = 0;
        for (const j of left) { const [c, a, b] = all[j]; if (i >= a && i <= b) score += (kindsLeft.has(kinds[c]) ? 20 : DRAG.named[kinds[c]] ? 4 : 1) * (b > a ? 1 - 0.5 * Math.abs(2 * (i - a) / (b - a) - 1) + 0.01 * (i - a) / (b - a) : 1); }      // (of two pictures as good, the later: a burst has flown out by then)
        if (score > best + 1e-9) { best = score; at = i; }
      }
      if (at < 0) break;
      picked.push(at);
      for (const j of [...left]) { const [c, a, b] = all[j]; if (at >= a && at <= b) { left.delete(j); kindsLeft.delete(kinds[c]); } }
    }
    // (a life may be two pictures long: on f4fb961 a burst of squares at her phone or her pad, size 0.7, is under the floor of
    // fxStep from its third picture on. So a moment may be a life's first or last picture: the round's 0.036 ms end before the next.)
    return picked.sort((x, y) => x - y);
  };
  // how well a turning (0) and a turning over (1) of one mark's pieces gives the same mark's pieces at another turn (1: exactly):
  // their places about their common middle and each piece's own upright, as complex numbers: sum conj(p) q against sum p q
  const fit = (G0, G1, out) => {
    let rr = 0, ri = 0, fr = 0, fi = 0, n0 = 0, n1 = 0;
    const kk = Math.sqrt(G0.r2 * G1.r2);
    for (let j = 0; j < G0.ids.length; j++) {
      const px = G0.pts[4 * j], py = G0.pts[4 * j + 1], ax = G0.pts[4 * j + 2], ay = G0.pts[4 * j + 3], qx = G1.pts[4 * j], qy = G1.pts[4 * j + 1], bx = G1.pts[4 * j + 2], by = G1.pts[4 * j + 3];
      rr += px * qx + py * qy + kk * (ax * bx + ay * by); ri += px * qy - py * qx + kk * (ax * by - ay * bx);
      fr += px * qx - py * qy + kk * (ax * bx - ay * by); fi += px * qy + py * qx + kk * (ax * by + ay * bx);
      n0 += px * px + py * py + G0.r2; n1 += qx * qx + qy * qy + G1.r2;
    }
    const N = Math.sqrt(n0 * n1);
    out[0] = N > 1e-12 ? Math.hypot(rr, ri) / N : 1; out[1] = N > 1e-12 ? Math.hypot(fr, fi) / N : 0;
    return out;
  };
  const sameIds = (a, b) => a.length === b.length && a.every((x, j) => x === b[j]);
  const dragOne = async (name, folder, opt) => {
    const L = S.L, { at, nT, nC, kinds } = L, F0 = at.props + nT * 13, from = opt.from || 0, step = opt.step || 1, n = Math.round(360 / step), dA = step * Math.PI / 180, A0 = from * Math.PI / 180;
    const all = livesOf(name, A0), picks = opt.at || momentsOf(all, kinds, opt.most || DRAG.most), shown = new Set();
    await tick();
    const out = { name, kind: kindOf(name), host: location.host, lookback: new URLSearchParams(location.search).get('lookback') !== '0', says: typeof kaze.fxWhere === 'function', from, step, lives: all.length, shown: 0,
      moments: picks.map((i) => +(i / 30).toFixed(2)), kinds: {} };
    const N = 9, D = new Float32Array(12), F = [0, 0], first = new Float64Array(nC * N), worst = new Float64Array(nC * 8), turnAt = new Float32Array(nC * 4), flips = new Int32Array(nC);
    let cur = new Float64Array(nC * N), prev = new Float64Array(nC * N);
    const Qof = (kind) => out.kinds[kind] || (out.kinds[kind] = { copies: 0, unsteady: 0, timed: 0, jump: 0, raw: 0, jumpAt: null, rot: 0, rotAt: null, size: 0, sizeAt: null, deep: 0, born: 0, bornAt: null, mirror: 0,
      over: -1, overAt: null, over0: -1, over0At: null, thin: 1, thinAt: null, narrow: 1, narrowAt: null, moved: 0, movedAt: null, time: 0 });
    for (const pic of picks) {
      all.forEach((l, j) => { if (pic >= l[1] && pic <= l[2]) shown.add(j); });
      liveTo(name, A0, pic);
      const sec = +(pic / 30).toFixed(2), marks = new Map();
      let t = pic / 30, wPrev = null, gPrev = null, gFirst = null;
      worst.fill(0); flips.fill(0); turnAt.fill(0);
      for (let c = 0; c < nC; c++) worst[c * 8 + 6] = 1;
      for (let k = 0; k <= n; k++) {
        const deg = (from + k * step) % 360;
        kaze.setTurn(deg * Math.PI / 180); t += DRAG.dt;
        const rows = kaze.trace(t), r = rows.subarray(rows.length - L.width), w = kaze.fxWhere(), groups = new Map();
        for (let c = 0; c < nC; c++) {
          const o = c * N, wo = c * W, there = r[F0 + c * 13] > 0 ? 1 : 0;
          cur[o] = there;
          if (there) {
            mul(r, at.world, r, F0 + c * 13 + 1, D);
            cur[o + 1] = D[3]; cur[o + 2] = D[7]; cur[o + 3] = D[11]; cur[o + 4] = Math.atan2(D[4], D[0]); cur[o + 5] = Math.log(Math.hypot(D[0], D[4])); cur[o + 6] = Math.log(Math.hypot(D[1], D[5]));
            cur[o + 7] = D[0] * D[5] - D[1] * D[4]; cur[o + 8] = Math.atan2(D[5], D[1]);
            const key = kinds[c] + '|' + Math.round(w[wo + 3] * 1e5) + '|' + Math.round(w[wo + 5] * 1e5);
            if (!groups.has(key)) groups.set(key, { kind: kinds[c], ids: [] });
            groups.get(key).ids.push(c);
            if (!(cur[o + 7] > 0)) worst[c * 8 + 7]++;
          }
          if (k === 0) { for (let j = 0; j < N; j++) first[o + j] = cur[o + j]; continue; }
          if (prev[o] !== there) { flips[c]++; if (flips[c] === 2) turnAt[c * 4 + 3] = deg; continue; }
          if (!there) continue;
          const d = Math.hypot(cur[o + 1] - prev[o + 1], cur[o + 2] - prev[o + 2]), R = Math.max(Math.hypot(w[wo], w[wo + 2]), Math.hypot(wPrev[wo], wPrev[wo + 2]));
          const far = Math.hypot(w[wo] - w[wo + 3], w[wo + 1] - w[wo + 4], w[wo + 2] - w[wo + 5]) + Math.abs(w[wo + 14]) / 2;
          const moved = Math.hypot(w[wo] - wPrev[wo], w[wo + 1] - wPrev[wo + 1], w[wo + 2] - wPrev[wo + 2]) + Math.abs(w[wo + 12] - wPrev[wo + 12]);
          const jump = d - (R + HALF * far) * dA - moved;
          if (jump > worst[c * 8]) { worst[c * 8] = jump; worst[c * 8 + 1] = d; turnAt[c * 4] = deg; }
          let dr = Math.abs(cur[o + 4] - prev[o + 4]); if (dr > Math.PI) dr = 2 * Math.PI - dr;
          if (kinds[c] !== 'bit' && dr - 2 * dA > worst[c * 8 + 2]) { worst[c * 8 + 2] = dr - 2 * dA; turnAt[c * 4 + 1] = deg; }      // (a square turns in steps by its own clock)
          const ds = Math.max(Math.abs(cur[o + 5] - prev[o + 5]), Math.abs(cur[o + 6] - prev[o + 6])) - 4 * dA;
          if (ds > worst[c * 8 + 3]) { worst[c * 8 + 3] = ds; turnAt[c * 4 + 2] = deg; }
          worst[c * 8 + 4] = Math.max(worst[c * 8 + 4], Math.abs(cur[o + 3] - prev[o + 3]) - (R + 2 * w[wo + 11]) * dA - moved);
          worst[c * 8 + 5] = Math.max(worst[c * 8 + 5], moved);
          if (first[o]) { const q = Math.exp(cur[o + 5] - cur[o + 6] - first[o + 5] + first[o + 6]); worst[c * 8 + 6] = Math.min(worst[c * 8 + 6], q, 1 / q); }
        }
        // the marks of several pieces at this turn: their pieces about their common middle, each with its own upright
        for (const [key, G] of groups) {
          const m = G.ids.length;
          if (m < 2) { groups.delete(key); continue; }
          let mx = 0, my = 0, sxx = 0, syy = 0, sxy = 0;
          for (const c of G.ids) { mx += cur[c * N + 1] / m; my += cur[c * N + 2] / m; }
          G.pts = new Float64Array(4 * m);
          G.ids.forEach((c, j) => { const x = cur[c * N + 1] - mx, y = cur[c * N + 2] - my; G.pts[4 * j] = x; G.pts[4 * j + 1] = y; G.pts[4 * j + 2] = Math.cos(cur[c * N + 8]); G.pts[4 * j + 3] = Math.sin(cur[c * N + 8]); sxx += x * x / m; syy += y * y / m; sxy += x * y / m; });
          const half = (sxx + syy) / 2, gap = Math.hypot((sxx - syy) / 2, sxy);
          G.r2 = sxx + syy; G.aspect = half + gap > 1e-12 ? Math.sqrt(Math.max(0, half - gap) / (half + gap)) : 0;
          const M = marks.get(key) || marks.set(key, { kind: G.kind, ids: G.ids, over: -1, overAt: 0, over0: -1, over0At: 0, thin: 1, thinAt: 0 }).get(key);
          const P = gPrev && gPrev.get(key), P0 = gFirst && gFirst.get(key);
          if (P && sameIds(P.ids, G.ids) && G.r2 > 1e-10 && P.r2 > 1e-10) { fit(P, G, F); if (F[1] - F[0] > M.over) { M.over = F[1] - F[0]; M.overAt = deg; } }
          if (P0 && sameIds(P0.ids, G.ids) && G.r2 > 1e-10 && P0.r2 > 1e-10) {
            fit(P0, G, F); if (F[1] - F[0] > M.over0) { M.over0 = F[1] - F[0]; M.over0At = deg; }
            if (m >= 3 && P0.aspect > 0.05 && G.aspect / P0.aspect < M.thin) { M.thin = G.aspect / P0.aspect; M.thinAt = deg; }
          }
        }
        if (k === 0) gFirst = groups;
        gPrev = groups; wPrev = w;
        const swap = prev; prev = cur; cur = swap;
      }
      // (after the last step `prev` holds the turn the round began at, a round later: what differs from `first` is her clock's doing)
      const steady = new Uint8Array(nC);
      for (let c = 0; c < nC; c++) {
        const o = c * N;
        if (!first[o] && !prev[o] && !flips[c]) continue;
        const Q = Qof(kinds[c]), who = [L.copies[c].name, sec];
        if (flips[c] === 1) { Q.timed++; continue; }
        if (flips[c] > 1) { Q.born += flips[c]; if (!Q.bornAt) Q.bornAt = [...who, turnAt[c * 4 + 3]]; continue; }
        let dr = Math.abs(prev[o + 4] - first[o + 4]); if (dr > Math.PI) dr = 2 * Math.PI - dr;
        const time = Math.max(Math.hypot(prev[o + 1] - first[o + 1], prev[o + 2] - first[o + 2]), 0.1 * dr, 0.1 * Math.abs(prev[o + 5] - first[o + 5]), 0.1 * Math.abs(prev[o + 6] - first[o + 6]));
        if (time > 1e-4) { Q.unsteady++; continue; }
        steady[c] = 1; Q.copies++; Q.time = Math.max(Q.time, time);
        if (worst[c * 8] > Q.jump) { Q.jump = worst[c * 8]; Q.raw = worst[c * 8 + 1]; Q.jumpAt = [...who, turnAt[c * 4]]; }
        if (worst[c * 8 + 2] > Q.rot) { Q.rot = worst[c * 8 + 2]; Q.rotAt = [...who, turnAt[c * 4 + 1]]; }
        if (worst[c * 8 + 3] > Q.size) { Q.size = worst[c * 8 + 3]; Q.sizeAt = [...who, turnAt[c * 4 + 2]]; }
        Q.deep = Math.max(Q.deep, worst[c * 8 + 4]);
        if (worst[c * 8 + 5] > Q.moved) { Q.moved = worst[c * 8 + 5]; Q.movedAt = who; }
        if (worst[c * 8 + 6] < Q.narrow) { Q.narrow = worst[c * 8 + 6]; Q.narrowAt = who; }
        Q.mirror += worst[c * 8 + 7];
      }
      for (const M of marks.values()) {
        if (!M.ids.every((c) => steady[c])) continue;
        const Q = Qof(M.kind), who = [L.copies[M.ids[0]].name, sec, M.ids.length];
        if (M.over > Q.over) { Q.over = M.over; Q.overAt = [...who, M.overAt]; }
        if (M.over0 > Q.over0) { Q.over0 = M.over0; Q.over0At = [...who, M.over0At]; }
        if (M.thin < Q.thin) { Q.thin = M.thin; Q.thinAt = [...who, M.thinAt]; }
      }
      window.films.reset(); kaze.setTurn(0);
      await tick();
    }
    out.shown = shown.size; out.left = {};
    all.forEach((l, j) => { if (!shown.has(j)) out.left[kinds[l[0]]] = (out.left[kinds[l[0]]] || 0) + 1; });      // (the lives no moment was inside, by kind)
    for (const Q of Object.values(out.kinds)) for (const k of ['jump', 'raw', 'rot', 'size', 'deep', 'over', 'over0', 'thin', 'narrow', 'moved', 'time']) Q[k] = +Q[k].toFixed(6);
    post('drag-' + name, JSON.stringify(out), folder);
  };

  window.turns = {
    TURNS, NAMES, kindOf, seconds, expected,
    // THE DRAG (above): turns.drag('t-drag')   turns.drag('t-drag', ['music'], { from: 180, step: 1, most: 6, at: [290] })
    // One file a motion (drag-NAME.png, JSON), then `finished`; tools/model/turn_check.py --drag FOLDER judges.
    drag(folder, names = NAMES, opt = {}) {
      S.of = names.length;
      return run('drag', folder, async () => { for (const name of names) { S.at = name; await dragOne(name, folder, opt); S.done++; } });
    },
    check(folder, names = NAMES, turns = TURNS) {
      S.of = names.length;
      return run('check', folder, async () => { for (const name of names) { await checkOne(name, folder, turns); S.done++; } });
    },
    // The sheets' pictures: her whole canvas, NAME-DDD-PPPP.png (DDD: her turn in degrees, PPPP: the picture's number at 30 a second).
    shoot(folder, plan, turns = TURNS) {
      S.of = plan.length;
      return run('shoot', folder, async () => {
        for (const [name, pictures] of plan) {
          const want = new Set(pictures), last = Math.max(...pictures);
          for (const degrees of turns) {
            const steps = window.films.steps(name), A = degrees * Math.PI / 180;
            S.at = name + ' ' + degrees;
            kaze.restart(); kaze.setTurn(A);
            let next = 0;
            for (let i = 0; i <= last; i++) {
              while (next < steps.length && steps[next][0] <= i / 30 + 1e-9) { steps[next++][1](kaze); kaze.setTurn(A); }
              if (!want.has(i)) { kaze.trace(i / 30); continue; }
              window.snap(name + '-' + String(degrees).padStart(3, '0') + '-' + String(i).padStart(4, '0'), kaze.shotAt(i / 30), folder);
            }
            window.films.reset(); kaze.setTurn(0);
            await tick();
          }
          post('shot-' + name, JSON.stringify({ name, pictures, turns, canvas: [kaze.canvas.width, kaze.canvas.height], host: location.host, look: new URLSearchParams(location.search).get('look') || 'hologram' }), folder);
          S.done++;
        }
      });
    },
    // AT TURN 0 NOTHING MAY CHANGE: the fingerprints of every film at turn 0, for comparing two builds without sending a trace
    // or a picture (tools/model/turn_check.py --same A B): for each film a number for each part of its trace over all its
    // steps (her own place and bones; her tail; each thing; each kind of effect) and one for each picture (her whole canvas,
    // `every` steps apart). One file, prints.png (JSON). The same build gives the same numbers every time.
    prints(folder, every = 5, names = NAMES) {
      S.of = names.length;
      return run('prints', folder, async () => {
        const L = S.L, { at, nT, nC, kinds, width } = L, out = { host: location.host, canvas: [kaze.canvas.width, kaze.canvas.height], every, films: {} };
        const groups = [['her', 0, at.tail], ['tail', at.tail, at.chain], ['doing', at.chain, at.props], ['turns', at.spin, width]];
        // (a thing or a copy that is not there counts as "not there" and nothing more: its row still holds where it last
        // was, which is whatever the page did before, another job's turned pictures too)
        L.things.forEach((p, j) => groups.push(['thing ' + p.name, at.props + j * 13, at.props + j * 13 + 13, true]));
        kinds.forEach((kind, c) => groups.push(['fx ' + kind, at.props + (nT + c) * 13, at.props + (nT + c) * 13 + 13, true]));
        for (const name of names) {
          const h = {}, pictures = [];
          S.at = name;
          live(name, 0, (i, row) => {
            const bits = new Uint32Array(row.buffer, row.byteOffset, width);
            for (const [g, from, to, flagged] of groups) { let x = h[g] === undefined ? 2166136261 : h[g]; const end = flagged && !(row[from] > 0) ? from + 1 : to; for (let k = from; k < end; k++) x = Math.imul(x ^ bits[k], 16777619) >>> 0; h[g] = x; }
            if (i % every === 0) { const url = kaze.shotAt(i / 30); let x = 2166136261; for (let k = 0; k < url.length; k++) x = Math.imul(x ^ url.charCodeAt(k), 16777619) >>> 0; pictures.push(x); }
          });
          out.films[name] = { trace: h, pictures };
          S.done++;
          await tick();
        }
        post('prints', JSON.stringify(out), folder);
      });
    },
    // THE TURNTABLE: he turns her while an effect is in the air. One film lived at turn 0 up to the picture `pic` (30 a
    // second), then her turn set to each of the 12, one after another (her life goes on 0.0002 s each time): every copy must
    // be drawn where the table puts what the page says of it at THAT turn (`place`, `depth`: 0), and what the page says of
    // it must stay what it was at turn 0 (`scene`: only the drift of those 0.0024 s, 0.0012 for the fastest heart; on a page
    // without ?lookback=0 a sign that stays with her head, the cross beside her ear, goes where her look back takes her
    // head: 0.26). The gate's own runs turn her once, from the start: this is the one check of a copy born at one turn and
    // seen at another (a beamed pair's width, a sigh's side, both taken at its birth). Needs kaze.fxWhere. Returns the worst.
    //   turns.sweep('music', 290)   turns.sweep('smoking', 514)   turns.sweep('lounge', 268)
    sweep(name, pic) {
      const L = layout(), { at, nT, kinds } = L, F0 = at.props + nT * 13, steps = window.films.steps(name), D = new Float32Array(12), E = new Float32Array(4);
      kaze.restart(); kaze.setTurn(0);
      let next = 0, t = pic / 30;
      for (let i = 0; i <= pic; i++) { while (next < steps.length && steps[next][0] <= i / 30 + 1e-9) steps[next++][1](kaze); kaze.trace(i / 30); }
      const w0 = kaze.fxWhere().slice(), worst = { name, pic, copies: 0, place: 0, depth: 0, scene: 0, kinds: {} };
      for (const degrees of TURNS) {
        const A = degrees * Math.PI / 180;
        kaze.setTurn(A); t += 0.0002;
        const rows = kaze.trace(t), r = rows.subarray(rows.length - L.width), w = kaze.fxWhere();
        for (let c = 0; c < kinds.length; c++) {
          if (!(r[F0 + c * 13] > 0)) continue;
          mul(r, at.world, r, F0 + c * 13 + 1, D);
          expected(A, w, c * W, kinds[c], c + 1, false, E);
          worst.copies++; worst.kinds[kinds[c]] = 1;
          worst.place = Math.max(worst.place, Math.hypot(D[3] - E[0], D[7] - E[1])); worst.depth = Math.max(worst.depth, Math.abs(D[11] - E[2]));
          for (let k = 0; k < W; k++) worst.scene = Math.max(worst.scene, Math.abs(w[c * W + k] - w0[c * W + k]));
        }
      }
      window.films.reset(); kaze.setTurn(0);
      worst.kinds = Object.keys(worst.kinds);
      return worst;
    },
    state: () => JSON.stringify({ doing: S.doing, at: S.at, done: S.done, of: S.of, err: S.err, finished: S.finished, seconds: Math.round((Date.now() - S.t0) / 1000) }),
  };
})();

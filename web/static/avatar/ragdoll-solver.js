/* The solver of her ragdoll: her bodies in the stage's space (avatar/ragdoll.js says what it is for: the test of
 * 16 Nov 2026 and, on top of it, the floating Kaze of 20 Nov; it holds the numbers this is tuned by: RAG, FLOAT).
 *
 * Each body: a place (x, y: its middle), a turn (a), their speeds. A step is cut into small ones; in each, every body
 * moves by its speed, then what must hold is put right one rule after another, and the speeds are read off how far
 * everything was moved in all. The rules: every joint the same place on both its bodies and its turn inside its
 * limits; a little pull back to how she stands; parts not in each other in the picture (a spring); nothing through
 * the floor or a wall; the place she is held near the pointer (a spring).
 *
 * Every rule moves the two bodies it is about, each by how light it is, and nothing else. That is not the strongest
 * way (a limit can be pressed over in the solver when she is shaken hard; what is DRAWN never goes over one: `turns`),
 * but it is the way that cannot feed her: two other ways were tried on 16 Nov and both did. Limits that turn ALL of
 * her on either side of the joint (so that no joint opens) held every limit to the degree and made her fly: weighed
 * by her whole sides they do not agree with the floor, which moves one body, and what one rule did the other undid
 * 1200 times a second, each time handing her a little of it as speed (dropped from a standing height she went back
 * up to the ceiling; lying, she never came to rest). Putting right only "what got worse in this step" left errors
 * that grew.
 *
 * For the floating Kaze (20 Nov) three things were added, none of which changes a number of the test's throws:
 *  - what a joint pulls toward can be moved, and how hard it pulls (state.aim, state.pull: her struggle and her bite
 *    are made of that and of nothing else: the same spring as her `tone`, on both bodies of the joint, so it can
 *    turn her limbs against each other and swing her on the place she is held, and cannot push her anywhere);
 *  - let go, ALL of her bounces softly off the stage's left, right and top edge (P.edge; `step` says how), and
 *    nothing but her fall makes her faster: her middle's speed is under a rule (the end of a small step in `step`);
 *  - how stiffly she is held, her gravity, her friction come from the numbers it is made with, as before.
 *
 * For how she feels in his hand (round 12, 21 Nov) five things were added, each only WHILE SHE IS HELD and only where
 * the numbers have it (FLOAT.solver.hold; the test's RAG has none of them, and flight is untouched): her gravity while
 * held (P.hold.gravity); each joint's own brake against its turning, harder near a limit (P.hold.brake, P.hold.stop,
 * and state.drag for a joint one of her moves drives); what she loses against the stage's air (P.hold.air); what two
 * parts pushed apart lose of their speed against each other (P.hold.rub). Each only takes speed off her or pulls her
 * down: none can feed her. `step` says at each place why it is there.
 *
 * Everything it does is the same for the same calls: no chance, no clock of its own.
 */
const DEG = Math.PI / 180;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

// D: what buildBodies() gave (avatar/ragdoll.js). P: RAG. world (to step): { w, h } the stage's width and height in
// her units (walls at 0 and w, the floor at 0, a ceiling at h).
export function makeSolver(D, P) {
  const N = D.bodies.length;
  const S = D.bodies.map((d) => ({ x: d.home[0], y: d.home[1], a: 0, vx: 0, vy: 0, w: 0, px: d.home[0], py: d.home[1], pa: 0, im: 1 / d.mass, ii: 1 / d.spin, touch: 0 }));
  const limits = D.bodies.map((d) => {
    if (d.parent < 0) return null;
    const j = P.joints[d.kind];
    return d.side < 0 ? [-j.most * DEG, -j.least * DEG, j] : [j.least * DEG, j.most * DEG, j];
  });
  const contacts = [], pressed = new Uint8Array(N);
  // tone: how much of her joints' pull she has just now. aim, pull (the floating Kaze): for each body's joint, the
  // turn it pulls toward (radians from how she stands, as the solver has it: b.a - a.a) and how many times its `tone`
  // it pulls with; 0 and 1 are the test's: toward how she stands. bounces: the soft bounces off an edge that began
  // in the last step: [edge ('left' | 'right' | 'top'), the speed toward it all of her came with, the speed off it she
  // will leave with, where her nearest part meets the edge: x, y, her whole speed as it began].
  // ruled, ruledMost (for checks): how many small steps the rule on her middle's speed (the end of `step`) had to take
  // speed off her, and the most it took at once (units a second).
  // drag (round 12, held): for each body's joint, what is added to its brake (P.hold.brake) while a move of hers drives
  // it to a place: a joint pulled hard needs a brake to match, or it swings past where it is sent.
  // toward (round 12, UPDATE 30: her gravity, her.js GRAVITY): null, let go she falls DOWN, as ever; 'ceiling', 'left' or
  // 'right': let go, her gravity pulls her toward the stage's top, left or right edge instead (TOWARD below), and the soft
  // bounce is off the other three edges, the bottom one among them. Held, she always hangs down.
  // topReach (kaze-behaviour-18, the floating Kaze; avatar/ragdoll.js sets it every picture): how far her DRAWN top (her skin, what
  // she wears and her outline, her.js drawnTop) reaches above her bodies' highest corner in the picture last drawn, units (below 0:
  // her bodies reach higher than her drawing). Her soft top edge and the top's own contact go by her drawing: see step and walls.
  const state = { tone: 1, hits: [], hardest: 0, order: null, orderOf: -1, aim: new Float64Array(N), pull: new Float64Array(N).fill(1), drag: new Float64Array(N), bounces: [], ruled: 0, ruledMost: 0, loose: null, toward: null, topReach: 0, ceilInto: 0 };      // (loose: a Set of bodies that may lie on others in the picture just now, or null: her struggle's)
  const rubs = [];                                            // (parts pushed apart in this small step: a body, the other, the line between them, where on each)
  const rule = { on: false, vx: 0, vy: 0 };
  // (a soft bounce under way: off a side, off the top; her middle and its speed; how much room each body has to the
  // left edge, the right edge and the top edge; each body's share of a bounce)
  // (round 12, UPDATE 30: and the bottom edge, room[3], for a fall toward the top or a side: state.toward)
  const edge = [null, null], M = [0, 0, 0, 0], room = [new Float64Array(N), new Float64Array(N), new Float64Array(N), new Float64Array(N)], W = new Float64Array(N);
  function rooms(world) {
    for (let k = 0; k < N; k++) {
      const s = S[k], hull = D.bodies[k].hull, c = Math.cos(s.a), n = Math.sin(s.a);
      let left = Infinity, right = Infinity, top = Infinity, bottom = Infinity;
      for (let i = 0; i < hull.length; i += 2) {
        const x = s.x + c * hull[i] - n * hull[i + 1], y = s.y + n * hull[i] + c * hull[i + 1];
        if (x < left) left = x;
        if (world.w - x < right) right = world.w - x;
        if (world.h - y < top) top = world.h - y;
        if (y < bottom) bottom = y;
      }
      room[0][k] = left; room[1][k] = right; room[2][k] = top; room[3][k] = bottom;
    }
  }
  // Her fall's pull (round 12, UPDATE 30; state.toward): which way it pulls her (x, y: a unit way on the stage, y up) and
  // which edges are soft then (0 left, 1 right, 2 top, 3 bottom). Down, as ever: the left, the right and the top edge.
  const DOWN_EDGES = [0, 1, 2];
  const TOWARD = { ceiling: { x: 0, y: 1, edges: [0, 1, 3] }, left: { x: -1, y: 0, edges: [1, 2, 3] }, right: { x: 1, y: 0, edges: [0, 2, 3] } };
  // a body's own point (from its middle) as it is now on the stage
  const at = (s, lx, ly, out) => { const c = Math.cos(s.a), n = Math.sin(s.a); out[0] = s.x + c * lx - n * ly; out[1] = s.y + n * lx + c * ly; return out; };
  const A = [0, 0], B = [0, 0], Q = [0, 0];
  // A body pushed at one of its points (arm rx, ry from its middle) along (nx, ny) by `l` (a push: how far it moves
  // is the push times how light it is there).
  function push(s, rx, ry, nx, ny, l) {
    s.x += s.im * l * nx; s.y += s.im * l * ny; s.a += s.ii * (rx * ny - ry * nx) * l;
  }
  // ---- HER TAIL AS A ROD THAT CARRIES HER (round 12, T3; avatar/ragdoll.js makeRope says what each number is and why) ----
  // Held by her tail's end, his finger holds her tail and her tail holds her: hold.rope. Its point 0 is the place on her
  // seat where her tail leaves her (hold.body at hold.lx, hold.ly: a point of that body, not one of the tail's own); the
  // others are small weights of their own (r.w: how light each is); the one at r.pin is in his fingers and goes where they
  // go. What must hold, each a rule that gives a little (XPBD's compliant rules: Macklin, Mueller, Chentanez 2016; r.give,
  // r.soft: how much each gives for each unit of pull or of bending moment):
  //   each link its length (r.give: a little, so that her weight stretches it a little, and a yank a little more);
  //   each joint bent as it is by itself (r.rest), giving r.soft: STIFF WHERE IT LEAVES HER, SUPPLE TOWARD ITS END (a
  //   rod's stiffness grows as the fourth power of its thickness, and a tail's root is where its muscles are);
  //   its first link leaves her seat as it does when she stands (r.root): the stiffest joint of all, and it turns HER as
  //   much as it turns her tail (her body and her tail's root push on each other);
  //   the link under his fingers points down out of them, softly (r.grip: fingers that pinch it).
  // ALL OF THEM ARE PUT RIGHT AT ONCE, in one go (a direct solve of all the rules of a tree: Deul, Kugelstadt, Weiler,
  // Bender 2018, "Direct position-based solver for stiff rods"), her seat's body taking its share by its own weight and
  // turn. (Until round 12, T3, the rules went one after another, as everywhere else here: light links between his fingers
  // and a body a hundred times as heavy cannot hold her that way; her weight won in every small step, and she was hung on
  // a hidden cord beside her tail, which only decorated it.) Now her weight goes THROUGH her tail: pulled, it is drawn
  // straight where it carries her and bends where it leaves her; slack, it curls; her body swings on it and turns it.
  const RQ = [0, 0], RA = [0, 0];
  function ropeAt(r, i, hold, out) { if (i) { out[0] = r.x[i]; out[1] = r.y[i]; return out; } return at(S[hold.body], hold.lx, hold.ly, out); }
  const wrapA = (a) => a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI));
  // the tail's own points move by their speed and their weight; the one in his fingers goes where they go (u: how far
  // through the step)
  function ropeAhead(r, h, gravity, hold, u) {
    for (let i = 1; i < r.n; i++) {
      r.px[i] = r.x[i]; r.py[i] = r.y[i];
      if (i === r.pin) { r.x[i] = hold.x0 + (hold.x1 - hold.x0) * u; r.y[i] = hold.y0 + (hold.y1 - hold.y0) * u; continue; }
      const keep = 1 / (1 + h * (r.air[0] + r.air[1] * Math.hypot(r.vx[i], r.vy[i])));
      r.vy[i] -= gravity * h; r.vx[i] *= keep; r.vy[i] *= keep;
      r.x[i] += r.vx[i] * h; r.y[i] += r.vy[i] * h;
    }
    r.lam.fill(0);
  }
  // A = L L^T in place (its lower half; A symmetric and positive: every rule gives at least a little, or moves something
  // that moves), then L L^T x = b, b becoming x. False: it was not (nothing is changed then).
  function cholesky(A, m) {
    for (let j = 0; j < m; j++) {
      let d = A[j * m + j];
      for (let k = 0; k < j; k++) d -= A[j * m + k] * A[j * m + k];
      if (!(d > 1e-300) || !Number.isFinite(d)) return false;
      d = Math.sqrt(d); A[j * m + j] = d;
      for (let i = j + 1; i < m; i++) { let v = A[i * m + j]; for (let k = 0; k < j; k++) v -= A[i * m + k] * A[j * m + k]; A[i * m + j] = v / d; }
    }
    return true;
  }
  function cholSolve(A, m, b) {
    for (let i = 0; i < m; i++) { let v = b[i]; for (let k = 0; k < i; k++) v -= A[i * m + k] * b[k]; b[i] = v / A[i * m + i]; }
    for (let i = m - 1; i >= 0; i--) { let v = b[i]; for (let k = i + 1; k < m; k++) v -= A[k * m + i] * b[k]; b[i] = v / A[i * m + i]; }
  }
  // Every rule of her tail put right at once. Its unknowns (r.D of them): her seat's body's place and turn (0, 1, 2),
  // then two for each of the tail's own points that moves (r.dof). J: how each rule changes with each unknown (her seat's
  // point is carried onto her body's place and turn); A = J W J^T + what each rule gives; the change of each rule's pull,
  // and from it how far everything moves: W J^T times it.
  function ropeHold(r, hold, h) {
    const s = S[hold.body], n = r.n, pin = r.pin, m = r.m, D = r.D, J = r.J, A = r.A, b = r.b, C = r.C, al = r.al, Wd = r.Wd;
    at(s, hold.lx, hold.ly, RA);
    const rx = RA[0] - s.x, ry = RA[1] - s.y, hh = h * h;
    const X = (i) => (i ? r.x[i] : RA[0]), Y = (i) => (i ? r.y[i] : RA[1]);
    J.fill(0);
    const put = (k, i, gx, gy) => {
      const row = k * D;
      if (i === 0) { J[row] += gx; J[row + 1] += gy; J[row + 2] += -gx * ry + gy * rx; return; }
      const d = r.dof[i];
      if (d >= 0) { J[row + d] += gx; J[row + d + 1] += gy; }
    };
    let k = 0;
    for (let i = 1; i < n; i++, k++) {                          // (each link its length)
      const dx = X(i) - X(i - 1), dy = Y(i) - Y(i - 1), far = Math.hypot(dx, dy) || 1e-9, ux = dx / far, uy = dy / far;
      C[k] = far - r.len[i]; al[k] = r.give[i] / hh;
      put(k, i, ux, uy); put(k, i - 1, -ux, -uy);
    }
    for (let i = 1; i < n - 1; i++, k++) {                      // (each joint bent as it is by itself)
      const ax = X(i) - X(i - 1), ay = Y(i) - Y(i - 1), bx = X(i + 1) - X(i), by = Y(i + 1) - Y(i), aa = ax * ax + ay * ay || 1e-14, bb = bx * bx + by * by || 1e-14;
      C[k] = wrapA(Math.atan2(ax * by - ay * bx, ax * bx + ay * by) - r.rest[i]); al[k] = r.soft[i] / hh;
      const g0x = -ay / aa, g0y = ax / aa, g2x = -by / bb, g2y = bx / bb;
      put(k, i - 1, g0x, g0y); put(k, i + 1, g2x, g2y); put(k, i, -(g0x + g2x), -(g0y + g2y));
    }
    {                                                           // (its root: its first link against her seat's body's turn)
      const ax = X(1) - X(0), ay = Y(1) - Y(0), aa = ax * ax + ay * ay || 1e-14;
      C[k] = wrapA(Math.atan2(ay, ax) - s.a - r.root.a); al[k] = r.root.give / hh;
      put(k, 1, -ay / aa, ax / aa); put(k, 0, ay / aa, -ax / aa); J[k * D + 2] -= 1;
      k++;
    }
    if (r.grip && pin > 0) {                                    // (the link under his fingers)
      const cx = X(pin - 1) - X(pin), cy = Y(pin - 1) - Y(pin), cc = cx * cx + cy * cy || 1e-14;
      C[k] = wrapA(Math.atan2(cy, cx) - r.grip.a); al[k] = r.grip.give / hh;
      put(k, pin - 1, -cy / cc, cx / cc);
      k++;
    }
    Wd[0] = s.im; Wd[1] = s.im; Wd[2] = s.ii;
    for (let p = 0; p < m; p++) {
      const rp = p * D;
      for (let q = 0; q <= p; q++) {
        const rq = q * D;
        let sum = 0;
        for (let d = 0; d < D; d++) { const jp = J[rp + d]; if (jp !== 0) sum += jp * Wd[d] * J[rq + d]; }
        A[p * m + q] = sum;
      }
      A[p * m + p] += al[p];
      b[p] = -C[p] - al[p] * r.lam[p];
    }
    if (!cholesky(A, m)) return;
    cholSolve(A, m, b);
    for (let p = 0; p < m; p++) r.lam[p] += b[p];
    const dq = r.dq;
    for (let d = 0; d < D; d++) { let sum = 0; for (let p = 0; p < m; p++) { const j = J[p * D + d]; if (j !== 0) sum += j * b[p]; } dq[d] = Wd[d] * sum; }
    s.x += dq[0]; s.y += dq[1]; s.a += dq[2];
    for (let i = 1; i < n; i++) { const d = r.dof[i]; if (d >= 0) { r.x[i] += dq[d]; r.y[i] += dq[d + 1]; } }
  }
  // after a small step: the tail's speeds from how far its points went; it stays on the stage; a swing of the tail against
  // itself dies (r.damp: the share a second each point loses of its speed against its neighbours'; what all of it does
  // together is kept); her tail's root brakes her body's spin against its own (r.rootDamp: a share a second; a tail's root
  // is muscle: her body does not ring on it); her pull on her tail is read off its first link (smoothed over r.feel s)
  function ropeAfter(r, h, world, hold) {
    for (let i = 1; i < r.n; i++) {
      r.x[i] = clamp(r.x[i], 0.005, world.w - 0.005); r.y[i] = clamp(r.y[i], 0.005, world.h - 0.005);
      r.vx[i] = (r.x[i] - r.px[i]) / h; r.vy[i] = (r.y[i] - r.py[i]) / h;
    }
    const s = S[hold.body];
    at(s, hold.lx, hold.ly, RQ);
    const v0x = s.vx - s.w * (RQ[1] - s.y), v0y = s.vy + s.w * (RQ[0] - s.x);
    if (r.damp > 0) {
      const k = Math.min(1, r.damp * h);
      for (let i = 1; i < r.n; i++) {
        if (i === r.pin) continue;
        const ax = i === 1 ? v0x : r.vx[i - 1], ay = i === 1 ? v0y : r.vy[i - 1], last = i === r.n - 1;
        const mx = last ? ax : (ax + r.vx[i + 1]) / 2, my = last ? ay : (ay + r.vy[i + 1]) / 2;
        r.vx[i] += (mx - r.vx[i]) * k; r.vy[i] += (my - r.vy[i]) * k;
      }
    }
    if (r.rootDamp > 0 && r.pin !== 1) {
      // (the turn rate of her tail's first link, and her seat's body's own: each brought toward the other, by how hard
      // each is to turn about her seat)
      const ax = r.x[1] - RQ[0], ay = r.y[1] - RQ[1], aa = ax * ax + ay * ay;
      if (aa > 1e-12) {
        const wl = (ax * (r.vy[1] - v0y) - ay * (r.vx[1] - v0x)) / aa, rel = s.w - wl, il = r.w[1] / aa, both = s.ii + il;
        const P = rel * Math.min(1, r.rootDamp * h) / both;     // (a turn's push, the same on both, the two ways round)
        s.w -= s.ii * P;
        const add = il * P;                                     // (the link's turn about her seat)
        r.vx[1] += -ay * add; r.vy[1] += ax * add;
      }
    }
    const pull = -r.lam[0] / (h * h);
    r.pull += (pull - r.pull) * Math.min(1, h / r.feel);
  }
  // Every joint, two bodies at a time, each moved by how light it is: the same place on both its bodies; its turn
  // inside its limits; and (h: once a small step) the little pull back to how she stands (its `tone`). `order`: which
  // joints in which order (from the body she is held by outward, so that a pull runs along her in one go).
  const tree = D.bodies.map((_, k) => k).slice(1);
  function joints(order, h) {
    for (const k of order) {
      const d = D.bodies[k], b = S[k], a = S[d.parent];
      at(a, d.onParent[0], d.onParent[1], A); at(b, d.joint[0], d.joint[1], B);
      const ex = B[0] - A[0], ey = B[1] - A[1], far = Math.hypot(ex, ey);
      if (far > 1e-10) {
        const nx = ex / far, ny = ey / far, rax = A[0] - a.x, ray = A[1] - a.y, rbx = B[0] - b.x, rby = B[1] - b.y;
        const ran = rax * ny - ray * nx, rbn = rbx * ny - rby * nx, w = a.im + a.ii * ran * ran + b.im + b.ii * rbn * rbn;
        push(b, rbx, rby, nx, ny, -far / w); push(a, rax, ray, nx, ny, far / w);
      }
      const [least, most, j] = limits[k], both = a.ii + b.ii;
      let now = b.a - a.a;
      const over = now < least ? least - now : now > most ? most - now : 0;
      if (over) { b.a += over * b.ii / both; a.a -= over * a.ii / both; now += over; pressed[k] = 1; }
      if (!h) continue;
      // (a spring: so hard for each radian off what it pulls toward: how she stands, unless that is moved: state.aim)
      const soft = j.tone * state.tone * state.pull[k] * h * h * both, back = -(now - state.aim[k]) * soft / (1 + soft);
      b.a += back * b.ii / both; a.a -= back * a.ii / both;
    }
  }
  // Parts that lie in each other in the picture are pushed apart by a spring (P.part.stiff for each unit they overlap).
  function apart(h, keep) {
    const give = 1 / (P.part.stiff * h * h), loose = state.loose;
    rubs.length = 0;
    for (const [ia, i, ib, j, least] of D.pairs) {
      const a = S[ia], b = S[ib], ra = D.bodies[ia].rounds, rb = D.bodies[ib].rounds;
      at(a, ra[i], ra[i + 1], A); at(b, rb[j], rb[j + 1], B);
      const ex = B[0] - A[0], ey = B[1] - A[1], far = Math.hypot(ex, ey);
      if (far >= least || far < 1e-9) continue;
      if (loose && loose.size && (loose.has(ia) || loose.has(ib))) continue;      // (round 12, second: a hand of hers on its way onto his finger, which is ON her: state.loose)
      const nx = ex / far, ny = ey / far, rax = A[0] - a.x, ray = A[1] - a.y, rbx = B[0] - b.x, rby = B[1] - b.y;
      const ran = rax * ny - ray * nx, rbn = rbx * ny - rby * nx, w = a.im + a.ii * ran * ran + b.im + b.ii * rbn * rbn, l = (least - far) / (w + give);
      push(b, rbx, rby, nx, ny, l); push(a, rax, ray, nx, ny, -l);
      if (keep) rubs.push(ia, ib, nx, ny, rax, ray, rbx, rby);
    }
  }
  // the floor, the walls and the ceiling against every corner of every body's outline (ceil: where the ceiling is for them,
  // kaze-behaviour-18: the floating Kaze, as far under the stage's top as her drawing reaches above her bodies, topReach)
  function walls(world, h, ceil = world.h) {
    for (let k = 0; k < N; k++) {
      const s = S[k], hull = D.bodies[k].hull, pc = Math.cos(s.pa), pn = Math.sin(s.pa);
      for (let i = 0; i < hull.length; i += 2) {
        at(s, hull[i], hull[i + 1], A);
        let nx = 0, ny = 0, deep = 0;
        if (A[1] < 0) { ny = 1; deep = -A[1]; } else if (A[1] > ceil) { ny = -1; deep = A[1] - ceil; }
        if (A[0] < 0 && -A[0] > deep) { nx = 1; ny = 0; deep = -A[0]; } else if (A[0] > world.w && A[0] - world.w > deep) { nx = -1; ny = 0; deep = A[0] - world.w; }
        if (deep <= 0) continue;
        let rx = A[0] - s.x, ry = A[1] - s.y;
        // how fast this corner came at the wall (before this step moved it): what it may bounce with
        const into = (s.vx - s.w * ry) * nx + (s.vy + s.w * rx) * ny;
        const rn = rx * ny - ry * nx, l = deep / (s.im + s.ii * rn * rn);
        push(s, rx, ry, nx, ny, l);
        // it holds where it touched, as far as the floor's grip goes
        at(s, hull[i], hull[i + 1], A);
        rx = A[0] - s.x; ry = A[1] - s.y;
        const tx = ny, ty = -nx, slid = (A[0] - (s.px + pc * hull[i] - pn * hull[i + 1])) * tx + (A[1] - (s.py + pn * hull[i] + pc * hull[i + 1])) * ty;
        const rt = rx * ty - ry * tx, wt = s.im + s.ii * rt * rt;
        push(s, rx, ry, tx, ty, clamp(-slid / wt, -P.grip[0] * l, P.grip[0] * l));
        contacts.push(k, i, nx, ny, into, l / (h * h));
        if (ny < 0 && -into > state.ceilInto) state.ceilInto = -into;      // (kaze-behaviour-18: how fast a corner came at the top: step)
        if (ny > 0) s.touch = 30;                             // (on the floor, and for a few small steps after: a body at rest touches it only now and then)
      }
    }
  }
  // the joints, from the body she is held by outward (nearest first)
  function outward(body) {
    const far = D.bodies.map(() => Infinity), wait = [body];
    far[body] = 0;
    while (wait.length) {
      const i = wait.shift();
      D.bodies.forEach((d, k) => { if ((d.parent === i || D.bodies[i].parent === k) && far[k] === Infinity) { far[k] = far[i] + 1; wait.push(k); } });
    }
    return tree.slice().sort((p, q) => Math.min(far[p], far[D.bodies[p].parent]) - Math.min(far[q], far[D.bodies[q].parent]));
  }
  // her middle and how fast it moves: x, y, vx, vy
  function middle(out) { out[0] = out[1] = out[2] = out[3] = 0; S.forEach((s, k) => { const m = D.bodies[k].mass; out[0] += m * s.x; out[1] += m * s.y; out[2] += m * s.vx; out[3] += m * s.vy; }); return out; }
  // One step of `dt` seconds (cut into small ones). hold: null, or { body, lx, ly (the place she is held, from that
  // body's middle), x0, y0, x1, y1 (where the pointer's place was at the step's beginning and is at its end) }.
  function step(dt, world, hold) {
    const count = Math.max(1, Math.ceil(dt / P.step - 1e-9)), h = dt / count;
    state.hits.length = 0; state.bounces.length = 0;
    const E = P.edge && !hold ? P.edge : null;                  // (the floating Kaze, let go: the stage's edges are soft)
    if (!E) edge[0] = edge[1] = null;
    // (... and from the moment she is let go her middle's speed is under a rule: see the end of a small step)
    if (!E) rule.on = false;
    else if (!rule.on) { middle(M); rule.on = true; rule.vx = M[2]; rule.vy = M[3]; }
    const order = hold ? (state.orderOf === hold.body ? state.order : (state.orderOf = hold.body, state.order = outward(hold.body))) : tree;
    const back = order.slice().reverse();
    // (held: a spring from the pointer's place to the place she is held, as stiff as lets ALL of her bob on it P.hold.hz
    // times a second, and a brake that stops the bobbing)
    const stiff = (2 * Math.PI * P.hold.hz) ** 2, brake = 2 * P.hold.damp * 2 * Math.PI * P.hold.hz;
    const twist = hold && P.hold.twist && hold.a0 !== undefined ? P.hold.twist[D.bodies[hold.body].kind] || 0 : 0;
    const slowV = 1 / (1 + h * P.air[0]), slowW = 1 / (1 + h * P.air[1]);
    // (round 12, P.hold.gravity: HELD, she weighs more than she does falling. A hand moves her at its own speed whatever
    // she weighs, so how heavy she seems in it is only how hard she is pulled down against how fast it goes: with her
    // fall's gravity, made slow so that a throw can be seen, a quick slide flung her up over the finger like a feather.)
    const gravity = hold && P.hold.gravity ? P.hold.gravity : P.gravity;
    // (round 12, UPDATE 30: let go, her fall may pull her toward the top or a side instead: state.toward, TOWARD)
    const toward = !hold && state.toward ? TOWARD[state.toward] || null : null;
    // (round 12, third: held by her tail's end, her tail is a chain that holds her: hold.rope, ropeHold. Then the place
    // she is held is not pulled to the pointer by a spring and not braked against it: the chain does all of that)
    const rope = hold && hold.rope ? hold.rope : null;
    // (kaze-behaviour-18: the floating Kaze, held or let go: the top's own contact is her drawing's: her bodies meet a ceiling as far under
    // the stage's top as her drawing reaches above them, so that her drawing, not her bodies' rounds, is what touches it)
    const ceil = P.edge && P.edge.top ? world.h - state.topReach : world.h;
    for (let n = 1; n <= count; n++) {
      for (const s of S) {
        if (!toward) s.vy -= gravity * h;
        else { s.vx += toward.x * gravity * h; s.vy += toward.y * gravity * h; }
        s.vx *= slowV; s.vy *= slowV; s.w *= slowW;
        s.px = s.x; s.py = s.y; s.pa = s.a;
        s.x += s.vx * h; s.y += s.vy * h; s.a += s.w * h;
        if (s.touch > 0) s.touch--;
      }
      if (rope) ropeAhead(rope, h, gravity, hold, n / count);
      contacts.length = 0;
      state.ceilInto = 0;
      pressed.fill(0);
      for (let round = 0; round < P.rounds; round++) {
        if (rope) ropeHold(rope, hold, h);
        else if (hold) {                                      // the place she is held goes toward the pointer's place
          const s = S[hold.body], u = n / count, tx = hold.x0 + (hold.x1 - hold.x0) * u, ty = hold.y0 + (hold.y1 - hold.y0) * u;
          at(s, hold.lx, hold.ly, Q);
          const ex = tx - Q[0], ey = ty - Q[1], far = Math.hypot(ex, ey);
          if (far > 1e-9) {
            const nx = ex / far, ny = ey / far, rx = Q[0] - s.x, ry = Q[1] - s.y, rn = rx * ny - ry * nx, w = s.im + s.ii * rn * rn;
            push(s, rx, ry, nx, ny, far / (w + P.rounds / (stiff * h * h)));
          }
          // (the floating Kaze, P.hold.twist: fingers that take her by her trunk or her head hold the way that part is
          // turned as well, softly: a spring back to how it was turned when it was taken (hold.a0), this hard for each
          // radian off. Taken at a point only, her hips turned freely in the fingers and she spun like a propeller.)
          if (twist && !round) { const soft = twist * h * h * s.ii; s.a += (hold.a0 - s.a) * soft / (1 + soft); }
        }
        joints(round % 2 ? back : order, round ? 0 : h);
      }
      apart(h, !!(hold && P.hold.rub));
      walls(world, h, ceil);
      joints(order, 0);                                       // (once more: the walls may have pulled a joint open)
      for (const s of S) { s.vx = (s.x - s.px) / h; s.vy = (s.y - s.py) / h; s.w = (s.a - s.pa) / h; }
      if (rope) ropeAfter(rope, h, world, hold);
      if (hold) {                                             // (the brake: the place she is held loses its speed against the pointer)
        const s = S[hold.body], c = Math.cos(s.a), sn = Math.sin(s.a), rx = c * hold.lx - sn * hold.ly, ry = sn * hold.lx + c * hold.ly;
        const ux = s.vx - s.w * ry - (hold.x1 - hold.x0) / dt, uy = s.vy + s.w * rx - (hold.y1 - hold.y0) / dt, fast = Math.hypot(ux, uy);
        if (fast > 1e-9 && !rope) {
          const nx = ux / fast, ny = uy / fast, rn = rx * ny - ry * nx, w = s.im + s.ii * rn * rn, less = -fast * Math.min(1, brake * h * w) / w;
          s.vx += s.im * less * nx; s.vy += s.im * less * ny; s.w += s.ii * rn * less;
        }
        // (the floating Kaze, P.hold.calm: held, her swinging dies down: every body loses this share a second of its speed
        // AGAINST THE POINTER'S and of its spin. Against the pointer's, so that she does not trail behind a hand that
        // carries her steadily as if through water: only her swinging on the grip is braked.)
        if (P.hold.calm) {
          const px = (hold.x1 - hold.x0) / dt, py = (hold.y1 - hold.y0) / dt, keep = 1 / (1 + h * (rope ? rope.calm[0] : P.hold.calm[0])), spin = 1 / (1 + h * (rope ? rope.calm[1] : P.hold.calm[1]));
          for (const b of S) { b.vx = px + (b.vx - px) * keep; b.vy = py + (b.vy - py) * keep; b.w *= spin; }
        }
        if (twist) s.w /= 1 + h * P.hold.untwist;               // (... and the part the fingers hold loses its spin in them)
        // (round 12, P.hold.air: held, she is slowed against the STAGE's air as well: every body loses a share a second
        // of its speed, the first number, and the second for each unit a second it moves at (air brakes what is fast
        // far more than what is slow). Slid along evenly, her limbs trail behind the hand by their weight against it,
        // tan(angle) = share x speed / gravity, and hang straight again once it stands; whipped about, she is braked
        // most while she is fastest.)
        if (P.hold.air) {
          const [slow, fast] = P.hold.air;
          for (const b of S) { const keep = 1 / (1 + h * (slow + fast * Math.hypot(b.vx, b.vy))); b.vx *= keep; b.vy *= keep; }
        }
        // (round 12, P.hold.rub: two parts that were pushed apart in this small step lose this share a second of their
        // speed toward and off each other along the line between them. The spring that keeps them apart (P.part) has
        // no brake of its own: a forearm came off her hip as fast as it had come at it, and rattled.)
        if (rubs.length) {
          const share = Math.min(1, P.hold.rub * h);
          for (let i = 0; i < rubs.length; i += 8) {
            const a = S[rubs[i]], b = S[rubs[i + 1]], nx = rubs[i + 2], ny = rubs[i + 3], rax = rubs[i + 4], ray = rubs[i + 5], rbx = rubs[i + 6], rby = rubs[i + 7];
            const rel = (b.vx - b.w * rby - a.vx + a.w * ray) * nx + (b.vy + b.w * rbx - a.vy - a.w * rax) * ny;
            const ran = rax * ny - ray * nx, rbn = rbx * ny - rby * nx, l = -rel * share / (a.im + a.ii * ran * ran + b.im + b.ii * rbn * rbn);
            b.vx += b.im * l * nx; b.vy += b.im * l * ny; b.w += b.ii * rbn * l; a.vx -= a.im * l * nx; a.vy -= a.im * l * ny; a.w -= a.ii * ran * l;
          }
        }
      }
      // a swing of a joint dies down (at its limit: at once, or she would bounce off it)
      // (round 12, held, P.hold.brake: a joint's `calm` takes a share a second off the two bodies' spin about their own
      // middles, which is next to nothing of a limb's swing about its JOINT: of her leg's about her hip 5%. Held, each
      // joint brakes as a joint does instead: a pull against its turning, so much for each radian a second (her weight
      // is 1), on both its bodies: the swing about the joint dies by that over what the limb weighs about the joint.
      // state.drag adds to it for a joint one of her moves drives. P.hold.stop: within `zone` degrees of a limit and
      // going toward it the brake grows, up to 1 + `times` of itself at the limit: she comes to a limit slowly.)
      const brakes = hold && P.hold.brake ? P.hold.brake : null, stop = brakes && P.hold.stop ? P.hold.stop : null;
      for (let k = 1; k < N; k++) {
        const b = S[k], a = S[D.bodies[k].parent], j = limits[k][2], both = a.ii + b.ii;
        let rate = j.calm;
        if (brakes) {
          rate = ((brakes[D.bodies[k].kind] || 0) + state.drag[k]) * both;
          if (stop) {
            const now = b.a - a.a, low = now - limits[k][0], high = limits[k][1] - now, room = Math.min(low, high), toward = (low < high ? -1 : 1) * (b.w - a.w);
            if (room < stop.zone * DEG && toward > 0) { const u = 1 - Math.max(0, room) / (stop.zone * DEG); rate *= 1 + stop.times * u * u; }
          }
        }
        const less = (b.w - a.w) * Math.min(1, (rate + (pressed[k] ? P.limit.calm : 0)) * h);
        b.w -= less * b.ii / both; a.w += less * a.ii / both;
      }
      // what touched the floor or a wall: it bounces if it came fast enough, and it is braked along the wall
      for (let i = 0; i < contacts.length; i += 6) {
        const k = contacts[i], s = S[k], hull = D.bodies[k].hull, o = contacts[i + 1], nx = contacts[i + 2], ny = contacts[i + 3], into = contacts[i + 4], press = contacts[i + 5];
        const rx = Math.cos(s.a) * hull[o] - Math.sin(s.a) * hull[o + 1], ry = Math.sin(s.a) * hull[o] + Math.cos(s.a) * hull[o + 1];
        const vx = s.vx - s.w * ry, vy = s.vy + s.w * rx, vn = vx * nx + vy * ny, tx = ny, ty = -nx, vt = vx * tx + vy * ty;
        const rt = rx * ty - ry * tx, wt = s.im + s.ii * rt * rt, drag = -Math.sign(vt) * Math.min(Math.abs(vt), P.grip[1] * press * h * wt) / wt;
        s.vx += s.im * drag * tx; s.vy += s.im * drag * ty; s.w += s.ii * rt * drag;
        // (it leaves the wall with a share of the speed it came with: no slower, and no faster either: what putting
        // it back out of the wall added on top is taken off again)
        const want = into < -P.bounceFrom ? -P.bounce * into : Math.max(0, into);
        const rn = rx * ny - ry * nx, wn = s.im + s.ii * rn * rn, kick = (want - vn) / wn;
        s.vx += s.im * kick * nx; s.vy += s.im * kick * ny; s.w += s.ii * rn * kick;
        if (into < -P.bounceFrom) { state.hits.push([k, s.x + rx, s.y + ry, -into, nx, ny]); state.hardest = Math.max(state.hardest, -into); }
      }
      // The floating Kaze (P.edge), let go: ALL of her bounces softly off the stage's left, right and top edge, as off
      // a cushion that lies `soft` deep along it. When her nearest part comes into that cushion while her middle goes
      // toward the edge faster than `from`, her speed toward the edge is turned round evenly: so that, slowed like
      // that, her nearest part would come to a stand just at the edge (never over less than `least` of room, never
      // taking longer than `slowest` seconds in all), and on until she leaves with the share `keep` of the speed she
      // came with. Each part gets its share of that by how deep it is in the cushion (`share` at the least: for a part
      // not in it), so her near side gives way first and she folds a little, and no part is stopped at once: there
      // is no knock. Of her speed along the edge she keeps `along`. A part that does reach the edge itself stops
      // there and does not bounce by itself (P.bounce is 0 then). The bottom edge is no such edge: she is gone before
      // she reaches it (avatar/ragdoll.js).
      let planX = 0, planY = 0;                               // (what a soft bounce adds to her middle's speed in this small step: for `rule` below)
      if (E) {
        middle(M);
        rooms(world);
        for (const e of toward ? toward.edges : DOWN_EDGES) {   // the left edge, the right edge, the top edge (falling toward the top or a side: the other three)
          const axis = e >= 2 ? 1 : 0, way = e === 0 || e === 3 ? 1 : -1, list = room[e], into = -(axis ? M[3] : M[2]) * way;
          let least = Infinity, lead = 0;
          for (let k = 0; k < N; k++) if (list[k] < least) { least = list[k]; lead = k; }
          // (kaze-behaviour-18: the TOP edge goes by her DRAWN top, and its bounce is a touch. Until then it began, and was told (her bump,
          // her wince), as soon as her bodies' nearest corner was within `soft` (0.35) of the edge while she rose faster than `from`,
          // and its turn-round took at most `slowest`: Albert's throws were turned round and bumped 0.3 to 0.5 of her heights under a top
          // she never touched (kaze-sound-15's film: 213 px; measured 3 Dec: told on the first picture after his hand opened, 111 px
          // under it, and she came no nearer than 108). Now: only if she will reach it (her fall would not stop her first), from where
          // her drawn top is within a thin cushion of it (E.top.soft, or two small steps of her speed), her speed toward it is turned
          // round evenly so that her drawing comes to a stand just at it, and the bounce and its bump are told on the small step it
          // touches (step's turn-round below, `came`); off it she leaves with the share `keep` of the speed she came with, as before)
          if (e === 2 && E.top) {
            const drawn = least - state.topReach, fall = toward ? 0 : P.gravity, cushion = Math.max(E.top.soft, 2 * into * h);
            if (!edge[axis] && into > E.from && drawn < cushion && into * into > 2 * fall * Math.max(drawn, 0))
              edge[axis] = { e, way, to: E.keep * into, pace: Math.max(0, into * into / (2 * Math.max(drawn, E.top.least)) - fall), came: into, whole: Math.hypot(M[2], M[3]), touched: false };
            // (... and a touch its cushion did not see coming: her drawing met the top within this small step, the top's own contact
            // stopping the corner that met it (walls, state.ceilInto): a bounce from here, told now, turned round within two small steps)
            else if (!edge[axis] && state.ceilInto > E.from && drawn <= E.top.near) {
              const came = Math.max(into, state.ceilInto);
              edge[axis] = { e, way, to: E.keep * came, pace: (1 + E.keep) * came / (2 * h), came, whole: Math.hypot(M[2], M[3]), touched: false };
            }
            continue;
          }
          if (!edge[axis] && least < E.soft && into > E.from) {
            const along = (E.along - 1) * (axis ? M[2] : M[3]), whole = Math.hypot(M[2], M[3]);
            edge[axis] = { e, way, to: E.keep * into, pace: Math.max(into * into / (2 * Math.max(least, E.least)), (1 + E.keep) * into / E.slowest) };
            for (const s of S) { if (axis) s.vx += along; else s.vy += along; }
            M[axis ? 2 : 3] += along;
            // (told: which edge, the speed toward it she came with, the speed off it she will leave with, where her nearest
            // part meets the edge, and her whole speed as the bounce begins)
            state.bounces.push([e === 0 ? 'left' : e === 1 ? 'right' : e === 2 ? 'top' : 'bottom', into, E.keep * into, axis ? S[lead].x : e ? world.w : 0, axis ? (e === 3 ? 0 : world.h) : S[lead].y, whole]);
          }
        }
        for (let axis = 0; axis < 2; axis++) {
          const b = edge[axis];
          if (!b) continue;
          const now = (axis ? M[3] : M[2]) * b.way, more = Math.min(b.pace * h, b.to - now), list = room[b.e];
          // (kaze-behaviour-18, the top edge: told on the small step her drawing touches it, or her speed toward it has gone; turned
          // round short of it (it cannot be, but if it were) there is no bounce and nothing is told: her fall has her)
          if (b.came !== undefined && !b.touched) {
            let least = Infinity, lead = 0;
            for (let k = 0; k < N; k++) if (list[k] < least) { least = list[k]; lead = k; }
            const drawn = least - state.topReach;
            if (now >= 0 || drawn <= E.top.near) {
              b.touched = true;
              if (drawn > E.top.near) { edge[axis] = null; continue; }
              const along = (E.along - 1) * M[2];
              for (const s of S) s.vx += along;
              M[2] += along;
              state.bounces.push(['top', b.came, E.keep * b.came, S[lead].x, world.h, b.whole]);
            }
          }
          if (more > 0) {
            let all = 0;
            for (let k = 0; k < N; k++) { W[k] = E.share + (1 - E.share) * clamp(1 - list[k] / E.soft, 0, 1); all += D.bodies[k].mass * W[k]; }
            for (let k = 0; k < N; k++) { if (axis) S[k].vy += more * b.way * W[k] / all; else S[k].vx += more * b.way * W[k] / all; }
            if (axis) planY = more * b.way; else planX = more * b.way;
          }
          if (now + more >= b.to - 1e-9) edge[axis] = null;
        }
      }
      let energy = 0, down = false;
      for (let k = 0; k < N; k++) {                           // nothing faster than a throw can be
        const s = S[k], v = Math.hypot(s.vx, s.vy);
        if (v > P.most[0]) { s.vx *= P.most[0] / v; s.vy *= P.most[0] / v; }
        s.w = clamp(s.w, -P.most[1], P.most[1]);
        energy += 0.5 * D.bodies[k].mass * (s.vx * s.vx + s.vy * s.vy) + 0.5 * D.bodies[k].spin * s.w * s.w;
        if (s.touch > 0) down = true;
      }
      // (lying on the floor and hardly moving any more, she comes to rest: what is left is a hand that keeps twitching)
      if (down && energy < P.settle[0]) { const less = 1 / (1 + h * P.settle[1]); for (const s of S) { s.vx *= less; s.vy *= less; s.w *= less; } }
      // The floating Kaze, let go: NOTHING BUT HER FALL MAKES HER FASTER. Across the stage her middle may be as fast as
      // it was a small step ago and no faster, and may not turn back; up and down it may gain what her gravity gives
      // in the step, downward, and nothing upward. The one thing that may add to that is a soft bounce, by exactly what
      // it has just added (planX, planY: it turns her round and gives back a share of the speed she came with). Whatever
      // else has made her middle faster (her bodies put right after she was pressed against an edge or shaken; a part's
      // speed cut off at its limit) is taken off again, evenly from every part. So she can never come at an edge faster
      // than she left the one before, plus her fall. (The coordinator's film of 20 Nov: a throw into the top right
      // corner came at the left edge four times as fast as it had left the right one.)
      if (rule.on) {
        middle(M);
        let dx, dy;
        if (!toward) {
          dx = clamp(M[2], Math.min(rule.vx, 0) + Math.min(planX, 0), Math.max(rule.vx, 0) + Math.max(planX, 0)) - M[2];
          dy = clamp(M[3], Math.min(rule.vy, 0) - P.gravity * h + Math.min(planY, 0), Math.max(rule.vy, 0) + Math.max(planY, 0)) - M[3];
        } else {                                              // (round 12, UPDATE 30: what her fall gives, it gives along its pull)
          const gx = toward.x * P.gravity * h, gy = toward.y * P.gravity * h;
          dx = clamp(M[2], Math.min(rule.vx, 0) + Math.min(gx, 0) + Math.min(planX, 0), Math.max(rule.vx, 0) + Math.max(gx, 0) + Math.max(planX, 0)) - M[2];
          dy = clamp(M[3], Math.min(rule.vy, 0) + Math.min(gy, 0) + Math.min(planY, 0), Math.max(rule.vy, 0) + Math.max(gy, 0) + Math.max(planY, 0)) - M[3];
        }
        if (dx || dy) {
          for (const s of S) { s.vx += dx; s.vy += dy; }
          if (Math.hypot(dx, dy) > 1e-9) { state.ruled++; state.ruledMost = Math.max(state.ruledMost, Math.hypot(dx, dy)); }
        }
        rule.vx = M[2] + dx; rule.vy = M[3] + dy;
      }
    }
    state.turning = !!(edge[0] || edge[1]);                     // (for checks: a soft bounce off an edge is under way)
  }
  return {
    S, state, step, at, limits,
    // (kaze-behaviour-18: the height of her bodies' highest corner just now, units over the stage's bottom edge: ragdoll.js keeps it
    // with each picture it poses, to tell how far her drawing reaches above it, state.topReach)
    top() {
      let high = -Infinity;
      for (let k = 0; k < N; k++) {
        const s = S[k], hull = D.bodies[k].hull, c = Math.cos(s.a), n = Math.sin(s.a);
        for (let i = 0; i < hull.length; i += 2) { const y = s.y + n * hull[i] + c * hull[i + 1]; if (y > high) high = y; }
      }
      return high;
    },
    // Every body put where a pose has it: the hips' place on the stage and each body's turn from how she stands
    // (turns[k]; a joint's turn is held inside its limits), nothing moving. world: all of her is then moved back
    // onto the stage if a corner of her is in the floor or a wall (as she stands her soles are a hair under it).
    place(hx, hy, turns, world = null) {
      for (let k = 0; k < N; k++) {
        const d = D.bodies[k], s = S[k];
        if (d.parent < 0) s.a = turns[k];
        else { const [least, most] = limits[k]; s.a = S[d.parent].a + clamp(turns[k] - turns[d.parent], least, most); }
        s.vx = s.vy = s.w = 0; s.touch = 0;
      }
      for (let k = 1; k < N; k++) turns[k] = S[k].a;
      const root = S[0], d0 = D.bodies[0];
      // (the hips' bone sits at the pelvis body's joint)
      root.x = hx - (Math.cos(root.a) * d0.joint[0] - Math.sin(root.a) * d0.joint[1]); root.y = hy - (Math.sin(root.a) * d0.joint[0] + Math.cos(root.a) * d0.joint[1]);
      for (let k = 1; k < N; k++) {
        const d = D.bodies[k], s = S[k];
        at(S[d.parent], d.onParent[0], d.onParent[1], A);
        s.x = A[0] - (Math.cos(s.a) * d.joint[0] - Math.sin(s.a) * d.joint[1]); s.y = A[1] - (Math.sin(s.a) * d.joint[0] + Math.cos(s.a) * d.joint[1]);
      }
      if (world) {
        let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
        S.forEach((s, k) => { const hull = D.bodies[k].hull; for (let i = 0; i < hull.length; i += 2) { at(s, hull[i], hull[i + 1], A); x0 = Math.max(x0, -A[0]); x1 = Math.max(x1, A[0] - world.w); y0 = Math.max(y0, -A[1]); y1 = Math.max(y1, A[1] - world.h); } });
        for (const s of S) { s.x += x0 - (x0 ? 0 : x1); s.y += y0 - (y0 ? 0 : y1); }
      }
      for (const s of S) { s.px = s.x; s.py = s.y; s.pa = s.a; }
      state.hardest = 0; edge[0] = edge[1] = null;
    },
    // where her hips' bone is now
    hips(out) { const d = D.bodies[0]; return at(S[0], d.joint[0], d.joint[1], out); },
    // every body's turn as it may be DRAWN: each joint inside its limits, whatever the solver has made of it
    turns(out) {
      for (let k = 0; k < N; k++) {
        const d = D.bodies[k];
        out[k] = d.parent < 0 ? S[k].a : out[d.parent] + clamp(S[k].a - S[d.parent].a, limits[k][0], limits[k][1]);
      }
      return out;
    },
    // her middle and how fast it moves; everyone gets the same push (a throw)
    middle,
    shove(dvx, dvy) { for (const s of S) { s.vx += dvx; s.vy += dvy; } },
    // how much she moves (the energy of her moving: her weight is 1, so 0.005 is all of her at 0.1 units a second), and whether any of her is on the floor
    moving() {
      let energy = 0, down = false;
      S.forEach((s, k) => { const d = D.bodies[k]; energy += 0.5 * d.mass * (s.vx * s.vx + s.vy * s.vy) + 0.5 * d.spin * s.w * s.w; if (s.touch > 0) down = true; });
      return [energy, down];
    },
    // is every number still a number, and is she on the stage?
    sound(world) { return S.every((s) => Number.isFinite(s.x + s.y + s.a + s.vx + s.vy + s.w) && s.x > -1 && s.x < world.w + 1 && s.y > -1 && s.y < world.h + 1); },
    // which body is at a place of the stage (within `near`), and that place on the body: [body, lx, ly, how far from
    // it the place is (under 0: on it)] or null
    pick(x, y, near) {
      let best = null, least = near;
      for (let k = 0; k < N; k++) {
        const s = S[k], hull = D.bodies[k].hull, c = Math.cos(s.a), n = Math.sin(s.a), dx = x - s.x, dy = y - s.y, lx = c * dx + n * dy, ly = -n * dx + c * dy;
        let out = -Infinity, far = Infinity;                   // (inside an outline: every edge has it on its left)
        const count = hull.length / 2;
        for (let i = 0; i < count; i++) {
          const x0 = hull[i * 2], y0 = hull[i * 2 + 1], x1 = hull[((i + 1) % count) * 2], y1 = hull[((i + 1) % count) * 2 + 1], ex = x1 - x0, ey = y1 - y0, len = Math.hypot(ex, ey) || 1;
          out = Math.max(out, ((lx - x0) * ey - (ly - y0) * ex) / len);
          const u = clamp(((lx - x0) * ex + (ly - y0) * ey) / (len * len), 0, 1);
          far = Math.min(far, Math.hypot(lx - x0 - u * ex, ly - y0 - u * ey));
        }
        // (inside counts as nearer the smaller the body is: her hand before her thigh, her arm before her hair)
        const d = out <= 0 ? -1 + Math.sqrt(D.bodies[k].mass) : far;
        if (d < least) { least = d; best = [k, lx, ly, d]; }
      }
      return best;
    },
  };
}

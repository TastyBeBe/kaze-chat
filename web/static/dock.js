'use strict';
/* dock.js: her projection dock (20 Nov 2026), the second script of the app's page: loaded after app.js, whose
   helpers it uses ($, $$, el, show, hideTop, closeThen).

   His words: "make sure there's like a projection dock where you're able to equip her with different clothing. And
   items we created for her."

   What she wears is her body's own wardrobe (avatar/her.js: kaze.wardrobe, kaze.wear(list), kaze.wearing(),
   kaze.dress(on)); what she holds belongs to something she does with it (kaze.setActivity(name), kaze.activities).
   The dock asks her body what it has: a key for something her body does not have is switched off, and the keys
   show what she really has on (also what she put on by herself). What he chose is kept on this device
   (localStorage 'kaze.dock'), so she wears it wherever her body is drawn from this page's address. */
(() => {
  const body = document.body, deck = $('#deck'), rows = $('#dock-body');
  if (!deck || !rows) return;

  /* ---- the pictograms: nine by nine dots each, drawn like everything else on this instrument ---- */
  const G = {
    none: ['...###...', '..#...#..', '.#....##.', '.#...#.#.', '.#..#..#.', '.#.#...#.', '.##....#.', '..#...#..', '...###...'],
    dress: ['..#...#..', '..#...#..', '..#####..', '...###...', '...###...', '..#####..', '.#######.', '.#######.', '#########'],
    tank: ['.##...##.', '.##...##.', '.###.###.', '..#####..', '..#####..', '.#######.', '.#######.', '.#######.', '.#######.'],
    hat: ['....#....', '...###...', '....#....', '...###...', '..#.###..', '..##.##..', '.####.##.', '.#####.#.', '#########'],
    beanie: ['....#....', '..#####..', '.#######.', '#########', '#########', '#########', '.........', '#########', '#.#.#.#.#'],
    barrette: ['.........', '##.....##', '###...###', '####.####', '#########', '####.####', '###...###', '##.....##', '.........'],
    daisy: ['...###...', '...###...', '.##...##.', '###.#.###', '##.###.##', '###.#.###', '.##...##.', '...###...', '...###...'],
    sunflower: ['..#.#.#..', '.#######.', '#.#####.#', '.##...##.', '#.#...#.#', '.##...##.', '#.#####.#', '.#######.', '..#.#.#..'],
    secretary: ['.........', '#.......#', '####.####', '#..###..#', '#..#.#..#', '#..#.#..#', '####.####', '.........', '.........'],
    aviators: ['.........', '.........', '#########', '#..#.#..#', '#..###..#', '#..#.#..#', '.##...##.', '.........', '.........'],
    blades: ['.........', '.........', '#########', '#########', '#########', '####.####', '.##...##.', '.........', '.........'],
    shades: ['.........', '.........', '####.####', '#########', '####.####', '####.####', '.##...##.', '.........', '.........'],
    mask: ['..#####..', '.#######.', '#########', '#.......#', '#########', '#########', '.###.###.', '.#######.', '..#####..'],
    headphones: ['..#####..', '.#.....#.', '#.......#', '#.......#', '##.....##', '##.....##', '##.....##', '##.....##', '.........'],
    book: ['.#######.', '.##....#.', '.##.##.#.', '.##....#.', '.##....#.', '.##....#.', '.##....#.', '.#######.', '.........'],
    phone: ['..#####..', '..#...#..', '..#...#..', '..#...#..', '..#...#..', '..#...#..', '..#...#..', '..#.#.#..', '..#####..'],
    tablet: ['.........', '#########', '#.......#', '#.......#', '#.......#', '#.......#', '#......##', '#########', '.........'],
    keyboard: ['.........', '.........', '#########', '#.#.#.#.#', '#########', '#.#.#.#.#', '#########', '.........', '.........'],
    pad: ['.........', '.##...##.', '#########', '#.#####.#', '#########', '###...###', '##.....##', '##.....##', '.........'],
    joint: ['......#..', '.....#...', '......#..', '.........', '.....##..', '....##...', '...##....', '..##.....', '.##......'],
    dock: ['.#.....#.', '.#.....#.', '..#...#..', '..#...#..', '...#.#...', '.........', '..#####..', '.#.....#.', '..#####..'],
  };
  const glyph = (name) => {
    let dots = '';
    (G[name] || G.none).forEach((row, y) => { for (let x = 0; x < 9; x++) if (row[x] === '#') dots += `<circle cx="${x + 0.5}" cy="${y + 0.5}" r=".37"/>`; });
    return `<svg viewBox="0 0 9 9" aria-hidden="true">${dots}</svg>`;
  };

  /* ---- what the dock offers: the body's own names (her.js WEAR_ITEMS, ACTIVITIES), each with the word shown ---- */
  const WEAR = [
    { slot: 'body', name: 'Body', items: [['dress', 'Dress'], ['tank', 'Tank top']] },
    { slot: 'top', name: 'Head', items: [['hat', 'Party hat'], ['beanie', 'Beanie']] },
    { slot: 'hair', name: 'Hair', items: [['barrette', 'Bow clip'], ['daisy', 'Daisy'], ['sunflower', 'Sunflower']] },
    { slot: 'eyes', name: 'Eyes', items: [['secretary', 'Secretary'], ['aviators', 'Pilot'], ['blades', 'Blade'], ['shades', 'Shades']] },
    { slot: 'face', name: 'Face', items: [['mask', 'Ski mask']] },
  ];
  // a thing she holds comes with what she does with it: [the activity, the word, the pictogram]
  const HOLD = [['music', 'Headphones', 'headphones'], ['reading', 'Book', 'book'], ['phone', 'Phone', 'phone'], ['video', 'Tablet', 'tablet'],
    ['coding', 'Keyboard', 'keyboard'], ['gaming', 'Game pad', 'pad'], ['smoking', 'Joint', 'joint']];
  const word = (item) => { for (const w of WEAR) for (const [value, text] of w.items) if (value === item) return text; return item; };
  const slotOf = (item) => { const w = WEAR.find((entry) => entry.items.some((i) => i[0] === item)); return w ? w.slot : null; };

  /* ---- held back for now (not-yet.js says what and why; each of the two has its own line there) ----
     KAZE_NOT_YET: a held-back item's key is switched off and a kept choice of it is not put on her.
     KAZE_OWN_CHOICE false: she does not dress herself, and that switch is off and switched off with its line. */
  const NOT_YET = Array.isArray(window.KAZE_NOT_YET) ? window.KAZE_NOT_YET : [];
  const held = (item) => NOT_YET.includes(item);
  const ownHeld = window.KAZE_OWN_CHOICE === false;
  const later = () => {                          // "The ski mask and the beanie come later."
    const names = NOT_YET.filter(slotOf).map((item) => `the ${word(item).toLowerCase()}`);
    if (!names.length) return '';
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    return `${list[0].toUpperCase()}${list.slice(1)} ${names.length > 1 ? 'come' : 'comes'} later.`;
  };

  /* ---- what he chose: kept on this device ---- */
  const state = { wear: [], hold: null, own: false };      // (her own choice starts off: Albert has not seen her restyled clothes yet; he switches it on here)
  const recall = () => { try { Object.assign(state, JSON.parse(localStorage.getItem('kaze.dock') || '{}')); } catch { /* nothing kept: as she is */ } };
  const keep = () => { try { localStorage.setItem('kaze.dock', JSON.stringify(state)); } catch { /* a private window keeps nothing */ } };
  const her = () => window.KazeAvatar || null;
  const able = () => { const k = her(); return { wear: !!(k && typeof k.wear === 'function' && Array.isArray(k.wardrobe)), hold: !!(k && typeof k.setActivity === 'function' && Array.isArray(k.activities)) }; };
  const owns = (item) => { const k = her(); return !held(item) && !!(k && Array.isArray(k.wardrobe) && k.wardrobe.some((w) => w.name === item)); };
  // what she has on just now, as her body says it (what he asked for until her body is there)
  const worn = () => { const k = her(); return (k && typeof k.wearing === 'function' ? k.wearing() : state.wear).filter(slotOf); };

  /* ---- the rows ---- */
  function row(slot, name, options, about) {
    const line = el('div', 'slot');
    line.dataset.slot = slot;
    line.append(el('span', 'slot-name', name));
    const keys = el('div', 'opts');
    keys.setAttribute('role', 'radiogroup');
    keys.setAttribute('aria-label', about);
    for (const [value, text, picture] of [['', 'None', 'none'], ...options]) {
      const key = el('button', 'opt', `${glyph(picture || value)}<span></span>`);
      key.type = 'button';
      key.setAttribute('role', 'radio');
      key.dataset.value = value;
      $('span', key).textContent = text;
      key.onclick = () => pick(slot, value);
      keys.append(key);
    }
    line.append(keys);
    return line;
  }
  for (const w of WEAR) rows.append(row(w.slot, w.name, w.items, `What she wears: ${w.name.toLowerCase()}`));
  rows.append(row('hold', 'Item', HOLD, 'What she holds'));
  const own = el('div', 'set-row dock-own', '<div class="set-text"><h3>Her own choice</h3><p>Now and then she changes by herself.</p></div><button class="switch" id="dock-own" role="switch" aria-checked="true" aria-label="She picks her own outfits"><span></span></button>');
  rows.append(own);
  const note = el('p', 'dock-note');      // (one line, above the rows, when her body cannot serve some of the keys: why)
  note.hidden = true;
  rows.prepend(note);
  $('#dock-key').innerHTML = `${glyph('dock')}<span>Dock</span>`;

  /* ---- the emitter, drawn on the display's own grid ----
     The display's dots are 7 pixels apart (style.css, --grid); this canvas lies exactly on it and lights some of
     them: a ring round her feet, a faint disc inside it, a wider faint ring. A change of what she wears or holds is
     PROJECTED: a ring runs out over the floor and a band of the grid lights row by row from the emitter to over her
     head, in sixteen steps (stepped like every other light on this instrument). */
  const em = $('#emitter'), root = document.documentElement, herBox = $('.her', deck);
  // rem. rx: the ring's half breadth for each unit of her size on screen (her made scale times the share she is drawn
  // at), `least` at the least; feet: her soles above the display's lower edge (feetPlan: above the plan sheet's foot;
  // feetChat: above the message strip's edge in a chat, where the ring lies flatter, ryChat, and has no outer ring:
  // the strip is right under it); time: seconds
  const E = { pitch: 7, rx: 3.5, least: 6.5, ry: 1.875, feet: 3, feetPlan: 3.44, feetChat: 1.5, ryChat: 1.25, outer: 1.46, time: 0.62, steps: 16 };
  const made = parseFloat(getComputedStyle(root).getPropertyValue('--her-scale')) || 2;      // how large she is made (style.css)
  const dockClock = { now: () => performance.now() / 1000 };       // (a film drives this clock itself)
  let projectAt = -9, drawn = '', lastDots = 0;
  /* FLY (8 Dec 2026, Albert: "If they would perhaps like fly into space and then fade away, like fly to different sides, and then
     like fade away, and for the appearing, we could do like the opposite of that"): in the dock her dots fly off and come back
     (DOCKED below says when). u, how far out they are: 0 home, 1 flown off; out, in: seconds of a whole flight off and back (quick
     at first and easing out; back quick at first and easing into place); far: rem a dot flies at most, each its own share of it
     (reach); spread: radians its way turns off straight out from her ring's middle at most; up: a little upward, into space; down:
     less downward (her display's floor is near under the ring); shrink: smaller far out, as if gone into the distance; seen: its
     light goes as (1 - u) ** seen. Turned back mid-way, they turn where they are: u never jumps. */
  const FLY = { out: 0.5, in: 0.7, far: 4, reach: [0.6, 1.4], spread: 0.55, up: 0.25, down: 0.35, shrink: 0.35, seen: 1.3 };
  let fly = { from: 0, to: 0, at: 0, long: 0 }, backPending = false;
  function flown(now = dockClock.now()) {
    const s = fly.long > 0 ? Math.min(1, Math.max(0, (now - fly.at) / fly.long)) : 1;
    return fly.from + (fly.to - fly.from) * (1 - (1 - s) * (1 - s));
  }
  // (each dot's own chance, the same every time: from its place in the ring, so the ring flies apart alike wherever it lies)
  const chance = (i, j, k) => { let s = Math.imul((i * 73856093) ^ (j * 19349663) ^ (k * 83492791), 0x27d4eb2d); s ^= s >>> 15; s = Math.imul(s, 0x85ebca6b); s ^= s >>> 13; return (s >>> 0) / 4294967296; };
  // a dot's way off: straight out from her ring's middle (in its own shape, so the flat ring opens round), turned by its own chance
  // up to `spread`; its own reach
  function flight(x, y, cx, cy, rx, ry) {
    const i = Math.round((x - cx) / E.pitch), j = Math.round((y - cy) / E.pitch), dx = (x - cx) / rx, dy = (y - cy) / ry;
    const ang = (Math.hypot(dx, dy) > 0.12 ? Math.atan2(dy, dx) : chance(i, j, 1) * Math.PI * 2) + (chance(i, j, 2) - 0.5) * 2 * FLY.spread;
    const vx = Math.cos(ang), sy = Math.sin(ang), vy = (sy > 0 ? sy * FLY.down : sy) - FLY.up, n = Math.hypot(vx, vy) || 1;
    return [vx / n, vy / n, FLY.reach[0] + (FLY.reach[1] - FLY.reach[0]) * chance(i, j, 3)];
  }
  function drawEmitter() {
    const w = em.clientWidth, h = em.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 3), rem = parseFloat(getComputedStyle(root).fontSize) || 16;
    const raw = (dockClock.now() - projectAt) / E.time, p = raw >= 0 && raw < 1 ? Math.floor(raw * E.steps) / E.steps : -1;
    const plan = body.dataset.sheet === 'plan', chat = body.dataset.view === 'chat' && !plan && body.dataset.sheet !== 'dock';
    const RING_LEAST = 0.8, zoomSeen = parseFloat(getComputedStyle(root).getPropertyValue('--zoom')) || 1;
    const size = made * (parseFloat(getComputedStyle(herBox).getPropertyValue('--k')) || 1) * Math.max(RING_LEAST, zoomSeen) / zoomSeen;      // her size on screen (the ring's: RING_LEAST)
    // (his two fingers' factor, app.js Zoom: the ring is as much smaller or larger, its least breadth and its height too)
    // (18 Dec 2026, Albert: "the dots look super bad when you zoom out. And they just don't even create the circle"): below RING_LEAST
    // of her size its ring stays as at RING_LEAST: smaller, its few rows of the grid no longer make a ring
    const zoomNow = parseFloat(getComputedStyle(root).getPropertyValue('--zoom')) || 1, zoom = Math.max(RING_LEAST, zoomNow);
    const rx = Math.max(E.least * zoom, E.rx * size) * rem, ry = (chat ? E.ryChat : E.ry) * zoom * rem;
    // The emitter is where she stands: she walks about in her display, and its lit dots go with her feet, a dot of
    // the grid at a time (so in the middle it is drawn exactly as before). Its ring stays whole inside the display.
    // In the dock it stays in the middle, her place there, and is seen only while she stands on it (DOCKED below); while
    // she is away from it, its place stays where it was last drawn and its dots fly off from there (never after her).
    const feet = parseFloat(deck.dataset.x), middle = em.offsetLeft + em.clientLeft + w / 2, most = Math.max(0, Math.floor((w / 2 - rx * 1.02 - 4) / E.pitch));
    const mine = Number.isFinite(feet) ? Math.max(-most, Math.min(most, Math.round((feet - middle) / E.pitch))) : 0;
    const docked = body.dataset.sheet === 'dock', flies = docked || roams();
    const dots = !flies ? mine : em.hasAttribute('data-away') || backPending ? Math.max(-most, Math.min(most, lastDots)) : docked ? 0 : mine;
    lastDots = dots;
    const u = flies ? flown() : 0, seen = Math.pow(1 - u, FLY.seen);      // (FLY: how far her dots have flown off)
    const key = `${w} ${h} ${ratio} ${p} ${dots} ${size} ${zoom} ${body.dataset.view} ${body.dataset.sheet} ${u.toFixed(4)}`;
    if (key === drawn) return;
    drawn = key;
    if (em.width !== Math.round(w * ratio) || em.height !== Math.round(h * ratio)) { em.width = Math.round(w * ratio); em.height = Math.round(h * ratio); }
    const g = em.getContext('2d');
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, w, h);
    const cx = w / 2 + dots * E.pitch, cy = h - (plan ? E.feetPlan : chat ? E.feetChat : E.feet) * rem;
    const tall = 175 * size + 1.5 * rem, wide = size / 1.3;      // how far up the band runs (over her head) and how broad it is: both go with her size
    for (let y = 2.5; y < h; y += E.pitch) {
      for (let x = 2.5; x < w; x += E.pitch) {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        let a = d < 0.5 ? (chat ? 0.2 : 0.26) : d >= 0.8 && d <= 1.02 ? 0.92 : !chat && d >= E.outer - 0.1 && d <= E.outer ? 0.34 : 0;
        if (!a && plan) a = 0.13;                // (the plan's strip has no grid of its own under this canvas: its unlit dots are drawn here)
        if (p >= 0) {
          const wave = 0.25 + p * 1.6;           // the ring that runs out over the floor
          if (Math.abs(d - wave) < 0.11) a = Math.max(a, 0.95 * (1 - p * 0.7));
          const band = cy - p * tall, off = Math.abs(y - band), side = Math.abs(x - cx);
          if (off < 17 && side < 6.25 * rem * wide && y < cy + 4) a = Math.max(a, (1 - off / 17) * (1 - Math.max(0, side - 3.5 * rem * wide) / (2.75 * rem * wide)) * 0.85 * (1 - p * 0.35));
          if (d >= 0.8 && d <= 1.02 && p < 0.5) a = 1;
        }
        if (a <= 0.01) continue;
        let px = x, py = y, r = a > 0.9 ? 1.2 : a < 0.2 ? 0.85 : 1.05;
        if (u > 0) {                             // (FLY: off its own way, smaller and fainter the further out)
          const [vx, vy, reach] = flight(x, y, cx, cy, rx, ry), go = u * FLY.far * rem * reach;
          px += vx * go; py += vy * go; r *= 1 - FLY.shrink * u;
          a *= seen * Math.min(1, Math.max(0, Math.min(px, w - px, py, h - py) / 6));      // (faded out before the canvas's edge could cut it)
          if (a <= 0.004) continue;
        }
        g.beginPath();
        g.arc(px, py, r, 0, Math.PI * 2);
        g.fillStyle = `rgb(255 255 255 / ${a.toFixed(3)})`;
        g.fill();
      }
    }
  }
  function emitterLoop() {
    drawEmitter();
    if (dockClock.now() - projectAt < E.time + 0.1) requestAnimationFrame(emitterLoop);
  }
  // (with "reduce motion" asked of the phone nothing runs over the grid: the change is simply there)
  const still = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function project() { if (still.matches) return; projectAt = dockClock.now(); requestAnimationFrame(emitterLoop); }
  new MutationObserver(() => requestAnimationFrame(drawEmitter)).observe(deck, { attributes: true, attributeFilter: ['data-x'] });      // (she moved: app.js followHer)
  new ResizeObserver(() => { drawn = ''; drawEmitter(); }).observe(em);
  new MutationObserver(() => requestAnimationFrame(drawEmitter)).observe(body, { attributes: true, attributeFilter: ['data-view', 'data-sheet', 'data-voice'] });
  /* DOCKED (8 Dec 2026, Albert: "when you open the dock, she should have these white dots around. But when you move her, the
     white dots should like disappear, and not move with her, and they should only appear when she returns to the position,
     the like center position in the dock ... the moment you move her. Just make sure that they have like some fading effect
     for appearing and disappearing."). Before, his hand moved her and the ring went with her feet. Now in the dock the ring
     stays in the middle of her display, where she stands when the dock opens (app.js place()), and she is AWAY from it the
     moment his hand or the air has her (her body is busy: held, flying, lying, getting up) and while her feet are off the
     middle by more than half a dot (where she landed, before her glitch takes her back): its dots fly off from where they
     are and fade away (em data-away; FLY above; drawEmitter keeps the ring's place, so a dock opened while she stands aside
     sends them off from under her feet) and fly back in the middle once she stands there (if the ring was elsewhere, once
     its dots are all gone: backPending). A swipe beside her turns her where she stands and two fingers resize her:
     neither moves her. Outside the dock nothing of this. */
  let flying = 0;
  function flyTo(to) {
    const now = dockClock.now(), from = flown(now);
    fly = { from, to, at: now, long: still.matches ? 0 : to ? FLY.out * (1 - from) : FLY.in * from };
    if (!flying) flying = requestAnimationFrame(flyLoop);
  }
  function flyLoop() {
    flying = 0;
    drawEmitter();
    if (dockClock.now() - fly.at < fly.long + 0.05) { flying = requestAnimationFrame(flyLoop); return; }
    // (flown off while she was already back in the middle: the ring's place there now, unseen, and its dots fly in)
    if (backPending && !em.hasAttribute('data-away')) { backPending = false; drawEmitter(); flyTo(0); }
  }
  /* ROAMING (17 Dec 2026, Albert: "in the Kaze app ... when she starts walking around or when you throw her around, the dots just fade
     away and disappear"): at home she walks about her display, and its ring no longer goes with her feet: it flies off as in the dock
     the moment she walks or his hand or the air has her, and flies back in under her feet once she has stood STAND seconds where she
     is (a doing in one place, a step or two of a dance within half a dot, keeps it). */
  const STAND = 0.6;
  const roams = () => body.dataset.view === 'home' && (!body.dataset.sheet || body.dataset.sheet === 'drawer');
  let stood = { x: NaN, at: -9 };
  // (17 Dec 2026, Albert: "the dots should only appear when she's standing, but not when ... her legs are above the ground. When
  // she's like laying or stuff like that, the dots shouldn't be there") off her feet she is away too, wherever she is: held,
  // in the air, lying or getting up (her bodies busy), on a wall or the ceiling, lying or sitting in the air in a doing of hers
  // (her body's afloat()), the frog instead of her in her LSD trip; at home her dots come back once she has stood STAND seconds
  const upright = (k) => {
    try {
      if (typeof k.surface === 'function' && k.surface() !== 'floor') return false;
      if (typeof k.afloat === 'function' && k.afloat() > 0.02) return false;
      const T = window.KazeTrip && window.KazeTrip.state ? window.KazeTrip.state() : null;
      return !(T && T.on && T.frog);
    } catch { return true; }
  };
  // (18 Dec 2026, Albert: "They should only appear ... when she's either in the dock or at the beginning when she loads in, but after
  // you start throwing her around and she starts walking around, it shouldn't be appearing"): at home her dots are there as she comes
  // in, and once she has walked, been taken or lain down they are gone for good (until the page is opened again); the dock as ever
  let roamed = false;
  const away = () => {
    const k = her();
    if (roamed && roams()) return true;
    if (k && ((k.ragdoll && k.ragdoll.busy) || !upright(k))) { stood.at = dockClock.now(); if (roams()) roamed = true; return true; }
    const feet = parseFloat(deck.dataset.x), middle = em.offsetLeft + em.clientLeft + em.clientWidth / 2;
    if (!Number.isFinite(feet)) return false;
    // (17 Dec 2026, Albert: "when you're zooming in and out on her, it seems like the dots just keep appearing and disappearing"):
    // made larger or smaller her feet go across the screen, but she has not moved: while a pinch lasts (body data-pinch, app.js
    // zoomTo, hands.js) she stands where she stands, and the ring stays with her
    if (body.dataset.pinch === 'on') { stood = { x: feet, at: -9 }; return false; }
    if (body.dataset.sheet === 'dock') return Math.abs(feet - middle) > E.pitch / 2;
    const now = dockClock.now();
    if (!(Math.abs(feet - stood.x) <= E.pitch / 2)) { const first = !Number.isFinite(stood.x); stood = { x: feet, at: first ? -9 : now }; }
    if (now - stood.at < STAND) { roamed = true; return true; }
    return false;
  };
  let watching = 0;
  function watchAway() {
    watching = 0;
    const docked = body.dataset.sheet === 'dock', flies = docked || roams(), now = flies && away();
    if (now !== em.hasAttribute('data-away')) {
      em.toggleAttribute('data-away', now);
      if (!flies) { fly = { from: 0, to: 0, at: 0, long: 0 }; backPending = false; drawEmitter(); }      // (the dock shut, a chat: as ever)
      else if (now) { backPending = false; flyTo(1); }                                  // (taken: off they fly, from where they are)
      else if ((!docked || lastDots !== 0) && flown() < 1) backPending = true;          // (the ring elsewhere and still seen: first all gone)
      else { drawEmitter(); flyTo(0); }                                                 // (back: in the middle, flying in)
    }
    if (flies) watching = requestAnimationFrame(watchAway);
    else stood = { x: NaN, at: -9 };
  }
  // (at once as the sheet changes, before its styles are worked out: the dock never opens on a ring that is not hers)
  new MutationObserver(() => { cancelAnimationFrame(watching); watchAway(); }).observe(body, { attributes: true, attributeFilter: ['data-sheet', 'data-view'] });
  watchAway();


  /* ---- the keys show what is true ---- */
  function paint() {
    const now = new Set(worn()), can = able(), k = her();
    for (const line of $$('.slot', rows)) {
      const slot = line.dataset.slot;
      const chosen = slot === 'hold' ? (state.hold || '') : (WEAR.find((w) => w.slot === slot).items.map((i) => i[0]).find((item) => now.has(item)) || '');
      for (const key of $$('.opt', line)) {
        const value = key.dataset.value;
        key.setAttribute('aria-checked', String(value === chosen));
        key.disabled = slot === 'hold' ? !(can.hold && (!value || k.activities.includes(value))) : !(can.wear && (!value || owns(value)));
      }
    }
    const counter = `Outfit <b>${now.size}</b> / Item <b>${state.hold ? 1 : 0}</b>`;
    if ($('#dock-sub').innerHTML !== counter) $('#dock-sub').innerHTML = counter;
    $('#dock-own').setAttribute('aria-checked', String(!ownHeld && !!state.own));
    $('#dock-own').disabled = ownHeld;
    $('p', own).textContent = ownHeld ? 'Her own choice comes later.' : 'Now and then she changes by herself.';
    own.hidden = !(k && typeof k.dress === 'function');      // (her own choice is her wardrobe's: no row without it)
    const missing = !k ? 'She is not here yet.' : !can.wear && !can.hold ? 'Her clothes and her things come with her new body.' : !can.wear ? 'Her clothes are not on this phone yet.' : later();
    note.textContent = missing;
    note.hidden = !missing;
  }
  // one line for her display: what she has on, in words
  function line() {
    const on = worn().map(word).map((text, i) => (i ? text.toLowerCase() : text)), held = HOLD.find((h) => h[0] === state.hold);
    const wearing = on.length ? `${on.join(', ')}.` : 'As she is.';
    return held ? `${wearing} With her ${held[1].toLowerCase()}.` : wearing;
  }

  // (round 3, his words: "tapping a selected piece of clothing again takes it off": a key that is chosen already, tapped
  // again, is that row's None: what she wears there comes off, what she holds is put away)
  function pick(slot, value) {
    const k = her();
    if (slot === 'hold') {
      if (value && (state.hold || '') === value) value = '';
      if ((state.hold || '') === value) return;
      state.hold = value || null;
      if (k && k.setActivity) k.setActivity(state.hold);
    } else {
      const now = worn(), on = now.find((item) => slotOf(item) === slot) || '';
      if (value && on === value) value = '';
      if (on === value) return;
      state.wear = now.filter((item) => slotOf(item) !== slot).concat(value ? [value] : []);
      if (k && k.wear) k.wear(state.wear);
    }
    keep(); project(); paint();
  }

  /* ---- a swipe beside her turns her (round 3, his words: "she can be turned in the dock by a swipe outside her, as in
     the viewer"; the way is relative to her own up). A finger that comes down in her display, not on her (hands.js
     takes those) and not on a key, turns her as it goes: 300 CSS pixels across her are half a turn, as in her viewer
     (viewer.js: 0.6 degrees a pixel). Across is HER own across: her surface's (in the dock she stands on her floor, so
     left and right). Two fingers are hands.js's (her size). When the dock closes she faces him again.
     ON HIS PHONE (7 Dec 2026, his words: "in the dock on the mobile app, I'm unable to rotate her ... with just one finger, I
     should be able to rotate her by just swiping"): what a finger on a real phone brings that a test's finger did not.
     - The NEWEST finger turns her. Before, a finger already down on the row (his other thumb resting on the screen's edge
       as he holds the phone, his palm) kept the swipe, and the finger he swiped with turned nothing. A second finger that is
       hands.js's (both in her display: her size; or the first on her) is never the row's (it was claimed before it came here).
     - The swipe's touch is never the browser's: its touchstart and touchmove are refused to the browser here, as hands.js
       refuses hers, not only by the row's touch-action (style.css). A browser that took it as a pan would cancel the finger.
     - Each swipe says once in the page's console how it went (his phone's WebView writes that to its log, which a helper
       can read without touching his phone). ---- */
  const TURN = { per: 0.6, start: 6 };      // degrees a CSS pixel; how far a finger goes before it turns her
  const ACROSS = { floor: [1, 0], ceiling: [-1, 0], left: [0, 1], right: [0, -1] };
  const pad = $('#dock > [aria-hidden="true"]');      // (the sheet's empty row: her display shows through it)
  let swipe = null, turned = 0;
  const turnTo = (degrees) => {
    turned = ((Math.round(degrees) + 180) % 360 + 360) % 360 - 180;
    const k = her();
    if (k && typeof k.setTurn === 'function') k.setTurn(turned * Math.PI / 180);
  };
  // (one line for each swipe, as it ends: its moves, how far it turned her, and what ended it)
  const told = (s, how) => { try { console.info(`[kaze dock] swipe ${how}: ${s.moves} moves, turned ${((turned - s.from + 540) % 360) - 180} deg${s.on ? '' : ' (never past ' + TURN.start + ' px)'}`); } catch { /* no console */ } };
  // (is this touch the swipe's finger? The browser's touch comes after the pointer's own event, at the place it gave: hands.js mine)
  const swiping = (list) => !!swipe && [...list].some((t) => Math.abs(t.clientX - swipe.cx) < 2 && Math.abs(t.clientY - swipe.cy) < 2);
  if (pad) {
    pad.addEventListener('pointerdown', (e) => {
      if ((e.pointerType === 'mouse' && e.button !== 0) || e.defaultPrevented) return;      // (hers: hands.js took it)
      if (swipe && swipe.id === e.pointerId) return;
      const k = her();
      if (!k || typeof k.setTurn !== 'function') return;
      if (swipe) told(swipe, 'handed to a newer finger');
      swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, from: turned, on: false, moves: 0 };
      try { pad.setPointerCapture(e.pointerId); } catch { /* a script's own pointer */ }
    });
    document.addEventListener('touchstart', (e) => { if (e.cancelable && swiping(e.changedTouches)) e.preventDefault(); }, { capture: true, passive: false });
    document.addEventListener('touchmove', (e) => { if (e.cancelable && swiping(e.changedTouches)) e.preventDefault(); }, { capture: true, passive: false });
    pad.addEventListener('pointermove', (e) => {
      if (!swipe || e.pointerId !== swipe.id) return;
      swipe.cx = e.clientX; swipe.cy = e.clientY; swipe.moves++;
      if (window.KazeHands && (window.KazeHands.pinching() || window.KazeHands.holding())) { told(swipe, window.KazeHands.pinching() ? 'ended: two fingers' : 'ended: she was taken'); swipe = null; return; }      // (two fingers: her size; or she was taken)
      const k = her();
      if (!swipe.on && Math.hypot(e.clientX - swipe.x, e.clientY - swipe.y) < TURN.start) return;
      swipe.on = true;
      // (her body's own rule where it has it, kaze.turnFor (viewer/current bae0442): degrees by HER own left and right, summed
      // move by move so that a change of surface in the middle of a swipe does not jump; else this page's own ACROSS)
      if (k && typeof k.turnFor === 'function') {
        const lx = swipe.lx ?? swipe.x, ly = swipe.ly ?? swipe.y;
        swipe.sum = (swipe.sum || 0) + k.turnFor(e.clientX - lx, e.clientY - ly, TURN.per);
        swipe.lx = e.clientX; swipe.ly = e.clientY;
        turnTo(swipe.from + swipe.sum);
        return;
      }
      const on = k && k.surface ? k.surface() : 'floor', a = ACROSS[on] || ACROSS.floor;
      const along = (e.clientX - swipe.x) * a[0] + (e.clientY - swipe.y) * a[1];
      turnTo(swipe.from + along * TURN.per);
    });
    const end = (e) => {
      if (!swipe || e.pointerId !== swipe.id) return;
      if (e.type !== 'lostpointercapture') told(swipe, e.type === 'pointercancel' ? 'cancelled by the browser' : 'done');
      swipe = null;
    };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
    pad.addEventListener('lostpointercapture', end);
  }
  new MutationObserver(() => { if (body.dataset.sheet !== 'dock' && turned) turnTo(0); }).observe(body, { attributes: true, attributeFilter: ['data-sheet'] });
  $('#dock-own').onclick = () => {
    if (ownHeld) return;
    state.own = !state.own;
    const k = her();
    if (k && k.dress) k.dress(state.own);
    keep(); paint();
  };

  // When her body is there she gets what he chose last time.
  function dress() {
    recall();
    const k = her();
    if (k) {
      if (k.dress) k.dress(!ownHeld && !!state.own);
      if (k.wear && state.wear.length) k.wear(state.wear.filter(owns));
      if (k.setActivity && state.hold && k.activities.includes(state.hold)) k.setActivity(state.hold);
    }
    paint();
  }
  addEventListener('kaze', dress);      // (every time she is made: at the start, and again when her visual is switched back on)
  if ('KazeAvatar' in window) dress();

  /* ---- the way in: the key in her display on the home screen, and the menu ---- */
  function openDock() {
    paint(); show('dock');
    for (const key of $$('.opt[aria-checked="true"]', rows)) key.scrollIntoView({ block: 'nearest', inline: 'nearest' });      // (a chosen key further along its row is brought into sight)
  }
  $('#dock-key').hidden = false;
  $('#dock-key').onclick = openDock;
  const entry = $('#open-dock');
  entry.hidden = false;
  entry.onclick = () => closeThen(openDock);      // (the menu closes through the page's history first)
  setInterval(() => { if (body.dataset.sheet === 'dock') paint(); }, 400);      // (she may change by herself while he looks)

  paint();
  // (ring: where the emitter's ring was last drawn, in dots of the grid from the middle: a film or a check reads it)
  window.kazeDock = { open: openDock, line, pick, paint, state, clock: dockClock, draw: drawEmitter, project, ring: () => lastDots,
    fly: () => { const u = body.dataset.sheet === 'dock' ? flown() : 0; return { u: +u.toFixed(4), seen: +Math.pow(1 - u, FLY.seen).toFixed(4), to: fly.to, pending: backPending }; }, set(next) { Object.assign(state, next); keep(); dress(); } };
})();

'use strict';
/* hands.js: his hands on her (22 Nov 2026), the third script of the app's page: loaded after app.js and dock.js, whose
   helpers it uses ($, bodyEl, deckEl, stageEl, open, Kept, Zoom, ZOOM, zoomHere, zoomRoom, place).

   His words (Albert, 22 Nov 2026, on the phone): "I can't seem to be able to interact with her when she's just standing
   in the app ... when I start a new chat, and she's in the app, I can't seem to be able to interact with her", and "I
   should be able to zoom out and zoom in on her, so she can have bigger environment ... currently, when I try to zoom
   in in the app, it just zooms in like I was in the browser."

   Wherever she stands in the app (home, a chat, the plan, her dock) her body is her viewer's: her bodies (index.html:
   her.js options ragdoll, float, land and room; avatar/ragdoll.js) at the hold level Calmest. What a finger does:
   - A press ON her body is hers (her body's own pick, kaze.ragdoll.over, and for a finger TAP.reach of her stage's
     pixels round her too, as on her floating page). Every other press stays the page's: it scrolls, presses keys,
     opens rows, as if she were not there. A key or a field of the page under her stays the key's.
   - Lifted soon (TAP.hold) without moving (TAP.move): a tap. Her tail answers it; a third tap soon after (TAPS) and she
     rolls her eyes at him. Never a navigation.
   - Held longer, or moved: she is grabbed where it pressed (that point of her stays under the finger), carried, and
     let go: slowly she is put down (she rights herself where she is), fast she is thrown (she flies, bounces softly off
     the sides and the top of her room, app.js bodiesRoom, and her glitch takes her before she falls out of it). Back on
     her feet she glitches back to her place (app.js place()). Now and then she gets angry (Calmest): a slap, a
     scratch, a push, or her bite, whose mark is drawn at the finger; a bitten finger has her no more until it is lifted.
     Thrown, she can be caught again in the air by a press on her.
   - Two fingers (the second while the first is on her, or both in her display at home and in the dock): she is made
     larger or smaller (app.js Zoom), not carried, and kept so on this device. Nothing of the page ever zooms
     (index.html's viewport, style.css touch-action, and here: two fingers are never the browser's).
   While she is not drawn (stepped out of a chat's end, behind the menu or a sheet that covers her, her visual switched
   off) a finger is the page's. */
(() => {
  // A press that moves less than `move` CSS pixels and ends sooner than `hold` seconds is a tap; held longer she is
  // grabbed where she was pressed; late: a press that did not move and ends sooner than this is a tap all the same
  // (she is let go where she is). reach: a finger this near her (her stage's own pixels) still presses her. (As her
  // floating page: float.html TAP.)
  const TAP = { move: 8, hold: 0.14, late: 0.3, reach: 16 };
  const TAPS = { many: 3, within: 2.5 };          // (three taps within this many seconds: her eye roll)
  // (kaze-behaviour-5, item 4, Albert, 30 Nov: "when she bites me. The red bite effect stays for too long on the screen. It should definitely be way shorter ...
  // for both the computer and the phone" and "for the bite mark, we should go with the old one, but maybe make it white, and also make it last
  // way less. So, when essentially she bites you and releases herself, and you lift the finger, you should still be able to see it, but it
  // should be way less timed than it is currently because currently it just stays on the screen even after you notice it".
  // Until then her jaws stayed 0.32 s once shut and faded over 0.25 s whatever his finger did: 0.64 s from her bite. Now they stay shut
  // only while his bitten finger is down, and from his lift `after` more, then fade over `fade`: gone 0.23 s after he lifts it; at least
  // `least` once shut, so that a quick lift still sees them; and never longer than `most` after her bite while his finger stays down.)
  // (kaze-behaviour-7, 30 Nov night, Albert: "we were supposed to use the little bite lines, which were there before, the red ones, but
  // they were supposed to last less long, and they were supposed to be white instead of red": her bite's mark is her little bite lines
  // (index.html #bite, style.css: her viewer's lines, white), as on her floating page (float.html BITE, biteHold, drawBite: the why of
  // each number). Left where she bit as her teeth leave his finger (her let-go, 'drop'), whole at once; still while his bitten finger is
  // down, from his lift `after` more, then a `fade`: gone 0.23 s after he lifts it; at least `least`; never longer than `most` while it
  // stays down. shut 0: no jaws close at his finger, her teeth's snap is heard on the snap (sound.js reads it).)
  const BITE = { shut: 0, least: 0.18, after: 0.08, fade: 0.15, most: 0.7 };      // her bite's lines: how long they stay (seconds; float.html BITE)
  // (when her lines begin to fade, their age since her let-go: from his finger's lift, or `most` while it stays down, never before `least`)
  const biteHold = (b) => Math.max(BITE.least, Math.min(b.lift === null || b.lift === undefined ? Infinity : b.lift - b.born, BITE.most) + BITE.after);
  const FINGERTIP = { across: 95, beyond: 38 };   // (his fingertip on his phone, CSS pixels: float.html FINGERTIP)
  const PINCH = { least: 24 };                    // (two fingers nearer than this count as this far apart: no jump at the start)
  const TAIL = ['flick', 'perk', 'curl', 'wave'];
  // (the page's own controls: a press on one of them is the page's even where she stands over it)
  const PAGE_OWN = 'button, a, input, textarea, select, summary, label, [contenteditable], [role="button"], [role="switch"], [role="radio"]';
  const biteEl = $('#bite');
  const nowS = () => performance.now() / 1000;
  const fingers = new Map();                      // pointer id -> { x, y, kind } (client pixels)
  let press = null;                               // { id, x, y, t, kind, timer } a press on her that may still be a tap
  let hold = null;                                // { id, dead, t0, x0, y0, moved } the finger that has her (dead: she bit it)
  let pinch = null;                               // { d0, z0, ids } two fingers resizing her
  let claimed = { id: null, at: -9, x: 0, y: 0 };      // the last press that was hers (a mouse's click on what lies under her is swallowed)
  let bitten = null;                              // { x, y, t, born, id, lift } her bite on the finger (client pixels, seconds; t: her snap; born: her let-go, her lines left, null: her teeth still on it; id: the finger; lift: when he lifted it, null: down)
  let backAt = 0;                                 // her way back to her place after she landed (a timer)
  const taps = [];

  /* ---- her, if a finger may have her just now ---- */
  function reachable() {
    const k = window.KazeAvatar;
    if (!k || !k.ragdoll || !k.grab || !k.stagePoint) return null;      // (her first body, ?body=old, has no bodies)
    if (bodyEl.dataset.body === 'off' || bodyEl.dataset.her === 'out') return null;
    const sheet = bodyEl.dataset.sheet;
    if (sheet && sheet !== 'plan' && sheet !== 'dock') return null;      // (the menu, the reader, the notes and settings lie over her)
    if (open.includes('confirm') || getComputedStyle(deckEl).display === 'none') return null;
    if (window.KazeRest && window.KazeRest.asleep()) return null;
    return k;
  }
  // is that place (client pixels) on her? (a finger also when it is a little beside her: her hands and her tail are thin)
  function onHer(k, x, y, kind) {
    const [sx, sy] = k.stagePoint(x, y);
    if (k.ragdoll.over(sx, sy)) return true;
    if (kind === 'mouse') return false;
    for (let i = 0; i < 8; i++) if (k.ragdoll.over(sx + TAP.reach * Math.cos(i * Math.PI / 4), sy + TAP.reach * Math.sin(i * Math.PI / 4))) return true;
    return false;
  }
  // her display at home and in the dock (client pixels), where two fingers make her larger or smaller wherever they are
  function inDisplay(x, y) {
    const sheet = bodyEl.dataset.sheet;
    if (!(sheet === 'dock' || (bodyEl.dataset.view === 'home' && !sheet))) return false;
    const deck = deckEl.getBoundingClientRect(), rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const tall = parseFloat(getComputedStyle(deckEl).getPropertyValue('--home-deck')) || 31 * rem;
    return x >= deck.left + 0.875 * rem && x <= deck.right - 0.875 * rem && y >= deck.top + 0.625 * rem && y <= deck.top + tall - 0.625 * rem;
  }
  const claim = (e) => {
    if (e.cancelable) e.preventDefault();
    e.stopPropagation();
    const f = fingers.get(e.pointerId);
    if (f) f.own = true;
    claimed = { id: e.pointerId, at: nowS(), x: e.clientX, y: e.clientY };
  };

  /* ---- a finger ---- */
  function down(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, kind: e.pointerType });
    if (pinch) { claim(e); return; }                                     // (a third finger while two resize her: nothing)
    const k = reachable();
    if (!k) return;
    if (fingers.size === 2) {
      // a second finger: if the first one is on her, or both are in her display, she is resized, not carried
      const other = [...fingers.keys()].find((id) => id !== e.pointerId), first = fingers.get(other);
      if ((press && press.id === other) || (hold && hold.id === other) || (inDisplay(first.x, first.y) && inDisplay(e.clientX, e.clientY))) { startPinch(k); claim(e); }
      return;
    }
    if (fingers.size !== 1) return;
    const state = k.ragdoll.state();
    if (state === 'rest') {
      if (e.target.closest && e.target.closest(PAGE_OWN)) return;       // (the page's own key or field under her is the key's)
      if (!onHer(k, e.clientX, e.clientY, e.pointerType)) return;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: stamp(e), kind: e.pointerType };
      press.timer = setTimeout(() => grabNow(false), TAP.hold * 1000);  // (held, not tapped: she is grabbed where she was pressed)
      claim(e);
      return;
    }
    // (in the air, or righting herself where she was put: a press that takes a part of her catches her again)
    if ((state === 'air' || state === 'right') && k.grab(...k.stagePoint(e.clientX, e.clientY), e.pointerType, { at: stamp(e) })) {
      hold = { id: e.pointerId, dead: false, t0: stamp(e), x0: e.clientX, y0: e.clientY, moved: true };
      claim(e);
    }
  }
  // (the moment a finger did something, on the page's own clock: the event's, not when the page got round to it, so
  // that a throw is as fast as the finger was even when its moves come in late or several to a frame)
  const stamp = (e) => (e && e.timeStamp > 0 ? e.timeStamp / 1000 : nowS());
  function grabNow(moved, e) {
    const p = press, k = reachable();
    press = null;
    if (!p) return;
    clearTimeout(p.timer);
    if (!k || !k.grab(...k.stagePoint(p.x, p.y), p.kind === 'mouse' ? 'mouse' : 'touch', { at: p.t })) return;
    clearTimeout(backAt);
    hold = { id: p.id, dead: false, t0: p.t, x0: p.x, y0: p.y, moved: !!moved };
    const now = fingers.get(p.id);
    if (now) k.ragdoll.move(...k.stagePoint(now.x, now.y), stamp(e));
  }
  function move(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    f.x = e.clientX; f.y = e.clientY;
    if (pinch) { pinchMove(); return; }
    if (press && press.id === e.pointerId && Math.hypot(f.x - press.x, f.y - press.y) > TAP.move) grabNow(true, e);
    if (hold && hold.id === e.pointerId && !hold.dead) {
      if (!hold.moved && Math.hypot(f.x - hold.x0, f.y - hold.y0) > TAP.move) hold.moved = true;
      const k = window.KazeAvatar;
      // (every place the finger passed since the last frame, each at its own moment: the browser hands them over together)
      const all = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
      if (k && k.ragdoll) for (const one of all.length ? all : [e]) k.ragdoll.move(...k.stagePoint(one.clientX, one.clientY), stamp(one));
    }
  }
  function up(e) {
    if (bitten && bitten.id === e.pointerId && bitten.lift === null) bitten.lift = nowS();      // (her bite's mark goes soon after: BITE)
    if (!fingers.has(e.pointerId)) return;
    fingers.delete(e.pointerId);
    if (pinch) { if (fingers.size < 2) endPinch(); return; }
    const k = window.KazeAvatar;
    if (press && press.id === e.pointerId) { clearTimeout(press.timer); press = null; tapped(k); return; }
    if (hold && hold.id === e.pointerId) {
      const h = hold;
      hold = null;
      if (h.dead || !k || !k.ragdoll) return;
      if (!h.moved && stamp(e) - h.t0 <= TAP.late) { k.ragdoll.up(0, 0, stamp(e)); tapped(k); return; }      // (a slow tap: let go where she is)
      k.ragdoll.up(undefined, undefined, stamp(e));                     // (the finger's own speed: put down, or thrown)
    }
  }
  function cancel(e) {                                                   // (the phone took the finger away: not a tap, not a throw)
    if (bitten && bitten.id === e.pointerId && bitten.lift === null) bitten.lift = nowS();
    fingers.delete(e.pointerId);
    if (pinch) { if (fingers.size < 2) endPinch(); return; }
    if (press && press.id === e.pointerId) { clearTimeout(press.timer); press = null; }
    if (hold && hold.id === e.pointerId) { const k = window.KazeAvatar; if (!hold.dead && k && k.ragdoll) k.ragdoll.up(0, 0); hold = null; }
  }
  // A tap on her: her tail answers it, and the third soon after has her roll her eyes at him.
  // (Kaze chat: four quick taps open her moves, as on her floating page; so the third waits a moment for a fourth
  // before she rolls her eyes)
  let rollWait = 0;
  function tapped(k) {
    if (!k) return;
    const t = nowS();
    taps.push(t);
    while (taps.length && t - taps[0] > TAPS.within) taps.shift();
    if (taps.length >= 4 && window.KazeMovesOpen) { clearTimeout(rollWait); rollWait = 0; taps.length = 0; window.KazeMovesOpen(); return; }
    if (taps.length >= TAPS.many) {
      clearTimeout(rollWait);
      rollWait = setTimeout(() => { rollWait = 0; if (taps.length === TAPS.many && k.tease && k.tease('eyeroll')) taps.length = 0; }, 450);
      return;
    }
    if (k.tailDo) k.tailDo(TAIL[Math.floor(Math.random() * TAIL.length)]);
  }

  /* ---- two fingers: she is made larger or smaller ---- */
  function startPinch(k) {
    if (press) { clearTimeout(press.timer); press = null; }
    if (hold && !hold.dead && k.ragdoll) k.ragdoll.up(0, 0);          // (a finger had her: let go gently, she rights herself where she is)
    hold = null;
    const [a, b] = [...fingers.values()];
    // (from the size she is SHOWN at: a size asked for that her place has no room for would leave his fingers nothing to
    // take her smaller with until they had gone below what her place allows)
    pinch = { d0: Math.max(PINCH.least, Math.hypot(b.x - a.x, b.y - a.y)), z0: Math.min(Zoom.want, Zoom.here) };
    bodyEl.dataset.pinch = 'on';
  }
  function pinchMove() {
    if (fingers.size < 2) return;
    const [a, b] = [...fingers.values()], d = Math.max(PINCH.least, Math.hypot(b.x - a.x, b.y - a.y));
    const most = Math.min(ZOOM.most, zoomRoom());
    const want = Math.round(Math.min(most, Math.max(ZOOM.least, pinch.z0 * d / pinch.d0)) * 1000) / 1000;
    if (want === Zoom.want) return;
    const k = window.KazeAvatar, canvas = stageEl.firstElementChild;
    // (where she stands on the screen stays where it is while her stage grows or shrinks round her)
    const was = canvas ? canvas.getBoundingClientRect() : null;
    Zoom.want = want;
    zoomHere(true);
    const wide = bodyEl.dataset.view === 'home' || bodyEl.dataset.sheet === 'plan' || bodyEl.dataset.sheet === 'dock';
    if (was && wide && k && k.surface && !(k.ragdoll && k.ragdoll.busy)) {
      const x = k.stagePoint(was.left + was.width / 2, was.top)[0] - canvas.offsetWidth / 2;
      k.surface('floor', { along: x, now: true });
    }
  }
  function endPinch() {
    pinch = null;
    delete bodyEl.dataset.pinch;
    Kept.set('kaze.zoom', Zoom.want === ZOOM.normal ? null : String(Zoom.want));
    zoomHere();
  }

  /* ---- what her bodies tell the page ---- */
  function told(e) {
    if (e.type === 'bite') {
      if (hold) hold.dead = true;                                        // the finger is still down, but it has her no more
      const f = hold && fingers.get(hold.id);
      if (f) { bitten = { x: f.x, y: f.y, t: nowS(), born: null, id: hold.id, lift: null }; requestAnimationFrame(drawBite); }
    }
    if (e.type === 'drop' && !e.slip && bitten && bitten.born === null) bitten.born = nowS();      // (her let-go: her lines left where she bit: BITE)
    // Back on her feet: she glitches back to her place (in a chat that is where no word is under her).
    if (e.type === 'rest') { clearTimeout(backAt); backAt = setTimeout(() => { if (!hold && !pinch) place(); }, 120); }
  }
  // Where her lines are left and how they are turned (1 Dec 2026, Albert: "always like positioned around her mouth ... based on the
  // rotation of her head. So when she's upside down, the bite mark should be upside down"): as float.html's biteAt, on the picture
  // her teeth leave his finger their middle on her mouth as drawn and turned as her head is drawn (her.js spot(): her.json's mouth
  // anchor, her.js MOUTH, and a point 0.1 of her units over it, carried by her head's bone; her canvas turned about its middle on a
  // wall or the ceiling, her.js placeCanvas), kept so until they fade. 0.8 as large (style.css #bite).
  const BITE_MOUTH = [-0.0103, 0.7584, 0.122], BITE_UP = 0.1;
  function biteAt() {
    const her = window.KazeAvatar, c = her && her.canvas;
    if (!c || !her.spot) return { x: bitten.x, y: bitten.y, turn: 0 };
    const r = c.getBoundingClientRect(), tf = getComputedStyle(c).transform, T = tf && tf !== 'none' ? new DOMMatrix(tf) : new DOMMatrix();
    const th = Math.atan2(T.b, T.a), co = Math.cos(th), si = Math.sin(th), W = c.offsetWidth, H = c.offsetHeight, S = r.width / (W * Math.abs(co) + H * Math.abs(si));
    const at = (p) => { const q = her.spot(p), x = (q[0] / c.width - 0.5) * W, y = (q[1] / c.height - 0.5) * H; return [r.left + r.width / 2 + S * (co * x - si * y), r.top + r.height / 2 + S * (si * x + co * y)]; };
    const m = at(BITE_MOUTH), u = at([BITE_MOUTH[0], BITE_MOUTH[1] + BITE_UP, BITE_MOUTH[2]]);
    return { x: m[0], y: m[1], turn: Math.atan2(u[0] - m[0], m[1] - u[1]) };
  }
  // her bite's lines: none while her teeth are on his finger; from her let-go whole round her mouth, turned as her head is, until they fade (as float.html's drawBite)
  function drawBite() {
    if (!bitten) { biteEl.style.opacity = '0'; return; }
    if (bitten.born === null) {                                          // (her let-go never came within 1.5 s of her snap: no lines)
      biteEl.style.opacity = '0';
      if (nowS() - bitten.t > 1.5) { bitten = null; return; }
      requestAnimationFrame(drawBite);
      return;
    }
    const age = nowS() - bitten.born, hold = biteHold(bitten);
    if (age > hold + BITE.fade) { bitten = null; biteEl.style.opacity = '0'; return; }
    if (!bitten.mark) bitten.mark = biteAt();                            // (her mouth and her head's turn on the picture her lines are left)
    biteEl.style.opacity = String(1 - Math.min(1, Math.max(0, (age - hold) / BITE.fade)));
    biteEl.style.transform = `translate(${bitten.mark.x}px, ${bitten.mark.y}px) rotate(${bitten.mark.turn}rad)`;
    requestAnimationFrame(drawBite);
  }

  /* ---- the page's own events: hers are taken before they reach what lies under her ---- */
  document.addEventListener('pointerdown', down, { capture: true, passive: false });
  document.addEventListener('pointermove', move, { capture: true, passive: true });
  document.addEventListener('pointerup', up, true);
  document.addEventListener('pointercancel', cancel, true);
  // (a touch: what decides whether the page scrolls or zooms is its touchstart and touchmove, which come after the
  // pointer's own event. A touch that is hers, and two fingers anywhere, are never the browser's)
  const mine = (touch) => [...fingers.values()].some((f) => f.own && Math.abs(f.x - touch.clientX) < 2 && Math.abs(f.y - touch.clientY) < 2);
  document.addEventListener('touchstart', (e) => {
    if (e.cancelable && (e.touches.length > 1 || pinch || [...e.changedTouches].some(mine))) e.preventDefault();
  }, { capture: true, passive: false });
  document.addEventListener('touchmove', (e) => {
    if (e.cancelable && (e.touches.length > 1 || press || hold || pinch)) e.preventDefault();
  }, { capture: true, passive: false });
  // (a press that was hers is never also a click on the key or the row under her: a mouse's click comes all the same)
  document.addEventListener('click', (e) => {
    if (claimed.id === null || nowS() - claimed.at > 0.8 || Math.hypot(e.clientX - claimed.x, e.clientY - claimed.y) > 40) return;
    claimed.id = null;
    e.preventDefault();
    e.stopPropagation();
  }, true);

  window.KazeHands = { told, fingers: () => fingers.size, holding: () => !!hold, pinching: () => !!pinch, tapped: () => taps.length,
    bite: { fingertip: FINGERTIP, now: () => bitten && { ...bitten }, shut: BITE.shut, times: { ...BITE } } };      // (her bite's mark, for a check; shut: for her player, 0 since her lines took the jaws' place, 30 Nov night)
})();

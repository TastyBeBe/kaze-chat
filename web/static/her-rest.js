'use strict';
/* her-rest.js: lets a page put her to rest (21 Nov 2026). Loaded BEFORE the script that makes her.

   Her body (avatar/her.js) draws itself: it asks the browser for every picture of the screen and draws about 30 a
   second, whether or not anybody can see her. This page-side piece stands between her loop and the browser, without
   a change to her body:

     KazeRest.sleep(true)    her loop stops asking (nothing is moved, nothing is drawn: no work at all);
     KazeRest.sleep(false)   it goes on (her life jumps ahead by the time she slept, as after the screen was off)
     KazeRest.pace(20)       at most that many turns of her loop a second, timed by a timer, so that the page sleeps
                             between them instead of waking for every picture of a 120 Hz screen; pace(0): as she is
     KazeRest.found          whether her loop was recognised (a check reads this: if her body's loop is ever written
                             another way, nothing here applies and she simply runs as she always did)

   Her loop is recognised by what it is: a function named `frame` whose first line reads `S.running` (her.js: "function
   frame(now) { if (!S.running) return; requestAnimationFrame(frame); live(now); }"). Every other caller of
   requestAnimationFrame is passed straight through.

   AS SHE IS, NOT EVERY PICTURE OF THE SCREEN (kaze-perf-1, 2 Dec 2026; Albert: "her visual shouldn't be causing or costing
   any noticeable performance"): his phone's screen shows up to 120 pictures a second, and with pace(0) her loop was woken
   for every one of them, though her body draws only about 30 (her.js DRAWS) and let the other three of every four go by:
   her page, its compositor and the app's side of the web view woke 120 times a second for nothing, all day. Her body now
   says when its next picture is due (her.js live(): frame.next, the page's clock in ms; 0 while every picture counts, in
   his hand or the air), and pace(0) sleeps until then on a timer, as pace(N) does. So:
     - her loop's ask during her own turn is timed once the turn is over (her body has said by then when it next draws);
     - the timer ends EARLY ms before the picture is due, so that the screen's next picture after it draws her; paced,
       the moment is reckoned from the screen's moment of her last picture, not from when her loop asked;
     - every pace() call times a waiting loop again (the pages call it as a finger takes her: her hold is then drawn at
       the screen's next picture, as before). */
(() => {
  const real = window.requestAnimationFrame.bind(window);
  const R = { found: false, asleep: false, held: null, fps: 0, timer: 0, waiting: null, last: -1, turn: false, asked: null };
  const EARLY = 4;                               // (ms)
  const hers = (fn) => {
    if (typeof fn !== 'function' || fn.name !== 'frame') return false;
    try { return /S\.running/.test(Function.prototype.toString.call(fn)); } catch { return false; }
  };
  // when her next turn is due (the page's clock, ms): the page's pace from her last picture, or what her body says; 0: now
  const due = (fn) => {
    if (R.fps) return R.last >= 0 ? R.last + 1000 / R.fps : 0;
    const next = fn.next;
    return typeof next === 'number' && next > 0 ? next : 0;
  };
  // (a turn of her loop: the screen's moment is kept, and what she asked for during it is timed after it. A turn woken
  // for a picture that is due (`at`, the page's clock) is given that moment if the browser's is earlier: a browser hands
  // an animation frame the moment its frame began, up to one picture of the screen before the frame's turn runs, and her
  // body would have let the picture go as too early and asked again: two turns for every picture instead of one)
  const given = (fn, at = 0) => (now) => {
    const t = at > now ? at : now;
    R.last = t; R.turn = true;
    try { fn(t); } finally {
      R.turn = false;
      const asked = R.asked;
      R.asked = null;
      if (asked) { if (R.asleep) R.held = asked; else go(asked); }
    }
  };
  function go(fn) {
    const when = due(fn), at = when;
    const wait = when - EARLY - performance.now();
    if (!(wait > 1)) return real(given(fn, at));
    R.waiting = fn;
    R.timer = setTimeout(() => { R.timer = 0; R.waiting = null; if (R.asleep) R.held = fn; else real(given(fn, at)); }, wait);
    return 0;
  }
  // (a waiting loop timed again: its turn may be due sooner or later now; at once if it is due by now)
  const again = () => {
    if (!R.timer || !R.waiting) return;
    const fn = R.waiting;
    clearTimeout(R.timer); R.timer = 0; R.waiting = null;
    go(fn);
  };
  window.requestAnimationFrame = (fn) => {
    if (!hers(fn)) return real(fn);
    R.found = true;
    if (R.asleep) { R.held = fn; return 0; }
    if (R.turn) { R.asked = fn; return 0; }
    return go(fn);
  };
  window.KazeRest = {
    get found() { return R.found; },
    asleep: () => R.asleep,
    sleep(on) {
      on = !!on;
      if (on === R.asleep) return on;
      R.asleep = on;
      if (on && R.timer) { clearTimeout(R.timer); R.timer = 0; R.held = R.waiting; R.waiting = null; }
      if (!on && R.held) { const fn = R.held; R.held = null; real(given(fn)); }
      return on;
    },
    pace(fps) {
      R.fps = fps > 0 && fps < 60 ? fps : 0;
      again();
      return R.fps;
    },
  };
})();

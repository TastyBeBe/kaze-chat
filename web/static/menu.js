'use strict';
/* menu.js: HER MENU (kaze-app-9, 2 Dec 2026), drawn by her pages: desk.html (Kaze.app on his Mac: a quadruple click on her) and
   float.html (her floating page on his phone: a quadruple tap on her). Albert, 1 Dec 2026, night: "When I quadruple click on her, it
   could be a shortcut which would allow me to open like a menu which has all the possible animations or stuff she can do. So it should
   have like all the possible animations and all the possible states. And if I, in that menu, click on any of the animations, it should
   close the menu. And then she should get into that animation or into that state ... we can probably add this menu even to the phone."

   WHAT IS IN IT is read from her each time it opens: her life's repertoire() (life.js: her activities, her munchies, her teases, her
   made gestures, her faces, her moves, her high and its moments, her being mad, her gaming's rage), so a new one of hers shows up by
   itself, under its own name until NAMES has a plain one for it. Four tabs: Doings (and her munchies), Teases (and her gestures), Faces,
   More (her high, her moods, her moves, her gaming's rage); each tab says how many it has. What she is doing just now is white (her app's
   rule: white is on). A CHOICE closes it at once and is her life's ask(kind, name): she stops what she is doing and does the chosen
   thing as if she had chosen it herself, with what follows it, then her life goes on (life.js ASK). A click or a tap outside it closes
   it, and so do its ×, Esc (on the Mac the app's own key while it is open; in a browser the page's), and a minute with nothing done in it.
   Its look is her app's (DESIGN.md: the window's dark with its dot grid, one-pixel edges, the panel's keys, white for what is on, no hue
   of its own: her faces' signs are shown in grey).

     const menu = KazeMenu.make({ kaze: () => kaze, days: () => days, where: () => ({ her: [x, y, w, h], room: [left, top, right, bottom] }),
                                  touch: false, hint: 'Esc or a click outside closes it', onOpen(), onClose(why), onChoose({ kind, name, ok }) })
     menu.open()                  shows it beside her (toward the middle of her room; else above her, else below), inside her room
     menu.close(why)              hides it at once ('choice', 'outside', 'esc', 'x', 'idle', ...); false if it was not open
     menu.isOpen, menu.box()      whether it is open, and where ([left, top, width, height], the page's pixels; null: closed)
     menu.contains(x, y)          that point of the page on it
     menu.items()                 what it lists: { kind, name, label, tab, part, emoji }
     menu.choose(kind, name)      as a click on that key (it closes, she does it); false if it is not open or she cannot
     menu.tab(name)               shows that tab ('doings', 'teases', 'faces', 'more')
     menu.touch(type, x, y)       a finger handed in by the phone app ('down' | 'move' | 'up' | 'cancel' | 'outside', the page's pixels):
                                  true if the menu took it (on it, or outside it: closed); false: not the menu's (it is closed)
*/
(() => {
  // Plain names (her own name for one written out if it has none here: a new activity or face shows up by itself)
  const NAMES = {
    activity: { smoking: 'Her joint', music: 'Music', dancing: 'Dancing', coding: 'Coding', thinking: 'Thinking', reading: 'Reading', gaming: 'Gaming',
      phone: 'Her phone', video: 'Her tablet', video2: 'Tablet, feet hanging', nails: 'Her nails', stretch: 'A stretch', lounge: 'Lounging',
      lounge2: 'Lying in the air', sleep: 'Sleep', doze: 'A doze', gum: 'Bubble gum', cigarette: 'Cigarette', frog: 'LSD trip', nachos: 'Nachos',
      icecream: 'Ice cream', mango: 'A mango' },
    munchies: { munchies: 'Munchies' },
    tease: { clap: 'Clap', eyeroll: 'Eye roll', point: 'Point at you', beckon: 'Come here', kiss: 'Blown kiss', wag: 'Finger wag',
      shoulder: 'Over her shoulder', shoulder2: 'Her back, swaying', shrug: 'Shrug', tap: 'Knock on the glass', lean: 'Lean in',
      lean2: 'Lean in, a wink', finger: 'Middle finger', finger2: 'Both middle fingers' },
    gesture: { greet_01: 'Hello', wave_goodbye_01: 'Bye-bye', agree: 'A nod', laugh_01: 'A laugh', complain_01: 'Complain' },
    face: { laughing: 'Laughing', tears: 'Tears of joy', rofl: 'Rolling', sweat: 'Sweat smile', smug: 'Smug', devil: 'Devil', triumph: 'Triumph',
      angry: 'Angry', furious: 'Furious', sad: 'Sad', sob: 'Sobbing', pleading: 'Pleading', pensive: 'Pensive', disappointed: 'Let down',
      unamused: 'Unamused', eyeroll: 'Eye roll', expressionless: 'Blank', confused: 'Confused', thinking: 'Thinking', skeptical: 'Skeptical',
      surprised: 'Surprised', shocked: 'Shocked', scared: 'Scared', mindblown: 'Mind blown', grimace: 'Grimace', embarrassed: 'Blushing',
      dizzy: 'Dizzy', sleepy: 'Sleepy', bored: 'Bored', starstruck: 'Starstruck', happy: 'Happy', relieved: 'Relieved', high: 'High', stare: 'Staring' },
    walk: { walk: 'A walk' }, teleport: { teleport: 'Teleport' },
    surface: { wall: 'Up a wall', ceiling: 'The ceiling', floor: 'Back down' },
    high: { high: 'High' }, moment: { giggle: 'Giggles', stare: 'Spaced out', doze: 'Nodding off', slip: 'Slipping off' },
    mad: { mad: 'Mad at you' },
    rage: { game_throw: 'Throws her pad', game_stomp: 'Stomps on it', game_stomp_b: 'Stomps hard' },
  };
  const TABS = [['doings', 'Doings'], ['teases', 'Teases'], ['faces', 'Faces'], ['more', 'More']];
  // where each kind of hers goes: its tab, and the part of it (a heading; '' none)
  const PLACE = { activity: ['doings', ''], munchies: ['doings', 'Munchies'], tease: ['teases', ''], gesture: ['teases', 'Gestures'], face: ['faces', ''],
    high: ['more', 'Her high'], moment: ['more', 'Her high'], mad: ['more', 'Moods'], walk: ['more', 'Moving'], teleport: ['more', 'Moving'],
    surface: ['more', 'Moving'], rage: ['more', 'When she games'] };
  const FOOD = new Set(['nachos', 'icecream', 'mango']);
  // her doings first as he knows them best (her joint first); one that is not here comes after them, in her body's order
  const FIRST = ['smoking', 'music', 'dancing', 'coding', 'thinking', 'reading', 'gaming', 'phone', 'video', 'video2', 'nails', 'stretch', 'lounge', 'lounge2',
    'sleep', 'doze', 'gum', 'cigarette', 'frog', 'munchies', 'nachos', 'icecream', 'mango'];      // (frog: her LSD trip, kaze-player-138, 12 Dec 2026)
  // HER WARDROBE (kaze-app-9, UPDATE 2 of 1 Dec 2026; Albert: "there is no wardrobe for Kaze on the computer. So maybe when I do the
  // quadruple click on her, it should give me like two options: either open the animations menu ... or the wardrobe, or like the dock
  // where I would be able to dress her up, and all the stuff which is on the phone"). Where her page gives it (opt.wardrobe: the Mac),
  // the menu first offers two keys, Animations and Wardrobe. The wardrobe is the phone's dock's: its slots and their words (dock.js
  // WEAR), what she holds (dock.js HOLD: a thing she holds comes with what she does with it) and "Her own choice"; the items are her
  // body's own (kaze.wardrobe), less what not-yet.js holds back. One item a slot: a key picked again takes it off. It stays open while
  // he dresses her; what he picks is kept by the page's app (the Mac app keeps it as its menu bar's Wear does).
  const SLOTS = [['body', 'Body'], ['top', 'Head'], ['hair', 'Hair'], ['eyes', 'Eyes'], ['face', 'Face']];
  const WEAR_WORDS = { dress: 'Dress', tank: 'Tank top', hat: 'Party hat', beanie: 'Beanie', barrette: 'Bow clip', daisy: 'Daisy', sunflower: 'Sunflower',
    secretary: 'Secretary', aviators: 'Pilot', blades: 'Blade', shades: 'Shades', mask: 'Ski mask' };
  const HOLD = [['music', 'Headphones'], ['reading', 'Book'], ['phone', 'Phone'], ['video', 'Tablet'], ['coding', 'Keyboard'], ['gaming', 'Game pad'], ['smoking', 'Joint']];
  const spelled = (name) => String(name).replace(/_0?1$/, '').replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
  const labelOf = (it) => (NAMES[it.kind] && NAMES[it.kind][it.name]) || spelled(it.name);
  const IDLE = 60;                                   // seconds with nothing done in it: it closes by itself
  const GAP = 12, EDGE = 8;                          // CSS pixels between it and her, and kept free inside her room

  const CSS = `
.kz-menu { position: fixed; left: 0; top: 0; z-index: 50; box-sizing: border-box; width: 384px; padding: 10px; border-radius: 10px; color: #f1eff0;
  font: 500 12.5px/1.25 "Kaze Zero", "Hubot Sans", system-ui, -apple-system, "Segoe UI", sans-serif; letter-spacing: 0;
  background: radial-gradient(circle, rgb(255 255 255 / .1) .75px, transparent 1.1px) -1px -1px / 7px 7px, #0e0e10;
  border: 1px solid #2c2c31; box-shadow: 0 .75rem 2rem rgb(0 0 0 / .45); visibility: hidden; opacity: 0; pointer-events: none;
  -webkit-user-select: none; user-select: none; touch-action: none; -webkit-tap-highlight-color: transparent; }
.kz-menu.on { visibility: visible; opacity: 1; pointer-events: auto; animation: kz-menu-in .14s cubic-bezier(.23, 1, .32, 1); }
@keyframes kz-menu-in { from { opacity: 0; transform: translateY(4px) scale(.985); } }
.kz-menu button { appearance: none; -webkit-appearance: none; margin: 0; font: inherit; color: inherit; cursor: default; outline: none; }
.kz-menu .kz-head { display: flex; align-items: center; justify-content: space-between; margin: -2px -2px 8px 2px; }
.kz-menu .kz-title { font-size: 10.5px; font-weight: 650; letter-spacing: .09em; text-transform: uppercase; color: #9c99a3; }
.kz-menu .kz-x { width: 26px; height: 26px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: #9c99a3; font: 400 18px/1 system-ui, sans-serif; }
.kz-menu .kz-x:hover, .kz-menu .kz-x.press { background: #1b1b1e; color: #f1eff0; }
.kz-menu .kz-tabs { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 2px; padding: 2px; margin: 0 0 8px; background: #121214;
  border: 1px solid #1f1f23; border-radius: 8px; }
.kz-menu .kz-tab { padding: 6px 4px; border: 0; border-radius: 6px; background: transparent; color: #9c99a3; font-size: 12px; font-weight: 650; white-space: nowrap; }
.kz-menu .kz-tab .kz-n { margin-left: 4px; font-weight: 500; opacity: .62; font-variant-numeric: tabular-nums; }
.kz-menu .kz-tab[aria-selected="true"] { background: #f1eff0; color: #0a0a0b; }
.kz-menu .kz-page { display: none; }
.kz-menu .kz-page.on { display: block; }
.kz-menu .kz-sub { margin: 9px 2px 5px; font-size: 10.5px; font-weight: 650; letter-spacing: .08em; text-transform: uppercase; color: #6f6c78; }
.kz-menu .kz-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
.kz-menu .kz-grid.kz-faces { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.kz-menu .kz-key { box-sizing: border-box; min-height: 34px; padding: 6px 8px; border: 1px solid #2c2c31; border-radius: 8px; background: #121214;
  color: #d6d4d8; text-align: left; line-height: 1.2; overflow-wrap: anywhere; }
.kz-menu .kz-key:hover, .kz-menu .kz-key.press { background: #1b1b1e; color: #f1eff0; border-color: rgb(241 239 240 / .22); }
.kz-menu .kz-key[aria-checked="true"] { background: #f1eff0; color: #0a0a0b; border-color: #f1eff0; }
.kz-menu .kz-face { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-height: 52px; padding: 6px 2px 5px; text-align: center; }
.kz-menu .kz-face .kz-e { font-size: 19px; line-height: 1; filter: grayscale(1) brightness(1.12); }
.kz-menu .kz-face .kz-l { max-width: 100%; font-size: 10.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kz-menu .kz-foot { margin: 9px 2px 0; font-size: 11px; color: #9c99a3; }
.kz-menu .kz-back { padding: 4px 8px; border: 0; border-radius: 6px; background: transparent; color: #9c99a3; font-size: 11.5px; font-weight: 650; }
.kz-menu .kz-back:hover, .kz-menu .kz-back.press { background: #1b1b1e; color: #f1eff0; }
.kz-menu .kz-view { display: none; }
.kz-menu .kz-view.on { display: block; }
.kz-menu .kz-home { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.kz-menu .kz-big { box-sizing: border-box; min-height: 92px; padding: 14px 14px 12px; border: 1px solid #2c2c31; border-radius: 10px; background: #121214; color: #f1eff0;
  text-align: left; display: flex; flex-direction: column; justify-content: flex-end; gap: 4px; }
.kz-menu .kz-big:hover, .kz-menu .kz-big.press { background: #1b1b1e; border-color: rgb(241 239 240 / .22); }
.kz-menu .kz-big b { font-size: 15px; font-weight: 650; }
.kz-menu .kz-big span { font-size: 11.5px; color: #9c99a3; }
.kz-menu .kz-row { display: grid; grid-template-columns: 52px 1fr; align-items: center; gap: 8px; margin: 0 0 6px; }
.kz-menu .kz-row > span { font-size: 10.5px; font-weight: 650; letter-spacing: .08em; text-transform: uppercase; color: #6f6c78; }
.kz-menu .kz-row .kz-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.kz-menu .kz-row .kz-key { overflow-wrap: normal; word-break: keep-all; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kz-menu .kz-own { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 10px 0 0; padding: 9px 10px; border: 1px solid #1f1f23; border-radius: 8px; }
.kz-menu .kz-own b { display: block; font-size: 12.5px; font-weight: 650; }
.kz-menu .kz-own span { font-size: 11px; color: #9c99a3; }
.kz-menu .kz-switch { position: relative; width: 44px; height: 26px; flex: none; padding: 0; border: 1px solid #2c2c31; border-radius: 7px; background: #121214; }
.kz-menu .kz-switch::after { content: ''; position: absolute; top: 4px; left: 4px; width: 16px; height: 16px; border-radius: 4px; background: #9c99a3; transition: transform .16s cubic-bezier(.23, 1, .32, 1); }
.kz-menu .kz-switch[aria-checked="true"] { background: #f1eff0; border-color: #f1eff0; }
.kz-menu .kz-switch[aria-checked="true"]::after { transform: translateX(18px); background: #ff3d6e; }
.kz-menu.touch { font-size: 13.5px; }
.kz-menu.touch .kz-tab { padding: 9px 4px; font-size: 13px; }
.kz-menu.touch .kz-key { min-height: 44px; padding: 7px 9px; }
.kz-menu.touch .kz-face { min-height: 58px; }
.kz-menu.touch .kz-x { width: 36px; height: 36px; font-size: 22px; }
`;
  function style() {
    if (document.getElementById('kz-menu-style')) return;
    const s = document.createElement('style');
    s.id = 'kz-menu-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

  function make(opt = {}) {
    style();
    const root = el('div', `kz-menu${opt.touch ? ' touch' : ''}`);
    root.id = 'kz-menu';
    root.setAttribute('role', 'menu');
    root.setAttribute('aria-label', 'What she does');
    root.setAttribute('aria-hidden', 'true');
    (opt.host || document.body).appendChild(root);
    const kaze = () => (typeof opt.kaze === 'function' ? opt.kaze() : opt.kaze);
    const days = () => (typeof opt.days === 'function' ? opt.days() : opt.days);
    let open = false, tabNow = 'doings', list = [], box = null, finger = null, idle = 0, openedAt = 0, view = 'animations';
    const log = [];                                  // (for checks: what it did, the last 200: { t, what, ... })
    const note = (what, more) => { log.push({ t: +(performance.now() / 1000).toFixed(3), what, ...(more || {}) }); if (log.length > 200) log.splice(0, 100); };

    // everything she can do just now, each with its plain name and its place in the menu
    function items() {
      const d = days(), k = kaze();
      let raw = [];
      try {
        if (d && typeof d.repertoire === 'function') raw = d.repertoire();
        else if (k) raw = [...(k.activities || []).map((name) => ({ kind: 'activity', name })), ...(k.teases || []).map((name) => ({ kind: 'tease', name })),
          ...(k.faces || []).map((f) => ({ kind: 'face', name: f.name, emoji: f.emoji }))];
      } catch { raw = []; }
      return raw.map((it) => {
        const [tab, part] = it.kind === 'activity' && FOOD.has(it.name) ? ['doings', 'Munchies'] : PLACE[it.kind] || ['more', 'Other'];
        return { kind: it.kind, name: it.name, label: labelOf(it), tab, part, emoji: it.emoji || '' };
      });
    }
    const order = (a, b) => {
      const ia = FIRST.indexOf(a.name), ib = FIRST.indexOf(b.name);
      return a.tab !== 'doings' ? 0 : (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
    };
    // what she is doing just now (white: on)
    function nowOn() {
      const on = new Set(), k = kaze(), d = days();
      const read = (f) => { try { return f(); } catch { return null; } };
      const a = read(() => k.activity);
      if (a) on.add(`activity:${a}`);
      const f = read(() => k.faceNow && k.faceNow());
      if (f && f.name) on.add(`face:${f.name}`);
      const s = read(() => k.surface && k.surface());
      if (s === 'ceiling') on.add('surface:ceiling'); else if (s === 'left' || s === 'right') on.add('surface:wall');
      const h = read(() => k.high && k.high());
      if (h && h.now) on.add('high:high');
      const m = read(() => k.mad && k.mad());
      if (m && m.on) on.add('mad:mad');
      const st = read(() => d && d.state());
      if (st && st.ask) on.add(`${st.ask.kind}:${st.ask.name}`);
      return on;
    }
    function build() {
      list = items();
      const on = nowOn();
      root.textContent = '';
      const head = el('div', 'kz-head'), left = el('div', 'kz-left');
      left.style.cssText = 'display: flex; align-items: center; gap: 4px; min-width: 0';
      const back = el('button', 'kz-back', '‹ Back');
      back.addEventListener('click', () => { go('home'); poke(); });
      const x = el('button', 'kz-x', '×');
      x.setAttribute('aria-label', 'Close');
      x.addEventListener('click', () => close('x'));
      left.append(back, el('span', 'kz-title', 'What she does'));
      head.append(left, x);
      const anim = el('div', 'kz-view');
      anim.dataset.view = 'animations';
      const tabs = el('div', 'kz-tabs'), pages = el('div', 'kz-pages');
      tabs.setAttribute('role', 'tablist');
      for (const [id, title] of TABS) {
        const mine = list.filter((it) => it.tab === id);
        if (!mine.length) continue;
        const t = el('button', 'kz-tab', title);
        t.dataset.tab = id;
        t.setAttribute('role', 'tab');
        t.append(el('span', 'kz-n', String(mine.length)));
        t.addEventListener('click', () => { tab(id); poke(); });
        tabs.append(t);
        const page = el('div', 'kz-page');
        page.dataset.tab = id;
        for (const part of [...new Set(mine.map((it) => it.part))]) {
          if (part) page.append(el('div', 'kz-sub', part));
          const grid = el('div', `kz-grid${id === 'faces' ? ' kz-faces' : ''}`);
          for (const it of mine.filter((m) => m.part === part).sort(order)) {
            const key = el('button', `kz-key${it.kind === 'face' ? ' kz-face' : ''}`);
            key.setAttribute('role', 'menuitemradio');
            key.setAttribute('aria-checked', on.has(`${it.kind}:${it.name}`) ? 'true' : 'false');
            key.dataset.kind = it.kind; key.dataset.name = it.name;
            key.title = it.label;
            if (it.kind === 'face') key.append(el('span', 'kz-e', it.emoji || '·'), el('span', 'kz-l', it.label)); else key.textContent = it.label;
            key.addEventListener('click', () => choose(it.kind, it.name));
            grid.append(key);
          }
          page.append(grid);
        }
        pages.append(page);
      }
      anim.append(tabs, pages);
      const views = [anim];
      if (opt.wardrobe) {                            // (the Mac: first two keys, her animations and her wardrobe)
        const home = el('div', 'kz-view'), grid = el('div', 'kz-home');
        home.dataset.view = 'home';
        const big = (title, words, then) => { const b = el('button', 'kz-big'); b.dataset.go = then; b.append(el('b', '', title), el('span', '', words));
          b.addEventListener('click', () => { go(then); poke(); }); return b; };
        grid.append(big('Animations', `everything she can do · ${list.length}`, 'animations'), big('Wardrobe', 'what she wears and holds', 'wardrobe'));
        home.append(grid);
        views.unshift(home);
        views.push(wardrobeView());
      }
      root.append(head, ...views, el('div', 'kz-foot', opt.hint || ''));
      // (as tall as its tallest tab, so that it never moves or changes its size when he picks another)
      let tallest = 0;
      anim.classList.add('on');
      for (const page of pages.children) { page.classList.add('on'); tallest = Math.max(tallest, page.offsetHeight); page.classList.remove('on'); }
      anim.classList.remove('on');
      pages.style.minHeight = `${tallest}px`;
      tab(list.some((it) => it.tab === tabNow) ? tabNow : 'doings');
      markWear();
      go(opt.wardrobe ? 'home' : 'animations');
    }
    // which of its views shows: 'home' (the Mac's two keys), 'animations', 'wardrobe'; it stays beside her as its size changes
    function go(name) {
      view = name;
      for (const v of root.querySelectorAll('.kz-view')) v.classList.toggle('on', v.dataset.view === name);
      const back = root.querySelector('.kz-back'), title = root.querySelector('.kz-title');
      if (back) back.style.display = opt.wardrobe && name !== 'home' ? '' : 'none';
      if (title) title.textContent = name === 'wardrobe' ? 'Her wardrobe' : 'What she does';
      if (open) { place(); note('view', { view: name }); if (opt.onView) { try { opt.onView(name); } catch { /* the page's own trouble */ } } }
      return view;
    }
    // her wardrobe (SLOTS, WEAR_WORDS, HOLD above): her body's items a slot, what she holds, her own choice
    function wardrobeView() {
      const W = opt.wardrobe, k = kaze(), v = el('div', 'kz-view');
      v.dataset.view = 'wardrobe';
      const held = Array.isArray(window.KAZE_NOT_YET) ? window.KAZE_NOT_YET : [];
      let items = [];
      try { items = (Array.isArray(k.wardrobe) ? k.wardrobe : []).filter((w) => !held.includes(w.name)); } catch { items = []; }
      const row = (name) => { const r = el('div', 'kz-row'), g = el('div', 'kz-grid'); r.append(el('span', '', name), g); v.append(r); return g; };
      for (const [slot, name] of SLOTS) {
        const mine = items.filter((w) => w.slot === slot);
        if (!mine.length) continue;
        const g = row(name);
        for (const w of mine) {
          const key = el('button', 'kz-key', WEAR_WORDS[w.name] || spelled(w.name));
          key.dataset.wear = w.name; key.dataset.slot = slot;
          key.addEventListener('click', () => { wearPick(w.name, slot); poke(); });
          g.append(key);
        }
      }
      let acts = [];
      try { acts = Array.isArray(k.activities) ? k.activities : []; } catch { acts = []; }
      const holds = HOLD.filter(([a]) => acts.includes(a));
      if (holds.length && typeof W.held === 'function') {
        const g = row('Holds');
        for (const [a, word] of [['', 'Nothing'], ...holds]) {
          const key = el('button', 'kz-key', word);
          key.dataset.hold = a;
          key.addEventListener('click', () => { W.put({ hold: a || null }); markWear(); poke(); });
          g.append(key);
        }
      }
      if (typeof W.own === 'function') {
        const own = el('div', 'kz-own'), text = el('div'), sw = el('button', 'kz-switch');
        text.append(el('b', '', 'Her own choice'), el('span', '', 'Now and then she changes by herself.'));
        sw.setAttribute('role', 'switch'); sw.dataset.own = '1';
        sw.addEventListener('click', () => { W.put({ own: !W.own() }); markWear(); poke(); });
        own.append(text, sw);
        v.append(own);
      }
      return v;
    }
    // a key picked: on her (one item a slot: another of its slot comes off), or off if she has it on
    function wearPick(name, slot) {
      const W = opt.wardrobe, k = kaze();
      let list = [];
      try { list = [...(W.wearing() || [])]; } catch { list = []; }
      const slotOf = (n) => { try { const w = (k.wardrobe || []).find((x) => x.name === n); return w ? w.slot : null; } catch { return null; } };
      list = list.includes(name) ? list.filter((n) => n !== name) : [...list.filter((n) => slotOf(n) !== slot), name];
      W.put({ list });
      markWear();
      note('wear', { list });
    }
    function markWear() {
      const W = opt.wardrobe;
      if (!W) return;
      const read = (f, d) => { try { return f(); } catch { return d; } };
      const on = new Set(read(() => W.wearing(), []) || []), held = read(() => (W.held ? W.held() : null), null) || '';
      for (const key of root.querySelectorAll('.kz-key[data-wear]')) key.setAttribute('aria-checked', on.has(key.dataset.wear) ? 'true' : 'false');
      for (const key of root.querySelectorAll('.kz-key[data-hold]')) key.setAttribute('aria-checked', key.dataset.hold === held ? 'true' : 'false');
      const sw = root.querySelector('.kz-switch[data-own]');
      if (sw) sw.setAttribute('aria-checked', read(() => W.own(), false) ? 'true' : 'false');
    }
    function tab(id) {
      tabNow = id;
      for (const t of root.querySelectorAll('.kz-tab')) t.setAttribute('aria-selected', t.dataset.tab === id ? 'true' : 'false');
      for (const p of root.querySelectorAll('.kz-page')) p.classList.toggle('on', p.dataset.tab === id);
      return tabNow;
    }
    // beside her, toward the middle of her room, at the height of her middle; where that has no room, above her, else below her; always
    // inside her room ([left, top, right, bottom], the page's pixels)
    function place() {
      const w = (opt.where && opt.where()) || {}, room = w.room || [0, 0, innerWidth, innerHeight], her = w.her || null;
      root.style.width = `${Math.min(opt.touch ? 400 : 384, room[2] - room[0] - 2 * EDGE)}px`;
      const mw = root.offsetWidth, mh = root.offsetHeight;
      let x = (room[0] + room[2] - mw) / 2, y = (room[1] + room[3] - mh) / 2;
      if (her && her[2] > 0 && her[3] > 0) {
        const cx = her[0] + her[2] / 2, cy = her[1] + her[3] / 2, toRight = cx < (room[0] + room[2]) / 2;
        const side = toRight ? her[0] + her[2] + GAP : her[0] - GAP - mw;
        if (side >= room[0] + EDGE && side + mw <= room[2] - EDGE) { x = side; y = cy - mh / 2; }
        else if (her[1] - GAP - mh >= room[1] + EDGE) { x = cx - mw / 2; y = her[1] - GAP - mh; }
        else { x = cx - mw / 2; y = her[1] + her[3] + GAP; }
      }
      x = Math.round(Math.max(room[0] + EDGE, Math.min(x, room[2] - EDGE - mw)));
      y = Math.round(Math.max(room[1] + EDGE, Math.min(y, room[3] - EDGE - mh)));
      root.style.left = `${x}px`; root.style.top = `${y}px`;
      box = [x, y, mw, mh];
      return box;
    }
    function poke() { clearTimeout(idle); idle = setTimeout(() => close('idle'), IDLE * 1000); }
    function openNow() {
      if (open) { place(); return true; }
      build();
      if (!list.length) return false;
      open = true; openedAt = performance.now();
      root.setAttribute('aria-hidden', 'false');
      place();
      root.classList.add('on');
      poke();
      note('open', { items: list.length, box });
      if (opt.onOpen) { try { opt.onOpen(); } catch { /* the page's own trouble */ } }
      return true;
    }
    function close(why = 'closed') {
      if (!open) return false;
      open = false; finger = null; box = null;
      clearTimeout(idle); idle = 0;
      root.classList.remove('on');
      root.setAttribute('aria-hidden', 'true');
      note('close', { why });
      if (opt.onClose) { try { opt.onClose(why); } catch { /* the page's own trouble */ } }
      return true;
    }
    // (her life off: her body asked straight, with nothing after it)
    function plain(k, kind, name) {
      try {
        if (kind === 'activity') return k.setActivity(name) === name;
        k.setActivity(null);
        if (kind === 'tease') return !!k.tease(name);
        if (kind === 'face') return !!k.face(name);
        if (kind === 'gesture') { k.play(name); return true; }
      } catch { /* she cannot */ }
      return false;
    }
    function choose(kind, name) {
      if (!open) return false;
      close('choice');                               // (it closes first, at once; in the same moment she is told)
      const d = days(), k = kaze();
      let ok = false;
      try { ok = d && typeof d.ask === 'function' ? !!d.ask(kind, name) : k ? plain(k, kind, name) : false; } catch { ok = false; }
      note('choose', { kind, name, ok });
      if (opt.onChoose) { try { opt.onChoose({ kind, name, ok }); } catch { /* the page's own trouble */ } }
      return ok;
    }
    const inside = (x, y) => !!box && x >= box[0] && x <= box[0] + box[2] && y >= box[1] && y <= box[1] + box[3];
    // a finger from the phone app: on a key and up again without moving there, that key; down outside it, it closes (and the finger is
    // the menu's, not hers: a tap beside it never opens the app or takes her)
    function touch(type, x, y) {
      if (!open) return false;
      if (type === 'outside') { close('outside'); return true; }
      if (type === 'down') {
        if (!inside(x, y)) { close('outside'); return true; }
        const under = document.elementFromPoint(x, y), key = under && under.closest ? under.closest('.kz-menu button') : null;
        finger = { x, y, key, moved: false };
        if (key) key.classList.add('press');
        poke();
        return true;
      }
      if (!finger) return true;
      if (type === 'move') {
        if (!finger.moved && Math.hypot(x - finger.x, y - finger.y) > 10) { finger.moved = true; if (finger.key) finger.key.classList.remove('press'); }
        return true;
      }
      const f = finger;
      finger = null;
      if (f.key) f.key.classList.remove('press');
      if (type === 'up' && !f.moved && f.key) {
        const under = document.elementFromPoint(x, y), key = under && under.closest ? under.closest('.kz-menu button') : null;
        if (key === f.key) f.key.click();
      }
      return true;
    }
    addEventListener('keydown', (e) => { if (open && e.key === 'Escape') close('esc'); });
    root.addEventListener('pointerdown', () => poke(), { passive: true });
    return {
      open: openNow, close, choose, tab, touch, go, items: () => (open ? list : items()), box: () => (open && box ? [...box] : null), contains: inside,
      get isOpen() { return open; }, get openedAt() { return openedAt; }, get view() { return view; }, log, element: root,
      wear: (name) => { const w = (kaze().wardrobe || []).find((x) => x.name === name); if (!open || !opt.wardrobe || !w) return false; wearPick(name, w.slot); return true; },
    };
  }
  window.KazeMenu = { make, NAMES, labelOf };
})();

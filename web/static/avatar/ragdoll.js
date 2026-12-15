/* Kaze's ragdoll: her bodies, for grabbing her (nothing of it is loaded unless createKaze is given `ragdoll: true`).
 *
 * THE TEST OF 16 NOV 2026 (ragdoll: true alone; the numbers in RAG). His words: "add like a ragdoll physics to her so
 * you can like grab her and throw her around. Kind of like we have for the pig in the, uh, call me maybe app."  Press
 * on her to grab her, drag her about the stage, let go to throw her with the speed of the pointer: she flies, tumbles,
 * hits the floor and the walls, comes to rest, gets up again.
 *
 * THE FLOATING KAZE OF 20 NOV 2026 (ragdoll: true, float: true; the numbers in FLOAT). She floats over his phone's home
 * screen in a window of her own. His words: "there should definitely be a soft bounce, but what should also be there
 * is, depending on where you grab her, that's where, like the physics should reside. It should look like you truly
 * grabbed her. At the point where you grab her ... her physics should work according to that. And there should be
 * like a ragdoll physics to it. And you should also be able to like bite you or stuff like that. And this should be
 * random, but when you grab her, she should be like kicking around and essentially not being happy with you grabbing
 * her. And like I said, sometimes she can bite you, which leads to you letting go of her. Even if you're still holding
 * with the finger, it just lets go and she falls down. And before she reaches the ground, you can like teleport
 * somewhere so she doesn't hit the ground." And the day before: "you should be able to throw her around or place her
 * somewhere."  What that is here (the page tells a tap and two fingers from a grab; this is what a grab does):
 *  - the stage is the whole container and she is small in it. She floats upright at a POST (her canvas's middle),
 *    with her own small life, and walks nowhere;
 *  - grab(x, y) takes hold of the part of her under the finger AT THE POINT TOUCHED, and that point stays under the
 *    finger; the rest of her hangs from it and swings (by a hand from her arm, by a foot upside down);
 *  - held, she has weight (round 12: FLOAT.solver.hold) and she WIGGLES A LITTLE, with rests in which she hangs
 *    (round 12, second: no made pose; until then seven made moves, before that bursts of flailing). All of it is made
 *    by moving what her joints pull toward (the solver's springs), so it moves her on the grip as a real struggle
 *    would and can never break her;
 *  - now and then, not in every hold and never the same twice running, she gets ANGRY (FLOAT.anger): a slap at his
 *    finger, a scratch, a push, or her bite (FLOAT.bite): she turns to his hand, bares her teeth, her mouth opens,
 *    she rears, darts her mouth onto his finger and snaps; she hangs on by her teeth for a moment, then she is let go
 *    although the finger is still down, with a small push away from it, and the finger does nothing more until the
 *    next grab;
 *  - she falls, and her own glitch takes her away before any part of her reaches the stage's bottom edge: back
 *    upright at a post;
 *  - let go slowly she is placed (she rights herself where she is: her new post); let go fast she is thrown, flies,
 *    tumbles, bounces softly off the left, right and top edge, and is gone before the bottom edge as above;
 *  - after it she says what she thinks of it with one of her own gestures;
 *  - the page hears of each thing (events), and under kaze.shotAt with scripted grab / move / up all of it is the
 *    same on every run: its chance has a seed of its own, and a script can ask for the bite's moment.
 *
 * What it is, and why it is that (character/research/ragdoll-test-2026-11-16.md has the measurements):
 *  - Thirteen stiff bodies on her own bones (hips, chest, head, and per side upper arm, forearm, hand, thigh, shin
 *    with its foot), joined where her bones are joined. They move IN THE PICTURE'S PLANE only: each body has a place
 *    (x, y) and one angle. She is seen from in front without perspective, her head's drawings are clean only from
 *    in front, and her hair is one stiff shell: a tumble about any other line would show her head from above or
 *    behind. Turned about the line to the viewer she stays the approved drawing at every moment of a throw.
 *  - A small solver of its own (positions first, speeds read off them afterwards: it cannot blow up), no library:
 *    the page has no build step and has to work offline, and a general 3D engine would have to be tied down to
 *    exactly this plane anyway.
 *  - Her bones get their turns from the bodies: every bone of a body is its resting bone (as she stands in her idle
 *    motion) turned about the line to the viewer by the body's angle. The bones' places are then worked out from her
 *    hips outward as always, so her skeleton cannot come apart whatever the solver does, and every joint's angle is
 *    held inside what her skin stands when it is written (LIMITS below, measured with tools/model/ragdoll_limits.py).
 *  - Limbs do not cross her body in the picture (hands and forearms against her trunk, head and thighs, leg against
 *    leg): where a limb lies in another part her lines break up, and at the phone's size only what is outside her
 *    outline reads.
 *  - Her tail keeps its own life and is left behind by what the throw does to her (springs, as in her.js), her hair
 *    is one stiff piece with her head and can only follow as her head does.
 *
 * The stage's space: x to the right from the stage's left edge, y UP from the floor she stands on (floating: from
 * the stage's bottom edge), in her units (she is 1.05 tall). The page gives pointer places in stage pixels (y down):
 * the container's own layout pixels from its top left corner, whatever CSS transform shows the container larger or
 * smaller on screen (her.js stagePoint(clientX, clientY) gives them for a pointer); `now()` says how the two relate.
 *
 * FOR THE PAGE, floating (kaze = await createKaze(container, { ragdoll: true, float: true, post: [x, y], onFloat })):
 *   kaze.post()                    her post: [x, y], stage pixels (the middle of her canvas: the point of her 0.6
 *                                  units above her soles, on her middle line)
 *   kaze.post(x, y, how)           puts her there (kept inside the stage); how 'glitch': with her glitch, as a teleport
 *   kaze.grab(x, y, kind, more)    a finger takes her at that place. kind: 'mouse' | 'touch' | 'pen' (how near her
 *                                  it has to be). more: { bite: seconds } the snap of her bite comes that long after
 *                                  this (for a film); { bite: false } she does not bite. True: she was caught.
 *   kaze.ragdoll.move(x, y, at)    the finger is there now (at: the moment, seconds on any clock that only goes
 *                                  forward; nothing: the page's own clock)
 *   kaze.ragdoll.up(vx, vy, at)    the finger lets go. vx, vy: its speed, stage pixels a second (y down); nothing:
 *                                  worked out from the last moves. Slower than FLOAT.place.slower she is placed,
 *                                  faster she is thrown.
 *   kaze.ragdoll.bite()            she bites now (its winding up begins; true if she is held and can)
 *   kaze.ragdoll.state()           'rest' | 'held' | 'bite' (winding up) | 'air' (falling or flying) | 'out'
 *                                  (glitching away) | 'right' (righting herself, placed)
 *   kaze.ragdoll.on(listener)      events, as options.onFloat gets them; returns a call that stops them. Each is
 *                                  { type, t (her clock, seconds), ... }, places in stage pixels, speeds in stage
 *                                  pixels a second:
 *     grab      body ('handL', 'shinR', 'head' ... 'tail': by her tail's end, round 12), x, y (the finger)
 *     angry     kind ('slap' | 'scratch' | 'push' | 'bite'): an angry action of hers begins (round 12, second)
 *     slap, scratch, push   x, y (the finger): her hand or her foot has struck it (a scratch: n, the rake, 1 to 3)
 *     bite      x, y (the finger: the page draws the mark there and ignores that finger until it is lifted), body
 *     drop      speed, vx, vy (she falls, let go by her bite: FLOAT.bite.teeth seconds after `bite`, round 12)
 *     throw     speed, vx, vy
 *     placed    post: [x, y] (she is righting herself there)
 *     bounce    edge ('left' | 'right' | 'top'), before, after (her speed toward the edge as the bounce begins and off
 *               it when it is over: a third of it), speed (her whole speed as it begins), x, y (where on the edge).
 *               Nothing but her fall makes her faster (ragdoll-solver.js): along the stage she never comes at an
 *               edge faster than she left the opposite one or was let go; her whole speed at a bounce is never more
 *               than at the end of the bounce before it plus what her fall added since (two edges of a corner turn
 *               her round at the same time: then no more than as the first of the two began).
 *     teleport  from: [x, y], to: [x, y] (her canvas's middle where she went, her post where she is now)
 *     rest      post: [x, y], box: [left, top, width, height] (what her picture needs while she floats there: the
 *               phone's window can be that small), canvas: [left, top, width, height] (where her canvas stands)
 */

import { makeSolver } from './ragdoll-solver.js';

const DEG = Math.PI / 180;

// ---- the numbers to tune (her units, seconds, degrees where it says so) ----
export const RAG = {
  gravity: 14,                    // units a second each second: she falls her own height in 0.39 s (a toy's fall, not a person's)
  step: 1 / 1200,                 // the longest step the solver takes (seconds): stiff joints by many small steps
  rounds: 2,                      // how many times her joints are gone through in a step
  // limit: a joint at its limit loses its swing at once (a share a second), or it would bounce off it. part: parts
  // that lie in each other in the picture are pushed apart by a spring, this hard for each unit they overlap (her
  // weight is 14: she lies 0.015 into an arm under her; a fist on her hip as she is caught is not shot out of it).
  // settle: lying on the floor with less energy of moving than the first, she loses speed by the second (a share a
  // second): what is left by then is a hand that keeps twitching.
  limit: { calm: 300 }, part: { stiff: 900 }, settle: [0.04, 10],
  air: [0.10, 0.45],              // how fast flying slows down by itself: speed, spin (shares a second)
  bounce: 0.5, bounceFrom: 1.4,   // the share of its speed a part keeps off the floor or a wall, and the speed from which it bounces at all
  grip: [0.9, 0.65],              // friction on floor and walls: holding, sliding
  most: [36, 40],                 // no body moves or spins faster than this (units a second, radians a second)
  // Her joints. least, most: degrees in the picture's plane from how she stands, + is out and up on her left and
  // on her right alike (ragdoll_limits.py: her skin's rings stay at 0.92 and more inside these). tone: how hard the
  // joint pulls back to how she stands, for each radian it is off (her weight is 14: a leg held level pulls about
  // 0.5 at her hip, her whole upper half about 1.6 at her waist): enough that she keeps a shape and does not fold up
  // like a rag, far from enough to hold a pose against a throw. calm: how fast a swing dies (a share a second).
  joints: {
    chest: { least: -20, most: 20, tone: 2.6, calm: 10 },
    head: { least: -18, most: 18, tone: 1.0, calm: 10 },
    arm: { least: -6, most: 100, tone: 0.22, calm: 5 },       // (her skin stands 120; from 100 on her arm is hidden behind her hair)
    fore: { least: -120, most: 120, tone: 0.09, calm: 5 },
    hand: { least: -40, most: 55, tone: 0.05, calm: 6 },
    thigh: { least: -10, most: 68, tone: 0.8, calm: 6 },
    shin: { least: -110, most: 110, tone: 0.35, calm: 6 },
  },
  // how much of that pull she has: held (she is tense), thrown, and from her first knock against something on (limp)
  tense: [1.3, 1, 0.65],
  // how heavy a body is for its size in the picture (her head with its hair is a third of her picture: hair is light)
  // (and her trunk is heavy for its size: a light hip between heavy legs is what a solver of this kind holds worst)
  weight: { pelvis: 3.4, chest: 2.3, head: 0.34, arm: 1.2, fore: 1.1, hand: 0.7, thigh: 0.95, shin: 0.5 },
  // which parts may not lie in which in the picture (kinds; a part never against the part it hangs on)
  apart: [['hand', 'pelvis'], ['hand', 'chest'], ['hand', 'head'], ['hand', 'thigh'], ['fore', 'pelvis'], ['fore', 'chest'], ['fore', 'head'], ['fore', 'thigh'],
    ['shin', 'thigh'], ['shin', 'shin'], ['thigh', 'thigh'], ['hand', 'shin']],
  // holding her: how stiffly the place she is held follows the pointer (Hz), how fast the pointer's place may be
  // followed at most (units a second), how near her a press has to be (CSS pixels: a mouse, a finger), how far above
  // a finger she is held so that the finger does not hide her (CSS pixels)
  hold: { hz: 5, damp: 0.8, most: 34, near: [10, 26], lift: 54 },
  // letting go: the pointer's speed over the last `over` seconds becomes her speed (times `gain`, `most` at most)
  fling: { over: 0.09, gain: 1.0, most: 17 },
  // coming to rest, lying, getting up (seconds; units a second)
  // (still: she lies still when the energy of her moving is under this, with some of her on the floor, for `for` seconds;
  // latest: or so long after she was let go, whatever she does; lie: how long she lies, after a soft and after a hard
  // landing; rise: how long getting up takes; hop: how high her hips come on the way; enter: how fast her bodies take her over)
  rest: { still: 0.012, for: 0.3, latest: 7, lie: [0.55, 1.2], rise: 0.85, hop: 0.07, enter: 0.1 },
  // her tail: how much of the throw it feels, how much it droops when she is not upright, its springs (root, tip, damping)
  tail: { feel: 1, droop: 9, root: 34, tip: 7, damp: 0.5, most: 300 },
  // what is drawn beside her: a burst where she knocks against the floor or a wall from this speed on; stars by her
  // head while she lies, after a knock this hard
  show: { from: 3.5, dizzy: 6 },
  // up again after a throw she says what she thinks of it: one of these gestures of hers, by chance (null: nothing)
  // (20 Nov: 'tease_flip' is out: her hair flip was taken out of her on 18 Nov, and a gesture she does not have would
  // never begin and never end; her wagging forearm stands in for it)
  after: ['complain_01', 'tease_eyeroll', 'tease_wag', 'tease_shrug', null],
};

// ---- the floating Kaze: everything new (her units, seconds, degrees where it says so; RAG above holds for the rest) ----
export const FLOAT = {
  // Her bodies while she floats: these stand in for RAG's numbers of the same name.
  //   gravity  units a second each second (RAG's: she falls her own height in 0.39 s, the phone's screen top to bottom in 1.3 s)
  //   hold     hz: how stiffly the place she is held follows the pointer (the test's 5 read as a rubber band); damp 1:
  //            it does not bob; most: how fast the pointer's place is followed at most (units a second); near: how
  //            near her a press has to be (stage pixels: a mouse, a finger); lift 0: she is held AT the point
  //            touched, not above the finger; calm: held, her swinging on the grip dies down: the share a second every
  //            body loses of its speed against the pointer's, and of its spin (without it she swung on for seconds
  //            after one pull, right over the finger); twist: taken by her trunk, her head or the upper part of a
  //            limb, the fingers hold the way that part is turned as well: a spring back to how it was turned when
  //            it was taken, this hard for each radian off (a part not named: 0, it turns freely in the fingers: a
  //            hand, a forearm, a shin with its foot; held at a point only, her hips turned freely too and she spun
  //            like a propeller), untwist: and the share a second that part loses of its spin in the fingers
  //   part     parts that lie in each other in the picture are pushed apart this hard for each unit they overlap (RAG's
  //            900 let a leg cross the other while she hung by a foot and kicked)
  //   bounce   0: a part that touches an edge does not bounce off it by itself (all of her does, softly: `edge`)
  //   grip     friction on the stage's edges (holding, sliding): little, she slides along them
  //   air      how fast flying slows down by itself: speed, spin (shares a second)
  //   most     no body moves or spins faster than this (units a second, radians a second)
  //   (round 12, 21 Nov: THE FEEL. Albert: "the way her limbs and her stuff moves when you ... hold her and slide her with
  //   your mouse ... feel quite unnatural". Measured first (tools/float/hold_measure.mjs; the notes of round 12 have the
  //   numbers): her limbs swung back 1.4 times as fast as their weight would swing them, 4 to 8 times before they were
  //   still, and her forearms and hands rattled 8 to 10 times a second after a quick move. Held, her bodies now get:)
  //   gravity  her gravity WHILE HELD (units a second each second). Her fall's stays `gravity`, 14: a toy's slow fall,
  //            so that a throw can be seen. In his hand that made her a feather: a hand moves her at its own speed
  //            whatever she weighs, so how heavy she seems is only her gravity against the hand's speed, and at 14 a
  //            slide of the phone's width in a quarter of a second (4.9 units a second), stopped dead, swung her
  //            right up over the finger (the film of round 12 shows it). 28: she swings up half as high, her body's
  //            swing on a hand takes 0.9 s there and back (1.25), her leg's 0.7 (0.96): a small doll's.
  //   brake    each joint's own brake against its turning, for each radian a second (her weight is 1; ragdoll-solver.js
  //            says why RAG.joints' `calm` could not do it). Each is what lets that limb's swing about its joint die
  //            in a swing or two (0.4 of what would stop it without a swing at all), worked out from her bodies as she
  //            stands: her leg about her hip weighs 0.0086 and swings 10 radians a second by its weight: 2 x 0.4 x
  //            10 x 0.0086 = 0.069; her shin about her knee 0.0015 and 12.2; her arm about her shoulder 0.0021 and
  //            12; her forearm 0.0006 and 14.4; her hand 0.0001 and 19 (a wrist is braked harder: it follows her
  //            forearm and does not wag); her trunk and her head, which stand up on their joints, 0.6
  //   air      what she loses against the stage's air, a share a second of every body's speed: the first number, and
  //            the second for each unit a second it moves at. Slid along evenly her limbs trail behind his hand
  //            (tan(angle) = share x speed / gravity: 8 degrees at 1000 pixels a second in the viewer, 2.6 units a
  //            second, 32 at 2500) and hang straight again when it stands; whipped about, she is braked most while fastest
  //   rub      the share a second two parts lose of their speed toward and off each other while one lies in the other
  //            (the spring that keeps them apart had no brake: a forearm came off her hip as off rubber)
  //   stop     within `zone` degrees of a joint's limit, going toward it, its brake grows to 1 + `times` of itself:
  //            a limb comes to its limit slowly (it lost all its swing at once there: a knock)
  //   calm     was [3.5, 3.5]; the first, what every body loses of its speed against the POINTER's, is what lets her
  //            whole body's swing on the grip die: 4.5 for her heavier, quicker swing (0.4 of what would stop it at once)
  solver: { gravity: 14, hold: { hz: 14, damp: 1, most: 48, near: [10, 26], lift: 0, calm: [4.5, 3], twist: { pelvis: 8, chest: 8, head: 5, thigh: 1.5, arm: 1 }, untwist: 6,
    gravity: 28, brake: { chest: 0.28, head: 0.12, arm: 0.02, fore: 0.0069, hand: 0.0056, thigh: 0.069, shin: 0.015 }, air: [1.0, 0.25], rub: 400, stop: { zone: 16, times: 10 } },
    part: { stiff: 3000 }, bounce: 0, grip: [0.2, 0.15], air: [0.15, 0.5], most: [48, 44] },
  // Held, her limbs HANG (round 12): the share of each joint's pull back to how she stands (RAG.joints' tone) that she
  // has while nothing of her resists. Her limbs have little: their own weight is what places them, so they point down
  // the picture however she is turned and swing as their weight swings them (with all of it a limb pointed where her
  // trunk pointed and came back as a spring does: its swing took 0.72 of its pendulum's time). Her trunk and her head
  // have one and a half of theirs: they stand up on their joints, and under her gravity while held (twice her fall's)
  // they would fold over with less.
  hang: { tone: { chest: 1.5, head: 1.5, arm: 0.2, fore: 0.25, hand: 0.3, thigh: 0.15, shin: 0.25 } },
  // How much she fights it when nothing is asked (STRUGGLES below: 0 wild, 1 calmer, 2 calmest). Albert, 21 Nov, asked
  // which of the three stays: "it should be the calmest". (Until round 12 her bodies took 0 by themselves and only the
  // viewer asked for 2: the app, which asks for nothing, would have got the wild one.)
  level: 2,
  // Her pose is worked out in slices no longer than this (seconds), so that what is decided between them (her bite,
  // the bottom edge) is never late by a long picture.
  slice: 1 / 60,
  // Held, her picture is drawn with the place she is held by exactly under the finger, and so can be a little ahead of
  // her bodies. Let go, her bodies are put where her picture is, as far as that leaves them on the stage; what is left
  // dies away in her picture with this time (seconds: a third of it is left after so long).
  unpin: 0.04,
  // The soft bounce off the stage's left, right and top edge, for all of her at once, as off a cushion that lies along
  // the edge (ragdoll-solver.js `step` says how):
  //   keep     the share of her speed toward the edge that she leaves it with (his mock of 19 Nov kept 0.36: "a soft bounce")
  //   along    the share of her speed along the edge that she keeps
  //   from     she bounces only if her middle comes at the edge faster than this (units a second)
  //   soft     how deep the cushion is (units): her speed begins to turn round when her nearest part is this near the
  //            edge, and is turned round so evenly that, slowed like that, that part would stand still just at the edge
  //   least    ... but never over less room than this (units: let go right at an edge, she turns round hard)
  //   slowest  ... and never taking longer than this in all (seconds: a slow drift is not held up)
  //   share    the share of the turn-round a part gets that is not in the cushion (a part deep in it gets all of it).
  //            1: every part the same, she turns round as one. (Under 1 her near side gives way first and she folds a
  //            little; 0.25 was tried on 20 Nov and is not used: a part alone in the cushion was thrown off it at
  //            four times her speed, which her joints then had to take back.)
  //   burst    from this speed on (units a second: a really fast hit) a burst of strokes is drawn at the edge where she
  //            came at it, and her hologram tears for a moment
  //   strokes  seconds that burst lasts. It is drawn in her picture (her own drawn effects), so it goes with her as she
  //            comes off the edge: the shorter, the less that shows (her.js's own is 0.38). A burst that stays at the
  //            edge is the page's to draw: the `bounce` event has the place and the speed.
  //   top      (kaze-behaviour-18) the TOP edge goes by her drawn top (her.js host.drawnTop), and its bounce is a touch: soft, how
  //            deep its cushion is at the least (units; two small steps of her speed when she comes faster); least, the least room its
  //            turn-round is worked out over; near, how near her drawing must be to it to count as touching it (the bounce and her bump
  //            are told then, and only then); ink, how far her outline reaches beyond her points (units). Its other numbers are the
  //            edges' own (keep, along, from); soft, least and slowest above are the left and right edges' alone.
  edge: { keep: 0.34, along: 0.85, from: 1.0, soft: 0.35, least: 0.05, slowest: 0.25, share: 1, burst: 11, strokes: 0.2,
    top: { soft: 0.05, least: 0.004, near: 0.012, ink: 0.015 } },
  // Her post: where she floats while nothing has her (the middle of her canvas: the point of her 0.6 units above her
  // soles, on her middle line).
  //   start  where she floats if the page names no post: shares of the stage, across and down
  //   box    what her picture needs round a post while she floats upright: units across and down, the post in its
  //          middle. It is her canvas of always, 200 by 270 pixels at scale 1 (100 by 135 on the phone); her canvas
  //          itself is 270 square here: it has to hold her any way up. A post is kept where this box is on the stage.
  //   floor  and where her soles are at least this far above the stage's bottom edge (units)
  post: { start: [0.5, 0.42], box: [1.2, 1.62], floor: 0.3 },
  // Let go: the pointer's speed is taken over its last `over` seconds. Slower than `slower` (STAGE PIXELS a second) she
  // is placed: she rights herself where she is within `time` seconds, and that is her new post (past: how far past
  // upright she swings on the way before she is still: 0.25 not at all, 0.5 by 7% of the turn she makes). Faster she is
  // thrown, with that speed (RAG.fling: its gain, its most).
  place: { over: 0.09, slower: 250, time: 0.4, past: 0.5 },
  // Held, she WIGGLES A LITTLE (round 12, second: makeStruggle says why and what a wiggle is), with rests between two
  // wiggles in which she hangs by her weight. (The seven made moves of the morning of 21 Nov, nip, tug, kick, brace,
  // wriggle, curl, glare, are gone: Albert did not want her posed.)
  //   after     the first wiggle begins so long after she is caught (seconds)
  //   rest      seconds between two wiggles, by chance between the two numbers
  //   strength  the share of a wiggle's size she does it with, by chance between the two numbers
  //   pace      a wiggle's seconds are times this (under 1: faster)
  //   soft      the share of `stiff` a wiggle sends a joint with: her weight and her bodies make the rest of it
  //   zeta      a joint she drives is braked this share of what lets it go to its place without swinging past it
  //   stiff     how hard a driven joint pulls for each radian off (her weight is 1; RAG.joints' tone is 0.05 to 2.6);
  //             `hold`: the joints of the limb she hangs by while her bite curls her up to his finger
  struggle: { after: 0.35, rest: [0.2, 0.6], strength: [1.15, 1.45], pace: 0.75, soft: 0.8, zeta: 0.9,
    stiff: { thigh: 14, shin: 6, arm: 9, fore: 5, hand: 0.9, chest: 12, head: 4, hold: 45 } },
  // Now and then she gets ANGRY (round 12, second: makeStruggle says what a slap, a scratch, a push are; her bite is
  // FLOAT.bite). Albert: "sometimes get a little bit angry ... but it shouldn't be like overdone where she would do it
  // like on repeat every time you grab her". Decided as she is caught (makeRagdoll plan()):
  //   share   the chance that this hold has an angry action at all. Calmest 0.4: of five holds two have one and three
  //           have none, so no hold tells him what the next will do; Calmer 0.6; Wild 1.
  //   from    it begins so long after she is caught, by chance between the two numbers (seconds; never before
  //           FLOAT.bite.never): let go sooner, he sees none. A hold of a second or two is only ever her wiggle.
  //   again   null: ONE in a hold at the most (Calmer, Calmest). Wild: the next one so long after the last ended.
  // Which: by chance among those she can do as she is held (makeStruggle ANGRY: by her trunk or her head all four, by a
  // leg her push and her bite, by an arm or her tail's end her bite), NEVER THE ONE SHE DID LAST: not the last hold's,
  // and not the one before in the same hold. If that leaves none (held by a hand right after she bit), this hold has none.
  anger: { share: 1, from: [1.2, 3.5], again: [2.5, 5] },
  // HIS HOLD ENDS IN HER BITE (behaviour round, 26 Nov 2026). Albert: "when you're holding her on the screen and just ... playing
  // with her around. She doesn't seem to never bite you ... Eventually, she should bite me, and it shouldn't be like something
  // which is rare. It should happen like after a couple of seconds of me holding her. And sometimes she can even bite me, the
  // moment I touch her" and "when you interrupt her ... during any of the actions, she should be way more likely to bite you
  // sooner". Until then her bite was only one of her four angry actions (FLOAT.anger): at her page's level (Calmest) it came in
  // about one hold of ten, 2.5 to 9 s after he took her. Now, floating, at every level, decided as she is caught (plan()):
  //   at      the chance that her bite winds up the moment he takes her (its snap FLOAT.bite.wind later: 0.74 s). A CALM HOLD: 0,
  //           never (UPDATE 18, 29 Nov: "his ask was the bite after a couple of seconds of being held"). It was 0.2 for every hold,
  //           the round's reading of "sometimes she can even bite me, the moment I touch her": so one calm grab in five was
  //           bitten at once, before a drag or a throw could begin (the app's page check, hands-home, 3 of 4 runs on release 10;
  //           desktop Kaze's drag). Measured before the change: 16 calm grabs on fresh pages, 2 at once, none of them mad
  //           (her.js MAD's mark false, nothing of hers under way, not mad at him). "The moment I touch her" is now a mad hold's
  //           alone: taken in the middle of something of hers or while still mad at him, at once in half of them (`mad`).
  //   after   else it winds up so long after she is caught, by chance between the two numbers (seconds): a couple of seconds
  //   mad     the same two for a mad hold: taken in the middle of something of hers or while she is still mad at him (her.js MAD,
  //           the page's more.mad): far more often at once, and sooner
  //   before  the chance that one other angry action of hers (her slap, her scratch, her push: FLOAT.anger's own, never the one
  //           she did last) comes first, from `from` seconds after she is caught, if it is over `gap` seconds before her bite
  // Held by her tail's end she hisses as before (FLOAT.tail.fury) and bites at `after` as well. A film's more.bite (seconds) or
  // more.bite / more.anger false decide instead, as before.
  biting: { at: 0, after: [1.8, 3.0], mad: { at: 0.5, after: [0.9, 1.6] }, before: 0.35, from: 0.8, gap: 0.15 },
  // Her bite: one of her angry actions (FLOAT.anger says when; until round 12's second part every hold was bitten
  // sooner or later, half of them within `half` seconds: "on repeat"). `never`: no angry action begins before so many
  // seconds after she is caught (a check sets it huge: none in that hold).
  // (Round 12, remade. Albert: "there's almost no bite animation. Like she should actually like bite you. She should open
  // her mouth ... and bite you when she bites you". It was 0.25 s of curling toward his finger with her mouth wide; her
  // mouth was 76 to 103 px from his finger at the snap (she is 400 tall), and she was let go at that moment.)
  //   wind     seconds from its beginning to the SNAP, in three parts: `phases` [look, open]; what is left is the dart
  //   look     she turns to his hand: every joint between the part she is held by and her head turns `near` of its
  //            curl the way that brings her head to his finger (`curl` degrees is her hip's, her other joints by
  //            their own shares of it: makeStruggle), her trunk pulling `stiff` hard and the limb she hangs by as hard
  //            as it pulls her up; her mouth flat, then her teeth bared (`bared`, below)
  //   open     her mouth opens to bite over `gape` seconds (`open`, below: her upper and lower teeth) and stays so to
  //            the snap (he sees it coming); she rears: those joints go back by `rear` of their curl
  //   dart     her MOUTH takes over his hold: it goes from where it is onto his finger, slowly first and fastest at
  //            the end, her whole body pulled after her head (a strike); the joints curl all the way; her free hands
  //            go for his finger (pulling `reach` hard) and hold on to it, beside her mouth
  //   the snap her mouth is on his finger and shuts on it: her teeth (`shut`). The page is told (`bite`): its mark,
  //            which the viewer leaves there as she lets go.
  //   teeth    for so many seconds she hangs from his finger BY HER TEETH, limp, turning freely on them, and goes
  //            where the finger goes; her eyes are her own open eyes all the while
  //   then     she lets go: pushed away from the finger at `push` units a second, the page is told (`drop`), and she
  //            smirks for `grin` seconds as she falls. A finger lifted from the dart on lets her go the same way.
  //   mouth    where her mouth is on her head, as kaze.ragdoll.where('head', along, across) takes it: a share of its
  //            length from her neck, and units across it to her right (her.json's anchor `mouth`, as she stands)
  // strokes: so many strokes of her own drawn effects round the finger at the snap; 0, none, because they are drawn
  // in her picture and so fall away with her: the mark at the finger is the page's to draw (the `bite` event).
  // (round 12, second. Albert: "she should show her teeth and currently ... the fully open mouth, seems to get moved like
  // little bit down ... she almost smiles like a joker". Her `wide` drawing shown 2.2 times about its upper edge is gone
  // (`big`). Her mouth in her bite is now drawn for it, with her TEETH (tools/model/bite_mouth.py, avatar/mouths-bite.png):
  //   teethWay  which of the three ways her teeth are drawn: 0 A (flat teeth), 1 B (flat teeth and two small fangs),
  //             2 C (pointed teeth all along): ALBERT PICKED C (21 Nov: "when the teeth are just together, it looks amazing")
  //   openWay   her mouth open to bite is C's closed teeth with the two rows moved apart (his words: "it should look like
  //             the option C teeth were open and like away from each other"), one of three ways: 0 her jaw drops a
  //             little, 1 her jaw drops far, 2 that and her upper teeth go up as well
  //             ALBERT PICKED THE FIRST (0), 21 Nov, and of the sheet: "it feels like her mouth is going out of her face
  //             ... the bottom is kind of getting cut off". It was: at 1.5 times about a line 0.3 under its upper edge
  //             the open mouth's lowest ink lay 1.17 of her mouth's box under the box's upper edge (way 2: 1.35), and
  //             her own lowest approved mouth (her wide one) ends at 0.99: past that is her chin's line (her.js jawLine looks
  //             for it from 1.1 on), which is drawn over it. Now the line that stays is 0.7 under the upper edge: the
  //             open mouth ends at 0.97 (bared and shut at 0.71), inside her own wide mouth, and begins 0.35 over the
  //             box's upper edge (0.010 units: under her nose's place).
  //   (bared, open and shut are the SAME size now, 1.5 of the drawing, and grow about the same line: the teeth he sees
  //   closed are the teeth he sees open, and her upper row does not move as her jaw drops)
  //   bared     her teeth together as she turns to his finger: [times its drawing's size, rise]. rise: the share of
  //             the drawing's height under its upper edge that stays in place as it is shown larger (her.js): her
  //             mouth grows up and down from there, it does not slide down
  //   open      her mouth open to bite, at its largest; it opens to that over `gape` seconds
  //   shut      her teeth shut on his finger, from the snap until she lets go)
  // (round 12, third: HER GLITCH TAKES HER MOUTH TO HIS FINGER. Albert: "when she bites you, she needs to first teleport
  // to your cursor with her mouth ... so her mouth is on the place where you're holding her, and then she can bite you,
  // and that releases her". The dart is gone: from any hold her mouth could be far from his finger, and the dart's 0.16 s
  // could not always bring it there. Now `phases` are [look, torn, open]:
  //   look     as above: she turns to his hand, her teeth bared
  //   torn     her own glitch: her hologram torn where she is for so many seconds (FLOAT.teleport.glitch[0], as when she
  //            goes back to her post), then she is THERE: all of her moved and turned at once so that her mouth is on his
  //            finger and she hangs under it (`upright`: the share of the turn that hangs her straight under her mouth),
  //            her arrival torn as hers is (glitch[1], dying away); his hold has her by her mouth from then on
  //   open     her jaw drops a little (her teeth apart, `open`), her free hands to his finger beside her mouth
  //   the snap, teeth, then: as above (wind = look + torn + open). Never a bite that cannot reach: her mouth is put there.)
  bite: { never: 1.2, half: 4.0, wind: 0.74, phases: [0.3, 0.14, 0.3], upright: 1, gape: 0.12, near: 0.6, rear: 0.35, teethWay: 2, openWay: 0, bared: [1.5, 0.7], open: [1.5, 0.7], shut: [1.5, 0.7], teeth: 0.3, curl: 55, stiff: 20, reach: 8, push: 2.2, strokes: 0, grin: 0.55, mouth: [0.3045, 0.0242] },
  // Falling or flying, she is gone before any part of her reaches the stage's bottom edge:
  //   ahead   it is decided by where her lowest point will be this many seconds on (falling freely); once that is within
  //   margin  units of the bottom edge, her glitch begins, and
  //   out     seconds later (she falls on meanwhile) she is at her post, upright; sooner if she would be within half
  //           that margin in
  //   soon    seconds
  //   glitch  how torn her hologram is while she goes, and as she arrives (her.js S.glitch: 1 is what its own
  //           teleport shows, 0.85 its arrival, which dies away by itself)
  //   latest  after so many seconds in the air she goes, whatever she does
  //   apart   a share of the stage's WIDTH: after a bite she does not go back to a post nearer the finger than this
  //           (she goes to somewhere at least this far from it instead, by chance: `tries` places are tried)
  //   least   NEVER AT ONCE (21 Nov; Albert: "sometimes when I throw her ... she teleports too fast, and I can't even see
  //           her fly ... make sure that there are no like instant teleports"): her glitch does not begin before she has
  //           been in the air this long, counted from the moment she was let go. Let go low, level or downward, her
  //           lowest point was within `margin` of the bottom edge at once, and she was gone 0.13 to 0.35 s after his
  //           hand opened. Until then the stage's bottom edge is a floor for her bodies (the solver's own): she comes
  //           down on it, tumbles, and is taken from there. A throw that flies longer than this is as it was.
  //           0.32: with `out` she is seen for 0.445 s at least. Measured in the viewer (viewer_throw_check.js, twelve
  //           throws): before, a level throw or one downward was gone after 0.03 to 0.23 s; the throws he calls right,
  //           upward, flew 0.38 to 0.48 s (her stage is two of her heights tall: none flies much longer). So the least
  //           is their length: with 0.6, tried first, every throw of the twelve became the same 0.72 s.
  //   stick   ONTO THE WALLS AND THE CEILING (round 12, 21 Nov; host.surfaces. Albert: "when I throw her to the wall, she
  //           can teleport and stick to the wall with her feet"): thrown, each time she bounces off the top or a side, with
  //           this chance her glitch takes her ONTO that edge instead of back to her floor: it begins
  //   stuck   seconds after that bounce (and never before `least`: she is seen to strike it and come off), and she stands
  //           where she struck it (her.js stuck()). A later bounce off another edge is decided anew, so the edge she
  //           struck last is the one that counts. Not thrown (bitten, put down), or with no such bounce: her floor, as ever.
  //   back    THE PULL-BACK'S COOLDOWN (kaze-app-12, 2 Dec 2026; Albert: "she almost reaches the top, but then the gravity is still
  //           applied to the bottom of the screen, and she gets pulled back ... it should never happen twice in a row ... a cooldown
  //           of at least like five other times ... after the fifth throws, it should have the same chance of happening, as it does
  //           currently"). A throw that reaches another edge (a bounce off it) or comes `near` it (units of her: her nearest point,
  //           from farther than that as he let go) and still ends where he took her from is a pull-back. After one, the next `back`
  //           throws that reach or near another edge switch her gravity to it as they do (she lands on it); then all is as before.
  //           Only throws count (let go with speed), never a drop, a bite or a slow placing. 0: no cooldown (as until 2 Dec).
  teleport: { ahead: 0.15, margin: 0.1, out: 0.125, soon: 0.025, glitch: [1, 0.85], latest: 8, apart: 1 / 3, tries: 40, least: 0.32, stick: 0.6, stuck: 0.14,
    back: 5, near: 0.3 },
  // A press within `root` units of where her tail leaves her takes her by her hips (her tail is no body of its own).
  // While her bodies have her (round 11): her tail is turned back by her lean, `hang` of it (1: all, it hangs by the
  // picture's down; 0: as until 20 Nov, it stood out by her hips' turn), none at its root and all of it from `from`
  // (a share of its length) on, and it sags by `sag` (units a second each second, straight down the picture) on its
  // springs (RAG.tail): about 0.2 units at its tip.
  // (round: round 12, taken off a wall or the ceiling she is on her side or upside down in the very picture he takes her:
  // her tail, which stood by her own down, comes round to the picture's down over this many seconds, not in that one picture)
  // BY HER TAIL'S END (round 12, second. Albert: "I can't seem to be able to grab her by the end of her tail. So she
  // should definitely be grabbable by the end of her tail." Why it could not be: her tail is no body of hers, a press is
  // looked up among her thirteen bodies only (the solver's pick), and of her tail only its first `rings` rings, where it
  // leaves her, counted, as her hips.) A press on her tail past those rings (within the pointer's own reach and `thick`
  // of a ring's middle, `spade` more at its last ring: its arrowhead), and not ON a body of hers, takes her BY HER TAIL:
  // his finger has that ring, and her seat hangs from it by the length of tail between them. (Until round 12's third
  // part as on a cord, her tail DRAWN STRAIGHT from her seat to his finger and shorter when his finger came nearer.
  // Albert: "currently it's straight ... it's not bending at all ... it has more so physics of like a stick ... when you
  // grab her by the tail it has proper physics like a tail would have", and then: "the tail can stretch a little bit ...
  // on a cat, when you pull a tail on a cat, it should work in the same way".)
  // (Round 12, third part, T2: a chain of light links that only DECORATED her: a hidden cord from his finger to her seat
  // carried her, and the chain was laid beside it in a fixed curve of 100 degrees. Albert, after trying it: "the tail
  // physics when you grab her by the tail still don't feel natural ... it just doesn't feel like a tail still ... from the
  // physics perspective, it doesn't feel like it's a tail and that you're grabbing her by the tail". Measured (T3,
  // tools/float/tail_rope.mjs): its shape the same whatever she did (61 to 67 degrees hanging still and sliding), her
  // body hinged freely where it left her, and none of her weight in it.)
  // NOW HER TAIL IS A ROD THAT CARRIES HER (round 12, T3; makeRope; ragdoll-solver.js ropeHold): `links` links of her
  // tail's own length from her seat to his finger and on to its end, each a small weight (all of them `mass` of hers,
  // `taper`: thicker at its root), moved by her held gravity and the air (`air`, as her bodies). HER WEIGHT GOES THROUGH
  // IT: every rule of it (each link its length, each joint its bend, its root, the pinch) is put right at once, her body
  // taking its share, so his fingers hold her tail and her tail holds her. Each link gives `stretch` of its length under
  // her whole weight (a yank, a little more; it springs back). Its bending stiffness grows as the fourth power of its
  // thickness, which falls by `thin` from her seat to its end (sixteen times stiffer at her seat than at its end), and is
  // so much at her seat that under her weight it would bend from where it leaves her into the line of the pull over
  // `reach` of its length (sqrt(stiffness / pull)): stiff where it leaves her, supple toward his fingers. By itself (her
  // weight off it) it lies in an S of `curl` degrees in all (each half `curl` / 2: it leaves her seat and comes into his
  // fingers the same way): her weight pulls it straighter, a yank straighter still, slack it curls up. Its root, where it
  // leaves her, goes on from her spine (turned `side` of the way to where it leaves her as she stands) and is `stiff`
  // times as stiff as the tail just past it: her body and her tail's root turn each other, and her body swings on it.
  // His fingers hold the link under them pointing down, softly (`pinch` of her weight times her tail's length for each
  // radian). A swing of the tail against itself dies by `damp` (a share a second, against its neighbours); her body's
  // spin against her tail's root by `rootDamp` (a share a second: a tail's root is muscle, she does not ring on it); her
  // swing on it by `calm` (the share a second of her speed against his finger's, and of her spin): a swing or two.
  // WHAT IT IS BASED ON (sources and what each says: the note kaze-visuals-r12-tail3.md beside the round's briefs): a
  // cat's tail moved by muscles at its root through long tendons (Wada et al. 1994, J Vet Med Sci), stiffest and least
  // mobile at its root (Diez Diaz et al. 2025), carrying a body's weight as tension and bending in tails that hang a body
  // (prehensile-tailed monkeys: Organ et al.); a rod's stiffness as the fourth power of its thickness; game rigs that set
  // tails stiff at the root and loose at the tip by a curve along the chain (Unity's Dynamic Bone, VRChat's PhysBones);
  // XPBD's compliant rules (Macklin, Mueller, Chentanez 2016) solved all at once (Deul, Kugelstadt, Weiler, Bender 2018):
  // one after another, light links could not carry her (T2's own finding); animation's follow-through (a bend runs down
  // it from his fingers, the far end settles last).
  // HELD BY HER TAIL SHE IS FURIOUS (round 12, third. Albert: "she should not visibly like it ... she should be very angry
  // with you and she should kind of hiss on you kind of like a cat would"): `fury`, her angry face all the while (her teeth
  // bared, her brow angry, her own eyes), and her angry moves far more often than in another hold: every such hold, the
  // first `from` seconds after she is caught, the next `again` after each; HER HISS (makeStruggle ANGRY.hiss) and, with the
  // chance `bite`, from the second on, her bite (which lets her go).
  tail: { root: 0.07, rings: 9, hang: 1, from: 0.35, sag: 9, round: 0.3, thick: 0.014, spade: 0.04,
    links: 12, mass: 0.12, taper: 0.6, air: [1.0, 0.25], curl: 110, reach: 1.0, thin: 0.5, stiff: 1.5, side: 0.3, pinch: 0.1, stretch: 0.008, damp: 8, rootDamp: 25, feel: 0.05, calm: [4, 4],
    fury: { from: [1.2, 1.8], again: [1.3, 2.6], bite: 0.2, snarl: [1.25, 0.7] } },
  // Back at a post, `wait` seconds later, she says what she thinks of it: one of these gestures of hers, by chance
  // (null: nothing). Each is a made motion that today's her.json has.
  // (behaviour round, 26 Nov 2026: `cut`, after a mad hold (her.js MAD asks it by name): never happy; her middle finger, once or
  // twice, is one of her mad answers, after a throw as well. A gesture her file does not have is nothing: her.js)
  after: { wait: 0.5, bite: ['laugh_01', 'tease_shrug', 'tease_wag', null], throw: ['complain_01', 'tease_eyeroll', 'tease_wag', 'tease_shrug', 'tease_finger', null],
    placed: ['tease_eyeroll', 'tease_shrug', null, null], slip: [null],      // (slip, round 14: her high's drop off a wall: no gesture after it, her high giggles)
    cut: ['complain_01', 'tease_finger', 'tease_finger2', 'tease_wag'] },
  // Her face (her.js EYES and MOUTHS): held, her own open eyes all the while (`held`); caught, a round mouth for
  // `caught` seconds; then angry by her mouth (and brow, where her head draws it apart), flat in a rest and open in a
  // burst (changing `shout` times a second between open and wide); winding up, her mouth wide; falling after her bite, happy eyes and her teeth for FLOAT.bite.grin, then wide eyes and a
  // round mouth; thrown, wide eyes and an open mouth, shut eyes for `wince` seconds as she bounces; righting, half
  // shut eyes and a flat mouth.
  // held: her eyes' drawing all the while she is held (round 11: her own open eyes, never a drawing that squeezes,
  // narrows or slants them; her blink goes on); shout 0: her mouth stays open through a burst instead of changing.
  face: { caught: 0.4, shout: 7, wince: 0.22, held: 'open', fright: 0.6 },      // (fright: kaze-behaviour-11, seconds her eyes are wide as a flight begins)
};

// ---- how much she fights it: three levels (round 11, 20 Nov; the page's option `struggle`: 0, 1, 2) ----
// Albert, after trying the grab: "she should be angry, but she shouldn't be like a fish flapping around ... there should
// be some resistance, but not like this much flapping." And on 21 Nov, asked which of the three stays: "it should be the
// calmest". Round 12, second: the levels say how MUCH she wiggles and how OFTEN she gets angry (FLOAT.struggle and
// FLOAT.anger say what each number is):
//   0 wild: FLOAT's own. A wiggle, a fifth to six tenths of a second of hanging, the next; each larger than its size
//     (1.15 to 1.45) and quicker (0.75); every hold has an angry action, the first 1.2 to 3.5 s after she is caught, and
//     another 2.5 to 5 s after each (never the same twice running).
//   1 calmer: 1.2 to 2.4 s of hanging between wiggles of 0.9 to 1.1 of their size; six holds in ten have ONE angry
//     action, 2 to 8 s after she is caught.
//   2 calmest, HER BODIES' OWN LEVEL when nothing is asked (FLOAT.level): 1.6 to 3.2 s between wiggles of 0.75 to 0.95
//     of their size, a little slower (1.1); four holds in ten have ONE angry action, 2.5 to 9 s after she is caught.
export const STRUGGLES = [
  null,
  { struggle: { after: 0.6, rest: [1.2, 2.4], strength: [0.9, 1.1], pace: 1, soft: 0.8, zeta: 0.9,
    stiff: { thigh: 14, shin: 6, arm: 9, fore: 5, hand: 0.9, chest: 12, head: 4, hold: 45 } },
    anger: { share: 0.6, from: [2, 8], again: null }, face: { shout: 0 } },
  { struggle: { after: 1.0, rest: [1.6, 3.2], strength: [0.75, 0.95], pace: 1.1, soft: 0.8, zeta: 0.9,
    stiff: { thigh: 14, shin: 6, arm: 9, fore: 5, hand: 0.9, chest: 12, head: 4, hold: 45 } },
    anger: { share: 0.4, from: [2.5, 9], again: null }, face: { shout: 0 } },
];

// How long after she is caught the snap of a bite by chance came until round 12's second part (seconds). Her bodies no
// longer ask it: her bite is one of her angry actions now (FLOAT.anger). Kept for tools/float/float_fuzz.mjs's bites.
export function biteAfter(chance, F = FLOAT) {
  const wait = Math.max(1e-6, F.bite.half - F.bite.never - F.bite.wind);
  return F.bite.never + F.bite.wind - Math.log(1 - chance()) * wait / Math.LN2;
}
// How high her bodies' lowest point is (units over the stage's bottom edge: y 0) now, and will be `ahead` seconds on if
// she falls freely: every corner of every body's outline (D: buildBodies) with its own speed (S: the solver's bodies).
export function lowPoint(D, S, gravity, ahead) {
  const fall = gravity * ahead * ahead / 2;
  let now = Infinity, then = Infinity;
  for (let k = 0; k < S.length; k++) {
    const b = S[k], hull = D.bodies[k].hull, c = Math.cos(b.a), sn = Math.sin(b.a);
    for (let i = 0; i < hull.length; i += 2) {
      const rx = c * hull[i] - sn * hull[i + 1], y = b.y + sn * hull[i] + c * hull[i + 1];
      if (y < now) now = y;
      if (y + (b.vy + b.w * rx) * ahead - fall < then) then = y + (b.vy + b.w * rx) * ahead - fall;
    }
  }
  return [now, then];
}
// (round 12, UPDATE 30: her gravity, her.js GRAVITY.) How far her bodies' nearest point is from the edge her fall pulls
// her toward ('top', 'left' or 'right'; units) now, and will be `ahead` seconds on if she falls freely toward it: as
// lowPoint does for the bottom edge. world: { w, h }, the stage in her units.
export function edgePoint(D, S, gravity, ahead, edge, world) {
  const fall = gravity * ahead * ahead / 2;
  let now = Infinity, then = Infinity;
  for (let k = 0; k < S.length; k++) {
    const b = S[k], hull = D.bodies[k].hull, c = Math.cos(b.a), sn = Math.sin(b.a);
    for (let i = 0; i < hull.length; i += 2) {
      const rx = c * hull[i] - sn * hull[i + 1], ry = sn * hull[i] + c * hull[i + 1], vx = b.vx - b.w * ry, vy = b.vy + b.w * rx;
      const far = edge === 'top' ? world.h - b.y - ry : edge === 'left' ? b.x + rx : world.w - b.x - rx, away = edge === 'top' ? -vy : edge === 'left' ? vx : -vx;
      if (far < now) now = far;
      if (far + away * ahead - fall < then) then = far + away * ahead - fall;
    }
  }
  return [now, then];
}
// her.js's names of the places to stand, as the edges of the stage her bodies know (a pull toward her floor: the bottom)
const EDGE_OF = { floor: 'bottom', ceiling: 'top', left: 'left', right: 'right' };
const SURFACE_OF = { bottom: 'floor', top: 'ceiling', left: 'left', right: 'right' };      // (kaze-app-12: FLOAT.teleport.back)
// A chance that can be set back to its beginning (her.js has the same one for her life: makeRandom).
function makeChance(seed) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6D2B79F5) >>> 0; let x = a; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  next.seed = (s) => { a = s >>> 0; };
  return next;
}

// Her bodies: name, the bone it hangs on (its joint), the body it hangs from, its kind, its side (+1 her left, -1 her
// right, 0 neither), and the bone its length runs to (for its angle in a pose, and its shape).
const BODIES = [
  ['pelvis', 'Hips', null, 'pelvis', 0, 'Spine1'],
  ['chest', 'Spine1', 'pelvis', 'chest', 0, 'Neck'],
  ['head', 'Neck', 'chest', 'head', 0, 'HeadTop_End'],
  ['armL', 'LeftArm', 'chest', 'arm', 1, 'LeftForeArm'], ['foreL', 'LeftForeArm', 'armL', 'fore', 1, 'LeftHand'], ['handL', 'LeftHand', 'foreL', 'hand', 1, 'LeftHandMiddle4'],
  ['armR', 'RightArm', 'chest', 'arm', -1, 'RightForeArm'], ['foreR', 'RightForeArm', 'armR', 'fore', -1, 'RightHand'], ['handR', 'RightHand', 'foreR', 'hand', -1, 'RightHandMiddle4'],
  ['thighL', 'LeftUpLeg', 'pelvis', 'thigh', 1, 'LeftLeg'], ['shinL', 'LeftLeg', 'thighL', 'shin', 1, 'LeftFoot'],
  ['thighR', 'RightUpLeg', 'pelvis', 'thigh', -1, 'RightLeg'], ['shinR', 'RightLeg', 'thighR', 'shin', -1, 'RightFoot'],
];
// Bones that take only a share of their body's turn against the body it hangs from: her back bends over three bones
// and her neck takes half of her head's tilt, so that neither folds at one place.
const SHARED = { Spine: ['pelvis', 'chest', 1 / 3], Spine1: ['pelvis', 'chest', 2 / 3], Neck: ['chest', 'head', 0.5] };

// ---- small helpers ----
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
function qmul(a, ao, b, bo, out, oo) {                         // a followed, in a's own frame, by b
  const ax = a[ao], ay = a[ao + 1], az = a[ao + 2], aw = a[ao + 3], bx = b[bo], by = b[bo + 1], bz = b[bo + 2], bw = b[bo + 3];
  out[oo] = aw * bx + ax * bw + ay * bz - az * by; out[oo + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[oo + 2] = aw * bz + ax * by - ay * bx + az * bw; out[oo + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
function qturn(q, o, x, y, z, out) {                           // a direction turned by a rotation
  const qx = q[o], qy = q[o + 1], qz = q[o + 2], qw = q[o + 3];
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  out[0] = x + qw * tx + qy * tz - qz * ty; out[1] = y + qw * ty + qz * tx - qx * tz; out[2] = z + qw * tz + qx * ty - qy * tx;
  return out;
}
function slerp(a, ao, b, bo, u, out, o) {                      // a share u of the way from a to b, the short way round
  let bx = b[bo], by = b[bo + 1], bz = b[bo + 2], bw = b[bo + 3];
  let dot = a[ao] * bx + a[ao + 1] * by + a[ao + 2] * bz + a[ao + 3] * bw;
  if (dot < 0) { dot = -dot; bx = -bx; by = -by; bz = -bz; bw = -bw; }
  let ka = 1 - u, kb = u;
  if (dot < 0.9995) { const angle = Math.acos(dot), sin = Math.sin(angle); ka = Math.sin((1 - u) * angle) / sin; kb = Math.sin(u * angle) / sin; }
  const x = ka * a[ao] + kb * bx, y = ka * a[ao + 1] + kb * by, z = ka * a[ao + 2] + kb * bz, w = ka * a[ao + 3] + kb * bw, len = Math.hypot(x, y, z, w) || 1;
  out[o] = x / len; out[o + 1] = y / len; out[o + 2] = z / len; out[o + 3] = w / len;
}
// The outline of a cloud of points in the plane (the smallest outline without dents), counter-clockwise: [x, y, x, y ...]
function outline(points) {
  const list = [];
  for (let i = 0; i < points.length; i += 2) list.push([points[i], points[i + 1]]);
  list.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (items) => { const h = []; for (const p of items) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  let hull = half(list).concat(half(list.slice().reverse()));
  // (corners that hardly stand out are left off: a hull of six thousand points has a hundred of them, most of them on a curve)
  const area2 = (a, b, c) => Math.abs(cross(a, b, c));
  while (hull.length > 8) {
    let least = Infinity, at = -1;
    for (let i = 0; i < hull.length; i++) { const s = area2(hull[(i + hull.length - 1) % hull.length], hull[i], hull[(i + 1) % hull.length]); if (s < least) { least = s; at = i; } }
    if (least > 4e-6 && hull.length <= 40) break;
    hull.splice(at, 1);
  }
  return hull.flat();
}
// An outline's area, middle, and how hard it is to spin about that middle (for a weight of 1 a unit of area)
function massOf(hull) {
  let area = 0, cx = 0, cy = 0, second = 0;
  const n = hull.length / 2;
  for (let i = 0; i < n; i++) {
    const x0 = hull[i * 2], y0 = hull[i * 2 + 1], x1 = hull[((i + 1) % n) * 2], y1 = hull[((i + 1) % n) * 2 + 1], c = x0 * y1 - x1 * y0;
    area += c / 2; cx += (x0 + x1) * c / 6; cy += (y0 + y1) * c / 6;
    second += c * (x0 * x0 + x0 * x1 + x1 * x1 + y0 * y0 + y0 * y1 + y1 * y1) / 12;
  }
  cx /= area; cy /= area;
  return { area, cx, cy, spin: second - area * (cx * cx + cy * cy) };
}
// Rounds along a body's length that cover it in the picture (for keeping parts apart): [x, y, radius ...]
function rounds(points, ax, ay, bx, by, count) {
  let ux = bx - ax, uy = by - ay;
  const far = Math.hypot(ux, uy) || 1;
  ux /= far; uy /= far;
  let s0 = Infinity, s1 = -Infinity;
  for (let i = 0; i < points.length; i += 2) { const s = (points[i] - ax) * ux + (points[i + 1] - ay) * uy; if (s < s0) s0 = s; if (s > s1) s1 = s; }
  const out = [], slab = (s1 - s0) / count;
  for (let j = 0; j < count; j++) {
    const mid = s0 + slab * (j + 0.5);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < points.length; i += 2) {
      const s = (points[i] - ax) * ux + (points[i + 1] - ay) * uy;
      if (Math.abs(s - mid) > slab * 0.75) continue;
      const d = -(points[i] - ax) * uy + (points[i + 1] - ay) * ux;
      if (d < lo) lo = d; if (d > hi) hi = d;
    }
    if (hi < lo) continue;
    const r = (hi - lo) / 2, side = (hi + lo) / 2;
    const s = s1 - s0 < 2 * r ? (s0 + s1) / 2 : clamp(mid, s0 + r, s1 - r);      // (a round does not stick out past the body's ends)
    const x = ax + ux * s - uy * side, y = ay + uy * s + ux * side;
    if (out.length && Math.hypot(x - out[out.length - 3], y - out[out.length - 2]) < 0.25 * r) { out[out.length - 1] = Math.max(out[out.length - 1], r); continue; }
    out.push(x, y, r);
  }
  return out;
}

// ---- her bodies, worked out once from how she stands ----
// bones: [{ name, parent }] (parents first); refQ, refT: the pose she stands in, bone by bone in its parent's frame;
// points: her skin in that pose (x, y, z a point); joints, weights: which bones each point follows.
// Returns what the solver needs, as plain numbers (describe() hands it to a test outside the page).
export function buildBodies({ bones, refQ, refT, points, joints, weights }, P = RAG) {
  const n = bones.length, index = Object.fromEntries(bones.map((b, i) => [b.name.replace('mixamorig:', ''), i]));
  const WQ = new Float32Array(n * 4), WP = new Float32Array(n * 3), v = [0, 0, 0];
  for (let i = 0; i < n; i++) {                                 // where every bone is as she stands
    const p = bones[i].parent;
    if (p < 0) { WQ.set(refQ.subarray(i * 4, i * 4 + 4), i * 4); WP.set(refT.subarray(i * 3, i * 3 + 3), i * 3); continue; }
    qmul(WQ, p * 4, refQ, i * 4, WQ, i * 4);
    qturn(WQ, p * 4, refT[i * 3], refT[i * 3 + 1], refT[i * 3 + 2], v);
    WP[i * 3] = WP[p * 3] + v[0]; WP[i * 3 + 1] = WP[p * 3 + 1] + v[1]; WP[i * 3 + 2] = WP[p * 3 + 2] + v[2];
  }
  const names = BODIES.map((b) => b[0]);
  const driver = BODIES.map((b) => index[b[1]]);
  const bodyOfBone = new Int8Array(n).fill(-1);
  for (let i = 0; i < n; i++) {                                 // a bone belongs to the body of the nearest bone above it that carries one
    let j = i;
    while (j >= 0 && !driver.includes(j)) j = bones[j].parent;
    bodyOfBone[i] = j < 0 ? 0 : driver.indexOf(j);
  }
  // her skin's points, body by body (a point goes with the bone it follows most), in the picture's plane
  const cloud = names.map(() => []);
  for (let p = 0, count = points.length / 3; p < count; p++) {
    let best = 0, most = -1;
    for (let k = 0; k < 4; k++) if (weights[p * 4 + k] > most) { most = weights[p * 4 + k]; best = joints[p * 4 + k]; }
    cloud[bodyOfBone[best]].push(points[p * 3], points[p * 3 + 1]);
  }
  const bodies = BODIES.map(([name, bone, parent, kind, side, tipBone], k) => {
    const at = driver[k], tip = index[tipBone];
    const ax = WP[at * 3], ay = WP[at * 3 + 1], bx = WP[tip * 3], by = WP[tip * 3 + 1];
    // (her head is as wide as it is tall: two rounds; a limb gets three along its length, her hand and trunk two)
    const cover = rounds(cloud[k], ax, ay, bx, by, kind === 'head' || kind === 'hand' || kind === 'pelvis' || kind === 'chest' ? 2 : 3);
    // (her head meets the floor as its rounds, not as its own outline: between her two horns that outline is a flat
    // edge, and she stood on it upside down for a second and more like a post. As rounds she rolls off her head.)
    const rim = [];
    if (kind === 'head') for (let i = 0; i < cover.length; i += 3) for (let s = 0; s < 18; s++) rim.push(cover[i] + cover[i + 2] * Math.cos(s * Math.PI / 9), cover[i + 1] + cover[i + 2] * Math.sin(s * Math.PI / 9));
    const hull = outline(rim.length ? rim : cloud[k]), m = massOf(hull);
    const local = (list, step) => { const out = []; for (let i = 0; i < list.length; i += step) { out.push(list[i] - m.cx, list[i + 1] - m.cy); if (step === 3) out.push(list[i + 2]); } return out; };
    const mass = m.area * P.weight[kind];
    return { name, kind, side, parent: parent ? names.indexOf(parent) : -1, bone: at, tip,
      mass, spin: m.spin * P.weight[kind], home: [m.cx, m.cy],            // (home: where its middle is as she stands)
      joint: [ax - m.cx, ay - m.cy],                                      // its joint, from its own middle
      along: Math.atan2(by - ay, bx - ax), length: Math.hypot(bx - ax, by - ay),
      hull: local(hull, 2), rounds: local(cover, 3) };
  });
  const total = bodies.reduce((sum, b) => sum + b.mass, 0);
  for (const b of bodies) { b.mass /= total; b.spin /= total; }           // (she weighs 1 in all)
  for (const b of bodies) if (b.parent >= 0) { const p = bodies[b.parent]; b.onParent = [b.home[0] + b.joint[0] - p.home[0], b.home[1] + b.joint[1] - p.home[1]]; }
  // which rounds of which bodies are kept apart, and how near they may come: never nearer than they are as she
  // stands (her hands hang beside her thighs, her hair lies on her shoulders: that is her, not a collision)
  const pairs = [];
  const related = (a, b) => bodies[a].parent === b || bodies[b].parent === a;
  for (let a = 0; a < bodies.length; a++) for (let b = a + 1; b < bodies.length; b++) {
    if (related(a, b)) continue;
    const ka = bodies[a].kind, kb = bodies[b].kind;
    if (!P.apart.some(([x, y]) => (x === ka && y === kb) || (x === kb && y === ka))) continue;
    // (a hand against its own forearm's thigh side and the like are all in the list by kind; an arm's parts against
    // each other are left alone: an elbow may fold)
    const A = bodies[a], B = bodies[b];
    for (let i = 0; i < A.rounds.length; i += 3) for (let j = 0; j < B.rounds.length; j += 3) {
      const d = Math.hypot(A.home[0] + A.rounds[i] - B.home[0] - B.rounds[j], A.home[1] + A.rounds[i + 1] - B.home[1] - B.rounds[j + 1]);
      pairs.push([a, i, b, j, Math.min(A.rounds[i + 2] + B.rounds[j + 2], d * 0.97)]);
    }
  }
  // every bone: the body whose turn it takes, and (for a shared bone) the body it shares the turn with and its share
  const drive = [];
  for (let i = 0; i < n; i++) {
    const short = bones[i].name.replace('mixamorig:', ''), sh = SHARED[short];
    drive.push(sh ? [names.indexOf(sh[1]), names.indexOf(sh[0]), sh[2]] : [bodyOfBone[i], -1, 1]);
  }
  return { bodies, pairs, drive, hips: [WP[driver[0] * 3], WP[driver[0] * 3 + 1], WP[driver[0] * 3 + 2]], WQ: Array.from(WQ), WP: Array.from(WP) };
}

// ---- her resistance and her bite (the floating Kaze): what her joints pull toward while she is held ----
// (Round 12, 21 Nov, remade. Albert: "the current animations when you hold her and she tries to resist don't look quite
// good ... try making better ones, give it more effort". Until then a burst was sines on her joints' targets: a kick, a
// flail, a shove, a wriggle, a tug, all at once; measured, a wrist turned round 13 times in a one-second burst at the
// calmest level. Now she does ONE MADE MOVE at a time, each with a beginning, a middle and an end, each aware of where
// she is held and where his hand is; between two she hangs by her weight and glares. Round 12, second: those seven
// moves are gone again: her wiggle, and her angry actions, below. FLOAT.struggle and FLOAT.anger say which.)
// D: her bodies (buildBodies); P: the numbers her solver is made with; F: FLOAT. Returns
//   begin(t, body)                       she is caught by that body at the moment t
//   set(t, solver, grip, wind, chance)   writes solver.state.aim, .pull and .drag for the moment t. grip: the place she
//                                        is held at (stage units: his finger); wind: true while her bite is under way
//                                        (from its beginning to the moment she lets go); chance: () -> 0..1
//   burst                                how much of a move she is in just now (0 .. its strength), for her face and checks
//   move                                 what she is doing: null (she hangs), a move's name, or 'bite:look' | 'bite:open' |
//                                        'bite:dart' | 'bite:teeth'
//   mouth                                the mouth that goes with it (her.js MOUTHS), or null: her face's own choice
//   use(numbers)                         other numbers from now on (another level of STRUGGLES, taken while she lives): a
//                                        move under way is finished as it began, the rest after it is the new level's
export function makeStruggle(D, P, F = FLOAT) {
  const N = D.bodies.length, B = D.bodies, HEAD = B.findIndex((d) => d.kind === 'head'), CHEST = B.findIndex((d) => d.kind === 'chest');
  let G = F.struggle;
  // the limb a body belongs to (its upper arm or thigh), -1 for her trunk and head
  const limb = B.map((d, k) => { let j = k; while (j >= 0 && B[j].kind !== 'arm' && B[j].kind !== 'thigh') j = B[j].parent; return j; });
  const arms = B.map((d, k) => (d.kind === 'arm' ? k : -1)).filter((k) => k >= 0), legs = B.map((d, k) => (d.kind === 'thigh' ? k : -1)).filter((k) => k >= 0);
  const child = (k) => B.findIndex((d) => d.parent === k && limb[B.indexOf(d)] === limb[k]);      // the next part down a limb
  const under = (k, j) => { for (let i = j; i >= 0; i = B[i].parent) if (i === k) return true; return false; };      // is body j on body k or further out?
  // what hangs on each joint and what it hangs from, as weights about the joint as she stands (for a driven joint's brake)
  const about = B.map((d, k) => {
    const jx = d.home[0] + d.joint[0], jy = d.home[1] + d.joint[1];
    let out = 0, rest = 0;
    B.forEach((e, j) => { const w = e.spin + e.mass * ((e.home[0] - jx) ** 2 + (e.home[1] - jy) ** 2); if (under(k, j)) out += w; else rest += w; });
    return [out, rest];
  });
  const between = (pair, chance) => pair[0] + chance() * (pair[1] - pair[0]);
  const p = [0, 0], q = [0, 0];
  const st = { held: -1, body: -1, type: 'trunk', next: 0, M: null, A: null, env: 0, path: [], name: null, mouth: null, big: 1, biteAt: null, bite: null, bend: {}, hits: [] };
  let aim = null, pull = null, drag = null, S = null, sol = null, tense = 1;
  // (how: 'tail' if his finger has her by her tail's end: her hips are the body, and nothing of her can reach his finger)
  function begin(t, body, how = null) {
    st.body = body; st.held = limb[body]; st.next = t + G.after; st.M = null; st.A = null; st.env = 0; st.name = null; st.mouth = null; st.big = 1; st.biteAt = null; st.bite = null; st.bend = {}; st.hits.length = 0;
    st.type = how || (st.held >= 0 ? (B[st.held].kind === 'arm' ? 'arm' : 'leg') : body === HEAD ? 'head' : 'trunk');
    // the joints between the body she is held by and her head: [the joint's body, +1 if her head is on that body's
    // side of the joint, -1 if it is on the side of what that body hangs from]
    const up = [], down = [];
    for (let k = body; k >= 0; k = B[k].parent) up.push(k);
    for (let k = HEAD; k >= 0; k = B[k].parent) down.push(k);
    const join = up.find((k) => down.includes(k));
    st.path = [];
    for (const k of up) { if (k === join) break; st.path.push([k, -1]); }
    for (const k of down) { if (k === join) break; st.path.push([k, 1]); }
  }
  // ---- what a move is made of ----
  // a joint driven toward a turn (radians from how she stands, as her solver has it), `stiff` hard for each radian off
  // (her weight is 1), a share w of the way from hanging limp; braked to match, so that it goes there and stays
  function drive(k, to, stiff, w) {
    if (w <= 0) return;
    const [least, most] = sol.limits[k], base = pull[k], tone = P.joints[B[k].kind].tone * tense, side = under(k, st.body) ? about[k][1] : about[k][0];
    aim[k] = clamp(to, least, most);
    pull[k] = base + w * (stiff / tone - base);
    drag[k] = w * 2 * G.zeta * Math.sqrt(stiff * side);
  }
  const out = (k, degrees) => degrees * DEG * (B[k].side < 0 ? -1 : 1);      // (+ is out and up on her left and on her right alike)
  // which way round joint k her head has to go to come to a place (+ is counter-clockwise), from how she is just now
  function wayTo(k, x, y, from = HEAD) {
    const head = S[from];
    sol.at(S[k], B[k].joint[0], B[k].joint[1], p);
    return Math.sign((head.x - p[0]) * (y - head.y) - (head.y - p[1]) * (x - head.x)) || 1;
  }
  // An arm reaches for a place on the stage: her shoulder and her elbow turn so that her palm comes to it (or, too far,
  // points at it at full stretch), her elbow bent the way its limits take best and away from her trunk.
  function reach(arm, x, y, stiff, w, turn = 0.25) {
    if (w <= 0) return;
    const fore = child(arm), hand = child(fore), a = B[arm], f = B[fore], h = B[hand], L1 = a.length, L2 = f.length + 0.45 * h.length;
    const [l1, m1] = sol.limits[arm], [l2, m2] = sol.limits[fore], was = st.bend[arm];
    sol.at(S[arm], a.joint[0], a.joint[1], p);
    const far = clamp(Math.hypot(x - p[0], y - p[1]), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3), dir = Math.atan2(y - p[1], x - p[0]);
    const bend = Math.acos(clamp((L1 * L1 + far * far - L2 * L2) / (2 * L1 * far), -1, 1));
    // (each way her elbow can bend: her shoulder turned as far toward it as its limits let it, then her forearm turned
    // from where that puts her elbow toward the place, as far as ITS limits let it; and how far her palm then is from it)
    let best = null, other = null;
    for (const s of [1, -1]) {
      const a1 = clamp(wrap(dir + s * bend - a.along - S[a.parent].a), l1, m1), t1 = a1 + a.along + S[a.parent].a, ex = p[0] + L1 * Math.cos(t1), ey = p[1] + L1 * Math.sin(t1);
      const a2 = clamp(wrap(Math.atan2(y - ey, x - ex) - f.along - (t1 - a.along)), l2, m2), t2 = a2 + f.along + (t1 - a.along);
      const now = { s, a1, a2, miss: Math.hypot(ex + L2 * Math.cos(t2) - x, ey + L2 * Math.sin(t2) - y), outward: Math.hypot(ex - S[CHEST].x, ey - S[CHEST].y) };
      if (!best || now.miss < best.miss - 0.01 || (Math.abs(now.miss - best.miss) <= 0.01 && now.outward > best.outward)) { other = best; best = now; } else other = now;
    }
    // (the way her elbow bends is kept for as long as she reaches: chosen anew every slice, it changed sides from one
    // slice to the next where the two ways were as good, and her arm shook between them; it changes only when the other
    // way brings her palm clearly nearer. And her shoulder's and her elbow's turns go a quarter of the way to where
    // they are sent with every slice: a place right by her shoulder is in a new direction with every small move of hers)
    if (was && was.s !== best.s && other && other.miss < best.miss + 0.05) best = other;
    if (was) { best.a1 = was.a1 + turn * (best.a1 - was.a1); best.a2 = was.a2 + turn * (best.a2 - was.a2); }      // (turn: an angry action's arm goes half of the way a slice)
    st.bend[arm] = { s: best.s, a1: best.a1, a2: best.a2 };
    drive(arm, best.a1, stiff, w); drive(fore, best.a2, stiff * 0.6, w); drive(hand, 0, G.stiff.hand, w);
  }
  // a channel of a move at the moment u (seconds into it, at the move's own pace): keys [[seconds, value] ...], eased between
  function at(keys, u) {
    if (u <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (u < keys[i][0]) return keys[i - 1][1] + (keys[i][1] - keys[i - 1][1]) * ease((u - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]));
    return keys[keys.length - 1][1];
  }
  // ---- her wiggle (round 12, second; FLOAT.struggle says it in words) ----
  // Albert, 21 Nov, of the seven made moves of that morning (nip, tug, kick, brace, wriggle, curl, glare): "you created
  // like a super specific animations when she puts the hands ... on her waist or to the sky ... or she bends them in this
  // weird way ... She should more so just, you know, try to wiggle a little bit." All seven are gone. What is left is ONE
  // small thing, never twice the same: a squirm of a few beats that dies away. Her trunk bends one way and the other, her
  // head against it, her free legs pedal a little, her free arms give at the elbow; every joint is sent only a few
  // degrees from where it HANGS as the squirm begins (M.hang), softly (`soft` of a move's stiffness), so her weight and
  // her bodies make the rest of it: no part of her is sent to a place, there is no pose.
  // u: seconds into it at its own pace; s: its strength.
  function wiggle(M, u, s) {
    const total = M.beats * M.beat + 0.35, w = at([[0, 0], [0.18, 1], [total - 0.35, 1], [total, 0]], u);
    const osc = Math.sin(Math.PI * u / M.beat) * (1 - 0.45 * u / total) * M.lead * s, soft = G.soft ?? 0.6;
    const one = Math.max(0, osc), other = Math.max(0, -osc);
    drive(CHEST, M.hang[CHEST] + 15 * osc * M.trunk * DEG, G.stiff.chest * soft, w);
    if (st.type !== 'head') drive(HEAD, M.hang[HEAD] - 8 * osc * M.trunk * DEG, G.stiff.head * soft, w);
    for (const leg of legs) if (leg !== st.held) {
      const mine = B[leg].side > 0 ? one : other, theirs = B[leg].side > 0 ? other : one, shin = child(leg);
      drive(leg, M.hang[leg] + out(leg, 20 * mine * M.legs), G.stiff.thigh * soft, w); drive(shin, M.hang[shin] + out(leg, -38 * theirs * M.legs), G.stiff.shin * soft, w);
    }
    for (const arm of arms) if (arm !== st.held) {
      const mine = B[arm].side > 0 ? other : one, fore = child(arm);
      drive(arm, M.hang[arm] + out(arm, 13 * mine * M.arms), G.stiff.arm * soft, w); drive(fore, M.hang[fore] + out(arm, -30 * mine * M.arms), G.stiff.fore * soft, w);
    }
    return w;
  }
  // the next wiggle: how many beats, how long a beat, which way first, how much of it is her trunk's, her legs', her arms'
  function choose(t, grip, chance) {
    const M = { name: 'wiggle', t0: st.next, pace: G.pace, strength: between(G.strength, chance), lead: chance() < 0.5 ? 1 : -1,
      beats: 2 + Math.floor(chance() * 3), beat: 0.3 + 0.14 * chance(), trunk: 0.6 + 0.6 * chance(), legs: 0.5 + 0.8 * chance(), arms: 0.3 + 0.9 * chance(),
      hang: Array.from(S, (s, k) => (k ? s.a - S[B[k].parent].a : 0)) };      // (hang: how each joint is turned as it begins)
    M.end = M.t0 + (M.beats * M.beat + 0.35) * M.pace;
    return M;
  }
  // ---- when she gets ANGRY (round 12, second; FLOAT.anger says when and how often) ----
  // Albert: "She should more so sometimes get a little bit angry or like try to slap you ... what a girl would do in this
  // scenario when she was grabbed by someone large you know the typical biting scratching ... but it shouldn't be like
  // overdone where she would do it like on repeat every time you grab her." Four short actions, each AIMED AT HIS FINGER
  // (grip: where it is on the stage just now, followed slice by slice), each ending back in her hanging:
  //   slap     held by her trunk or her head (0.8 s). The hand on his finger's side goes out and up (0.26 s: the wind-up,
  //            what makes it read), swings in onto his finger (0.1 s: the slap, a mark there), and falls.
  //   scratch  held by her trunk or her head (1.0 s). A flurry: three quick swipes at his finger, one hand, the other,
  //            the first again (0.26 s each: a small wind-up, the swipe, a mark of three lines), and her arms fall.
  //   push     held by her trunk or her head (0.75 s): both hands thrust onto his finger at once and she shoves: her
  //            trunk leans off it, her head back, her legs kick back (0.2 s); her arms fall. Held by a leg (0.95 s): her
  //            free leg folds up and stamps at his finger.
  // No hand is ever left anywhere: each is at his finger for a tenth or two of a second and then let go to hang. (Tried
  // first on 21 Nov and dropped: a scratch that raked one hand to and fro at his finger for 0.6 s, a push with her arms
  // spread before and after it. Held by her hips his finger is on her hips: the first was a hand on her waist, the
  // second a T, the very poses he had asked to have removed.) While it swings in, the hand may lie on her own body in
  // the picture (`loose`: his finger is ON her), which nothing of her may otherwise (RAG.apart).
  //   bite     any hold: FLOAT.bite (her bodies' own: makeRagdoll begins it; it lets her go).
  // Held by an arm, or by her tail's end, only her bite can reach his finger: her free hand cannot come to a finger that
  // holds her other hand (her shoulder goes no higher than level, and her own head is between them: tried on the
  // morning of 21 Nov, the arm stood out sideways), and nothing of her comes to her tail's end.
  // Each: can (held by what), seconds, play(A, u, grip): u seconds into it.
  const loose = new Set();                                      // (the parts that may lie on her own body in this slice: solver.state.loose)
  const palm = (arm, into) => { const hand = child(child(arm)), h = B[hand], c = Math.cos(h.along), sn = Math.sin(h.along); return sol.at(S[hand], h.joint[0] + c * h.length * 0.45, h.joint[1] + sn * h.length * 0.45, into); };
  const foot = (leg, into) => { const shin = child(leg), h = B[shin], c = Math.cos(h.along), sn = Math.sin(h.along); return sol.at(S[shin], h.joint[0] + c * h.length * 1.02, h.joint[1] + sn * h.length * 1.02, into); };
  // (a mark where she struck: told once, as the slice it happened in ends. near: only if what struck is this near his finger)
  function strike(A, n, kind, grip, from, near) {
    if (A.struck >= n) return;
    A.struck = n;
    const far = Math.hypot(from[0] - grip[0], from[1] - grip[1]);
    if (far <= near) st.hits.push({ kind, x: (grip[0] + from[0]) / 2, y: (grip[1] + from[1]) / 2, far, way: Math.atan2(grip[1] - from[1], grip[0] - from[0]), n });
  }
  const QUICK = 3;                                              // (an angry action's arm pulls this many times as hard as a wiggle's: it is fast)
  // one swipe of an arm at his finger, v seconds into it: out and up (the wind-up), in onto his finger, let go. Returns
  // true from the moment it should have struck.
  function swipe(arm, v, grip, wind, size) {
    const fore = child(arm), up = at([[0, 0], [0.5 * wind, 1], [wind, 1], [wind + 0.04, 0]], v), swing = at([[wind, 0], [wind + 0.04, 1], [wind + 0.16, 1], [wind + 0.24, 0]], v);
    drive(arm, out(arm, 62 * size), G.stiff.arm * QUICK, up); drive(fore, out(arm, 58 * size), G.stiff.fore * QUICK, up);
    reach(arm, grip[0], grip[1], G.stiff.arm * QUICK, swing, 0.5);
    if (swing > 0) { loose.add(child(fore)); loose.add(fore); }
    return v >= wind + 0.1;
  }
  const ANGRY = {
    slap: { can: ['trunk', 'head'], seconds: 0.8,
      play(A, u, grip) {
        const arm = A.arm;
        if (swipe(arm, u, grip, 0.26, 1)) strike(A, 1, 'slap', grip, palm(arm, q), 0.16);
        // (her trunk goes with it: away as her hand goes up, into it as it comes down)
        drive(CHEST, A.hang[CHEST] - B[arm].side * 5 * at([[0, 0], [0.24, 1], [0.36, -1], [0.7, 0]], u) * DEG, G.stiff.chest, at([[0, 0], [0.1, 1], [0.5, 1], [0.8, 0]], u));
        st.mouth = u < 0.3 ? 'clench' : u < 0.6 ? 'open' : null;
      } },
    scratch: { can: ['trunk', 'head'], seconds: 1.0,
      play(A, u, grip) {
        const other = arms.find((k) => k !== A.arm);
        [A.arm, other, A.arm].forEach((arm, i) => { const v = u - 0.26 * i; if (v >= 0 && v < 0.4 && swipe(arm, v, grip, 0.1, 0.62)) strike(A, i + 1, 'scratch', grip, palm(arm, q), 0.16); });
        st.mouth = u < 0.85 ? 'clench' : null;
      } },
    push: { can: ['trunk', 'head', 'leg'], seconds: 0.75,
      play(A, u, grip) {
        if (st.type === 'leg') {                                  // her free foot stamps at his finger
          const leg = A.leg, shin = child(leg), w = at([[0, 0], [0.12, 1], [0.5, 1], [0.75, 0]], u), fold = at([[0, 0], [0.28, 1], [0.38, 0], [0.75, 0]], u);
          drive(leg, A.hang[leg] + out(leg, 34 * fold), G.stiff.thigh * 2, w); drive(shin, A.hang[shin] + out(leg, -95 * fold), G.stiff.shin * 2.5, w);
          if (u >= 0.4) strike(A, 1, 'push', grip, foot(leg, q), 0.16);
          st.mouth = u > 0.25 && u < 0.6 ? 'open' : null;
          return;
        }
        const w = at([[0, 0], [0.1, 1], [0.45, 1], [0.75, 0]], u), shove = at([[0.2, 0], [0.28, 1], [0.42, 1], [0.7, 0]], u);
        const away = Math.atan2(S[CHEST].y - grip[1], S[CHEST].x - grip[0]) + Math.PI / 2;
        // (both hands at once, each on its own side of his finger, straight from where they hang: no wind-up, her arms spread
        // before it were a T)
        for (const arm of arms) {
          const fore = child(arm), on = at([[0.08, 0], [0.16, 1], [0.42, 1], [0.5, 0]], u), o = -B[arm].side * 0.03;
          reach(arm, grip[0] + o * Math.cos(away), grip[1] + o * Math.sin(away), G.stiff.arm * QUICK, on, 0.5);
          if (on > 0) { loose.add(child(fore)); loose.add(fore); }
        }
        // (she shoves: her trunk leans off it, her head back, her legs kick back under her)
        drive(CHEST, A.hang[CHEST] + A.lead * 12 * shove * DEG, G.stiff.chest, w);
        if (st.type !== 'head') drive(HEAD, A.hang[HEAD] - A.lead * 8 * shove * DEG, G.stiff.head, w);
        for (const leg of legs) { const shin = child(leg); drive(leg, A.hang[leg] + out(leg, 7 * shove), G.stiff.thigh, w); drive(shin, A.hang[shin] + out(leg, -16 * shove), G.stiff.shin, w); }      // (little: at 18 and 30 her legs spread into a squat)
        if (u >= 0.22) strike(A, 1, 'push', grip, palm(arms[0], q), 0.2);
        st.mouth = u < 0.16 ? 'clench' : u < 0.55 ? 'open' : null;
      } },
    // (round 12, third, held by her tail's end: her HISS, as a cat's. She curls up toward his hand as far as her trunk
    // and her neck go, her claws out (her arms flung out, her elbows bent), her teeth bared; at 0.2 s her mouth opens on
    // them toward him and stays open 0.55 s (the page is told `hiss` then, and a few strokes of her own drawn effects
    // puff from her mouth toward his finger); then it shuts to her snarl and she falls back to hanging. 1.1 s.)
    hiss: { can: ['tail'], seconds: 1.1,
      play(A, u, grip) {
        if (!A.way) { A.way = new Float64Array(N); for (const [k] of st.path) A.way[k] = wayTo(k, grip[0], grip[1]); }
        const c = at([[0, 0], [0.2, 1], [0.8, 1], [1.1, 0]], u);
        for (const [k, side] of st.path) { const kind = B[k].kind, size = (kind === 'chest' ? 20 : kind === 'head' ? 18 : 10); drive(k, A.hang[k] + side * A.way[k] * size * c * DEG, kind === 'head' ? G.stiff.head * QUICK : G.stiff.chest * 2, c); }
        for (const arm of arms) { const fore = child(arm); drive(arm, A.hang[arm] + out(arm, 40 * c), G.stiff.arm * 2, c); drive(fore, A.hang[fore] + out(arm, -55 * c), G.stiff.fore * 2, c); }
        const open = u >= 0.2 && u < 0.75;
        st.mouth = open ? 'bite' : 'clench';
        st.big = open ? [1 + (F.bite.open[0] - 1) * ease(clamp((u - 0.2) / F.bite.gape, 0, 1)), F.bite.open[1]] : F.bite.bared;
        if (open && !A.struck) {
          A.struck = 1;
          const head = S[HEAD], d = B[HEAD], m = F.bite.mouth || [0.3, 0], cs = Math.cos(d.along), sn = Math.sin(d.along);
          sol.at(head, d.joint[0] + cs * d.length * m[0] - sn * m[1], d.joint[1] + sn * d.length * m[0] + cs * m[1], q);
          st.hits.push({ kind: 'hiss', x: q[0], y: q[1], far: Math.hypot(grip[0] - q[0], grip[1] - q[1]), way: Math.atan2(grip[1] - q[1], grip[0] - q[0]), n: 1 });
        }
      } },
    bite: { can: ['arm', 'trunk', 'head', 'leg', 'tail'], seconds: 0 },
  };
  // An angry action begins now (makeRagdoll's slice says when and which): a wiggle under way is cut short.
  function act(name, t, solver, grip, chance) {
    sol = solver; S = solver.S;
    const A = { name, t0: t, struck: 0, lead: chance() < 0.5 ? 1 : -1, hang: Array.from(S, (s, k) => (k ? s.a - S[B[k].parent].a : 0)) };
    // (the hand on his finger's side of her chest, by chance if it is over her middle; the leg he does not hold)
    const c = S[CHEST], side = Math.cos(c.a) * (grip[0] - c.x) + Math.sin(c.a) * (grip[1] - c.y);
    A.arm = arms.find((k) => (B[k].side > 0) === (Math.abs(side) > 0.025 ? side > 0 : A.lead > 0));
    A.leg = legs.find((k) => k !== st.held);
    st.A = A; st.M = null; st.bend = {};
  }
  // ---- her bite: FLOAT.bite says its moments ----
  function bite(t, grip) {
    const b = F.bite, [look, torn] = b.phases, wind = b.wind, there = look + torn;
    if (st.biteAt === null) {
      st.biteAt = t; st.bend = {};
      st.bite = { hang: Array.from(S, (s, k) => (k ? s.a - S[B[k].parent].a : 0)), way: new Float64Array(N) };
      for (let k = 1; k < N; k++) st.bite.way[k] = wayTo(k, grip[0], grip[1]);
    }
    const u = t - st.biteAt, T = st.bite;
    st.M = null; st.env = 0;
    if (u >= wind) {                                            // her teeth are in it: she hangs by them, limp, her hands still on his finger
      st.name = 'bite:teeth'; st.mouth = 'clench'; st.big = b.shut;
      for (const arm of arms) reach(arm, grip[0], grip[1], b.reach, 1);
      return;
    }
    // (round 12, third: look, then her glitch takes her mouth to his finger (makeRagdoll leap), then her mouth opens on it)
    st.name = u < look ? 'bite:look' : u < there ? 'bite:glitch' : 'bite:open';
    // (as she looks at his hand she curls toward it, `near` of the way: `curl` is what her hip's joint turns; her elbow
    // 1.45 of it, her knee 1.25, her shoulder 0.73, her chest and her head a third. Once her glitch has put her mouth on
    // his finger she hangs from it: nothing more is curled)
    if (u < there) {
      const c = at([[0, 0], [look, b.near]], u);
      for (const [k, side] of st.path) {
        const kind = B[k].kind, size = (kind === 'fore' ? 1.45 : kind === 'arm' ? 0.73 : kind === 'shin' ? 1.25 : kind === 'thigh' ? 1 : kind === 'chest' ? 0.33 : kind === 'head' ? 0.3 : 0.2) * b.curl;
        drive(k, T.hang[k] + side * T.way[k] * size * c * DEG, limb[k] >= 0 ? G.stiff.hold : b.stiff, 1);
      }
    }
    // (her free hands go for his finger and hold on to it once her mouth is there: beside her face)
    const w = at([[there, 0], [wind, 1]], u);
    for (const arm of arms) if (arm !== st.held || u >= there) reach(arm, grip[0], grip[1], b.reach, w);
    // (her mouth: flat as she turns to it; her teeth together (bared) as she looks and as her glitch takes her; then it
    // OPENS on his finger: her upper and lower teeth apart, from its drawing's size to `open` of it over `gape` seconds)
    const gape = clamp((u - there) / b.gape, 0, 1);
    st.mouth = u < 0.6 * look ? 'flat' : u < there ? 'clench' : 'bite';
    st.big = st.mouth === 'bite' ? [1 + (b.open[0] - 1) * ease(gape), b.open[1]] : st.mouth === 'clench' ? b.bared : 1;
  }
  function set(t, solver, grip, wind, chance) {
    sol = solver; aim = solver.state.aim; pull = solver.state.pull; drag = solver.state.drag; S = solver.S; tense = solver.state.tone || 1;
    aim.fill(0); pull.fill(1); drag.fill(0);
    loose.clear(); solver.state.loose = loose;
    // (while nothing of her resists her limbs hang: FLOAT.hang)
    if (F.hang) for (let k = 1; k < N; k++) pull[k] = F.hang.tone[B[k].kind] ?? 1;
    st.name = null; st.mouth = null; st.big = 1;
    if (wind) { bite(t, grip); return; }
    st.biteAt = null;
    // an angry action under way: nothing else of her moves by itself; after it, a rest, then her wiggles again
    if (st.A) {
      const u = t - st.A.t0;
      if (u >= ANGRY[st.A.name].seconds) { st.A = null; st.M = null; st.next = t + between(G.rest, chance); }
      else { st.env = 1; st.name = st.A.name; st.big = F.bite.bared; ANGRY[st.A.name].play(st.A, u, grip); return; }
    }
    // her wiggles, and the rests between them
    if (st.M && t >= st.M.end) { st.next = st.M.end + between(G.rest, chance); st.M = null; }
    if (!st.M && t >= st.next) { st.bend = {}; st.M = choose(t, grip, chance); }
    const M = st.M;
    st.env = 0;
    if (!M) return;
    // (`burst` is over 0 from a wiggle's first moment to its last: a check that reads the rests between them off it reads
    // the rests, FLOAT.struggle.rest, and nothing else)
    const w = wiggle(M, (t - M.t0) / M.pace, M.strength);
    st.env = Math.max(w * M.strength, 1e-3); st.name = M.name;
  }
  // can(): the angry actions she can do as she is held; acting: the one under way (null: none); hits(): what she struck
  // since it was last asked: [{ kind, x, y (his finger, stage units), far, way, n }]
  return { begin, set, act, use(numbers) { G = numbers; }, can: () => Object.keys(ANGRY).filter((n) => ANGRY[n].can.includes(st.type)), get acting() { return st.A ? st.A.name : null; },
    hits() { return st.hits.splice(0); }, get type() { return st.type; },
    seconds: (kind) => (ANGRY[kind] && ANGRY[kind].seconds) || 0,      // (behaviour round: how long an angry action lasts, FLOAT.biting.before)
    get burst() { return st.env; }, get path() { return st.path; }, get move() { return st.name; }, get mouth() { return st.mouth; }, get big() { return st.big || 1; }, names: ['wiggle', ...Object.keys(ANGRY)] };
}

// ---- her ragdoll in the page ----
// host: { bones, rig (set, copy, solve, skin), refQ, refT, points, joints, weights, view: { h, y } (her picture: units
// top to bottom, the height it centres on), now() -> { ppu (CSS pixels a unit), cw, ch (her canvas, CSS pixels), w, h
// (the stage, CSS pixels), floor (the floor she stands on, CSS pixels from the stage's top; floating: the stage's
// bottom edge), m (her own space to her picture's: 16 numbers, columns first), q (the same as a rotation), x, y (her
// canvas's place on the stage) }, float (true: the floating Kaze), post ([x, y]: where she floats first), tell (a
// listener for her events) }
export function makeRagdoll(host, P0 = RAG, F = FLOAT) {
  const { bones, rig, refQ, refT, view } = host;
  const n = bones.length, floating = !!host.float;
  // (how much she fights it: host.struggle 1 or 2 takes that level of STRUGGLES; 0 or nothing, FLOAT as it is.
  // setStruggle(n), further down, takes another level while she lives: the viewer's switch, 21 Nov)
  // (round 12: with nothing asked, or anything that is no level, she takes FLOAT.level: Calmest, his pick)
  const F0 = F, levelOf = (asked) => (!floating ? 0 : asked === 0 || asked === '0' || STRUGGLES[asked] ? Number(asked) : F0.level || 0);
  const atLevel = (k) => (k ? { ...F0, struggle: STRUGGLES[k].struggle, anger: STRUGGLES[k].anger, face: { ...F0.face, ...STRUGGLES[k].face } } : F0);
  let level = levelOf(host.struggle);
  F = atLevel(level);
  // (floating, her bodies get FLOAT's numbers where it has them, and the stage's edges are soft)
  const P = floating ? { ...P0, ...F.solver, edge: F.edge } : P0;
  const D = buildBodies(host, P), solver = makeSolver(D, P), N = D.bodies.length;
  // (host.seed: her chance's first number, drawn by her.js before three.js makes any object: her.js SEED; a page without it, as before)
  const chance = makeChance(host.seed ?? ((Math.random() * 4294967296) >>> 0)), struggle = floating ? makeStruggle(D, P, F) : null, listeners = host.tell ? [host.tell] : [];
  const skin0 = Float32Array.from(rig.skin);                             // (her bones' skin matrices as she stood when her bodies were made: for `grip`)
  // (the bone a place on each body rides on in her picture: the body's own, but her chest's and her head's ride on the
  // bone that takes their whole turn: the bones those two bodies hang on take only a share of it, SHARED)
  const boneNamed = (name) => bones.findIndex((b) => b.name.replace('mixamorig:', '') === name);
  const carrier = D.bodies.map((d) => (d.kind === 'chest' && boneNamed('Spine2') >= 0 ? boneNamed('Spine2') : d.kind === 'head' && boneNamed('Head') >= 0 ? boneNamed('Head') : d.bone));
  const WQ = Float32Array.from(D.WQ), WP = Float32Array.from(D.WP);      // her bones as she stands (her picture's space)
  const Qa = new Float32Array(n * 4), Ta = new Float32Array(n * 3);      // the pose her motion has just now
  const Qr = new Float32Array(n * 4), Tr = new Float32Array(n * 3);      // the pose her bodies give
  const Qh = new Float32Array(n * 4), Th = new Float32Array(n * 3);      // (room for a mix of two poses)
  // (while she gets up: how far round each bone her skin reaches, for keeping her over the floor; her head with its hair and horns is wide)
  const reach = bones.map((b) => (/Head/.test(b.name) && !/Hand/.test(b.name) ? 0.19 : 0.035));
  const W = new Float32Array(n * 4), Wp = new Float32Array(n * 3), turns = new Float64Array(N), rz = new Float32Array(4), tmp = [0, 0, 0], tmp4 = [0, 0, 0, 0];
  const R = { state: 'off', since: 0, time: 0, blend: 0, centre: [0, view.y], hold: null, pointer: null, was: null, samples: [], face: null,
    lie: 0, from: null, stand: null, hips: [0, 0], vel: [0, 0], acc: [0, 0], hit: 0, throws: 0, last: null, show: null, lift: 0, touch: false, lean: 0, calmSince: 0, owed: 0, struck: null, stars: 0,
    // the floating Kaze. post: where she floats (stage pixels), postWas: where she floated before she was last taken from
    // a post; why: what let her go ('bite' | 'throw' | 'placed'); finger: the finger's last place (stage pixels);
    // snapAt: the moment her bite snaps, biting: since when it winds up (null: not), bitten: it has let her go and the
    // finger counts for nothing until the next grab, bit: when; winced: when she last bounced off an edge; outUntil:
    // glitching away, the moment she is gone at the latest; fx: bursts to draw (stage units); glitch: how torn she is
    // for this one picture; hop: a move of her post with her glitch, asked for by the page; tailRoot, tailRel: where
    // her tail leaves her (her picture's space) and how far under her hips it hangs; said: what she says after it
    post: null, postWas: null, why: null, finger: null, snapAt: Infinity, biting: null, bitten: false, bit: -9, winced: -9, outUntil: 0, air: 0, fx: [], glitch: 0, hop: null,
    tailRoot: null, tailRel: null, said: null, low: [Infinity, Infinity], pin: [0, 0],
    // (round 12, onto the walls and the ceiling: stick: the edge her glitch will take her onto, where she struck it
    // (stage pixels) and when; onto: the same once it has taken her, until her.js has asked: FLOAT.teleport.stick)
    stick: null, onto: null };
  const world = () => { const s = host.now(); return { w: s.w / s.ppu, h: s.floor / s.ppu }; };
  const toStage = (s, px, py) => [px / s.ppu, (s.floor - py) / s.ppu];
  const toPixels = (s, x, y) => [x * s.ppu, s.floor - y * s.ppu];
  // her bite (round 12), in R. lunge: its dart is under way or done: { t0, dart (seconds), from (where her mouth was drawn
  // as it began) }; lungeAt: where her mouth is on its way just now (null: at his finger); teeth: the moment of the snap
  // while she hangs on by her teeth (null: not); gripped: the part his finger took
  Object.assign(R, { lunge: null, lungeAt: null, teeth: null, gripped: null });
  // her anger (round 12, second), in R. anger: what this hold will have: { kind, at } (null: nothing more); did: the angry
  // action she did last in this hold; didLast: the last hold's (null: it had none); byTail: his finger has her by her tail
  Object.assign(R, { anger: null, did: null, didLast: null, byTail: null, tailAll: null, tailAt: null, tailGrip: null });      // (byTail: { ring, len }: FLOAT.tail; tailAt: where her seat is sent just now; tailGrip: where that ring is drawn)
  // (round 12, third. rope: her tail as a chain while his finger has its end (makeRope; FLOAT.tail); tear: the moment her
  // bite's glitch, torn where she is, ends (null: none: FLOAT.bite); acted: how many angry actions this hold has had)
  Object.assign(R, { rope: null, tear: null, acted: 0 });
  // (behaviour round: biteDue: when her bite of this hold winds up (FLOAT.biting; Infinity: not by itself); mad: a mad hold, her.js MAD)
  Object.assign(R, { biteDue: Infinity, mad: false });
  // (round 12, UPDATE 30: her gravity, her.js GRAVITY. pull: the place to stand her fall goes toward since she was last let
  // go, 'floor' | 'ceiling' | 'left' | 'right' (her.js decides: host.pull); outBy: what began her glitch away, 'stick'
  // (a throw that sticks: FLOAT.teleport.stick) or 'edge' (she came near the edge her fall goes toward, or flew too long))
  Object.assign(R, { pull: 'floor', outBy: null });
  // (kaze-app-12: the pull-back's cooldown, FLOAT.teleport.back. from: the place to stand he took her from (her.js tells it);
  // cool: throws left in the cooldown; reach: the edge this throw reached or came near; far0: each edge's distance as he let go)
  Object.assign(R, { from: 'floor', cool: 0, reach: null, far0: null });
  // She is let go: where does she fall? Asked once each time (her.js may draw a chance for it), from her bodies' middle.
  function pullFor(s) {
    const m = solver.middle([0, 0, 0, 0]), at = toPixels(s, m[0], m[1]), name = host.pull ? host.pull(at[0], at[1]) : 'floor';
    R.pull = EDGE_OF[name] ? name : 'floor';
    solver.state.toward = R.pull === 'floor' ? null : R.pull;
    return R.pull;
  }
  // What this hold will have, decided as she is caught (FLOAT.anger) or after an angry action of hers (wild: `again`).
  // (three numbers of her chance are taken whatever comes of them: the same holds on every run)
  function plan(t, first) {
    const A = F.anger, share = chance(), when = chance(), pick = chance();
    R.anger = null;
    // (behaviour round: her bite of this hold, FLOAT.biting; four more numbers of her chance, taken whatever comes of them. Then,
    // floating and not by her tail, the one angry action that may come before it, and nothing more is decided now)
    if (first && floating && F.biting) {
      const Bi = F.biting, W = R.mad && Bi.mad ? Bi.mad : Bi, soon = chance(), late = chance(), pre = chance(), preAt = chance();
      R.biteDue = soon < W.at ? t : t + W.after[0] + late * (W.after[1] - W.after[0]);
      if (!R.byTail) {
        const can = struggle.can().filter((k) => k !== 'bite' && k !== R.didLast), kind = can.length ? can[Math.floor(pick * can.length)] : null;
        const latest = kind ? R.biteDue - struggle.seconds(kind) - Bi.gap : -Infinity;
        if (kind && pre < Bi.before && latest >= t + Bi.from) R.anger = { kind, at: t + Bi.from + preAt * (latest - t - Bi.from) };
        return;
      }
    }
    // (round 12, third: held by her tail's end she is furious, at every level: her hiss, every hold and again and again;
    // from her second on, now and then her bite: FLOAT.tail.fury)
    const fury = R.byTail && F.tail.fury;
    if (fury) {
      const span = first ? fury.from : fury.again, at = t + Math.max(first ? F.bite.never : 0, span[0] + when * (span[1] - span[0])), can = struggle.can();
      if (!can.length || !(at - t < 1e8)) return;
      R.anger = { kind: !first && can.includes('bite') && pick < fury.bite ? 'bite' : can.includes('hiss') ? 'hiss' : can[0], at };
      return;
    }
    if (!A || (!first && !A.again) || share >= (first ? A.share : 1)) return;
    const span = first ? A.from : A.again, at = t + Math.max(first ? F.bite.never : 0, span[0] + when * (span[1] - span[0]));
    const last = first ? R.didLast : R.did, can = struggle.can().filter((k) => k !== last);
    if (!can.length || !(at - t < 1e8)) return;
    R.anger = { kind: can[Math.floor(pick * can.length)], at };
  }
  // An angry action begins (true: it did): her bite winds up, or her struggle plays the slap, the scratch, the push.
  function angry(kind, t) {
    if (R.state !== 'held' || R.biting !== null || struggle.acting || !struggle.can().includes(kind)) return false;
    if (kind === 'bite') R.snapAt = t + F.bite.wind; else struggle.act(kind, t, solver, R.byTail ? R.pointer : R.was, chance);
    R.did = kind; R.anger = null; R.acted++;
    tell({ type: 'angry', kind }, t);
    return true;
  }
  // ---- the floating Kaze: her post, and what the page is told ----
  function tell(event, at = R.time) {
    event.t = at;
    for (const listener of listeners) { try { listener(event); } catch (error) { console.error(error); } }      // (a page's mistake does not stop her)
  }
  // a post kept where her picture's box is on the stage and her soles are clear of the bottom edge
  // (on a floor, host.stand (her.js options.land, the viewer): every post is where she stands on it, at the depth she
  // has: its height is that, and only its place across is kept on the stage)
  function keepPost(s, x, y) {
    const bw = F.post.box[0] * s.ppu / 2, bh = F.post.box[1] * s.ppu / 2, low = s.h - Math.max(bh, (view.y + F.post.floor) * s.ppu);
    if (host.stand) return [s.w < 2 * bw ? s.w / 2 : clamp(x, bw, s.w - bw), host.stand()];
    return [s.w < 2 * bw ? s.w / 2 : clamp(x, bw, s.w - bw), low < bh ? Math.min(s.h / 2, low) : clamp(y, bh, low)];
  }
  // (her post as it is kept, and as the stage has room for it just now: if the stage has got smaller she floats where it
  // still has room, and goes back when it is as large again)
  function postNow(s) {
    if (!R.post) R.post = host.post && host.post.length === 2 ? keepPost(s, host.post[0], host.post[1]) : keepPost(s, F.post.start[0] * s.w, F.post.start[1] * s.h);
    return keepPost(s, R.post[0], R.post[1]);
  }
  // her canvas's place when its middle is at a post (whole pixels), and what `rest` tells
  const postPlace = (s, post) => [Math.round(post[0] - s.cw / 2), Math.round(post[1] - s.ch / 2)];
  function restEvent(s) {
    const post = postNow(s), at = postPlace(s, post), bw = F.post.box[0] * s.ppu, bh = F.post.box[1] * s.ppu;
    return { type: 'rest', post: [post[0], post[1]], box: [post[0] - bw / 2, post[1] - bh / 2, bw, bh], canvas: [at[0], at[1], s.cw, s.ch] };
  }
  // her picture's middle on the stage, as her canvas's place has it (and the other way round, in whole pixels)
  const centreOf = (s, x, y) => [(x + s.cw / 2) / s.ppu, (s.floor - y - s.ch / 2) / s.ppu];
  const placeOf = (s, cx, cy) => [Math.round(cx * s.ppu - s.cw / 2), Math.round(s.floor - cy * s.ppu - s.ch / 2)];
  // a pose (bone by bone in its parent's frame) to where every bone is in her picture's space: W, Wp
  function forward(Q, T, s) {
    for (let i = 0; i < n; i++) {
      const p = bones[i].parent;
      if (p < 0) {                                              // (her hips: bone 0)
        qmul(s.q, 0, Q, i * 4, W, i * 4);
        const m = s.m, x = T[i * 3], y = T[i * 3 + 1], z = T[i * 3 + 2];
        Wp[i * 3] = m[0] * x + m[4] * y + m[8] * z + m[12]; Wp[i * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; Wp[i * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        continue;
      }
      qmul(W, p * 4, Q, i * 4, W, i * 4);
      qturn(W, p * 4, T[i * 3], T[i * 3 + 1], T[i * 3 + 2], tmp);
      Wp[i * 3] = Wp[p * 3] + tmp[0]; Wp[i * 3 + 1] = Wp[p * 3 + 1] + tmp[1]; Wp[i * 3 + 2] = Wp[p * 3 + 2] + tmp[2];
    }
  }
  // Her bodies from the pose she has just now (her motion's, or a mix): each body's turn is how far its length is
  // turned in the picture against how she stands; a body that points at the viewer keeps the turn of what it hangs from.
  function fromPose(s) {
    rig.copy(Qa, Ta);
    forward(Qa, Ta, s);
    for (let k = 0; k < N; k++) {
      const d = D.bodies[k], dx = Wp[d.tip * 3] - Wp[d.bone * 3], dy = Wp[d.tip * 3 + 1] - Wp[d.bone * 3 + 1];
      turns[k] = Math.hypot(dx, dy) < 0.4 * d.length ? (d.parent < 0 ? 0 : turns[d.parent]) : (d.parent < 0 ? 0 : turns[d.parent]) + wrap(Math.atan2(dy, dx) - d.along - (d.parent < 0 ? 0 : turns[d.parent]));
    }
    const [cx, cy] = centreOf(s, s.x, s.y);
    solver.place(cx + Wp[0], cy - view.y + Wp[1], turns, world());
    R.centre = [cx, cy];
  }
  // The pose her bodies give, into Qr, Tr (her own space); and her picture's middle goes with her hips.
  function toPose(s, follow = true) {
    solver.turns(turns);
    solver.hips(R.hips);
    if (follow) {
      const [x, y] = placeOf(s, R.hips[0], R.hips[1] - D.hips[1] + view.y);
      R.centre = centreOf(s, x, y);
    }
    R.poseTop = solver.top(); R.poseCentre = R.centre[1];        // (kaze-behaviour-18: her bodies' top and her canvas's middle as she is posed: afloat)
    for (let i = 0; i < n; i++) {
      const [body, other, share] = D.drive[i], angle = other < 0 ? turns[body] : turns[other] + share * (turns[body] - turns[other]);
      rz[0] = rz[1] = 0; rz[2] = Math.sin(angle / 2); rz[3] = Math.cos(angle / 2);
      qmul(rz, 0, WQ, i * 4, W, i * 4);
    }
    // (her own space is her picture's turned and moved: the hips' bone takes that out again)
    tmp4[0] = -s.q[0]; tmp4[1] = -s.q[1]; tmp4[2] = -s.q[2]; tmp4[3] = s.q[3];
    qmul(tmp4, 0, W, 0, Qr, 0);
    for (let i = 1; i < n; i++) { const p = bones[i].parent * 4; tmp4[0] = -W[p]; tmp4[1] = -W[p + 1]; tmp4[2] = -W[p + 2]; tmp4[3] = W[p + 3]; qmul(tmp4, 0, W, i * 4, Qr, i * 4); }
    Tr.set(refT);
    back(s, R.hips[0] - R.centre[0], R.hips[1] - R.centre[1] + view.y, D.hips[2], Tr);
    // The floating Kaze: the place she is held by is drawn EXACTLY under the finger. Her bodies follow the finger on a
    // stiff spring and her picture is made from her hips outward with every joint inside its limits, so the place the
    // finger took can be some pixels off it in the picture when she is pulled about fast (17 at a sharp turn at 1000
    // pixels a second, measured). All of her picture is moved by what is missing: her hips, and her canvas with them.
    if (floating && R.hold && follow) {
      forward(Qr, Tr, s);
      const d = D.bodies[R.hold.body], c = carrier[R.hold.body], cs = Math.cos(turns[R.hold.body]), sn = Math.sin(turns[R.hold.body]);
      const gx = d.home[0] + R.hold.lx - WP[c * 3], gy = d.home[1] + R.hold.ly - WP[c * 3 + 1];      // the place she is held by, from its bone, as she stood
      const tip = R.lungeAt || (R.byTail && R.tailAt) || R.pointer;      // (in her bite's dart her mouth is on its way to his finger; by her tail's end her seat is the cord's length from it: slice)
      R.pin = [tip[0] - (R.centre[0] + Wp[c * 3] + cs * gx - sn * gy), tip[1] - (R.centre[1] - view.y + Wp[c * 3 + 1] + sn * gx + cs * gy)];
    }
    // (let go, what unpin() could not give her bodies is still in her picture, and dies away: afloat)
    if (floating && follow && (R.pin[0] || R.pin[1])) {
      R.hips[0] += R.pin[0]; R.hips[1] += R.pin[1];
      const [x, y] = placeOf(s, R.hips[0], R.hips[1] - D.hips[1] + view.y);
      R.centre = centreOf(s, x, y);
      back(s, R.hips[0] - R.centre[0], R.hips[1] - R.centre[1] + view.y, D.hips[2], Tr);
    }
  }
  // The floating Kaze: let go, her bodies are put where her picture was drawn, so that nothing jumps (see toPose): but
  // only as far as leaves every part of her on the stage. Pressed against an edge by the finger, her picture is drawn
  // past that edge; her bodies put there would lie deep in the edge, and getting out of it in one small step is a
  // blow that threw her across the stage. What is left over stays in her picture alone and dies away within a tenth
  // of a second (FLOAT.unpin).
  function unpin() {
    const wd = world();
    let x0 = -Infinity, x1 = Infinity, y0 = -Infinity, y1 = Infinity;      // how far she may be moved: left, right, down, up
    solver.S.forEach((b, k) => {
      const hull = D.bodies[k].hull, c = Math.cos(b.a), sn = Math.sin(b.a);
      for (let i = 0; i < hull.length; i += 2) {
        const x = b.x + c * hull[i] - sn * hull[i + 1], y = b.y + sn * hull[i] + c * hull[i + 1];
        x0 = Math.max(x0, Math.min(0, -x)); x1 = Math.min(x1, Math.max(0, wd.w - x)); y0 = Math.max(y0, Math.min(0, -y)); y1 = Math.min(y1, Math.max(0, wd.h - y));
      }
    });
    const dx = clamp(R.pin[0], x0, x1), dy = clamp(R.pin[1], y0, y1);
    for (const b of solver.S) { b.x += dx; b.y += dy; b.px += dx; b.py += dy; }
    R.pin = [R.pin[0] - dx, R.pin[1] - dy];
  }
  // a place of her picture's space, in her own space (into T's first three numbers)
  function back(s, x, y, z, T) {
    const m = s.m, a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10];
    const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g) || 1;
    x -= m[12]; y -= m[13]; z -= m[14];
    T[0] = ((e * i - f * h) * x - (b * i - c * h) * y + (b * f - c * e) * z) / det;
    T[1] = (-(d * i - f * g) * x + (a * i - c * g) * y - (a * f - c * d) * z) / det;
    T[2] = ((d * h - e * g) * x - (a * h - b * g) * y + (a * e - b * d) * z) / det;
  }
  function go(state, t) { R.state = state; R.since = t; R.calmSince = t; }
  // ---- what the pointer does ----
  // (px, py: stage pixels, y down; kind: 'mouse' | 'touch' | 'pen'; more, floating: { bite: seconds from now to the
  // snap of her bite, or false: she does not bite; at: the moment, on the clock move() and up() will be given }).
  // Returns whether she was caught.
  function down(px, py, kind = 'mouse', t = R.time, more = null) {
    const s = host.now();
    if (floating && R.state === 'out') return false;             // (she is glitching away: there is nothing to hold)
    const hers = R.state === 'off' || R.state === 'rise' || R.state === 'right';      // (her own motion has her, or is taking her back)
    if (hers) fromPose(s);                                       // where her bodies are just now, for finding what is pressed
    // (round 12: how she is turned as her bodies take her, if she is far from upright: off a wall or the ceiling. FLOAT.tail.round)
    if (hers) { const turned = wrap(solver.S[0].a); R.lean0 = Math.abs(turned) > 0.5 ? turned : 0; R.took = t; }
    const [x, y] = toStage(s, px, py), near = P.hold.near[kind === 'touch' ? 1 : 0] / s.ppu;
    let found = solver.pick(x, y, near);
    // (floating: a press where her tail leaves her, unless it is on a hand or an arm, takes her by her hips: FLOAT.tail)
    if (floating && R.tailRoot && (!found || found[3] > 0 || D.bodies[found[0]].kind === 'thigh' || D.bodies[found[0]].kind === 'pelvis')
      && R.tailRoot.some(([rx, ry]) => Math.hypot(x - rx - R.centre[0], y - ry + view.y - R.centre[1]) <= F.tail.root)) {
      const b = solver.S[0], c = Math.cos(b.a), sn = Math.sin(b.a), dx = x - b.x, dy = y - b.y;
      found = [0, c * dx + sn * dy, -sn * dx + c * dy, 0];
    }
    // (round 12, second: by her tail's end: FLOAT.tail)
    R.byTail = null; R.tailAt = null; R.tailGrip = null;
    if (floating && R.tailAll && R.tailAll.length > F.tail.rings && (!found || found[3] > 0)) {
      const all = R.tailAll, end = all.length - 1, px0 = x - R.centre[0], py0 = y + view.y - R.centre[1];
      let best = -1, least = near + F.tail.thick;
      for (let i = F.tail.rings; i <= end; i++) { const d = Math.hypot(px0 - all[i][0], py0 - all[i][1]) - (i === end ? F.tail.spade : 0); if (d < least) { least = d; best = i; } }
      if (best >= 0 && (!found || least - F.tail.thick < found[3])) {
        let len = 0;
        for (let i = 1; i <= best; i++) len += Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]);
        // (his hold is on her seat, where her tail leaves her; it is sent to the cord's length from his finger: slice)
        const b = solver.S[0], c = Math.cos(b.a), sn = Math.sin(b.a), dx = all[0][0] + R.centre[0] - b.x, dy = all[0][1] - view.y + R.centre[1] - b.y;
        found = [0, c * dx + sn * dy, -sn * dx + c * dy, 0];
        R.byTail = { ring: best, len: Math.max(len, 0.05) };
      }
    }
    if (!found) return false;
    if (floating) {
      if (R.state === 'off' || R.state === 'right') R.postWas = [...postNow(s)];      // (caught again in the air, the post she was first taken from still counts)
      R.poseTop = undefined; solver.state.topReach = 0;      // (kaze-behaviour-18: her drawn reach anew from this hold's first pose: afloat)
      R.finger = [px, py]; R.bitten = false; R.biting = null; R.why = null; R.hop = null; R.done = null; R.pin = [0, 0]; R.stick = null; R.onto = null;
      R.pull = 'floor'; R.outBy = null; solver.state.toward = null;      // (round 12, UPDATE 30: in his hand she hangs down)
      R.from = more && EDGE_OF[more.from] ? more.from : 'floor';      // (kaze-app-12: the place to stand he takes her from, FLOAT.teleport.back)
      // (round 12, second: what this hold will have. more.bite: seconds, her bite's snap then and nothing else; more.bite
      // false, or more.anger false: nothing by chance in this hold; more.anger: { kind, after }: that action then)
      R.snapAt = t + (more && typeof more.bite === 'number' ? Math.max(0, more.bite) : Infinity);
      R.biteDue = Infinity; R.mad = !!(more && more.mad);      // (behaviour round: FLOAT.biting decides her bite in plan(); a mad hold: her.js MAD)
      struggle.begin(t, found[0], R.byTail ? 'tail' : null);
      R.didLast = R.did; R.did = null; R.anger = null; R.acted = 0; R.tear = null;
      if (more && more.anger && more.anger.kind) R.anger = { kind: more.anger.kind, at: t + (more.anger.after || 0) };
      else if (!(more && (more.bite === false || more.anger === false || typeof more.bite === 'number'))) plan(t, true);
    }
    R.hold = { body: found[0], lx: found[1], ly: found[2] };
    R.gripped = found[0]; R.lunge = null; R.lungeAt = null; R.teeth = null;      // (the part his finger took: her bite's dart hands his hold to her mouth; no bite is under way)
    if (floating && !R.byTail) R.hold.a0 = solver.S[found[0]].a;              // (how that part is turned as it is taken: FLOAT.solver.hold.twist; not by her tail: FLOAT.tail)
    R.touch = kind === 'touch'; R.lift = 0;
    R.pointer = [x, y]; R.was = [x, y]; R.samples = [[more && more.at !== undefined ? more.at : performance.now() / 1000, x, y]];
    // (round 12, third: by her tail's end her tail becomes a chain from his fingers to her seat, and his fingers' way
    // begins at the ring they took: makeRope, FLOAT.tail)
    R.rope = floating && R.byTail ? makeRope(R.byTail.ring) : null;
    if (R.rope) { R.was = [R.rope.x[R.rope.pin], R.rope.y[R.rope.pin]]; R.tailAt = solver.at(solver.S[R.hold.body], R.hold.lx, R.hold.ly, [0, 0]); }
    if (hers) R.blend = 0;
    R.throws++;
    go('held', t);
    if (floating) tell({ type: 'grab', body: R.byTail ? 'tail' : D.bodies[found[0]].name, x: px, y: py });
    return true;
  }
  // (at: the moment, seconds on any clock that only goes forward: a script's own; nothing: the page's clock)
  function move(px, py, at) {
    if (floating) R.finger = [px, py];                           // (kept even while it counts for nothing: she does not come back under it)
    if (R.state !== 'held') return;                              // (also after her bite: the finger that held her does nothing more)
    const s = host.now(), [x, y] = toStage(s, px, py), now = at ?? performance.now() / 1000;
    R.pointer = [x, y];
    R.samples.push([now, x, y]);
    while (R.samples.length > 2 && now - R.samples[0][0] > 0.2) R.samples.shift();
  }
  // let go. (vx, vy: the pointer's speed, which is her speed from then on, stage pixels a second, y down; nothing: the
  // pointer's own speed over its last moments, on the clock `at` is on. Floating: slower than FLOAT.place.slower she is
  // placed, not thrown.)
  function up(vx, vy, at) {
    if (R.state !== 'held') return;
    const s = host.now(), t = R.time;
    let fx = 0, fy = 0;
    if (vx !== undefined) { fx = vx / s.ppu; fy = -vy / s.ppu; }
    else {
      const now = at ?? performance.now() / 1000, list = R.samples.filter((q) => now - q[0] <= (floating ? F.place.over : P.fling.over));
      if (list.length && now - list[list.length - 1][0] > 0.03) list.push([now, R.pointer[0], R.pointer[1]]);      // (the pointer stood still before she was let go)
      if (list.length >= 2) { const a = list[0], b = list[list.length - 1], dt = b[0] - a[0]; if (dt > 0.004) { fx = (b[1] - a[1]) / dt; fy = (b[2] - a[2]) / dt; } }
    }
    if (floating) {
      // (round 12: her mouth has his finger already, or is on its way onto it: a finger lifted now is a finger bitten)
      if (R.lunge) { if (R.teeth === null) snap(s, t); letGo(s, t); return; }
      R.biting = null; R.tear = null; R.rope = null; solver.state.aim.fill(0); solver.state.pull.fill(1); solver.state.drag.fill(0); if (solver.state.loose) solver.state.loose.clear();
      // (round 12, UPDATE 30: where she falls, her.js GRAVITY. Toward her floor, let go slowly she is placed as ever; toward
      // the ceiling or a wall she FALLS there from where she is, with the slow speed his hand had: `fall`)
      const pull = pullFor(s);
      if (Math.hypot(fx, fy) * s.ppu < F.place.slower && pull === 'floor') { startRight(s, t); return; }
      unpin();
    }
    const fast = Math.hypot(fx, fy) * P.fling.gain, most = Math.min(fast, P.fling.most), mid = solver.middle([0, 0, 0, 0]);
    if (fast > 1e-6) solver.shove(fx * P.fling.gain * most / fast - mid[2], fy * P.fling.gain * most / fast - mid[3]);
    R.hold = null; R.last = { speed: most, at: t };
    solver.state.hardest = 0;
    go('air', t);
    if (floating) {
      const slow = Math.hypot(fx, fy) * s.ppu < F.place.slower;      // (only toward the ceiling or a wall: above)
      R.why = slow ? 'fall' : 'throw'; R.air = t; R.stick = null; R.outBy = null;
      R.reach = null; R.far0 = edgesFar();      // (kaze-app-12: FLOAT.teleport.back)
      tell({ type: slow ? 'fall' : 'throw', speed: most * s.ppu, vx: fast > 1e-6 ? fx * P.fling.gain * most / fast * s.ppu : 0, vy: fast > 1e-6 ? -fy * P.fling.gain * most / fast * s.ppu : 0, pull: R.pull });
    }
  }
  // ---- one picture: her bodies move, and her bones take their pose from them ----
  // Called when her motion has posed her (rig holds that pose). Returns whether her pose was taken over.
  function pose(t, dt) {
    R.time = t;
    if (R.state === 'off') { if (R.show) { shown(); return true; } return false; }
    const s = host.now(), wd = world();
    rig.copy(Qa, Ta);
    if (R.state === 'rise') return rising(s, t, dt);
    if (R.state === 'right') return righting(s, t);
    if (floating) return afloat(s, wd, t, dt);
    // (a step far shorter than a picture is kept for the next one: the solver reads speeds off how far things were
    // moved, and what it moves to keep her whole, divided by next to no time, would be a kick)
    if (dt > 0) { R.owed += dt; dt = R.owed >= 1e-3 ? R.owed : 0; }
    if (dt > 0) {
      R.owed = 0;
      let hold = null;
      if (R.hold) {
        // (the pointer's place is followed no faster than P.hold.most; a finger holds her a little above itself)
        R.lift = R.touch ? Math.min(1, R.lift + dt / 0.18) : 0;
        const gx = R.pointer[0], gy = R.pointer[1] + ease(R.lift) * P.hold.lift / s.ppu, dx = gx - R.was[0], dy = gy - R.was[1], far = Math.hypot(dx, dy), can = P.hold.most * dt;
        const to = far > can ? [R.was[0] + dx * can / far, R.was[1] + dy * can / far] : [gx, gy];
        hold = { ...R.hold, x0: R.was[0], y0: R.was[1], x1: to[0], y1: to[1] };
        R.was = to;
      }
      const before = solver.hips([0, 0]), v0 = [R.vel[0], R.vel[1]];
      // (held she is tense; thrown she keeps her shape until she first knocks against something, then she is limp)
      solver.state.tone = P.tense[R.state === 'held' ? 0 : R.state === 'air' && R.hit < R.since ? 1 : 2];
      solver.step(dt, wd, hold);
      if (!solver.sound(wd)) { fromSafe(s, wd); }               // (it cannot happen; if it does she is put back whole)
      const after = solver.hips([0, 0]);
      R.vel = [(after[0] - before[0]) / dt, (after[1] - before[1]) / dt];
      R.acc = [(R.vel[0] - v0[0]) / dt, (R.vel[1] - v0[1]) / dt];
      if (solver.state.hits.length) R.hit = t;
      // (the hardest knock of this picture, for a drawn burst where it happened)
      for (const hit of solver.state.hits) if (hit[3] >= P.show.from && (!R.struck || hit[3] > R.struck[3])) R.struck = hit;
    }
    R.lean = wrap(solver.S[0].a);                               // (how far from upright she is: her tail droops by it)
    R.blend = Math.min(1, R.blend + Math.max(dt, 0) / P.rest.enter);
    toPose(s);
    mix(Qa, Ta, Qr, Tr, ease(R.blend));
    // what she does next
    if (R.state === 'air' || R.state === 'down') {
      const [energy, onFloor] = solver.moving(), calm = energy < P.rest.still && onFloor;
      if (!calm) R.calmSince = t;
      if (R.state === 'air' && (t - R.calmSince >= P.rest.for || t - R.since > P.rest.latest)) {
        // (the harder she hit, the longer she lies)
        R.lie = P.rest.lie[0] + (P.rest.lie[1] - P.rest.lie[0]) * clamp((solver.state.hardest - 3) / 9, 0, 1);
        go('down', t);
      } else if (R.state === 'down' && t - R.since >= R.lie) startRise(s, t);
    }
    return true;
  }
  // ---- the floating Kaze: one picture while she is held, falls, flies or glitches away ----
  function afloat(s, wd, t, dt) {
    // (kaze-behaviour-18: how far her drawing reaches above her bodies' highest corner in the picture last drawn (her drawn top in
    // her world, host.drawnTop, laid on her canvas's middle as toPose last put it, against her bodies' top then), and her outline
    // beyond it: her soft top edge and the top's contact go by it (solver state.topReach))
    if (host.drawnTop && R.poseTop !== undefined) {
      const d = host.drawnTop();
      solver.state.topReach = d === null || !Number.isFinite(d) ? 0 : R.poseCentre + d - view.y - R.poseTop + (F.edge.top ? F.edge.top.ink : 0);
    }
    // (a stretch far shorter than a picture is kept for the next one, as in pose())
    if (dt > 0) { R.owed += dt; dt = R.owed >= 1e-3 ? R.owed : 0; }
    if (dt > 0) {
      R.owed = 0;
      const before = solver.hips([0, 0]), v0 = [R.vel[0], R.vel[1]];
      const count = Math.max(1, Math.ceil(dt / F.slice - 1e-9)), h = dt / count;
      for (let i = 1; i <= count && R.state !== 'off'; i++) slice(s, wd, t - dt + h * i, h);
      if (R.state === 'off') return false;                      // (she is gone to her post: her own motion has her, as her.js has just posed her)
      const after = solver.hips([0, 0]);
      R.vel = [(after[0] - before[0]) / dt, (after[1] - before[1]) / dt];
      R.acc = [(R.vel[0] - v0[0]) / dt, (R.vel[1] - v0[1]) / dt];
      // (let go: what her picture was still ahead of her bodies by dies away: unpin)
      if (!R.hold && (R.pin[0] || R.pin[1])) { const k = Math.exp(-dt / F.unpin); R.pin = Math.hypot(R.pin[0], R.pin[1]) * k < 1e-4 ? [0, 0] : [R.pin[0] * k, R.pin[1] * k]; }
    }
    R.lean = wrap(solver.S[0].a);                               // (how far from upright she is: her tail droops by it)
    R.blend = Math.min(1, R.blend + Math.max(dt, 0) / P.rest.enter);
    toPose(s);
    mix(Qa, Ta, Qr, Tr, ease(R.blend));
    return true;
  }
  // A slice of `h` seconds that ends at the moment `now`: what is due is decided, then her bodies move.
  function slice(s, wd, now, h) {
    if (R.state === 'held') {                                   // her bite: it begins; its dart; the snap; she lets go (FLOAT.bite)
      // (round 12, second: the angry action this hold has is due: it begins; wild, the next is decided when it has ended)
      // (behaviour round: her bite of this hold is due, FLOAT.biting: it begins as soon as nothing else of hers is under way)
      if (R.biting === null && !struggle.acting && now - h >= R.biteDue - 1e-9) { if (angry('bite', now - h) || !struggle.can().includes('bite')) R.biteDue = Infinity; }
      if (R.anger && R.biting === null && !struggle.acting && now - h >= R.anger.at - 1e-9) { if (!angry(R.anger.kind, now - h)) R.anger = null; }
      else if (!R.anger && R.did && R.did !== 'bite' && !struggle.acting && F.anger && (F.anger.again || (R.byTail && F.tail.fury)) && R.planned !== R.acted + ':' + R.since) { R.planned = R.acted + ':' + R.since; plan(now - h, false); }
      if (R.biting === null && now - h >= R.snapAt - F.bite.wind - 1e-9) R.biting = Math.max(R.since, R.snapAt - F.bite.wind);
      if (R.biting !== null) {
        // (round 12, third: her glitch: torn where she is for FLOAT.bite.phases[1] seconds, then her mouth is on his
        // finger: leap. The page is told as it begins: `glitch`, kind 'bite')
        const on = now - h - R.biting, [look, torn] = F.bite.phases;
        if (!R.lunge && R.tear === null && on >= look - 1e-9) { R.tear = now - h + torn; const at = toPixels(s, R.pointer[0], R.pointer[1]); tell({ type: 'glitch', kind: 'bite', x: at[0], y: at[1] }, now - h); }
        if (!R.lunge && on >= look + torn - 1e-9) leap(now - h);
        if (R.teeth === null && on >= F.bite.wind - 1e-9) snap(s, now - h);
        if (R.teeth !== null && on >= F.bite.wind + (F.bite.teeth || 0) - 1e-9) letGo(s, now - h);
      }
    }
    let hold = null;
    if (R.state === 'held') {
      // (held she is tense, and she resists; the pointer's place is followed no faster than P.hold.most)
      solver.state.tone = P.tense[0];
      struggle.set(now, solver, R.lunge || R.byTail ? R.pointer : R.was, R.biting !== null, chance);
      // (where his hold goes: his finger; in her bite's dart, her mouth's way onto it: slowly first, fastest at the end)
      let goal = R.pointer;
      R.lungeAt = null;
      if (R.lunge && R.lunge.dart > 0) {
        const u = clamp((now - R.lunge.t0) / R.lunge.dart, 0, 1), e = u * u * (0.4 + 0.6 * u);
        if (u < 1) R.lungeAt = goal = [R.lunge.from[0] + e * (R.pointer[0] - R.lunge.from[0]), R.lunge.from[1] + e * (R.pointer[1] - R.lunge.from[1])];
      }
      // (round 12, third, by her tail's end: his fingers hold her tail's chain at the ring they took, and the chain holds
      // her seat (ragdoll-solver.js ropeHold): his hold's way is his fingers' own. Until then her seat was sent to a
      // cord's length from his finger and her tail drawn straight: FLOAT.tail)
      const gx = goal[0], gy = goal[1], dx = gx - R.was[0], dy = gy - R.was[1], far = Math.hypot(dx, dy), can = P.hold.most * h;
      const to = far > can ? [R.was[0] + dx * can / far, R.was[1] + dy * can / far] : [gx, gy];
      hold = { ...R.hold, x0: R.was[0], y0: R.was[1], x1: to[0], y1: to[1] };
      if (R.byTail && !R.lunge && R.rope) hold.rope = R.rope;
      R.was = to;
    } else solver.state.tone = P.tense[R.hit < R.air ? 1 : 2];  // (let go she keeps her shape until she first bounces off an edge, then she is limp)
    solver.step(h, wd, hold);
    if (hold && hold.rope) R.tailAt = solver.at(solver.S[R.hold.body], R.hold.lx, R.hold.ly, R.tailAt || [0, 0]);      // (where her seat is: her picture is laid there, toPose)
    if (!solver.sound(wd)) fromSafe(s, wd);                     // (it cannot happen; if it does she is put back whole)
    // (round 12, second: what an angry action of hers struck in this slice: the page is told (its own mark at his finger),
    // and a few strokes of her own drawn effects fly off it)
    if (R.state === 'held') for (const hit of struggle.hits()) {
      const at = toPixels(s, hit.x, hit.y);
      // (behaviour round, effects batch 2 part B: `act`, which of her actions it is, so that her.js draws each its own mark: BODY_MARKS)
      if (F.anger && F.anger.strokes !== 0) R.fx.push(hit.kind === 'hiss' ? { tear: false, act: 'hiss', x: hit.x, y: hit.y, speed: 3, way: hit.way, n: 3, arc: 0.6, life: 0.3 }      // (her hiss: a puff from her mouth toward him)
        : { tear: false, act: hit.kind, x: hit.x, y: hit.y, speed: hit.kind === 'scratch' ? 3 : 5, way: hit.kind === 'scratch' ? hit.way + Math.PI : hit.way, n: hit.kind === 'scratch' ? 3 : 5, arc: hit.kind === 'scratch' ? 0.7 : 2.6, life: 0.22 });
      tell({ type: hit.kind, x: at[0], y: at[1], n: hit.n }, now);
    }
    if (R.state === 'held') return;
    // let go, she bounces softly off the left, right and top edge (the solver does it and says so) ...
    for (const [edge, came, leaves, x, y, whole] of solver.state.bounces) {
      R.hit = now; R.winced = now;
      if (came >= F.edge.burst) R.fx.push({ act: 'edge', x, y, speed: came, way: edge === 'left' ? 0 : edge === 'right' ? Math.PI : edge === 'bottom' ? Math.PI / 2 : -Math.PI / 2, life: F.edge.strokes });
      const at = toPixels(s, x, y);
      // (round 12: thrown, her glitch may take her ONTO the edge she has just struck: FLOAT.teleport.stick)
      // (UPDATE 30: the stage's bottom edge, soft while her fall goes toward the top or a side, is no place she sticks to)
      if (host.surfaces && F.teleport.stick > 0 && R.why === 'throw' && R.state === 'air' && edge !== 'bottom') R.stick = chance() < F.teleport.stick ? { edge, x: at[0], y: at[1], at: now } : null;
      if (host.surfaces && R.why === 'throw' && R.state === 'air' && !R.reach && edge !== EDGE_OF[R.from]) R.reach = { edge, by: 'bounce', at: now };      // (kaze-app-12: FLOAT.teleport.back)
      tell({ type: 'bounce', edge, before: came * s.ppu, after: leaves * s.ppu, speed: whole * s.ppu, x: at[0], y: at[1] }, now);
    }
    // ... and is gone before any part of her reaches the bottom edge: her glitch begins, and a moment later she is at her post
    // (never at once: not before she has been in the air for FLOAT.teleport.least; so long the bottom edge is her floor)
    const flown = now - R.air >= (F.teleport.least || 0) - 1e-9;
    if (R.state === 'air') {
      // (kaze-app-12, FLOAT.teleport.back: what this throw has reached or come near, and in the cooldown her gravity turned to it)
      if (host.surfaces && R.why === 'throw') {
        if (!R.reach) { const far = edgesFar(); for (const e of ['top', 'left', 'right', 'bottom']) if (e !== EDGE_OF[R.from] && far[e] <= F.teleport.near && (!R.far0 || R.far0[e] > F.teleport.near)) { R.reach = { edge: e, by: 'near', at: now }; break; } }
        if (R.reach && R.cool > 0 && R.pull === R.from) { R.pull = SURFACE_OF[R.reach.edge]; solver.state.toward = R.pull === 'floor' ? null : R.pull; R.reach.turned = true; }
      }
      R.low = lowest(Math.max(F.teleport.ahead, 2.5 * h));
      // (R.down: she is at the bottom edge already as her glitch begins (it was held back): it is shown whole then, `out`
      // seconds of it; she cannot go through that edge, so there is nothing to be sooner for)
      if ((flown && R.low[1] <= F.teleport.margin) || now - R.air > F.teleport.latest) { R.state = 'out'; R.outUntil = now + F.teleport.out; R.down = R.low[0] <= F.teleport.margin; R.outBy = 'edge'; }
      // (round 12: her glitch takes her onto the edge she struck: it begins FLOAT.teleport.stuck after that bounce, and is shown whole)
      else if (R.stick && flown && now - R.stick.at >= F.teleport.stuck - 1e-9) { R.state = 'out'; R.outUntil = now + F.teleport.out; R.down = true; R.outBy = 'stick'; }
    }
    if (R.state === 'out') {
      R.low = lowest(Math.max(F.teleport.soon, 1.5 * h));
      if (now >= R.outUntil || (!R.down && R.low[1] <= F.teleport.margin / 2)) jump(s, now);
    }
  }
  // Her bite's dart begins (round 12): her MOUTH takes over his hold. From here on his hold has her by her mouth, which
  // goes from where it is drawn onto his finger in `dart` seconds (slice says how); the part he held is let go, so all of
  // her is pulled after her head. Her head turns freely on it (no `a0`: FLOAT.solver.hold.twist is not for teeth).
  // (round 12, third: the dart is gone. HER GLITCH TAKES HER THERE: after she has been torn where she is (R.tear,
  // effects), all of her bodies are moved and turned at once, as one, so that her MOUTH is on his finger and her middle
  // hangs straight under it (FLOAT.bite.upright: the share of that turn), still; his hold has her by her mouth from then
  // on, and her arrival is torn as her own teleport's is. Held by her tail's end, her tail is let go with it.)
  function leap(t) {
    const k = D.bodies.findIndex((d) => d.kind === 'head'), d = D.bodies[k], c = Math.cos(d.along), sn = Math.sin(d.along), m = F.bite.mouth || [0.3, 0];
    const lx = d.joint[0] + c * d.length * m[0] - sn * m[1], ly = d.joint[1] + sn * d.length * m[0] + c * m[1], at = solver.at(solver.S[k], lx, ly, [0, 0]);
    const mid = solver.middle([0, 0, 0, 0]), to = [R.pointer[0], R.pointer[1]], wd = world();
    // (her middle straight under her mouth; if that leaves a part of her off the stage (his finger near its edge), the
    // turn nearest to it that leaves all of her on it, by quarter-turn steps: she is put there whole, never into an edge)
    const want = wrap(-Math.PI / 2 - Math.atan2(mid[1] - at[1], mid[0] - at[0])) * (F.bite.upright ?? 1), p = [0, 0];
    const room = (a) => {
      const c = Math.cos(a), s = Math.sin(a);
      let least = Infinity;
      solver.S.forEach((b, k) => { const hull = D.bodies[k].hull; for (let i = 0; i < hull.length; i += 2) { solver.at(b, hull[i], hull[i + 1], p); const dx = p[0] - at[0], dy = p[1] - at[1], x = to[0] + c * dx - s * dy, y = to[1] + s * dx + c * dy; least = Math.min(least, x, wd.w - x, y, wd.h - y); } });
      return least;
    };
    let turn = want, best = room(want);
    for (const step of [0.5, -0.5, 1, -1, 1.5, -1.5, 2]) { if (best >= 0.01) break; const a = want + step * Math.PI / 2, r = room(a); if (r > best) { best = r; turn = a; } }
    const cs = Math.cos(turn), ss = Math.sin(turn);
    for (const b of solver.S) {
      const dx = b.x - at[0], dy = b.y - at[1];
      b.x = to[0] + cs * dx - ss * dy; b.y = to[1] + ss * dx + cs * dy; b.a += turn;
      b.px = b.x; b.py = b.y; b.pa = b.a; b.vx = 0; b.vy = 0; b.w = 0;
    }
    R.lunge = { t0: t, dart: 0, from: to };
    R.byTail = null; R.tailAt = null; R.rope = null; R.tear = null;      // (held by her tail's end: her mouth has his finger now, her tail is let go)
    if (T.e) { T.e.fill(0); T.v.fill(0); }                      // (... and is her own again at once, under her arrival's tear)
    R.hold = { body: k, lx, ly };
    R.was = [to[0], to[1]];
    R.glitch = F.teleport.glitch[1];
  }
  // Her bite snaps: her mouth is on his finger and shuts on it. The page is told (its mark at the finger). She is not let
  // go yet: she hangs on by her teeth for FLOAT.bite.teeth.
  function snap(s, t) {
    R.teeth = t;
    tell({ type: 'bite', x: R.finger[0], y: R.finger[1], body: D.bodies[R.gripped ?? R.hold.body].name }, t);
  }
  // She lets go of his finger: she falls although the finger is still down, with a small push away from it, and the page is told.
  function letGo(s, t) {
    const mid = solver.middle([0, 0, 0, 0]);
    let dx = mid[0] - R.was[0], dy = mid[1] - R.was[1];
    const far = Math.hypot(dx, dy);
    if (far < 1e-6) { dx = 0; dy = -1; } else { dx /= far; dy /= far; }
    unpin();
    solver.shove(dx * F.bite.push, dy * F.bite.push);
    solver.state.aim.fill(0); solver.state.pull.fill(1); solver.state.drag.fill(0); solver.state.hardest = 0;
    if (F.bite.strokes) R.fx.push({ x: R.was[0], y: R.was[1], speed: 0, way: 0, n: F.bite.strokes, arc: 2 * Math.PI });
    R.hold = null; R.biting = null; R.lunge = null; R.lungeAt = null; R.teeth = null; R.bitten = true; R.bit = t; R.why = 'bite'; R.air = t; R.last = { speed: F.bite.push, at: t };
    R.outBy = null; pullFor(s);                                 // (round 12, UPDATE 30: where she falls: her.js GRAVITY)
    go('air', t);
    const v = solver.middle([0, 0, 0, 0]);
    tell({ type: 'drop', speed: Math.hypot(v[2], v[3]) * s.ppu, vx: v[2] * s.ppu, vy: -v[3] * s.ppu, pull: R.pull }, t);
  }
  // How high over the stage's bottom edge her lowest point is now, and will be `ahead` seconds on if she falls freely
  // (units; every corner of every body's outline with its own speed, and her tail by how far it hangs under her hips).
  // (round 12, UPDATE 30: falling toward the ceiling or a wall, how far from THAT edge: edgePoint; her tail is left out there)
  // (kaze-app-12, FLOAT.teleport.back) each edge's distance from her nearest point just now, units of her
  function edgesFar() {
    const w = world();
    return { top: edgePoint(D, solver.S, P.gravity, 0, 'top', w)[0], left: edgePoint(D, solver.S, P.gravity, 0, 'left', w)[0],
      right: edgePoint(D, solver.S, P.gravity, 0, 'right', w)[0], bottom: lowPoint(D, solver.S, P.gravity, 0)[0] };
  }
  function lowest(ahead) {
    if (R.pull !== 'floor' && (R.state === 'air' || R.state === 'out')) return edgePoint(D, solver.S, P.gravity, ahead, EDGE_OF[R.pull], world());
    const fall = P.gravity * ahead * ahead / 2, low = lowPoint(D, solver.S, P.gravity, ahead);
    if (R.tailRel !== null) {
      const hips = solver.hips([0, 0]), y = hips[1] + R.tailRel, pelvis = solver.S[0];
      if (y < low[0]) low[0] = y;
      if (y + pelvis.vy * ahead - fall < low[1]) low[1] = y + pelvis.vy * ahead - fall;
    }
    return low;
  }
  // The posts she may float at: [left, right, top, bottom], stage pixels (her picture's box on the stage, her soles clear of the bottom edge).
  function posts(s) {
    const bw = F.post.box[0] * s.ppu / 2, bh = F.post.box[1] * s.ppu / 2, low = s.h - Math.max(bh, (view.y + F.post.floor) * s.ppu);
    if (host.stand) { const y = host.stand(); return s.w < 2 * bw ? null : [bw, s.w - bw, y, y]; }      // (on a floor: keepPost)
    return s.w < 2 * bw || low < bh ? null : [bw, s.w - bw, bh, low];
  }
  // Where she goes when her glitch takes her away. After her bite: the post she was taken from, unless that is nearer
  // the finger than FLOAT.teleport.apart of the stage's width or has her picture under it; then somewhere at least that
  // far from it, by chance. Thrown: over where she would have come down, as high as the post she was taken from.
  function target(s) {
    const was = R.postWas || postNow(s);
    if (R.why !== 'bite' || !R.finger) {
      const m = solver.middle([0, 0, 0, 0]), g = P.gravity, fall = (m[3] + Math.sqrt(m[3] * m[3] + 2 * g * Math.max(0, m[1]))) / g;
      return keepPost(s, clamp(m[0] + m[2] * fall, 0, s.w / s.ppu) * s.ppu, was[1]);
    }
    const far = F.teleport.apart * s.w, [fx, fy] = R.finger, bw = F.post.box[0] * s.ppu / 2, bh = F.post.box[1] * s.ppu / 2, area = posts(s);
    const good = (p) => Math.hypot(p[0] - fx, p[1] - fy) >= far && !(Math.abs(p[0] - fx) <= bw && Math.abs(p[1] - fy) <= bh);
    let best = keepPost(s, was[0], was[1]), most = Math.hypot(best[0] - fx, best[1] - fy);
    if (good(best) || !area) return best;
    for (let i = 0; i < F.teleport.tries; i++) {
      const p = [area[0] + chance() * (area[1] - area[0]), area[2] + chance() * (area[3] - area[2])], d = Math.hypot(p[0] - fx, p[1] - fy);
      if (good(p)) return p;
      if (d > most) { most = d; best = p; }
    }
    return best;                                                // (a stage too small for that: the furthest of the places tried)
  }
  // Her glitch has taken her: she is at her post, upright, her own motion has her; a moment later she says what she thinks of it.
  function jump(s, t) {
    const hips = solver.hips([0, 0]), from = toPixels(s, hips[0], hips[1] - D.hips[1] + view.y), to = target(s);
    R.post = to; R.hold = null; R.state = 'off'; R.since = t; R.blend = 0; R.glitch = F.teleport.glitch[1];
    R.vel = [0, 0]; R.acc = [0, 0]; R.lean = 0; R.low = [Infinity, Infinity]; R.fx.length = 0; R.pin = [0, 0];
    R.done = { x: postPlace(s, to)[0], at: t + F.after.wait }; R.said = R.why === 'bite' ? 'bite' : R.why === 'fall' ? 'placed' : R.why === 'slip' ? 'slip' : 'throw';      // (fall: let go slowly, round 12, UPDATE 30; slip: round 14)
    solver.state.aim.fill(0); solver.state.pull.fill(1);
    // (round 12: onto: the edge she struck last, 'top' | 'left' | 'right', if her glitch takes her onto it instead of her
    // floor: her.js asks onto() and stands her there; her post stays the one on her floor, where a hand takes her from)
    R.onto = R.stick ? { edge: R.stick.edge, x: R.stick.x, y: R.stick.y } : null; R.stick = null;
    // (round 12, UPDATE 30: her fall went toward the ceiling or a wall, her.js GRAVITY: her glitch stands her on it, where
    // she reached it: across the ceiling where her middle is, along a wall where her middle is; unless a throw that
    // sticks began her glitch)
    if (R.pull !== 'floor' && R.outBy !== 'stick') {
      const m = solver.middle([0, 0, 0, 0]), p = toPixels(s, m[0], m[1]), e = EDGE_OF[R.pull];
      R.onto = { edge: e, x: e === 'left' ? 0 : e === 'right' ? s.w : p[0], y: e === 'top' ? 0 : p[1] };
    }
    R.outBy = null; solver.state.toward = null;
    // (kaze-app-12, FLOAT.teleport.back: a throw that reached or came near another edge and still ends where he took her from is a
    // pull-back: the cooldown begins; in it, each throw that reached another edge counts one off)
    let back = false;
    if (R.why === 'throw' && host.surfaces) {
      back = !!R.reach && (R.onto ? R.onto.edge : 'bottom') === EDGE_OF[R.from];
      if (back) R.cool = F.teleport.back; else if (R.reach && R.cool > 0) R.cool -= 1;
    }
    tell({ type: 'teleport', from, to: [to[0], to[1]], onto: R.onto ? R.onto.edge : null, back, cool: R.cool, reach: R.reach ? R.reach.edge : null, turned: !!(R.reach && R.reach.turned), start: R.from }, t);
    tell({ ...restEvent(s), onto: R.onto ? R.onto.edge : null }, t);
  }
  // Placed (let go slowly), she rights herself in the air where she is: from the pose her bodies gave her to the pose her
  // own motion has, her picture's middle to her new post, which is where it is now (kept on the stage); as a spring let go.
  function startRight(s, t) {
    // (round 12: taken off a wall or the ceiling, her picture's roll was laid into her own turn (her.js bakeRoll): it is
    // taken out here, before her bodies' pose is read against her own space, so that she ends upright on the screen)
    if (host.upright) { host.upright(); s = host.now(); }
    toPose(s);
    Q0.set(Qr);
    const mid = toPixels(s, R.centre[0], R.centre[1]), post = keepPost(s, mid[0], mid[1]), at = postPlace(s, post);
    R.from = { centre: [R.centre[0], R.centre[1]], hips: [R.hips[0], R.hips[1]], lean: R.lean };
    R.stand = { centre: centreOf(s, at[0], at[1]), x: at[0] };
    R.post = post; R.hold = null; R.why = 'placed'; R.vel = [0, 0]; R.acc = [0, 0]; R.pin = [0, 0];
    go('right', t);
    tell({ type: 'placed', post: [post[0], post[1]] });
  }
  function righting(s, t) {
    // (still at the start, a little past upright on the way, upright and still at the end: FLOAT.place.past)
    const u = Math.min(1, (t - R.since) / F.place.time), even = ease(u), e = u >= 1 ? 1 : even + 4 * F.place.past * even * even * (1 - even);
    const cx = R.from.centre[0] + e * (R.stand.centre[0] - R.from.centre[0]), cy = R.from.centre[1] + e * (R.stand.centre[1] - R.from.centre[1]);
    const [x, y] = placeOf(s, cx, cy);
    R.centre = u >= 1 ? [R.stand.centre[0], R.stand.centre[1]] : centreOf(s, x, y);
    for (let i = 0; i < n; i++) slerp(Q0, i * 4, Qa, i * 4, e, Qh, i * 4);
    // (her motion's hips, in her picture's space, then on the stage)
    const m = s.m, ax = m[0] * Ta[0] + m[4] * Ta[1] + m[8] * Ta[2] + m[12], ay = m[1] * Ta[0] + m[5] * Ta[1] + m[9] * Ta[2] + m[13], az = m[2] * Ta[0] + m[6] * Ta[1] + m[10] * Ta[2] + m[14];
    const hx = R.from.hips[0] + e * (R.stand.centre[0] + ax - R.from.hips[0]), hy = R.from.hips[1] + e * (R.stand.centre[1] - view.y + ay - R.from.hips[1]);
    Tr.set(refT);
    back(s, hx - R.centre[0], hy - R.centre[1] + view.y, D.hips[2] + e * (az - D.hips[2]), Tr);
    rig.set(Qh, Tr); rig.solve();
    R.hips = [hx, hy]; R.lean = R.from.lean * (1 - e); R.acc = [0, 0];
    if (u >= 1) { go('off', t); R.done = { x: R.stand.x, at: t + F.after.wait }; R.said = 'placed'; tell(restEvent(s)); }
    return true;
  }
  // her bones take a pose a share u of the way from one (Q0, T0) to another (Q1, T1); only her hips have a place of their own
  function mix(Q0, T0, Q1, T1, u) {
    if (u >= 1) { rig.set(Q1, T1); rig.solve(); return; }
    for (let i = 0; i < n; i++) slerp(Q0, i * 4, Q1, i * 4, u, Qh, i * 4);
    Th.set(T1);
    for (let k = 0; k < 3; k++) Th[k] = T0[k] + u * (T1[k] - T0[k]);
    rig.set(Qh, Th); rig.solve();
  }
  // She gets up: from the pose she lies in to the pose her motion has, her hips along a low hop to where she will
  // stand, nothing of her under the floor on the way.
  const Q0 = new Float32Array(n * 4), T0 = new Float32Array(3);
  function startRise(s, t) {
    toPose(s);
    Q0.set(Qr);
    // where she will stand: her picture's middle over where her hips lie, as far in from the stage's edges as her canvas has to be
    const span = Math.max(0, s.w - s.cw), x = clamp(Math.round(R.hips[0] * s.ppu - s.cw / 2), 0, span);
    R.from = { centre: [R.centre[0], R.centre[1]], hips: [R.hips[0], R.hips[1]], lean: R.lean };
    R.stand = { centre: centreOf(s, x, s.floor - view.y * s.ppu - s.ch / 2), x };
    go('rise', t);
  }
  function rising(s, t, dt) {
    const u = Math.min(1, (t - R.since) / P.rest.rise), e = ease(u);
    // her picture's middle goes from where it was to where she will stand; her hips from where they lay to where her motion has them
    const cx = R.from.centre[0] + e * (R.stand.centre[0] - R.from.centre[0]), cy = R.from.centre[1] + e * (R.stand.centre[1] - R.from.centre[1]);
    const [x, y] = placeOf(s, cx, cy);
    R.centre = u >= 1 ? [R.stand.centre[0], R.stand.centre[1]] : centreOf(s, x, y);
    for (let i = 0; i < n; i++) slerp(Q0, i * 4, Qa, i * 4, e, Qh, i * 4);
    // (her motion's hips, in her picture's space, then on the stage)
    const m = s.m, ax = m[0] * Ta[0] + m[4] * Ta[1] + m[8] * Ta[2] + m[12], ay = m[1] * Ta[0] + m[5] * Ta[1] + m[9] * Ta[2] + m[13], az = m[2] * Ta[0] + m[6] * Ta[1] + m[10] * Ta[2] + m[14];
    const sx = R.stand.centre[0] + ax, sy = R.stand.centre[1] - view.y + ay;
    let hx = R.from.hips[0] + e * (sx - R.from.hips[0]), hy = R.from.hips[1] + e * (sy - R.from.hips[1]) + P.rest.hop * 4 * u * (1 - u);
    Tr.set(refT);
    for (let pass = 0; pass < 2; pass++) {
      back(s, hx - R.centre[0], hy - R.centre[1] + view.y, D.hips[2] + e * (az - D.hips[2]), Tr);
      if (pass || u >= 1) break;
      forward(Qh, Tr, s);                                     // is anything of her under the floor? Then her hips come up by that much
      let low = 0;
      for (let i = 0; i < n; i++) low = Math.min(low, Wp[i * 3 + 1] - view.y + R.centre[1] - reach[i]);
      if (low >= 0) break;
      hy -= low;
    }
    rig.set(Qh, Tr); rig.solve();
    R.hips = [hx, hy]; R.lean = R.from.lean * (1 - e); R.acc = [0, 0];
    if (u >= 1) { go('off', t); R.done = { x: R.stand.x, at: t }; }
    return true;
  }
  // (if a number ever goes wrong: her bodies back as she stands, over where she last was whole)
  function fromSafe(s, wd) {
    turns.fill(0);
    solver.place(clamp(R.hips[0], 0.4, Math.max(0.4, wd.w - 0.4)), clamp(R.hips[1], D.hips[1], Math.max(D.hips[1], wd.h - 0.6)), turns, wd);
    R.broke = (R.broke || 0) + 1;
  }
  // For looking at a pose that does not move (kaze.ragdoll.show({ armL: 90 }, 180)): each joint turned by so many
  // degrees from how she stands (+ out and up on both sides), all of her turned by `whole`. show(null): back to her motion.
  function shown() {
    const s = host.now();
    for (let k = 0; k < N; k++) {
      const d = D.bodies[k], by = (R.show.joints[d.name] || 0) * DEG * (d.side < 0 ? -1 : 1);
      turns[k] = d.parent < 0 ? R.show.whole * DEG : turns[d.parent] + by;
    }
    const [cx, cy] = centreOf(s, s.x, s.y);
    solver.place(cx + D.hips[0], cy - view.y + D.hips[1] + (R.show.up || 0), turns);
    R.centre = [cx, cy];
    toPose(s, false);
    rig.set(Qr, Tr); rig.solve();
  }
  // ---- her tail as a chain, held by its end (round 12, third; FLOAT.tail says what each number is and why) ----
  // Made as his finger takes her by ring `ring`: its points on her tail as it is drawn just then (stage units), at even
  // lengths along it from her seat to his finger (FLOAT.tail.links over her whole tail, at least six up to his finger)
  // and on to its end. Point 0 is her seat's own (the solver's: her body), the one at his finger is held there.
  function makeRope(ring) {
    const T0 = F.tail, all = R.tailAll, rings = all.length, arcs = new Float64Array(rings);
    for (let i = 1; i < rings; i++) arcs[i] = arcs[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]);
    const L = arcs[rings - 1] || 1, grip = arcs[ring], below = clamp(Math.round(T0.links * grip / L), 6, T0.links), above = Math.round(T0.links * (L - grip) / L);
    const n = below + above + 1, f = () => new Float64Array(n);
    const r = { n, pin: below, x: f(), y: f(), px: f(), py: f(), vx: f(), vy: f(), w: f(), len: f(), give: f(), soft: f(), rest: f(), arc: f(),
      air: T0.air, calm: T0.calm, damp: T0.damp || 0, rootDamp: T0.rootDamp || 0, feel: T0.feel || 0.05, rings: arcs, ring, L, root: null, grip: null, pull: 0 };
    for (let j = 0; j <= below; j++) r.arc[j] = grip * j / below;
    for (let j = 1; j <= above; j++) r.arc[below + j] = grip + (L - grip) * j / above;
    for (let j = 0, i = 0; j < n; j++) {                        // (on the tail as drawn)
      while (i < rings - 2 && arcs[i + 1] < r.arc[j]) i++;
      const u = clamp((r.arc[j] - arcs[i]) / ((arcs[i + 1] - arcs[i]) || 1), 0, 1);
      r.x[j] = r.px[j] = all[i][0] + u * (all[i + 1][0] - all[i][0]) + R.centre[0];
      r.y[j] = r.py[j] = all[i][1] + u * (all[i + 1][1] - all[i][1]) - view.y + R.centre[1];
    }
    // (its weights: `mass` of hers in all, thicker toward her seat (`taper`); her seat's is her body's own, and the one in
    // his fingers does not move)
    const M = D.bodies.reduce((m, d) => m + d.mass, 0), weight = M * (P.hold.gravity || P.gravity);
    let sum = 0;
    for (let j = 1; j < n; j++) { r.w[j] = ((r.arc[j] - r.arc[j - 1]) + (j < n - 1 ? r.arc[j + 1] - r.arc[j] : 0)) / 2 * (1 - T0.taper * r.arc[j] / L) ** 2; sum += r.w[j]; }
    for (let j = 1; j < n; j++) r.w[j] = j === r.pin ? 0 : sum / (T0.mass * M * r.w[j]);
    for (let j = 1; j < n; j++) r.len[j] = r.arc[j] - r.arc[j - 1];
    // (each link gives `stretch` of its length under her whole weight: a few hundredths in a yank)
    for (let j = 1; j < n; j++) r.give[j] = T0.stretch * r.len[j] / weight;
    // (its bending stiffness: a rod's grows as the fourth power of its thickness, and hers thins by `thin` from her seat to
    // its end: so much stiffer at her seat than at its end. How stiff at her seat: under her weight, a rod bends from where
    // it leaves her into the line of the pull over about `reach` of its length (sqrt(stiffness / pull)): the curve where it
    // leaves her. For each joint, its stiffness over the length it stands for.)
    const EI0 = (T0.reach * L) ** 2 * weight, EI = (a) => EI0 * (1 - T0.thin * clamp(a / L, 0, 1)) ** 4;
    const k = (j) => EI(r.arc[j]) / ((r.len[j] + r.len[Math.min(j + 1, n - 1)]) / 2);
    // (each joint bent by itself so that, with nothing pulling it, her tail from her seat to his fingers lies in an S: it
    // leaves her seat and comes into his fingers the same way and bows out `curl` / 2 degrees between, first one way and
    // then the other, the way it curls just now: a living tail's own shape, held by its muscles (a cat's hangs in an S or a
    // hook). An S, not a C: a C as stiff as this would hold her off to one side under his finger. Past his fingers it is
    // straight by itself.)
    let way = 0;
    for (let j = 1; j < n - 1; j++) {
      const ax = r.x[j] - r.x[j - 1], ay = r.y[j] - r.y[j - 1], bx = r.x[j + 1] - r.x[j], by = r.y[j + 1] - r.y[j];
      way += Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
    }
    const bow = (way < 0 ? -1 : 1) * T0.curl * DEG / 2;
    for (let j = 1; j < n - 1; j++) { r.rest[j] = j < r.pin ? bow * Math.PI / grip * Math.cos(Math.PI * r.arc[j] / grip) * (r.len[j] + r.len[j + 1]) / 2 : 0; r.soft[j] = 1 / k(j); }
    // (its first link leaves her seat as her spine goes on (a tail is the end of the spine), turned `side` of the way to
    // where it leaves it as she stands just now (her tail's own life hangs it to one side), `stiff` times as stiff as the
    // tail just past it: her tail's root, which carries her. The link under his fingers points down out of them, softly:
    // fingers that pinch it hold `pinch` of her weight times her tail's length for each radian it is turned in them, far
    // too little to hold her off to one side under them.)
    const seatBody = R.hold ? R.hold.body : 0, spine = wrap(D.bodies[seatBody].along + Math.PI), drawn = wrap(Math.atan2(r.y[1] - r.y[0], r.x[1] - r.x[0]) - solver.S[seatBody].a);
    r.root = { a: wrap(spine + (T0.side ?? 1) * wrap(drawn - spine)), give: 1 / (T0.stiff * k(1)) };
    if (r.pin > 0) r.grip = { a: -Math.PI / 2, give: 1 / (T0.pinch * weight * L) };
    // (what the solver works with: the unknowns (her seat's body's place and turn, then two for each point that moves),
    // the rules (each link, each joint, the root, the grip), and room for its numbers: ragdoll-solver.js ropeHold)
    r.dof = new Int32Array(n).fill(-1);
    let D0 = 3;
    for (let j = 1; j < n; j++) if (j !== r.pin) { r.dof[j] = D0; D0 += 2; }
    r.D = D0; r.m = (n - 1) + (n - 2) + 1 + (r.grip ? 1 : 0);
    r.J = new Float64Array(r.m * r.D); r.A = new Float64Array(r.m * r.m); r.b = new Float64Array(r.m); r.C = new Float64Array(r.m); r.al = new Float64Array(r.m);
    r.lam = new Float64Array(r.m); r.Wd = new Float64Array(r.D); r.dq = new Float64Array(r.D);
    for (let j = 1; j < n; j++) if (r.dof[j] >= 0) { r.Wd[r.dof[j]] = r.w[j]; r.Wd[r.dof[j] + 1] = r.w[j]; }
    r.pull = weight; r.weight = weight;
    const b = solver.S[0];
    for (let j = 1; j < n; j++) { r.vx[j] = b.vx; r.vy[j] = b.vy; }      // (it moves as her seat does as he takes it)
    return r;
  }
  // ---- her tail: left behind by what the throw does to her ----
  // points: its rings in her picture's space, as her tail's own life has just set them (THREE.Vector3 each). What is
  // added: each ring is a weight on a spring, softer toward the tip; it feels how her picture is thrown about the
  // stage (her tail's own springs see only how she moves inside her picture) and droops when she is not upright.
  // Returns whether anything was added (her tail's skin then has to be made again).
  const T = { e: null, v: null, len: null, live: false };
  function tail(points, dt) {
    const rings = points.length;
    if (!T.e) { T.e = new Float64Array(rings * 2); T.v = new Float64Array(rings * 2); T.len = new Float64Array(rings); }
    const busy = R.state !== 'off';
    // (round 12, T3: ON A WALL OR THE CEILING her canvas is turned on the screen (her.js placeCanvas: host.now().roll)
    // while her tail's rings are her picture's own, not turned. Her bodies, for a press, are told her space as the
    // screen has it; her tail was not: a press on the drawn end of her tail looked for it 105 to 161 pixels away and took
    // nothing. So, while her own life has her, the rings a press is looked up among are turned as the screen has them,
    // about her canvas's middle (0, view.y). In his hand her picture is level again (her.js takenUp): nothing to turn.)
    const roll = floating && !busy ? host.now().roll || 0 : 0, rc = Math.cos(roll), rs = Math.sin(roll);
    const seenX = (p) => rc * p.x - rs * (p.y - view.y), seenY = (p) => view.y + rs * p.x + rc * (p.y - view.y);
    // (the floating Kaze: where her tail leaves her, for a press there: FLOAT.tail)
    if (floating) { R.tailRoot = []; for (let i = 0; i < Math.min(F.tail.rings, rings); i++) R.tailRoot.push([seenX(points[i]), seenY(points[i])]); }
    const cord = floating && R.byTail && R.state === 'held' && R.hold && !R.lunge ? R.byTail : null;      // (his finger has her tail: FLOAT.tail)
    if (!busy && !T.live) {
      if (floating) { if (!R.tailAll || R.tailAll.length !== rings) R.tailAll = Array.from({ length: rings }, () => [0, 0]); for (let i = 0; i < rings; i++) { R.tailAll[i][0] = seenX(points[i]); R.tailAll[i][1] = seenY(points[i]); } }
      return false;
    }
    if (dt > 0) {
      const lean = busy ? R.lean : 0, feel = busy ? P.tail.feel : 0;
      let ax = -R.acc[0] * feel, ay = -R.acc[1] * feel;
      const big = Math.hypot(ax, ay);
      if (big > P.tail.most) { ax *= P.tail.most / big; ay *= P.tail.most / big; }
      // (floating: her tail's own shape is first turned back by her lean, below, so it needs no droop by her lean; it
      // sags by its own weight instead, straight down the picture: FLOAT.tail.sag)
      if (floating && F.tail.hang > 0) ay -= F.tail.sag * (busy ? 1 : 0);
      else { ax += P.tail.droop * -Math.sin(lean) * (busy ? 1 : 0); ay += P.tail.droop * (Math.cos(lean) - 1) * (busy ? 1 : 0); }
      const steps = Math.max(1, Math.ceil(dt * 240)), h = dt / steps;
      let most = 0;
      for (let i = 1; i < rings && !cord; i++) {
        const k = i / (rings - 1), w = P.tail.root * (P.tail.tip / P.tail.root) ** k, brake = 2 * P.tail.damp * w, o = i * 2, share = k * k * (3 - 2 * k);
        for (let j = 0; j < steps; j++) {
          T.v[o] += h * (-w * w * T.e[o] - brake * T.v[o] + ax * share); T.v[o + 1] += h * (-w * w * T.e[o + 1] - brake * T.v[o + 1] + ay * share);
          T.e[o] += h * T.v[o]; T.e[o + 1] += h * T.v[o + 1];
        }
        const far = Math.hypot(T.e[o], T.e[o + 1]), reach = 0.5 * k;      // (never further than the tail could swing)
        if (far > reach) { T.e[o] *= reach / far; T.e[o + 1] *= reach / far; }
        most = Math.max(most, far, 0.02 * Math.hypot(T.v[o], T.v[o + 1]));
      }
      T.live = busy || most > 2e-4 || !!cord;
      if (!T.live) { T.e.fill(0); T.v.fill(0); return false; }
    }
    // (floating: her tail hangs by the picture's down, not by her hips'. Its own life (her.js TAIL_LIVE) holds it as it
    // stands from her seat, by her tail bone; tipped with her hips, held by a hand, it stood out sideways or up (61 to
    // 65 degrees from her body's down, 102 to 122 from the picture's). So it is turned back about its root by her lean,
    // none of it at the root (it stays fused to her seat) and all of it from FLOAT.tail.from along it on: it hangs from
    // her seat as it hangs while she stands, and its springs above swing it and leave it behind.)
    // (round 12: taken off a wall or the ceiling, R.lean0, she is tipped from the first picture on: it comes round from
    // how it stood then, over FLOAT.tail.round)
    const came = R.lean0 && F.tail.round > 0 ? ease(Math.min(1, (R.time - R.took) / F.tail.round)) : 1;
    const back = floating && busy && F.tail.hang > 0 ? -(came < 1 ? (1 - came) * wrap(R.lean - R.lean0) + came * R.lean : R.lean) * F.tail.hang : 0;
    if (Math.abs(back) > 1e-6) {
      const o = points[0];
      for (let i = 1; i < rings; i++) {
        const k = i / (rings - 1), u = Math.min(1, k / F.tail.from), a = back * u * u * (3 - 2 * u), c = Math.cos(a), sn = Math.sin(a);
        const dx = points[i].x - o.x, dy = points[i].y - o.y;
        points[i].x = o.x + c * dx - sn * dy; points[i].y = o.y + sn * dx + c * dy;
      }
    }
    for (let i = 1; i < rings; i++) T.len[i] = points[i].distanceTo(points[i - 1]);
    // (round 12, third, by her tail's end: every ring of it lies on her tail's CHAIN (makeRope), at its own length along
    // it, on a smooth curve through the chain's points (Catmull-Rom): it bends where the chain bends, the ring he holds is
    // AT his finger, and what is past his finger is the chain's too. Where it leaves her it is laid onto her seat as drawn
    // (what her seat's drawing and her bodies' differ by, less and less of it up to his finger). It is written as what her
    // tail's springs have added (T.e), so that, let go, it swings back into its own shape from there instead of jumping.
    // (Until then, round 12 second: drawn straight from her seat to his finger, and shorter if his finger came nearer.)
    if (cord && R.rope) {
      const r = R.rope, ox = -R.centre[0], oy = view.y - R.centre[1], at = solver.at(solver.S[R.hold.body], R.hold.lx, R.hold.ly, [0, 0]), last = r.n - 1;
      const X = (j) => (j < 0 ? 2 * X(0) - X(1) : j > last ? 2 * X(last) - X(last - 1) : (j ? r.x[j] : at[0]) + ox);
      const Y = (j) => (j < 0 ? 2 * Y(0) - Y(1) : j > last ? 2 * Y(last) - Y(last - 1) : (j ? r.y[j] : at[1]) + oy);
      const dx0 = points[0].x - X(0), dy0 = points[0].y - Y(0), grip = r.arc[r.pin];
      let j = 0;
      for (let i = 1; i < rings; i++) {
        const a = r.rings[Math.min(i, r.rings.length - 1)];
        while (j < last - 1 && r.arc[j + 1] < a) j++;
        const u = clamp((a - r.arc[j]) / ((r.arc[j + 1] - r.arc[j]) || 1), 0, 1), u2 = u * u, u3 = u2 * u;
        const c0 = -0.5 * u3 + u2 - 0.5 * u, c1 = 1.5 * u3 - 2.5 * u2 + 1, c2 = -1.5 * u3 + 2 * u2 + 0.5 * u, c3 = 0.5 * u3 - 0.5 * u2, share = a < grip ? 1 - a / grip : 0;
        const x = c0 * X(j - 1) + c1 * X(j) + c2 * X(j + 1) + c3 * X(j + 2) + dx0 * share, y = c0 * Y(j - 1) + c1 * Y(j) + c2 * Y(j + 1) + c3 * Y(j + 2) + dy0 * share;
        T.e[i * 2] = x - points[i].x; T.e[i * 2 + 1] = y - points[i].y; T.v[i * 2] = T.v[i * 2 + 1] = 0;
      }
      T.live = true;
    }
    for (let i = 1; i < rings; i++) { points[i].x += T.e[i * 2]; points[i].y += T.e[i * 2 + 1]; }
    // (it lies on the floor and against the walls as she does: the stage's edges, in her picture's space)
    const wd = world(), x0 = 0.015 - R.centre[0], x1 = wd.w - 0.015 - R.centre[0], y0 = 0.015 - R.centre[1] + view.y, y1 = wd.h - 0.015 - R.centre[1] + view.y;
    // (not while his finger has her tail: it is laid from her seat to his finger, a few hundredths longer or shorter than it is)
    for (let pass = 0; pass < 2 && !cord; pass++) {
      if (busy) for (let i = 1; i < rings; i++) { points[i].x = clamp(points[i].x, x0, x1); points[i].y = clamp(points[i].y, y0, y1); }
      for (let i = 1; i < rings; i++) {                         // it cannot stretch
        const dx = points[i].x - points[i - 1].x, dy = points[i].y - points[i - 1].y, dz = points[i].z - points[i - 1].z, far = Math.hypot(dx, dy, dz);
        if (far > T.len[i] && far > 1e-9) { const k = T.len[i] / far; points[i].x = points[i - 1].x + dx * k; points[i].y = points[i - 1].y + dy * k; points[i].z = points[i - 1].z + dz * k; }
      }
    }
    if (busy && !cord) for (let i = 1; i < rings; i++) points[i].y = Math.max(points[i].y, y0);
    // (the floating Kaze: how far under her hips her tail hangs, its arrowhead included: it too stays off the bottom edge)
    if (floating && busy) { let low = Infinity; for (let i = 0; i < rings; i++) low = Math.min(low, points[i].y); R.tailRel = low - 0.05 - (R.hips[1] - R.centre[1] + view.y); }
    // (every ring's place in her picture, for a press on her tail: FLOAT.tail; and where the ring his finger has is drawn)
    if (floating) {
      if (!R.tailAll || R.tailAll.length !== rings) R.tailAll = Array.from({ length: rings }, () => [0, 0]);
      for (let i = 0; i < rings; i++) { R.tailAll[i][0] = seenX(points[i]); R.tailAll[i][1] = seenY(points[i]); }      // (turned as the screen has them while her own life has her on a wall: roll)
      R.tailGrip = cord ? [points[Math.min(cord.ring, rings - 1)].x + R.centre[0], points[Math.min(cord.ring, rings - 1)].y - view.y + R.centre[1]] : null;
    }
    return true;
  }
  // ---- for the page's own look at it (her.html?ragdoll=1&bones=1): her bodies drawn over the stage ----
  // (always: the floor she stands on, as a faint line; bones: her bodies as well)
  function draw(ctx, bones = true) {
    const s = host.now(), X = (x) => x * s.ppu, Y = (y) => s.floor - y * s.ppu, p = [0, 0];
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(160, 200, 255, 0.28)';
    ctx.beginPath(); ctx.moveTo(0, Math.round(s.floor) + 0.5); ctx.lineTo(s.w, Math.round(s.floor) + 0.5); ctx.stroke();
    if (!bones || (R.state === 'off' && !R.show)) return;
    solver.S.forEach((b, k) => {
      const d = D.bodies[k];
      ctx.strokeStyle = k === (R.hold && R.hold.body) ? '#ffd24a' : 'rgba(255, 120, 120, 0.9)';
      ctx.beginPath();
      for (let i = 0; i < d.hull.length; i += 2) { solver.at(b, d.hull[i], d.hull[i + 1], p); if (i) ctx.lineTo(X(p[0]), Y(p[1])); else ctx.moveTo(X(p[0]), Y(p[1])); }
      ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = 'rgba(120, 255, 160, 0.7)';
      for (let i = 0; i < d.rounds.length; i += 3) { solver.at(b, d.rounds[i], d.rounds[i + 1], p); ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), d.rounds[i + 2] * s.ppu, 0, 7); ctx.stroke(); }
      solver.at(b, d.joint[0], d.joint[1], p);
      ctx.fillStyle = '#fff'; ctx.fillRect(X(p[0]) - 2, Y(p[1]) - 2, 4, 4);
    });
    if (R.hold) { solver.at(solver.S[R.hold.body], R.hold.lx, R.hold.ly, p); ctx.strokeStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(X(p[0]), Y(p[1])); ctx.lineTo(X(R.was[0]), Y(R.was[1])); ctx.stroke(); }
  }
  return {
    pose, tail, down, move, up, draw,
    get active() { return R.state !== 'off' || !!R.show; },
    get busy() { return R.state !== 'off'; },
    get floats() { return floating; },
    // Where she is in all this. The test: 'off' (her own motion has her) | 'held' | 'air' | 'down' (she lies) | 'rise'.
    // Floating: 'rest' (at her post) | 'held' | 'bite' (held, her bite winding up) | 'air' (falling or flying) | 'out'
    // (glitching away) | 'right' (placed, righting herself).
    state() { return !floating ? R.state : R.state === 'off' ? 'rest' : R.state === 'held' && R.biting !== null ? 'bite' : R.state; },
    // her canvas's place on the stage (whole CSS pixels): where her bodies have her; floating at her post, where that
    // puts it; in the test, while her own motion has her, null (her.js keeps it then)
    place() {
      const s = host.now();
      if (R.state === 'off' && !R.show) return floating ? postPlace(s, postNow(s)) : null;
      return placeOf(s, R.centre[0], R.centre[1]);
    },
    // where she stands once she has got up (her canvas's left edge), told once; floating: once she is back at a post
    // and FLOAT.after.wait has gone by
    landed() {
      if (floating && (!R.done || R.state !== 'off' || R.time < R.done.at)) return null;
      const d = R.done; R.done = null; return d;
    },
    // her face while her bodies have her: [eyes, mouth] (floating: FLOAT.face says which when)
    face(t) {
      if (floating) {
        // (held: HER OWN EYES, her open eye drawing, which blinks as it always does; angry by her mouth and her brow
        // (the third entry, 'angry', for a head that draws its brows apart: the viewer's). Until 20 Nov, round 11,
        // the eyes were 'wide' for the fright and 'angry' after it, a squeezed, slanted drawing; Albert: "it feels like
        // you just weirded her eyes out, and the eyes just don't look good when you hold her". FLOAT.face.held.)
        if (R.state === 'held') {
          const eyes = F.face.held;
          // (round 12: her mouth is what her move or her bite says it is: makeStruggle; else open in a move, flat hanging)
          // (... and in her bite, how much larger than its drawing her open mouth is shown: the fourth entry, FLOAT.bite.big)
          // (round 12, second: 'bite' and 'clench' are her mouths with her teeth, in the way FLOAT.bite.teethWay names)
          const said = struggle.mouth, teeth = said === 'bite' || said === 'clench', mouth = said === 'bite' ? 'bite' + ((F.bite.openWay || 0) + 1) : teeth ? said + ('ABC'[F.bite.teethWay] || 'C') : said;
          if (R.biting !== null) return [eyes, mouth || 'flat', 'angry', teeth ? struggle.big : 1];
          // (round 12, third: held by her tail's end she is furious: her brow angry from the first moment, and between her
          // hisses her teeth bared all the while, a snarl (FLOAT.tail.fury.snarl: its size); never her flat mouth there)
          const fury = R.byTail && F.tail.fury;
          if (t - R.since < F.face.caught && !struggle.acting) return [eyes, 'round', fury ? 'angry' : null];
          if (fury && !said) return [eyes, 'clench' + ('ABC'[F.bite.teethWay] || 'C'), 'angry', fury.snarl];
          return [eyes, mouth || 'flat', 'angry', teeth ? struggle.big : 1];
        }
        if (R.state === 'air' || R.state === 'out') {
          // (kaze-behaviour-11, 1 Dec 2026, night: her fright's wide eyes only for the first F.face.fright s of a flight, then her own open
          // eyes; until then wide all through it. Albert: "redo it so her eyes are always ... the same size as they are at rest")
          if (R.why === 'bite') return t - R.bit < F.bite.grin ? ['happy', 'smirk'] : [t - R.bit < F.bite.grin + F.face.fright ? 'wide' : 'open', 'round'];      // (her own smirk: 'slit', her teeth in a wide lens, was part of the grin he called a joker's)
          return t - R.winced < F.face.wince ? ['closed', 'flat'] : [t - R.air < F.face.fright ? 'wide' : 'open', 'open'];
        }
        return R.state === 'right' ? ['half', 'flat'] : null;
      }
      if (R.state === 'held') return t - R.since < 0.45 ? ['wide', 'round'] : ['angry', 'flat'];
      if (R.state === 'air') return [t - R.since < F.face.fright ? 'wide' : 'open', t - R.hit < 0.25 ? 'wide' : 'open'];      // (kaze-behaviour-11: wide only at first)
      if (R.state === 'down') return ['closed', 'flat'];
      if (R.state === 'rise') return ['half', 'flat'];
      return null;
    },
    // What there is to draw beside her just now (her.js draws it with her own drawn effects), in her picture's space:
    // { kind: 'hit', x, y, speed, way, n, arc } a knock on the floor or an edge, or her bite (way: the direction away
    // from it, radians; n strokes over an arc of so many radians: nothing is 7 over 2.5);
    // { kind: 'star', x, y, turn } a star by her head while she lies after a hard landing (three, one after another);
    // { kind: 'glitch', level } her hologram torn that much in this picture (floating: while her glitch takes her away).
    effects(t) {
      const out = [];
      if (floating) {
        // (the page asked for a move with her glitch: torn for a quarter of a second where she is, then there)
        if (R.hop && R.state === 'off') {
          if (t < R.hop.at) out.push({ kind: 'glitch', level: F.teleport.glitch[0] });
          else {
            const s = host.now(), from = [...postNow(s)];
            R.post = R.hop.to; R.hop = null;
            out.push({ kind: 'glitch', level: F.teleport.glitch[1] });
            tell({ type: 'teleport', from, to: [R.post[0], R.post[1]] });
            tell(restEvent(s));
          }
        }
        if (R.state === 'out') out.push({ kind: 'glitch', level: F.teleport.glitch[0] });
        else if (R.tear !== null && R.state === 'held') out.push({ kind: 'glitch', level: F.teleport.glitch[0] });      // (round 12, third: her bite's glitch, torn where she is: leap)
        else if (R.glitch) { out.push({ kind: 'glitch', level: R.glitch }); R.glitch = 0; }
        for (const e of R.fx) out.push({ kind: 'hit', act: e.act, x: e.x - R.centre[0], y: e.y - R.centre[1] + view.y, speed: e.speed, way: e.way, n: e.n, arc: e.arc, life: e.life, tear: e.tear });      // (tear false: her own slap does not tear her hologram)
        R.fx.length = 0;
        return out;
      }
      if (R.struck) { const [, x, y, speed, nx, ny] = R.struck; out.push({ kind: 'hit', act: 'floor', x: x - R.centre[0], y: y - R.centre[1] + view.y, speed, way: Math.atan2(ny, nx) }); R.struck = null; }
      if (R.state !== 'down') R.stars = 0;
      else if (solver.state.hardest >= P.show.dizzy && R.stars < 3 && t - R.since >= 0.08 + 0.22 * R.stars) {
        const head = solver.S[2], angle = 2.2 - 1.5 * R.stars + R.lean;
        out.push({ kind: 'star', x: head.x + 0.24 * Math.cos(angle) - R.centre[0], y: head.y + 0.24 * Math.sin(angle) - R.centre[1] + view.y, turn: 0.5 * R.stars });
        R.stars++;
      }
      return out;
    },
    // is the pointer on her? (stage pixels; for the pointer's shape. Only asked while her motion has her.)
    over(px, py) {
      if (R.state !== 'off' || R.show) return R.state !== 'rise';
      const s = host.now(), [x, y] = toStage(s, px, py);
      fromPose(s);
      if (solver.pick(x, y, P.hold.near[0] / s.ppu)) return true;
      // (round 12, second: on her tail, which a press takes her by: FLOAT.tail)
      return !!(floating && R.tailAll && R.tailAll.some(([tx, ty], i) => Math.hypot(x - R.centre[0] - tx, y + view.y - R.centre[1] - ty) <= P.hold.near[0] / s.ppu + F.tail.thick + (i === R.tailAll.length - 1 ? F.tail.spade : 0)));
    },
    // Where a part of her is on the stage just now (stage pixels), for a script that presses on it: its middle, or the
    // place `along` its length (0 at its joint, 1 at its end: 'shinL', 1.05 is her left foot; 'head', 1 the top of her
    // head) and `across` it (units, to the left of the way from its joint to its end).
    where(name, along = null, across = 0) {
      const s = host.now(), k = D.bodies.findIndex((d) => d.name === name);
      // ('tail', along: a place on her tail, 0 where it leaves her, 1 at its last ring (its arrowhead begins there))
      if (name === 'tail' && R.tailAll) {
        if (R.state === 'off' && !R.show) fromPose(s);
        const u = clamp(along ?? 1, 0, 1) * (R.tailAll.length - 1), i = Math.min(R.tailAll.length - 2, Math.floor(u)), f = u - i, a = R.tailAll[i], b = R.tailAll[i + 1];
        return toPixels(s, a[0] + f * (b[0] - a[0]) + R.centre[0], a[1] + f * (b[1] - a[1]) - view.y + R.centre[1]);
      }
      if (k < 0) return null;
      if (R.state === 'off' && !R.show) fromPose(s);
      if (along === null) return [solver.S[k].x * s.ppu, s.floor - solver.S[k].y * s.ppu];
      const d = D.bodies[k], c = Math.cos(d.along), sn = Math.sin(d.along), p = solver.at(solver.S[k], d.joint[0] + c * d.length * along - sn * across, d.joint[1] + sn * d.length * along + c * across, [0, 0]);
      return toPixels(s, p[0], p[1]);
    },
    // what she does once she is up again after a real throw: one of her own gestures, by chance (her.js plays it);
    // floating: once she is back at a post, by what took her from the last one (FLOAT.after), with a chance of her own
    // (behaviour round: why, a row of FLOAT.after asked by name instead of what took her: 'cut', after a mad hold, her.js MAD)
    after(pick, why) {
      if (floating) { const list = F.after[why && F.after[why] ? why : R.said] || [null]; return list[Math.floor(chance() * list.length)]; }
      const name = P.after[Math.floor(pick() * P.after.length)];
      return R.last && R.last.speed > 2.5 ? name : null;
    },
    show(joints, whole = 0, up = 0) { R.show = joints ? { joints, whole, up } : null; },
    // from the beginning (a capture starts her life again): nothing has her, and her chance begins again. Her post stays.
    reset() {
      R.state = 'off'; R.hold = null; R.show = null; R.blend = 0; R.done = null; R.throws = 0; R.broke = 0; R.vel = [0, 0]; R.acc = [0, 0]; R.struck = null; R.stars = 0; R.owed = 0; R.last = null;
      Object.assign(R, { lunge: null, lungeAt: null, teeth: null }); solver.state.drag.fill(0);      // (round 12: no bite is under way, no joint is driven)
      if (T.e) { T.e.fill(0); T.v.fill(0); T.live = false; }
      chance.seed(20261120);
      Object.assign(R, { anger: null, did: null, didLast: null, planned: null });      // (round 12, second: no hold before this one)
      Object.assign(R, { rope: null, tear: null, acted: 0, biteDue: Infinity, mad: false });      // (round 12, third; behaviour round: FLOAT.biting)
      Object.assign(R, { stick: null, onto: null, why: null, finger: null, snapAt: Infinity, biting: null, bitten: false, bit: -9, winced: -9, glitch: 0, hop: null, said: null, low: [Infinity, Infinity], tailRel: null, hit: 0, air: 0, pin: [0, 0] });
      R.pull = 'floor'; R.outBy = null; solver.state.toward = null;      // (round 12, UPDATE 30)
      R.fx.length = 0; solver.state.aim.fill(0); solver.state.pull.fill(1);
    },
    // her chance from another beginning (for checks: other holds than reset()'s one)
    seed(n) { chance.seed(n); },
    // ---- the floating Kaze: for the page ----
    // her post: [x, y], stage pixels (the middle of her canvas). post(x, y) puts her there (kept on the stage; while
    // something has her, it is where she will be taken from); how 'glitch': with her glitch, as a teleport, if she rests.
    post(x, y, how) {
      const s = host.now();
      if (x === undefined) return [...postNow(s)];
      const to = keepPost(s, x, y);
      if (how === 'glitch' && R.state === 'off') R.hop = { at: R.time + 0.25, to };
      else { R.post = to; R.hop = null; if (R.state !== 'off' && R.state !== 'right') R.postWas = [to[0], to[1]]; }
      return [to[0], to[1]];
    },
    // what her picture needs while she floats at her post, and where her canvas stands then: as the `rest` event tells them
    box() { const e = restEvent(host.now()); return { post: e.post, box: e.box, canvas: e.canvas }; },
    // she bites now: its winding up begins, the snap comes FLOAT.bite.wind later (true: she is held and was not yet winding up)
    bite() {
      if (!floating || R.state !== 'held' || R.biting !== null) return false;
      R.snapAt = R.time + F.bite.wind;
      return true;
    },
    // (round 14, her high, her.js HIGH: she drops off a wall or the ceiling by herself. Her bodies take her from the pose she has,
    // as his grab does up there (down(): fromPose and how she is turned), nothing holds her, and she falls to her floor whatever her
    // gravity says, as one let go: the same fall, glitch and landing as ever (after it no gesture: FLOAT.after.slip). The page is
    // told 'drop' with slip: true. True: she was resting and now falls.)
    slip() {
      if (!floating || R.state !== 'off' || R.show) return false;
      const s = host.now(), t = R.time;
      fromPose(s);
      const turned = wrap(solver.S[0].a);
      R.lean0 = Math.abs(turned) > 0.5 ? turned : 0; R.took = t; R.postWas = [...postNow(s)];
      Object.assign(R, { finger: null, bitten: false, biting: null, hop: null, done: null, pin: [0, 0], stick: null, onto: null, anger: null, hold: null, gripped: null,
        lunge: null, lungeAt: null, teeth: null, rope: null, byTail: null, tailAt: null, tear: null, blend: 0, pull: 'floor', outBy: null, why: 'slip', air: t, last: { speed: 0, at: t } });
      solver.state.toward = null; solver.state.aim.fill(0); solver.state.pull.fill(1); solver.state.drag.fill(0); solver.state.hardest = 0;
      R.poseTop = undefined; solver.state.topReach = 0;      // (kaze-behaviour-18: her drawn reach anew from her first pose of it: afloat)
      if (solver.state.loose) solver.state.loose.clear();
      go('air', t);
      tell({ type: 'drop', slip: true, speed: 0, vx: 0, vy: 0, pull: 'floor' }, t);
      return true;
    },
    // an angry action of hers now, whatever her chance says: 'slap' | 'scratch' | 'push' | 'bite' (true: she is held and
    // can do that as she is held; for films and checks)
    anger(kind) { return floating ? angry(kind, R.time) : false; },
    // events (see the top of this file); returns a call that stops them
    // (round 12, FLOAT.teleport.stick: onto(): the edge her glitch has just taken her onto and where she struck it,
    // { edge: 'top' | 'left' | 'right', x, y } (stage pixels), told once; null: her floor. sticking: while she flies or
    // glitches away, the edge her glitch is going to take her onto; null: her floor.)
    onto() { const o = R.onto; R.onto = null; return o; },
    get sticking() { return R.stick ? R.stick.edge : null; },
    // (kaze-app-12, FLOAT.teleport.back, for checks: the cooldown's length (a number sets it; 0: as until 2 Dec), the throws left, where from)
    pullBack(n) { if (Number.isFinite(n)) F.teleport.back = Math.max(0, Math.round(n)); return { back: F.teleport.back, cool: R.cool, from: R.from }; },
    on(listener) { listeners.push(listener); return () => { const i = listeners.indexOf(listener); if (i >= 0) listeners.splice(i, 1); }; },
    // For checks: the finger's place and the place of her PICTURE that it took hold of (stage pixels: the point of her
    // skin's bone as her.js has posed it just now), and how far apart they are; null while nothing holds her.
    grip() {
      if (!R.hold) return null;
      // (round 12, second, by her tail's end: his finger, and where the ring of her tail it took is drawn)
      // (round 12, third: and where her seat is (the chain's point 0, which her picture is laid on), and the chain's points)
      if (R.byTail && R.tailGrip && !R.lunge) { const s = host.now(), finger = toPixels(s, R.pointer[0], R.pointer[1]), point = toPixels(s, R.tailGrip[0], R.tailGrip[1]); return { finger, point, far: Math.hypot(point[0] - finger[0], point[1] - finger[1]), tail: true, ring: R.byTail.ring, cord: R.byTail.len * s.ppu,
        seat: R.tailAt ? toPixels(s, R.tailAt[0], R.tailAt[1]) : null, chain: R.rope ? Array.from({ length: R.rope.n }, (_, j) => (j ? toPixels(s, R.rope.x[j], R.rope.y[j]) : R.tailAt ? toPixels(s, R.tailAt[0], R.tailAt[1]) : null)) : null, rest: R.rope ? Array.from(R.rope.arc, (a) => a * s.ppu) : null, pin: R.rope ? R.rope.pin : null,
        pull: R.rope && R.rope.weight ? R.rope.pull / R.rope.weight : null }; }      // (round 12, T3: what her tail's root carries, a share of her weight)
      const s = host.now(), d = D.bodies[R.hold.body], bone = carrier[R.hold.body], o = bone * 12, sk = rig.skin;
      // (the place on her body as she stood when her bodies were made, then on her resting body, then where her bone has it now)
      const dx = d.home[0] + R.hold.lx - skin0[o + 3], dy = d.home[1] + R.hold.ly - skin0[o + 7], dz = WP[bone * 3 + 2] - skin0[o + 11];
      const rx = skin0[o] * dx + skin0[o + 4] * dy + skin0[o + 8] * dz, ry = skin0[o + 1] * dx + skin0[o + 5] * dy + skin0[o + 9] * dz, rz = skin0[o + 2] * dx + skin0[o + 6] * dy + skin0[o + 10] * dz;
      const x = sk[o] * rx + sk[o + 1] * ry + sk[o + 2] * rz + sk[o + 3], y = sk[o + 4] * rx + sk[o + 5] * ry + sk[o + 6] * rz + sk[o + 7], z = sk[o + 8] * rx + sk[o + 9] * ry + sk[o + 10] * rz + sk[o + 11];
      const m = s.m, X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13];
      // (round 12: in her bite's dart his hold is her mouth's, on its way onto his finger: `finger` is where it is just then)
      const tip = R.lungeAt || R.pointer;
      const at = placeOf(s, R.centre[0], R.centre[1]), point = [at[0] + s.cw / 2 + X * s.ppu, at[1] + s.ch / 2 - (Y - view.y) * s.ppu], finger = toPixels(s, tip[0], tip[1]);
      return { finger, point, far: Math.hypot(point[0] - finger[0], point[1] - finger[1]) };
    },
    // for checks: what she is doing, where her bodies are, how hard she last hit, whether a number ever went wrong;
    // floating: her post, what holds her, her middle and its speed (stage pixels, y down), how high over the bottom edge
    // her lowest point is (pixels: now, and as far ahead as was last looked)
    info: () => {
      const s = host.now(), mid = solver.middle([0, 0, 0, 0]), low = R.state === 'off' || R.state === 'right' ? null : lowest(0);
      return { state: R.state, since: R.since, hips: [...R.hips], centre: [...R.centre], hardest: solver.state.hardest, throws: R.throws, broke: R.broke || 0, lie: R.lie,
        turns: Array.from(solver.turns(new Float64Array(N))), bodies: solver.S.map((b) => [b.x, b.y, b.a, b.vx, b.vy, b.w]),
        post: R.post ? [...R.post] : null, postWas: R.postWas ? [...R.postWas] : null, why: R.why, held: R.hold ? (R.byTail ? 'tail' : D.bodies[R.hold.body].name) : null, snapAt: R.snapAt, biting: R.biting, burst: struggle ? struggle.burst : 0, move: struggle && R.state === 'held' ? struggle.move : null, teeth: R.teeth ?? null, anger: R.anger ? { ...R.anger } : null, did: R.did, didLast: R.didLast, type: struggle ? struggle.type : null,
        middle: [mid[0] * s.ppu, s.floor - mid[1] * s.ppu, mid[2] * s.ppu, -mid[3] * s.ppu], low: low ? low[0] * s.ppu : null, lowAhead: Number.isFinite(R.low[1]) ? R.low[1] * s.ppu : null,
        topReach: solver.state.topReach * s.ppu };      // (kaze-behaviour-18: how far her drawing reaches above her bodies, pixels: her top edge)
    },
    describe: () => D,
    numbers: P,                                                 // (the numbers it is tuned by, for trying others without loading again)
    get float() { return floating ? F : null; },
    get level() { return level; },                              // (how much she fights it: STRUGGLES)
    // (behaviour round, for checks: this hold's bite, FLOAT.biting: when it winds up (her bodies' clock; Infinity: not by itself),
    // whether the hold is a mad one, and when she was caught)
    get bitePlan() { return { due: R.biteDue, mad: R.mad, since: R.since, state: R.state }; },
    // Another level of her struggle (0, 1 or 2: STRUGGLES) from this moment on, with her as she is: nothing of her is
    // made again, and held just now she goes on in the new level's sizes at once (21 Nov: the viewer's switch, so that
    // Albert can try each level in his hand). Returns the level she has then.
    setStruggle(asked) {
      level = levelOf(asked);
      F = atLevel(level);
      if (struggle) struggle.use(F.struggle);
      return level;
    },
    names: D.bodies.map((d) => d.name),
    floor: () => host.now().floor,                              // the floor she stands on (floating: the stage's bottom edge): stage pixels from the stage's top
    limits: () => solver.limits.map((l, k) => (l ? { name: D.bodies[k].name, least: l[0] / DEG, most: l[1] / DEG } : null)).filter(Boolean),
    world,
  };
}

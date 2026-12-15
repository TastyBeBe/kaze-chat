/* The painterly look: a TEST of 16 Nov 2026 (her.js, look: 'paint'; branch test/painterly). Not her look.
 *
 * His words: "adding kind of like painterly effect on her, so she would look kind of like in the Spiderverse ...
 * clearly visible brush strokes and stuff like that, so I can see how it would look."
 * What it is made of, and why: character/research/painterly-test-2026-11-16.md. In short:
 *
 *  1. Her fill is painted, in her own palette (PAINT_GLSL). First a ground: her form in three flat tones by a light
 *     from the upper left on her RESTING body (lighter, her blue, the sheet's darker blue), the lumps of her model
 *     smoothed away. Then brush dabs over it: in every cube of `cell` units of her resting body one dab is seeded,
 *     a flat slab in the plane her skin has there, longer than wide, its far end ragged and dry the way a brush
 *     leaves it. A dab has ONE tone, chosen by which way her skin faces at its seed, and a colour a little its
 *     own. So the edges between her tones are made of strokes, and inside a tone every stroke shows.
 *     Ground and dabs ride on her skin (they are worked out from where a point rests, not from where it is on the
 *     screen): a stroke stays on her arm when her arm moves, nothing swims.
 *  2. Print between the tones: dots (Ben-Day) where a tone lies between two of the palette's, hatching in the
 *     deepest shade. They lie on her resting body too.
 *  3. The strokes are HELD: a new drawing of them every `held` 24ths of a second (3: eight a second), each a
 *     little different from the last (`boil`), while her motion itself stays as smooth as it is.
 *  4. Her ink lines stay, with a brush's uneven width (PAINT_LINE_GLSL: a hull's width varies along the line).
 *  5. A pass over the finished picture (PAINT_POST_FRAG): edges that wobble a little, and, unless the hologram is
 *     laid on top, two flat plates printed off register behind her, as on a comic page: a light one up to the left,
 *     a violet one down to the right. They also set her black outline off a dark backdrop, as the hologram's rim does.
 *     (It can also print her colour off her ink INSIDE her, which leaves a pale gap beside every line, and lay a
 *     loose pale backing all round her: both tried, both off: PAINT.plates, PAINT.halo.)
 *
 * her.js fetches this file only when look: 'paint' is asked for.
 */
import * as THREE from '/static/vendor/three.module.min.js';

export const PAINT = {
  strength: 1.3,                             // how far the paint may be from her flat blue (0: her fill as it is; 1: the palette's own tones)
  cell: 0.09,                                // one dab is seeded in every cube this wide (her units; she is 1.05 tall)
  // The strokes' timing: when they are drawn anew. His pick of 18 Nov is 'flow' with `join` 0 (A; his words: "let's go
  // with the option A, the adaptive for only the moving parts"). The three other timings he saw are kept, each by a
  // name: PAINT_TIMINGS below.
  pace: 'flow',                              // 'flow' adaptive, part by part; 'motion' on her motion's own steps (her.js `pace`); 'clock' by `held`
  far: 0.02,                                 // 'motion': how far her pose has to have gone from the drawn one (shares of her height);
                                             // 'flow': within this much of a part's way her light on it follows
  least: 2,                                  // 'motion': never sooner than this many 24ths of a second after the last drawing (2: on twos)
  // 'flow' (adaptive, 18 Nov; his words: "adaptive, but it's not just jittering randomly on her body"): nothing is drawn
  // anew all at once. Every part of her counts how far it has gone (her.js `pace`), and each stroke on it lives while
  // that part goes `life` far: it is drawn on from where the brush was set down, stays, runs dry, and the next one is
  // drawn somewhere else in its cube. The strokes of one part begin their lives at different times, so a part that
  // moves renews its strokes one after another, as fast as it moves, and a part at rest keeps them. Her light follows
  // in the same way (within `far` of a part's way), so her tones glide as she turns and hold while she stands.
  life: 0.3,                                 // 'flow': a stroke's life, as the way its part of her goes (shares of her height)
  quiet: [0.11, 0.2],                        // 'flow': a part slower than the first (shares of her height a second) is at rest; faster than the second counts in
                                             // full (while she stands idle no part of her goes faster than 0.09)
  ease: 0.12,                                // 'flow': how many seconds a part's renewal takes to follow its speed (it sets in and ends softly)
  most: 0.08,                                // 'flow': at the most this share of a stroke's life passes in a 24th of a second, however fast its part goes
  grow: [0.25, 0.3],                         // 'flow': the shares of its life in which a stroke is drawn on, and in which it runs dry
  join: 0,                                   // 'flow': every part of her also goes this share of her fastest part's way (0, his pick: each part for itself,
                                             // a part at rest holds; 0.2, the way shown beside it and kept as 'whole': all of her joins in a little when she moves)
  held: 3,                                   // 'clock': a new drawing of the strokes every this many 24ths of a second (0: one drawing for ever)
  cycle: 4,                                  // how many drawings there are: they come round again (as a drawn "boil" has three to five)
  lit: 'pose',                               // where her light is. 'pose': it stays where the viewer has it (`light`, the viewer's upper left)
                                             // whatever her pose, and each stroke's tone is read from it anew with every new drawing: her
                                             // strokes follow her light and her form. 'rest': fixed to her resting body, a stroke keeps its
                                             // tone for ever (as first filmed)
  boil: 0,                                   // how far a dab moves and turns from one drawing to the next (0: not at all; 1: 15% of a cube, 9 degrees)
  shiver: 0,                                 // how much of the wobble of her edges, and of her ink lines' width, is new in every drawing
                                             // (0: her ink and her outline hold still; 1: all of it)
  // His picks (18 Nov), the look's own numbers; each is still a switch of the page (?ink=black, ?holo=0, ?opacity=1):
  ink: 'soft',                               // her lines: 'soft' dark blue ("the dark blue outlines as I chose them before"), 'none' no outlines, anything else black
  holo: true,                                // the hologram laid on top of the paint (false: the paint alone, with its two plates behind her)
  opacity: 0.825,                            // how strong the whole of her is, as one layer ("eighty two point five percent"; 1: not see-through)
  light: [-0.7, 0.45, 0.55],                 // where the light comes from (her right, above, in front, as she rests: the viewer's upper left)
  levels: [0.69, 0.3, -0.12, 0.13],          // the light on a plane (1: it faces the light): lighter above the first, the darker blue below
                                             // the second, the deepest below the third; the last: how wide the dotted bands between are
  seeds: 2,                                  // how many dabs are seeded in a cube (1 or 2; 2 is twice the work for the graphics chip)
  flow: [0, 0.7, 2.8],                       // the way a dab runs (0 down her form with a lean, 1 round it, 2 along the edge of the light), how
                                             // far its direction strays (radians), how long it is for its width
  ground: [0.07, 0.04, 0.26, 0.65],          // how uneven the ground's tone edges are (slowly, finely), how far a dab's tone is off by
                                             // its own chance, how strongly a dab's streaks and rim show
  scrub: 0.06,                               // how strongly the ground is streaked (scrubbed in down her form)
  headPrint: 0,                              // how much of the print (dots, lines) on her head (her hair's own lines are enough there)
  vary: 1.3,                                 // how far a dab's colour is its own (0: every dab of a tone the same)
  dots: [0.019, 1],                          // the dots toward the light: their pitch (her units), how much of them (0: none)
  hatch: [0.016, 1],                         // the lines toward the shade: their pitch, how much of them
  face: 0.4,                                 // her face is painted this much more quietly (1: as the rest of her)
  line: 0.42,                                // her ink lines' width varies by this share along a line (0: as they are)
  wobble: 0.0009,                            // how far the picture's edges stray (shares of her height)
  plates: 0,                                 // how far the colour is printed off the ink INSIDE her (shares of her height; 0: in register).
                                             // Off: at 0.004 the pale gap it leaves beside every ink line read, in her hair, as white
                                             // scratches along the lines (looked at on 16 Nov at full size); the two plates behind her stay
  halo: 0,                                   // how far a loose pale backing reaches beyond her outline all round (shares of her height; 0: none)
  off: [0.014, 0.009, 0.0012],               // the two flat plates printed off her: how far the light one stands out up to the left and the
                                             // violet one down to the right, how ragged their edges are (shares of her height; 0: none)
  vol: 0.0125,                               // the grid her resting body's facing is stored in (her units a cell)
  // What she wears or holds (18 Nov, phase 2 of the look; rule 14 of the research: "strokes that keep their place on the
  // prop, tones from the same light"). 'paint': painted as she is, by the same shader text (PAINT_GLSL with PAINT_PROP): the
  // ground and the dabs lie in the thing's own space and ride on it, its tones are read from her light where the viewer has
  // it, anew with each new drawing of her strokes (her.js `pace`, `propLit`), and its palette is the thing's own colour with
  // the same steps of tone as hers. What is written on a thing (a key, a line of text) and what shines by itself (a screen's
  // glass, an ember) stays one flat colour, as her chest symbol does. 'flat': one flat colour, as before 18 Nov.
  props: 'paint',
  propCell: 0.6,                             // a dab on a thing is this share of a dab on her (a phone is a seventh of her height)
  propSeeds: 2,                              // how many dabs are seeded in a cube on a thing (1 or 2, as `seeds`)
  // A thing's tones beside its own colour: its light, its shade, and what its deepest tone leans toward. A thing keeps its
  // own lightness against her, in light and in shade (a painter's "local colour"): a pale thing's shade is still paler than
  // her lit skin, a dark thing's light no lighter than her own blue. (Tried first with her own steps, shade = colour times
  // her shade over her blue, light = half way to white: her tablet's back, turned from the light, came out as blue as her
  // arm and no longer read as a pale thing; her headphones' lit band came out as light as her hair.)
  propPale: [[0.93, 0.98, 1.0], [0.68, 0.81, 0.97], [0.278, 0.467, 0.875]],      // what is of the pale blue (a screen, a page, paper, her phone)
  propDark: [[0.40, 0.60, 0.94], [0.167, 0.322, 0.775], [0.035, 0.075, 0.42]],  // what is of the sheet's darker blue (her headphones, her keyboard)
  propGum: [[0.278, 0.467, 0.875], [0.167, 0.322, 0.775], [0.035, 0.075, 0.42]],  // her bubble gum (her.js GUM_BLUE, kaze-gum-2, 2 Dec night): a step deeper than her dark things, lit in her SHADE
  // Her drawn effects: notes, the heart, smoke, sparks and the rest (18 Nov, phase 2; rules 11 and 12 of the research).
  // 'drawn', the films' manner:
  //   - an effect is a drawing that is held: its own life goes in steps, `fxTwos` a second (12: on twos), on one beat for all
  //     of them. Where it has to stay with her (the flame on her finger, a sign over her head) its place is hers of every picture.
  //   - light is told in dots and shade in lines, as on her: inside its fill, dots of its light toward the viewer's upper left
  //     and lines of its shade toward the lower right (PAINT_FX_FRAG). The print rides on the shape and has the pitch it has on
  //     her whatever the shape's size. What is light itself (a spark, a ray, a flash's burst) stays one flat colour; a glow's
  //     light is its own middle.
  //   - no blur, and no plate off register at rest: an effect that has gone far since its last drawing has two flat plates
  //     printed behind it, off register toward where it came from (`fxFast`, `fxPlates`): speed, as the films tell it.
  // 'flat': a flat colour that moves with every picture, as before 18 Nov.
  fx: 'drawn',
  fxTwos: 12,                                // an effect's drawings a second (0: with every picture)
  fxDots: [0.019, 0.25],                     // its light: the dots' pitch (her units, as on her), from where toward the light they begin (-1 its far side .. 1)
  fxLines: [0.016, -0.1],                    // its shade: the lines' pitch, from where toward its far side they begin
  fxTones: { pale: [[1, 1, 1], [0.50, 0.70, 0.99]], glow: [[0.94, 1, 1], [0.24, 0.64, 0.96]], white: [[1, 1, 1], [0.62, 0.90, 1.0]], shade: [[0.40, 0.60, 0.94], [0.167, 0.322, 0.775]], gum: [[0.278, 0.467, 0.875], [0.167, 0.322, 0.775]] },      // by an effect's colour: its light, its shade (shade: kaze-gum-2, 2 Dec, her gum's bits and strands in her SHADE, propDark's light and shade)
  fxFast: [0.022, 0.4, 0.8, 0.034],          // plates behind an effect that has gone further than this since its last drawing (her units): at these two
                                             // shares of the way it came, the far one at most this far behind (the near one half of it)
  fxPlates: [[0.66, 0.95, 1.0], [0.50, 0.38, 0.97]],      // the plates: the light one, the violet one (the look's own two, PAINT_POST_FRAG)
  // Her glitch (she teleports, she twitches; rules 12 and 13 of the research). His pick of 18 Nov is 'rows' (his answer to the
  // options film, 1 torn rows, 2 cells: "1: torn rows"): rows torn sideways and dropped, a new tear with every picture, her
  // red and blue taken from beside each place, as with her other looks.
  // 'cells', a SAVED OPTION kept by name (?glitch=cells; the main chat's word, 18 Nov), as stop A first made it: her picture
  // is cut into cells, and a cell that has gone shows her through another camera (moved aside, larger, or turned round), its
  // colour plates apart; a few cells are empty. A new cut twelve times a second (on twos). Any other name stops her.
  // (Only under the hologram: its pass is where her glitch is; her.js POST_FRAG, PAINT_GLITCH below.)
  glitch: 'rows',
  // The projection glint (18 Nov, a TEST, not the look's own until he has seen it; his words: "like lightsabers or holograms
  // have in Star Wars where ... it looks like it's projected ... from top to bottom or from bottom to top ... this
  // projection glint, which the character should have"): now and then a band of light passes over her, as a projector's
  // beam scans its picture. In front a bright line, behind it a trail of lit scan lines that fades, and the rows at the
  // line pushed a little aside. It lies on her, her rim and her glow, nowhere else. Only under the hologram: its pass
  // draws it (her.js, PAINT_GLINT). 'up' from her feet to her horns, 'down' from her horns to her feet; 'off': none.
  // The page: ?glint=up, ?glint=down.
  // He turned that one down (18 Nov, about 21:35): "it shouldn't be just straight up white line which goes over her ...
  // maybe like it should be from her, like on her ... Do some research how it's done normally and try something else".
  // How it is done (looked up the same night: game hologram shaders and their breakdowns): the scanning band runs by the
  // body's OWN height, so it lies on its forms, and a light on its edges (a fresnel rim) goes with it; drawn styles tell
  // light in halftone dots of cyan and blue. So three other ways, each a TEST in her own colours, none the look's own:
  //   'body'  along her body: a band by her resting body's height, so it lies on her forms (round her arms, down her
  //           tail) and rides on her as she moves; in it her paint goes toward her own light tone, and lines of that tone
  //           lie across her at her own heights, as on a scanned body (PAINT_GLINT_BODY, in her fill). No white.
  //   'edge'  from her edges: the band lights only her rim, her glow and her edges from inside, in her glow's cyan: the
  //           light runs up her outline (PAINT_GLINT_EDGE, in the hologram's pass).
  //   'dots'  her dots: in the band her light is told in dots of her light tone, as the look's print tells it, largest at
  //           the band's front; on twos, a held drawing as her effects are (PAINT_GLINT_DOTS, in the hologram's pass).
  //   'line'  the first way, the white line (also ?glint=up, ?glint=down, as first filmed).
  // His pick of 18 Nov, late: 'body', going up ("I like the option one the most. So that's what we're gonna do"), the look's own.
  // And at every pass, when the band reaches her top, the jitter's little shake and glitch come (her.js `glintTop`; his
  // words: "every time when it reaches the top there's the little jitter"). The others stay saved by name.
  // The page: ?glint=off none, ?glint=body|edge|dots|line, ?glintway=down.
  glint: 'body',
  glintWay: 'up',                            // which way a pass of 'body', 'edge' or 'dots' goes: 'up' from her feet, 'down' from her horns
  glintBand: [0.22, 0.012, 0.028, 1],        // 'body', 'edge', 'dots': the band's length behind its front, how soft its front (shares of her
                                             // height); 'body': its lines' pitch (her units: 37 over her height), how far toward her light tone
  glintAt: [0.9, 4, 1, 0.16, 0.008, 0.006, 1],      // a pass takes 0.9 s; one every 4 s, the first 1 s into her life; the lit
                                             // band behind the line 16% of her height long, the line 0.8%; the rows at the
                                             // line pushed aside up to 0.6% of the picture's width; how strong (1)
  // A jitter (18 Nov; his words: "add a little bit of glitchiness, or like little bit of a jitter to her movements ... so
  // it feels a bit more like a projection"): now and then her whole picture is shaken aside for a picture or two, and now
  // and then she glitches a little (her own glitch, weak and short). Only under the hologram (her.js, paintJitter).
  // His pick of 18 Nov, about 21:35, after the test film: "As filmed", "I like the Jitter definitely". So 1, the look's
  // own; the page: ?jitter=0 none, ?jitter=2 twice as far and twice as strong.
  jitter: 1,
  jitterAt: [0.7, 0.6, 0.07, 0.009, 2.2, 0.75, 0.3],      // a shake may come once in every 0.7 s, in 60% of them, and
                                             // lasts 0.07 s (a picture or two at 24 a second); up to 0.9% of her height
                                             // aside (a third of that up or down; at least a pixel); a little glitch may
                                             // come once in every 2.2 s, in 75% of them, at 0.3 of her full glitch (her
                                             // own twitch is 0.35), dying away as hers does. About a shake every 0.9 s
                                             // and a little glitch every 3 s
  // Smears and multiples (19 Nov, phase 2, stop B; rule 10 of the research: "No blur. Fast moves get a smear: a stretched
  // trailing edge, or a light copy of a limb in the pose it just left; speed lines. Not the same kind twice running").
  // `drawn`: with every new drawing (twelve a second) the poses her hands and feet have just left are kept, the last three
  // (her skin is posed on the page, so they cost nothing). A limb that has gone faster than `trailFast` since the drawing
  // before gets, in turn and never the same kind twice running:
  //   a SMEAR     the limb itself drawn out: its tip (her fingers, her toes) stays back along the way it came;
  //   MULTIPLES   the limb once more in the two poses it has just left, as flat plates in the two plate colours of the look
  //               (fxPlates: the nearer one light, the farther one violet) with a thin line of her ink round each, behind the
  //               limb itself and before whatever is further off;
  //   LINES       three strokes of speed behind it, along the way it came, in the light plate colour.
  // Not while she walks. `off`: none, and the old dashes of her typing are drawn again. (her.js `trails`; the page: ?trails=off)
  trails: 'drawn',
  trailFast: 0.6,                            // a limb gets them when its middle has gone faster than this since the drawing before (her heights a
                                             // second: her arm coming up to wave goes 0.6 to 0.85, her hand in her dance and in her blown kiss
                                             // 1.0; the swings of the wave itself, 0.2 to 0.4, get none)
  trailLine: 0.5,                            // the line round a plate (a share of the width of her own outline)
  trailSmear: [0.9, 1.8],                    // a smear: the tip of the limb stays back this share of the way the limb came since the drawing
                                             // before, at most this many times the size of the limb itself
  trailCopies: [0.94, 0.86],                 // multiples: the size of the copy in the pose just left, and of the one before it
  trailLines: [1.6, 0.18, 0.7],              // strokes of speed: how long the middle one is (times the way the limb came since the drawing
                                             // before), how wide each is at its head and how far apart they lie (shares of the size of the limb)
  // HER WHIP AS ONE SWEEP (kaze-behaviour-22, B15 of UPDATE 22:45, 6 Dec 2026). Kaze main: "On the whip drawing her hand's
  // multiples land at the wind-up end, away from her arm, with nothing in between, so they can read as a stray hand. Make that
  // drawing read as ONE fast sweep of her arm ... No copy and no smear may lie over her chest or hips, and nothing may read as a
  // hand on her body." A hand that has gone further than `far` times its own size since the drawing before (her mango's whip, 9.7
  // on his overlay; the fastest of her other hands in all her 122 motions, 3.5) gets, in place of what its turn gives it, a
  // SWEEP: three strokes of speed along the arc it came round her shoulder (from the pose it left to where it is, its way out
  // from her shoulder turned evenly), in the light plate colour, ending `head` of its size behind it, the middle one the
  // longest, each a wedge from a thin tail to its full width, fanning out toward its head; drawn ONLY on that very arm and hand
  // of hers (her.js `trails`: the stencil's bit of that arm, SEAMS arms; PAINT_SWEEP_VERT), whatever lies nearer: never beside
  // her, never over her chest, her hips or any other part of her, so nothing of it can read as a hand of its own. Its turn goes
  // on to strokes of speed after it, and on that drawing her other hand's copies are not drawn (they read as a hand of their own
  // beside it). A fresh reader with no words of context, on neutral stills of the wind-up, this drawing and the next (real size
  // and zoomed, her floor and a wall): "a fast arm swing", no extra or stray hand.
  //   far     how far, times the hand's size (the spread of its points about its middle), in one drawing
  //   spread  how far apart the three strokes lie at their heads, times its size (from the middle one)
  //   wide    each stroke's width at its head (inner, middle, outer: toward her shoulder, on the arc, away from it), times its size
  //   tails   where along the arc each stroke begins (a share of the way from the pose it left to its head)
  //   thin    each stroke's width at its tail, a share of its width at its head (0: a point)
  //   fan     how much of `spread` is taken up along the stroke: at its tail the strokes lie 1 - fan of it apart, at their heads all
  //   head    how far behind the hand's middle the strokes end, along the arc, times its size
  //   plate   which of the look's plate colours (fxPlates) they are drawn in: 0 the light one
  trailSweep: { far: 4.5, spread: 0.7, wide: [0.3, 0.38, 0.3], tails: [0.6, 0.5, 0.62], thin: 0, fan: 0.7, head: 1.0, plate: 0 },
  // HER TYPING (the first case of stop B; his words of 18 Nov on the white dashes thrown off her keyboard: "it is supposed
  // to be like showing that she is typing real fast, so like speed effect, but the effect dude is super lame"). Measured
  // first: her hands hop 0.02 of her height along the keys twice a second, 4 pixels on his phone: nothing in her motion
  // itself says fast, whatever is drawn beside it. So while her keyboard is there and the fingers of a hand go, that hand
  // is set somewhere else on her keys with every drawing (her.js `trails.dart`: along the keys and down their rows, in the
  // plane of the keyboard, her elbow giving, her hand keeping its direction), on twos, and it has a smear and multiples
  // turn about with every drawing, whatever its speed: its fingers drawn out along the jump, then the fingers it has just
  // left as plates on the keys (these copies show on her keyboard only). The old dashes (her.js FX.dash, asked for by her
  // three typing clips code_type, code_lean and code_lost) are not drawn.
  //   fingers  a hand types while its fastest fingertip goes faster than this against its wrist (her heights a second: her
  //            typing 0.3 to 0.45), held for `hold` seconds, so that a drawing that finds her fingers still does not stop it
  //   dart     how far one step on the keys is (her heights: 0.03 is 6 pixels on his phone); steps: the places, one a
  //            drawing in turn (along the keys, + outward from her other hand; down the rows), her hands half a round apart
  //   near     how much nearer the viewer a copy of her typing hand counts than it is (her heights): her fingertips touch the
  //            keys, and a copy of them would lie half in the board
  typing: { fingers: 0.12, hold: 0.2, dart: 0.03, near: 0.05, steps: [[1, 0.2], [-0.6, 0.9], [0.3, 0.5], [-1, 0], [0.7, 0.7], [-0.2, 1]] },
  // Her quick motions on twos (stop B; rule 8: "quick and accented motions hold a pose for two pictures; calm ones may
  // stay on ones. Her place on the screen and the motion of her hologram go on every picture"). While her fastest part
  // goes faster than twos[0] (her heights a second: the fastest part of her idle goes 0.1, the hand of her wave 1.2, the
  // fingertips of her typing 0.5 to 0.9) her pose is a drawing that is held: a new one twelve times a second, on the beat
  // her effects step on. Back on ones when it has been slower than twos[1] for twos[2] drawings. Her walk stays on ones
  // (her feet stand on the floor she crosses); her hologram, her jitter and her place on the stage go on every picture
  // always. twos[0] 0: never (the page: ?twos=0).
  twos: [0.5, 0.3, 3],
};
// The strokes' timing as first filmed (16 and 17 Nov; brush.timing: 'first'): a new drawing eight times a second
// whatever she does, every dab a little moved and turned in each, her light fixed to her resting body. He saw it and
// said (17 Nov): "the brush strokes are kind of twitching on her when she's moving ... it feels kind of random".
export const PAINT_FIRST = { pace: 'clock', lit: 'rest', boil: 0.5, shiver: 0.12 };
// The strokes' timings by name (brush.timing; her.html ?timing=NAME): what each sets in PAINT, everything else as it stands.
// 'parts' is the look's own, his pick of 18 Nov. The others are the saved options Albert asked to keep, 18 Nov. His words:
// "let's go with the option A, the adaptive for only the moving parts. But make sure you save the option B, where all of
// her will have adaptive or would be adapting. And you should also save the static option where it's just baked onto her."
//   parts  A: adaptive, each part of her for itself: a part that moves renews its strokes, a part at rest keeps them
//   whole  B: adaptive, and all of her joins in a little whenever a part of her moves
//   glued  the static one (L in the films): her strokes stay where they are; only the light on her is read anew, when
//          her pose has gone `far` from the drawn one
//   first  the random one (C in the films), kept as well, as it was: a new drawing eight times a second whatever she does
// The films that show all four side by side: character/proof/painterly/painterly-phase2-a0-*.
export const PAINT_TIMINGS = { parts: { pace: 'flow', join: 0 }, whole: { pace: 'flow', join: 0.2 }, glued: { pace: 'motion' }, first: PAINT_FIRST };

export const PAINT_FILL_PRE = /* glsl */`
attribute vec3 paintAt;                           // where a point is in the space the dabs are seeded in (her resting body; a tube of its own for her tail)
attribute vec4 paintN;                            // which way it faces there, lumps smoothed away; w 1: a tube of its own (her tail, her neck)
varying vec3 vPaintAt; varying vec4 vPaintN;
#ifdef PAINT_POSED
attribute vec4 paintJ, paintW;                    // the (up to four) parts of her a point rides on, and by how much (all 0: a mesh made in code)
uniform vec3 uPaintLights[PAINT_BONES];           // the light in each part's resting directions, as her pose had it when the strokes were last drawn
uniform vec3 uPaintLightHer;                      // ... and in her own directions (for what rides on no part: her tail, her neck's column)
varying vec3 vPaintL;
void paintLit() {
  float all = paintW.x + paintW.y + paintW.z + paintW.w;
  vPaintL = all < .5 ? uPaintLightHer : paintW.x * uPaintLights[int(paintJ.x + .5)] + paintW.y * uPaintLights[int(paintJ.y + .5)]
    + paintW.z * uPaintLights[int(paintJ.z + .5)] + paintW.w * uPaintLights[int(paintJ.w + .5)];
}
#else
void paintLit() {}
#endif
`;

// Goes into FILL_FRAG before its main(): it reads that shader's uSkin, uShade, uMark, vRest and vHead.
// With PAINT_PROP it paints a thing she wears or holds instead (PAINT_PROP_FRAG below): the same ground, dabs and print,
// in the thing's own space. Three things differ, each at its own #ifdef: a thing has no picture in depth of its facing
// (a dab lies in the plane its surface has under the pixel), its light is one direction for the whole thing
// (uPaintLightProp), and nothing of it is her head or her face.
export const PAINT_GLSL = /* glsl */`
#ifndef PAINT_PROP
precision highp sampler3D;
uniform sampler3D uPaintVol;                      // which way her resting body faces, by and large, near every place around it
uniform vec3 uPaintMin, uPaintSpan;               // the box that picture fills, in her units
#endif
uniform vec4 uPaint;                              // strength, a dab's cell, the number of the held drawing, how much changes between drawings
uniform vec4 uPaintTone;                          // dots: pitch, how much; hatching: pitch, how much
uniform vec4 uPaintLevels;                        // lighter above x, darker below y, deepest below z; w: the dotted bands' width
uniform vec4 uPaintFace;                          // her face: its middle (x, y), how far it reaches, where it begins in depth
uniform vec3 uPaintLight, uPaintFlow;
uniform vec3 uPaintOwn;                           // how far a dab's colour is its own; how quietly her face is painted; how much of the dabs (0: the ground alone)
uniform vec4 uPaintGround;                        // how uneven the ground's tone edges are (slowly, finely), how far a dab's tone is off by chance, how strongly its hairs show
uniform vec4 uPaintMore;                          // how much of the print on her head (0..1), how strongly the ground is streaked
varying vec3 vPaintAt; varying vec4 vPaintN;
#if defined(DAB_MASK) && !defined(PAINT_PROP)
precision highp usampler2D;
uniform usampler2D uDabMask;                      // (kaze-render-3) which of its 54 dabs can reach each small cell of her resting body: DAB_MASK_FRAG
uniform ivec4 uDabGrid;                           // the grid's first cube (x, y, z), and how many small cells tall one slice of it is
uniform vec4 uDabBound;                           // the most a pixel's reach may be (fu, fv) for the mask to hold for it; w 1: made for this picture
#endif
#ifdef PAINT_FLOW
uniform vec2 uPaintLife;                          // (pace 'flow') the shares of its life in which a stroke is drawn on, and in which it runs dry
#ifdef PAINT_PROP
uniform float uPaintAgeProp;                      // ... how many strokes' lives this thing has gone through, as far as it has moved
#else
uniform vec4 uPaintAges[(PAINT_BONES + 3) / 4];   // ... and each part of her (four to a vector), and what rides on no part
uniform float uPaintAgeHer;
#endif
#endif
#ifdef PAINT_PROP
uniform vec3 uPaintLightProp;                     // (a thing of hers) the light in the thing's own directions, as it stood when her strokes were last drawn
uniform vec3 uPaintLit;                           // ... and the colour of its lightest tone (hers is half way from her blue to white)
#define PAINT_LIGHT uPaintLightProp
#define PAINT_LIT uPaintLit
#else
#define PAINT_LIT mix(uSkin, vec3(.86, .97, 1.), .5)
#ifdef PAINT_POSED
varying vec3 vPaintL;                             // the light as the part of her under this pixel has it in its resting directions (PAINT.lit 'pose')
#define PAINT_LIGHT normalize(vPaintL)
#else
#define PAINT_LIGHT uPaintLight
#endif
#endif
vec3 ph3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float ph1(float x) { x = fract(x * .1031); x *= x + 33.33; x *= x + x; return fract(x); }
float pn1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(ph1(i), ph1(i + 1.), f); }
float ph31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float pn3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(ph31(i), ph31(i + vec3(1., 0., 0.)), f.x), mix(ph31(i + vec3(0., 1., 0.)), ph31(i + vec3(1., 1., 0.)), f.x), f.y),
    mix(mix(ph31(i + vec3(0., 0., 1.)), ph31(i + vec3(1., 0., 1.)), f.x), mix(ph31(i + vec3(0., 1., 1.)), ph31(i + vec3(1., 1., 1.)), f.x), f.y), f.z);
}
// The colour of a tone. lit: the light on the plane (soft: how far that changes over a pixel, for a soft edge
// between two tones); own: what this stroke's colour has of its own; pq: the place in the stroke's own plane, for
// the print (0 0 with print 0: none, the ground has none); fp: how much of her a pixel covers.
vec3 paintTone(float lit, float soft, vec3 own, vec2 pq, float print, float fp) {
  vec3 light = PAINT_LIT + own * .5, base = uSkin + own, shade = uShade + own * .8;
  float band = uPaintLevels.w, e = max(soft, 1e-4);
  // The films' rule: light is told in dots, shadow in lines. Toward the light: dots of the light on her blue, larger
  // and larger. Toward the shade: lines of the darker blue on her blue, thicker and thicker until they close.
  vec2 dq = pq / uPaintTone.x;
  float gap = length(fract(dq) - .5), fd = fp / uPaintTone.x;
  float up = .48 * sqrt(clamp((lit - uPaintLevels.x + band) / band, 0., 1.));
  float hq = pq.y / uPaintTone.z, fh = fp / uPaintTone.z, ridge = abs(fract(hq) - .5);
  float lines = .5 * clamp((uPaintLevels.y + band - lit) / band, 0., 1.);
  vec3 c = mix(base, shade, print * uPaintTone.w * (1. - smoothstep(lines - fh, lines + fh, ridge)) * smoothstep(0., .06, lines));
  c = mix(c, light, print * uPaintTone.y * (1. - smoothstep(up - fd, up + fd, gap)) * step(uPaintLevels.x - band, lit));
  c = mix(c, shade, 1. - smoothstep(uPaintLevels.y - e, uPaintLevels.y + e, lit));
  c = mix(c, light, smoothstep(uPaintLevels.x - e, uPaintLevels.x + e, lit));
  // the deepest tone: a darker blue still, toward the dark blue of her marks
  return mix(c, mix(uShade, uMark, .2) + own * .6, 1. - smoothstep(uPaintLevels.z - e, uPaintLevels.z + e, lit));
}
// Her skin as paint: the ground (her form in flat tones, scrubbed in: faint streaks down her form), then the two
// dabs that lie on top at this place (which lies on top is each dab's own chance, a light one a little more often).
vec3 paintSkin() {
  float cell = uPaint.y;
  vec3 p = vPaintAt, g = floor(p / cell), dpx = dFdx(p), dpy = dFdy(p);
#ifdef PAINT_PROP
  // (a thing of hers. A flat part of it, vPaintN.w 3, faces the way its own plane does, and that is worked out from the
  // picture itself: across the two ways the place changes from pixel to pixel, which is the side of the plane the viewer
  // sees. Its points' own facings are the way its outline is pushed out, not its surface's. A round part, w 2: as its points say.)
  // (from vRest, the same place without the thing's shift: small numbers, so that the two differences are exact enough)
  vec3 nf = vPaintN.w > 2.5 ? normalize(cross(dFdx(vRest), dFdy(vRest)) + 1e-14) : normalize(vPaintN.xyz + 1e-6) * (gl_FrontFacing ? 1. : -1.);
#else
  vec3 nf = normalize(vPaintN.xyz + 1e-6) * (gl_FrontFacing ? 1. : -1.);
#endif
  float fp = length(dpx) + length(dpy);             // how much of her a pixel covers, for soft edges
  vec3 L = PAINT_LIGHT;
  float ground = dot(nf, L) + (pn3(p * 9.) - .5) * uPaintGround.x + (pn3(p * 37. + 7.) - .5) * uPaintGround.y;
  vec3 c = paintTone(ground, fwidth(ground) * .7, vec3(0.), vec2(0.), 0., fp);
  c *= 1. + (pn3(p * vec3(70., 7., 70.) + 3.) - .5) * uPaintMore.y * (1. - smoothstep(.006, .02, fp));
#ifdef PAINT_PROP
  float onHead = 0.;                                // (her headphones ride on her head and are lifted with it, but they are not her head)
#else
  float onHead = step(.5, vHead);
#endif
  float print = mix(1., uPaintMore.x, onHead);
  float p1 = -1., p2 = -1.;
  vec4 c1 = vec4(0.), c2 = vec4(0.);
#if defined(DAB_MASK) && !defined(PAINT_PROP)
  // (kaze-render-3, 2 Dec 2026: of the 54 dabs round a pixel only a few can reach it. A small pass made before her picture,
  // DAB_MASK_FRAG, has written for every small cell of her resting body (a third of a cube each way) which of its 54 can reach
  // ANY point in it, by the same numbers and exits as below with room to spare. A dab it leaves out is one that would be left
  // below anyway: every dab that is worked out is worked out exactly as before. It holds for a pixel whose reach is within
  // the bounds it was made for (fu, fv below are at most these), on her own skin (not a tube of its own); any other pixel
  // works through all 54, as before.)
  uvec2 dabs = uvec2(0xffffffffu);
#ifdef DAB_MISS
  bool dabMissed = false;
#endif
  {
    ivec3 fine = (ivec3(g) - uDabGrid.xyz) * 3 + clamp(ivec3(floor((p - g * cell) / (cell / 3.))), 0, 2);
    ivec3 size = ivec3(textureSize(uDabMask, 0).x, uDabGrid.w, textureSize(uDabMask, 0).y / max(uDabGrid.w, 1));
    float least = .68 * cell;                       // (a dab's length is at least this, its width at least this * .8 / its run)
    if (uDabBound.w > .5 && vPaintN.w < .5 && uPaintFlow.x < 1.5 && fp / least <= uDabBound.x && fp * uPaintFlow.z / (least * .8) <= uDabBound.y
      && all(greaterThanEqual(fine, ivec3(0))) && all(lessThan(fine, size))) dabs = texelFetch(uDabMask, ivec2(fine.x, fine.y + size.y * fine.z), 0).xy;
  }
#endif
  for (int k = 0; k < 27 * SEEDS; k++) {
#if defined(DAB_MASK) && !defined(PAINT_PROP) && !defined(DAB_MISS)
    if (((k < 32 ? dabs.x >> uint(k) : dabs.y >> uint(k - 32)) & 1u) == 0u) continue;
#endif
    int cellAt = k % 27;
    float salt = float(k / 27) * 37.7;
    vec3 id = g + vec3(float(cellAt % 3), float((cellAt / 3) % 3), float(cellAt / 9)) - 1.;
#ifdef PAINT_FLOW
    vec3 r = ph3(id + 11.3 + salt), q, m = vec3(.5);      // (r: where the cube's first dab is seeded; q comes with the dab's life, below)
#else
    vec3 r = ph3(id + 11.3 + salt), q = ph3(id.zxy + 57.7 + salt), m = ph3(id.yzx + 5.3 + salt + uPaint.z * 13.1);      // (m: what changes from drawing to drawing)
#endif
    // (from drawing to drawing a dab moves and turns a little: its plane and its tone stay, they are read where it was seeded)
#ifdef PAINT_FLOW
    // (pace 'flow': which of its lives this dab is in and how far through it. Its part of her is the one its cube's first
    // seed lies on, read from the picture in depth unsmoothed, so a whole dab has one age; in every life it is a new dab.)
#ifdef PAINT_PROP
    float age = uPaintAgeProp;
#else
    float age = uPaintAgeHer;
    if (vPaintN.w < .5) {
      vec3 home = ((id + .5 + (r - .5) * .9) * cell - uPaintMin) / uPaintSpan;
      float part = texelFetch(uPaintVol, ivec3(clamp(home, 0., .9999) * vec3(textureSize(uPaintVol, 0))), 0).a * 255.;
      if (part < 254.5) { int bone = int(part + .5); age = uPaintAges[bone / 4][bone % 4]; }
    }
#endif
    age += fract(r.x * 61.7 + r.z * 17.3);            // (each dab begins its lives at a time of its own)
    float life = floor(age), through = age - life;
    life = mod(life, 256.);
    r = ph3(id + 11.3 + salt + life * 7.31); q = ph3(id.zxy + 57.7 + salt + life * 3.17);
#endif
    vec3 s = (id + .5 + (r - .5) * .9) * cell;
#ifdef PAINT_PROP
    // (a thing of hers: the dab lies in the plane the thing's surface has under this pixel. On a flat part that is one
    // plane for the whole dab, and the dab has one tone; round a thin tube the dab bends with it)
    vec3 ns = nf;
    float firm = 1.;
#else
    // which way her skin faces at the dab's seed (a tube of its own: straight out from its upright middle line, which stands at a whole x)
    vec3 ns = vPaintN.w > .5 ? vec3(s.x - floor(s.x + .5), 0., s.z) : texture(uPaintVol, (s - uPaintMin) / uPaintSpan).xyz * 2. - 1.;
    float firm = length(ns);
    ns /= max(firm, 1e-4);
#endif
    // (kaze-render-1, 2 Dec 2026: a dab that makes nothing at this pixel is left as soon as that is certain. Its share, a,
    // below is a product, and each test here is one of its factors exactly 0, with the same numbers it is worked out from:
    // its skin's one facing (smoothstep(.55, .8, firm)), her skin here lying in its plane (smoothstep(.45, .7, dot(nf, ns))),
    // this pixel within its depth (|w| < 1), across it (inV) and along it (inU, from below and above whatever its noisy ends
    // are). A dab that passes them all is worked out exactly as before, and only one whose share counts (a > .01) is given
    // its colour. Of the 27 cubes' dabs round a pixel only a few reach it, and these were all worked out to the end before.
    // The same picture, every pixel (12 stills of 4 activities at his phone's size); her body's paint -31 %, her painted
    // clothes' -48 % of the graphics chip's time on the Mac, tools/render/render_bench.mjs.)
    if (firm <= .55 || dot(nf, ns) <= .45) continue;
    vec3 d = p - s - (m - .5) * .3 * uPaint.w * cell;
    float w = dot(d, ns) / (cell * .45);
    if (abs(w) >= 1.) continue;
    // the way the brush went: down her form with a lean (0), round it (1) or along the edge of the light (2), and a little astray
    vec3 way = uPaintFlow.x < .5 ? vec3(.45, -1., 0.) : uPaintFlow.x < 1.5 ? cross(ns, vec3(0., 1., 0.)) + vec3(0., -.25, 0.) : cross(ns, L);
    way -= ns * dot(way, ns);
    way *= way.y > 0. ? -1. : 1.;
    vec3 al = normalize(way + vec3(1e-5, -1e-5, 0.));
    float turn = (q.x - .5) * uPaintFlow.y + (m.x - .5) * .3 * uPaint.w;
    vec3 ac = cross(ns, al);
    al = al * cos(turn) + ac * sin(turn); ac = cross(ns, al);
    float len = cell * mix(.68, .88, q.y), wid = len / uPaintFlow.z * mix(.8, 1.25, r.z);
    float u = dot(d, al) / len, v = dot(d, ac) / wid;
    float fu = (abs(dot(dpx, al)) + abs(dot(dpy, al))) / len, fv = (abs(dot(dpx, ac)) + abs(dot(dpy, ac))) / wid;
    if (abs(v) >= 1. + fv) continue;
    // (its near end is endNear below, its far end at most 1, or near its near end while it is being drawn on; pn1 is in 0..1)
    float nearFrom = -1. + .3 * (r.z - .5) * v + .22 * v * v;
    if (u <= nearFrom - fu - 1e-3 || u >= max(nearFrom + .09 - 2. * fu, 1.) + fu + 1e-3) continue;
    // A flat brush's mark: straight sides, a blunt, slightly slanted beginning where it was set down, and an end
    // where its hairs lift off one by one (a comb), some of them run dry before that (gaps along the stroke).
    float key = r.x * 61. + q.z * 17., hair = v * 5. + key;
    float endFar = 1. - .55 * pn1(hair * 1.3) * pn1(hair * .31 + 4.), endNear = -1. + .3 * (r.z - .5) * v + .22 * v * v + .1 * pn1(hair * .5 + 9.);
#ifdef PAINT_FLOW
    endFar = mix(endNear - 2. * fu - .01, endFar, smoothstep(0., uPaintLife.x, through));      // (it is drawn on from where the brush was set down)
#endif
    float inU = smoothstep(endNear - fu, endNear + fu, u) * (1. - smoothstep(endFar - fu, endFar + fu, u));
    float inV = 1. - smoothstep(1. - fv, 1. + fv, abs(v));
    float streak = pn1(hair * 1.9 + 2.), dryAt = 1.3 - .8 * smoothstep(-.2, 1., u), soft = .05 + fv * 5.;
#ifdef PAINT_FLOW
    dryAt = mix(dryAt, -soft - .01, smoothstep(1. - uPaintLife.y, 1., through));      // (and at the end of its life its hairs run dry one by one)
#endif
    float wet = 1. - smoothstep(dryAt - soft, dryAt + soft, streak);
    // (it shows only where her skin lies nearly in its plane, and only if her skin has ONE facing round its seed: in
    // the middle of a limb the facings of all sides meet, and a dab seeded there would lie any way and have any tone)
    float a = inU * inV * wet * (1. - smoothstep(.75, 1., abs(w))) * smoothstep(.45, .7, dot(nf, ns)) * smoothstep(.55, .8, firm) * uPaintOwn.z;
    if (!(a > .01)) continue;                         // (kaze-render-1: as the end of this loop takes only these, with their colour)
#if defined(DAB_MASK) && !defined(PAINT_PROP) && defined(DAB_MISS)
    if (((k < 32 ? dabs.x >> uint(k) : dabs.y >> uint(k - 32)) & 1u) == 0u) dabMissed = true;      // (for checks: a dab that counts, which the mask left out)
#endif
    // its tone, from the light on the plane it lies in, a little off by its own chance; its colour, a little its own
    float lit = dot(ns, L) + (q.z - .5) * uPaintGround.z;
    // (the brush is loaded with more than one colour: streaks run along its hairs, lighter and darker, toward violet and toward cyan)
    float load = pn1(hair * .9 + 7.), load2 = pn1(hair * 2.6 + 1.);
    // (further toward cyan than toward violet: red laid into her blue greys it)
    float hue = r.y - .5 + (load - .5) * uPaintGround.w;
    vec3 own = (hue * (hue < 0. ? vec3(.2, -.11, 0.) : vec3(.09, -.06, 0.)) + (q.x - .5) * .11) * uPaintOwn.x + (load2 - .5) * .1 * uPaintGround.w;
    // the print lies in the dab's own plane, its rows from the upper right to the lower left as far as that plane allows
    vec3 e1 = vec3(.7071, .7071, 0.) - ns * dot(vec3(.7071, .7071, 0.), ns);
    e1 = normalize(e1 + vec3(1e-5, 0., 1e-5));
    vec2 pq = vec2(dot(p, e1), dot(p, cross(ns, e1)));
    vec3 col = paintTone(lit, 0., own, pq, print, fp);
    // (paint lies a little thicker along a stroke's rim and where the brush was set down)
    float rim = max(smoothstep(.72, 1., abs(v)), 1. - smoothstep(0., .22, u - endNear));
    col *= 1. - .05 * rim * uPaintGround.w * 2.;
    vec4 here = vec4(col, a);
    float pr = q.y + step(uPaintLevels.x, lit) * .35;
    if (pr > p1) { p2 = p1; c2 = c1; p1 = pr; c1 = here; }
    else if (pr > p2) { p2 = pr; c2 = here; }
  }
  c = mix(c, c2.rgb, c2.a);
  c = mix(c, c1.rgb, c1.a);
#if defined(DAB_MASK) && !defined(PAINT_PROP) && defined(DAB_MISS)
  if (dabMissed) return vec3(1., 0., 1.);
#endif
  float face = onHead * step(uPaintFace.w, vRest.z) * (1. - smoothstep(.8, 1.2, length((vRest.xy - uPaintFace.xy) / uPaintFace.z)));
  return clamp(mix(uSkin, c, uPaint.x * mix(1., uPaintOwn.y, face)), 0., 1.);
}
// (the drawings' darker shade on her head, over the paint: as much darker than the paint under it as it is than her blue)
vec3 paintShade(vec3 c) { return c * uShade / uSkin; }
`;

// A thing she wears or holds, painted (PAINT.props 'paint'; her.js propFill). Its vertex shader is FILL_VERT with
// PAINT_PROP_PRE put before its main() (as her fill gets PAINT_FILL_PRE); its fragment shader is PAINT_PROP_FRAG.
//   paintAt  where a point is in the thing's own space (the space its shape was made in), paintN its facing there;
//            w 2: a round part, 3: a flat part (see paintSkin)
//   uPaintShift  each thing's dabs are seeded somewhere else (two screens made from one outline are not painted alike)
//   uSkin, uShade, uMark  the thing's own colour, its shade, and the dark blue its deepest tone leans toward
// PAINT_BREAK: smoke, which breaks into scan lines as a puff grows old (her.js SMOKE_FRAG): painted, and broken the same way.
export const PAINT_PROP_PRE = /* glsl */`
attribute vec3 paintAt;
attribute vec4 paintN;
uniform vec3 uPaintShift;
varying vec3 vPaintAt; varying vec4 vPaintN;
`;
export const PAINT_PROP_FRAG = /* glsl */`
uniform vec3 uSkin, uShade, uMark;
varying vec3 vRest; varying float vHead;
#ifdef PAINT_BREAK
uniform float uBreak, uPitch;
#endif
` + PAINT_GLSL + /* glsl */`
void main() {
#ifdef PAINT_BREAK
  if (fract(gl_FragCoord.y / uPitch) < uBreak) discard;
#endif
  gl_FragColor = vec4(paintSkin(), 1.);
}`;

// A drawn effect's fill in the films' manner (PAINT.fx 'drawn'; her.js `draw`, fxStep): its own colour, with dots of its
// light toward the light and lines of its shade toward its far side. The shape is a flat drawing that faces the viewer, so
// all of it is worked out in the shape's own plane (vRest: a point's place in it):
//   uFxMid    the shape's middle (x, y) and how large the copy is drawn just now (x, y): places are then in her units as
//             drawn, and the print has its pitch on her whatever the copy's size
//   uFxTone   the way to the light in the shape's own plane (x, y: the viewer's upper left, turned back by the copy's own
//             turn, so that the light stays where the viewer has it while the print turns with the shape), the shape's reach
//             from its middle as drawn, and how much of the print there is (0: none)
//   uFxRound  1: its light is its own middle (a glow, a flame): dots round its middle, lines at its rim
//   uFxPrint  dots: pitch, from where they begin (-1 the far side .. 1 the side of the light); lines: pitch, from where
// (uBreak ... uSeed: as her.js FX_FRAG breaks an effect up; its outline shares them.)
export const PAINT_FX_FRAG = /* glsl */`
uniform vec3 uInk, uFxLight, uFxShade;
uniform vec4 uFxTone, uFxMid, uFxPrint;
uniform float uFxRound;
uniform float uBreak, uPitch, uBits, uCell, uSeed;
varying vec3 vRest;
float fxHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
void main() {
  if (fract(gl_FragCoord.y / uPitch) < uBreak) discard;
  if (uBits > 0. && fxHash(floor(gl_FragCoord.xy / uCell)) < uBits) discard;
  vec2 q = (vRest.xy - uFxMid.xy) * uFxMid.zw;
  float lit = mix(dot(q, uFxTone.xy), uFxTone.z - 2. * length(q), uFxRound) / max(uFxTone.z, 1e-5);
  float fp = length(dFdx(q)) + length(dFdy(q));      // how much of the shape a pixel covers, for soft edges
  // dots of its light, larger and larger toward the light (their rows at a slant, as a printer's screen has them)
  vec2 dq = mat2(.7071, .7071, -.7071, .7071) * q / uFxPrint.x;
  float gap = length(fract(dq) - .5), fd = fp / uFxPrint.x;
  float up = .5 * sqrt(clamp((lit - uFxPrint.y) / max(1. - uFxPrint.y, 1e-3), 0., 1.));
  // lines of its shade, thicker and thicker toward its far side until they close
  float hq = dot(q, vec2(.7071, -.7071)) / uFxPrint.z, fh = fp / uFxPrint.z, ridge = abs(fract(hq) - .5);
  float lines = .5 * clamp((uFxPrint.w - lit) / max(1. + uFxPrint.w, 1e-3), 0., 1.);
  vec3 c = mix(uInk, uFxShade, uFxTone.w * (1. - smoothstep(lines - fh, lines + fh, ridge)) * smoothstep(0., .06, lines));
  c = mix(c, uFxLight, uFxTone.w * (1. - smoothstep(up - fd, up + fd, gap)) * smoothstep(0., .08, up));
  gl_FragColor = vec4(c, 1.);
}`;

// Her glitch the films' way (PAINT.glitch 'cells'): two places of the hologram's pass (her.js POST_FRAG) and what goes
// there instead; her.js puts them in with paintSwap, which stops if a place is not found.
//   - where the rows were torn: the picture is cut into rows of unequal cells (uSeed says which cut; her.js gives a new
//     one twelve times a second). Of the cells the share uGlitch has gone, and such a cell looks at her picture from
//     somewhere else: moved aside, from nearer (larger, about the cell's own middle), or turned round (mirrored about
//     it), with its red and blue plates further apart than the rest
//   - where rows dropped out: some of the cells that have gone are empty
//   - where her red and her blue were taken from beside each place (a rainbow of red, green and blue along every edge
//     once the plates are far apart): the look's own two plates instead, flat, behind her picture: the light one to one
//     side, the violet one to the other. Her colours stay hers.
export const PAINT_GLITCH = [/* glsl */`  float row = floor(uv.y * mix(46., 13., uGlitch));
  float torn = step(.5, hash(vec2(row + 7., uSeed)));
  uv.x += (hash(vec2(row, uSeed)) - .5) * .34 * uGlitch * torn;
  float split = (uSplit * uGlitch + 16. * uGlitch) / uRes.x;`, /* glsl */`  float row = 0., split = 0., cellKept = 1.;
  if (uGlitch > 0.) {
    float rows = mix(11., 6., uGlitch), offY = hash(vec2(uSeed, 3.1));
    row = floor(vUv.y * rows + offY);
    float cols = 2. + floor(hash(vec2(row, uSeed + 5.)) * 4.), offX = hash(vec2(row + 2., uSeed));
    vec2 at = vec2(vUv.x * cols + offX, vUv.y * rows + offY), cell = floor(at), wide = vec2(cols, rows);
    // (every other cell is cut once more, in four: large pieces and small ones)
    if (hash(cell + 31.3 + uSeed) > .5) { vec2 quarter = floor(fract(at) * 2.); cell = cell * 2. + quarter + 57.; at = at * 2.; wide *= 2.; }
    vec2 mid = (floor(at) + .5 - vec2(offX, offY) * wide / vec2(cols, rows)) / wide;
    float gone = step(1. - uGlitch * .92, hash(cell + uSeed * .37)), kind = hash(cell * 1.7 + uSeed + 11.);
    vec2 aside = (vec2(hash(cell + 3.3 + uSeed), hash(cell + 9.1 + uSeed)) - .5) * vec2(.34, .16) * uGlitch;
    vec2 other = kind < .45 ? uv + aside
      : kind < .75 ? mid + (uv - mid) / (1.35 + .6 * hash(cell + 5.)) + aside * .5
      : vec2(2. * mid.x - uv.x, uv.y) + aside * .6;
    uv = mix(uv, other, gone);
    split = (uSplit * uGlitch + (6. + 26. * hash(cell + 1.9)) * gone * uGlitch) / uRes.x;
    cellKept = 1. - gone * step(1. - .16 * uGlitch, hash(cell + 21.7 + uSeed));
  }`, '  float kept = 1. - uGlitch * step(.78, hash(vec2(row, uSeed + 3.)));', '  float kept = cellKept;',
'  vec3 c = vec3(sr.r, s.g, sb.b);', /* glsl */`  float parted = step(.5, split * uRes.x);
  vec3 c = s.rgb + (1. - s.a) * parted * (vec3(.66, .95, 1.) * sr.a + (1. - sr.a) * vec3(.50, .38, .97) * sb.a);`];

// The projection glint (PAINT.glint), put into the hologram's pass (her.js POST_FRAG, after PAINT_GLITCH): pairs of
// what is found and what goes in its place.
//   uGlint      where the line is (her heights from her feet), how strong just now (0: no pass), the pass's number, its way
//               (1 up, -1 down)
//   uGlintAt    her feet's height in the picture (0..1 from the bottom), her height in it, the band's length behind the
//               line and the line's width (her heights)
//   uGlintShear how far the rows at the line are pushed aside (a share of the picture's width)
export const PAINT_GLINT = ['uniform float uHolo, uLines, uRim, uFlicker, uGlitch, uSeed, uSplit, uFade;', /* glsl */`uniform float uHolo, uLines, uRim, uFlicker, uGlitch, uSeed, uSplit, uFade;
uniform vec4 uGlint, uGlintAt;
uniform float uGlintShear;`,
'void main() {\n  vec2 uv = vUv;', /* glsl */`void main() {
  vec2 uv = vUv;
  // (the projection glint: how far behind the line this row is, in her heights; the line, the band behind it)
  float gS = (uGlint.x - (vUv.y - uGlintAt.x) / uGlintAt.y) * uGlint.w;
  float gLine = uGlint.y * exp(-gS * gS / (uGlintAt.w * uGlintAt.w));
  float gBand = uGlint.y * step(0., gS) * pow(max(0., 1. - gS / uGlintAt.z), 1.5);
  uv.x += (hash(vec2(floor(vUv.y * uLines * 2.), uGlint.z + 17.)) - .5) * 2. * uGlintShear * uGlint.y * exp(-gS * gS / (9. * uGlintAt.w * uGlintAt.w));`,
'    c *= 1. - uHolo * uFlicker;', /* glsl */`    // (the glint's light: the line nearly white, the band behind it in lit scan lines, less on her ink than on her colours)
    float gLit = max(gLine * .85, gBand * .8 * (.25 + .75 * band) * mix(.5, 1., paint));
    c = mix(c, mix(vec3(.70, .95, 1.), vec3(.95, 1., 1.), gLine / max(gLine + gBand, 1e-3)) * a, gLit * uHolo);
    c *= 1. - uHolo * uFlicker;`];

// The other glints of 18 Nov, late (PAINT.glint 'edge', 'dots'), put into the hologram's pass as PAINT_GLINT is (pairs of
// what is found and what goes in its place). uGlint and uGlintAt as there, but uGlintAt.zw: the band's length behind its
// front and how soft the front is (her heights). gB: how much of the band is here (1 at its front, 0 at its end).
const GLINT_BAND = /* glsl */`void main() {
  vec2 uv = vUv;
  // (the glint: how far behind its front this row is, in her heights; how much of the band is here)
  float gS = (uGlint.x - (vUv.y - uGlintAt.x) / uGlintAt.y) * uGlint.w;
  float gB = uGlint.y * smoothstep(-uGlintAt.w, 0., gS) * pow(clamp(1. - gS / uGlintAt.z, 0., 1.), 1.5);`;
const GLINT_UNIFORMS = /* glsl */`uniform float uHolo, uLines, uRim, uFlicker, uGlitch, uSeed, uSplit, uFade;
uniform vec4 uGlint, uGlintAt;`;
//   'edge': the light runs up her outline. Outside her, her rim and glow are stronger in the band and reach further, in her
//   glow's cyan; inside her, a strip along her edges takes that light (how much of a small ring round the place is off her).
export const PAINT_GLINT_EDGE = ['uniform float uHolo, uLines, uRim, uFlicker, uGlitch, uSeed, uSplit, uFade;', GLINT_UNIFORMS,
  'void main() {\n  vec2 uv = vUv;', GLINT_BAND,
  '      float light = max(rim, glow) * uHolo * (1. - a);\n      c += mix(vec3(.62, .91, .99), vec3(.94, 1., 1.), rim) * light;', /* glsl */`      float light = max(rim, glow) * uHolo * (1. - a);
      if (gB > .01) light = min(1., light * (1. + 1.8 * gB) + .75 * gB * ring(uv, uRim * 6.) * uHolo * (1. - a));
      c += mix(mix(vec3(.62, .91, .99), vec3(.94, 1., 1.), rim), vec3(.45, .92, 1.), .6 * gB) * light;`,
  '    c *= 1. - uHolo * uFlicker;', /* glsl */`    if (gB > .01 && a > .5) {
      float inner = smoothstep(.04, .35, 1. - ring(uv, uRim * 2.4));
      c = mix(c, vec3(.55, .93, 1.) * a, gB * inner * paint * uHolo);
    }
    c *= 1. - uHolo * uFlicker;`];
//   'dots': in the band, dots of her light tone on her colours (not on her ink), on a screen turned 45 degrees, 0.026 of her
//   height apart, as large as the band is strong just there.
export const PAINT_GLINT_DOTS = ['uniform float uHolo, uLines, uRim, uFlicker, uGlitch, uSeed, uSplit, uFade;', GLINT_UNIFORMS,
  'void main() {\n  vec2 uv = vUv;', GLINT_BAND,
  '    c *= 1. - uHolo * uFlicker;', /* glsl */`    if (gB > .01) {
      float pitch = uGlintAt.y * uRes.y * .026;
      vec2 g = mat2(.7071, -.7071, .7071, .7071) * (vUv * uRes) / pitch;
      float r = .5 * sqrt(gB), fw = 1.2 / pitch, dotted = 1. - smoothstep(r - fw, r + fw, length(fract(g) - .5));
      c = mix(c, vec3(.70, .93, 1.) * a, dotted * paint * .9 * uHolo);
    }
    c *= 1. - uHolo * uFlicker;`];
// 'body': a function for her fill (after PAINT_GLSL; her.js calls it on her paint), by her RESTING body's height.
//   uGlintBody    the band's front (her resting height, her units), how strong just now (0: none), its way (1 up, -1 down),
//                 its lines' pitch (her units)
//   uGlintBodyAt  the band's length behind its front (her units), where her tail joins her (its resting height: her tail's
//                 own space runs along it from there, and it hangs), how far toward her light tone, how soft the front (her units)
export const PAINT_GLINT_BODY = /* glsl */`
uniform vec4 uGlintBody, uGlintBodyAt;
vec3 paintGlint(vec3 c) {
  float h = vPaintN.w > .5 && vPaintAt.x > 2. && vPaintAt.x < 4. ? uGlintBodyAt.y - vPaintAt.y : vPaintAt.y;
  float s = (uGlintBody.x - h) * uGlintBody.z;
  float band = uGlintBody.y * uGlintBodyAt.z * smoothstep(-uGlintBodyAt.w, 0., s) * clamp(1. - s / uGlintBodyAt.x, 0., 1.);
  float q = h / uGlintBody.w, fq = max(fwidth(q), 1e-4);
  float line = 1. - smoothstep(.16 - fq, .16 + fq, abs(fract(q) - .5));
  // (lines of the cyan of her eyes and her glow, her darker blue between them: stripes that wrap round her forms)
  c = mix(c, uShade, band * .45 * (1. - line));
  return mix(c, vec3(.42, .93, 1.), band * line);
}
`;

// The jitter (PAINT.jitter), put into the hologram's pass last: her whole picture is looked up a few pixels aside
// (uJitter, pixels; 0, 0: as she is), her scan lines and her glitch with it, as a shaken projection would be.
export function paintJitter(text) {
  const at = text.indexOf('void main() {');
  if (at < 0 || !text.includes('varying vec2 vUv;')) throw new Error('paint: not found: void main() {');
  return text.slice(0, at).replace('varying vec2 vUv;', 'varying vec2 vUv;\nuniform vec2 uJitter;') + 'void main() {\n  vec2 vJ = vUv - uJitter / uRes;'
    + text.slice(at + 'void main() {'.length).replaceAll('vUv', 'vJ');
}

// Her ink lines with a brush's uneven width: a hull's width varies along the line, slowly, by where the point rests
// (so the thick and the thin places ride on her), and a little from one held drawing to the next. Goes into
// LINE_VERT and HULL_VERT before their main().
export const PAINT_LINE_GLSL = /* glsl */`
attribute vec3 paintAt;
uniform vec4 uBrushLine;                          // by how much the width varies, how often along her (per unit), the number of the held drawing, how much of it changes
float bh1(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float bn3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(bh1(i), bh1(i + vec3(1., 0., 0.)), f.x), mix(bh1(i + vec3(0., 1., 0.)), bh1(i + vec3(1., 1., 0.)), f.x), f.y),
    mix(mix(bh1(i + vec3(0., 0., 1.)), bh1(i + vec3(1., 0., 1.)), f.x), mix(bh1(i + vec3(0., 1., 1.)), bh1(i + vec3(1., 1., 1.)), f.x), f.y), f.z);
}
float brushWide(vec3 p) {
  float slow = bn3(p * uBrushLine.y + 3.7), quick = bn3(p * uBrushLine.y * 2.3 + uBrushLine.z * 7.31);
  return max(.3, 1. + uBrushLine.x * (2. * slow - 1. + uBrushLine.w * (quick - .5)));
}
`;

// The pass over her finished picture when she is painted (in place of the hologram's, or before it).
//   tScene   her picture as the hologram's pass takes it (see her.js POST_FRAG)
//   uRes     its size in pixels; uTall: her height in it, in pixels
//   uPrint   wobble, how far the colour is off the ink, the loose backing's reach (each in pixels), the number of the held drawing
//   uPlates  the two plates printed off her: how far the light one stands out up to the left and the violet one
//            down to the right (pixels), how ragged their edges are (pixels); w: how much of the wobble is new in
//            every held drawing (0..1)
// What is her ink, what is her colour: ink is nearly black and without colour; a dark BLUE (her chest symbol) is
// colour. The soft rim of an ink line, where it is mixed with the colour beside it, is neither: it stays with the
// ink, so that no ghost of the line is printed with the colour.
export const PAINT_POST_FRAG = /* glsl */`
uniform sampler2D tScene; uniform vec2 uRes; uniform vec4 uPrint, uPlates; uniform float uTall, uFade;
varying vec2 vUv;
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
// how much of a pixel is colour that the colour plate carries
float colourOf(vec4 t) {
  vec3 own = t.rgb / max(t.a, 1e-3);
  float darkBlue = 1. - smoothstep(.17, .23, own.r / max(own.b, 1e-3));
  return t.a * max(smoothstep(.2, .3, dot(own, vec3(.3, .59, .11))), darkBlue * step(.04, own.b));
}
float ring(vec2 uv, float radius) {
  float sum = 0.;
  for (int i = 0; i < 12; i++) { float t = 6.2831853 * (float(i) + .5) / 12.; sum += texture2D(tScene, uv + vec2(cos(t), sin(t)) * radius / uRes).a; }
  return sum / 12.;
}
void main() {
  vec2 q = vUv * uRes / uTall;                      // the place in her heights: what is drawn by it is as large on her at any size
  float n = uPrint.w;
  // edges that are not ruled: every place is looked up a little beside itself, slowly by turns and finely. The same
  // way in every drawing, but for a small share (uPlates.w): her ink and her outline hold still while her paint
  // moves. (With all of it new in every drawing her whole outline jumped a pixel or two eight times a second.)
  vec2 stray = (vec2(vn(q * 30.), vn(q * 30. + 19.7)) - .5) * 2. + (vec2(vn(q * 140. + 3.1), vn(q * 140. + 41.)) - .5) * .5
    + (vec2(vn(q * 30. + n * 7.1 + 50.), vn(q * 30. - n * 3.3 + 80.)) - .5) * 2. * uPlates.w;
  // (where she is drawn small, as on the phone, that would be less than a pixel and only blur her: there she stays as she is)
  vec2 uv = vUv + stray * uPrint.x * smoothstep(.45, 1.1, uPrint.x) / uRes;
  vec2 slant = vec2(.74, -.67);                     // down to the right, on the picture
  vec4 s = texture2D(tScene, uv);
  vec3 c = s.rgb / max(s.a, 1e-3);
  float a = s.a;
  if (uPrint.y > 1.3) {                             // (likewise: a gap of a pixel is only specks)
    // the colour is printed off the ink, down to the right: where that leaves a gap inside her, the pale under it
    // shows (along the upper left of every form); what it carries past her ink shows beyond the line
    vec4 moved = texture2D(tScene, uv - slant * uPrint.y / uRes);
    float here = colourOf(s), there = colourOf(moved), kept = s.a - here;      // (kept: ink and its rim, which stay)
    vec3 under = mix(vec3(.86, .97, 1.), moved.rgb / max(moved.a, 1e-3), there / max(max(here, there), 1e-3));
    float underA = max(here, there);
    a = kept + underA * (1. - kept);
    c = mix(under, c, kept / max(a, 1e-3));
  }
  c *= a;
  if (a < .995) {
    // two flat plates printed off her, as on a page whose colours are out of register: a light one that stands out
    // up to the left (where her light comes from), a violet one down to the right; their edges a little ragged
    vec2 rag = (vec2(vn(q * 70.), vn(q * 70. + 31.)) - .5) * 2. * uPlates.z;
    float lightA = uPlates.x > 0. ? texture2D(tScene, uv + (slant * uPlates.x + rag) / uRes).a : 0.;
    float violetA = uPlates.y > 0. ? texture2D(tScene, uv - (slant * uPlates.y + rag) / uRes).a : 0.;
    c += vec3(.66, .95, 1.) * lightA * (1. - a); a += lightA * (1. - a);
    c += vec3(.50, .38, .97) * violetA * (1. - a); a += violetA * (1. - a);
    // a loose pale backing all round her: paint laid down first, which shows past her lines; its rim is uneven and dry
    if (uPrint.z > 0.) {
      float reach = uPrint.z * (.2 + 1.6 * vn(q * 9. + n * 5.7 + 11.));
      float back = smoothstep(.05, .2, max(ring(uv, reach), ring(uv, reach * .5)));
      float core = smoothstep(.05, .3, ring(uv, reach * .55));
      float hairs = vn(vec2((q.x + q.y) * 60., (q.x - q.y) * 5. + n * 3.1));      // the brush's hairs, slanted
      back *= mix(smoothstep(.3, .56, hairs), 1., core);
      vec3 backing = mix(vec3(.66, .92, .99), vec3(.9, .99, 1.), core) * back * .94;
      c += backing * (1. - a);
      a += back * .94 * (1. - a);
    }
  }
  gl_FragColor = vec4(c, a) * uFade;
}`;
// What the painted look needs of her model, made once at the start: where each point is in the space the dabs are
// seeded in and which way it faces there with the lumps smoothed away (two attributes on her geometry), and a small
// picture in depth of which way her resting body faces around every place near it (a dab reads it at its seed, so
// that the whole dab has one tone and one plane). own(): the same attributes for a mesh made in code that is an
// upright tube (her neck); tail(): for her tail, laid out as an upright tube beside her (it has no resting place).
export function makePaint(model, geometry, set) {
  const count = model.position.length / 3, position = model.position;
  // her normals, each the average of its neighbours', 10 times over (for the dabs' planes) and 30 times (for the ground)
  const smooth = new Float32Array(model.normal), near = Array.from({ length: count }, () => new Set());
  for (let i = 0; i < model.index.length; i += 3) {
    const a = model.index[i], b = model.index[i + 1], c = model.index[i + 2];
    near[a].add(b).add(c); near[b].add(a).add(c); near[c].add(a).add(b);
  }
  const next = new Float32Array(smooth.length);
  let planes = null;
  for (let round = 0; round < 30; round++) {
    if (round === 10) planes = new Float32Array(smooth);
    for (let v = 0; v < count; v++) {
      let x = smooth[v * 3], y = smooth[v * 3 + 1], z = smooth[v * 3 + 2];
      for (const o of near[v]) { x += smooth[o * 3]; y += smooth[o * 3 + 1]; z += smooth[o * 3 + 2]; }
      const far = Math.hypot(x, y, z) || 1;
      next[v * 3] = x / far; next[v * 3 + 1] = y / far; next[v * 3 + 2] = z / far;
    }
    smooth.set(next);
  }
  const facing = new Float32Array(count * 4);
  for (let v = 0; v < count; v++) facing.set([smooth[v * 3], smooth[v * 3 + 1], smooth[v * 3 + 2], 0], v * 4);
  geometry.setAttribute('paintAt', new THREE.BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('paintN', new THREE.BufferAttribute(facing, 4));
  // (lit 'pose': which parts of her each point rides on, so that its light can be the one her pose gives that part)
  const bones = (model.info.bones || []).length, posed = set.lit === 'pose' && bones > 0, flowing = posed && set.pace === 'flow';
  const riding = (made, joints, weights) => {
    if (!posed) return;
    const n = made.attributes.position.count;
    made.setAttribute('paintJ', new THREE.BufferAttribute(joints ? new Float32Array(joints) : new Float32Array(n * 4), 4));
    made.setAttribute('paintW', new THREE.BufferAttribute(weights ? Float32Array.from(weights, (w) => w / 255) : new Float32Array(n * 4), 4));
  };
  riding(geometry, model.joints, model.weights);
  // the picture in depth: a box round her resting body, a cell every `vol` units
  const step = set.vol, pad = 0.1, min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let v = 0; v < count; v++) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], position[v * 3 + k]); max[k] = Math.max(max[k], position[v * 3 + k]); }
  const size = [0, 1, 2].map((k) => Math.ceil((max[k] - min[k] + 2 * pad) / step) + 1), low = min.map((v) => v - pad);
  const [nx, ny, nz] = size, cells = nx * ny * nz;
  let sum = new Float32Array(cells * 3), weight = new Float32Array(cells);
  for (let v = 0; v < count; v++) {                               // each point's facing, dealt out to the eight cells round it
    const f = [0, 1, 2].map((k) => (position[v * 3 + k] - low[k]) / step), i = f.map(Math.floor), t = f.map((x, k) => x - i[k]);
    for (let c = 0; c < 8; c++) {
      const ox = c & 1, oy = (c >> 1) & 1, oz = c >> 2, share = (ox ? t[0] : 1 - t[0]) * (oy ? t[1] : 1 - t[1]) * (oz ? t[2] : 1 - t[2]);
      const at = (i[0] + ox) + nx * ((i[1] + oy) + ny * (i[2] + oz));
      for (let k = 0; k < 3; k++) sum[at * 3 + k] += (set.planes === 'fine' ? planes : smooth)[v * 3 + k] * share;
      weight[at] += share;
    }
  }
  // (evened out once among the cells that hold something, then carried outward cell by cell into the empty ones,
  // 16 cells far: a seed may lie that far from her skin)
  const around = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (let round = 0; round < 17; round++) {
    const sum2 = new Float32Array(sum), weight2 = new Float32Array(weight);
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const at = x + nx * (y + ny * z), full = weight[at] > 0;
      if (round > 0 && full) continue;                            // (after the first round only empty cells take)
      let ax = 0, ay = 0, az = 0, aw = 0;
      for (const [dx, dy, dz] of around) {
        const X = x + dx, Y = y + dy, Z = z + dz;
        if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue;
        const o = X + nx * (Y + ny * Z);
        if (weight[o] <= 0) continue;
        ax += sum[o * 3] / weight[o]; ay += sum[o * 3 + 1] / weight[o]; az += sum[o * 3 + 2] / weight[o]; aw++;
      }
      if (!aw) continue;
      if (full) {
        const w = weight[at];
        sum2[at * 3] = (sum[at * 3] / w * 2 + ax) / (2 + aw) * w; sum2[at * 3 + 1] = (sum[at * 3 + 1] / w * 2 + ay) / (2 + aw) * w; sum2[at * 3 + 2] = (sum[at * 3 + 2] / w * 2 + az) / (2 + aw) * w;
      } else { sum2[at * 3] = ax / aw; sum2[at * 3 + 1] = ay / aw; sum2[at * 3 + 2] = az / aw; weight2[at] = 1; }
    }
    sum = sum2; weight = weight2;
  }
  // (pace 'flow': which part of her each cell belongs to, the part the nearest of her points rides on most, carried
  // outward as her facing is. It goes into the picture's fourth number, which nothing else reads; 255: no part)
  let part = null, centres = null;                              // (centres: the middle of each part's own skin, and how many points it is of)
  if (flowing) {
    part = new Int16Array(cells).fill(-1); centres = new Float32Array(bones * 4);
    const best = new Float32Array(cells);
    for (let v = 0; v < count; v++) {
      let most = 0;
      for (let k = 1; k < 4; k++) if (model.weights[v * 4 + k] > model.weights[v * 4 + most]) most = k;
      const bone = model.joints[v * 4 + most], f = [0, 1, 2].map((k) => (position[v * 3 + k] - low[k]) / step), i = f.map(Math.floor), t = f.map((x, k) => x - i[k]);
      for (let c = 0; c < 8; c++) {
        const ox = c & 1, oy = (c >> 1) & 1, oz = c >> 2, share = (ox ? t[0] : 1 - t[0]) * (oy ? t[1] : 1 - t[1]) * (oz ? t[2] : 1 - t[2]);
        const at = (i[0] + ox) + nx * ((i[1] + oy) + ny * (i[2] + oz));
        if (share > best[at]) { best[at] = share; part[at] = bone; }
      }
      for (let k = 0; k < 3; k++) centres[bone * 4 + k] += position[v * 3 + k];
      centres[bone * 4 + 3] += 1;
    }
    for (let round = 0; round < 17; round++) {
      const next = new Int16Array(part);
      for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        const at = x + nx * (y + ny * z);
        if (part[at] >= 0) continue;
        for (const [dx, dy, dz] of around) {
          const X = x + dx, Y = y + dy, Z = z + dz;
          if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue;
          const o = part[X + nx * (Y + ny * Z)];
          if (o >= 0) { next[at] = o; break; }
        }
      }
      part = next;
    }
  }
  const bytes = new Uint8Array(cells * 4);
  for (let at = 0; at < cells; at++) {
    // (a facing keeps its length up to 1: where both sides of a thin part of her have dealt into one cell it is short, and a dab seeded there is left out)
    const w = weight[at] || 1, x = sum[at * 3] / w, y = sum[at * 3 + 1] / w, z = sum[at * 3 + 2] / w, far = Math.max(1, Math.hypot(x, y, z));
    bytes.set([Math.round((x / far * 0.5 + 0.5) * 255), Math.round((y / far * 0.5 + 0.5) * 255), Math.round((z / far * 0.5 + 0.5) * 255), part && part[at] >= 0 ? Math.min(part[at], 254) : 255], at * 4);
  }
  const volume = new THREE.Data3DTexture(bytes, nx, ny, nz);
  volume.format = THREE.RGBAFormat; volume.type = THREE.UnsignedByteType; volume.minFilter = volume.magFilter = THREE.LinearFilter;
  volume.wrapS = volume.wrapT = volume.wrapR = THREE.ClampToEdgeWrapping; volume.unpackAlignment = 1; volume.needsUpdate = true;
  const light = new THREE.Vector3(...set.light).normalize();
  // (the picture's cells are looked up at their middles: a place p is at (p - low) / step - 0.5 cells, so the box begins half a cell before `low`)
  const uniforms = { uPaintVol: { value: volume }, uPaintMin: { value: new THREE.Vector3(...low).addScalar(-0.5 * step) },
    uPaintSpan: { value: new THREE.Vector3(nx * step, ny * step, nz * step) },
    uPaint: { value: new THREE.Vector4(set.strength, set.cell, 0, set.boil) }, uPaintTone: { value: new THREE.Vector4(set.dots[0], set.dots[1], set.hatch[0], set.hatch[1]) },
    uPaintLevels: { value: new THREE.Vector4(...set.levels) }, uPaintFace: { value: new THREE.Vector4(0, -9, 1, -9) },
    uPaintLight: { value: light }, uPaintFlow: { value: new THREE.Vector3(...set.flow) }, uPaintOwn: { value: new THREE.Vector3(set.vary, set.face, 1) },
    uPaintGround: { value: new THREE.Vector4(...set.ground) }, uPaintMore: { value: new THREE.Vector4(set.headPrint, set.scrub, 0, 0) },
    ...(flowing ? { uPaintAges: { value: new Float32Array(Math.ceil(bones / 4) * 4) }, uPaintAgeHer: { value: 0 }, uPaintLife: { value: new THREE.Vector2(...set.grow) } } : {}),
    ...(posed ? { uPaintLights: { value: Array.from({ length: bones }, () => light.clone()) }, uPaintLightHer: { value: light.clone() } } : {}) };
  const own = (made, axis = 5) => {                               // an upright tube made in code: laid round the upright line x = axis, z = 0
    const at = made.attributes.position.array, n = made.attributes.position.count, place = new Float32Array(n * 3), face = new Float32Array(n * 4);
    let cx = 0, cz = 0;
    for (let v = 0; v < n; v++) { cx += at[v * 3] / n; cz += at[v * 3 + 2] / n; }
    for (let v = 0; v < n; v++) {
      const x = at[v * 3] - cx, z = at[v * 3 + 2] - cz, far = Math.hypot(x, z) || 1;
      place.set([axis + x, at[v * 3 + 1], z], v * 3);
      face.set([x / far, 0, z / far, 1], v * 4);
    }
    made.setAttribute('paintAt', new THREE.BufferAttribute(place, 3));
    made.setAttribute('paintN', new THREE.BufferAttribute(face, 4));
    riding(made);
  };
  const tail =(made, rings, sides, radius, piece) => {           // her tail: an upright tube round x = 3, its rings one piece apart; its arrowhead on top
    const n = made.attributes.position.count, place = new Float32Array(n * 3), face = new Float32Array(n * 4);
    for (let v = 0; v < n; v++) {
      const ring = Math.min(Math.floor(v / sides), rings - 1), a = 2 * Math.PI * (v % sides) / sides, tube = v < rings * sides;
      const out = tube ? radius : radius * (1 + 0.6 * ((v - rings * sides) % 5));
      place.set([3 + Math.cos(a) * out, (tube ? ring : rings + ((v - rings * sides) % 3)) * piece, Math.sin(a) * out], v * 3);
      face.set([Math.cos(a), 0, Math.sin(a), 1], v * 4);
    }
    made.setAttribute('paintAt', new THREE.BufferAttribute(place, 3));
    made.setAttribute('paintN', new THREE.BufferAttribute(face, 4));
    riding(made);
  };
  return { uniforms, own, tail, volume, size, set, posed, bones, flowing, centres };
}

// WHICH DABS CAN REACH WHERE (kaze-render-3, 2 Dec 2026). Every pixel of her skin worked through all 54 dabs round it (27 cubes,
// two seeds), each with its hashes and two reads of her picture in depth, though only a few can reach it: her paint was most of
// what her picture costs the graphics chip. Before her picture, this small pass works out, for every small cell of her resting
// body (a third of a cube each way), which of those 54 dabs can reach ANY point in it: each dab made with paintSkin's own
// numbers, and the same exits it leaves by, its depth (|w| < 1), across (|v| < 1 + fv) and along (u past its near end, short
// of its far one), tested for the whole cell, for the most a pixel's reach may be (`bound`: fu, fv; paintSkin works through
// all 54 for a pixel that reaches further), with room to spare. A dab whose numbers come near a whole-number cut (a hash's
// fract, a floor, a cell of her picture in depth), where a rounding might put it the other way, is let in whatever it is. So
// a dab the mask leaves out is one paintSkin would have left at one of its exits: every dab that is worked out, is worked
// out exactly as before, and the picture is the same. (DAB_MISS, for checks: paintSkin works through all 54 and paints a
// pixel magenta where a dab that counts was left out of the mask.)
export const DAB_MASK_VERT = /* glsl */`
in vec3 position;
void main() { gl_Position = vec4(position.xy, 0., 1.); }`;
export const DAB_MASK_FRAG = /* glsl */`
precision highp float;
precision highp int;
precision highp sampler3D;
uniform sampler3D uPaintVol;
uniform vec3 uPaintMin, uPaintSpan;
uniform vec4 uPaint;
uniform vec3 uPaintFlow;
#ifdef PAINT_FLOW
uniform vec4 uPaintAges[(PAINT_BONES + 3) / 4];
uniform float uPaintAgeHer;
#endif
uniform ivec4 uDabGrid;                           // the grid's first cube (x, y, z), how many small cells tall a slice is
uniform vec4 uDabBound;                           // the most a pixel's fu and fv may be
uniform vec4 uDabSlack;                           // room on every test (shares of a cube), how far a facing may be off, a whole-number cut's share of its number
out uvec2 dabOut;
vec3 ph3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
bool near3(vec3 a) { return any(lessThanEqual(abs(a - floor(a + .5)), max(abs(a) * uDabSlack.z, vec3(1e-5)))); }
bool near1(float a) { return abs(a - floor(a + .5)) <= max(abs(a) * uDabSlack.z, 1e-5); }
vec3 ph3u(vec3 p, inout bool open) {             // (ph3, and whether a rounding in it could cut one of its whole numbers the other way)
  vec3 a = p * vec3(.1031, .1030, .0973);
  open = open || near3(a);
  vec3 b = fract(a);
  b += dot(b, b.yxz + 33.33);
  vec3 c = (b.xxy + b.yxx) * b.zyx;
  open = open || near3(c);
  return fract(c);
}
bool meets(vec3 mid, vec3 half_, vec3 s, vec3 n, float lo, float hi, float room) {      // (x - s) . n for some x of the box, within (lo, hi)
  float c = dot(mid - s, n), h = dot(half_, abs(n)) + room;
  return c + h > lo && c - h < hi;
}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy);
  ivec3 fc = ivec3(at.x, at.y % uDabGrid.w, at.y / uDabGrid.w), cube = fc / 3;
  vec3 g = vec3(uDabGrid.xyz + cube);
  float cell = uPaint.y;
  vec3 half_ = vec3(cell / 6.), mid = (g + (vec3(fc - cube * 3) + .5) / 3.) * cell;
  float fu = uDabBound.x, fv = uDabBound.y, room = uDabSlack.x * cell;
  uvec2 bits = uvec2(0u);
  for (int k = 0; k < 27 * SEEDS; k++) {
    int cellAt = k % 27;
    float salt = float(k / 27) * 37.7;
    vec3 id = g + vec3(float(cellAt % 3), float((cellAt / 3) % 3), float(cellAt / 9)) - 1.;
    uint bit = 1u << uint(k & 31);
    bool open = false;
#ifdef PAINT_FLOW
    vec3 r = ph3u(id + 11.3 + salt, open), q, m = vec3(.5);
    float age = uPaintAgeHer;
    vec3 home = ((id + .5 + (r - .5) * .9) * cell - uPaintMin) / uPaintSpan, texel = clamp(home, 0., .9999) * vec3(textureSize(uPaintVol, 0));
    open = open || near3(texel);
    float part = texelFetch(uPaintVol, ivec3(texel), 0).a * 255.;
    if (part < 254.5) { int bone = int(part + .5); age = uPaintAges[bone / 4][bone % 4]; }
    float own = r.x * 61.7 + r.z * 17.3;
    open = open || near1(own);
    age += fract(own);
    open = open || near1(age);
    float life = floor(age);
    life = mod(life, 256.);
    r = ph3u(id + 11.3 + salt + life * 7.31, open); q = ph3u(id.zxy + 57.7 + salt + life * 3.17, open);
#else
    vec3 r = ph3u(id + 11.3 + salt, open), q = ph3u(id.zxy + 57.7 + salt, open), m = ph3u(id.yzx + 5.3 + salt + uPaint.z * 13.1, open);
#endif
    vec3 s = (id + .5 + (r - .5) * .9) * cell;
    vec3 ns = texture(uPaintVol, (s - uPaintMin) / uPaintSpan).xyz * 2. - 1.;
    float firm = length(ns);
    ns /= max(firm, 1e-4);
    vec3 way = uPaintFlow.x < .5 ? vec3(.45, -1., 0.) : cross(ns, vec3(0., 1., 0.)) + vec3(0., -.25, 0.);
    way -= ns * dot(way, ns);
    open = open || abs(way.y) < .02 || length(way) < .3;      // (which way it runs not sure: its sign, or a direction made of a short difference)
    if (!open && firm <= .55 - uDabSlack.y) continue;         // (left at paintSkin's first exit whatever the pixel)
    bool reach = open;
    if (!reach) {
      way *= way.y > 0. ? -1. : 1.;
      vec3 al = normalize(way + vec3(1e-5, -1e-5, 0.));
      float turn = (q.x - .5) * uPaintFlow.y + (m.x - .5) * .3 * uPaint.w;
      vec3 ac = cross(ns, al);
      al = al * cos(turn) + ac * sin(turn); ac = cross(ns, al);
      float len = cell * mix(.68, .88, q.y), wid = len / uPaintFlow.z * mix(.8, 1.25, r.z);
      vec3 c0 = s + (m - .5) * .3 * uPaint.w * cell;           // (paintSkin's d is p less this)
      float far = length(abs(mid - c0) + half_), tilt = uDabSlack.y * far;
      float a2 = .3 * (r.z - .5), most = -1. + abs(a2) * (1. + fv) + .22 * (1. + fv) * (1. + fv);
      float uLo = -1. - a2 * a2 / .88 - fu - 1e-3, uHi = max(most + .09, 1.) + fu + 1e-3;      // (paintSkin's u exit over every v and fu it can have)
      reach = meets(mid, half_, c0, ns, -.45 * cell, .45 * cell, room + tilt)
        && meets(mid, half_, c0, ac, -wid * (1. + fv), wid * (1. + fv), room + 9. * tilt)
        && meets(mid, half_, c0, al, len * uLo, len * uHi, room + 9. * tilt);
    }
    if (reach) { if (k < 32) bits.x |= bit; else bits.y |= bit; }
  }
  if (uDabSlack.w > .5) bits &= uvec2(0x55555555u);      // (for checks only: a mask made wrong on purpose, every other dab left out)
  dabOut = bits;
}`;
// The pass and its picture, for her body (model: her resting points, the space her dabs are seeded in; paint: makePaint's;
// defines: her fill's SEEDS, PAINT_FLOW, PAINT_BONES). Returns the uniforms her fill reads (uDabMask, uDabGrid, uDabBound),
// make(renderer): the mask made anew when what it is made of changed (her parts' ages, the drawing), and the pass for
// compiling at the start (scene, camera).
export function makeDabMask(model, paint, defines, bound = [0.25, 0.75]) {
  const cell = paint.set.cell, P = model.position, count = P.length / 3, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let v = 0; v < count; v++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], P[v * 3 + k]); hi[k] = Math.max(hi[k], P[v * 3 + k]); }
  const g0 = lo.map((x) => Math.floor(x / cell) - 1), g1 = hi.map((x) => Math.floor(x / cell) + 1);      // (a cube of room each way)
  const n = g0.map((x, k) => g1[k] - x + 1), W = n[0] * 3, rows = n[1] * 3, H = rows * n[2] * 3;
  const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedIntType, format: THREE.RGIntegerFormat, internalFormat: 'RG32UI',
    depthBuffer: false, stencilBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  const own = { uDabGrid: { value: new THREE.Vector4(g0[0], g0[1], g0[2], rows) }, uDabBound: { value: new THREE.Vector4(bound[0], bound[1], 0, 0) },
    uDabSlack: { value: new THREE.Vector4(0.004, 0.004, 4e-7, 0) } };
  const u = paint.uniforms, shared = ['uPaintVol', 'uPaintMin', 'uPaintSpan', 'uPaint', 'uPaintFlow', 'uPaintAges', 'uPaintAgeHer'];
  const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, defines: { ...defines }, vertexShader: DAB_MASK_VERT, fragmentShader: DAB_MASK_FRAG,
    uniforms: { ...Object.fromEntries(shared.filter((name) => u[name]).map((name) => [name, u[name]])), ...own }, depthTest: false, depthWrite: false });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(mesh);
  // (made anew only when what it is made of has changed: her parts' ages and her own, the drawing, the cell and the flow)
  const was = { key: null };
  const keyNow = () => [u.uPaint.value.y, u.uPaint.value.z, u.uPaint.value.w, u.uPaintFlow.value.x, u.uPaintFlow.value.y, u.uPaintFlow.value.z,
    u.uPaintAgeHer ? u.uPaintAgeHer.value : 0, ...(u.uPaintAges ? u.uPaintAges.value : [])].join();
  function make(renderer) {
    const key = keyNow();
    if (key === was.key) return false;
    const before = renderer.getRenderTarget(), clearing = renderer.autoClear;
    renderer.autoClear = false;                   // (a picture of whole numbers cannot be cleared with a colour; every cell is written anyway)
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(before);
    renderer.autoClear = clearing;
    was.key = key;
    own.uDabBound.value.w = 1;
    return true;
  }
  return { uniforms: { uDabMask: { value: target.texture }, uDabGrid: own.uDabGrid, uDabBound: own.uDabBound }, make, scene, camera, target, slack: own.uDabSlack,
    info: { cubes: n, cells: W * H, size: [W, H], bound } };
}

// A plate of a trail (her.js `trails`: smears and multiples): the points of a limb as they stood in a pose she has left,
// drawn as her fill draws a point of her body (nothing of the lift of her head: these are her hands and feet). Its line:
// the same points pushed out sideways by its width, as HULL_VERT does it, the far side drawn.
export const PAINT_PLATE_VERT = /* glsl */`
uniform float uNear;                              // how much nearer the viewer it counts than it is (a copy of her typing hand lies on her keys, not in them)
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  mv.z += uNear;
  gl_Position = projectionMatrix * mv;
}`;
// A sweep of a trail (her.js `trails`, PAINT.trailSweep): its strokes, drawn where the stencil lets them (on the arm and hand that
// swept, nowhere else), whatever lies nearer (kaze-behaviour-22, B15 of UPDATE 22:45: no stroke over her chest or hips, or anywhere
// else on her or beside her).
export const PAINT_SWEEP_VERT = /* glsl */`
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;
export const PAINT_PLATE_LINE_VERT = /* glsl */`
uniform float uWidth, uNear;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vec3 vn = normalize(normalMatrix * normal);
  float flat_ = length(vn.xy);
  mv.xy += vn.xy / max(flat_, 1e-5) * uWidth * step(1e-4, flat_);
  mv.z += uNear;
  gl_Position = projectionMatrix * mv;
}`;

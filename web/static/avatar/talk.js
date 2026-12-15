// Her mouth while she speaks (round 11, 20 Nov 2026; Albert: "make sure that she's actually talking visually when she's
// speaking to me, like opening her mouth and talking"). Pure numbers, no drawing: her.js asks it which of her mouth
// drawings (MOUTHS: smirk, slit, open, wide, round, flat) to show at a moment, and lays that over her mood's face (her
// eyes, blinks and brows go on; when a line ends her mood's mouth comes back). Two ways:
//   - textLine(text, seconds): from the line's words when there is no sound to read. A mouth opening for each syllable
//     (wide on a, round on o, open on e i u; a shut flat mouth on m, b, p; nearly shut between syllables), a pause at a
//     comma and a longer one at a full stop, laid over `seconds` (or about TALK.rate sounds a second if none is given).
//   - loudMouth(): from the loudness of the sound being spoken, moment by moment (the app reads it off the playing sound
//     with an analyser): shut in a silence, a little open on a quiet sound, wide on a loud one, with a short hold so that
//     no drawing is shown for less than TALK.hold seconds (two pictures at 24 a second) and it does not flicker.
// tools/model/talk_check.py checks both (rate of openings, closing in a silence, following the loudness, the hold).

export const TALK = {
  rate: 14,          // sounds (letters) a second when no length is given: ordinary speech is 12 to 15 sounds a second
  hold: 0.085,       // the shortest time a drawing is shown (2 pictures at 24 a second: 0.0833)
  comma: 0.2,        // the pause at a comma (and ; :), seconds, at TALK.rate
  stop: 0.42,        // the pause at a full stop (and ! ?), seconds, at TALK.rate
  onset: 0.32,       // the share of a syllable her lips close for its first consonants (at most)
  // from sound: the loudness against the loudest of the last moments (peak), into her mouths
  bands: [0.2, 0.45, 0.75],      // under 0.2 shut, under 0.45 a little open (slit), under 0.75 open, above wide
  give: 0.05,        // hysteresis: a band is left only this far past its edge
  fall: 1.2,         // the peak sinks to 1/e in this many seconds of quieter sound
  floor: 0.2,        // the peak is never under this (a quiet hiss is not read as speech)
  hush: 0.04,        // under this loudness (0..1) it is silence, whatever the peak
  dip: 0.7,  // a syllable's end: the loudness falls under this share of the loudest since her mouth opened -> nearly shut
  rise: 1.1,         // a syllable's start: it rises over this share of the quietest since she nearly shut (+ 0.03) -> open again
};

export const SHUT = new Set(['smirk', 'flat']);              // her lips together
export const OPEN = new Set(['open', 'wide', 'round']);      // an opening (slit: a little open, between the two)

const VOWEL = /[aeiouyáéíóúůýěäöü]/;

// A word into syllables: [{ onset: its first consonants, vowel: its vowels, coda: the consonants it ends on (last only) }].
function syllables(word) {
  const w = word.toLowerCase().replace(/[^\p{L}]/gu, '');
  const parts = [];
  let i = 0;
  while (i < w.length) {
    let onset = '';
    while (i < w.length && !VOWEL.test(w[i])) onset += w[i++];
    let vowel = '';
    while (i < w.length && VOWEL.test(w[i])) vowel += w[i++];
    if (!vowel) { if (parts.length) parts[parts.length - 1].coda += onset; else parts.push({ onset, vowel: '', coda: '' }); break; }
    parts.push({ onset, vowel, coda: '' });
  }
  // a silent e at the end (gone, came, choice, alive) is no syllable of its own
  const last = parts[parts.length - 1];
  if (parts.length > 1 && last.vowel === 'e' && !last.coda && last.onset && !/l$/.test(last.onset)) {
    parts.pop();
    parts[parts.length - 1].coda += last.onset;
  }
  // a consonant between two vowels goes with the next syllable; two or more: the first stays with this one
  for (let k = 0; k + 1 < parts.length; k++) {
    const next = parts[k + 1];
    if (next.onset.length > 1) { parts[k].coda += next.onset[0]; next.onset = next.onset.slice(1); }
  }
  return parts.length ? parts : [{ onset: w, vowel: '', coda: '' }];
}

// The drawing for a syllable's vowel; `light`: a short syllable that is not the word's first, opened less.
function vowelMouth(vowel, light) {
  const v = vowel[0] || 'e';
  const m = /[aá]/.test(v) ? 'wide' : /[oóuů]/.test(v) && !/^u$/.test(vowel) ? 'round' : 'open';
  return light && m === 'wide' ? 'open' : m;
}

// A line's mouths from its text: { length (s), marks: [[t, mouth], ...] (each held until the next; after length: none),
// words: [[from, to, word], ...] }.
export function textLine(text, seconds) {
  const tokens = String(text || '').match(/[\p{L}\p{N}'’-]+|[,;:]|[.!?…]+/gu) || [];
  const plan = [];                                             // a pause: { weight, word: -1 }; a syllable: { weight, word, s, k, n }
  const words = [];
  for (const token of tokens) {
    if (/^[,;:]$/.test(token)) { plan.push({ weight: TALK.comma * TALK.rate, word: -1 }); continue; }
    if (/^[.!?…]+$/.test(token)) { plan.push({ weight: TALK.stop * TALK.rate, word: -1 }); continue; }
    const index = words.push(token) - 1;
    const spoken = /^\p{N}+$/u.test(token) ? Array.from(token, () => ({ onset: 'n', vowel: 'i', coda: 'n' })) : syllables(token);
    spoken.forEach((s, k) => plan.push({ weight: Math.max(1.6, s.onset.length + s.vowel.length + s.coda.length), word: index, s, k, n: spoken.length }));
  }
  while (plan.length && plan[plan.length - 1].word < 0) plan.pop();      // (no pause after the last word: the line ends)
  const total = plan.reduce((a, p) => a + p.weight, 0) || 1;
  const length = seconds > 0 ? seconds : total / TALK.rate;
  const scale = length / total, hold = TALK.hold;
  // each syllable in seconds: her lips nearly shut for its first consonants (flat on m, b, p; slit otherwise; at least
  // the hold, so that every syllable is a new opening), its vowel's mouth, a flat end on a last m, b, p
  let marks = [], at = 0;
  const spans = [];
  const put = (mouth, d) => { if (!(marks.length && marks[marks.length - 1][1] === mouth)) marks.push([at, mouth]); at += d; };
  for (const p of plan) {
    const d = p.weight * scale;
    if (p.word < 0) { put('smirk', d); continue; }
    const { s, k, n } = p, before = marks.length ? marks[marks.length - 1][1] : 'smirk';
    let close = 0, tail = 0;
    if (d >= 2 * hold && !(before === 'smirk' && !s.onset)) {
      const share = s.onset ? Math.min(TALK.onset, 0.14 * (s.onset.length + 1)) : 0.22;
      close = Math.min(Math.max(hold, share * d), d - hold);
    }
    if (/[mbp]$/.test(s.coda) && k === n - 1 && d - close >= 2 * hold) tail = Math.max(hold, 0.2 * d);
    const from = at;
    if (close) put(/^[mbp]/.test(s.onset) ? 'flat' : 'slit', close);
    put(vowelMouth(s.vowel, k > 0 && p.weight < 3), d - close - tail);
    if (tail) put('flat', tail);
    if (spans[p.word]) spans[p.word][1] = at; else spans[p.word] = [from, at];
  }
  for (let pass = 0; pass < 4; pass++) {
    const kept = [];
    for (let k = 0; k < marks.length; k++) {
      const end = k + 1 < marks.length ? marks[k + 1][0] : length;
      if (end - marks[k][0] >= TALK.hold - 1e-6 || marks.length < 2) { kept.push(marks[k]); continue; }
      if (!kept.length) { if (marks[k + 1]) marks[k + 1] = [marks[k][0], marks[k + 1][1]]; continue; }      // (the first: the next begins sooner)
      // (a short one in the middle: the one before goes on over it)
    }
    marks = kept.filter((m, k) => !k || kept[k - 1][1] !== m[1]);
  }
  return { length, marks, words: words.map((w, k) => [spans[k] ? spans[k][0] : 0, spans[k] ? spans[k][1] : 0, w]) };
}

// The drawing of a text line at a moment t of it (seconds from its beginning); null before it or after its end.
export function textMouth(line, t) {
  if (!(t >= 0) || t >= line.length) return null;
  let mouth = null;
  for (const [at, m] of line.marks) { if (at <= t + 1e-9) mouth = m; else break; }
  return mouth;
}

// The word being said at t (for a caption), or ''.
export function textWord(line, t) {
  for (const [a, b, w] of line.words) if (t >= a - 0.02 && t < b + 0.06) return w;
  return '';
}

// From sound: a follower fed (t, loudness 0..1) at every picture; it answers the drawing to show. t: seconds from the
// sound's beginning. line (optional, textLine of the words being played, as long as the sound): the syllables come from
// the words and the sound says when she is silent and how wide she may open (the app knows both: talk_check measured
// the sound alone at 2.5 openings a second on her proof line, under the 3 that looks like talking, and the two together
// at the numbers in the note); without it, the syllables come from the dips and rises of the sound itself.
export function loudMouth(line) {
  const alone = soundMouth();
  let mouth = 'smirk', since = -Infinity;
  return {
    step(t, level) {
      const heard = alone.step(t, level), said = line ? textMouth(line, t) : null;
      let want = heard;
      // (silent: shut; a word's opening is as wide as the sound is loud: wide when loud, never wide when it is not)
      if (said) want = alone.band === 0 ? 'smirk' : said === 'wide' && alone.band < 3 ? 'open' : said === 'open' && alone.band === 3 ? 'wide' : said;
      if (want !== mouth && t - since >= TALK.hold - 1e-9) { mouth = want; since = t; }
      return mouth;
    },
    get mouth() { return mouth; },
  };
}

function soundMouth() {
  let mouth = 'smirk', since = -Infinity, last = null, peak = TALK.floor, opens = 0, top = 0, low = 0, heard = 0;
  const [b0, b1, b2] = TALK.bands;
  const band = (m) => (SHUT.has(m) ? 0 : m === 'slit' ? 1 : m === 'wide' ? 3 : 2);
  return {
    step(t, level) {
      const dt = last === null ? 0 : Math.max(0, t - last);
      last = t;
      level = Math.max(0, Math.min(1, +level || 0));
      peak = Math.max(level, TALK.floor, peak * Math.exp(-dt / TALK.fall));
      const open = level < TALK.hush ? 0 : level / peak, now = band(mouth), g = TALK.give;
      top = Math.max(top, level); low = Math.min(low, level);
      // how wide, from the loudness against the loudest of the last second, with a give at each edge from where it is
      let want = open < b0 ? 0 : open < b1 ? 1 : open < b2 ? 2 : 3;
      if (want > now && open < [b0, b1, b2][want - 1] + g) want = want - 1 > now ? want - 1 : now;
      if (want < now && open > [b0, b1, b2][now - 1] - g && level >= TALK.hush) want = now;
      heard = want;                                            // (how open the sound alone says, before the syllables: for loudMouth(line))
      // the syllables: open, her lips nearly close when the sound dips under the loudest since she opened; shut or nearly,
      // they open only on a new rise (so that loud speech is not one long wide mouth)
      if (now >= 2 && want >= 2 && level < top * TALK.dip) want = 1;
      if (now <= 1 && want >= 2 && level < low * TALK.rise + 0.03) want = now;
      else if (now <= 1 && open >= b0 + g && level >= low * TALK.rise + 0.03) want = Math.max(want, 2);      // (a rise from nearly shut is a new syllable, quiet or not)
      if (want !== now && t - since >= TALK.hold - 1e-9) {
        if (want >= 2 && now < 2) opens++;
        mouth = want === 0 ? 'smirk' : want === 1 ? 'slit' : want === 3 ? 'wide' : opens % 4 === 2 ? 'round' : 'open';
        since = t;
        top = low = level;
      }
      return mouth;
    },
    get band() { return heard; },
  };
}

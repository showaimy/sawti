// For videos with a "song" (engine/sing.py): where the music is at a moment, so that the picture dances on every note.
//   const S = score(timing);
//   S.beat(t)   : taps of the foot since the first bar (2.5 = half way through the third); negative in the intro.
//   S.bounce(t) : 0 on the tap, 1 between two taps: for bodies that hop along.   S.sway(t): -1..1, one way on each tap.
//   S.note(t)   : { i, k, hit, t, d, midi, line, word } the note being sung (i = -1 before the first): k 0..1 through it, hit 1 at its start and falling.
//   S.open(t)   : 0..1, how wide a singing mouth is: drawInch(c, { sing: S.open(t) }).
//   S.line(i)   : { t, end, notes } of a line; S.at(i) the time of beat i.
// Cut and change place on a line's first beat, never inside a word.
import { inv } from './core.mjs';

export function score(timing) {
  const { notes, start, beat } = timing.song;
  const index = (t) => notes.findLastIndex((n) => n.t <= t + 1e-6);
  const note = (t) => {
    const i = index(t); if (i < 0) return { i, k: 0, hit: 0, line: 0, word: 0, midi: notes[0].midi, t: 0, d: notes[0].t };
    const n = notes[i]; return { ...n, i, k: inv(n.t, n.t + n.d, t), hit: Math.exp(-(t - n.t) * 7) };
  };
  const taps = (t) => (t - start) / beat;
  return {
    notes, note, beat: taps, at: (i) => start + i * beat,
    bounce: (t) => Math.abs(Math.sin(Math.PI * taps(t))), sway: (t) => Math.sin(Math.PI * taps(t)),
    open: (t) => { const n = note(t); return n.i < 0 || t > n.t + n.d ? 0 : Math.min(1, (t - n.t) / 0.05) * (1 - inv(0.7, 1, n.k)) * (0.75 + 0.25 * n.hit); },
    line: (i) => { const own = notes.filter((n) => n.line === i); return { t: own[0].t, end: own.at(-1).t + own.at(-1).d, notes: own }; },
  };
}
/** The tune on toy bells, as sound cues: for the bars where nobody sings. */
export const bells = (S, from, to, shift = 0, gain = 0.6) => S.notes.filter((n) => n.t >= from && n.t < to).map((n) => ({ t: n.t + shift, type: 'note', note: n.midi + 12, d: 0.9, gain }));

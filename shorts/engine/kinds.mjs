// The kinds of video the channel makes, and which ones are due next, so that no day is all lessons and no kind is forgotten.
// usage: node engine/kinds.mjs [count]   -> the kinds to make now ("kind" in video.json), most overdue first
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// share: how many of every ten videos. The rest are the limits engine/bar.mjs holds that kind to.
//   sizes: two shots in a row must differ in distance; loop: how different the last picture may be from the first.
const story = { shots: 5, longest: 5.5, shortest: 1, sizes: true, newPicture: 0.13, voiceBy: 0.6, words: [30, 75], seconds: [14, 40] };
export const KINDS = {
  game: { ...story, share: 3, shots: 4, longest: 7.5, sizes: false, newPicture: 0.1, words: [8, 50], seconds: [12, 35] },
  loop: { ...story, share: 2, shots: 0, voiceBy: 3, words: [0, 20], seconds: [10.5, 40], loop: 0.03 },
  funny: { ...story, share: 2, voiceBy: 4, words: [0, 25], seconds: [10.5, 30] },
  race: { ...story, share: 1, shots: 4, longest: 9, sizes: false, newPicture: 0.08, voiceBy: 1.5, words: [0, 50], seconds: [15, 40] },
  whatif: { ...story, share: 1 },
  wonder: { ...story, share: 1 },
};

/** made: the kinds of the earlier videos, newest first. */
export function due(made, count) {
  const done = made.slice(0, 20), out = [];
  while (out.length < count) {
    const all = [...out, ...done], n = all.length + 1;
    const behind = (k) => (KINDS[k].share / 10) * n - all.filter((x) => x === k).length + (all[0] === k ? -1 : 0); // never the same kind twice running
    out.unshift(Object.keys(KINDS).reduce((a, b) => (behind(b) > behind(a) ? b : a)));
  }
  return out.reverse();
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const dir = path.resolve(import.meta.dirname, '../videos'), read = (d, f) => JSON.parse(readFileSync(path.join(dir, d, f), 'utf8'));
  const made = readdirSync(dir).filter((d) => existsSync(path.join(dir, d, 'publish.json'))).map((d) => ({ p: read(d, 'publish.json'), v: read(d, 'video.json') }))
    .filter((x) => x.p.madeForKids).sort((a, b) => new Date(b.p.publishAt) - new Date(a.p.publishAt)).map((x) => x.v.kind ?? 'wonder');
  console.log(due(made, +(process.argv[2] ?? 2)).join('\n'));
}

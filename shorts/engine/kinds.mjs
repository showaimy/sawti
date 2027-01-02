// The kinds of video the channel makes, and which ones are due next, so that no day is all lessons and no kind is forgotten.
// The looks (lib/looks.mjs) are dealt out the same way, so that no two days look alike.
// usage: node engine/kinds.mjs [count]   -> the kinds to make now and their looks ("kind" and "look" in video.json), most overdue first
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { LOOKS } from './lib/looks.mjs';

// share: how many of every ten videos. The rest are the limits engine/bar.mjs holds that kind to.
//   sizes: two shots in a row must differ in distance; loop: how different the last picture may be from the first.
const story = { shots: 5, longest: 5.5, shortest: 1, sizes: true, newPicture: 0.13, voiceBy: 0.6, words: [30, 75], seconds: [14, 40] };
export const KINDS = { // shares since 2 January 2027, from engine/starts.mjs: on small channels songs are shown to children, games and facts hardly
  song: { ...story, share: 6, shots: 5, longest: 8, sizes: false, newPicture: 0.1, voiceBy: 1.3, words: [10, 90], seconds: [14, 45] },
  game: { ...story, share: 0.5, shots: 4, longest: 7.5, sizes: false, newPicture: 0.1, words: [8, 50], seconds: [12, 35] },
  loop: { ...story, share: 1, shots: 0, voiceBy: 3, words: [0, 20], seconds: [10.5, 40], loop: 0.03 },
  funny: { ...story, share: 1, voiceBy: 4, words: [0, 25], seconds: [10.5, 30] },
  race: { ...story, share: 0.25, shots: 4, longest: 9, sizes: false, newPicture: 0.08, voiceBy: 1.5, words: [0, 50], seconds: [15, 40] },
  whatif: { ...story, share: 1 },
  wonder: { ...story, share: 0.25 },
};
const SINCE = new Date('2027-01-02T23:30:00Z'); // the shares count the videos that go public from here on

/** made: the kinds (or looks) of the earlier videos, newest first. */
export function due(made, count, table = KINDS) {
  const done = made.slice(0, 20), out = [];
  while (out.length < count) {
    const all = [...out, ...done], n = all.length + 1;
    const behind = (k) => (table[k].share / 10) * n - all.filter((x) => x === k).length + (all[0] === k ? -1 : 0); // never the same kind twice running
    out.unshift(Object.keys(table).reduce((a, b) => (behind(b) > behind(a) ? b : a)));
  }
  return out.reverse();
}

/** The children's videos made so far, newest first: { id, kind, look, at, up }, up once YouTube has it. */
export function earlier() {
  const dir = path.resolve(import.meta.dirname, '../videos'), read = (d, f) => JSON.parse(readFileSync(path.join(dir, d, f), 'utf8'));
  return readdirSync(dir).filter((d) => existsSync(path.join(dir, d, 'publish.json'))).map((d) => ({ p: read(d, 'publish.json'), v: read(d, 'video.json') }))
    .filter((x) => x.p.madeForKids).sort((a, b) => new Date(b.p.publishAt) - new Date(a.p.publishAt)).map((x) => ({ id: x.v.id, kind: x.v.kind ?? 'wonder', look: x.v.look ?? 'ink', at: x.p.publishAt, up: existsSync(path.join(dir, x.v.id, 'published.json')) }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const { queue } = await import('./waiting.mjs'), { waiting, space } = queue();
  const made = earlier(), n = Math.min(+(process.argv[2] ?? 2), Math.max(0, space - waiting.length)), looks = due(made.map((x) => x.look), n, LOOKS);
  if (waiting.length) console.log(`first: YouTube refused ${waiting.length} finished videos (${waiting.map((v) => v.id).join(', ')}): ${space ? 'node engine/waiting.mjs --retry, commit, push' : 'there is no room for them yet'}`);
  console.log(due(made.filter((x) => new Date(x.at) > SINCE).map((x) => x.kind), n).map((k, i) => `${k}, look: ${looks[i]}`).join('\n') || `make no new video now: YouTube takes about ${space} more uploads today`);
}

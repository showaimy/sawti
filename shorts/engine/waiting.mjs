// Finished videos YouTube has not taken yet, and how many more uploads it takes now. It refuses more than about ten a day
// ("The user has exceeded the number of videos they may upload"), and a refused video stays behind until its publish.json changes.
// usage: node engine/waiting.mjs [--retry]   --retry gives as many as fit now a new publishing time: commit and push that to upload them
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { free } from './slots.mjs';

export const A_DAY = 10; // on 1 January 2027, a day that ends at midnight in California, ten went up and the eleventh was refused
const day = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
const HOUR = 3600e3, BUSY = { flat: 1, blender: 5 }; // hours a pushed video may still be rendering

/** How many uploads YouTube still takes: those of its day so far and those on their way count. */
export const room = (uploads, now, busy = 0) => Math.max(0, A_DAY - busy - uploads.filter((t) => day(t) === day(now)).length);

/** Times for the waiting videos, oldest first, so that none has the look of the two before or after it. */
export function fit(waiting, others, slots, count) {
  const out = [];
  const near = (at, look) => {
    const gap = (v) => new Date(v.at) - new Date(at), all = [...others, ...out].sort((a, b) => Math.abs(gap(a)) - Math.abs(gap(b)));
    return [...all.filter((v) => gap(v) < 0).slice(0, 2), ...all.filter((v) => gap(v) > 0).slice(0, 2)].some((v) => v.look === look);
  };
  for (const at of slots) {
    const v = out.length < count && waiting.find((w) => !out.some((o) => o.id === w.id) && !near(at, w.look));
    if (v) out.push({ ...v, at });
  }
  return out;
}

/** publish.json with a new time. It also counts the tries, because only a changed file starts an upload and the time may be the same. */
export function again(text, at) {
  const tries = +(/"tries":\s*(\d+)/.exec(text)?.[1] ?? 1) + 1;
  return text.replace(/\s*"tries":\s*\d+,/, '').replace(/(\s*)"publishAt":\s*"[^"]*"/, `$1"tries": ${tries},$1"publishAt": "${at}"`);
}

/** Every video with a publish.json: { id, file, look, at, state: 'up' | 'busy' | 'waiting' | 'new', uploaded }. */
export function all(now = new Date()) {
  const dir = path.resolve(import.meta.dirname, '../videos'), read = (f) => JSON.parse(readFileSync(f, 'utf8'));
  return readdirSync(dir).filter((d) => existsSync(path.join(dir, d, 'publish.json'))).map((d) => {
    const file = path.join(dir, d, 'publish.json'), done = path.join(dir, d, 'published.json'), meta = read(path.join(dir, d, 'video.json'));
    const v = { id: d, file, look: meta.look ?? 'ink', at: read(file).publishAt };
    if (existsSync(done)) return { ...v, state: 'up', uploaded: read(done).at };
    const pushed = +execFileSync('git', ['log', '-1', '--format=%ct', '--', file], { cwd: dir, encoding: 'utf8' }) * 1000;
    return { ...v, state: !pushed ? 'new' : now - pushed < (meta.renderer === 'blender' ? BUSY.blender : BUSY.flat) * HOUR ? 'busy' : 'waiting' };
  });
}

/** What is waiting, oldest first, and the room there is. */
export function queue(now = new Date()) {
  const videos = all(now), is = (s) => videos.filter((v) => v.state === s);
  return { videos, waiting: is('waiting').sort((a, b) => new Date(a.at) - new Date(b.at)), space: room(is('up').map((v) => v.uploaded), now, is('busy').length) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const now = new Date(), { videos, waiting, space } = queue(now);
  console.log(`YouTube takes about ${space} more now; waiting: ${waiting.map((v) => v.id).join(', ') || 'none'}`);
  if (process.argv.includes('--retry')) {
    const others = videos.filter((v) => v.state !== 'waiting');
    for (const v of fit(waiting, others, free(others.map((o) => o.at).filter(Boolean), now, waiting.length + 12), space)) {
      writeFileSync(v.file, again(readFileSync(v.file, 'utf8'), v.at));
      console.log(`${v.id}: ${v.at}`);
    }
  }
}

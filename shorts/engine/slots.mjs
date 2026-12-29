// The next free publishing times: ten a day, spread over the hours the audience is awake.
// usage: node engine/slots.mjs [count]   -> one ISO time per line, for "publishAt" in publish.json
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const SLOTS = ['00:00', '02:00', '12:00', '14:00', '15:30', '17:00', '18:30', '20:00', '21:30', '23:00']; // UTC
const LEAD = 4 * 3600e3; // a 3D video needs up to about 3 hours to render and upload

export function free(taken, now, count) {
  const used = new Set(taken.map((t) => new Date(t).getTime())), out = [];
  for (let day = 0; out.length < count; day++) {
    const date = new Date(now.getTime() + day * 864e5).toISOString().slice(0, 10);
    for (const s of SLOTS) {
      const t = new Date(`${date}T${s}:00Z`).getTime();
      if (t >= now.getTime() + LEAD && !used.has(t) && out.length < count) out.push(new Date(t).toISOString());
    }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const videos = path.resolve(import.meta.dirname, '../videos');
  const taken = readdirSync(videos).map((d) => path.join(videos, d, 'publish.json')).filter(existsSync)
    .map((f) => JSON.parse(readFileSync(f, 'utf8')).publishAt).filter(Boolean);
  console.log(free(taken, new Date(), +(process.argv[2] ?? 1)).join('\n'));
}

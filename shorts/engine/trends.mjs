// What is working now for children's fact videos on YouTube: short videos that did far better than their own channel usually does.
// A million views on a giant channel says little; ten times the channel's own median says the idea is strong.
// usage: node engine/trends.mjs <out.json>
// Needs the same YouTube secrets as publish.mjs. It only reads public numbers. YouTube wants such data kept no longer than
// 30 days, so the workflow puts the file on the branch claude/trends and replaces it there, without history.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { signIn } from './publish.mjs';

const API = 'https://www.googleapis.com/youtube/v3', DAY = 864e5;
const SEARCHES = { // by kind of video, so the standouts of each kind can be compared
  facts: ['animal facts for kids', 'space planets for kids', 'science for kids animation'],
  whatif: ['what if cartoon for kids'],
  game: ['guess the animal game for kids', 'find the odd one out kids', 'which one is different quiz kids', 'spot the difference kids shorts'],
  loop: ['satisfying loop animation kids', 'satisfying marble run animation', 'color ball animation kids'],
  race: ['marble race animation', 'animal race animation kids'],
  funny: ['funny cartoon for kids no talking', 'cute character animation short'],
  music: ['kids dance cartoon short', 'counting song kids short'],
};
const SINCE = 60, CHANNELS = 25, LEAST = 4, LONGEST = 180;

export const seconds = (iso = 'PT0S') => { // a planned live stream has no length yet
  const [, h = 0, m = 0, s = 0] = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/) ?? [, 1e6]; return +h * 3600 + +m * 60 + +s; };
export function median(list) { const s = [...list].sort((a, b) => a - b), i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; }

/** Each video against the median of its channel's other videos; channels with too few of them are left out. */
export function outliers(videos, others) {
  return videos.flatMap((v) => {
    const rest = (others[v.channelId] ?? []).filter((o) => o.id !== v.id).map((o) => o.views);
    if (rest.length < LEAST) return [];
    const usual = median(rest);
    return [{ ...v, usual, times: +(v.views / Math.max(usual, 1)).toFixed(1) }];
  }).sort((a, b) => b.times - a.times);
}

export async function trends(token, now = new Date()) {
  const get = async (what, q) => {
    const r = await fetch(`${API}/${what}?${new URLSearchParams(q)}`, { headers: { Authorization: `Bearer ${token}` } });
    if (r.status === 404) return { items: [] }; // a channel without an uploads list
    if (!r.ok) throw new Error(`reading ${what} failed (${r.status}): ${(await r.text()).slice(0, 300)}`);
    return r.json();
  };
  const read = async (ids) => {
    const out = [];
    for (let i = 0; i < ids.length; i += 50) out.push(...((await get('videos', { part: 'snippet,statistics,contentDetails,status', maxResults: '50', id: ids.slice(i, i + 50).join(',') })).items ?? []));
    return out.map((v) => ({
      id: v.id, title: v.snippet.title, channel: v.snippet.channelTitle, channelId: v.snippet.channelId, published: v.snippet.publishedAt,
      views: +(v.statistics?.viewCount ?? 0), seconds: seconds(v.contentDetails.duration), forKids: v.status?.madeForKids ?? null,
      viewsPerDay: Math.round(+(v.statistics?.viewCount ?? 0) / Math.max(1, (now - new Date(v.snippet.publishedAt)) / DAY)),
    })).filter((v) => v.seconds > 0 && v.seconds <= LONGEST);
  };
  const ids = new Map(); // video -> the kind it was found under first
  for (const [kind, q] of Object.entries(SEARCHES).flatMap(([k, list]) => list.map((x) => [k, x]))) {
    const d = await get('search', { part: 'id', type: 'video', order: 'viewCount', videoDuration: 'short', safeSearch: 'strict', relevanceLanguage: 'en', maxResults: '50', publishedAfter: new Date(now - SINCE * DAY).toISOString(), q });
    for (const v of d.items ?? []) if (!ids.has(v.id.videoId)) ids.set(v.id.videoId, kind);
  }
  const english = (v) => (v.title.match(/[\x20-\x7e]/g) ?? []).length / v.title.length > 0.85;
  const found = (await read([...ids.keys()])).filter(english).map((v) => ({ kind: ids.get(v.id), ...v })).sort((a, b) => b.viewsPerDay - a.viewsPerDay), others = {};
  const perKind = Object.keys(SEARCHES).flatMap((k) => [...new Set(found.filter((v) => v.kind === k).map((v) => v.channelId))].slice(0, CHANNELS));
  for (const ch of new Set(perKind)) {
    const list = (await get('playlistItems', { part: 'contentDetails', maxResults: '50', playlistId: `UU${ch.slice(2)}` })).items ?? [];
    others[ch] = (await read(list.map((v) => v.contentDetails.videoId))).filter((v) => now - new Date(v.published) > 2 * DAY); // newer ones have not had their views yet
  }
  const top = outliers(found, others).filter((v) => v.times >= 2).filter((v, i, all) => all.slice(0, i).filter((o) => o.kind === v.kind).length < 15).map(({ channelId, ...v }) => ({ ...v, url: `https://youtube.com/shorts/${v.id}` }));
  return { at: now.toISOString(), searched: found.length, channels: Object.keys(others).length, videos: top };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const r = await trends(await signIn(process.env)).catch((e) => { console.log(`::error::${e.message.replace(/\s+/g, ' ')}`); process.exit(1); });
  writeFileSync(process.argv[2], JSON.stringify(r, null, 2) + '\n');
  console.log(`${r.videos.length} standouts among ${r.searched} videos of ${r.channels} channels`);
}

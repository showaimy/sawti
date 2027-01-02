// How small children's channels start: the whole life of those with a breakout video, and what a fresh short video usually gets.
// The breakouts alone mislead (nobody lists the channels that stayed at zero), so a plain sample of new videos stands beside them.
// usage: node engine/starts.mjs <trends.json> <out.json>     after trends.mjs; same secrets, same 30-day rule
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { signIn } from './publish.mjs';
import { median, seconds } from './trends.mjs';

const API = 'https://www.googleapis.com/youtube/v3', DAY = 864e5;
const SMALL = 3000, LIVES = 30, PAGES = 4; // usual views of a small channel; how many channels, and pages of 50 uploads each
const SAMPLE = ['cartoon for kids', 'funny animals animation', 'guess game for kids', 'science for kids', 'kids song', 'toy animation'];

export const share = (list, least) => (list.length ? +(list.filter((v) => v.views >= least).length / list.length).toFixed(3) : null);
export const sum = (list) => ({ videos: list.length, median: list.length ? median(list.map((v) => v.views)) : null, over100: share(list, 100), over1000: share(list, 1000), over10000: share(list, 10000) });

async function main(from, to) {
  const now = new Date(), token = await signIn(process.env);
  const get = async (what, q) => {
    const r = await fetch(`${API}/${what}?${new URLSearchParams(q)}`, { headers: { Authorization: `Bearer ${token}` } });
    if (r.status === 404) return { items: [] };
    if (!r.ok) throw new Error(`reading ${what} failed (${r.status}): ${(await r.text()).slice(0, 300)}`);
    return r.json();
  };
  const many = async (what, part, ids) => {
    const out = [];
    for (let i = 0; i < ids.length; i += 50) out.push(...((await get(what, { part, maxResults: '50', id: ids.slice(i, i + 50).join(',') })).items ?? []));
    return out;
  };
  const video = (v) => ({
    id: v.id, title: v.snippet.title, at: v.snippet.publishedAt, views: +(v.statistics?.viewCount ?? 0), likes: +(v.statistics?.likeCount ?? 0), seconds: seconds(v.contentDetails?.duration),
    forKids: v.status?.madeForKids ?? null, category: v.snippet.categoryId, tags: v.snippet.tags?.length ?? 0, language: v.snippet.defaultAudioLanguage ?? v.snippet.defaultLanguage ?? null, text: v.snippet.description?.slice(0, 220), channelId: v.snippet.channelId,
  });
  const read = async (ids) => (await many('videos', 'snippet,statistics,contentDetails,status', ids)).map(video);
  const channels = async (ids) => Object.fromEntries((await many('channels', 'snippet,statistics,status', ids)).map((c) => [c.id, {
    channel: c.snippet.title, started: c.snippet.publishedAt, country: c.snippet.country ?? null, subscribers: +(c.statistics.subscriberCount ?? 0), videos: +c.statistics.videoCount, views: +c.statistics.viewCount, forKids: c.status?.madeForKids ?? null,
  }]));

  // ours: what YouTube itself says about the channel and its videos
  const mine = (await get('channels', { part: 'snippet,statistics,status,contentDetails', mine: 'true' })).items[0];
  const uploads = (await get('playlistItems', { part: 'contentDetails', maxResults: '50', playlistId: mine.contentDetails.relatedPlaylists.uploads })).items ?? [];
  const ours = (await many('videos', 'snippet,statistics,contentDetails,status', uploads.map((u) => u.contentDetails.videoId))).map((v) => ({ ...video(v), text: undefined, status: v.status }));

  // the lives of small children's channels with a breakout
  const picked = JSON.parse(readFileSync(from, 'utf8')).videos.filter((v) => v.forKids && v.usual < SMALL).map((v) => v.id);
  const ids = [...new Set((await read(picked)).map((v) => v.channelId))].slice(0, LIVES), about = await channels(ids), lives = [];
  for (const id of ids) {
    const list = [];
    for (let page, n = 0; n < PAGES; n++) {
      const d = await get('playlistItems', { part: 'contentDetails', maxResults: '50', playlistId: `UU${id.slice(2)}`, ...(page && { pageToken: page }) });
      list.push(...(d.items ?? []).map((v) => v.contentDetails.videoId));
      if (!(page = d.nextPageToken)) break;
    }
    lives.push({ ...about[id], uploads: (await read(list)).sort((a, b) => new Date(a.at) - new Date(b.at)).map(({ channelId, ...v }) => v) });
  }

  // a plain sample: every short video these searches find that is 3 to 9 days old, newest first, whatever its views
  const found = new Set();
  for (const q of SAMPLE) for (const day of [3, 5, 7]) {
    const d = await get('search', { part: 'id', type: 'video', order: 'date', videoDuration: 'short', relevanceLanguage: 'en', maxResults: '50', q, publishedBefore: new Date(now - day * DAY).toISOString(), publishedAfter: new Date(now - (day + 2) * DAY).toISOString() });
    for (const v of d.items ?? []) found.add(v.id.videoId);
  }
  const fresh = (await read([...found])).filter((v) => v.seconds > 0 && v.seconds <= 60), who = await channels([...new Set(fresh.map((v) => v.channelId))]);
  const groups = {};
  for (const v of fresh) {
    const c = who[v.channelId]; if (!c) continue;
    const size = c.subscribers < 100 ? 'under 100 subscribers' : c.subscribers < 1000 ? '100 to 1,000' : c.subscribers < 10000 ? '1,000 to 10,000' : 'over 10,000';
    ((groups[size] ??= {})[v.forKids ? 'forKids' : 'general'] ??= []).push({ ...v, channel: c.channel, started: c.started, subscribers: c.subscribers, channelForKids: c.forKids, channelVideos: c.videos });
  }
  const sample = Object.fromEntries(Object.entries(groups).map(([k, g]) => [k, Object.fromEntries(Object.entries(g).map(([a, l]) => [a, sum(l)]))]));
  const small = Object.entries(groups).filter(([k]) => /under|100 to/.test(k)).flatMap(([, g]) => g.forKids ?? []).sort((a, b) => b.views - a.views).map(({ text, channelId, ...v }) => v);
  writeFileSync(to, JSON.stringify({ at: now.toISOString(), mine: { ...mine.statistics, status: mine.status, country: mine.snippet.country ?? null, ours }, sample, small, lives }, null, 1) + '\n');
  console.log(JSON.stringify(sample, null, 1));
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) await main(process.argv[2], process.argv[3]).catch((e) => { console.log(`::error::${e.message.replace(/\s+/g, ' ')}`); process.exit(1); });

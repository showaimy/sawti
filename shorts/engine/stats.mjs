// Saves the channel's public numbers and writes what changed over the last week.
// usage: node engine/stats.mjs   -> stats/history.json (one snapshot per run), stats/week.json and stats/watch.json
// Needs the same YouTube secrets as publish.mjs. It only reads.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { channel, signIn } from './publish.mjs';
import { folders, watch } from './watch.mjs';

const API = 'https://www.googleapis.com/youtube/v3', WEEK = 7 * 864e5, SLACK = 3600e3, KEEP = 130; // about four months of daily snapshots
const TARGET = { subscribers: 1000, views90Days: 20e6 }; // YouTube's entry rule for Shorts channels from 1 February 2027

export async function snapshot(token, uploads, now = new Date()) {
  const get = async (what) => {
    const r = await fetch(`${API}/${what}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error(`reading the numbers failed (${r.status}): ${(await r.text()).slice(0, 400)}`);
    return r.json();
  };
  const ids = [];
  let page = '';
  do {
    const d = await get(`playlistItems?part=contentDetails&maxResults=50&playlistId=${uploads}${page && `&pageToken=${page}`}`);
    ids.push(...(d.items ?? []).map((v) => v.contentDetails.videoId));
    page = d.nextPageToken ?? '';
  } while (page);
  const videos = {};
  for (let i = 0; i < ids.length; i += 50) {
    const d = await get(`videos?part=snippet,statistics,status&maxResults=50&id=${ids.slice(i, i + 50).join(',')}`);
    for (const v of d.items ?? []) if (v.status.privacyStatus === 'public') { // a scheduled video is still private
      videos[v.id] = { title: v.snippet.title, published: v.snippet.publishedAt, views: +(v.statistics.viewCount ?? 0), likes: +(v.statistics.likeCount ?? 0), comments: +(v.statistics.commentCount ?? 0) };
    }
  }
  const s = (await get('channels?part=statistics&mine=true')).items[0].statistics;
  return { at: now.toISOString(), subscribers: +(s.subscriberCount ?? 0), videos };
}

export function week(history) {
  const now = history.at(-1), end = new Date(now.at).getTime();
  const old = history.filter((h) => new Date(h.at).getTime() <= end - WEEK + SLACK);
  const before = old.at(-1) ?? history[0]; // in the first week, the first snapshot
  const rows = Object.entries(now.videos).map(([id, v]) => ({ id, url: `https://youtube.com/shorts/${id}`, ...v, gained: v.views - (before.videos[id]?.views ?? 0), isNew: new Date(v.published).getTime() > end - WEEK }));
  const sum = (list, k) => list.reduce((n, v) => n + v[k], 0), fresh = rows.filter((v) => v.isNew);
  const start = history.filter((h) => new Date(h.at).getTime() <= end - 90 * 864e5).at(-1); // none yet: every view counts
  const views90Days = rows.reduce((n, v) => n + v.views - (start?.videos[v.id]?.views ?? 0), 0);
  return {
    from: before.at, to: now.at, fullWeek: old.length > 0,
    published: fresh.length, viewsThisWeek: sum(rows, 'gained'), viewsOfNewVideos: sum(fresh, 'views'),
    totalVideos: rows.length, totalViews: sum(rows, 'views'), likes: sum(rows, 'likes'), comments: sum(rows, 'comments'),
    subscribers: now.subscribers, newSubscribers: now.subscribers - before.subscribers,
    monetization: { views90Days, target: TARGET, viewsPercent: +((100 * views90Days) / TARGET.views90Days).toFixed(3), subscribersPercent: +((100 * now.subscribers) / TARGET.subscribers).toFixed(1) },
    videos: rows.sort((a, b) => b.gained - a.gained),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const dir = path.resolve(import.meta.dirname, '../stats'), file = path.join(dir, 'history.json');
  mkdirSync(dir, { recursive: true });
  const history = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
  const token = await signIn(process.env);
  history.push(await snapshot(token, (await channel(token)).uploads));
  const w = week(history);
  writeFileSync(file, JSON.stringify(history.slice(-KEEP)) + '\n');
  writeFileSync(path.join(dir, 'week.json'), JSON.stringify(w, null, 2) + '\n');
  const seen = await watch(token).catch((e) => console.log(e.message)), from = folders(path.resolve(dir, '../videos'));
  if (seen) writeFileSync(path.join(dir, 'watch.json'), JSON.stringify({ at: w.to, videos: seen.map((v) => ({ folder: from[v.id] ?? null, ...v })) }, null, 2) + '\n');
  else console.log('no watch numbers: the sign-in lacks yt-analytics.readonly, or the YouTube Analytics API is off');
  console.log(`${w.published} published in 7 days, ${w.viewsThisWeek} views since ${w.from}, ${w.totalViews} in all`);
}

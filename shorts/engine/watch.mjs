// Where viewers leave: reads YouTube Analytics for the latest videos.
// Used by stats.mjs -> stats/watch.json. Needs the yt-analytics.readonly permission; without it there is no file.
// YouTube fills these numbers in about two or three days late.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const API = 'https://youtubeanalytics.googleapis.com/v2/reports', FIRST_DAY = '2026-12-29', LATEST = 30;

// The three steepest falls after the first second, as "from this second to that one, this many points lost"
export function drops(curve, seconds) {
  const at = (i) => +(curve[i][0] * seconds).toFixed(1);
  return curve.slice(1).map(([, now], i) => ({ from: at(i), to: at(i + 1), lost: +(100 * (curve[i][1] - now)).toFixed(1) }))
    .filter((d) => d.from >= 1 && d.lost > 0).sort((a, b) => b.lost - a.lost).slice(0, 3);
}

export async function watch(token, now = new Date()) {
  const report = async (q) => {
    const r = await fetch(`${API}?${new URLSearchParams({ ids: 'channel==MINE', startDate: FIRST_DAY, endDate: now.toISOString().slice(0, 10), ...q })}`, { headers: { Authorization: `Bearer ${token}` } });
    if (r.status === 403) return null; // the permission was not given, or the API is off
    if (!r.ok) throw new Error(`reading the watch numbers failed (${r.status}): ${(await r.text()).slice(0, 400)}`);
    return (await r.json()).rows ?? [];
  };
  const rows = await report({ dimensions: 'video', metrics: 'views,engagedViews,averageViewDuration,averageViewPercentage,subscribersGained', sort: '-views', maxResults: '200' });
  if (!rows) return null;
  const out = [];
  for (const [id, views, engaged, seconds, percent, subscribers] of rows.slice(0, LATEST)) {
    const curve = (await report({ dimensions: 'elapsedVideoTimeRatio', metrics: 'audienceWatchRatio', filters: `video==${id}` })) ?? [];
    const length = percent ? (100 * seconds) / percent : 0;
    out.push({ id, views, stayedPercent: views ? +((100 * engaged) / views).toFixed(1) : 0, watchedSeconds: seconds, watchedPercent: +percent.toFixed(1), subscribers, drops: drops(curve, length) });
  }
  return out;
}

export function folders(dir) { // which videos/<id> each YouTube id came from
  return Object.fromEntries(readdirSync(dir).map((id) => [path.join(dir, id, 'published.json'), id]).filter(([f]) => existsSync(f)).map(([f, id]) => [JSON.parse(readFileSync(f, 'utf8')).video, id]));
}

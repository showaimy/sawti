// Uploads a rendered video to the channel through the YouTube Data API.
// usage: node engine/publish.mjs videos/<id> [--check]     --check signs in and reads the channel, uploads nothing
// Needs YT_CLIENT_ID, YT_CLIENT_SECRET and YT_REFRESH_TOKEN in the environment (GitHub secrets, never in the repo).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const CHANNEL = 'UCV1PCFbCuLbiL2SwAWFB31Q'; // @scalevertigo: anything else is the wrong account
const API = 'https://www.googleapis.com';
const EDUCATION = '27';

async function call(url, init, what) {
  const r = await fetch(url, init), body = await r.text();
  if (!r.ok) {
    if (/uploadLimitExceeded|exceeded the number of videos/.test(body) && process.env.GITHUB_ACTIONS) console.log('::error::YouTube takes no more uploads today: the video is fine and waits, see engine/waiting.mjs'); // shown on the run's page
    throw new Error(`${what} failed (${r.status}): ${body.slice(0, 400)}`);
  }
  return { headers: r.headers, data: body ? JSON.parse(body) : {} };
}

export async function signIn(env) {
  for (const k of ['YT_CLIENT_ID', 'YT_CLIENT_SECRET', 'YT_REFRESH_TOKEN']) if (!env[k]) throw new Error(`${k} is not set`);
  const body = new URLSearchParams({ client_id: env.YT_CLIENT_ID, client_secret: env.YT_CLIENT_SECRET, refresh_token: env.YT_REFRESH_TOKEN, grant_type: 'refresh_token' });
  return (await call('https://oauth2.googleapis.com/token', { method: 'POST', body }, 'sign-in')).data.access_token;
}

export async function channel(token) {
  const auth = { headers: { Authorization: `Bearer ${token}` } };
  const mine = (await call(`${API}/youtube/v3/channels?part=snippet,contentDetails&mine=true`, auth, 'reading the channel')).data.items?.[0];
  if (mine?.id !== CHANNEL) throw new Error(`signed in to the wrong channel: ${mine?.snippet.title ?? 'none'} (${mine?.id ?? '-'})`);
  return { title: mine.snippet.title, uploads: mine.contentDetails.relatedPlaylists.uploads };
}

// A run that died after its upload but before saving the id would post the same video twice
export async function alreadyUp(token, uploads, title) {
  const list = (await call(`${API}/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${uploads}`, { headers: { Authorization: `Bearer ${token}` } }, 'reading the uploads')).data.items ?? [];
  return list.find((v) => v.snippet.title === title)?.snippet.resourceId.videoId;
}

export function details(p) {
  if (!p.title || p.title.length > 100 || /[<>]/.test(p.title)) throw new Error('the title must be 1 to 100 characters without < or >');
  if (!p.description || Buffer.byteLength(p.description) > 5000) throw new Error('the description must be 1 to 5000 bytes');
  if (typeof p.madeForKids !== 'boolean') throw new Error('publish.json must say "madeForKids": true or false'); // COPPA: the audience is never a default
  const later = p.publishAt && new Date(p.publishAt) > new Date();
  return {
    snippet: { title: p.title, description: p.description, tags: p.tags ?? [], categoryId: EDUCATION, defaultLanguage: 'en', defaultAudioLanguage: 'en' },
    status: { privacyStatus: later ? 'private' : 'public', ...(later && { publishAt: new Date(p.publishAt).toISOString() }), selfDeclaredMadeForKids: p.madeForKids },
  };
}

export async function upload(token, meta, file) {
  const auth = { Authorization: `Bearer ${token}` };
  const start = await call(`${API}/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status`, {
    method: 'POST', body: JSON.stringify(meta),
    headers: { ...auth, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(file.length) },
  }, 'starting the upload');
  return (await call(start.headers.get('location'), { method: 'PUT', body: file, headers: { ...auth, 'Content-Type': 'video/mp4' } }, 'the upload')).data;
}

async function main(dir, check) {
  const token = await signIn(process.env), { title, uploads } = await channel(token);
  console.log(`signed in to ${title}`);
  if (check) return;
  const done = path.join(dir, 'published.json');
  if (existsSync(done)) return console.log('already published, nothing to do');
  const id = JSON.parse(readFileSync(path.join(dir, 'video.json'), 'utf8')).id;
  const meta = details(JSON.parse(readFileSync(path.join(dir, 'publish.json'), 'utf8')));
  let video = await alreadyUp(token, uploads, meta.snippet.title), privacy = 'unknown, found on the channel';
  if (!video) {
    const r = await upload(token, meta, readFileSync(path.resolve(import.meta.dirname, `../out/${id}.mp4`)));
    video = r.id;
    privacy = r.status.privacyStatus;
  }
  writeFileSync(done, JSON.stringify({ video, url: `https://youtube.com/shorts/${video}`, privacy, at: new Date().toISOString() }, null, 2) + '\n');
  console.log(`published: https://youtube.com/shorts/${video} (${privacy})`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const check = process.argv.includes('--check');
  await main(process.argv[2], check);
}

// The storytelling half of the gate for children's videos: stops on the faults that make viewers swipe away.
// check.mjs looks at the finished file; this one looks at the script, the shots and the labels, before any rendering.
// usage: node engine/bar.mjs videos/<id>   (after voice.py; a 3D video is measured on the frames that exist)
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createCanvas, loadImage, watchText, W, H } from './lib/core.mjs';
import { loadVideo, paint, platePath } from './frame.mjs';
import { earlier, KINDS } from './kinds.mjs';
import { LOOKS } from './lib/looks.mjs';

const SIZES = ['wide', 'medium', 'close'];
const FIRST_LINE = 9, TITLE = 50, OPENING = 0.02, NEAR = 20, COLOURS = 0.7; // for every kind; the rest is in kinds.mjs

export function script(timing, seconds, title, LIMITS = KINDS.wonder) {
  const bad = [], count = (b) => b.words.length, first = timing.beats[0], words = timing.beats.reduce((n, b) => n + count(b), 0);
  if (first && count(first) > FIRST_LINE) bad.push(`the first line has ${count(first)} words, at most ${FIRST_LINE}`);
  if (first?.words[0].start > LIMITS.voiceBy) bad.push(`the voice starts at ${first.words[0].start.toFixed(2)} s, at most ${LIMITS.voiceBy}`);
  if (words < LIMITS.words[0] || words > LIMITS.words[1]) bad.push(`${words} spoken words, should be ${LIMITS.words.join(' to ')}`);
  if (seconds < LIMITS.seconds[0] || seconds > LIMITS.seconds[1]) bad.push(`it runs ${seconds.toFixed(1)} s, should be ${LIMITS.seconds.join(' to ')}`);
  if (title && title.length > TITLE) bad.push(`the title has ${title.length} characters, at most ${TITLE}`);
  return bad;
}

export function plan(shots, seconds, LIMITS = KINDS.wonder) {
  if (!LIMITS.shots) return [];
  if (!shots?.length) return ['the scene returns no shots: build it with film() from engine/lib/shots.mjs, or return shots: [{ t, size }, ...]'];
  const bad = [], at = (i) => `shot ${i + 1} (${shots[i].t.toFixed(1)} s)`;
  if (shots.length < LIMITS.shots) bad.push(`${shots.length} shots, at least ${LIMITS.shots}`);
  if (shots[0].t !== 0) bad.push('the first shot must start at 0');
  shots.forEach((s, i) => {
    const long = (shots[i + 1]?.t ?? seconds) - s.t;
    if (!SIZES.includes(s.size)) bad.push(`${at(i)} needs a size: ${SIZES.join(', ')}`);
    if (long > LIMITS.longest) bad.push(`${at(i)} lasts ${long.toFixed(1)} s, at most ${LIMITS.longest}`);
    if (long < LIMITS.shortest) bad.push(`${at(i)} lasts ${long.toFixed(1)} s, at least ${LIMITS.shortest}`);
    if (LIMITS.sizes && i && s.size === shots[i - 1].size) bad.push(`${at(i)} is ${s.size} like the one before it`);
  });
  return bad;
}

const share = (a, b) => { // how much of box a lies under box b
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? (w * h) / ((a.x1 - a.x0) * (a.y1 - a.y0)) : 0;
};
export function labels(boxes, t) {
  const on = boxes.filter((b) => b.alpha > 0.5 && b.x1 > 0 && b.x0 < W && b.y1 > 0 && b.y0 < H), bad = new Set(), when = `at ${t.toFixed(1)} s`;
  const texts = on.filter((b) => b.kind !== 'face'), faces = on.filter((b) => b.kind === 'face');
  for (const b of texts) {
    const right = b.y1 > 900 ? 1000 : 1050;
    if (b.x0 < 30 || b.x1 > right || b.y0 < 120 || b.y1 > 1560) bad.add(`"${b.text}" is outside the safe area ${when}`);
    if (faces.some((f) => share(b, f) > 0.15)) bad.add(`"${b.text}" covers Inch's face ${when}`);
    for (const o of texts) if (o !== b && o.text !== b.text && !(o.kind === 'caption' && b.kind === 'caption') && share(b, o) > 0.12) bad.add(`"${b.text}" overlaps "${o.text}" ${when}`);
  }
  return [...bad];
}

/** before: the looks of the videos around this one, nearest first. */
export function dress(look, before) {
  if (!LOOKS[look] && look !== 'all') return [`\"look\" in video.json must be one of ${Object.keys(LOOKS).join(', ')}`]; // 'all': a walk through several, which prints each page itself
  return before.slice(0, 2).includes(look) ? [`one of the two videos before it also has the look ${look}: ask engine/kinds.mjs which is due`] : [];
}
function lab([r, g, b]) {
  const [R, G, B] = [r, g, b].map((v) => ((v /= 255) > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92)), f = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/** How much of a picture (RGBA) is in the colours of a look, lighter and darker ones included. */
export function inColours(px, look) {
  const own = Object.values(LOOKS[look].colours).concat('#F8C33A').map((h) => lab([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))));
  let n = 0;
  for (let i = 0; i < px.length; i += 4) { const p = lab([px[i], px[i + 1], px[i + 2]]); if (own.some((o) => Math.hypot((p[0] - o[0]) * 0.4, p[1] - o[1], p[2] - o[2]) < NEAR)) n++; }
  return n / (px.length / 4);
}

const SW = 36, SH = 64, small = createCanvas(SW, SH);
function pixels(canvas) {
  const c = small.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.clearRect(0, 0, SW, SH);
  c.drawImage(canvas, 0, 0, SW, SH);
  return c.getImageData(0, 0, SW, SH).data.slice();
}
/** The share of a picture where the scene painted nothing. */
export const empty = (px) => { let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i] < 200) n++; return n / (px.length / 4); };
/** 0: the same picture, 1: black against white. */
export function difference(a, b) {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (i % 4 !== 3) n += Math.abs(a[i] - b[i]);
  return n / (a.length * 0.75 * 255);
}

async function pictures(video, LIMITS) {
  const { scene, duration } = video, k = createCanvas(W, H), c = k.getContext('2d'), fps = video.fps ?? 60, bad = [];
  const look = async (t, captions = false) => {
    const plate = video.blender ? await loadImage(platePath(video, Math.round(t * fps))) : undefined;
    c.clearRect(0, 0, W, H);
    const boxes = watchText(() => paint(c, captions ? video : { ...video, chunks: [] }, t, fps, plate));
    const px = pixels(k), bare = empty(px);
    if (bare > 0.002) bad.push(`nothing is drawn on ${(bare * 100).toFixed(1)}% of the picture at ${t.toFixed(1)} s: the camera looks past the edge of the scene`);
    return { boxes, px };
  };
  if (LIMITS.loop) {
    const from = (await look(0)).px, join = difference(from, (await look(duration - 1 / fps)).px);
    if (join > LIMITS.loop) bad.push(`the last picture is not the first one (${join.toFixed(3)}, at most ${LIMITS.loop}), so the loop jumps`);
    let most = 0;
    for (let t = 0; t + 1 < duration; t++) {
      const a = (await look(t)).px, step = difference(a, (await look(t + 1)).px);
      if (step < 0.03) bad.push(`almost nothing changes from ${t} to ${t + 1} s (${step.toFixed(3)}, at least 0.03)`);
      most = Math.max(most, difference(from, a));
    }
    if (most < 0.12) bad.push(`the picture never gets far from the first one (${most.toFixed(3)}, at least 0.12): give the loop new colours or places on the way`);
    console.log(`join ${join.toFixed(4)}, furthest picture ${most.toFixed(3)}`);
  }
  const shots = LIMITS.shots ? scene.shots : [];
  const mids = shots.map((s, i) => (s.t + (shots[i + 1]?.t ?? duration)) / 2), views = [];
  for (const t of mids) views.push((await look(t)).px);
  const change = views.slice(1).map((v, i) => difference(views[i], v));
  change.forEach((d, i) => { if (d < LIMITS.newPicture) bad.push(`shots ${i + 1} and ${i + 2} look alike (${d.toFixed(3)}, at least ${LIMITS.newPicture}): change the place, the distance or the angle`); });
  const style = video.meta.look;
  if (LOOKS[style]?.colours) {
    const at = mids.length ? mids : [0.1, 0.3, 0.5, 0.7, 0.9].map((k) => k * duration), own = [];
    for (const t of at) own.push(inColours((await look(t)).px, style));
    own.forEach((s, i) => { if (s < COLOURS) bad.push(`only ${Math.round(s * 100)}% of the picture at ${at[i].toFixed(1)} s is in the colours of ${style}, at least ${COLOURS * 100}%`); });
    console.log(`colours of ${style}: ${own.map((s) => Math.round(s * 100) + '%').join(' ')}`);
  }
  const open = difference((await look(0)).px, (await look(0.7)).px);
  if (open < OPENING) bad.push(`hardly anything moves in the first 0.7 s (${open.toFixed(4)}, at least ${OPENING})`);
  for (const s of shots) { await look(s.t + 0.05); await look((shots[shots.indexOf(s) + 1]?.t ?? duration) - 0.05); } // where a camera most often leaves the scene
  for (let t = 0.4; t < duration; t += 0.8) bad.push(...labels((await look(t, true)).boxes, t));
  console.log(`picture change between shots: ${change.map((d) => d.toFixed(3)).join(' ')}; opening ${open.toFixed(4)}`);
  return bad;
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const dir = process.argv[2], file = path.join(dir, 'publish.json');
  const publish = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  if (publish && !publish.madeForKids) { console.log('not a children\'s video: nothing to check'); process.exit(0); }
  const video = await loadVideo(dir);
  const kind = video.meta.kind, limits = KINDS[kind ?? 'wonder'];
  if (!limits) throw new Error(`"kind" in video.json must be one of ${Object.keys(KINDS).join(', ')}`);
  const others = earlier().filter((v) => v.id !== video.meta.id && (v.up || !process.env.GITHUB_ACTIONS) && (!publish || new Date(v.at) < new Date(publish.publishAt))).map((v) => v.look);
  const bad = [...dress(video.meta.look, others), ...script(video.timing, video.duration, publish?.title, limits), ...plan(video.scene.shots, video.duration, limits)];
  if (!limits.shots || video.scene.shots?.length) bad.push(...await pictures(video, limits));
  if (bad.length) {
    console.error(`below the bar:\n- ${bad.join('\n- ')}`);
    if (process.env.GITHUB_ACTIONS) console.log(`::error::below the bar: ${bad.join('; ')}`); // shown on the run's page
    process.exit(1);
  }
  console.log(`${video.meta.id} (${kind ?? 'wonder'}): above the bar`);
}

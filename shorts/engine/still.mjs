// Look at single moments without rendering a video.
// usage: node engine/still.mjs videos/<id> 0 1.5 4 ...   -> build/still.png (side by side)
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { createCanvas, loadImage, W, H } from './lib/core.mjs';
import { loadVideo, paint, platePath } from './frame.mjs';

const [dir, ...times] = process.argv.slice(2);
const video = await loadVideo(dir);
const n = times.length, z = n === 1 ? 1 : n <= 4 ? 0.5 : 0.34, cols = Math.min(n, n <= 4 ? 4 : 6), rows = Math.ceil(n / cols);
const w = Math.round(W * z), h = Math.round(H * z), sheet = createCanvas(w * cols, h * rows), s = sheet.getContext('2d');
const k = createCanvas(W, H), c = k.getContext('2d');
let ms = 0;
for (const [i, t] of times.entries()) {
  const fps = video.fps ?? 60, plate = video.blender ? await loadImage(platePath(video, Math.round(t * fps), true)) : undefined;
  const t0 = performance.now();
  paint(c, video, +t, fps, plate);
  ms += performance.now() - t0;
  s.drawImage(k, (i % cols) * w, Math.floor(i / cols) * h, w, h);
}
const out = path.join(dir, 'build/still.png');
writeFileSync(out, sheet.toBuffer('image/png'));
console.log(out, `${(ms / n).toFixed(0)} ms/frame`);

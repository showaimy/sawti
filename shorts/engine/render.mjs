// Renders a video folder to out/<id>.mp4, one worker per CPU core.
// usage: node engine/render.mjs videos/<id> [--fps 60] [--draft]   (a Blender video keeps the fps it was rendered at)
import { execFileSync, fork, spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCanvas, loadImage, W, H } from './lib/core.mjs';
import { loadVideo, paint, platePath } from './frame.mjs';

const arg = (name, d) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? d : process.argv[i + 1]; };

async function worker({ dir, from, to, fps, file, draft }) {
  const video = await loadVideo(dir), k = createCanvas(W, H), c = k.getContext('2d');
  const enc = ['-c:v', 'libx264', '-preset', draft ? 'veryfast' : 'medium', '-crf', draft ? '24' : '17', '-threads', '1', '-profile:v', 'high', '-g', String(fps), '-bf', '2'];
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(fps), '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', ...enc, file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = from; i < to; i++) {
    paint(c, video, i / fps, fps, video.blender ? await loadImage(platePath(video, i)) : undefined);
    if (!ff.stdin.write(Buffer.from(k.data()))) await once(ff.stdin, 'drain');
    if (i % 30 === 0) process.send?.({ done: i - from });
  }
  ff.stdin.end();
  const [code] = await once(ff, 'close');
  process.exit(code);
}

async function main(dir) {
  const video = await loadVideo(dir), fps = video.fps ?? +arg('fps', 60), draft = process.argv.includes('--draft'), n = Math.round(video.duration * fps);
  const build = path.join(video.folder, 'build'), out = path.resolve(import.meta.dirname, '../out'), file = path.join(out, `${video.meta.id}.mp4`);
  mkdirSync(out, { recursive: true });
  // Small slices, so a slow stretch (motion blur) does not leave the other cores idle.
  const cores = Math.max(1, Math.min(os.cpus().length, +arg('jobs', 99))), size = Math.ceil(n / (cores * 4) / 30) * 30, parts = [];
  for (let a = 0; a < n; a += size) parts.push({ dir, from: a, to: Math.min(n, a + size), fps, draft, file: path.join(build, `part-${String(parts.length).padStart(3, '0')}.mp4`) });
  const t0 = Date.now(), queue = [...parts];
  await Promise.all(Array.from({ length: cores }, async () => {
    for (let job; (job = queue.shift());) {
      const p = fork(import.meta.filename, ['--worker', JSON.stringify(job)]);
      const [code] = await once(p, 'exit');
      if (code) throw new Error(`rendering frames ${job.from}-${job.to} failed`);
    }
  }));
  const list = path.join(build, 'parts.txt');
  writeFileSync(list, parts.map((p) => `file '${p.file}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', path.join(build, 'audio.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', file]);
  parts.forEach((p) => rmSync(p.file));
  rmSync(list);
  console.log(`video: ${path.relative(process.cwd(), file)}, ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

const w = process.argv.indexOf('--worker');
if (w > 0) await worker(JSON.parse(process.argv[w + 1])); else await main(process.argv[2]);

// Renders a video folder to out/<id>.mp4, one worker per CPU core.
// usage: node engine/render.mjs videos/<id> [--fps 60] [--draft]   (a Blender video keeps the fps it was rendered at)
//        node engine/render.mjs videos/<id> --part K N     only the K-th of N equal frame ranges -> build/parts/K.mp4 (no sound)
//        node engine/render.mjs videos/<id> --join N       build/parts/0..N-1.mp4 + build/audio.wav -> out/<id>.mp4
// --part and --join let several machines share one video: see .github/workflows/shorts-publish.yml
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

/** Frames [from, to) of the K-th of N equal shares of n frames. The Blender side splits the same way. */
export const share = (k, N, n) => [Math.floor((k * n) / N), Math.floor(((k + 1) * n) / N)];

async function main(dir) {
  const video = await loadVideo(dir), fps = video.fps ?? +arg('fps', 60), draft = process.argv.includes('--draft'), n = Math.round(video.duration * fps);
  const build = path.join(video.folder, 'build'), out = path.resolve(import.meta.dirname, '../out'), file = path.join(out, `${video.meta.id}.mp4`);
  mkdirSync(out, { recursive: true });
  const pi = process.argv.indexOf('--part'), ji = process.argv.indexOf('--join');
  if (ji > 0) return join(video, build, file, Array.from({ length: +process.argv[ji + 1] }, (_, k) => path.join(build, `parts/${k}.mp4`)));
  const [lo, hi] = pi > 0 ? share(+process.argv[pi + 1], +process.argv[pi + 2], n) : [0, n];
  // Small slices, so a slow stretch (motion blur) does not leave the other cores idle.
  const cores = Math.max(1, Math.min(os.cpus().length, +arg('jobs', 99))), size = Math.max(1, Math.ceil((hi - lo) / (cores * 4) / 30) * 30), parts = [];
  for (let a = lo; a < hi; a += size) parts.push({ dir, from: a, to: Math.min(hi, a + size), fps, draft, file: path.join(build, `part-${String(parts.length).padStart(3, '0')}.mp4`) });
  const t0 = Date.now(), queue = [...parts];
  await Promise.all(Array.from({ length: cores }, async () => {
    for (let job; (job = queue.shift());) {
      const p = fork(import.meta.filename, ['--worker', JSON.stringify(job)]);
      const [code] = await once(p, 'exit');
      if (code) throw new Error(`rendering frames ${job.from}-${job.to} failed`);
    }
  }));
  if (pi > 0) { // one share: picture only, joined with the others later
    const dest = path.join(build, `parts/${process.argv[pi + 1]}.mp4`);
    mkdirSync(path.dirname(dest), { recursive: true });
    concat(build, parts.map((p) => p.file), ['-c', 'copy', dest]);
    parts.forEach((p) => rmSync(p.file));
    return console.log(`part ${process.argv[pi + 1]}: frames ${lo}-${hi - 1} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  join(video, build, file, parts.map((p) => p.file));
  parts.forEach((p) => rmSync(p.file));
  console.log(`video: ${path.relative(process.cwd(), file)}, ${n} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

function concat(build, files, tail) {
  const list = path.join(build, 'parts.txt');
  writeFileSync(list, files.map((f) => `file '${f}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...tail]);
  rmSync(list);
}

function join(video, build, file, files) {
  concat(build, files, ['-i', path.join(build, 'audio.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', file]);
  console.log(`joined ${files.length} parts: ${path.relative(process.cwd(), file)}`);
}

const w = process.argv.indexOf('--worker');
if (w > 0) await worker(JSON.parse(process.argv[w + 1])); else await main(process.argv[2]);

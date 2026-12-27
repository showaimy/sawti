// Loads a video folder and paints one moment of it. Used by the renderer and by still.mjs.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { W, H, chunkCaptions, drawCaptions, drawGrain, drawVignette, createCanvas } from './lib/core.mjs';

export async function loadVideo(dir) {
  const folder = path.resolve(dir), read = (f) => JSON.parse(readFileSync(path.join(folder, f), 'utf8'));
  const meta = read('video.json');
  if (!existsSync(path.join(folder, 'build/timing.json'))) throw new Error('no voice yet: run engine/voice.py first');
  const timing = read('build/timing.json');
  const beat = Object.fromEntries(timing.beats.map((b) => [b.id, b]));
  const scene = await (await import(pathToFileURL(path.join(folder, 'scene.mjs')))).default({ timing, beat, meta });
  return { folder, meta, timing, scene, duration: scene.duration ?? timing.duration, chunks: chunkCaptions(timing) };
}

let acc;
export function paint(c, video, t, fps = 60) {
  const { scene, chunks } = video, frame = Math.round(t * fps);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  // Fast camera moves get real motion blur: several moments inside one frame, averaged.
  const n = Math.max(1, Math.round(scene.shutter?.(t) ?? 1));
  if (n === 1) { c.save(); scene.draw(c, t); c.restore(); } else {
    acc ??= createCanvas(W, H);
    const a = acc.getContext('2d');
    for (let i = 0; i < n; i++) {
      a.save(); scene.draw(a, Math.max(0, t + ((i + 0.5) / n - 0.5) * 0.75 / fps)); a.restore();
      c.globalAlpha = 1 / (i + 1); c.drawImage(acc, 0, 0);
    }
    c.globalAlpha = 1;
  }
  drawVignette(c, scene.vignette ?? 0.45);
  scene.overlay?.(c, t);
  if (scene.captions !== false) drawCaptions(c, t, chunks, scene.captions);
  drawGrain(c, frame, scene.grain);
  c.restore();
}

// Loads a video folder and paints one moment of it. Used by the renderer and by still.mjs.
// A video with "renderer": "blender" in video.json gets its picture from Blender (build/frames/NNNNN.png,
// see engine/blender.py); its scene.mjs only adds the sharp 2D layer, and reads build/screen.json to know where things are.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { W, H, chunkCaptions, drawCaptions, drawGrain, drawVignette, createCanvas } from './lib/core.mjs';
import { wear } from './lib/inch.mjs';
import { LOOKS, finish } from './lib/looks.mjs';

export async function loadVideo(dir) {
  const folder = path.resolve(dir), read = (f) => JSON.parse(readFileSync(path.join(folder, f), 'utf8'));
  const meta = read('video.json');
  if (!existsSync(path.join(folder, 'build/timing.json'))) throw new Error('no voice yet: run engine/voice.py first');
  const timing = read('build/timing.json');
  const beat = Object.fromEntries(timing.beats.map((b) => [b.id, b]));
  const blender = meta.renderer === 'blender';
  if (blender && !existsSync(path.join(folder, 'build/screen.json'))) throw new Error('no screen.json yet: run engine/blender.py <dir> prepare');
  const screen = blender ? read('build/screen.json') : undefined;
  wear(meta.look); // "look" in video.json: see engine/lib/looks.mjs
  const scene = await (await import(pathToFileURL(path.join(folder, 'scene.mjs')))).default({ timing, beat, meta, screen });
  return { folder, meta, timing, scene, blender, fps: blender ? screen.fps : undefined, duration: scene.duration ?? timing.duration, chunks: chunkCaptions(timing) };
}

/** The Blender picture for frame i: the full render if it is there, else a test still. */
export function platePath(video, i, still = false) {
  const name = `${String(i).padStart(5, '0')}.png`, full = path.join(video.folder, 'build/frames', name), test = path.join(video.folder, 'build/stills', name);
  if (still && existsSync(test)) return test;
  if (existsSync(full)) return full;
  if (existsSync(test)) return test;
  throw new Error(`no Blender frame ${i}: run engine/blender.py ${video.folder} frames`);
}

let acc;
export function paint(c, video, t, fps = 60, plate) {
  const { scene, chunks } = video, frame = Math.round(t * fps), printed = LOOKS[video.meta.look]?.print;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  if (plate) c.drawImage(plate, 0, 0, W, H); // Blender already did the motion blur
  // Fast camera moves get real motion blur: several moments inside one frame, averaged.
  const n = scene.draw ? Math.max(1, Math.round(scene.shutter?.(t) ?? 1)) : 0;
  if (n === 1) { c.save(); scene.draw(c, t); c.restore(); } else if (n > 1) {
    acc ??= createCanvas(W, H);
    const a = acc.getContext('2d');
    for (let i = 0; i < n; i++) {
      a.save(); scene.draw(a, Math.max(0, t + ((i + 0.5) / n - 0.5) * 0.75 / fps)); a.restore();
      c.globalAlpha = 1 / (i + 1); c.drawImage(acc, 0, 0);
    }
    c.globalAlpha = 1;
  }
  if (printed && scene.draw) finish(c, video.meta.look, t);
  drawVignette(c, scene.vignette ?? (printed ? 0 : 0.45));
  scene.overlay?.(c, t);
  if (scene.captions !== false) drawCaptions(c, t, chunks, scene.captions);
  drawGrain(c, frame, scene.grain ?? (printed ? 0.012 : undefined));
  c.restore();
}

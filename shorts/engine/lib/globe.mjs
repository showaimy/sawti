// Ray-cast planets: any size, any rotation, with day/night, clouds and atmosphere.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createCanvas, loadImage, W, H, clamp, lerp, rng, rgba } from './core.mjs';

const CACHE = path.join(import.meta.dirname, '../../build-cache');

/** Smooth 3-D value noise, -1..1. */
export function makeNoise(seed) {
  const r = rng(seed), p = new Uint8Array(512), v = new Float32Array(256);
  for (let i = 0; i < 256; i++) { p[i] = i; v[i] = r() * 2 - 1; }
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 256; i++) p[256 + i] = p[i];
  const f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    const u = f(x - X), w = f(y - Y), q = f(z - Z), a = X & 255, b = Y & 255, c = Z & 255;
    const h = (i, j, k) => v[p[(p[(p[(a + i) & 255] + b + j) & 255] + c + k) & 255]];
    const m = (s, t, k) => s + (t - s) * k;
    return m(m(m(h(0, 0, 0), h(1, 0, 0), u), m(h(0, 1, 0), h(1, 1, 0), u), w), m(m(h(0, 0, 1), h(1, 0, 1), u), m(h(0, 1, 1), h(1, 1, 1), u), w), q);
  };
}
export function fbm(n, x, y, z, oct = 5, gain = 0.5, lac = 2.03) {
  let s = 0, a = 1, t = 0;
  for (let i = 0; i < oct; i++) { s += a * n(x, y, z); t += a; a *= gain; x = x * lac + 11.3; y = y * lac + 5.7; z = z * lac + 3.1; }
  return s / t;
}

export async function textureFrom(src) {
  const img = await loadImage(src), k = createCanvas(img.width, img.height), c = k.getContext('2d');
  c.drawImage(img, 0, 0);
  return { w: img.width, h: img.height, d: c.getImageData(0, 0, img.width, img.height).data };
}
/** Paint an equirectangular texture once: fn(x, y, z, lon, lat) -> [r, g, b, a?]; kept on disk. */
export async function paintedTexture(name, w, h, fn) {
  const file = path.join(CACHE, `${name}-${w}.png`);
  if (!existsSync(file)) {
    mkdirSync(CACHE, { recursive: true });
    const k = createCanvas(w, h), c = k.getContext('2d'), im = c.createImageData(w, h);
    for (let j = 0; j < h; j++) {
      const lat = Math.PI * (0.5 - (j + 0.5) / h), cl = Math.cos(lat), y = Math.sin(lat);
      for (let i = 0; i < w; i++) {
        const lon = 2 * Math.PI * ((i + 0.5) / w - 0.5), q = fn(cl * Math.sin(lon), y, cl * Math.cos(lon), lon, lat), o = (j * w + i) * 4;
        im.data[o] = q[0]; im.data[o + 1] = q[1]; im.data[o + 2] = q[2]; im.data[o + 3] = q[3] ?? 255;
      }
    }
    c.putImageData(im, 0, 0);
    writeFileSync(file, k.toBuffer('image/png'));
  }
  return textureFrom(file);
}
export const cloudTexture = () => {
  const n = makeNoise(42);
  return paintedTexture('clouds', 2048, 1024, (x, y, z, lon, lat) => {
    const wx = fbm(n, x * 2.2 + 9, y * 2.2, z * 2.2, 4), wy = fbm(n, x * 2.2, y * 2.2 + 7, z * 2.2, 4);
    const v = fbm(n, x * 3 + wx * 1.7, y * 5.2 + wy * 1.2, z * 3 + wx * 1.1, 7, 0.56);
    const band = 0.1 * Math.cos(lat * 6) - 0.05;
    const a = clamp((v + band - 0.02) * 3.4);
    return [255, 255, 255, 255 * a * a * (3 - 2 * a)];
  });
};

function sample(tex, u, v, out) {
  const x = u * tex.w - 0.5, y = clamp(v * tex.h - 0.5, 0, tex.h - 1.001), x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const xa = ((x0 % tex.w) + tex.w) % tex.w, xb = (xa + 1) % tex.w, d = tex.d, r0 = y0 * tex.w, r1 = r0 + tex.w;
  const a = (r0 + xa) * 4, b = (r0 + xb) * 4, e = (r1 + xa) * 4, f = (r1 + xb) * 4;
  for (let i = 0; i < 4; i++) out[i] = (d[a + i] * (1 - fx) + d[b + i] * fx) * (1 - fy) + (d[e + i] * (1 - fx) + d[f + i] * fx) * fy;
}

/**
 * Draw a planet centred at cx, cy with radius R (all in pixels). Only the visible part is computed.
 * light: direction towards the sun in screen axes (x right, y up, z to the viewer).
 */
export function drawPlanet(c, { cx, cy, R, tex, night, clouds, lon = 0, lat = 0, light = [-0.55, 0.45, 0.7], ambient = 0.05,
  air, airSize = 0.035, step, alpha = 1, gain = 1.15, cloudShift = 0 }) {
  if (alpha <= 0 || R < 0.5) return;
  const pad = 1, x0 = Math.floor(clamp(cx - R - pad, 0, W)), x1 = Math.ceil(clamp(cx + R + pad, 0, W)), y0 = Math.floor(clamp(cy - R - pad, 0, H)), y1 = Math.ceil(clamp(cy + R + pad, 0, H));
  if (air) {
    // glow outside the disc
    const out = R * (1 + airSize * 4), g = c.createRadialGradient(cx, cy, R * 0.985, cx, cy, out);
    g.addColorStop(0, rgba(air, 0.85 * alpha)); g.addColorStop(0.12, rgba(air, 0.42 * alpha)); g.addColorStop(0.45, rgba(air, 0.1 * alpha)); g.addColorStop(1, rgba(air, 0));
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, out, 0, 7); c.fill();
  }
  if (x1 <= x0 || y1 <= y0) return;
  step ??= R > 700 ? 2 : 1;
  const w = Math.ceil((x1 - x0) / step), h = Math.ceil((y1 - y0) / step);
  const k = createCanvas(w, h), g = k.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  const ll = Math.hypot(...light), [lx, ly, lz] = light.map((v) => v / ll), sf = Math.sin(lat), cf = Math.cos(lat), col = [0, 0, 0, 0], nc = [0, 0, 0, 0], cc = [0, 0, 0, 0];
  const ac = air ? [1, 3, 5].map((i) => parseInt(air.slice(i, i + 2), 16)) : null;
  for (let j = 0; j < h; j++) {
    const ny = -((y0 + (j + 0.5) * step) - cy) / R;
    for (let i = 0; i < w; i++) {
      const nx = ((x0 + (i + 0.5) * step) - cx) / R, q = nx * nx + ny * ny;
      const edge = (1 - Math.sqrt(q)) * R / step + 0.5; // anti-aliased rim
      if (edge <= 0) continue;
      const nz = Math.sqrt(Math.max(0, 1 - q)), yy = ny * cf + nz * sf, zz = -ny * sf + nz * cf;
      let u = (lon + Math.atan2(nx, zz)) / (2 * Math.PI) + 0.5; u -= Math.floor(u);
      const v = 0.5 - Math.asin(clamp(yy, -1, 1)) / Math.PI;
      sample(tex, u, v, col);
      let cl = 0;
      if (clouds) { let cu = u + cloudShift; cu -= Math.floor(cu); sample(clouds, cu, v, cc); cl = (cc[3] / 255) * 0.66; }
      const nl = nx * lx + ny * ly + nz * lz, day = clamp((nl + 0.12) / 0.4), lit = ambient + gain * Math.max(0, nl) ** 0.8, o = (j * w + i) * 4;
      let r = lerp(col[0], 255, cl) * lit, gg = lerp(col[1], 255, cl) * lit, b = lerp(col[2], 255, cl) * lit;
      if (night) { // only the city lights: the picture's own dark blue land is left out
        sample(night, u, v, nc);
        const m = (1 - day) * (1 - cl * 0.7) * clamp((nc[0] - nc[2] * 0.35 - 26) / 120) * 1.25;
        r += 255 * m; gg += 196 * m; b += 118 * m;
      }
      if (ac) { const rim = (1 - nz) ** 3 * (0.25 + 0.75 * day) * 0.9; r += ac[0] * rim; gg += ac[1] * rim; b += ac[2] * rim; }
      d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255 * Math.min(1, edge);
    }
  }
  g.putImageData(im, 0, 0);
  c.save(); c.globalAlpha *= alpha; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(k, x0, y0, w * step, h * step);
  c.restore();
}

// Shared drawing kit: math, easing, colour, text, captions, the yellow tape, grain.
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import path from 'node:path';

export const W = 1080, H = 1920;
const pkg = (name) => path.join(import.meta.dirname, '../../node_modules', name);

// One alias per weight, so the look never depends on system fonts.
const archivo = pkg('@expo-google-fonts/archivo'), barlow = pkg('@expo-google-fonts/barlow-condensed');
for (const [alias, file] of Object.entries({
  A900: `${archivo}/900Black/Archivo_900Black.ttf`,
  A800: `${archivo}/800ExtraBold/Archivo_800ExtraBold.ttf`,
  A600: `${archivo}/600SemiBold/Archivo_600SemiBold.ttf`,
  B800: `${barlow}/800ExtraBold/BarlowCondensed_800ExtraBold.ttf`,
  B700: `${barlow}/700Bold/BarlowCondensed_700Bold.ttf`,
  B600: `${barlow}/600SemiBold/BarlowCondensed_600SemiBold.ttf`,
})) if (!GlobalFonts.registerFromPath(file, alias)) throw new Error(`font missing: ${file}`);

export const C = { yellow: '#FFD426', ink: '#0A0C12', white: '#FFFFFF', green: '#3DF08A', red: '#FF4B3E', cyan: '#6FE3FF' };
export const asset = (name) => path.join(import.meta.dirname, '../../assets', name);
export const earthImage = (name) => path.join(pkg('three-globe'), 'example/img', name);
export { createCanvas, loadImage };

// ---------- math ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const inv = (a, b, x) => clamp((x - a) / (b - a));
export const smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
export const ease = {
  linear: (t) => t,
  in: (t) => t * t * t,
  out: (t) => 1 - (1 - t) ** 3,
  inOut: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  inOut5: (t) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2),
  outExpo: (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
  inExpo: (t) => (t <= 0 ? 0 : 2 ** (10 * t - 10)),
  outBack: (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
  outBounce: (t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};
/** Keyframes: kf(t, [[time, value, easeIntoThisKey], ...]). */
export function kf(t, keys, mixer = lerp) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e = 'inOut'] = keys[i], [t0, v0] = keys[i - 1];
    if (t <= t1) return mixer(v0, v1, ease[e](inv(t0, t1, t)));
  }
  return keys.at(-1)[1];
}
/** Same, but interpolates in log space: right for zooms over many powers of ten. */
export const kfLog = (t, keys) => kf(t, keys, (a, b, k) => Math.exp(lerp(Math.log(a), Math.log(b), k)));
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Decaying shake after a hit at time t0. */
export function shake(t, t0, amp = 14, len = 0.45) {
  if (t < t0 || t > t0 + len) return [0, 0];
  const k = (1 - (t - t0) / len) ** 2 * amp;
  return [Math.sin((t - t0) * 91) * k * 0.6, Math.cos((t - t0) * 113) * k];
}

// ---------- colour ----------
const hex = (h) => (h[0] === '#' ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : h.match(/[\d.]+/g).slice(0, 3).map(Number)); // also takes what mix() gives back
export function mix(a, b, t, alpha = 1) {
  const p = Array.isArray(a) ? a : hex(a), q = Array.isArray(b) ? b : hex(b);
  // Mix in linear light, so mid-tones do not go muddy.
  const m = p.map((v, i) => Math.round(Math.sqrt(lerp(v * v, q[i] * q[i], clamp(t)))));
  return alpha === 1 ? `rgb(${m})` : `rgba(${m},${alpha})`;
}
export const rgba = (h, a) => `rgba(${hex(h)},${a})`;
/** ramp(x, [[0,'#..'],[1,'#..']]) */
export function ramp(x, stops, alpha = 1) {
  if (x <= stops[0][0]) return mix(stops[0][1], stops[0][1], 0, alpha);
  for (let i = 1; i < stops.length; i++) {
    if (x <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], inv(stops[i - 1][0], stops[i][0], x), alpha);
  }
  return mix(stops.at(-1)[1], stops.at(-1)[1], 0, alpha);
}

// ---------- text ----------
let seen = null, kind = 'label';
/** Runs fn and returns the box of every text (and of Inch's face) it drew, in picture pixels: for engine/bar.mjs. */
export function watchText(fn) { seen = []; try { fn(); return seen; } finally { seen = null; } }
export function noteBox(c, x0, y0, x1, y1, what) {
  if (!seen) return;
  const m = c.getTransform(), at = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);
  const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]);
  seen.push({ kind, alpha: c.globalAlpha, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), ...what });
}
export function text(c, str, x, y, { font = 'B800', size = 48, fill = C.white, align = 'center', base = 'alphabetic',
  stroke = 0, strokeColor = 'rgba(6,8,14,0.92)', track = 0, alpha = 1, shadow = 0 } = {}) {
  if (alpha <= 0.003) return 0;
  c.save();
  c.globalAlpha *= alpha;
  c.font = `${size}px ${font}`;
  c.letterSpacing = `${track}px`;
  c.textAlign = align;
  c.textBaseline = base;
  if (shadow) { c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = shadow; c.shadowOffsetY = shadow * 0.25; }
  if (stroke) {
    c.lineJoin = 'round'; c.lineWidth = stroke; c.strokeStyle = strokeColor;
    c.strokeText(str, x, y);
    c.shadowColor = 'transparent';
  }
  c.fillStyle = fill;
  c.fillText(str, x, y);
  const w = c.measureText(str).width, left = x - (align === 'center' ? w / 2 : align === 'right' ? w : 0), top = y - size * (base === 'middle' ? 0.37 : 0.74);
  noteBox(c, left, top, left + w, top + size * 0.78, { text: str });
  c.restore();
  return w;
}
export function width(c, str, font, size, track = 0) {
  c.save(); c.font = `${size}px ${font}`; c.letterSpacing = `${track}px`;
  const w = c.measureText(str).width; c.restore();
  return w;
}
export const num = (v, d = 0) => v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });

// ---------- captions ----------
/** Group the timed words into short chunks that read in one glance. */
export function chunkCaptions(timing, maxChars = 17) {
  const chunks = [];
  for (const b of timing.beats) {
    let cur = null;
    b.words.forEach((w, i) => {
      const plain = w.text.replace(/[.,;:]+$/, '');
      const word = { ...w, text: plain };
      const len = cur ? cur.words.reduce((n, x) => n + x.text.length + 1, 0) + plain.length : 0;
      if (!cur || len > maxChars || cur.closed) { cur = { words: [], beat: b.id }; chunks.push(cur); }
      cur.words.push(word);
      cur.closed = /[.,;:?!]$/.test(w.text);
      if (i === b.words.length - 1) cur.last = true;
    });
  }
  chunks.forEach((k, i) => {
    k.start = k.words[0].start - 0.03;
    const next = chunks[i + 1]?.words[0].start - 0.03;
    const end = k.words.at(-1).end + (k.last ? 0.35 : 0.2);
    k.end = next ? Math.min(next, end) : end;
  });
  return chunks;
}
export function drawCaptions(c, t, chunks, { y = 1470, x = 560, size = 92, max = 860 } = {}) {
  const k = chunks.find((q) => t >= q.start && t < q.end);
  if (!k) return;
  const gap = size * 0.24, font = 'A900';
  let s = size;
  const total = () => k.words.reduce((n, w) => n + width(c, w.text, font, s, -1), 0) + gap * (s / size) * (k.words.length - 1);
  while (total() > max) s -= 2;
  const pop = 0.82 + 0.18 * ease.outBack(inv(k.start, k.start + 0.14, t));
  c.save();
  c.translate(x, y); c.scale(pop, pop);
  c.globalAlpha *= inv(k.start - 0.01, k.start + 0.05, t);
  let cx = -total() / 2;
  kind = 'caption';
  for (const w of k.words) {
    const wd = width(c, w.text, font, s, -1), on = t >= w.start - 0.03;
    const hot = on && t < w.end + 0.08;
    c.save();
    c.translate(cx + wd / 2, 0);
    if (hot) { const g = 1 + 0.07 * Math.sin(Math.PI * inv(w.start - 0.03, w.start + 0.2, t)); c.scale(g, g); }
    text(c, w.text, 0, 0, { font, size: s, track: -1, stroke: s * 0.2, fill: hot || (on && k.words.length === 1) ? C.yellow : C.white, shadow: 16 });
    c.restore();
    cx += wd + gap * (s / size);
  }
  kind = 'label';
  c.restore();
}

// ---------- the tape measure ----------
export const TAPE = 108, BRAND = 'SCALE VERTIGO';
/**
 * The channel's signature: a yellow tape on the left that re-marks itself at any zoom.
 * dir 1: values grow upwards from y0. dir -1: values grow downwards (depth).
 */
export function drawTape(c, { y0, scale, dir = 1, alpha = 1, unit = 'm', slide = 0 }) {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(-slide * (TAPE + 40), 0);
  const g = c.createLinearGradient(0, 0, TAPE, 0);
  g.addColorStop(0, '#D99E00'); g.addColorStop(0.18, '#FFCB12'); g.addColorStop(0.55, '#FFDD45'); g.addColorStop(0.9, '#F9C40C'); g.addColorStop(1, '#C58F00');
  c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 26; c.shadowOffsetX = 6;
  c.fillStyle = g; c.fillRect(-20, -20, TAPE + 20, H + 40);
  c.shadowColor = 'transparent';
  c.beginPath(); c.rect(0, 0, TAPE, H); c.clip();
  const yOf = (v) => y0 - dir * v * scale;
  const lo = Math.max(0, dir > 0 ? (y0 - H) / scale : -y0 / scale), hi = dir > 0 ? y0 / scale : (H - y0) / scale;
  if (hi > 0) {
    const top = Math.floor(Math.log10(hi));
    for (let p = top; p >= top - 3; p--) {
      const step = 10 ** p, px = step * scale;
      if (px < 7) break;
      const len = lerp(18, 58, smooth(10, 420, px)), a = smooth(7, 16, px), la = smooth(84, 118, px);
      const lw = lerp(2.5, 7, smooth(20, 500, px));
      const i0 = Math.max(0, Math.floor(lo / step)), i1 = Math.ceil(hi / step);
      for (let i = i0; i <= i1; i++) {
        if (p < top && i % 10 === 0) continue; // the coarser decade already drew it
        const v = i * step, y = yOf(v);
        if (y < -60 || y > H + 60) continue;
        c.fillStyle = `rgba(18,14,4,${0.92 * a})`;
        c.fillRect(TAPE - len, y - lw / 2, len, lw);
        if (i % 2 === 0 || true) {
          // half-way tick between marks, so the tape never looks empty
          const mid = yOf(v + step / 2);
          if (px > 60 && px * 0.1 < 7) c.fillRect(TAPE - 16, mid - 1.5, 16, 3);
        }
        if (la > 0 && v > 0) tapeLabel(c, v, y, la, px, unit);
      }
    }
  }
  c.restore();
  if (dir > 0 && y0 < H - 330) {
    c.save(); c.globalAlpha *= alpha * 0.82; c.translate(TAPE / 2 - slide * (TAPE + 40), y0 + 46); c.rotate(Math.PI / 2);
    text(c, BRAND, 0, 19, { font: 'A900', size: 50, fill: '#1A1303', align: 'left', track: 1 }); c.restore();
  }
  // soft shade top and bottom, like light falling along a real tape
  c.save(); c.globalAlpha *= alpha; c.translate(-slide * (TAPE + 40), 0);
  const s = c.createLinearGradient(0, 0, 0, H);
  s.addColorStop(0, 'rgba(0,0,0,0.42)'); s.addColorStop(0.16, 'rgba(0,0,0,0)'); s.addColorStop(0.8, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,0.5)');
  c.fillStyle = s; c.fillRect(0, 0, TAPE, H);
  c.restore();
}
function tapeLabel(c, v, y, a, px, unit) {
  const big = unit === 'm' && v >= 1000, n = big ? v / 1000 : v;
  // keep the decimals a close zoom needs, or 10.9 and 10.95 km would both read "11"
  const s = n >= 1 ? n.toLocaleString('en-US', { maximumFractionDigits: 3 }) : String(+n.toPrecision(2));
  let size = lerp(30, 44, smooth(100, 500, px));
  while (width(c, s, 'B800', size) > 70) size -= 1;
  text(c, s, 8, y - 6, { font: 'B800', size, fill: '#151004', align: 'left', alpha: a });
  text(c, big ? 'km' : unit, 8, y + 17, { font: 'B700', size: 22, fill: '#7A1E00', align: 'left', alpha: a });
}
/** Pointer on the tape at y with the live reading in a box (dy below the line, 0 = centred on it). */
export function drawFlag(c, y, main, sub, { alpha = 1, color = C.yellow, to = 0, size = 62, dy = 0 } = {}) {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  const w1 = width(c, main, 'B800', size), w2 = sub ? width(c, sub, 'B600', 34) : 0;
  const w = Math.max(w1, w2) + 44, h = sub ? size + 58 : size + 28, x = TAPE + 26, by = y + dy;
  if (to > TAPE) {
    c.strokeStyle = rgba(color, 0.9); c.lineWidth = 4; c.setLineDash([12, 10]);
    c.beginPath(); c.moveTo(dy ? TAPE + 6 : x + w, y); c.lineTo(to, y); c.stroke(); c.setLineDash([]);
  }
  c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 24; c.shadowOffsetY = 6;
  c.fillStyle = C.ink;
  c.beginPath(); c.moveTo(TAPE - 6, y); c.lineTo(TAPE + 22, y - 17); c.lineTo(TAPE + 22, y + 17); c.fill();
  c.beginPath(); c.roundRect(x, by - h / 2, w, h, 16); c.fill();
  c.shadowColor = 'transparent';
  c.lineWidth = 4; c.strokeStyle = color; c.beginPath(); c.roundRect(x + 2, by - h / 2 + 2, w - 4, h - 4, 14); c.stroke();
  text(c, main, x + 22, by + (sub ? 8 : size * 0.36), { size, align: 'left', fill: color });
  if (sub) text(c, sub, x + 22, by + 44, { font: 'B600', size: 34, align: 'left', fill: '#C9CFDC' });
  c.restore();
}

// ---------- atmosphere ----------
let mirror;
/** Mirror what is already drawn above y0 onto the floor below it, fading out. */
export function reflect(c, y0, a = 0.3, depth = 430) {
  const y = Math.round(y0);
  if (y >= H || y < 40) return;
  mirror ??= createCanvas(W, 600);
  const m = mirror.getContext('2d'), d = Math.min(depth, H - y, y);
  m.save(); m.globalCompositeOperation = 'copy'; m.translate(0, d); m.scale(1, -1);
  m.drawImage(c.canvas, 0, y - d, W, d, 0, 0, W, d); m.restore();
  m.save(); m.globalCompositeOperation = 'destination-in';
  const g = m.createLinearGradient(0, 0, 0, d); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.45, `rgba(0,0,0,${a * 0.35})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  m.fillStyle = g; m.fillRect(0, 0, W, 600); m.restore();
  c.save(); c.drawImage(mirror, 0, 0, W, d, 0, y + 1, W, d); c.restore();
}
let grain;
/** Fine moving grain: hides gradient banding after YouTube's compression. */
export function drawGrain(c, frame, amount = 0.055) {
  if (!grain) {
    const r = rng(7);
    grain = [0, 1, 2].map(() => {
      const k = createCanvas(360, 360), g = k.getContext('2d'), d = g.createImageData(360, 360);
      for (let i = 0; i < d.data.length; i += 4) { const v = (r() + r()) * 127; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      g.putImageData(d, 0, 0);
      return k;
    });
  }
  const r = rng(frame * 7919 + 13), ox = -Math.floor(r() * 360), oy = -Math.floor(r() * 360), k = grain[frame % 3];
  c.save(); c.globalAlpha = amount; c.globalCompositeOperation = 'overlay';
  for (let y = oy; y < H; y += 360) for (let x = ox; x < W; x += 360) c.drawImage(k, x, y);
  c.restore();
}
export function drawVignette(c, amount = 0.5) {
  const g = c.createRadialGradient(W / 2, H * 0.46, H * 0.32, W / 2, H * 0.5, H * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${amount})`);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
export function makeStars(seed, n = 900, w = W, h = H) {
  const k = createCanvas(w, h), c = k.getContext('2d'), r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, m = r() ** 7, a = 0.15 + 0.75 * r() ** 2, tint = r();
    c.fillStyle = `rgba(${tint < 0.2 ? '190,210,255' : tint > 0.88 ? '255,225,190' : '255,255,255'},${a})`;
    c.beginPath(); c.arc(x, y, 0.6 + m * 2.2, 0, 7); c.fill();
  }
  return k;
}
/** Soft round light, drawn additively. */
export function glow(c, x, y, r, color, a = 1) {
  if (a <= 0 || r <= 0) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a)); g.addColorStop(0.35, rgba(color, a * 0.35)); g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}

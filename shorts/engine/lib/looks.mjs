// Six ways to draw a video, so the channel does not always look the same. "look" in video.json picks one:
// Inch is then drawn in it (engine/lib/inch.mjs) and every frame is printed on its paper (finish, called by frame.mjs).
// The scene still has to be drawn in the spirit of the look: its colours, its shapes and what PLAYBOOK.md says about it.
//   grainy  : balls, eggs and boxes, one hard light from the left, one long shadow, coloured grain.
//   glaze   : a shiny ceramic toy seen from very near: speckles, wet highlights, glass eyes, one fluffy thing, blurred behind.
//   cutaway : a picture book in matt paint: the ground cut open like a cake, one bright room in the dark earth.
//   pastel  : wide torn strokes of chalk on black paper; the paper is the shadow; one pink thing.
//   linocut : one huge black shape on cream paper, a grid of windows, scratched sky, tiny faces.
//   cubist  : angles, a long neck, two or three flat colours and one hard diagonal shadow.
//   ink     : the channel's first look, bright with dark outlines.
import { W, H, createCanvas, lerp, mix, rng } from './core.mjs';

// share: how many of every ten videos (engine/kinds.mjs deals them out).
// print: warp = pixels the edges wander, over `rag` pixels; tone = brush marks; grain; hole = how easily the paper shows (none if missing);
//        streak = [length, width] of the brush marks, angle in degrees; boil = new paper this many times a second.
export const LOOKS = {
  grainy: { share: 2, paper: '#F28B7A', colours: { sky: '#4A7BCB', coral: '#F58F7C', moss: '#5E9138', bottle: '#12402A', yolk: '#F8C33A', lilac: '#B99DDC' },
    print: { warp: 0.7, rag: 1, tone: 0.01, grain: 0.1, streak: [6, 6], angle: 0, boil: 5 } },
  glaze: { share: 2, paper: '#A78BC4', colours: { egg: '#F5BE2C', caramel: '#B8621F', pink: '#DB3F86', lilac: '#AC90CB', petrol: '#1E5F73', mint: '#74BDA9' },
    print: { warp: 0, rag: 1, tone: 0, grain: 0.022, streak: [6, 6], angle: 0, boil: 12 } },
  cutaway: { share: 2, paper: '#F5E3B5', colours: { earth: '#38211A', cream: '#F7E4B4', straw: '#DDAE45', tulip: '#DE4230', sage: '#9DB3A4', graphite: '#3C4146' },
    print: { warp: 1.3, rag: 2, tone: 0.032, grain: 0.035, hole: 3.9, streak: [26, 3], angle: 82, boil: 5 } },
  pastel: { share: 1, paper: '#0B0D12', colours: { paper: '#0B0D12', orange: '#E8822E', brick: '#C2462C', navy: '#1C4A78', ice: '#A9BCD8', pink: '#EE5C8B' },
    print: { warp: 1.7, rag: 1, tone: 0.06, grain: 0.05, hole: 1.5, streak: [30, 2], angle: -14, boil: 5 } },
  linocut: { share: 1, paper: '#F4E2B8', colours: { ink: '#15161B', slate: '#3F5E72', zinc: '#7D8C90', ash: '#565A60', cream: '#F4E2B8', amber: '#E9A93A' },
    print: { warp: 1.5, rag: 3, tone: 0.03, grain: 0.05, hole: 2.1, streak: [9, 1], angle: 3, boil: 5 } },
  cubist: { share: 1, paper: '#EBD9AF', colours: { cobalt: '#3560B8', deep: '#1D3266', black: '#14131A', coral: '#E97B5E', cream: '#EBD9AF', tomato: '#E2281E' },
    print: { warp: 1.3, rag: 2, tone: 0.035, grain: 0.04, hole: 3.4, streak: [34, 2], angle: 90, boil: 5 } },
  ink: { share: 1 },
};
export const colours = (look) => LOOKS[look].colours;

// ---------- the paper ----------
const N = 512, M = N - 1;
/** A seamless square of noise, blurred rx by ry pixels, with a mean of 0 and a spread of 1. */
function noise(seed, rx, ry) {
  const r = rng(seed); let a = new Float32Array(N * N);
  for (let i = 0; i < a.length; i++) a[i] = r() + r() + r() - 1.5;
  const blur = (src, d, along) => {
    if (d < 1) return src;
    const out = new Float32Array(N * N);
    for (let k = 0; k < N; k++) {
      const at = along ? (i) => (k << 9) | (i & M) : (i) => ((i & M) << 9) | k;
      let s = 0;
      for (let i = -d; i <= d; i++) s += src[at(i)];
      for (let i = 0; i < N; i++) { out[at(i)] = s; s += src[at(i + d + 1)] - src[at(i - d)]; }
    }
    return out;
  };
  for (let pass = 0; pass < 2; pass++) { a = blur(a, Math.round(rx), true); a = blur(a, Math.round(ry), false); }
  let m = 0, v = 0;
  for (const x of a) m += x; m /= a.length;
  for (const x of a) v += (x - m) ** 2; v = Math.sqrt(v / a.length);
  return a.map((x) => (x - m) / v);
}
const ready = {}, copy = new Uint32Array(W * H);
function tiles(look) {
  const { warp, rag, streak } = LOOKS[look].print;
  return (ready[look] ??= {
    wx: Int8Array.from(noise(11, rag, rag), (v) => Math.round(v * warp)), wy: Int8Array.from(noise(12, rag, rag), (v) => Math.round(v * warp)),
    grain: noise(13, 0, 0), fine: noise(14, 1, 1), streak: noise(15, ...streak),
  });
}
/** Prints columns x0..x1 of the picture on the paper of a look: ragged edges, brush marks, grain, bare paper. */
export function finish(c, look, t, x0 = 0, x1 = W) {
  const p = LOOKS[look]?.print;
  x0 = Math.max(0, Math.round(x0)); x1 = Math.min(W, Math.round(x1));
  if (!p || x1 - x0 < 1) return;
  const w = x1 - x0, img = c.getImageData(x0, 0, w, H), to = new Uint32Array(img.data.buffer, img.data.byteOffset, w * H), from = copy.subarray(0, w * H);
  from.set(to);
  const { wx, wy, grain, fine, streak } = tiles(look), r = rng(Math.floor(t * p.boil + 1e-6) * 7919 + 5), ox = (r() * N) | 0, oy = (r() * N) | 0;
  const a = (p.angle / 180) * Math.PI, ca = Math.cos(a), sa = Math.sin(a), hole = p.hole ?? 99, [pr, pg, pb] = [1, 3, 5].map((i) => parseInt(LOOKS[look].paper.slice(i, i + 2), 16));
  for (let y = 0, o = 0; y < H; y++) {
    for (let x = 0; x < w; x++, o++) {
      const X = x + x0, n = (((y + oy) & M) << 9) | ((X + ox) & M);
      let sx = x + wx[n], sy = y + wy[n];
      if (sx < 0) sx = 0; else if (sx >= w) sx = w - 1;
      if (sy < 0) sy = 0; else if (sy >= H) sy = H - 1;
      const q = from[sy * w + sx], s = streak[((((y * ca - X * sa + oy) | 0) & M) << 9) | (((X * ca + y * sa + ox) | 0) & M)];
      const m = 1 + s * p.tone + (grain[n] * 0.5 + fine[n] * 0.5) * p.grain;
      let R = (q & 255) * m, G = ((q >> 8) & 255) * m, B = ((q >> 16) & 255) * m;
      if (s > hole) { const k = Math.min(0.85, (s - hole) * 2.2); R += (pr - R) * k; G += (pg - G) * k; B += (pb - B) * k; }
      to[o] = (q & 0xff000000) | ((B > 255 ? 255 : B) << 16) | ((G > 255 ? 255 : G) << 8) | (R > 255 ? 255 : R);
    }
  }
  c.putImageData(img, x0, 0);
}

// ---------- the hand ----------
const inside = (c, path) => { if (typeof path === 'function') { c.beginPath(); path(c); c.clip(); } else if (path) c.clip(path); };
/** Fills a shape with parallel strokes of a wide brush or a chalk. box: [x, y, w, h] around the shape. The gaps show what is below. */
export function strokes(c, path, [x, y, w, h], colour, { angle = 0, width = 34, long = 0.7, gap = 0.1, vary = 0.16, alpha = 0.95, seed = 1 } = {}) {
  const r = rng(seed), d = Math.hypot(w, h) / 2;
  c.save(); inside(c, path); c.translate(x + w / 2, y + h / 2); c.rotate((angle / 180) * Math.PI); c.lineCap = 'round'; c.globalAlpha *= alpha;
  for (let v = -d; v < d; v += width * 0.62) {
    for (let u = -d - r() * d * 0.5; u < d;) {
      const l = d * long * (0.5 + r()), k = (r() - 0.5) * 2 * vary;
      if (r() > gap) { c.strokeStyle = k > 0 ? mix(colour, '#FFFFFF', k) : mix(colour, '#000000', -k); c.lineWidth = width * (0.55 + r() * 0.6); c.beginPath(); c.moveTo(u, v + (r() - 0.5) * width * 0.5); c.quadraticCurveTo(u + l / 2, v + (r() - 0.5) * width * 0.7, u + l, v + (r() - 0.5) * width * 0.5); c.stroke(); }
      u += l * 0.85;
    }
  }
  c.restore();
}
/** Thin scratched lines across a box, as a knife leaves in lino. */
export function scratches(c, path, [x, y, w, h], colour, { angle = 0, n = 120, width = 3, alpha = 0.5, seed = 2 } = {}) {
  const r = rng(seed), d = Math.hypot(w, h) / 2;
  c.save(); inside(c, path); c.translate(x + w / 2, y + h / 2); c.rotate((angle / 180) * Math.PI); c.strokeStyle = colour; c.lineCap = 'round'; c.globalAlpha *= alpha;
  for (let i = 0; i < n; i++) { const u = (r() * 2 - 1) * d, v = ((i + r()) / n) * 2 * d - d, l = d * (0.08 + r() * 0.5); c.lineWidth = width * (0.4 + r()); c.beginPath(); c.moveTo(u, v); c.lineTo(u + l, v + (r() - 0.5) * 6); c.stroke(); }
  c.restore();
}
/** A round thing lit from the upper left. Any path works; x, y, r say where its middle is and how big it is. */
export function ball(c, path, x, y, r, colour, { light = 0.22, dark = 0.62, shade = '#14103A' } = {}) {
  const g = c.createRadialGradient(x - r * 0.45, y - r * 0.5, r * 0.05, x - r * 0.1, y - r * 0.1, r * 1.25);
  g.addColorStop(0, mix(colour, '#FFFFFF', light)); g.addColorStop(0.38, colour); g.addColorStop(0.7, mix(colour, shade, dark * 0.5)); g.addColorStop(1, mix(colour, shade, dark));
  c.fillStyle = g;
  if (!path) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } else if (typeof path === 'function') { c.beginPath(); path(c); c.fill(); } else c.fill(path);
}
/** Glaze on top of a ball: speckles, a bright rim from below and wet window lights. */
export function wet(c, path, x, y, r, { speckle = '#7A3A12', n = 90, shine = 1, seed = 4 } = {}) {
  const q = rng(seed);
  c.save();
  if (path) inside(c, path); else { c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); }
  c.fillStyle = speckle;
  for (let i = 0; i < n; i++) { const a = q() * 6.283, d = Math.sqrt(q()) * r * 1.1; c.globalAlpha = 0.18 + q() * 0.4; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.004 + q() ** 3 * 0.016), 0, 7); c.fill(); }
  const g = c.createRadialGradient(x - r * 0.15, y - r * 0.2, r * 0.72, x - r * 0.15, y - r * 0.2, r * 1.22);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,230,240,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.globalAlpha = shine; c.fillStyle = g; c.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3);
  c.fillStyle = '#FFFFFF'; c.globalAlpha = 0.9 * shine;
  c.beginPath(); c.ellipse(x - r * 0.46, y - r * 0.54, r * 0.2, r * 0.095, -0.72, 0, 7); c.fill();
  c.beginPath(); c.ellipse(x - r * 0.68, y - r * 0.2, r * 0.035, r * 0.085, 0.3, 0, 7); c.fill();
  c.globalAlpha = 0.35 * shine; c.beginPath(); c.ellipse(x - r * 0.1, y - r * 0.72, r * 0.22, r * 0.05, 0.05, 0, 7); c.fill();
  c.restore();
}
/** A fluffy oval. Costs a thousand hairs: draw it once on its own canvas when it does not change. */
export function fur(c, x, y, rx, ry, colour, { n = 1600, long = 0.34, seed = 6, sway = 0 } = {}) {
  const r = rng(seed), size = Math.min(rx, ry);
  c.save(); c.lineCap = 'round'; c.fillStyle = mix(colour, '#2A0A24', 0.45); c.beginPath(); c.ellipse(x, y, rx * 0.9, ry * 0.9, 0, 0, 7); c.fill();
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt(i / n) * (0.25 + 0.75 * r() ** 0.3), px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d, l = size * long * (0.5 + r()), b = a + (r() - 0.5) * 1.5 + sway, up = (1 - Math.sin(a) * d) / 2;
    c.strokeStyle = mix(mix(colour, '#3A0E30', 0.4), mix(colour, '#FFFFFF', 0.45), lerp(r(), up, 0.55)); c.lineWidth = Math.max(1.5, size * 0.016 * (0.5 + r()));
    c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(b) * l * 0.6, py + Math.sin(b) * l * 0.6, px + Math.cos(b + 0.5) * l, py + Math.sin(b + 0.5) * l + l * 0.25); c.stroke();
  }
  c.restore();
}
/** Pale roots that branch as they go down. */
export function roots(c, x, y, size, colour, seed = 3) {
  const r = rng(seed);
  const grow = (x0, y0, a, l, w) => {
    if (w < 1.5 || l < 8) return;
    const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l;
    c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + (r() - 0.5) * l * 0.5, (y0 + y1) / 2, x1, y1); c.stroke();
    for (let i = r() < 0.35 ? 1 : 2; i > 0; i--) grow(x1, y1, a + (r() - 0.5) * 1.5, l * (0.6 + r() * 0.3), w * 0.68);
  };
  c.save(); c.strokeStyle = colour; c.lineCap = 'round'; grow(x, y, 1.57 + (r() - 0.5) * 0.7, size * 0.3, size * 0.05); c.restore();
}
/** A hard shadow thrown to the right by something standing at x, y. */
export function longShadow(c, x, y, w, l, colour, alpha = 0.8) {
  c.save(); c.globalAlpha *= alpha; c.fillStyle = colour; c.beginPath(); c.moveTo(x - w * 0.5, y); c.lineTo(x + w * 0.3, y - w * 0.1); c.lineTo(x + l, y - l * 0.16 - w * 0.12);
  c.quadraticCurveTo(x + l + w * 0.5, y - l * 0.16 + w * 0.05, x + l, y - l * 0.16 + w * 0.2); c.lineTo(x + w * 0.35, y + w * 0.13); c.quadraticCurveTo(x, y + w * 0.16, x - w * 0.5, y); c.fill(); c.restore();
}
/** A bent tube, lit from the left: a trunk, a neck, a tail, a tentacle. p: four points of a curve; w0 to w1: how thick it is. */
export function tube(c, p, w0, w1, colour, { shade = '#14103A', light = 0.16, dark = 0.5, flat = false } = {}) {
  const n = 46, at = (u) => [0, 1].map((i) => (1 - u) ** 3 * p[0][i] + 3 * u * (1 - u) ** 2 * p[1][i] + 3 * u * u * (1 - u) * p[2][i] + u ** 3 * p[3][i]), rings = flat ? 1 : 9;
  for (let j = 0; j < rings; j++) {
    const k = j / Math.max(1, rings - 1); c.fillStyle = flat ? colour : k < 0.6 ? mix(mix(colour, shade, dark), colour, k / 0.6) : mix(colour, '#FFFFFF', ((k - 0.6) / 0.4) * light);
    for (let i = 0; i <= n; i++) { const [x, y] = at(i / n), w = lerp(w0, w1, i / n); c.beginPath(); c.arc(x - w * 0.2 * k, y - w * 0.14 * k, w * 0.5 * (1 - k * 0.72), 0, 7); c.fill(); }
  }
}
/** A big wet doll's eye. lid: 0 open to 1 shut. */
export function glassEye(c, x, y, r, iris, { look = [0, 0], lid = 0, skin = '#DB3F86' } = {}) {
  const px = x + look[0] * r * 0.3, py = y + look[1] * r * 0.26;
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#FFFDF6'; c.fill(); c.clip();
  let g = c.createRadialGradient(px, py + r * 0.3, 0, px, py, r * 0.66); g.addColorStop(0, '#CFF7E8'); g.addColorStop(0.6, iris); g.addColorStop(1, mix(iris, '#000000', 0.6)); c.fillStyle = g; c.beginPath(); c.arc(px, py, r * 0.66, 0, 7); c.fill();
  c.fillStyle = '#1A0E14'; c.beginPath(); c.arc(px, py, r * 0.36, 0, 7); c.fill();
  g = c.createLinearGradient(0, y - r, 0, y); g.addColorStop(0, 'rgba(70,10,40,0.5)'); g.addColorStop(1, 'rgba(70,10,40,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  if (lid > 0) { c.fillStyle = skin; c.fillRect(x - r, y - r, r * 2, r * 2 * lid); }
  c.fillStyle = '#FFFFFF'; if (lid < 0.5) { c.beginPath(); c.arc(px - r * 0.26, py - r * 0.3, r * 0.19, 0, 7); c.fill(); c.beginPath(); c.arc(px + r * 0.24, py + r * 0.26, r * 0.08, 0, 7); c.fill(); }
  c.restore();
}
/** Draws something once on its own canvas: for backgrounds and for parts with many strokes, which then only move. */
export function sprite(w, h, draw) { const k = createCanvas(w, h); draw(k.getContext('2d')); return k; }

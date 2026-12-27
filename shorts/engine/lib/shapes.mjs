// Reusable silhouettes. Every path is in real metres: x is centred, y is height above the ground.
import { Path2D } from '@napi-rs/canvas';
import { C, clamp, rng, rgba } from './core.mjs';

const poly = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, -y) : p.moveTo(x, -y))); p.closePath(); return p; };

/** Fill a metre-space path at screen (x, y) with scale s, and a thin lit edge on one side. */
export function silhouette(c, path, x, y, s, { fill = '#0A0D1C', rim, rimSide = -1, rimPx = 4, alpha = 1, rule = 'nonzero' } = {}) {
  if (alpha <= 0) return;
  c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.scale(s, s);
  if (rim) {
    c.fillStyle = rim; c.fill(path, rule);
    c.clip(path, rule);
    c.translate((-rimSide * rimPx) / s, rimPx * 0.35 / s);
  }
  c.fillStyle = fill; c.fill(path, rule);
  c.restore();
}

export const person = (() => { // 1.75 m, relaxed stance
  const p = new Path2D(), k = 1.75 / 1000, X = (v) => v * k, Y = (v) => (v - 1000) * k;
  const M = (x, y) => p.moveTo(X(x), Y(y)), L = (x, y) => p.lineTo(X(x), Y(y)), B = (a, b, c1, d, e, f) => p.bezierCurveTo(X(a), Y(b), X(c1), Y(d), X(e), Y(f));
  // head and hair
  M(-46, 70); B(-52, 20, -28, 0, 2, 0); B(34, 0, 54, 22, 47, 72); B(45, 104, 30, 128, 20, 134);
  // right shoulder, arm, hand
  L(22, 156); B(40, 170, 86, 172, 110, 188); B(134, 204, 138, 240, 142, 286); B(148, 336, 158, 392, 156, 448);
  B(156, 480, 160, 506, 150, 530); B(142, 546, 126, 542, 124, 522); B(122, 500, 126, 470, 122, 446); B(116, 396, 106, 350, 101, 306);
  // right side, leg, shoe
  B(100, 350, 92, 400, 97, 452); B(104, 520, 100, 600, 92, 690); B(86, 780, 82, 860, 78, 944); B(88, 962, 104, 974, 106, 988); L(106, 1000); L(24, 1000);
  B(24, 940, 22, 860, 20, 780); B(18, 700, 10, 600, 0, 536);
  // left leg, shoe
  B(-10, 600, -18, 700, -20, 780); B(-22, 860, -24, 940, -24, 1000); L(-106, 1000); L(-106, 988); B(-104, 974, -88, 962, -78, 944);
  B(-82, 860, -86, 780, -92, 690); B(-100, 600, -104, 520, -97, 452); B(-92, 400, -100, 350, -101, 306);
  // left arm, shoulder
  B(-106, 350, -116, 396, -122, 446); B(-126, 470, -122, 500, -124, 522); B(-126, 542, -142, 546, -150, 530); B(-160, 506, -156, 480, -156, 448);
  B(-158, 392, -148, 336, -142, 286); B(-138, 240, -134, 204, -110, 188); B(-86, 172, -40, 170, -22, 156); L(-20, 134); B(-30, 128, -44, 104, -46, 70);
  p.closePath();
  return p;
})();

export const burj = poly([[-64, 0], [-64, 60], [-56, 60], [-56, 150], [-48, 150], [-48, 240], [-39, 240], [-39, 335], [-31, 335], [-31, 420], [-23, 420], [-23, 500], [-15, 500], [-15, 560], [-9, 560], [-9, 615],
  [-5.5, 615], [-5.5, 670], [-3.2, 670], [-3.2, 740], [-1.8, 740], [-1.2, 828], [1.2, 828], [1.8, 770], [2.6, 770], [2.6, 700], [4.4, 700], [4.4, 640], [7.5, 640], [7.5, 590], [12, 590], [12, 530], [19, 530],
  [19, 460], [27, 460], [27, 380], [35, 380], [35, 290], [44, 290], [44, 190], [52, 190], [52, 105], [64, 105], [64, 0]]);

export const eiffel = (() => {
  const p = new Path2D(), prof = [[62, 0], [50, 22], [41, 42], [35.5, 57], [37, 57], [37, 62], [31, 62], [24.5, 88], [19.5, 114], [21.5, 114], [21.5, 119], [16.5, 119], [11.5, 160], [8, 205], [5.6, 250], [4.4, 274], [6.2, 274], [6.2, 281], [3.6, 281], [2.4, 300], [0.9, 303], [0.7, 330]];
  prof.forEach(([x, y], i) => (i ? p.lineTo(x, -y) : p.moveTo(x, -y)));
  [...prof].reverse().forEach(([x, y]) => p.lineTo(-x, -y));
  p.closePath();
  p.moveTo(-37, 0); p.bezierCurveTo(-34, -30, -20, -45, 0, -45); p.bezierCurveTo(20, -45, 34, -30, 37, 0); p.closePath();
  p.moveTo(-19, -66); p.lineTo(19, -66); p.lineTo(9, -109); p.lineTo(-9, -109); p.closePath();
  p.moveTo(-8, -124); p.lineTo(8, -124); p.lineTo(3.6, -196); p.lineTo(-3.6, -196); p.closePath();
  return p;
})();

export const empire = poly([[-62, 0], [-62, 26], [-45, 26], [-45, 88], [-36, 88], [-36, 112], [-30, 112], [-30, 292], [-25, 292], [-25, 318], [-18, 318], [-18, 348], [-9, 348], [-9, 372], [-5, 381], [-2, 381], [-1.2, 443], [1.2, 443], [2, 381], [5, 381], [9, 372], [9, 348],
  [18, 348], [18, 318], [25, 318], [25, 292], [30, 292], [30, 112], [36, 112], [36, 88], [45, 88], [45, 26], [62, 26], [62, 0]]);

/** Jagged mountain: half-width w, height h. Returns body and snow cap. */
export function mountain(w, h, seed = 3) {
  const r = rng(seed), left = [], right = [], n = 13;
  for (let i = 0; i <= n; i++) {
    const t = i / n, j = i === 0 || i === n ? 0 : 1;
    left.push([-w * (1 - t) ** 1.18 + j * (r() - 0.5) * w * 0.07, h * t + j * (r() - 0.62) * h * 0.05]);
    right.push([w * (1 - t) ** 1.3 + j * (r() - 0.5) * w * 0.07, h * t + j * (r() - 0.62) * h * 0.05]);
  }
  const body = poly([...left, ...right.reverse()]);
  const cap = [];
  for (const [x, y] of left) if (y > h * 0.62) cap.push([x, y]);
  for (const [x, y] of right) if (y > h * 0.66) cap.push([x, y]);
  const a = cap.at(-1), b = cap[0], m = 9;
  for (let i = 1; i < m; i++) cap.push([a[0] + ((b[0] - a[0]) * i) / m, (a[1] + ((b[1] - a[1]) * i) / m) + (i % 2 ? -1 : 0.55) * h * (0.035 + r() * 0.05)]);
  return { body, cap: poly(cap) };
}

export function lamp(c, x, y, s, fill = '#0A0D1C', a = 1) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(s, s); c.fillStyle = fill; c.strokeStyle = fill;
  c.fillRect(-0.07, -6, 0.14, 6); c.fillRect(-0.16, -0.6, 0.32, 0.6);
  c.lineWidth = 0.12; c.beginPath(); c.moveTo(0, -5.9); c.bezierCurveTo(0, -6.8, -0.5, -6.9, -1.3, -6.8); c.stroke();
  c.fillRect(-1.75, -6.86, 0.7, 0.17);
  c.fillStyle = '#FFE2A0'; c.fillRect(-1.68, -6.7, 0.56, 0.07);
  const g = c.createLinearGradient(0, -6.6, 0, 0); g.addColorStop(0, 'rgba(255,214,140,0.34)'); g.addColorStop(1, 'rgba(255,214,140,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(-1.68, -6.6); c.lineTo(-1.12, -6.6); c.lineTo(-0.1, 0); c.lineTo(-2.7, 0); c.fill();
  c.restore();
}
export function tree(c, x, y, s, h = 12, fill = '#0A0D1C', a = 1) {
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale((s * h) / 12, (s * h) / 12); c.fillStyle = fill;
  c.fillRect(-0.3, -4.5, 0.6, 4.5);
  for (const [dx, dy, r] of [[0, -8.4, 3.4], [-2.4, -6.6, 2.5], [2.5, -6.9, 2.6], [-1.3, -9.9, 2.2], [1.5, -10, 2], [0, -5.6, 2.2]]) { c.beginPath(); c.arc(dx, dy, r, 0, 7); c.fill(); }
  c.restore();
}
/** Lit windows inside a tower silhouette. */
export function windows(c, path, x, y, s, { w, h, seed = 1, dx = 6, dy = 9, color = '#FFD98A', density = 0.45, alpha = 1 }) {
  const px = dx * s;
  if (alpha <= 0 || px < 2.2) return;
  const r = rng(seed);
  c.save(); c.translate(x, y); c.scale(s, s); c.clip(path); c.fillStyle = rgba(color, 0.8 * alpha * clamp((px - 2.2) / 2.5));
  for (let yy = dy; yy < h; yy += dy) for (let xx = -w; xx < w; xx += dx) if (r() < density) c.fillRect(xx + dx * 0.24, -yy, dx * 0.5, dy * 0.5);
  c.restore();
}
export function airliner(c, x, y, s, fill = C.white) { // side view, 1 unit long, nose right
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = fill;
  c.beginPath(); c.moveTo(0.5, 0.01); c.bezierCurveTo(0.46, -0.05, 0.38, -0.062, 0.3, -0.062); c.lineTo(-0.34, -0.055); c.lineTo(-0.45, -0.19); c.lineTo(-0.505, -0.19); c.lineTo(-0.46, -0.035); c.bezierCurveTo(-0.4, 0.03, -0.2, 0.05, 0.3, 0.05); c.bezierCurveTo(0.42, 0.05, 0.5, 0.04, 0.5, 0.01); c.fill();
  c.beginPath(); c.moveTo(0.12, 0.015); c.lineTo(-0.12, 0.16); c.lineTo(-0.18, 0.16); c.lineTo(-0.06, 0.015); c.fill();
  c.restore();
}
export function station(c, x, y, s, a = 1) { // the ISS, 1 unit wide
  if (a <= 0) return;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(-0.12); c.scale(s, s);
  c.fillStyle = '#C9D2E4'; c.fillRect(-0.5, -0.012, 1, 0.024);
  for (const sx of [-0.45, -0.31, 0.2, 0.34]) for (const sy of [-0.235, 0.03]) {
    const g = c.createLinearGradient(sx, 0, sx + 0.1, 0); g.addColorStop(0, '#E8A93A'); g.addColorStop(1, '#A9641A');
    c.fillStyle = g; c.fillRect(sx, sy, 0.1, 0.205);
    c.fillStyle = 'rgba(40,20,0,0.5)'; c.fillRect(sx + 0.046, sy, 0.008, 0.205);
  }
  c.fillStyle = '#EEF2FA'; c.beginPath(); c.roundRect(-0.04, -0.17, 0.08, 0.34, 0.03); c.fill(); c.beginPath(); c.roundRect(-0.13, -0.045, 0.26, 0.075, 0.03); c.fill();
  c.fillStyle = '#97A4BC'; c.fillRect(-0.04, 0.0, 0.08, 0.02); c.fillRect(-0.04, 0.09, 0.08, 0.02);
  c.restore();
}

// "Are You Sleeping?" (Frère Jacques, about 1780, public domain). Inch knocks on the nose of a huge sleeping bear, the morning bells wake him,
// and in the second verse the bear knocks on the window of tiny Inch, who is fast asleep in his little house.
// Linocut look: one almost black shape on cream paper, a scratched night sky, a grid of windows, warm amber lamps.
// Every move is on a note (engine/lib/song.mjs). The silly ideas are ours.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import * as L from '../../engine/lib/looks.mjs';
import { film } from '../../engine/lib/shots.mjs';
import { score } from '../../engine/lib/song.mjs';
const { W, H, lerp, inv, smooth, ease, mix, rng } = K;
const C = L.colours('linocut'), G = 1330, INK = C.ink, SLATE = C.slate, CREAM = C.cream, AMBER = C.amber, ZINC = C.zinc, ASH = C.ash;

const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); };
const line = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const frac = (x) => x - Math.floor(x);
/** A camera that never shows beyond the picture: zoom, and the world point in the middle. */
const cam = (z, x, y) => [z, Math.min(W - 540 / z, Math.max(540 / z, x)), Math.min(H - 1020 / z, Math.max(900 / z, y))];

// ---------- the bear, Brother John: one huge black shape with a tiny kind face ----------
const CAP = L.sprite(380, 330, (c) => { // a floppy amber nightcap, its band at the bottom
  c.fillStyle = AMBER; c.beginPath(); c.moveTo(20, 270); c.bezierCurveTo(40, 100, 160, 30, 250, 60); c.bezierCurveTo(300, 80, 330, 150, 350, 210); c.quadraticCurveTo(300, 150, 250, 150); c.bezierCurveTo(230, 220, 280, 260, 360, 270); c.closePath(); c.fill();
  L.scratches(c, (d) => { d.moveTo(20, 270); d.bezierCurveTo(40, 100, 160, 30, 250, 60); d.lineTo(300, 250); d.closePath(); }, [20, 40, 330, 240], INK, { angle: 70, n: 22, width: 4, alpha: 0.5, seed: 3 });
  c.fillStyle = CREAM; c.beginPath(); c.roundRect(10, 236, 350, 60, 30); c.fill(); oval(c, 355, 215, 38, 38, CREAM);
});
const Z = (c, x, y, s, a, col = CREAM) => { c.save(); c.globalAlpha *= a; c.font = `${s}px A900`; c.textAlign = 'center'; c.fillStyle = col; c.fillText('Z', x, y); c.restore(); };
/** The bear's face from the front, middle of the head at 0, 0 (about 560 wide). open: eyes 0..1; sing: mouth. */
function bearFace(c, x, y, s, { open = 0, sing = 0, look = [0, 0], cap = true, t = 0, tilt = 0 } = {}) {
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
  for (const k of [-1, 1]) { oval(c, k * 215, -190, 88, 88, INK); oval(c, k * 215, -186, 46, 46, SLATE); }
  oval(c, 0, 0, 290, 250, INK);
  L.scratches(c, (d) => d.ellipse(0, 0, 290, 250, 0, 0, 7), [-290, -250, 580, 160], ASH, { angle: 0, n: 26, width: 4, alpha: 0.55, seed: 5 });
  oval(c, 0, 90, 150, 112, CREAM); // the muzzle
  poly(c, [[-42, 40], [42, 40], [0, 84]], INK); oval(c, 0, 52, 46, 26, INK); oval(c, -12, 44, 12, 6, ASH);
  if (sing > 0.05) { oval(c, 0, 128 + 14 * sing, 40, 10 + 40 * sing, INK); oval(c, 0, 128 + 14 * sing + 26 * sing, 24, 10 * sing, C.amber); } else { line(c, [[-50, 118], [0, 140], [50, 118]], 7, INK); line(c, [[0, 84], [0, 124]], 6, INK); }
  for (const k of [-1, 1]) {
    const ex = k * 112, ey = -50;
    if (open > 0.15) { oval(c, ex, ey, 40, 44 * open, CREAM); oval(c, ex + look[0] * 12, ey + look[1] * 10, 19, 22 * open, INK); oval(c, ex + look[0] * 12 - 6, ey + look[1] * 10 - 7, 6, 7, CREAM); }
    else { line(c, [[ex - 40, ey - 6], [ex, ey + 14], [ex + 40, ey - 6]], 9, CREAM); for (const a of [-0.6, 0, 0.6]) line(c, [[ex + a * 34, ey + 12], [ex + a * 46, ey + 30]], 4, CREAM); }
    line(c, [[ex - 50, ey - 66], [ex, ey - 82 + (open > 0.15 ? -10 : 6)], [ex + 50, ey - 66]], 8, CREAM);
  }
  oval(c, -190, 70, 34, 20, '#D9593F'); oval(c, 190, 70, 34, 20, '#D9593F');
  if (cap) { c.save(); c.translate(-20, -238); c.rotate(-0.12); c.drawImage(CAP, -170, -250, 380, 330); c.restore(); }
  c.restore();
}
/** The whole bear asleep, seen from the side, head to the left. x, y: the ground under the middle of the body. About 870 wide at s = 1. */
function bearLying(c, x, y, s, t, { breath = 0, open = 0, sing = 0, flip = 1 } = {}) {
  c.save(); c.translate(x, y); c.scale(s * flip, s);
  const b = 1 + 0.025 * breath;
  L.longShadow(c, 40, 0, 600, 300, SLATE, 0.0);
  c.fillStyle = ZINC; c.beginPath(); c.ellipse(-20, 2, 520, 34, 0, 0, 7); c.fill(); // the print of the bear in the snow
  c.save(); c.translate(0, 0); c.scale(1, b);
  oval(c, 60, -190, 440, 200, INK); oval(c, 380, -120, 120, 110, INK); // back and rump
  L.scratches(c, (d) => d.ellipse(60, -190, 440, 200, 0, 0, 7), [-380, -380, 840, 200], ASH, { angle: -2, n: 40, width: 4, alpha: 0.6, seed: 4 });
  c.restore();
  oval(c, 300, -48, 64, 30, INK); // a hind paw
  oval(c, -300, -46, 120, 52, INK); oval(c, -460, -40, 60, 40, INK); // a front paw under the chin
  for (const k of [-1, 0, 1]) line(c, [[-490 + k * 16, -36], [-500 + k * 18, -16]], 5, CREAM);
  // the head rests on the paws, seen from the front and tipped
  bearFace(c, -330, -150, 0.78, { open, sing, cap: true, tilt: -0.1 + 0.02 * breath, look: [0.6, 0.5] });
  c.restore();
}
/** The bear standing up, facing us. x, y: the ground under his feet. About 520 wide at s = 1. */
function bearStanding(c, x, y, s, t, { arms = [0, 0], sing = 0, open = 1, hop = 0, look = [0, 0], cap = true } = {}) {
  c.save(); c.translate(x, y - hop); c.scale(s, s);
  for (const k of [-1, 1]) oval(c, k * 130, -30, 100, 44, INK);
  for (const k of [-1, 1]) for (const a of [-0.5, 0, 0.5]) line(c, [[k * 130 + a * 50, -28], [k * 130 + a * 54, -6]], 5, CREAM);
  oval(c, 0, -330, 260, 330, INK); oval(c, 0, -290, 150, 200, SLATE);
  L.scratches(c, (d) => d.ellipse(0, -290, 150, 200, 0, 0, 7), [-150, -490, 300, 400], CREAM, { angle: 88, n: 36, width: 4, alpha: 0.5, seed: 6 });
  for (const [i, k] of [-1, 1].entries()) { const a = arms[i], sx = k * 215, sy = -500, L1 = 190; const mx = sx + k * L1 * Math.sin(a * 0.5 + 0.5) , my = sy + L1 * Math.cos(a * 0.5 + 0.5); const hx = mx + k * L1 * Math.sin(a + 0.5), hy = my + L1 * Math.cos(a + 0.5); line(c, [[sx, sy], [mx, my], [hx, hy]], 120, INK); oval(c, hx, hy, 72, 66, INK); for (const q of [-0.5, 0, 0.5]) line(c, [[hx + q * 40, hy - 8], [hx + q * 46, hy - 40 + Math.abs(q) * 16]], 5, CREAM); }
  bearFace(c, 0, -690, 0.9, { open, sing, look, cap, t, tilt: 0.05 * Math.sin(t * 3) });
  c.restore();
}

// ---------- the world ----------
const sky = (c, col1, col2, col3, y0 = G) => { c.fillStyle = col1; c.fillRect(0, 0, W, y0); c.fillStyle = col2; c.fillRect(0, y0 * 0.55, W, y0 * 0.3); c.fillStyle = col3; c.fillRect(0, y0 * 0.83, W, y0 * 0.17 + 2); };
const snow = (c, y = G, seed = 2) => {
  const r = rng(seed); c.fillStyle = CREAM; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += 40) c.lineTo(x, y - 14 * Math.sin(x * 0.012 + seed) - r() * 6); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.fillStyle = SLATE; c.globalAlpha = 0.5; for (let i = 0; i < 60; i++) { const x = r() * W, yy = y + 40 + r() * (H - y), w = 24 + r() * 90; c.lineWidth = 5 + r() * 5; c.strokeStyle = SLATE; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy + (r() - 0.5) * 6); c.stroke(); } c.globalAlpha = 1;
};
const pine = (c, x, y, h, col = INK) => { for (let i = 0; i < 4; i++) { const w = h * (0.34 - i * 0.05), top = y - h + i * h * 0.2; poly(c, [[x - w, top + h * 0.3], [x, top], [x + w, top + h * 0.3]], col); } c.fillStyle = col; c.fillRect(x - h * 0.03, y - h * 0.12, h * 0.06, h * 0.12); poly(c, [[x - h * 0.13, y - h * 0.64], [x, y - h * 0.8], [x + h * 0.13, y - h * 0.64]], CREAM); };
const stars = (c, seed = 1, n = 60, y1 = 900) => { const r = rng(seed); c.fillStyle = CREAM; for (let i = 0; i < n; i++) { const s = 3 + r() * 6; c.globalAlpha = 0.5 + r() * 0.5; c.fillRect(r() * W, r() * y1, s, s); } c.globalAlpha = 1; L.scratches(c, null, [0, 0, W, y1], CREAM, { angle: 2, n: 120, alpha: 0.22, seed }); };
const moon = (c, x, y, r) => { oval(c, x, y, r, r, CREAM); oval(c, x + r * 0.4, y - r * 0.2, r * 0.82, r * 0.86, SLATE); };
const hills = (c, y, col, seed) => { const r = rng(seed); c.fillStyle = col; c.beginPath(); c.moveTo(-10, y + 200); for (let x = -10; x <= W + 10; x += 30) c.lineTo(x, y - 90 * Math.sin(x * 0.004 + seed) - 50 * Math.sin(x * 0.011 + seed * 2)); c.lineTo(W + 10, y + 200); c.fill(); void r; };

/** A little house with a grid of windows: x, y the ground in front of its door. Inch's. */
const HOUSE = { w: 560, h: 520 };
function house(c, x, y, { lit = 0.6, night = true, door = 0 } = {}) {
  const { w, h } = HOUSE; c.save(); c.translate(x, y);
  poly(c, [[-w / 2 - 50, -h + 70], [0, -h - 150], [w / 2 + 50, -h + 70]], INK); poly(c, [[-w / 2 - 50, -h + 70], [0, -h - 150], [w / 2 + 50, -h + 70], [w / 2 + 20, -h + 40], [0, -h - 100], [-w / 2 - 20, -h + 40]], CREAM);
  poly(c, [[-w / 2 - 50, -h + 70], [0, -h - 150], [w / 2 + 50, -h + 70], [w / 2 + 20, -h + 90], [0, -h - 106], [-w / 2 - 20, -h + 90]], INK);
  c.fillStyle = INK; c.fillRect(-w / 2, -h + 60, w, h - 60); L.scratches(c, (d) => d.rect(-w / 2, -h + 60, w, h - 60), [-w / 2, -h + 60, w, h - 60], ASH, { angle: 90, n: 40, width: 4, alpha: 0.5, seed: 9 });
  c.fillStyle = INK; c.fillRect(110, -h - 190, 60, 150); c.fillStyle = CREAM; c.fillRect(100, -h - 200, 80, 22); // chimney with snow
  for (const [i, [wx, wy]] of [[-170, -330], [170, -330]].entries()) { c.fillStyle = mix(AMBER, CREAM, 0.12); if (night) { c.fillStyle = lit > i * 0.5 ? AMBER : ASH; } c.fillRect(wx - 70, wy - 70, 140, 140); c.fillStyle = INK; c.fillRect(wx - 6, wy - 70, 12, 140); c.fillRect(wx - 70, wy - 6, 140, 12); }
  c.fillStyle = SLATE; c.beginPath(); c.roundRect(-64, -240, 128, 240, [64, 64, 0, 0]); c.fill();
  if (door > 0) { c.fillStyle = AMBER; c.beginPath(); c.roundRect(-64, -240, 128, 240, [64, 64, 0, 0]); c.fill(); c.save(); c.translate(-64, 0); c.scale(1 - 0.85 * door, 1); c.fillStyle = SLATE; c.beginPath(); c.roundRect(0, -240, 128, 240, [64, 64, 0, 0]); c.fill(); c.restore(); }
  oval(c, 36, -116, 9, 9, AMBER); c.fillStyle = CREAM; c.fillRect(-w / 2 - 20, -20, w + 40, 24);
  c.restore();
}
/** A frame with three bells: x, y the ground. They swing from the beam; hit(i) in 0..1 says how they were struck a moment ago. */
function belfry(c, x, y, s, t, swing) {
  c.save(); c.translate(x, y); c.scale(s, s);
  for (const k of [-1, 1]) poly(c, [[k * 300 - 26, 0], [k * 300 + 26, 0], [k * 300 + 26, -620], [k * 300 - 26, -620]], INK);
  poly(c, [[-340, -640], [340, -640], [340, -590], [-340, -590]], INK); poly(c, [[-340, -640], [0, -780], [340, -640], [300, -640], [0, -740], [-300, -640]], INK);
  c.fillStyle = CREAM; c.fillRect(-350, -660, 700, 20);
  [[-170, 0.85], [0, 1.15], [170, 0.85]].forEach(([bx, sz], i) => {
    const a = swing(i); c.save(); c.translate(bx, -590); c.rotate(a); line(c, [[0, 0], [0, 30]], 8, INK);
    c.fillStyle = AMBER; c.beginPath(); c.moveTo(-30 * sz, 70 * sz); c.bezierCurveTo(-36 * sz, 20 * sz, -40 * sz, 10 * sz, -40 * sz, -10 * sz); c.lineTo(40 * sz, -10 * sz); c.bezierCurveTo(40 * sz, 10 * sz, 36 * sz, 20 * sz, 30 * sz, 70 * sz); c.closePath();
    c.save(); c.translate(0, 70); c.scale(sz, sz); c.beginPath(); c.moveTo(-100, 120); c.bezierCurveTo(-96, 60, -76, 20, -64, -20); c.quadraticCurveTo(-60, -90, 0, -92); c.quadraticCurveTo(60, -90, 64, -20); c.bezierCurveTo(76, 20, 96, 60, 100, 120); c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(-86, 96); c.quadraticCurveTo(0, 80, 86, 96); c.stroke(); c.fillStyle = CREAM; c.beginPath(); c.ellipse(-28, 10, 9, 40, 0.15, 0, 7); c.fill(); oval(c, Math.sin(a * 2) * 24, 130, 22, 22, INK); c.restore();
    c.restore();
  });
  c.restore();
}

export default async function ({ timing }) {
  const S = score(timing), T = timing.duration, LN = Array.from({ length: 8 }, (_, i) => S.line(i));
  const at = (l, i) => LN[l].notes[i].t, sing = (t) => S.open(t);
  const blink = (t, o = 0) => { const p = (t + o) % 3.1; return p > 2.92 ? Math.sin(((p - 2.92) / 0.18) * Math.PI) : 0; };
  const pop = (t, t0, d = 0.3) => ease.outBack(inv(t0 - 0.05, t0 + d, t));
  const kick = (t, t0, len = 0.5) => (t < t0 ? 0 : Math.exp(-(t - t0) * 9) * Math.min(1, (t - t0) / 0.02) * (t - t0 < len ? 1 : 0));

  // backgrounds, each painted once
  const night = L.sprite(W, H, (c) => { sky(c, INK, SLATE, SLATE); c.fillStyle = INK; c.fillRect(0, 0, W, 560); stars(c, 3, 70, 1000); moon(c, 850, 330, 105); hills(c, 1180, ASH, 3); hills(c, 1230, SLATE, 5); for (const [x, y, h] of [[90, 1270, 520], [980, 1250, 440], [260, 1240, 330], [830, 1240, 300]]) pine(c, x, y, h); snow(c); });
  const dawn = L.sprite(W, H, (c) => { sky(c, SLATE, ZINC, AMBER); oval(c, 540, 1130, 250, 250, CREAM); hills(c, 1200, ASH, 4); hills(c, 1250, INK, 7); for (const [x, y, h] of [[70, 1280, 480], [1010, 1260, 560], [230, 1250, 300]]) pine(c, x, y, h); snow(c, G, 6); });
  const nightHouse = L.sprite(W, H, (c) => { sky(c, INK, SLATE, SLATE); c.fillStyle = INK; c.fillRect(0, 0, W, 560); stars(c, 8, 70, 1000); moon(c, 180, 300, 95); hills(c, 1190, ASH, 8); for (const [x, y, h] of [[990, 1270, 620], [80, 1250, 460], [880, 1240, 360]]) pine(c, x, y, h); snow(c, G, 9); });
  const dawnHouse = L.sprite(W, H, (c) => { sky(c, SLATE, ZINC, AMBER); oval(c, 220, 1150, 190, 190, CREAM); hills(c, 1190, ASH, 2); hills(c, 1245, INK, 6); for (const [x, y, h] of [[990, 1270, 560], [70, 1250, 420], [880, 1240, 330]]) pine(c, x, y, h); snow(c, G, 12); });
  const flakes = Array.from({ length: 50 }, () => { const r = Math.random; return { x: r() * W, y: r(), s: 4 + r() * 8, v: 0.6 + r(), p: r() * 6 }; });
  const fall = (c, t, col = CREAM) => { for (const f of flakes) { const y = frac(f.y + (t / 14) * f.v) * (H + 60) - 30; oval(c, f.x + Math.sin(t * 1.3 + f.p) * 22, y, f.s, f.s, col); } };
  const glowNote = (c, x, y, r, a) => { if (a > 0.02) { c.save(); c.globalAlpha = a * 0.55; oval(c, x, y, r, r, AMBER); c.restore(); } };
  const rays = (c, t, cy = 1130) => { c.save(); c.globalAlpha = 0.16; for (let i = 0; i < 10; i++) { const a = -3.14 + (i / 9) * 3.14 + 0.03 * S.beat(t); c.fillStyle = CREAM; c.beginPath(); c.moveTo(540, cy); c.arc(540, cy, 1900, a - 0.06, a + 0.06); c.fill(); } c.restore(); };
  const bellSwing = (t, list) => (i) => { let a = 0; for (const [k, t0] of list) if (k === i && t >= t0 && t < t0 + 1.6) a += 0.42 * Math.exp(-(t - t0) * 2.2) * Math.cos((t - t0) * 9); return a; };

  // 1. Inch knocks on the sleeping bear's nose: one knock on every note
  function knock(c, t) {
    c.drawImage(night, 0, 0); fall(c, t);
    const n = LN[0].notes, i = S.note(t).i, hitT = i >= 0 && i < n.length + 0 && S.notes[i].line === 0 ? S.notes[i].t : -9, h = kick(t, hitT);
    bearLying(c, 650, G + 40, 0.92, t, { breath: Math.sin(t * 2.4), open: 0 });
    for (let k = 0; k < 3; k++) { const z = (t * 0.55 + k / 3) % 1; Z(c, 340 + z * 60 + k * 16, 1010 - z * 330, 70 + z * 70, Math.sin(z * Math.PI) * 0.95); }
    const lean = 0.16 + 0.16 * h;
    drawInch(c, { x: 140 + 10 * h, y: G + 70, size: 230, t, sing: sing(t), mood: 'happy', look: [0.9, 0.2], arms: [0.3, -1.9 + 0.5 * h], lean, squash: 1 - 0.07 * h, blink: blink(t) });
    if (h > 0.05) { c.save(); c.globalAlpha = h; c.strokeStyle = CREAM; c.lineWidth = 7; c.lineCap = 'round'; for (const a of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(296 + Math.cos(a) * 40, 1212 + Math.sin(a) * 40 - 20); c.lineTo(296 + Math.cos(a) * 82, 1212 + Math.sin(a) * 82 - 20); c.stroke(); } c.restore(); }
  }
  // 2. Brother John snores, a big Z on every word
  function snore(c, t) {
    c.drawImage(night, 0, 0); fall(c, t);
    const sw = S.sway(t), br = Math.sin(t * 2.4);
    c.save(); c.translate(0, 0); bearFace(c, 520, 1020 + 10 * br, 1.55, { open: 0, tilt: 0.04 * sw, t }); c.restore();
    const ns = LN[1].notes;
    ns.forEach((q, i) => { const k = inv(q.t - 0.05, q.t + 0.4, t), z = (t - q.t); if (k <= 0) return; Z(c, 830 + (i % 3) * 64 + 30 * Math.sin(z * 2), 600 - z * 90 - (i % 3) * 70, 110 + 24 * (i % 3), Math.min(1, k) * Math.max(0, 1 - z / 1.8)); });
    drawInch(c, { x: 150, y: 1415, size: 330, t, sing: sing(t), mood: 'puzzled', look: [0.9, -0.4], arms: [0.6 + 0.3 * S.sway(t), -2.3 + 0.3 * S.sway(t * 2)], lean: 0.08 * sw, blink: blink(t, 1) });
  }
  // 3. morning bells: the sun comes up, Inch rings them, the bear opens his eyes
  function bells(c, t) {
    const n = LN[2].notes, list = n.map((q, i) => [i % 3, q.t]);
    c.drawImage(dawn, 0, 0); const rise = ease.out(inv(LN[2].t - 0.2, LN[2].t + 2.5, t)); c.save(); c.beginPath(); c.rect(0, 0, W, G); c.clip(); c.translate(0, (1 - rise) * 180); rays(c, t, 1130); c.restore();
    belfry(c, 780, G + 30, 1.0, t, bellSwing(t, list));
    n.forEach((q, i) => glowNote(c, 780 + ((i % 3) - 1) * 170, 640, 150, Math.exp(-(t - q.t) * 6) * (t >= q.t ? 1 : 0)));
    const wake = smooth(at(2, 4) - 0.05, at(2, 4) + 0.3, t);
    bearLying(c, 400, G + 70, 0.62, t, { breath: Math.sin(t * 2.4), open: wake, flip: 1 });
    const pull = kick(t, S.notes[Math.max(0, S.note(t).i)].t, 0.4) * (S.note(t).line === 2 ? 1 : 0);
    line(c, [[700 + 6 * pull, 940], [700, G - 120]], 7, INK);
    drawInch(c, { x: 640, y: G + 80, size: 260, t, sing: sing(t), mood: 'happy', look: [0.8, -0.4], arms: [0.4, -2.6 + 1.4 * pull], squash: 1 - 0.05 * pull, lean: -0.05, blink: blink(t) });
  }
  // 4. ding, ding, dong: the bear stands and stretches, a bell for each
  function stretch(c, t) {
    const n = LN[3].notes, list = n.map((q, i) => [i % 3, q.t]);
    c.drawImage(dawn, 0, 0); const sw = S.sway(t), up = smooth(LN[3].t - 0.1, LN[3].t + 0.5, t);
    belfry(c, 880, G + 200, 0.62, t, bellSwing(t, list));
    const h = S.note(t).line === 3 ? kick(t, S.notes[S.note(t).i].t, 0.6) : 0, oh = S.note(t).line === 3 ? S.note(t).i % 3 : 0;
    const rise = (1 - up);
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    bearStanding(c, 430, G + 190 + rise * 460, 1.08, t, { arms: [0.3 + 2.2 * up * (0.75 + 0.25 * sw), 0.3 + 2.2 * up * (0.75 - 0.25 * sw)], sing: sing(t), open: 1, hop: 30 * h, look: [0.5, -0.2] });
    c.restore();
    for (let k = 0; k < 10; k++) { const z = frac(t * 0.6 + k * 0.1), r = rng(k + 3); c.globalAlpha = 1 - z; oval(c, 300 + r() * 300, 200 + z * 900 + r() * 300, 8 + r() * 10, 8 + r() * 10, CREAM); } c.globalAlpha = 1;
    drawInch(c, { x: 850, y: G + 90 - 50 * h * 0, size: 270, t, sing: sing(t), mood: 'happy', look: [-0.8, 0], arms: [1.9 + 0.5 * sw, -1.9 - 0.5 * sw], lean: 0.08 * sw, squash: 1 - 0.08 * h, blink: blink(t) });
    void oh;
  }
  // 5. verse two: the bear knocks on Inch's door
  function door(c, t) {
    c.drawImage(nightHouse, 0, 0); fall(c, t);
    const i = S.note(t).i, h = S.note(t).line === 4 ? kick(t, S.notes[i].t, 0.5) : 0;
    house(c, 400, G + 40, { lit: 0.4 + 0.6 * h });
    bearFace(c, 930, 1120, 1.08, { open: 1, sing: sing(t), look: [-0.9, 0.2], cap: true, t, tilt: -0.05 - 0.04 * S.sway(t) });
    c.save(); line(c, [[1010, 1370], [760 - 60 * h, 1215], [470 - 16 * h, 1190 + 6 * h]], 104, INK); oval(c, 466 - 16 * h, 1190 + 6 * h, 62, 56, INK); for (const a of [-0.4, 0, 0.4]) line(c, [[450 - 16 * h, 1190 + a * 34 + 6 * h], [420 - 16 * h, 1190 + a * 36 + 6 * h]], 5, CREAM); c.restore();
    if (h > 0.05) { c.save(); c.globalAlpha = h; c.strokeStyle = CREAM; c.lineWidth = 7; c.lineCap = 'round'; for (const a of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(400 + Math.cos(a + 3.14) * 70, 1160 + Math.sin(a + 3.14) * 60); c.lineTo(400 + Math.cos(a + 3.14) * 108, 1160 + Math.sin(a + 3.14) * 100); c.stroke(); } c.restore(); }
  }
  // 6. inside: Inch sleeps, the bear looks in at the window
  function window_(c, t) {
    c.fillStyle = INK; c.fillRect(0, 0, W, H); L.scratches(c, null, [0, 0, W, H], ASH, { angle: 90, n: 150, alpha: 0.3, seed: 2 });
    const R = [90, 300, 900, 760];
    c.fillStyle = SLATE; c.fillRect(...R); stars(c, 5, 20, 1); // the night behind the glass
    c.save(); c.beginPath(); c.rect(...R); c.clip(); c.fillStyle = INK; c.fillRect(...R); c.fillStyle = SLATE; c.fillRect(R[0], R[1], R[2], 300);
    bearFace(c, 540, 760, 1.55, { open: 1, sing: sing(t), look: [0, 0.9], cap: true, t, tilt: 0.05 * S.sway(t) });
    fall(c, t); c.restore();
    c.strokeStyle = CREAM; c.lineWidth = 26; c.strokeRect(R[0] - 13, R[1] - 13, R[2] + 26, R[3] + 26); c.fillStyle = CREAM; c.fillRect(R[0] + R[2] / 2 - 10, R[1], 20, R[3]); c.fillRect(R[0], R[1] + R[3] / 2 - 10, R[2], 20); c.fillRect(R[0] - 50, R[1] + R[3] + 6, R[2] + 100, 36);
    // the bed under the window
    c.fillStyle = AMBER; c.beginPath(); c.roundRect(60, 1150, 960, 320, 40); c.fill(); L.scratches(c, (d) => d.roundRect(60, 1290, 960, 320, 40), [60, 1150, 960, 320], INK, { angle: 90, n: 36, width: 6, alpha: 0.5, seed: 4 });
    const br = Math.sin(t * 2.4);
    drawInch(c, { x: 330, y: 1400 + 3 * br, size: 380, t, mood: 'sleepy', blink: 0.95, look: [0, 0.5], arms: [0.3, -0.3], lean: 0.12 + 0.02 * br });
    c.fillStyle = CREAM; c.beginPath(); c.roundRect(120, 1280, 780, 240, 30); c.fill(); for (let i = 0; i < 6; i++) oval(c, 190 + i * 125, 1380 + (i % 2) * 50, 20, 20, SLATE);
    LN[5].notes.forEach((q, i) => { const k = inv(q.t - 0.05, q.t + 0.4, t), z = t - q.t; if (k <= 0) return; Z(c, 330 + i * 70 + 24 * Math.sin(z * 2), 1130 - z * 70 - i * 20, 70 + 16 * (i % 3), Math.min(1, k) * Math.max(0, 1 - z / 1.8)); });
  }
  // 7. morning bells again: Inch wakes and rings them from his front door
  function wakeUp(c, t) {
    const n = LN[6].notes, list = n.map((q, i) => [i % 3, q.t]);
    c.drawImage(dawnHouse, 0, 0); c.save(); c.beginPath(); c.rect(0, 0, W, G); c.clip(); rays(c, t, 1150); c.restore();
    const up = ease.out(inv(LN[6].t - 0.1, LN[6].t + 0.8, t));
    house(c, 380, G + 40, { lit: 1, night: false, door: up });
    belfry(c, 880, G + 60, 0.8, t, bellSwing(t, list));
    n.forEach((q, i) => glowNote(c, 880 + ((i % 3) - 1) * 136, 770, 120, Math.exp(-(t - q.t) * 6) * (t >= q.t ? 1 : 0)));
    const jump = 150 * Math.abs(Math.sin(Math.PI * Math.min(1, inv(LN[6].t + 0.3, LN[6].t + 1.1, t)))) * (t < LN[6].t + 1.1 ? 1 : 0), pull = S.note(t).line === 6 ? kick(t, S.notes[S.note(t).i].t, 0.4) : 0;
    bearFace(c, 960, 1290, 0.75, { open: 1, sing: sing(t), look: [-0.9, 0.2], t, tilt: -0.05 * S.sway(t) });
    drawInch(c, { x: lerp(380, 690, ease.inOut(inv(LN[6].t + 0.5, LN[6].t + 1.5, t))), y: G + 60 - jump, size: 260, t, sing: sing(t), mood: 'amazed', look: [0.8, -0.4], arms: [2.2 - 1.2 * pull, -2.4 + 0.4 * S.sway(t)], squash: 1 - 0.08 * pull, lean: 0.06 * S.sway(t), blink: blink(t) });
  }
  // 8. ding, ding, dong, and back to bed: the same picture as the first one
  function bedtime(c, t) {
    c.drawImage(night, 0, 0); fall(c, t);
    const n = LN[7].notes, i = S.note(t).i, h = S.note(t).line === 7 ? kick(t, S.notes[i].t, 0.6) : 0, lie = smooth(LN[7].t + 1.6, LN[7].t + 3.2, t);
    bearLying(c, 650, G + 40, 0.92, t, { breath: Math.sin(t * 2.4), open: 1 - lie, sing: sing(t) * (1 - lie) });
    n.forEach((q, k) => { const z = 1 - inv(q.t, q.t + 0.6, t); if (t > q.t && t < q.t + 0.6) { c.save(); c.globalAlpha = z; c.strokeStyle = AMBER; c.lineWidth = 10; c.lineCap = 'round'; const sx = 130 + k * 160, sy = 300 + (k % 2) * 220; for (const a of [0, 1.57]) { c.beginPath(); c.moveTo(sx - Math.cos(a) * 46, sy - Math.sin(a) * 46); c.lineTo(sx + Math.cos(a) * 46, sy + Math.sin(a) * 46); c.stroke(); } c.restore(); } });
    for (let k = 0; k < 3; k++) { const z = (t * 0.55 + k / 3) % 1; Z(c, 340 + z * 60 + k * 16, 1010 - z * 330, 70 + z * 70, Math.sin(z * Math.PI) * 0.95 * lie); }
    const dance = 1 - lie;
    drawInch(c, { x: lerp(180, 440, smooth(0, 1, lie)) + 30 * dance * S.sway(t), y: lerp(G + 70, 1080, lie) - 40 * S.bounce(t) * dance, size: 230, t, sing: sing(t) * (1 - lie), mood: lie > 0.6 ? 'sleepy' : 'happy', blink: lie > 0.8 ? 0.95 : blink(t), look: [0.6, 0.2], arms: dance > 0.5 ? [2.2 + 0.4 * S.sway(t), -2.2 + 0.4 * S.sway(t)] : [0.3, -0.3], lean: lerp(0.1 * S.sway(t), -1.05, lie) });
  }

  const cut = (i) => LN[i].t - 0.08;
  const { draw, shots } = film(T, [
    { t: 0, size: 'medium', cam: [cam(1.05, 540, 960), cam(1.25, 460, 1040)], draw: knock },
    { t: cut(1), size: 'close', cam: [cam(1, 540, 900), cam(1.06, 540, 940)], draw: snore },
    { t: cut(2), size: 'wide', cam: [cam(1.02, 540, 960), cam(1.0, 540, 940)], draw: bells },
    { t: cut(3), size: 'medium', into: 'push', cam: [cam(1, 540, 900), cam(1.1, 520, 960)], draw: stretch },
    { t: cut(4), size: 'wide', cam: [cam(1.02, 620, 1000), cam(1.0, 600, 960)], draw: door },
    { t: cut(5), size: 'close', cam: [cam(1, 540, 960), cam(1.08, 540, 1040)], draw: window_ },
    { t: cut(6), size: 'medium', cam: [cam(1.06, 540, 1000), cam(1.22, 520, 1080)], draw: wakeUp },
    { t: cut(7), size: 'wide', cam: [cam(1.2, 460, 1040), cam(1.02, 540, 960)], draw: bedtime },
  ]);
  const cues = [
    ...LN[0].notes.map((n) => ({ t: n.t, type: 'pop', pitch: 0.7, gain: 0.4 })),
    ...LN[4].notes.map((n) => ({ t: n.t, type: 'pop', pitch: 0.6, gain: 0.4 })),
    ...[1, 5].flatMap((l) => LN[l].notes.map((n, i) => ({ t: n.t, type: 'bubbles', d: 0.5, n: 4, gain: 0.2 + i * 0 }))),
    ...[2, 3, 6, 7].flatMap((l) => LN[l].notes.map((n, i) => ({ t: n.t, type: 'chime', note: 79 + (i % 3) * 5 - (i % 3 === 2 ? 12 : 0), d: 1.0, gain: 0.3 }))),
    { t: LN[2].t, type: 'whoosh', d: 1.2, gain: 0.25 }, { t: LN[6].t, type: 'whoosh', d: 1.2, gain: 0.25 },
  ];
  return { draw, shots, cues, shutter: () => 1 };
}

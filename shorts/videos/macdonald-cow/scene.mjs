// Old MacDonald's cow turns up everywhere: behind the hay, in the tree, in the bath, in bed and in the chimney. Inch is the farmer.
// A picture-book farm in the cutaway look; five chicks jump out of their eggs on E, I, E, I, O. Everything moves on the notes (engine/lib/song.mjs).
// Tune and first words: in print 1917, in the public domain. The silly places are ours.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import * as L from '../../engine/lib/looks.mjs';
import { film } from '../../engine/lib/shots.mjs';
import { score } from '../../engine/lib/song.mjs';
const { W, H, lerp, inv, smooth, ease, mix, rng } = K;
const C = L.colours('cutaway'), G = 1330, WHITE = '#FFF8E4', PINK = '#E9A79A', LEAF = '#5E7F5A', SKY = '#A9C4BE', WOOD = '#8A5A3A';

const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); };
const line = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
/** A shape in matt paint: flat colour, then brush marks. For sprites only. */
const paint = (c, path, box, col, o = {}) => { c.fillStyle = col; c.beginPath(); path(c); c.fill(); L.strokes(c, path, box, col, { angle: 78, width: 30, gap: 0.3, vary: 0.09, alpha: 0.8, ...o }); };
const box = (x, y, w, h) => [(d) => d.rect(x, y, w, h), [x, y, w, h]];

// ---------- the cow ----------
const HEAD = L.sprite(420, 400, (c) => { // its chin is at 210, 330
  for (const s of [-1, 1]) { const px = (v) => 210 + s * v; paint(c, (d) => { d.moveTo(px(96), 120); d.quadraticCurveTo(px(200), 70, px(196), 130); d.quadraticCurveTo(px(180), 186, px(100), 168); d.closePath(); }, [0, 60, 420, 140], s < 0 ? C.graphite : C.cream, { width: 16 }); oval(c, px(150), 130, 30, 14, PINK, s * -0.1); c.fillStyle = C.straw; c.beginPath(); c.moveTo(px(40), 76); c.quadraticCurveTo(px(64), 30, px(104), 20); c.quadraticCurveTo(px(112), 62, px(84), 94); c.fill(); }
  const face = (d) => { d.moveTo(108, 130); d.bezierCurveTo(110, 40, 310, 40, 312, 130); d.bezierCurveTo(316, 220, 300, 320, 210, 322); d.bezierCurveTo(120, 320, 104, 220, 108, 130); };
  paint(c, face, [100, 50, 220, 280], C.cream, { vary: 0.05 });
  c.save(); c.beginPath(); face(c); c.clip(); paint(c, (d) => d.ellipse(140, 130, 72, 96, 0.3, 0, 7), [60, 30, 170, 210], C.graphite, { width: 18 }); c.restore();
  paint(c, (d) => d.ellipse(210, 262, 112, 70, 0, 0, 7), [96, 190, 230, 144], PINK, { angle: 4, width: 20, vary: 0.06 });
  for (const s of [-1, 1]) oval(c, 210 + s * 44, 238, 13, 17, '#8A4A44', s * 0.3);
});
const BODY = L.sprite(560, 420, (c) => {
  const b = (d) => { d.moveTo(60, 200); d.bezierCurveTo(40, 40, 200, 30, 300, 40); d.bezierCurveTo(470, 30, 530, 90, 520, 220); d.bezierCurveTo(520, 330, 420, 330, 290, 330); d.bezierCurveTo(140, 334, 66, 320, 60, 200); };
  for (const x of [120, 190, 390, 460]) { c.fillStyle = C.cream; c.beginPath(); c.roundRect(x - 27, 250, 54, 160, 22); c.fill(); c.fillStyle = C.earth; c.beginPath(); c.roundRect(x - 27, 376, 54, 36, 12); c.fill(); }
  paint(c, b, [40, 20, 500, 330], C.cream, { vary: 0.05 });
  c.save(); c.beginPath(); b(c); c.clip(); for (const [x, y, rx, ry, r] of [[330, 90, 110, 74, 0.3], [480, 240, 70, 90, 0], [200, 300, 92, 58, -0.2]]) paint(c, (d) => d.ellipse(x, y, rx, ry, r, 0, 7), [x - rx - 20, y - ry - 20, rx * 2 + 40, ry * 2 + 40], C.graphite, { width: 20, seed: x | 0 }); c.restore();
  oval(c, 330, 330, 52, 30, PINK); for (const x of [306, 334, 356]) { c.fillStyle = PINK; c.beginPath(); c.roundRect(x - 8, 334, 16, 34, 8); c.fill(); }
});
/** x, y: under the chin. Just the head, for windows and hiding places. */
function cowHead(c, x, y, s, t, { sing = 0, look = [0, 0], lean = 0, seed = 0 } = {}) {
  c.save(); c.translate(x, y); c.rotate(lean); c.scale(s, s); c.translate(-210, -330);
  c.drawImage(HEAD, 0, 0);
  const shut = (t + seed * 0.73) % 2.9 > 2.74; for (const k of [-1, 1]) { const ex = 210 + k * 52; if (shut) { c.strokeStyle = k < 0 ? WHITE : C.graphite; c.lineWidth = 8; c.beginPath(); c.arc(ex, 138, 22, 0.3, 2.84); c.stroke(); } else { oval(c, ex, 142, 27, 32, WHITE); oval(c, ex + look[0] * 10, 144 + look[1] * 12, 14, 18, C.earth); oval(c, ex + look[0] * 10 - 5, 137 + look[1] * 12, 5, 6, WHITE); } }
  if (sing > 0.05) { oval(c, 210, 296, 40 + 8 * sing, 8 + 34 * sing, '#6B2A22'); oval(c, 210, 300 + 22 * sing, 26, 12 * sing, '#E58C86'); } else { c.strokeStyle = '#8A4A44'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(210, 268, 32, 0.5, 2.64); c.stroke(); }
  c.restore();
}
/** x, y: the ground between its feet. Faces left. */
function cow(c, x, y, s, t, o = {}) {
  const { hop = 0, wag = 0 } = o;
  c.save(); c.translate(x, y - hop); c.scale(s, s);
  line(c, [[236, -330], [290 + wag * 26, -250], [272 + wag * 60, -150]], 16, C.cream); oval(c, 272 + wag * 64, -138, 22, 32, C.graphite, wag * 0.4);
  c.drawImage(BODY, -290, -412); c.restore();
  cowHead(c, x - 232 * s, y - 218 * s - hop * 1.15, s * 1.06, t, o);
}
const HAT = L.sprite(460, 260, (c) => { paint(c, (d) => d.ellipse(230, 196, 214, 46, 0, 0, 7), [10, 140, 440, 110], C.straw, { angle: 3, width: 14, vary: 0.14 }); paint(c, (d) => { d.moveTo(116, 196); d.bezierCurveTo(116, 30, 344, 30, 344, 196); d.closePath(); }, [110, 50, 240, 150], C.straw, { angle: 6, width: 14, vary: 0.14 }); c.fillStyle = C.tulip; c.beginPath(); c.moveTo(114, 196); c.lineTo(118, 152); c.quadraticCurveTo(230, 178, 342, 152); c.lineTo(346, 196); c.quadraticCurveTo(230, 222, 114, 196); c.fill(); });
/** Inch the farmer, with his straw hat. */
function farmer(c, { x, y, size, lean = 0, tip = 0, ...o }) {
  c.save(); c.translate(x, y); c.rotate(lean);
  drawInch(c, { x: 0, y: 0, size, shadow: false, ...o });
  c.translate(0, -size * (0.9 * (o.squash ?? 1)) - tip); c.rotate(-0.08 + tip * 0.004); c.scale(size / 420, size / 420); c.drawImage(HAT, -230, -196); c.restore();
}
function chick(c, x, y, s, t, letter, { up = 1, sing = 0, flap = 0 } = {}) { // in an egg shell; up: how far it is out
  c.save(); c.translate(x, y); c.scale(s, s);
  c.save(); c.beginPath(); c.rect(-200, -600, 400, 560); c.clip(); c.translate(0, 190 * (1 - up));
  for (const k of [-1, 1]) oval(c, k * 92, -128 - flap * 22, 24, 52, '#C98F2C', -k * (0.35 + flap * 0.9)); oval(c, 0, -130, 92, 112, C.straw); oval(c, 0, -236, 70, 62, C.straw); for (const a of [-0.35, 0, 0.35]) line(c, [[a * 20, -292], [a * 62, -326]], 9, C.tulip);
  for (const k of [-1, 1]) { oval(c, k * 27, -246, 12, 15, C.earth); oval(c, k * 27 - 4, -251, 4, 5, WHITE); }
  const m = 6 + 20 * sing; poly(c, [[-20, -228], [20, -228], [0, -210 + m * 0.4]], C.tulip); if (sing > 0.05) poly(c, [[-15, -222], [15, -222], [0, -214 + m]], '#9E2A1E');
  c.font = '124px A900'; c.textAlign = 'center'; c.fillStyle = C.earth; c.fillText(letter, 0, -84); c.restore();
  c.beginPath(); c.moveTo(-112, -74); for (let i = 1; i <= 8; i++) c.lineTo(-112 + i * 28, i % 2 ? -46 : -78); c.bezierCurveTo(116, 20, 70, 48, 0, 48); c.bezierCurveTo(-70, 48, -116, 20, -112, -74); c.fillStyle = WHITE; c.fill(); for (const [u, v] of [[-52, -8], [8, 18], [60, -14]]) oval(c, u, v, 9, 9, C.sage);
  c.restore();
}

// ---------- the farm ----------
const r0 = rng(7);
const sky = (c, y = G) => { paint(c, ...box(-200, -300, W + 400, y + 300), SKY, { angle: 4, width: 64, vary: 0.05 }); for (const [x, yy, s] of [[170, 300, 1], [820, 210, 1.3], [560, 420, 0.7]]) for (const [dx, dy, q] of [[-70, 8, 46], [0, -14, 66], [74, 8, 50]]) oval(c, x + dx * s, yy + dy * s, q * s * 1.25, q * s * 0.8, C.cream); };
const hills = (c) => { for (const [x, y, rx, ry, col] of [[120, 1350, 520, 360, '#8FA896'], [960, 1380, 620, 420, C.sage]]) paint(c, (d) => d.ellipse(x, y, rx, ry, 0, 0, 7), [x - rx, y - ry, rx * 2, ry * 2], col, { angle: 10, width: 44, vary: 0.06 }); };
const soil = (c, seed = 3) => { // the cut: grass on top, dark earth with roots, carrots and a sleeping mole
  const r = rng(seed); c.fillStyle = LEAF; c.beginPath(); c.moveTo(-200, G - 6); for (let x = -200; x <= W + 200; x += 26) c.lineTo(x, G - 14 - r() * 26); c.lineTo(W + 200, G + 40); c.lineTo(-200, G + 40); c.fill();
  c.fillStyle = C.earth; c.beginPath(); c.moveTo(-200, G + 14); for (let x = -200; x <= W + 200; x += 60) c.lineTo(x, G + 12 + Math.sin(x) * 8); c.lineTo(W + 200, H + 300); c.lineTo(-200, H + 300); c.fill(); L.strokes(c, (d) => d.rect(-200, G + 22, W + 400, H), [-200, G, W + 400, H - G + 300], C.earth, { angle: 80, width: 42, gap: 0.3, vary: 0.12, alpha: 0.8, seed: 2 });
  for (let i = 0; i < 40; i++) { const s = 7 + r() * 20; oval(c, -150 + r() * (W + 300), G + 70 + r() * 700, s * 1.3, s, mix('#8A7664', '#4A3428', r()), r() * 3); }
  for (const [x, n] of [[60, 3], [330, 5], [800, 8], [1020, 6]]) L.roots(c, x, G + 10, 330, '#CDB694', n + seed);
  for (const x of [200, 690, 930]) { for (const a of [-0.4, 0, 0.4]) line(c, [[x, G + 6], [x + a * 70, G - 62]], 10, LEAF); paint(c, (d) => { d.moveTo(x - 34, G + 16); d.lineTo(x + 34, G + 16); d.quadraticCurveTo(x + 20, G + 110, x, G + 158); d.quadraticCurveTo(x - 20, G + 110, x - 34, G + 16); }, [x - 40, G + 10, 80, 150], '#E07A35', { angle: 2, width: 12, vary: 0.12 }); }
};
const BARN = { l: 130, r: 950, eave: 690, top: 330, mid: 540 };
const roof = (d, o = 0) => { const B = BARN; d.moveTo(B.l - 70 - o, B.eave + 10 + o); d.lineTo(B.l + 80, B.eave - 210 - o); d.lineTo(B.mid, B.top - o); d.lineTo(B.r - 80, B.eave - 210 - o); d.lineTo(B.r + 70 + o, B.eave + 10 + o); d.closePath(); };
const chimney = (c) => { paint(c, ...box(742, 300, 104, 200), WOOD, { angle: 2, width: 20 }); c.fillStyle = C.graphite; c.fillRect(728, 286, 132, 30); };
const outside = (c) => {
  const B = BARN; paint(c, ...box(B.l, B.eave - 6, B.r - B.l, G - B.eave + 6), C.tulip, { angle: 89, width: 36, vary: 0.1 }); paint(c, (d) => roof(d, -46), [B.l, B.top, 820, 380], C.tulip, { angle: 89, width: 36, vary: 0.1 });
  c.lineWidth = 46; c.lineJoin = 'round'; c.strokeStyle = C.graphite; c.beginPath(); roof(c, -20); c.moveTo(0, 0); c.stroke(); poly(c, [[B.l - 20, B.eave + 20], [B.r + 20, B.eave + 20], [B.r + 20, B.eave + 42], [B.l - 20, B.eave + 42]], C.cream);
  paint(c, ...box(B.mid - 200, 940, 400, G - 940), '#B8321F', { angle: 88, width: 30 }); c.strokeStyle = C.cream; c.lineWidth = 20; for (const x of [B.mid - 200, B.mid]) { c.strokeRect(x, 940, 200, G - 940); c.beginPath(); c.moveTo(x, 940); c.lineTo(x + 200, G); c.moveTo(x + 200, 940); c.lineTo(x, G); c.stroke(); }
  c.fillStyle = C.earth; c.beginPath(); c.arc(B.mid, 560, 76, 0, 7); c.fill(); c.lineWidth = 18; c.stroke(); for (const x of [B.l + 90, B.r - 90]) { c.fillStyle = C.earth; c.fillRect(x - 56, 780, 112, 118); c.strokeRect(x - 56, 780, 112, 118); }
};
// the barn without its front wall: a loft and two floors of two rooms
const ROOM = { tub: [170, 1030, 350, 286], bed: [560, 1030, 350, 286], tea: [170, 730, 350, 270], swing: [560, 730, 350, 270], loft: [330, 470, 420, 230] };
const inside = (c) => {
  const B = BARN; c.fillStyle = C.graphite; c.beginPath(); roof(c, 0); c.fill(); c.fillRect(B.l, B.eave - 20, B.r - B.l, G - B.eave + 20); paint(c, ...box(B.l, B.eave - 20, B.r - B.l, G - B.eave + 20), WOOD, { angle: 88, width: 24, vary: 0.1 });
  const WALL = { tub: '#BFD0C4', bed: C.cream, tea: '#F0CFA0', swing: '#C9D6BE', loft: C.cream };
  for (const [n, [x, y, w, h]] of Object.entries(ROOM)) { const p = n === 'loft' ? (d) => { d.moveTo(x, y + h); d.lineTo(x + 40, y + 60); d.lineTo(x + w / 2, y - 40); d.lineTo(x + w - 40, y + 60); d.lineTo(x + w, y + h); d.closePath(); } : (d) => d.rect(x, y, w, h); paint(c, p, [x, y - 40, w, h + 40], WALL[n], { width: 44, vary: 0.05 }); paint(c, ...box(x, y + h - 24, w, 24), C.straw, { angle: 1, width: 14, vary: 0.12 }); }
  const [tx, ty] = ROOM.tea; c.fillStyle = WHITE; c.fillRect(tx + 40, ty + 40, 84, 84); c.fillStyle = SKY; c.fillRect(tx + 50, ty + 50, 64, 64); // a little window
};
const bath = (c, [x, y, w, h], t) => { c.fillStyle = WHITE; c.beginPath(); c.moveTo(x + 40, y + h - 130); c.lineTo(x + w - 40, y + h - 130); c.quadraticCurveTo(x + w - 50, y + h - 30, x + w - 96, y + h - 26); c.lineTo(x + 96, y + h - 26); c.quadraticCurveTo(x + 50, y + h - 30, x + 40, y + h - 130); c.fill(); for (let i = 0; i < 9; i++) oval(c, x + 52 + i * 31, y + h - 134 + Math.sin(t * 5 + i) * 5, 25 + (i % 3) * 6, 21 + (i % 2) * 7, i % 2 ? WHITE : '#DCE8E2'); for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4) % 1; c.globalAlpha = 1 - k; c.strokeStyle = WHITE; c.lineWidth = 5; c.beginPath(); c.arc(x + 60 + i * 78 + Math.sin(k * 9 + i) * 10, y + 130 - k * 110, 10 + i * 3, 0, 7); c.stroke(); } c.globalAlpha = 1; };
const quilt = (c, [x, y, w, h]) => { c.fillStyle = WOOD; c.fillRect(x + 22, y + h - 190, 22, 168); c.fillRect(x + w - 44, y + h - 130, 22, 108); c.fillStyle = C.tulip; c.beginPath(); c.roundRect(x + 40, y + h - 118, w - 82, 84, 26); c.fill(); for (let i = 0; i < 5; i++) oval(c, x + 84 + i * 46, y + h - 76 + (i % 2) * 14, 11, 11, C.cream); };
const table = (c, [x, y, w, h], t) => { c.fillStyle = WOOD; c.fillRect(x + 54, y + h - 104, w - 108, 18); for (const q of [84, w - 100]) c.fillRect(x + q, y + h - 92, 16, 70); c.fillStyle = C.tulip; c.beginPath(); c.roundRect(x + 232, y + h - 152, 54, 48, 10); c.fill(); for (let i = 0; i < 2; i++) { const k = (t * 0.6 + i / 2) % 1; c.globalAlpha = 0.7 * (1 - k); oval(c, x + 258 + Math.sin(k * 7) * 9, y + h - 170 - k * 70, 9 + k * 9, 9 + k * 9, WHITE); } c.globalAlpha = 1; };
const TRACTOR = L.sprite(760, 560, (c) => { // its big wheel is at 210, 400 and the small one at 610, 456
  paint(c, (d) => d.roundRect(250, 230, 400, 170, 34), [250, 230, 400, 170], C.sage, { angle: 3, width: 24 }); c.fillStyle = C.graphite; c.fillRect(560, 130, 26, 110); for (let i = 0; i < 4; i++) c.fillRect(470 + i * 34, 264, 14, 84); oval(c, 640, 290, 24, 30, '#F6DE9A'); paint(c, (d) => { d.moveTo(70, 290); d.quadraticCurveTo(80, 180, 210, 176); d.quadraticCurveTo(330, 180, 342, 300); d.closePath(); }, [60, 170, 290, 130], C.tulip, { width: 20 }); line(c, [[392, 236], [352, 150]], 13, C.graphite); c.lineWidth = 15; c.strokeStyle = C.graphite; c.beginPath(); c.ellipse(346, 144, 13, 46, -0.3, 0, 7); c.stroke();
});
const wheel = (c, x, y, r, a) => { c.save(); c.translate(x, y); c.rotate(a); oval(c, 0, 0, r, r, C.graphite); for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * 0.5236); c.fillStyle = C.earth; c.fillRect(-r * 0.1, -r * 1.04, r * 0.2, r * 0.2); c.restore(); } oval(c, 0, 0, r * 0.58, r * 0.58, C.straw); for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * 1.2566); c.fillStyle = C.graphite; c.fillRect(-r * 0.05, -r * 0.5, r * 0.1, r * 0.42); c.restore(); } oval(c, 0, 0, r * 0.16, r * 0.16, C.tulip); c.restore(); };
function tractor(c, x, t, S, riders) { // x: under the big wheel
  const bump = 7 * S.bounce(t * 2), a = x / 145;
  c.save(); c.translate(x - 210, G - 545 - bump); riders?.(c); c.drawImage(TRACTOR, 0, 0);
  for (let i = 0; i < 4; i++) { const k = (t * 1.1 + i / 4) % 1; c.globalAlpha = 0.85 * (1 - k); oval(c, 573 - k * 190, 120 - k * 170, 16 + k * 42, 14 + k * 36, C.cream); } c.globalAlpha = 1; c.restore();
  wheel(c, x, G - 145, 145, a); wheel(c, x + 400, G - 92, 92, a * 1.58);
}

export default async function ({ timing }) {
  const S = score(timing), T = timing.duration, LN = [0, 1, 2, 3, 4, 5, 6, 7].map(S.line);
  const field = L.sprite(W, H, (c) => { sky(c); hills(c); soil(c); });
  const farm = L.sprite(W, H, (c) => { c.drawImage(field, 0, 0); chimney(c); outside(c); soil(c); });
  const open = L.sprite(W, H, (c) => { c.drawImage(field, 0, 0); chimney(c); inside(c); soil(c, 4); });
  const meadow = L.sprite(W, H, (c) => { sky(c); hills(c); soil(c, 5);
    paint(c, ...box(800, 720, 84, G - 710), WOOD, { angle: 88, width: 18 }); });
  const crown = L.sprite(720, 560, (c) => { for (const [x, y, q] of [[190, 330, 170], [520, 330, 180], [360, 200, 190], [350, 400, 170]]) paint(c, (d) => d.arc(x, y, q, 0, 7), [x - q, y - q, q * 2, q * 2], LEAF, { angle: 40, width: 30, vary: 0.12, seed: x }); for (const [x, y] of [[130, 300], [300, 150], [470, 250], [590, 380], [360, 440], [210, 430]]) oval(c, x, y, 21, 21, C.tulip); });
  const hay = L.sprite(560, 460, (c) => { paint(c, (d) => { d.moveTo(20, 450); d.bezierCurveTo(30, 180, 180, 20, 290, 20); d.bezierCurveTo(400, 20, 540, 190, 545, 450); d.closePath(); }, [20, 20, 530, 430], C.straw, { angle: 64, width: 16, vary: 0.18, gap: 0.2 }); L.scratches(c, (d) => d.ellipse(285, 300, 240, 240, 0, 0, 7), [40, 40, 480, 400], '#A87A22', { angle: 60, n: 60, width: 6, alpha: 0.6 }); });
  const rays = (c, col, t) => { for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.1 * S.beat(t); c.fillStyle = col; c.beginPath(); c.moveTo(540, 860); c.arc(540, 860, 1700, a, a + 0.34); c.fill(); } };
  const cardBack = L.sprite(W, H, (c) => paint(c, ...box(0, 0, W, H), C.tulip, { angle: 84, width: 60, vary: 0.06 })), sageBack = L.sprite(W, H, (c) => paint(c, ...box(0, 0, W, H), C.sage, { angle: 84, width: 60, vary: 0.06 }));

  const at = (l, i) => LN[l].notes[i].t; // when note i of line l is sung
  const pop = (t, t0, d = 0.28) => ease.outBack(inv(t0 - 0.06, t0 + d, t));
  const sing = (t) => S.open(t);

  // 1. the farmer drives in
  function drive(c, t) { c.drawImage(farm, 0, 0); tractor(c, lerp(150, 430, ease.out(inv(-0.6, LN[0].end, t))), t, S, (q) => farmer(q, { x: 205, y: 190, size: 300, t, sing: sing(t), look: [0.5, 0], arms: [1.0, -1.5 - 0.5 * S.sway(t)], lean: 0.07 * S.sway(t) })); }
  // 2. and 8. five chicks, one for each letter
  function chicks(l) { return (c, t) => {
    c.drawImage(l === 1 ? cardBack : sageBack, 0, 0); rays(c, l === 1 ? 'rgba(247,228,180,0.16)' : 'rgba(255,248,228,0.22)', t);
    const spots = [[215, 690], [540, 560], [865, 690], [345, 1110], [735, 1110]];
    spots.forEach(([x, y], i) => { const t0 = at(l, i), q = t - t0, up = pop(t, t0), hop = q > 0 ? 70 * Math.exp(-q * 3) * Math.abs(Math.sin(q * 9)) + 16 * S.bounce(t) : 0; chick(c, x, y + 120 - hop, 1.32, t, 'EIEIO'[i], { up, sing: S.note(t).i === S.notes.indexOf(LN[l].notes[i]) ? sing(t) : 0, flap: q > 0 ? Math.abs(Math.sin(q * 14)) * Math.exp(-q * 1.6) : 0 }); });
  }; }
  // 3. the front wall slides up like a curtain: a cow
  function reveal(c, t) {
    const lift = ease.inOut(inv(LN[2].t + 0.05, LN[2].t + 0.95, t)), t0 = at(2, 7), moo = t > t0;
    c.drawImage(open, 0, 0); const [x, y, w, h] = ROOM.tub, [bx, by, bw, bh] = ROOM.bed; for (const q of [ROOM.tea, ROOM.swing]) { c.fillStyle = 'rgba(56,33,26,0.35)'; c.fillRect(...q); } // dim upstairs
    c.fillStyle = '#8FA896'; c.fillRect(x, y, bx + bw - x, h); c.fillStyle = C.straw; c.fillRect(x, y + h - 26, bx + bw - x, 26); // one wide stall
    cow(c, 640 + 20 * S.sway(t), y + h - 18, 0.76, t, { hop: moo ? 26 * S.bounce(t) : 0, wag: S.sway(t), look: [-1, 0], sing: 0 });
    farmer(c, { x: 262, y: y + h - 18 - (moo ? 40 * S.bounce(t) : 0), size: 200, t, sing: sing(t), mood: 'amazed', look: [1, -0.2], arms: [0.5, -1.7 - 0.5 * S.bounce(t)], lean: 0.06 * S.sway(t), tip: moo ? 40 * Math.exp(-(t - t0) * 4) : 0 });
    if (lift < 1) { c.save(); c.beginPath(); c.rect(-200, -300, W + 400, G + 300); c.clip(); c.translate(0, -lift * 1500); outside(c); c.restore(); }
  }
  // 4. cheek to cheek
  function duet(c, t) {
    c.drawImage(sageBack, 0, 0); rays(c, 'rgba(255,248,228,0.2)', t); const k = S.sway(t), m = sing(t);
    c.save(); c.translate(0, 26 * S.bounce(t)); cowHead(c, 775, 1290, 1.9, t, { sing: m, look: [-0.9, 0], lean: -0.1 + 0.07 * k }); c.restore();
    farmer(c, { x: 275, y: 1330 - 26 * S.bounce(t), size: 600, t, sing: m, look: [0.9, -0.1], arms: [1.6 + 0.5 * k, -1.2], lean: 0.1 + 0.07 * k });
  }
  // 5. moo moo here (out of the hay), moo moo there (in the tree)
  function herethere(c, t) {
    const a = [at(4, 2), at(4, 3)], b = [at(4, 7), at(4, 8)], here = pop(t, a[0]), there = pop(t, b[0]), sh = (q) => Math.exp(-Math.max(0, t - q) * 5) * (t > q ? 1 : 0);
    c.drawImage(meadow, 0, 0);
    c.save(); c.translate(842, 800); c.rotate(0.03 * S.sway(t) + 0.06 * sh(b[0])); c.save(); c.translate(0, -60); c.drawImage(crown, -380, -470, 760, 590); c.restore(); if (there > 0) cowHead(c, 0, lerp(160, -60, there), 1.12 * Math.min(1, there), t, { sing: t > b[0] - 0.05 ? sing(t) : 0, lean: 0.12 * S.sway(t), look: [-0.8, 0.4], seed: 2 }); for (const [x, y] of [[-250, 40], [-120, 90], [40, 100], [190, 60], [290, 10]]) oval(c, x, y, 96, 62, '#54734F', x * 0.002); c.restore();
    cowHead(c, 250, lerp(1290, 905, here), 1.3, t, { sing: t > a[0] - 0.05 && t < b[0] - 0.3 ? sing(t) : 0, lean: -0.1 * S.sway(t), look: [0.8, 0.2], seed: 1 });
    c.save(); c.translate(250, G - 6); c.scale(1 + 0.05 * sh(a[0]), 1 - 0.08 * sh(a[0])); c.drawImage(hay, -300, -450, 600, 470); c.restore();
    const turn = smooth(b[0] - 0.25, b[0] + 0.1, t), jump = 90 * (sh(a[0]) * Math.sin(Math.min(1, (t - a[0]) * 4) * 3.14) + sh(b[0]) * Math.sin(Math.min(1, (t - b[0]) * 4) * 3.14));
    farmer(c, { x: 600, y: G - 4 - Math.max(0, jump), size: 250, t, sing: sing(t), mood: 'amazed', look: [lerp(-1, 0.9, turn), lerp(-0.3, -1, turn)], arms: turn < 0.5 ? [1.9, -0.5] : [0.5, -2.3], lean: lerp(-0.1, 0.1, turn), tip: Math.max(0, jump) * 0.5 });
  }
  // 6. everywhere a moo moo
  function everywhere(c, t) {
    c.drawImage(open, 0, 0); const n = LN[5].notes.map((q) => q.t), spots = [['tub', n[2]], ['bed', n[5]], ['tea', n[6]], ['swing', n[8]], ['loft', n[10]]], m = sing(t);
    for (const [name, t0] of spots) { const [x, y, w, h] = ROOM[name], k = pop(t, t0), lit = inv(t0 - 0.06, t0 + 0.05, t), cx = x + w / 2, sw = S.sway(t + x * 0.01);
      if (lit < 1) { c.fillStyle = `rgba(40,24,18,${0.62 * (1 - lit)})`; c.beginPath(); if (name === 'loft') { c.moveTo(x, y + h); c.lineTo(x + 40, y + 60); c.lineTo(cx, y - 40); c.lineTo(x + w - 40, y + 60); c.lineTo(x + w, y + h); } else c.rect(x, y, w, h); c.fill(); }
      if (k > 0) { c.save(); c.beginPath(); c.rect(x - 4, y - 60, w + 8, h + 60); c.clip(); if (name === 'swing') { const a = 0.34 * S.sway(t); c.translate(cx, y); c.rotate(a); line(c, [[-96, 0], [-96, 190]], 9, WOOD); line(c, [[96, 0], [96, 190]], 9, WOOD); cowHead(c, 0, lerp(-40, 192, k), 0.66, t, { sing: m, seed: 4 }); c.fillStyle = WOOD; c.fillRect(-118, 186, 236, 20); } else cowHead(c, name === 'bed' ? x + 128 : cx, y + h + lerp(240, name === 'loft' ? -20 : name === 'tea' ? -92 : -104, k) - 10 * S.bounce(t), name === 'loft' ? 0.72 : 0.68, t, { sing: m, lean: 0.1 * sw, seed: x | 0 }); c.restore(); }
      if (name === 'tub') bath(c, ROOM.tub, t); if (name === 'bed') quilt(c, ROOM.bed); if (name === 'tea') table(c, ROOM.tea, t);
    }
    const q = n[11], k = pop(t, q); if (k > 0) { c.save(); c.beginPath(); c.rect(600, -200, 400, 492); c.clip(); cowHead(c, 794, lerp(520, 306, k), 0.62, t, { sing: m, lean: 0.1 * S.sway(t), seed: 3 }); c.restore(); } // the last one is stuck in the chimney
    farmer(c, { x: 540, y: G - 6 - 30 * S.bounce(t), size: 160, t, sing: m, mood: 'amazed', look: [Math.sin(t * 5), -0.8], arms: [2.2 + 0.4 * S.sway(t), -2.2 + 0.4 * S.sway(t)], lean: 0.12 * S.sway(t) });
  }
  // 7. home on the tractor, the cow on top
  function home(c, t) { c.drawImage(farm, 0, 0); const k = inv(LN[6].t - 0.2, LN[7].t, t); tractor(c, lerp(240, 520, k), t, S, (q) => { cow(q, 236, 205 - 12 * S.bounce(t * 2), 0.62, t, { sing: sing(t), wag: S.sway(t * 2), look: [-0.3, 0], lean: 0.06 * S.sway(t) }); farmer(q, { x: 262, y: -58 - 18 * S.bounce(t), size: 230, t, sing: sing(t), arms: [2.3 + 0.4 * S.sway(t), -2.3 + 0.4 * S.sway(t)], lean: 0.1 * S.sway(t) }); }); }

  const cut = (i) => LN[i].t - (i === 4 ? 0 : 0.1), early = 0.12;
  const { draw, shots } = film(T, [
    { t: 0, size: 'wide', cam: [[1.02, 540, 880], [1.14, 560, 940]], draw: drive },
    { t: cut(1), size: 'close', cam: [[1, 540, 900], [1.05, 540, 890]], draw: chicks(1) },
    { t: cut(2), size: 'medium', cam: [[1, 540, 900], [1.34, 540, 1100]], draw: reveal },
    { t: cut(3), size: 'close', into: 'push', cam: [[1, 540, 900], [1.06, 540, 920]], draw: duet },
    { t: at(4, 0) - early, size: 'medium', cam: [[1.16, 470, 1000], [1.06, 560, 930]], draw: herethere },
    { t: at(5, 0) - early, size: 'wide', cam: [[1.16, 540, 960], [1, 540, 880]], draw: everywhere },
    { t: cut(6), size: 'medium', cam: [[1.22, 470, 960], [1.1, 560, 900]], draw: home },
    { t: cut(7), size: 'close', cam: [[1, 540, 900], [1.05, 540, 890]], draw: chicks(7) },
  ]);
  const cues = [
    ...[1, 7].flatMap((l) => LN[l].notes.map((n, i) => ({ t: n.t, type: 'pop', pitch: 1 + i * 0.1, gain: 0.5, pan: (i - 2) * 0.2 }))),
    { t: LN[2].t + 0.05, type: 'whoosh', d: 0.9, gain: 0.35 }, { t: cut(3), type: 'whoosh', d: 0.5, gain: 0.25 },
    ...[at(4, 2), at(4, 7)].map((t) => ({ t, type: 'paper', d: 0.4, gain: 0.5 })), ...[2, 5, 6, 8, 10, 11].map((i, k) => ({ t: at(5, i), type: 'pop', pitch: 0.7 + k * 0.08, gain: 0.5 })), { t: at(5, 2), type: 'bubbles', d: 1.2, n: 14, gain: 0.5 },
    { t: LN[7].end - 0.1, type: 'chime', note: 77, d: 1.3, gain: 0.45 },
  ];
  return { draw, shots, cues, shutter: () => 1 };
}

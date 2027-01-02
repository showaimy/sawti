// Which tunnel goes there? A tracing game in three places cut open like a cake: a garden, a snowy hill, a beach.
// The example for a whole video in one look (cutaway). Fair: every tunnel is drawn in full, and where two cross, the upper one hides the lower.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import * as L from '../../engine/lib/looks.mjs';
import { film } from '../../engine/lib/shots.mjs';
const { W, H, lerp, inv, smooth, ease, mix, rng } = K;
const C = L.colours('cutaway'), TOP = 560, ROOM = 1215, WIDE = 108, SIZE = 126, DARK = '#241A16';
const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); };
const line = (c, pts, w, col) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(); };
const wink = (t, at = 0) => { const p = (t + at) % 2.7; return p > 2.5 ? Math.sin(((p - 2.5) / 0.2) * Math.PI) : 0; };

// ---------- the three puzzles ----------
// ways: where a tunnel turns, from its hole to its room; they cross steeply, so an eye can follow. over: which lies on top, last one highest.
const curve = (pts) => { // a smooth line through the points, in even steps
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))], fine = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 40; k++) {
    const u = k / 40, [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    fine.push([0, 1].map((j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u ** 3)));
  }
  fine.push(pts.at(-1));
  const long = [0]; for (let i = 1; i < fine.length; i++) long.push(long[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  return Array.from({ length: 161 }, (_, n) => { const want = (n / 160) * long.at(-1), i = Math.max(1, long.findIndex((l) => l >= want)), u = (want - long[i - 1]) / (long[i] - long[i - 1] || 1); return [lerp(fine[i - 1][0], fine[i][0], u), lerp(fine[i - 1][1], fine[i][1], u)]; });
};
const PUZZLES = [
  { ask: 'a', yes: 'aYes', right: 1, goal: 'honey', others: ['badger'], stand: 525, earth: C.earth, brush: 80, place: 'garden',
    over: [0, 1], ways: [[[250, TOP - 10], [250, 670], [400, 780], [650, 900], [790, 1020], [790, ROOM]], [[800, TOP - 10], [800, 670], [650, 780], [410, 900], [270, 1020], [270, ROOM]]] },
  { ask: 'b', yes: 'bYes', right: 2, goal: 'cocoa', others: ['bear', 'penguin'], stand: 368, earth: '#4A4F55', brush: 64, place: 'snow',
    over: [1, 0, 2], ways: [[[190, TOP - 10], [190, 640], [365, 770], [715, 890], [890, 1020], [890, ROOM]], [[540, TOP - 10], [540, 640], [365, 785], [190, 930], [190, ROOM]], [[890, TOP - 10], [890, 700], [715, 880], [540, 1040], [540, ROOM]]] },
  { ask: 'c', yes: 'cYes', right: 0, goal: 'chest', others: ['crab', 'star'], stand: 715, earth: '#D2A143', brush: 4, place: 'beach',
    over: [2, 1, 0], ways: [[[190, TOP - 10], [190, 630], [340, 690], [600, 705], [722, 790], [620, 880], [380, 885], [215, 970], [190, 1080], [190, ROOM]], [[540, TOP - 10], [540, 700], [540, 870], [620, 970], [820, 1060], [890, 1150], [890, ROOM]], [[890, TOP - 10], [890, 700], [890, 870], [810, 970], [610, 1060], [540, 1150], [540, ROOM]]] },
].map((p) => ({ ...p, ways: p.ways.map(curve) }));
const end = (p, i) => p.ways[i].at(-1)[0];

// ---------- the places, drawn once ----------
function tulip(c, x, y, s = 1) { line(c, [[x, y], [x, y - 84 * s]], 10 * s, '#5E7F5A'); oval(c, x + 18 * s, y - 30 * s, 25 * s, 9 * s, '#5E7F5A', -0.6); c.fillStyle = C.tulip; c.beginPath(); c.moveTo(x - 34 * s, y - 152 * s); c.quadraticCurveTo(x - 40 * s, y - 74 * s, x, y - 70 * s); c.quadraticCurveTo(x + 40 * s, y - 74 * s, x + 34 * s, y - 152 * s); c.lineTo(x + 17 * s, y - 124 * s); c.lineTo(x, y - 162 * s); c.lineTo(x - 17 * s, y - 124 * s); c.fill(); }
function pine(c, x, y, s) { c.fillStyle = C.earth; c.fillRect(x - 11 * s, y - 50 * s, 22 * s, 54 * s); for (const [k, w] of [[0, 92], [1, 72], [2, 50]]) { const b = y - (40 + k * 78) * s; poly(c, [[x - w * s, b], [x, b - 128 * s], [x + w * s, b]], '#4E6E63'); poly(c, [[x - w * 0.5 * s, b - 64 * s], [x, b - 128 * s], [x + w * 0.5 * s, b - 64 * s], [x + w * 0.16 * s, b - 78 * s], [x - w * 0.14 * s, b - 58 * s]], '#FFF8E4'); } }
function place(p) {
  return L.sprite(W, H, (c) => {
    const r = rng(p.place.length * 7), sky = { garden: '#A9C4BE', snow: '#8FA79C', beach: '#B9CCC2' }[p.place];
    c.fillStyle = sky; c.fillRect(0, 0, W, 700); L.strokes(c, (d) => d.rect(0, 0, W, 640), [0, 0, W, 640], sky, { angle: 5, width: 66, gap: 0.25, vary: 0.07, seed: 3 });
    if (p.place === 'garden') { oval(c, 190, 250, 74, 74, C.straw); for (const [x, s] of [[60, 1], [420, 0.8], [660, 0.9], [975, 1], [1050, 0.7]]) tulip(c, x, TOP + 8, s); }
    if (p.place === 'snow') { oval(c, 860, 240, 62, 62, '#FFF8E4'); for (const [x, s] of [[40, 1.2], [700, 1.05], [1040, 1.3]]) pine(c, x, TOP + 6, s); }
    if (p.place === 'beach') { c.fillStyle = '#6F9088'; c.fillRect(0, 430, W, 200); L.strokes(c, (d) => d.rect(0, 430, W, 120), [0, 430, W, 120], C.sage, { angle: 1, width: 18, gap: 0.5, vary: 0.2, seed: 8 }); oval(c, 250, 260, 70, 70, C.tulip); line(c, [[1010, TOP + 10], [985, 430], [1000, 300]], 30, C.earth); for (const a of [-2.9, -2.3, -0.7, -0.2, -1.5]) oval(c, 1000 + Math.cos(a) * 74, 296 + Math.sin(a) * 42, 84, 24, '#5E7F5A', a); }
    const ground = (d) => { d.moveTo(0, TOP + 10); for (let x = 0; x <= W; x += 54) d.lineTo(x, TOP + Math.sin(x * 1.3) * 8); d.lineTo(W, H); d.lineTo(0, H); d.closePath(); };
    c.fillStyle = p.earth; c.beginPath(); ground(c); c.fill(); L.strokes(c, ground, [0, TOP, W, H - TOP], p.earth, { angle: p.brush, width: 44, gap: 0.25, vary: 0.12, alpha: 0.8, seed: 5 });
    for (let i = 0; i < 60; i++) { const s = 7 + r() * 22; oval(c, r() * W, TOP + 50 + r() * 1300, s * 1.3, s, mix(p.earth, r() < 0.5 ? C.cream : DARK, 0.22 + r() * 0.2), r() * 3); }
    if (p.place === 'garden') for (const [x, s, n] of [[60, 380, 3], [420, 300, 4], [660, 330, 8], [1030, 420, 6]]) L.roots(c, x, TOP, s, '#CDB694', n);
    if (p.place === 'snow') { c.fillStyle = '#FFF8E4'; c.beginPath(); c.moveTo(0, TOP - 16); for (let x = 0; x <= W; x += 27) c.lineTo(x, TOP - 14 + Math.sin(x * 0.02) * 8); c.lineTo(W, TOP + 30); for (let x = W; x >= 0; x -= 45) c.quadraticCurveTo(x - 10, TOP + 62 + ((x / 45) % 3) * 14, x - 45, TOP + 26); c.fill(); }
    if (p.place === 'beach') for (let i = 0; i < 9; i++) { const x = 60 + r() * 960, y = 1420 + r() * 420, s = 26 + r() * 22; c.fillStyle = '#F7E4B4'; c.beginPath(); c.moveTo(x, y + s * 0.6); c.arc(x, y, s, Math.PI * 1.02, -0.06); c.closePath(); c.fill(); for (const a of [-2.5, -1.57, -0.65]) line(c, [[x, y + s * 0.5], [x + Math.cos(a) * s * 0.86, y + Math.sin(a) * s * 0.86]], 4, C.tulip); }
    if (p.place === 'garden') for (const [x, y, s] of [[170, 1560, 1], [880, 1620, 1.2], [420, 1740, 0.9]]) { poly(c, [[x - 30 * s, y - 70 * s], [x + 30 * s, y - 70 * s], [x + 6 * s, y + 90 * s], [x - 4 * s, y + 90 * s]], '#DD7A2C'); for (const k of [-1, 0, 1]) line(c, [[x, y - 68 * s], [x + k * 24 * s, y - 128 * s]], 11 * s, '#5E7F5A'); }
    if (p.place === 'snow') for (const [x, y, s] of [[200, 1600, 78], [850, 1690, 96], [560, 1800, 58]]) { oval(c, x, y, s, s, C.sage); c.beginPath(); for (let i = 0; i <= 60; i++) c.lineTo(x + Math.cos(i * 0.28) * s * (0.9 - i * 0.014), y + Math.sin(i * 0.28) * s * (0.9 - i * 0.014)); c.lineWidth = s * 0.1; c.strokeStyle = C.graphite; c.stroke(); } // shells of stone
    const light = p.place === 'beach' ? '#5A3A26' : C.cream, rim = p.place === 'beach' ? '#F3D384' : DARK; // on the pale beach the tunnels are the dark part
    p.light = light;
    p.ways.forEach((w, i) => { const x = end(p, i); oval(c, x, ROOM, 150, 138, rim); });
    c.save(); c.beginPath(); c.rect(0, TOP - 2, W, H); c.clip(); for (const i of p.over) { line(c, p.ways[i], WIDE + 24, rim); line(c, p.ways[i], WIDE, light); } c.restore();
    p.ways.forEach((w, i) => { const x = end(p, i), room = (d) => d.ellipse(x, ROOM, 138, 126, 0, 0, 7); oval(c, x, ROOM, 138, 126, light); L.strokes(c, room, [x - 138, ROOM - 126, 276, 252], light, { angle: 70, width: 40, gap: 0.3, vary: 0.05, seed: 9 + i }); L.strokes(c, (d) => { d.ellipse(x, ROOM, 138, 126, 0, 0.55, 2.59); d.closePath(); }, [x - 130, ROOM + 60, 260, 70], p.place === 'beach' ? '#7A5232' : C.straw, { angle: 1, width: 22, gap: 0.05, vary: 0.1, seed: 12 }); });
    p.ways.forEach((w) => { const [x] = w[0]; oval(c, x, TOP + 2, WIDE * 0.62, 22, rim); oval(c, x, TOP + 4, WIDE * 0.52, 15, light); });
  });
}

// ---------- who lives in the rooms (x, floor y) ----------
const THINGS = {
  honey(c, x, y, t) { c.fillStyle = C.straw; c.beginPath(); c.moveTo(x - 62, y - 118); c.bezierCurveTo(x - 98, y - 60, x - 76, y, x - 48, y); c.lineTo(x + 48, y); c.bezierCurveTo(x + 76, y, x + 98, y - 60, x + 62, y - 118); c.fill(); c.fillStyle = C.tulip; c.beginPath(); c.roundRect(x - 76, y - 146, 152, 34, 15); c.fill(); c.fillStyle = '#FFF3CF'; c.beginPath(); c.roundRect(x - 42, y - 92, 84, 56, 12); c.fill(); oval(c, x - 11, y - 69, 13, 13, C.tulip); oval(c, x + 11, y - 69, 13, 13, C.tulip); poly(c, [[x - 23, y - 63], [x + 23, y - 63], [x, y - 42]], C.tulip); c.fillStyle = '#B97F26'; c.beginPath(); c.roundRect(x + 30, y - 118, 20, 52 + 8 * Math.sin(t * 2), 10); c.fill();
    const a = t * 3.1, bx = x + Math.cos(a) * 112, by = y - 168 + Math.sin(a * 2) * 24; c.save(); c.translate(bx, by); c.scale(Math.sin(a) > 0 ? -1 : 1, 1); for (const k of [-1, 1]) oval(c, k * 7, -20, 10, 19 * (0.6 + 0.4 * Math.abs(Math.sin(t * 24))), '#FFFDF4', k * 0.5); oval(c, 0, 0, 27, 19, '#EFBE3E'); c.fillStyle = C.graphite; c.fillRect(-9, -17, 8, 34); c.fillRect(7, -16, 7, 32); oval(c, -20, -3, 4, 5, C.graphite); c.restore(); },
  cocoa(c, x, y, t) { for (const k of [-1, 0, 1]) line(c, Array.from({ length: 9 }, (_, i) => [x + k * 30 + Math.sin(t * 3 + i * 0.8 + k) * 9, y - 132 - i * 11]), 11, '#C9B78E'); line(c, [[x + 62, y - 88], [x + 104, y - 82], [x + 98, y - 38], [x + 58, y - 34]], 17, C.tulip); c.fillStyle = C.tulip; c.beginPath(); c.roundRect(x - 72, y - 116, 144, 116, [8, 8, 34, 34]); c.fill(); oval(c, x, y - 116, 72, 17, '#6B3A22'); for (const k of [-1, 1]) { c.fillStyle = '#FFF8E4'; c.beginPath(); c.roundRect(x + k * 26 - 17, y - 132 + Math.sin(t * 2.4 + k) * 3, 34, 25, 8); c.fill(); } c.fillStyle = '#FFF8E4'; c.fillRect(x - 72, y - 72, 144, 13); c.fillRect(x - 72, y - 48, 144, 7); },
  chest(c, x, y, t, open = 0) { const lid = open * 1.15; c.save(); c.translate(x + 88, y - 78); c.scale(-1, 1); c.rotate(-lid); c.fillStyle = '#A8432E'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(4, -66, 172, -66, 176, 0); c.fill(); c.fillStyle = C.straw; c.fillRect(20, -46, 17, 46); c.fillRect(139, -46, 17, 46); c.fillRect(0, -10, 176, 12); c.restore(); if (open > 0.2) { for (let i = 0; i < 7; i++) oval(c, x - 64 + i * 21, y - 84 - (i % 2) * 14, 19, 19, i % 3 === 1 ? '#FFF0B0' : '#F1C447'); } c.fillStyle = '#A8432E'; c.fillRect(x - 88, y - 80, 176, 80); c.fillStyle = C.straw; c.fillRect(x - 68, y - 80, 17, 80); c.fillRect(x + 51, y - 80, 17, 80); c.fillRect(x - 88, y - 80, 176, 11); oval(c, x, y - 54, 18, 18, '#FFF0B0'); oval(c, x, y - 54, 6, 8, DARK); },
  badger(c, x, y, t) { const b = Math.sin(t * 2.2) * 5; oval(c, x + 14, y - 52 - b * 0.5, 96, 54 + b, C.graphite); oval(c, x - 58, y - 46, 50, 42, '#F1EAD2'); oval(c, x - 42, y - 50, 11, 38, C.graphite, 0.16); oval(c, x - 80, y - 46, 10, 30, C.graphite, 0.1); c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = '#F1EAD2'; for (const k of [-42, -80]) { c.beginPath(); c.arc(x + k, y - 50, 7, 0.2, 2.9); c.stroke(); } oval(c, x - 96, y - 28, 11, 9, DARK); poly(c, [[x - 96, y - 78], [x - 24, y - 88], [x + 26, y - 138 - b]], C.tulip); oval(c, x + 27, y - 138 - b, 13, 13, '#FFF8E4');
    for (const k of [0, 0.5]) { const q = (t * 0.45 + k) % 1, s = 12 + q * 12, zx = x - 92 + q * 30, zy = y - 100 - q * 74; c.save(); c.globalAlpha = Math.sin(q * Math.PI); line(c, [[zx, zy], [zx + s, zy], [zx, zy + s], [zx + s, zy + s]], 6, C.graphite); c.restore(); } },
  bear(c, x, y, t) { const b = Math.sin(t * 1.9) * 5; oval(c, x + 10, y - 60 - b * 0.5, 106, 62 + b, '#8A5A3A'); for (const k of [-88, -28]) oval(c, x + k, y - 92, 19, 19, '#8A5A3A'); oval(c, x - 58, y - 58, 56, 48, '#9C6A45'); oval(c, x - 72, y - 42, 27, 20, '#EBD3A6'); oval(c, x - 78, y - 51, 11, 8, DARK); c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = DARK; for (const k of [-88, -42]) { c.beginPath(); c.arc(x + k, y - 70, 8, 0.2, 2.9); c.stroke(); } const q = (t * 0.5) % 1; c.globalAlpha = 0.85; oval(c, x - 100 - q * 4, y - 48, 6 + q * 17, 6 + q * 17, '#C6D6CC'); c.globalAlpha = 1; },
  penguin(c, x, y, t) { const s = Math.sin(t * 6); c.save(); c.translate(x, y); c.rotate(s * 0.13); for (const k of [-1, 1]) { oval(c, k * 24, -5, 25, 10, '#E59A35'); oval(c, k * 62, -86 - k * s * 10, 13, 42, C.graphite, -k * (0.7 + 0.4 * s * k)); } oval(c, 0, -82, 60, 82, C.graphite); oval(c, 0, -68, 42, 62, '#FFF8E4'); for (const k of [-1, 1]) { oval(c, k * 19, -120, 15, 16, '#FFF8E4'); oval(c, k * 18, -119, 6, 7 * (1 - wink(t)) + 1, DARK); } poly(c, [[-13, -106], [13, -106], [0, -86]], '#E59A35'); c.restore(); },
  crab(c, x, y, t) { const s = Math.sin(t * 5); for (const k of [-1, 1]) { for (const j of [0, 1, 2]) line(c, [[x + k * 48, y - 42], [x + k * (78 + j * 8), y - 34 + j * 6], [x + k * (82 + j * 12), y - 2]], 9, '#B93524'); const a = -0.9 + 0.3 * s * k; line(c, [[x + k * 58, y - 64], [x + k * 86, y - 104 - k * s * 10]], 13, '#B93524'); oval(c, x + k * 88, y - 122 - k * s * 12, 25, 21, C.tulip, k * a); poly(c, [[x + k * 88, y - 124 - k * s * 12], [x + k * 76, y - 152 - k * s * 12], [x + k * 104, y - 150 - k * s * 12]], p3); line(c, [[x + k * 20, y - 84], [x + k * 20, y - 108]], 7, '#B93524'); oval(c, x + k * 20, y - 116, 15, 15, '#FFF8E4'); oval(c, x + k * 20, y - 115, 6, 7 * (1 - wink(t, 1)) + 1, DARK); } oval(c, x, y - 54, 76, 42, C.tulip); c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = DARK; c.beginPath(); c.arc(x, y - 60, 18, 0.3, 2.84); c.stroke(); },
  star(c, x, y, t) { c.save(); c.translate(x, y - 82); c.rotate(Math.sin(t * 2.6) * 0.16); c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 - 1.5708, d = i % 2 ? 46 : 88; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = 24; c.strokeStyle = '#EFBE3E'; c.stroke(); c.fillStyle = '#EFBE3E'; c.fill(); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832 - 1.5708; oval(c, Math.cos(a) * 62, Math.sin(a) * 62, 7, 7, '#FFF0B0'); } for (const k of [-1, 1]) { oval(c, k * 19, -6, 14, 15, '#FFF8E4'); oval(c, k * 18, -5, 6, 7 * (1 - wink(t, 2)) + 1, DARK); } c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = DARK; c.beginPath(); c.arc(0, 14, 15, 0.3, 2.84); c.stroke(); c.restore(); },
};
const p3 = '#5A3A26'; // the gap in a crab's claw is the dark of its room

export default async function ({ beat, timing }) {
  const T = timing.duration, backs = PUZZLES.map(place);
  const starts = PUZZLES.map((p, i) => (i ? beat[p.ask].start - 0.3 : 0)), slides = PUZZLES.map((p) => beat[p.yes].start - 0.12), DROP = 0.42, RIDE = 1.75;
  function ride(p, i, t) { // where Inch is once the answer is out: a hop to the hole, the slide, the landing
    const way = p.ways[p.right], q = t - slides[i], hole = way[0], from = [p.stand, TOP - 66];
    if (q < DROP) { const u = Math.max(0, q / DROP); return { x: lerp(from[0], hole[0], u), y: lerp(from[1], hole[1] - 40, u) - 4 * 120 * u * (1 - u), spin: 0, k: 0 }; }
    const u = inv(DROP, DROP + RIDE, q), k = u < 0.12 ? u * u * 4.3 : lerp(0.062, 1, inv(0.12, 1, u) ** 1.12), at = way[Math.min(160, Math.floor(k * 160))], to = way[Math.min(160, Math.floor(k * 160) + 1)], f = k * 160 - Math.floor(k * 160);
    return { x: lerp(at[0], to[0], f), y: lerp(at[1], to[1], f), dir: [to[0] - at[0], to[1] - at[1]], spin: 1, k, done: u >= 1 ? q - DROP - RIDE : 0 };
  }
  function world(c, i, t) {
    const p = PUZZLES[i], answered = t >= slides[i], j = ride(p, i, t);
    c.drawImage(backs[i], 0, 0);
    if (answered && j.k > 0) { const way = p.ways[p.right], n = Math.max(2, Math.floor(j.k * 160)); c.save(); c.globalAlpha = 0.9; line(c, way.slice(0, n), 34, p.place === 'beach' ? '#F1C447' : C.tulip); c.restore(); } // a ribbon shows the way he went
    p.ways.forEach((w, n) => { const x = end(p, n), name = n === p.right ? p.goal : p.others[n > p.right ? n - 1 : n]; THINGS[name](c, name === p.goal && j.done ? x + 44 * smooth(0, 0.25, j.done) : x, ROOM + 92, t, name === 'chest' ? ease.outBack(inv(0.15, 0.6, j.done ?? 0)) : 0); });
    p.ways.forEach((w, n) => { // the numbered flags; the wrong ones go down with the answer
      const x = w[0][0] - 92, hot = answered && n === p.right, up = hot ? 16 * Math.abs(Math.sin((t - slides[i]) * 6)) : 0, s = Math.sin(t * 4 + n * 2) * 5;
      const down = answered && !hot ? ease.in(inv(0, 0.3, t - slides[i])) : 0; c.save(); c.beginPath(); c.rect(0, 0, W, TOP + 6); c.clip(); c.translate(0, down * 200); if (down >= 1) return c.restore();
      line(c, [[x, TOP + 6], [x, TOP - 176 - up]], 11, C.earth); poly(c, [[x + 4, TOP - 182 - up], [x + 112, TOP - 160 + s - up], [x + 104, TOP - 92 + s - up], [x + 4, TOP - 82 - up]], hot ? C.tulip : '#FFF3CF');
      K.text(c, String(n + 1), x + 53, TOP - 104 - up + s * 0.5, { font: 'A900', size: 74, fill: hot ? '#FFF8E4' : DARK, alpha: 1 - smooth(0, 0.4, down) }); c.restore();
    });
    const ask = t - starts[i];
    if (!answered) { // on the grass, looking from hole to hole
      const hop = Math.abs(Math.sin(ask * 5.2)) * (ask < 1.2 ? 42 : 9), look = Math.sin(ask * 2.1);
      drawInch(c, { x: p.stand, y: TOP + 4 - hop, size: SIZE, t, mood: ask < 1.4 ? 'happy' : 'puzzled', look: [look, 0.9], arms: ask < 1.4 ? 'cheer' : [0.6, -2.3 + 0.2 * Math.sin(t * 9)], lean: 0.08 * look, blink: wink(t), shadow: false });
    } else if (!j.done) {
      const a = j.spin ? Math.atan2(j.dir[1], j.dir[0]) - 1.57 : 0;
      c.save(); c.translate(j.x, j.y); c.rotate(a * 0.55); drawInch(c, { x: 0, y: SIZE * 0.5, size: SIZE, t, mood: j.spin ? 'amazed' : 'happy', look: [0, 1], arms: [2.7, -2.7], squash: j.spin ? 1.09 : 1.05, shadow: false }); c.restore();
    } else {
      const q = j.done, x = end(p, p.right) - 78 * smooth(0, 0.25, q), hop = Math.abs(Math.sin(q * 6.5)) * 24 * smooth(0.2, 0.4, q);
      drawInch(c, { x, y: ROOM + 100 - hop, size: SIZE, t, mood: q < 0.35 ? 'amazed' : 'happy', look: [0.9, 0], arms: 'cheer', squash: 1 - 0.3 * Math.exp(-q * 9) * Math.cos(q * 20), shadow: false });
      if (i === 2) for (let n = 0; n < 26; n++) { const r = Math.sin(n * 91.7) * 0.5 + 0.5, a = -2.6 + r * 2.1, v = 320 + (n % 5) * 70, g = q - 0.25; if (g > 0) oval(c, x + 120 + Math.cos(a) * v * g, ROOM + Math.sin(a) * v * g + 420 * g * g, 9, 9 * Math.abs(Math.cos(g * 8 + n)) + 2, [C.tulip, '#FFF0B0', C.sage][n % 3]); }
    }
  }
  function daisy(c, i, t) { // the time to think: petals fall one by one
    const from = beat[PUZZLES[i].ask].end, to = slides[i], left = 9 * (1 - inv(from, to, t)), x = 540, y = 236; if (t < from - 0.2 || t >= to) return;
    const s = ease.outBack(inv(from - 0.2, from + 0.1, t)); c.save(); c.translate(x, y); c.scale(s, s);
    oval(c, 0, 0, 96, 96, 'rgba(36,26,22,0.3)'); for (let n = 0; n < 9; n++) { if (n >= Math.ceil(left)) continue; const a = (n / 9) * 6.2832 - 1.57, go = n === Math.ceil(left) - 1 ? 1 - (left - Math.floor(left) || 1) : 0; oval(c, Math.cos(a) * 58, Math.sin(a) * 58 + go * 30, 33 * (1 - go * 0.5), 19 * (1 - go * 0.5), '#FFF8E4', a); }
    oval(c, 0, 0, 34, 34, C.straw); for (const k of [-1, 1]) oval(c, k * 11, -5, 4.5, 6, DARK); c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = DARK; c.beginPath(); c.arc(0, 4, 11, 0.3, 2.84); c.stroke(); c.restore();
  }
  // the camera never shows past the edges of the picture
  const see = (c, z, x, y, fn) => { const hw = 540 / z; x = Math.max(hw, Math.min(W - hw, x)); y = Math.max(900 / z, Math.min(H - 1020 / z, y)); c.save(); c.translate(540, 900); c.scale(z, z); c.translate(-x, -y); fn(); c.restore(); };
  const shots = PUZZLES.flatMap((p, i) => [
    { t: starts[i], size: 'wide', into: i ? 'fade' : 'cut', cam: [[1, 540, 900]], draw: (c, t) => { // the whole puzzle is there from the first picture
      const q = t - starts[i], z = lerp(1.18, 1, ease.out(inv(i ? 0.35 : 0, i ? 1.1 : 0.8, q))) + 0.035 * inv(1.1, 6, q);
      see(c, z, 540, 900 + 6 * Math.sin(t), () => world(c, i, t)); daisy(c, i, t); } },
    { t: slides[i], size: 'close', cam: [[1, 540, 900]], draw: (c, t) => {
      const q = t - slides[i], s = (v) => { let sum = 0; for (let n = -4; n <= 4; n++) sum += ride(p, i, Math.max(slides[i], t + n * 0.06))[v]; return sum / 9; }, z = lerp(1.3, 2.1, smooth(0, 1.1, q)) + 0.06 * smooth(2.2, 4, q);
      see(c, z, s('x'), s('y') + 10, () => world(c, i, t)); } },
  ]);
  const { draw, shots: list } = film(T, shots);
  const at = (t, type, o = {}) => ({ t, type, ...o });
  const cues = PUZZLES.flatMap((p, i) => { const s = starts[i], e = beat[p.ask].end, g = slides[i], land = g + DROP + RIDE; return [
    at(s + 0.03, i ? 'whoosh' : 'pop', i ? { d: 0.5, up: true, peak: 0.5, lo: 400, hi: 2600, gain: 0.3 } : { pitch: 1, gain: 0.6 }),
    ...Array.from({ length: 9 }, (_, n) => at(e + (n / 9) * (g - e), 'tick', { pitch: 1 + n * 0.05, gain: 0.34 })),
    at(g, 'pop', { pitch: 1.3, gain: 0.6 }), at(g + DROP, 'whoosh', { d: RIDE, up: false, peak: 0.4, lo: 300, hi: 2400, gain: 0.34 }),
    ...[0, 1, 2, 3, 4, 5].map((n) => at(g + DROP + n * 0.27, 'note', { note: 91 - n * 3, d: 0.35, gain: 0.35 })),
    at(land, 'impact', { size: 0.3, gain: 0.34 }), at(land + 0.05, 'chime', { note: 74 + i * 3, chord: [0, 4, 7, 12], d: 1.5, gain: 0.45 }),
    ...(i === 2 ? [at(land + 0.25, 'bubbles', { d: 0.7, n: 14, gain: 0.35 }), at(land + 0.3, 'chime', { note: 86, chord: [0, 4, 7, 12, 16], d: 1.6, gain: 0.35 })] : []),
  ]; });
  return { draw, shots: list, cues, sections: PUZZLES.flatMap((p, i) => [{ t: starts[i], pad: 0.6, bass: 0.6, arp: 0.5, drums: 0.35 }, { t: slides[i], pad: 0.8, bass: 0.9, arp: 0.9, drums: 0.7 }]), captions: { y: 1478 }, shutter: () => 1 };
}

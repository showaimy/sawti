// Inch hops through six picture worlds, and is made of something else in each: glazed clay, lino, grainy paint, chalk, a picture book, flat angles.
// No words, no end: page seven is page one. The example for engine/lib/looks.mjs, with one page for every look.
// One page lasts 8 beats at 150 a minute; on the last beat and a half Inch leaps and the pages slide by. The tune is our own.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import * as L from '../../engine/lib/looks.mjs';
const { W, H, lerp, inv, ease, rng, mix } = K;
const B = 0.4, PAGE = 8, G = 1330, HOME = 300, LEAP = 6.5;
const beat = (q) => Math.abs(Math.sin(Math.PI * q)), swing = (q) => Math.sin(Math.PI * q), frac = (x) => x - Math.floor(x);
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); };
const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };
const wink = (t, at = 0) => { const p = (t + at) % 2.6; return p > 2.42 ? Math.sin(((p - 2.42) / 0.18) * Math.PI) : 0; };
const wash = (c, x, y, w, h, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, h); };

// ---------- 1. glaze: a clay octopus with a fluffy hat ----------
function glaze() {
  const C = L.colours('glaze');
  const back = L.sprite(W, H, (c) => {
    c.filter = 'blur(26px)'; wash(c, -60, -60, W + 120, H + 120, '#B79BD6', '#8F6FB4');
    c.strokeStyle = '#CDB8E6'; c.lineWidth = 12; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 150 - 40, 0); c.lineTo(i * 150 - 40, H); c.moveTo(0, i * 150 + 40); c.lineTo(W, i * 150 + 40); c.stroke(); }
    for (const [x, y, r, col] of [[120, 330, 120, C.mint], [330, 620, 80, C.egg], [950, 330, 150, C.petrol], [90, 860, 110, C.petrol], [1000, 760, 90, C.mint], [520, 260, 60, '#F6A9CC']]) L.ball(c, null, x, y, r, col);
    c.filter = 'none';
    wash(c, 0, 1240, W, 700, '#E9A25A', '#8E4517'); // the shelf
    c.filter = 'blur(9px)'; c.fillStyle = 'rgba(255,240,215,0.75)'; c.fillRect(-20, 1246, W + 40, 13); c.fillStyle = 'rgba(90,30,10,0.35)'; c.beginPath(); c.ellipse(690, 1400, 400, 60, 0, 0, 7); c.fill(); c.filter = 'none';
    L.wet(c, (q) => q.rect(0, 1262, W, 700), 540, 1600, 700, { n: 260, shine: 0 });
  });
  const hat = L.sprite(520, 460, (c) => L.fur(c, 260, 230, 165, 135, C.mint, { n: 2600, long: 0.5 }));
  return { back, live(c, q, t) {
    const up = beat(q) * 26, sq = 1 - 0.05 * Math.cos(Math.PI * 2 * q), x = 705, y = 860 - up;
    for (const [i, s] of [[0, -1], [1, 1], [2, -1], [3, 1], [4, -1]].entries()) { // arms curl up on the beat, one side and then the other
      const k = s[1], far = [330, 300, 210, 190, 60][i], lift = Math.max(0, swing(q + (k > 0 ? 1 : 0))) * (i < 2 ? 240 : 70), ex = x + k * far * 1.02, ey = 1345 - lift + (i > 1 ? 40 : 0);
      const p = [[x + k * 90, y + 170], [x + k * far * 0.35, 1400], [x + k * far * 1.55, 1480 - lift * 0.3], [ex, ey - 70]];
      L.tube(c, p, 150, 62, C.pink, { shade: '#5A0E3C', light: 0.4, dark: 0.55 });
      c.fillStyle = 'rgba(255,255,255,0.85)'; oval(c, ex - 12, ey - 84, 13, 6, 'rgba(255,255,255,0.85)', -0.6);
    }
    c.save(); c.translate(x, y + 240); c.scale(1 / sq, sq); c.translate(-x, -(y + 240));
    const head = (d) => { d.moveTo(x - 250, y + 60); d.bezierCurveTo(x - 300, y - 340, x + 300, y - 340, x + 250, y + 60); d.bezierCurveTo(x + 250, y + 260, x - 250, y + 260, x - 250, y + 60); };
    L.ball(c, head, x, y - 10, 275, C.pink, { shade: '#5A0E3C', light: 0.34, dark: 0.55 }); L.wet(c, head, x, y - 10, 270, { speckle: '#6E1240', n: 130 });
    for (const s of [-1, 1]) { L.glassEye(c, x + s * 98, y + 20, 74, '#2E9C8C', { look: [-0.7 + 0.4 * swing(q / 2), 0.5], lid: wink(t, 1), skin: C.pink }); oval(c, x + s * 176, y + 112, 36, 22, 'rgba(255,150,120,0.55)'); }
    c.strokeStyle = '#5A0E3C'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + 92, 42, 0.35, 2.8); c.stroke();
    c.drawImage(hat, x - 250, y - 480 - up * 0.5); c.restore();
  } };
}

// ---------- 2. linocut: a huge black cat in the snow ----------
function linocut() {
  const C = L.colours('linocut'), r = rng(5), rows = [];
  for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) rows.push({ x: 215 + i * 140, y: 190 + j * 118, on: Math.floor(r() * 8), lit: r() < 0.55 });
  const back = L.sprite(W, H, (c) => {
    c.fillStyle = C.slate; c.fillRect(0, 0, W, H); L.scratches(c, null, [0, 0, W, 1200], C.cream, { angle: 1, n: 190, alpha: 0.28 });
    c.fillStyle = C.zinc; c.fillRect(170, 130, 860, 1200); L.scratches(c, (q) => q.rect(170, 130, 860, 1200), [170, 130, 860, 1200], C.ash, { angle: 90, n: 70, alpha: 0.5 });
    for (const w of rows) { c.fillStyle = C.ink; c.fillRect(w.x, w.y, 78, 74); }
    c.strokeStyle = C.ink; c.lineCap = 'round'; for (const [x0, h, k] of [[70, 620, 1], [1030, 430, -1]]) for (const [a, b, d, e, w] of [[0, 0, 0, -h, 24], [0, -h * 0.5, 50, -h * 0.8, 13], [0, -h * 0.35, -60, -h * 0.66, 13], [0, -h * 0.75, 40, -h * 1.08, 9], [0, -h * 0.7, -38, -h * 1.0, 9]]) { c.lineWidth = w; c.beginPath(); c.moveTo(x0 + a * k, 1290 + b); c.lineTo(x0 + d * k, 1290 + e); c.stroke(); }
    c.fillStyle = C.cream; c.beginPath(); c.moveTo(0, 1250); c.quadraticCurveTo(400, 1200, W, 1262); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    const q = rng(9); c.strokeStyle = C.slate; for (let i = 0; i < 90; i++) { const x = q() * W, y = 1300 + q() * 600; c.lineWidth = 5 + q() * 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 26 + q() * 50, y + (q() - 0.5) * 8); c.stroke(); }
  });
  const flakes = Array.from({ length: 46 }, () => ({ x: r() * W, y: r(), s: 5 + r() * 11, v: 1 + Math.floor(r() * 2), p: r() * 6 }));
  return { back, live(c, q, t) {
    for (const w of rows) if (w.lit && q >= w.on * 0.75) { c.fillStyle = C.amber; c.fillRect(w.x, w.y, 78, 74); c.fillStyle = C.ink; c.fillRect(w.x + 35, w.y, 7, 74); }
    const x = 715, up = beat(q) * 16, lean = 0.05 * swing(q);
    c.save(); c.translate(x, 1352); c.rotate(lean); c.translate(-x, -1352);
    const tail = 90 * swing(q); L.tube(c, [[x + 160, 1300], [x + 420, 1330], [x + 330 + tail * 0.4, 1000], [x + 300 + tail, 820]], 92, 58, C.ink, { flat: true });
    c.fillStyle = C.ink; c.beginPath(); c.moveTo(x - 270, 1356); c.bezierCurveTo(x - 330, 980, x - 215, 760, x - 190, 690 - up); c.lineTo(x + 190, 690 - up); c.bezierCurveTo(x + 215, 760, x + 330, 980, x + 270, 1356); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(x, 650 - up, 222, 190, 0, 0, 7); c.fill(); for (const s of [-1, 1]) poly(c, [[x + s * 212, 640 - up], [x + s * 206, 395 - up], [x + s * 62, 490 - up]], C.ink);
    L.scratches(c, (d) => d.ellipse(x, 1060, 220, 270, 0, 0, 7), [x - 210, 800, 420, 530], C.cream, { angle: 84, n: 34, width: 4, alpha: 0.5, seed: 8 });
    for (const s of [-1, 1]) { const o = 1 - wink(t, 0.4); oval(c, x + s * 82, 640 - up, 34, 38 * o + 3, C.amber); oval(c, x + s * 82 - 12, 646 - up, 11, 27 * o + 2, C.ink); c.strokeStyle = C.cream; c.lineWidth = 5; c.lineCap = 'round'; for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(x + s * 120, 722 - up + k * 14); c.lineTo(x + s * 262, 716 - up + k * 36); c.stroke(); } }
    poly(c, [[x - 20, 696 - up], [x + 20, 696 - up], [x, 720 - up]], '#D9593F'); c.strokeStyle = C.cream; c.lineWidth = 6; c.beginPath(); c.arc(x - 20, 724 - up, 20, 0, 2.6); c.moveTo(x, 724 - up); c.arc(x + 20, 724 - up, 20, 3.14, 0.5, true); c.stroke();
    c.fillStyle = C.amber; c.beginPath(); c.moveTo(x - 205, 790 - up); c.quadraticCurveTo(x, 880 - up, x + 205, 790 - up); c.lineTo(x + 222, 864 - up); c.quadraticCurveTo(x, 966 - up, x - 222, 864 - up); c.fill(); c.fillRect(x - 150, 870 - up, 84, 250); c.fillStyle = C.ink; for (let i = 0; i < 4; i++) c.fillRect(x - 150, 905 - up + i * 52, 84, 15);
    c.fillStyle = C.cream; c.beginPath(); c.moveTo(x - 128, 505 - up); c.bezierCurveTo(x - 120, 310 - up, x + 120, 310 - up, x + 128, 505 - up); c.fill(); c.beginPath(); c.roundRect(x - 148, 478 - up, 296, 56, 26); c.fill(); c.beginPath(); c.arc(x, 342 - up * 1.8, 46, 0, 7); c.fill(); L.scratches(c, (d) => d.rect(x - 148, 478 - up, 296, 56), [x - 148, 478 - up, 296, 56], C.slate, { angle: 90, n: 16, width: 6, alpha: 0.8, seed: 3 });
    c.restore();
    for (const f of flakes) { const y = frac(f.y + (t / 19.2) * 6 * f.v) * (H + 60) - 30; oval(c, f.x + Math.sin(t * 1.9635 + f.p) * 24, y, f.s, f.s * 0.9, C.cream); }
  } };
}

// ---------- 3. grainy: a round elephant and a ball ----------
function grainy() {
  const C = L.colours('grainy'), LIL = '#B79ADF';
  const back = L.sprite(W, H, (c) => {
    wash(c, 0, 0, W, 980, '#3F6FC4', '#7FA4DE'); wash(c, 0, 970, W, 950, '#F79A86', '#E8705F');
    L.ball(c, (d) => d.ellipse(150, 980, 330, 250, 0, Math.PI, 0), 110, 960, 330, C.moss, { shade: C.bottle, dark: 0.85 }); L.longShadow(c, 300, 985, 300, 300, '#8E3F6B', 0.45);
    for (const [x, y, r, col] of [[150, 1500, 58, C.sky], [905, 1585, 74, C.moss], [400, 1700, 96, C.lilac], [700, 1800, 62, C.yolk]]) { L.longShadow(c, x, y + r * 0.8, r * 1.5, r * 2.6, '#7E2F63', 0.5); L.ball(c, null, x, y, r, col, { shade: '#3A1F66', dark: 0.6 }); }
  });
  return { back, live(c, q, t) {
    const up = beat(q), dip = up * 10, x = 765, y = 1020 + dip;
    L.longShadow(c, 800, 1345, 560, 420, '#7E2F63', 0.62); L.longShadow(c, HOME, G + 4, 210, 300, '#7E2F63', 0.5);
    for (const lx of [645, 760, 880, 965]) L.ball(c, (d) => d.roundRect(lx - 62, 1120, 124, 232, 50), lx - 10, 1230, 120, LIL, { shade: '#3A1F66', dark: 0.7, light: 0.1 });
    L.tube(c, [[1000, y - 40], [1060, y], [1040 + 40 * swing(q * 2), y + 80], [1046 + 60 * swing(q * 2), y + 150]], 34, 16, LIL, { shade: '#3A1F66' });
    L.ball(c, null, x + 30, y, 268, LIL, { shade: '#3A1F66', dark: 0.72, light: 0.2 });
    const hx = 575, hy = 815 + dip * 1.6, flap = 1 + 0.12 * swing(q * 2);
    const tip = [395, 640 - up * 26]; // the trunk throws the ball on every beat
    L.ball(c, null, hx, hy, 182, LIL, { shade: '#3A1F66', dark: 0.6, light: 0.24 });
    L.tube(c, [[hx - 110, hy + 50], [hx - 260, hy + 190], [hx - 330, hy - 30], tip], 120, 62, LIL, { shade: '#3A1F66', light: 0.24 });
    L.ball(c, (d) => d.ellipse(hx + 128, hy - 6, 128 * flap, 168, 0.12, 0, 7), hx + 118, hy - 20, 160, '#C7ADEA', { shade: '#4A2A7A', dark: 0.6, light: 0.22 });
    oval(c, hx - 62, hy - 24, 15, 23 * (1 - wink(t, 2)) + 2, '#2A1440'); oval(c, hx - 30, hy + 52, 32, 20, 'rgba(240,110,110,0.6)'); oval(c, hx - 67, hy - 32, 4.5, 6, '#FFF3D8');
    const k = frac(q), by = tip[1] - 112 - 4 * 235 * k * (1 - k); L.ball(c, null, tip[0], by, 88, C.yolk, { shade: '#C23B3B', dark: 0.6, light: 0.25 });
  } };
}

// ---------- 4. pastel: a fox with a pink umbrella ----------
function pastel() {
  const C = L.colours('pastel');
  const back = L.sprite(W, H, (c) => {
    c.fillStyle = C.paper; c.fillRect(0, 0, W, H);
    L.strokes(c, null, [0, 120, W, 420], '#12304F', { angle: -14, width: 70, gap: 0.5, vary: 0.25, alpha: 0.75, seed: 4 });
    L.strokes(c, (d) => d.rect(0, 1110, W, 260), [0, 1110, W, 260], C.navy, { angle: -3, width: 52, gap: 0.2, vary: 0.25, seed: 5 });
    L.strokes(c, (d) => d.rect(0, 1318, W, 602), [0, 1318, W, 602], C.ice, { angle: -4, width: 46, gap: 0.34, vary: 0.22, seed: 6 }); L.strokes(c, (d) => d.rect(0, 1400, W, 520), [0, 1400, W, 520], C.navy, { angle: -4, width: 34, gap: 0.55, vary: 0.2, seed: 7 });
  });
  const fox = (w, h, path, col, o = {}) => L.sprite(w, h, (c) => { c.save(); c.beginPath(); path(c); c.clip(); c.fillStyle = mix(col, '#000000', 0.55); c.fillRect(0, 0, w, h); c.restore(); L.strokes(c, path, [0, 0, w, h], col, { angle: -38, width: 44, gap: 0.12, vary: 0.2, seed: 11, ...o }); });
  const body = fox(560, 760, (d) => { d.moveTo(70, 740); d.bezierCurveTo(-30, 420, 120, 150, 230, 20); d.lineTo(360, 20); d.bezierCurveTo(470, 180, 600, 440, 510, 740); d.closePath(); }, C.orange, { angle: -62 });
  L.strokes(body.getContext('2d'), (d) => d.ellipse(250, 470, 130, 230, 0, 0, 7), [110, 240, 280, 460], '#F7E6CC', { angle: -70, width: 34, gap: 0.3, vary: 0.1, seed: 12 }); L.strokes(body.getContext('2d'), (d) => { d.moveTo(70, 740); d.bezierCurveTo(-30, 420, 120, 150, 230, 20); d.lineTo(360, 20); d.bezierCurveTo(470, 180, 600, 440, 510, 740); d.closePath(); }, [330, 430, 260, 330], C.paper, { angle: -50, width: 26, gap: 0.35, vary: 0, alpha: 0.85, seed: 13 });
  const head = fox(560, 440, (d) => { d.moveTo(60, 10); d.lineTo(200, 120); d.lineTo(370, 120); d.lineTo(500, 10); d.lineTo(530, 220); d.lineTo(285, 430); d.lineTo(30, 220); d.closePath(); }, C.orange, { angle: -28, width: 38 }); const hc = head.getContext('2d');
  for (const s of [-1, 1]) { const px = (v) => 282 + s * v; L.strokes(hc, (d) => { d.moveTo(px(236), 224); d.lineTo(px(90), 236); d.lineTo(px(0), 330); d.lineTo(px(0), 428); d.closePath(); }, [20, 210, 520, 230], '#F7E6CC', { angle: s * 30, width: 30, gap: 0.14, vary: 0.08, seed: 14 }); poly(hc, [[px(200), 48], [px(205), 130], [px(124), 122]], C.paper); }
  const tail = fox(430, 620, (d) => { d.moveTo(40, 600); d.bezierCurveTo(330, 620, 440, 330, 330, 20); d.bezierCurveTo(200, 120, 170, 420, 40, 600); d.closePath(); }, C.brick, { angle: -66 }); L.strokes(tail.getContext('2d'), (d) => { d.moveTo(330, 20); d.bezierCurveTo(240, 90, 205, 190, 190, 250); d.lineTo(385, 250); d.bezierCurveTo(390, 160, 370, 90, 330, 20); d.closePath(); }, [180, 10, 220, 250], '#F7E6CC', { angle: -66, width: 30, gap: 0.15, vary: 0.08, seed: 15 });
  const dome = (d) => { d.moveTo(20, 400); d.bezierCurveTo(40, -110, 860, -110, 880, 400); for (let i = 3; i >= 0; i--) d.quadraticCurveTo(20 + i * 215 + 107, 330, 20 + i * 215, 400); d.closePath(); };
  const umbrella = L.sprite(900, 420, (c) => { c.save(); c.beginPath(); dome(c); c.clip(); c.fillStyle = '#7C1F42'; c.fillRect(0, 0, 900, 420); c.restore(); for (let i = 0; i < 4; i++) L.strokes(c, (d) => { dome(d); }, [20 + i * 215, 0, 215, 410], i % 2 ? C.pink : '#F47BA3', { angle: -60 + i * 40, width: 40, gap: 0.14, vary: 0.12, seed: 30 + i }); });
  const r = rng(3), rain = Array.from({ length: 60 }, () => ({ x: r() * W, y: r(), l: 50 + r() * 70, v: 2 + Math.floor(r() * 2) }));
  return { back, live(c, q, t) {
    c.strokeStyle = C.ice; c.lineCap = 'round'; for (const d of rain) { const y = frac(d.y + (t / 19.2) * 12 * d.v) * 1400; if (d.x > 95 && d.x < 985 && y > 330) continue; c.globalAlpha = 0.75; c.lineWidth = 7; c.beginPath(); c.moveTo(d.x, y); c.lineTo(d.x - 12, y + d.l); c.stroke(); } c.globalAlpha = 1;
    for (let i = 0; i < 5; i++) { const k = frac(q + i / 5), x = [60, 1030, 120, 980, 540][i]; c.globalAlpha = 1 - k; c.lineWidth = 6; c.strokeStyle = C.ice; c.beginPath(); c.ellipse(x, 1400 + (i % 3) * 40, 20 + 70 * k, 6 + 16 * k, 0, 0, 7); c.stroke(); } c.globalAlpha = 1;
    const up = beat(q) * 20, s = 0.05 * swing(q), x = 775;
    c.save(); c.translate(x + 180, 1345); c.rotate(0.16 * swing(q)); c.drawImage(tail, -60, -600); c.restore();
    c.save(); c.translate(x, 1355); c.rotate(s * 0.5); c.drawImage(body, -280, -745 - up * 0.4, 560, 760 + up * 0.4); c.restore();
    const ux = 500 + 26 * swing(q), uy = 262 - up; c.save(); c.translate(ux, uy + 200); c.rotate(s * 0.7); c.drawImage(umbrella, -450, -200); c.restore();
    c.save(); c.translate(x + 10 * swing(q), 700 - up); c.rotate(-s * 1.5); c.scale(0.94, 0.94); c.drawImage(head, -282, -200, 560, 440);
    for (const k of [-1, 1]) { const o = 1 - wink(t, 1.5); oval(c, k * 104 - 4, 8, 29, 29 * o + 2, '#FFF6E0'); oval(c, k * 104 - 14, 13, 12, 14 * o + 1, C.paper); } oval(c, 0, 196, 42, 30, C.paper); c.strokeStyle = C.paper; c.lineWidth = 9; c.beginPath(); c.moveTo(-46, 232); c.quadraticCurveTo(-20, 262, 0, 236); c.quadraticCurveTo(20, 262, 46, 232); c.stroke(); c.restore();
    c.strokeStyle = '#F7E6CC'; c.lineWidth = 17; c.beginPath(); c.moveTo(ux, uy + 190); c.lineTo(484, 1075 - up); c.stroke();
    L.tube(c, [[690, 900 - up * 0.5], [620, 930 - up], [560, 1000 - up], [492, 1000 - up]], 92, 70, '#D2662A', { flat: true });
  } };
}

// ---------- 5. cutaway: a rabbit whose ears reach the flowers ----------
function cutaway() {
  const C = L.colours('cutaway'), X = 715, TOP = 372, r = rng(12);
  const room = (d) => { d.moveTo(110, 1362); d.bezierCurveTo(90, 800, 240, 690, 540, 680); d.lineTo(X - 118, 680); d.lineTo(X - 104, TOP - 30); d.lineTo(X + 104, TOP - 30); d.lineTo(X + 112, 690); d.bezierCurveTo(960, 740, 990, 900, 975, 1362); d.closePath(); };
  const flower = (c, x, k) => { c.strokeStyle = '#5E7F5A'; c.lineWidth = 11; c.beginPath(); c.moveTo(x, TOP + 6); c.lineTo(x, 262); c.stroke(); oval(c, x + 20, 330, 27, 10, '#5E7F5A', -0.6); if (k) { c.fillStyle = C.tulip; c.beginPath(); c.moveTo(x - 38, 190); c.quadraticCurveTo(x - 44, 274, x, 278); c.quadraticCurveTo(x + 44, 274, x + 38, 190); c.lineTo(x + 19, 222); c.lineTo(x, 180); c.lineTo(x - 19, 222); c.fill(); } else { for (let i = 0; i < 9; i++) oval(c, x + Math.cos(i * 0.698) * 31, 232 + Math.sin(i * 0.698) * 31, 17, 10, '#FFF8E4', i * 0.698); oval(c, x, 232, 15, 15, C.straw); } };
  const back = L.sprite(W, H, (c) => {
    c.fillStyle = '#A9C4BE'; c.fillRect(0, 0, W, 500); L.strokes(c, (d) => d.rect(0, 0, W, 400), [0, 0, W, 400], '#B6CFC8', { angle: 4, width: 60, gap: 0.3, vary: 0.05 });
    c.fillStyle = C.earth; c.beginPath(); c.moveTo(0, TOP + 8); for (let x = 0; x <= W; x += 60) c.lineTo(x, TOP + Math.sin(x) * 9); c.lineTo(W, H); c.lineTo(0, H); c.fill(); L.strokes(c, (d) => d.rect(0, TOP + 14, W, H), [0, TOP, W, H - TOP], C.earth, { angle: 80, width: 42, gap: 0.3, vary: 0.13, alpha: 0.8, seed: 2 });
    for (let i = 0; i < 46; i++) { const x = r() * W, y = TOP + 60 + r() * 1480, s = 8 + r() * 24; oval(c, x, y, s * 1.3, s, mix('#8A7664', '#4A3428', r()), r() * 3); }
    for (const [x, y, s, n] of [[50, TOP, 420, 3], [230, TOP, 300, 4], [380, TOP, 230, 8], [960, TOP, 380, 6], [1040, 880, 380, 9], [40, 1000, 300, 15]]) L.roots(c, x, y, s, '#CDB694', n);
    for (const [x, y, s] of [[170, 1590, 62], [900, 1560, 76], [520, 1660, 54]]) { c.fillStyle = '#E3CFA4'; c.beginPath(); c.moveTo(x, y - s * 1.7); c.bezierCurveTo(x + s * 0.3, y - s, x + s * 1.3, y - s * 0.6, x + s, y + s * 0.5); c.quadraticCurveTo(x, y + s * 1.3, x - s, y + s * 0.5); c.bezierCurveTo(x - s * 1.3, y - s * 0.6, x - s * 0.3, y - s, x, y - s * 1.7); c.fill(); L.scratches(c, (d) => d.ellipse(x, y, s, s, 0, 0, 7), [x - s, y - s, s * 2, s * 2], '#B08B58', { angle: 88, n: 7, width: 4, alpha: 0.8 }); }
    c.fillStyle = C.cream; c.beginPath(); room(c); c.fill(); L.strokes(c, room, [90, 340, 900, 1030], C.cream, { angle: 70, width: 60, gap: 0.3, vary: 0.05, seed: 6 }); L.strokes(c, (d) => d.rect(104, 1318, 874, 46), [90, 1310, 900, 60], C.straw, { angle: 1, width: 26, gap: 0.1, vary: 0.1, seed: 7 });
    for (let i = 0; i < 12; i++) { const x = 46 + i * 90; if (Math.abs(x - X) > 130) flower(c, x, i % 2); }
  });
  return { back, live(c, q, t) {
    const up = beat(q) * 26, s = 0.16 * swing(q); // the lamp swings, the worm creeps, the ears take turns
    c.save(); c.translate(330, 742); c.rotate(s); c.strokeStyle = C.graphite; c.lineWidth = 7; c.beginPath(); c.moveTo(0, -24); c.lineTo(0, 96); c.stroke(); c.fillStyle = 'rgba(255,246,205,0.6)'; c.beginPath(); c.moveTo(-60, 150); c.lineTo(60, 150); c.lineTo(190, 460); c.lineTo(-190, 460); c.fill(); poly(c, [[-26, 90], [26, 90], [80, 156], [-80, 156]], C.tulip); oval(c, 0, 160, 24, 18, '#FFF8E4'); c.restore();
    for (const k of [-1, 1]) { const e = Math.max(0, swing(q + (k > 0 ? 1 : 0))) * 84, x = X + k * 47; c.save(); c.translate(x, 900); c.rotate(k * 0.012 + 0.02 * swing(q * 2)); c.fillStyle = C.graphite; c.beginPath(); c.roundRect(-41, -690 - e, 82, 760 + e, 41); c.fill(); c.fillStyle = '#D98A7E'; c.beginPath(); c.roundRect(-18, -660 - e, 36, 600 + e, 18); c.fill(); L.strokes(c, (d) => d.roundRect(-41, -690 - e, 82, 760 + e, 41), [-41, -690, 82, 760], '#5A6066', { angle: 88, width: 9, gap: 0.72, vary: 0.1, alpha: 0.7, seed: 9 }); c.restore(); }
    const y = 1362, hop = up * 0.6; c.fillStyle = C.graphite; c.beginPath(); c.ellipse(X, y - 180 - hop * 0.3, 205, 196, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(X, y - 420 - hop, 158, 142, 0, 0, 7); c.fill(); L.strokes(c, (d) => { d.ellipse(X, y - 180 - hop * 0.3, 205, 196, 0, 0, 7); }, [X - 205, y - 376, 410, 392], '#555B61', { angle: 80, width: 11, gap: 0.55, vary: 0.12, alpha: 0.75, seed: 10 });
    oval(c, X, y - 160 - hop * 0.3, 112, 124, '#D5D3C4'); for (const k of [-1, 1]) { const o = 1 - wink(t, 0.9); oval(c, X + k * 62, y - 438 - hop, 31, 31 * o + 2, '#FFF8E4'); oval(c, X + k * 62 - 10, y - 434 - hop, 13, 15 * o + 1, C.graphite); oval(c, X + k * 96, y - 378 - hop, 27, 17, 'rgba(222,90,66,0.75)'); oval(c, X + k * 92, y - 12, 78, 30, '#2C3034'); oval(c, X + k * 142, y - 250 - up * 2.2, 44, 80, '#2C3034', -k * (0.5 + up * 0.02)); }
    oval(c, X, y - 388 - hop, 20, 14, '#D98A7E'); c.fillStyle = '#FFF8E4'; c.fillRect(X - 17, y - 358 - hop, 15, 30); c.fillRect(X + 2, y - 358 - hop, 15, 30);
    c.strokeStyle = '#E58C86'; c.lineCap = 'round'; c.lineWidth = 44; c.beginPath(); for (let i = 0; i <= 20; i++) { const px = 250 + i * 15 + 14 * swing(q), py = 1488 + Math.sin(i * 0.5 + Math.PI * q) * 21; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); const wx = 550 + 14 * swing(q), wy = 1488 + Math.sin(10 + Math.PI * q) * 21; oval(c, wx + 2, wy - 8, 6, 8, C.graphite); oval(c, wx + 17, wy - 6, 5, 7, C.graphite);
  } };
}

// ---------- 6. cubist: a dancing flamingo ----------
function cubist() {
  const C = L.colours('cubist');
  const back = L.sprite(W, H, (c) => {
    c.fillStyle = C.cobalt; c.fillRect(0, 0, W, H); c.fillStyle = C.cream; c.fillRect(120, 0, 210, 1300); poly(c, [[120, 0], [176, 0], [176, 1300], [120, 1300]], '#CDB586');
    poly(c, [[0, 1290], [W, 1240], [W, H], [0, H]], C.deep); poly(c, [[W, 40], [W, 900], [430, 1268], [330, 1276], [330, 980]], C.deep); // one hard diagonal shadow
    poly(c, [[60, 1420], [930, 1390], [1040, 1640], [130, 1700]], C.cream); for (let i = 0; i < 5; i++) { const x = 130 + i * 178, y = 1436 - i * 6; poly(c, [[x, y], [x + 118, y - 5], [x + 92, y + 214]], i % 2 ? C.tomato : C.black); } poly(c, [[930, 1390], [1040, 1640], [700, 1664], [815, 1394]], 'rgba(20,19,26,0.35)'); // a rug
    L.strokes(c, (d) => d.rect(120, 0, 210, 1290), [120, 0, 210, 1290], C.cream, { angle: 89, width: 26, gap: 0.5, vary: 0.05, alpha: 0.7 });
  });
  const walk = (a, b, k) => a.map(([x, y], i) => [lerp(x, b[i][0], k), lerp(y, b[i][1], k)]);
  return { back, live(c, q, t) {
    const k = (swing(q) + 1) / 2, up = beat(q) * 24, X = 760, Y = 905 - up, kick = Math.max(0, swing(q)), kick2 = Math.max(0, -swing(q));
    for (const [hx, l, s] of [[X - 40, kick, -1], [X + 50, kick2, 1]]) { const knee = [hx + s * (30 + l * 130), 1120 - up * 0.5 - l * 60], foot = [hx + s * l * 190 - 10, 1346 - l * 130]; c.strokeStyle = C.black; c.lineWidth = 19; c.lineJoin = 'miter'; c.lineCap = 'butt'; c.beginPath(); c.moveTo(hx, Y + 120); c.lineTo(...knee); c.lineTo(...foot); c.stroke(); poly(c, [[foot[0] - 78, foot[1] + 14], [foot[0] + 12, foot[1] - 16], [foot[0] + 24, foot[1] + 14]], C.black); }
    poly(c, [[X + 120, Y - 90], [X + 330, Y - 210 + kick * 50], [X + 280, Y - 60], [X + 345, Y + 10 + kick * 40], [X + 170, Y + 60]], C.black); // tail
    poly(c, [[X - 190, Y - 20], [X - 60, Y - 150], [X + 180, Y - 120], [X + 250, Y + 10], [X + 90, Y + 160], [X - 110, Y + 130]], C.tomato); poly(c, [[X + 20, Y - 140], [X + 180, Y - 120], [X + 250, Y + 10], [X + 90, Y + 160], [X - 20, Y + 146]], '#9E1620');
    const w = 60 * k; poly(c, [[X - 90, Y - 70], [X + 110, Y - 96 - w], [X + 236, Y - 30 - w * 1.6], [X + 60, Y + 66]], C.coral);
    const a = [[X - 150, Y - 70], [X - 330, Y - 210], [X - 120, Y - 370], [X - 215, Y - 520]], b = [[X - 150, Y - 70], [X - 60, Y - 250], [X - 290, Y - 360], [X - 130, Y - 535]], n = walk(a, b, k); // the neck folds the other way on every beat
    const seg = (i, w0, w1, col) => { const [p, o] = [n[i], n[i + 1]], d = Math.hypot(o[0] - p[0], o[1] - p[1]), nx = -(o[1] - p[1]) / d, ny = (o[0] - p[0]) / d; poly(c, [[p[0] + nx * w0, p[1] + ny * w0], [o[0] + nx * w1, o[1] + ny * w1], [o[0] - nx * w1, o[1] - ny * w1], [p[0] - nx * w0, p[1] - ny * w0]], col); };
    oval(c, n[0][0] + 14, n[0][1] + 8, 62, 62, C.tomato); seg(0, 62, 46, C.tomato); seg(1, 48, 40, '#9E1620'); seg(2, 42, 38, C.tomato); for (const [i, r] of [[1, 47], [2, 41]]) oval(c, n[i][0], n[i][1], r, r, C.tomato);
    const [hx, hy] = n[3]; c.save(); c.translate(hx, hy); c.rotate(-0.16 + 0.3 * k);
    poly(c, [[-92, -14], [-30, -112], [74, -104], [104, -6], [40, 62], [-54, 52]], C.tomato); poly(c, [[22, -108], [74, -104], [104, -6], [40, 62], [8, 58]], '#9E1620');
    poly(c, [[-84, -22], [-196, 26], [-186, 74], [-58, 46]], C.cream); poly(c, [[-196, 26], [-232, 122], [-166, 76], [-186, 74]], C.black); poly(c, [[-186, 74], [-58, 46], [-62, 66], [-166, 84]], C.coral);
    const o = 1 - wink(t, 2.2); poly(c, [[-66, -40], [-18, -40 - 36 * o], [30, -40], [-18, -40 + 28 * o]], C.cream); oval(c, -28, -41, 13, 15 * o + 1, C.black); poly(c, [[40, -106], [66, -176], [80, -102]], C.black); poly(c, [[62, -104], [118, -160], [102, -84]], C.black); c.restore();
  } };
}

// ---------- the book ----------
const ORDER = ['glaze', 'linocut', 'grainy', 'pastel', 'cutaway', 'cubist'], MAKE = { glaze, linocut, grainy, pastel, cutaway, cubist };
const DANCE = [ // what Inch does on each page, in beats; every one starts and ends standing
  (q) => ({ arms: [1.2 + 1.3 * beat(q), -1.2 - 1.3 * beat(q)], lean: 0.1 * swing(q), mood: 'happy', jump: beat(q) * 34 }),
  (q) => ({ arms: q < 3 ? 'up' : 'wave', lean: 0.06 * swing(q), mood: 'amazed', jump: q < 3 ? beat(q) * 20 : 0 }),
  (q) => ({ arms: 'cheer', lean: 0.05 * swing(q), mood: 'happy', jump: beat(q) * 70 }),
  (q) => ({ arms: q < 4 ? 'hug' : [0.5, -1.9], lean: 0.12 * swing(q), mood: q < 2 ? 'scared' : 'happy', jump: beat(q) * 16 }),
  (q) => ({ arms: [0.4 + 2.2 * (swing(q) > 0), -0.4 - 2.2 * (swing(q) < 0)], lean: 0.1 * swing(q), mood: 'amazed', jump: beat(q) * 40 }),
  (q) => ({ arms: [1.55 + 0.9 * swing(q), -1.55 + 0.9 * swing(q)], lean: 0.2 * swing(q), mood: 'proud', jump: beat(q) * 24 }),
];
const LOOKS_AT = [[0.9, -0.5], [0.8, -0.9], [0.3, -1], [0.8, -0.8], [0.9, -0.9], [0.8, -0.7]];

export default async function () {
  const pages = ORDER.map((n) => MAKE[n]()), T = ORDER.length * PAGE * B;
  const tear = (() => { const r = rng(2), a = [], b = []; for (let y = -20; y <= H + 20; y += 17) { a.push([-11 + (r() - 0.5) * 13, y]); b.push([11 + (r() - 0.5) * 13, y]); } return [...a, ...b.reverse()]; })();
  function inch(c, i, q, t, dx, skin) { // dx: how far the page has slid
    const d = DANCE[i](q), go = inv(LEAP, PAGE, q), down = Math.exp(-q * 5), sit = Math.sin(Math.PI * inv(LEAP - 0.9, LEAP + 0.1, q)) * 0.24, air = Math.sin(Math.PI * go), calm = 1 - inv(LEAP - 0.7, LEAP, q);
    const y = G - (q < LEAP ? d.jump * calm * inv(0.3, 1, q) : 0) - air * 430, leap = go > 0;
    c.save(); c.translate(HOME + dx, y - 165); if (leap) c.rotate(ease.inOut(go) * 6.2832); c.translate(-(HOME + dx), -(y - 165));
    drawInch(c, { skin, x: HOME + dx, y, size: 330, t, mood: leap ? 'amazed' : d.mood, arms: leap ? [1.4 + air, -1.4 - air] : d.arms, look: leap ? [1, 0] : LOOKS_AT[i], lean: leap ? 0 : d.lean * calm, squash: 1 - 0.3 * down * Math.cos(q * 9) - sit + 0.12 * air, blink: q > 1 && !leap ? wink(t) : 0, shadow: false });
    c.restore();
  }
  function draw(c, t) {
    const at = (((t + 1e-6) / B) / PAGE) % 6, i = Math.floor(at), q = (at - i) * PAGE, slide = ease.inOut(inv(LEAP, PAGE, q)) * W;
    const near = 1 + (q < LEAP ? 0.13 * Math.sin(Math.PI * (q / LEAP)) ** 2 + 0.012 * beat(q) * inv(LEAP, LEAP - 0.5, q) : 0); // leans in, and is back before the leap
    for (const k of slide > 0 ? [0, 1] : [0]) {
      const n = (i + k) % 6, x = k * W - slide, name = ORDER[n];
      c.save(); c.beginPath(); c.rect(x, 0, W, H); c.clip(); c.translate(x + W / 2, 1000); c.scale(near, near); c.translate(-W / 2, -1000);
      c.drawImage(pages[n].back, 0, 0); pages[n].live(c, k ? q - PAGE : q, t); inch(c, i, q, t, k ? slide - W : slide, name);
      c.restore(); L.finish(c, name, t, x, x + W);
    }
    if (slide > 0) { c.save(); c.translate(W - slide, 0); poly(c, tear, '#FFFDF4'); c.restore(); }
  }
  // our own tune: one line of it for every page, over C, A minor, F, D minor, G and G again
  const CHORD = [[72, 76, 79, 84], [69, 72, 76, 81], [72, 77, 81, 84], [74, 77, 81, 86], [71, 74, 79, 83], [74, 79, 83, 86]], BASS = [48, 45, 53, 50, 55, 43];
  const LINE = [[0, 0], [1, 2], [1.5, 1], [2, 2], [3, 3], [4, 2], [4.5, 1], [5, 2], [6, 0]], OTHER = [[0, 3], [1, 2], [1.5, 2], [2, 1], [3, 2], [4, 0], [4.5, 1], [5, 2], [6, 3]];
  const cues = ORDER.flatMap((name, i) => { const s = i * PAGE, at = (b, type, o) => ({ t: (s + b) * B, type, ...o }), high = CHORD[(i + 1) % 6][0]; return [
    ...(i % 2 ? OTHER : LINE).map(([b, n]) => at(b, 'note', { note: CHORD[i][n], d: b === 6 ? 1.4 : 0.9, gain: 0.95, pan: (n - 1.5) * 0.15 })),
    ...[0, 2, 4, 6].map((b) => at(b, 'note', { note: BASS[i] + (b % 4 ? 7 : 0), d: 1, soft: true, gain: 0.6 })), ...[1, 3, 5, 7].flatMap((b) => CHORD[i].slice(0, 3).map((n) => at(b, 'note', { note: n - 12, d: 0.5, soft: true, gain: 0.17 }))),
    ...[7, 7.33, 7.66].map((b, k) => at(b, 'note', { note: high - 5 + k * 2, d: 0.4, gain: 0.55 })), ...[1, 3, 5].map((b) => at(b, 'tick', { pitch: 1.3, gain: 0.28 })),
    at(0, 'impact', { size: 0.3, gain: 0.3 }), at(0.02, 'pop', { pitch: 0.9 + i * 0.06, gain: 0.45 }), at(LEAP, 'whoosh', { d: 0.6, up: true, peak: 0.6, lo: 400, hi: 2800, gain: 0.3 }), at(LEAP + 0.5, 'paper', { d: 0.4, gain: 0.3 }),
  ]; });
  return { draw, duration: T, cues, sections: [{ t: 0, pad: 0, bass: 0, arp: 0, drums: 0 }], vignette: 0, grain: 0.012, captions: false, shutter: () => 1 };
}

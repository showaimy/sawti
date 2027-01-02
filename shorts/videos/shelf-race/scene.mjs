// A toy race in the glaze look (shiny ceramic toys seen from near): a duck, a frog, a snail and a beetle on four shelves.
// Plain fun, no claim of truth: the speeds are made up. The hill is shown in the first shot, so the surprise is fair:
// a beetle that curls into a ball goes down a hill faster than a frog can hop. Inch measures the photo finish with his tape.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import { film } from '../../engine/lib/shots.mjs';
import * as L from '../../engine/lib/looks.mjs';
const { W, H, lerp, inv, ease, kf, rng, text, mix } = K;
const C = L.colours('glaze'), DARK = '#3D1236';
const frac = (x) => x - Math.floor(x), smooth = (a, b, x) => { const t = inv(a, b, x); return t * t * (3 - 2 * t); };
const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };
const wink = (t, a = 0) => { const p = (t + a) % 2.9; return p > 2.72 ? Math.sin(((p - 2.72) / 0.18) * Math.PI) : 0; };

const LANES = [{ y: 640, s: 0.82 }, { y: 880, s: 0.9 }, { y: 1115, s: 1.0 }, { y: 1345, s: 1.08 }], KS = 0.92;
const START = 260, FIN = 6300, HILL = [3000, 3700, 4700], HH = 150;
const hill = (x) => (x < HILL[0] || x > HILL[2] ? 0 : x < HILL[1] ? HH * smooth(HILL[0], HILL[1], x) : HH * (1 - smooth(HILL[1], HILL[2], x)));
const slope = (x) => Math.atan2(hill(x + 6) - hill(x - 6), 12) * -1;

// ---------- who is where: keyframes of (time, x), linear between them; the beetle curls up at the top of the hill ----------
const P = {
  duck: [[0, 300], [4.9, 300], [6.8, 1300], [9.5, 2000], [12, 2700], [13.8, 3250], [15.3, 3600], [17.5, 4500], [19.3, 5400], [21.3, 6300], [21.9, 6420], [30, 6420]],
  frog: [[0, 300], [4.9, 300], [6.4, 800], [7.5, 1450], [10, 2400], [11.7, 3000], [13.2, 3700], [15.3, 4350], [17.2, 5300], [19.2, 6270], [19.5, 6320], [30, 6320]],
  snail: [[0, 300], [4.9, 300], [12, 2000], [15.3, 2800], [17.5, 3700], [19.2, 4700], [22, 5800], [24.5, 6300], [30, 6300]],
  beetle: [[0, 300], [4.9, 300], [8, 1100], [11, 2100], [13, 2900], [15.3, 3700], [17, 5000], [19.1, 6300], [19.7, 6500], [30, 6500]],
};
const X = (n, t) => kf(t, P[n].map(([a, b]) => [a, b, 'linear']));
const WHO = ['duck', 'frog', 'snail', 'beetle'];
const leader = (t) => Math.max(...WHO.map((n) => X(n, t)));

// ---------- the four toys, each painted once ----------
const egg = (d) => { d.ellipse(150, 190, 100, 80, 0, 0, 7); };
const duckS = L.sprite(320, 300, (c) => {
  L.ball(c, (d) => d.ellipse(70, 160, 40, 28, -0.5, 0, 7), 70, 150, 40, C.egg, { shade: '#7A3A12', dark: 0.5 });
  L.ball(c, egg, 150, 170, 120, C.egg, { shade: '#7A3A12', dark: 0.55, light: 0.3 }); L.wet(c, egg, 150, 170, 110, { speckle: '#8A4A12', n: 60, seed: 3 });
  L.ball(c, (d) => d.ellipse(130, 185, 56, 36, 0.3, 0, 7), 120, 175, 56, '#E2A11A', { shade: '#7A3A12', dark: 0.5 });
  L.ball(c, null, 212, 104, 62, C.egg, { shade: '#7A3A12', dark: 0.55, light: 0.3 }); L.wet(c, null, 212, 104, 62, { n: 30, seed: 5 });
  L.ball(c, (d) => d.ellipse(272, 124, 38, 17, 0.1, 0, 7), 266, 118, 38, C.caramel, { shade: '#4A1A08', dark: 0.5 });
  oval(c, 184, 128, 16, 10, 'rgba(219,63,134,0.5)');
});
const frogS = L.sprite(340, 270, (c) => {
  const body = (d) => d.ellipse(170, 175, 125, 88, 0, 0, 7);
  L.ball(c, body, 170, 160, 130, C.mint, { shade: '#0E4A3F', dark: 0.6, light: 0.3 }); L.wet(c, body, 170, 165, 120, { speckle: '#1E6F5C', n: 80, seed: 2 });
  L.ball(c, (d) => d.ellipse(190, 205, 80, 44, 0, 0, 7), 190, 200, 80, '#C7EEDF', { shade: '#0E4A3F', dark: 0.2 });
  for (const x of [120, 232]) L.ball(c, null, x, 96, 46, C.mint, { shade: '#0E4A3F', dark: 0.6, light: 0.3 });
  c.strokeStyle = DARK; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(250, 150, 42, 0.35, 1.25); c.stroke();
  oval(c, 272, 150, 6, 4, DARK);
});
const snailS = L.sprite(380, 300, (c) => {
  L.tube(c, [[20, 262], [110, 268], [220, 262], [290, 240]], 72, 56, C.pink, { shade: '#5A0E3C', light: 0.4, dark: 0.55 });
  L.ball(c, null, 300, 226, 52, C.pink, { shade: '#5A0E3C', dark: 0.55, light: 0.35 });
  L.tube(c, [[296, 190], [300, 150], [310, 120], [312, 100]], 16, 12, C.pink, { shade: '#5A0E3C' }); L.tube(c, [[320, 196], [336, 160], [350, 132], [356, 116]], 16, 12, C.pink, { shade: '#5A0E3C' });
  const sh = (d) => d.arc(140, 176, 104, 0, 7);
  L.ball(c, sh, 140, 176, 110, C.lilac, { shade: '#3E2A66', dark: 0.6, light: 0.3 }); L.wet(c, sh, 140, 176, 104, { speckle: '#5B3E94', n: 50, seed: 8 });
  c.strokeStyle = '#6B4BA8'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); for (let a = 0; a < 15; a += 0.2) { const r = 6 + a * 6; c.lineTo(140 + Math.cos(a) * r, 176 + Math.sin(a) * r); } c.stroke();
});
const dome = (d) => { d.moveTo(28, 215); d.bezierCurveTo(28, 40, 272, 40, 272, 215); d.closePath(); };
const beetleS = L.sprite(340, 270, (c) => {
  L.ball(c, (d) => d.ellipse(268, 200, 52, 46, 0, 0, 7), 262, 190, 52, C.caramel, { shade: '#4A1A08', dark: 0.5, light: 0.3 });
  L.ball(c, dome, 150, 140, 135, C.petrol, { shade: '#04202A', dark: 0.6, light: 0.35 }); L.wet(c, dome, 150, 140, 125, { speckle: '#0A3442', n: 70, seed: 6 });
  c.strokeStyle = '#04202A'; c.lineWidth = 6; c.beginPath(); c.moveTo(150, 60); c.lineTo(150, 215); c.stroke();
});
const ballS = L.sprite(300, 300, (c) => { L.ball(c, null, 150, 150, 135, C.petrol, { shade: '#04202A', dark: 0.6, light: 0.35 }); L.wet(c, null, 150, 150, 128, { speckle: '#0A3442', n: 70, seed: 7 }); c.strokeStyle = '#04202A'; c.lineWidth = 6; c.beginPath(); c.arc(150, 150, 135, -1.2, 1.2); c.stroke(); });
const fur = L.sprite(190, 170, (c) => L.fur(c, 95, 85, 70, 60, C.pink, { n: 900, long: 0.5 }));

const eye = (c, x, y, r, iris, t, look = [0.7, 0]) => L.glassEye(c, x, y, r, iris, { look, lid: wink(t, x * 0.01), skin: C.petrol });

/** A toy stands on (x, y) with feet at y; k is its size. */
function toy(c, who, x, y, k, t, rot = 0) {
  const eager = t < 4.9 ? -Math.abs(Math.sin(t * 6 + WHO.indexOf(who) * 1.3)) * 80 * k : 0;
  c.save(); c.translate(x, y + eager); c.rotate(rot + (t < 4.9 ? Math.sin(t * 6 + WHO.indexOf(who)) * 0.05 : 0)); c.scale(k, k);
  const ph = X(who, t);
  if (who === 'duck') {
    const run = t > 4.9 && ph < 6300, rock = run ? Math.sin(ph / 22) * 0.07 : Math.sin(t * 6) * 0.02; c.rotate(rock);
    for (const s of [0, 1]) oval(c, 120 + s * 55 + (run ? Math.sin(ph / 22 + s * 3.14) * 24 : 0), -10, 34, 13, C.caramel);
    c.translate(-160, -290); c.drawImage(duckS, 0, 0); eye(c, 230, 96, 17, C.petrol, t);
  } else if (who === 'frog') {
    const f = frac(ph / 330), moving = t > 5.2 && ph < 6300, h = moving ? 4 * f * (1 - f) : 0, sq = moving ? (f < 0.12 ? 0.85 : f > 0.92 ? 0.88 : 1 + h * 0.1) : 1 + 0.03 * Math.sin(t * 5);
    c.translate(0, moving ? -h * 150 : 0); c.scale(1 / Math.sqrt(sq), sq);
    L.ball(c, (d) => d.ellipse(-20, -30, 75, 34, moving ? -0.3 * (1 - h) : 0, 0, 7), -20, -30, 75, C.mint, { shade: '#0E4A3F', dark: 0.6 });
    c.translate(-170, -262); c.drawImage(frogS, 0, 0); eye(c, 120, 84, 30, C.petrol, t, [0.6, 0.1]); eye(c, 232, 84, 30, C.petrol, t, [0.6, 0.1]);
  } else if (who === 'snail') {
    const sl = 1 + 0.04 * Math.sin(t * 3); c.scale(sl, 1 / sl); c.translate(-190, -282); c.drawImage(snailS, 0, 0); eye(c, 312, 96, 22, C.petrol, t); eye(c, 356, 112, 22, C.petrol, t);
  } else {
    const rolling = t >= 15.3 && ph < 6600;
    if (rolling) { const ang = ph / 135; c.translate(0, -135 * 0.95); c.save(); c.rotate(ang); c.translate(-150, -150); c.drawImage(ballS, 0, 0); c.restore();
      c.fillStyle = C.mint; for (let i = 0; i < 5; i++) { const a = ang + i * 1.256; const px = Math.cos(a) * 92, py = Math.sin(a) * 92; if (Math.cos(a - 0.4) > -0.2) { c.save(); c.globalAlpha = 0.5 + 0.5 * Math.cos(a - 0.4); oval(c, px, py, 20, 20, C.mint); c.restore(); } }
      eye(c, 28, -150, 24, C.mint, t, [1, 0.1]); eye(c, 96, -146, 24, C.mint, t, [1, 0.1]); c.strokeStyle = DARK; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(64, -120, 22, 0.3, 2.8); c.stroke();
    } else { c.rotate(Math.sin(ph / 30) * 0.03); for (let i = 0; i < 3; i++) oval(c, -70 + i * 70 + Math.sin(ph / 18 + i * 2) * 12, -10, 16, 13, C.caramel); c.translate(-160, -250); c.drawImage(beetleS, 0, 0);
      c.fillStyle = C.mint; for (const [a, b, r] of [[80, 120, 22], [140, 90, 22], [215, 125, 22], [110, 170, 18], [190, 175, 18]]) oval(c, a, b, r, r, C.mint);
      eye(c, 265, 178, 22, C.mint, t, [1, 0.1]); }
  }
  c.restore();
}

// ---------- the track ----------
const bokeh = L.sprite(W * 2, H, (c) => {
  c.filter = 'blur(26px)'; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#B79BD6'); g.addColorStop(1, '#7F5FA8'); c.fillStyle = g; c.fillRect(-60, -60, W * 2 + 120, H + 120);
  const r = rng(5); for (let i = 0; i < 20; i++) L.ball(c, null, r() * W * 2, 60 + r() * 1300, 60 + r() * 120, [C.mint, C.egg, C.petrol, '#F6A9CC', C.pink][i % 5], {});
  c.filter = 'none';
});
const board = (c, cx, z) => { // the shelf edge under the lanes, so a far camera still stands on something
  const y0 = LANES[3].y + 96; const g = c.createLinearGradient(0, y0, 0, y0 + 1400); g.addColorStop(0, '#9A4F1A'); g.addColorStop(1, '#4A1E08'); c.fillStyle = g; c.fillRect(cx - 2400, y0, 4800, 1400);
  c.fillStyle = 'rgba(255,230,200,0.6)'; c.fillRect(cx - 2400, y0 - 2, 4800, 8);
};
function lane(c, i, cx, z, t) {
  const { y, s } = LANES[i], x0 = cx - 700 / z, x1 = cx + 700 / z;
  c.beginPath(); c.moveTo(x0, y + 90 * s); for (let x = Math.floor(x0 / 20) * 20; x <= x1; x += 20) c.lineTo(x, y - hill(x) * s); c.lineTo(x1, y + 90 * s); c.closePath();
  const g = c.createLinearGradient(0, y - HH * s, 0, y + 90 * s); g.addColorStop(0, '#F1B36A'); g.addColorStop(0.35, '#C9792F'); g.addColorStop(1, '#7A3A12'); c.fillStyle = g; c.fill();
  c.save(); c.clip(); c.strokeStyle = 'rgba(90,40,10,0.35)'; c.lineWidth = 4; for (let x = Math.floor(x0 / 200) * 200; x <= x1; x += 200) { c.beginPath(); c.moveTo(x, y - HH * s - 10); c.lineTo(x - 30, y + 100 * s); c.stroke(); } c.restore();
  c.strokeStyle = 'rgba(255,240,215,0.85)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); for (let x = Math.floor(x0 / 20) * 20; x <= x1; x += 20) c[x === Math.floor(x0 / 20) * 20 ? 'moveTo' : 'lineTo'](x, y - hill(x) * s + 3); c.stroke();
}
const confetti = (c, q, x0, y0) => { const r = rng(9); for (let i = 0; i < 40; i++) { const a = -1.9 + r() * 1.5 + (i % 2 ? 0 : 0), v = 500 + r() * 700, px = x0 + Math.cos(a) * v * q + (r() - 0.5) * 300 * q, py = y0 + Math.sin(a) * v * q + 900 * q * q; if (py < 2300) L.ball(c, null, px, py, 10 + r() * 12, [C.egg, C.mint, C.pink, C.lilac, '#FFFFFF'][i % 5], {}); } };

export default async function ({ timing, beat }) {
  const T = timing.duration, G = beat.c.words[1].start - 0.05;
  const ink = (c, t, x, y, o) => drawInch(c, { t, size: 300, blink: wink(t, 2) * 0.9, ...o });
  function world(c, t, z, cx, cy, extra) {
    c.drawImage(bokeh, -((cx * 0.06) % W), 0); if (cx * 0.06 % W > W) c.drawImage(bokeh, W, 0);
    c.save(); c.translate(540, 900); c.scale(z, z); c.translate(-cx, -cy);
    board(c, cx, z);
    // start line, finish tape
    c.fillStyle = 'rgba(255,255,255,0.7)'; for (const i of [0, 1, 2, 3]) c.fillRect(START, LANES[i].y - 4, 16, 64 * LANES[i].s);
    for (let i = 0; i < 4; i++) lane(c, i, cx, z, t);
    const broke = t > 19.12;
    // the runners, back to front
    for (let i = 0; i < 4; i++) { const n = WHO[i], x = X(n, t), s = LANES[i].s, y = LANES[i].y - hill(x) * s;
      if (n === 'snail' && x > 320) { c.save(); c.strokeStyle = 'rgba(255,240,250,0.55)'; c.lineWidth = 10 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(300, LANES[i].y - hill(300) * s - 2); for (let q = 320; q <= x - 40; q += 40) c.lineTo(q, LANES[i].y - hill(q) * s - 2); c.stroke(); c.restore(); }
      toy(c, n, x, y + 4, KS * s, t, slope(x)); }
    // the finish: a long yellow tape, broken at 19.1
    const tape = (x, y0, y1, a) => { const g = c.createLinearGradient(x - 14, 0, x + 14, 0); g.addColorStop(0, '#D99E00'); g.addColorStop(0.5, '#FFD426'); g.addColorStop(1, '#C58F00'); c.fillStyle = g; c.fillRect(x - 14, y0, 28, y1 - y0); c.fillStyle = '#3B2A05'; for (let y = y0; y < y1; y += 22) c.fillRect(x + 1, y, y % 66 < 22 ? 13 : 7, 4); };
    if (!broke) tape(FIN + 40, 520, 1430); else { const q = t - 19.12, f = ease.out(inv(0, 0.5, q)); c.save(); c.translate(FIN + 40, 520); c.rotate(-0.35 * f); tape(0, 0, 150); c.restore(); c.save(); c.translate(FIN + 40, 1430); c.rotate(0.35 * f); tape(0, -150, 0); c.restore(); confetti(c, Math.min(1.6, q), FIN + 40, 1100); }
    extra?.(c);
    c.restore();
  }
  const cam = [[1, 540, 900]], shot = (t, size, fn) => ({ t, size, cam, draw: (c, tt, k) => fn(c, tt, k) });
  const tail = (t) => Math.min(...WHO.map((n) => X(n, t)));
  const { draw, shots } = film(T, [
    shot(0, 'wide', (c, t) => { // the start line: all four are ready, Inch drops his hand to start them
      const go = t > G; world(c, t, 1.0 + 0.16 * Math.exp(-t * 2.2), 590, 920, (c) => {
        c.save(); L.ball(c, (d) => d.roundRect(820, 480, 190, 110, 24), 910, 520, 120, C.pink, { shade: '#5A0E3C', dark: 0.5 }); c.restore();
        ink(c, t, 0, 0, { x: 915, y: 482, mood: go ? 'happy' : 'proud', arms: go ? 'wave' : 'up', look: [-1, 0.3], shadow: false, squash: go ? 1 : 1 - 0.12 * Math.abs(Math.sin(t * 6)), lean: 0.12 * Math.sin(t * 6) });
      });
    }),
    shot(beat.c.end + 0.6, 'medium', (c, t) => world(c, t, 1.3, leader(t) - 120, 1000)),
    shot(8.0, 'close', (c, t) => world(c, t, 1.75, X('frog', t) - 150, 930)),
    shot(11.5, 'wide', (c, t) => world(c, t, 0.62, (leader(t) + tail(t)) / 2 + 200, 1050)),
    shot(15.3, 'medium', (c, t) => world(c, t, 1.28, X('beetle', t) + 60, 1130)),
    shot(19.3, 'wide', (c, t) => world(c, t, 0.95, 6120 + 40 * Math.sin(t), 930, (c) => {
      ink(c, t, 0, 0, { x: FIN + 340, y: LANES[2].y + 30, mood: 'happy', arms: 'cheer', look: [-0.8, 0], squash: 1 + 0.06 * Math.sin(t * 9), lean: 0.05 * Math.sin(t * 7) });
    })),
    shot(21.7, 'close', (c, t) => {
      const bn = X('beetle', t) + 125 * KS * 1.08, fn = X('frog', t) + 86 * KS * 0.9;
      world(c, t, 1.2, 6600, 1010, (c) => {
        c.save(); c.setLineDash([14, 12]); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 6; for (const x of [fn, bn]) { c.beginPath(); c.moveTo(x, 500); c.lineTo(x, 1440); c.stroke(); } c.setLineDash([]);
        const k = ease.out(inv(22.0, 22.6, t)), x0 = fn, x1 = lerp(fn, bn, k), g = c.createLinearGradient(0, 1020, 0, 1070); g.addColorStop(0, '#FFE066'); g.addColorStop(1, '#E3A800'); c.fillStyle = g; c.fillRect(x0, 1016, x1 - x0, 50);
        c.fillStyle = '#3B2A05'; for (let x = x0 + 12; x < x1; x += 18) c.fillRect(x, 1016, 4, (x - x0) % 54 < 18 ? 28 : 16); c.restore();
        ink(c, t, 0, 0, { x: bn + 190, y: 1200, mood: t > 22.7 ? 'amazed' : 'proud', arms: 'point', look: [-1, 0.2], shadow: false });
        // a tiny snail arrives at the end of the tape of the last round, cheering
      });
    }),
  ]);
  const at = (t, type, o = {}) => ({ t, type, ...o });
  const cues = [
    at(0.05, 'pop', { pitch: 1.2, gain: 0.5 }), ...[0, 1, 2, 3].map((i) => at(beat.b.words[i].start, 'note', { note: 72 + i * 2, d: 0.4, gain: 0.6 })), at(G - 0.02, 'chime', { note: 79, chord: [0, 4, 7, 12], d: 1.2, gain: 0.5 }), at(G, 'whoosh', { d: 0.5, up: true, peak: 0.4, lo: 400, hi: 3000, gain: 0.35 }),
    ...Array.from({ length: 9 }, (_, i) => at(8.2 + i * 0.46, 'pop', { pitch: 0.7 + (i % 3) * 0.1, gain: 0.3 })), at(7.2, 'note', { note: 84, d: 0.3, gain: 0.5 }),
    at(11.6, 'riser', { d: 1.2, note: 55, gain: 0.25 }), at(15.3, 'whoosh', { d: 0.6, up: false, peak: 0.3, lo: 500, hi: 3200, gain: 0.35 }), ...Array.from({ length: 6 }, (_, i) => at(15.5 + i * 0.55, 'tick', { pitch: 1 + i * 0.08, gain: 0.3 })),
    at(19.12, 'stamp', { gain: 0.5 }), at(19.14, 'chime', { note: 84, chord: [0, 4, 7, 12, 16], d: 2.0, gain: 0.55 }), at(19.15, 'bubbles', { d: 1.6, n: 18, gain: 0.5 }), at(22.2, 'tick', { pitch: 1.3, gain: 0.5 }), at(22.5, 'note', { note: 88, d: 0.5, gain: 0.5 }),
  ];
  const sections = [{ t: 0, pad: 0.5, bass: 0.5, arp: 0.3, drums: 0.2 }, { t: G, pad: 0.8, bass: 0.9, arp: 0.9, drums: 0.7 }, { t: 11.5, pad: 0.5, bass: 0.6, arp: 0.4, drums: 0.3 }, { t: 15.3, pad: 0.8, bass: 0.9, arp: 1, drums: 0.8 }, { t: 19.3, pad: 0.8, bass: 0.6, arp: 0.7, drums: 0.4 }];
  return { draw, shots, cues, sections, vignette: 0.1, grain: 0.02, captions: { y: 1476, x: 540, size: 96, max: 880 }, shutter: () => 1 };
}

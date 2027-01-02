// Which toy is different? A game in the pastel look (chalk on black paper): three rounds, easy to hard, then a funny last one.
// Round 1: five blue chicks and one pink. Round 2: eight smooth brick-red bears and one scribbly. Round 3: seven orange ducks and Inch, who stands very still.
// Nothing here is a fact: it is a game. Every answer is really in the picture and is shown (the odd toy hops, the others stay still).
// Each round is two shots: the row of toys and the countdown, then a close shot of the odd one jumping for joy.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import { film } from '../../engine/lib/shots.mjs';
import * as L from '../../engine/lib/looks.mjs';
const { W, H, lerp, inv, smooth, ease, text, rng, createCanvas } = K;
const C = L.colours('pastel'), PLUM = '#0B0D12';
const blink = (t, a = 0) => { const p = (t + a) % 2.9; return p > 2.75 ? Math.sin(((p - 2.75) / 0.15) * Math.PI) : 0; };
const wash = (c, x, y, w, h, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, h); };
const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };

// ---------- the toys: chalk shapes on black paper, drawn once at double size, 300 x 340, feet at (150, 322) ----------
const TW = 300, TH = 340, SS = 2, FOOT = 322, CREAM = '#F7E6CC';
const dark = (col, k = 0.55) => K.mix(col, '#000000', k);
function chalk(c, path, box, col, o = {}) { c.save(); c.beginPath(); path(c); c.clip(); c.fillStyle = dark(col); c.fillRect(0, 0, TW, TH); c.restore(); L.strokes(c, path, box, col, { angle: -40, width: 17, gap: 0.1, vary: 0.2, seed: 3, ...o }); }
const egg = (cx, cy, rx, ry) => (d) => d.ellipse(cx, cy, rx, ry, 0, 0, 7);
function eyesAt(c, y, k = 1) { for (const s of [-1, 1]) { oval(c, 150 + s * 40, y, 24 * k, 26 * k, CREAM); oval(c, 150 + s * 40 + 2, y + 4, 12 * k, 14 * k, C.paper); oval(c, 150 + s * 40 - 3, y - 2, 4.5, 4.5, CREAM); } }
function toy(kind, col, { fuzzy = false } = {}) {
  return L.sprite(TW * SS, TH * SS, (c) => {
    c.scale(SS, SS);
    const limb = (x, y, rx, ry, rot, cc = col, seed = 9) => chalk(c, (d) => d.ellipse(x, y, rx, ry, rot, 0, 7), [x - rx, y - ry, rx * 2, ry * 2], cc, { width: 12, seed, angle: rot * 57 - 40 });
    limb(112, FOOT - 6, 30, 13, 0, C.brick); limb(188, FOOT - 6, 30, 13, 0, C.brick);
    if (kind === 'chick') {
      limb(48, 222, 24, 48, 0.4); limb(252, 222, 24, 48, -0.4);
      chalk(c, egg(150, 205, 106, 120), [44, 85, 212, 240], col, { angle: -50 });
      eyesAt(c, 168); chalk(c, (d) => { d.moveTo(120, 200); d.quadraticCurveTo(150, 178, 180, 200); d.quadraticCurveTo(150, 246, 120, 200); d.closePath(); }, [120, 180, 60, 66], C.orange, { width: 10, seed: 4 });
      chalk(c, egg(150, 84, 15, 24), [135, 60, 30, 48], col, { width: 9 });
    } else if (kind === 'duck') {
      limb(86, 245, 38, 28, 0.5);
      chalk(c, egg(150, 205, 108, 118), [42, 87, 216, 236], col, { angle: -50 }); limb(50, 232, 22, 42, 0.4); limb(250, 232, 22, 42, -0.4);
      eyesAt(c, 158); chalk(c, egg(150, 212, 56, 24), [94, 188, 112, 48], C.brick, { width: 10, seed: 6 });
    } else {
      for (const s of [-1, 1]) chalk(c, egg(150 + s * 80, 108, 42, 42), [150 + s * 80 - 42, 66, 84, 84], col, { width: 10, seed: 5, angle: 20 });
      chalk(c, egg(150, 215, 112, 108), [38, 107, 224, 216], col, { angle: -50 });
      if (fuzzy) { // a scribbled, spiky coat: short strokes all round the edge and over the body
        const r = rng(7); c.lineCap = 'round';
        for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = 0.55 + r() * 0.5, x = 150 + Math.cos(a) * 112 * d, y = 215 + Math.sin(a) * 108 * d, l = 14 + r() * 16; c.strokeStyle = K.mix(col, r() < 0.5 ? '#FFFFFF' : '#000000', 0.15 + r() * 0.3); c.lineWidth = 3.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a + (r() - 0.5)) * l, y + Math.sin(a + (r() - 0.5)) * l); c.stroke(); }
      }
      eyesAt(c, 176); chalk(c, egg(150, 226, 44, 34), [106, 192, 88, 68], CREAM, { width: 9, seed: 8 }); oval(c, 150, 214, 14, 10, C.paper);
    }
  });
}
const TOYS = {
  chickIce: toy('chick', C.ice), chickPink: toy('chick', C.pink),
  bear: toy('bear', C.brick), bearFuzz: toy('bear', C.brick, { fuzzy: true }),
  duck: toy('duck', C.orange),
};

// ---------- the places: black paper with wide strokes of chalk ----------
const PLACES = {
  shelf: L.sprite(W, H, (c) => { c.fillStyle = C.paper; c.fillRect(0, 0, W, H);
    L.strokes(c, null, [0, 0, W, 900], '#12304F', { angle: -14, width: 80, gap: 0.35, vary: 0.25, alpha: 0.5, seed: 4 });
    L.strokes(c, (d) => d.roundRect(600, 150, 330, 330, 30), [600, 150, 330, 330], C.navy, { angle: 20, width: 40, gap: 0.2, seed: 5 }); // a window
    L.strokes(c, (d) => d.ellipse(190, 330, 90, 90, 0, 0, 7), [100, 240, 180, 180], C.pink, { angle: -30, width: 30, gap: 0.2, alpha: 0.6, seed: 6 });
    L.strokes(c, null, [0, 1250, W, 670], '#12304F', { angle: -4, width: 60, gap: 0.3, vary: 0.2, alpha: 0.7, seed: 7 }); }),
  tray: L.sprite(W, H, (c) => { c.fillStyle = C.paper; c.fillRect(0, 0, W, H);
    L.strokes(c, null, [0, 0, W, 1920], '#3A1A2A', { angle: 10, width: 90, gap: 0.5, vary: 0.3, alpha: 0.55, seed: 8 });
    for (const [x, y, r, col] of [[170, 240, 70, C.orange], [890, 190, 50, C.ice], [960, 1500, 90, C.navy], [90, 1560, 60, C.orange]]) L.strokes(c, (d) => d.ellipse(x, y, r, r, 0, 0, 7), [x - r, y - r, r * 2, r * 2], col, { angle: -20, width: 26, gap: 0.2, alpha: 0.7, seed: 9 }); }),
  bench: L.sprite(W, H, (c) => { c.fillStyle = C.paper; c.fillRect(0, 0, W, H);
    L.strokes(c, null, [0, 0, W, 1000], '#5A2A14', { angle: -8, width: 84, gap: 0.3, vary: 0.25, alpha: 0.55, seed: 10 });
    for (const x of [140, 600]) L.strokes(c, (d) => d.roundRect(x, 140, 340, 460, 40), [x, 140, 340, 460], C.ice, { angle: 70, width: 36, gap: 0.3, alpha: 0.4, seed: 11 + x });
    L.strokes(c, null, [0, 1400, W, 520], '#12304F', { angle: -4, width: 60, gap: 0.3, alpha: 0.7, seed: 12 }); }),
};
const PLANK = { shelf: C.brick, tray: C.navy, bench: C.ice };
const SHELVES = (c, place, ys) => { for (const y of ys) { const p = (d) => d.rect(-20, y + 4, W + 40, 60); L.strokes(c, p, [-20, y + 4, W + 40, 60], PLANK[place], { angle: -2, width: 28, gap: 0.12, vary: 0.2, seed: 13 + y }); } };

// ---------- the rounds ----------
const SC = 0.98;
function layout(r) { // where each toy stands: [x, footY, scale]
  if (r === 0) return [[205, 770, SC], [540, 770, SC], [875, 770, SC], [205, 1160, SC], [540, 1160, SC], [875, 1160, SC]];
  if (r === 1) { const o = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) o.push([205 + i * 335, 680 + j * 270, 0.74]); return o; }
  const o = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) o.push([150 + i * 260, 900 + j * 390, 0.8]); return o;
}
const ROUNDS = [
  { place: 'shelf', odd: 4, rows: [770, 1160], pick: (i, odd) => (i === odd ? 'chickPink' : 'chickIce'), shelfY: 0 },
  { place: 'tray', odd: 2, rows: [680, 950, 1220], pick: (i, odd) => (i === odd ? 'bearFuzz' : 'bear') },
  { place: 'bench', odd: 5, rows: [900, 1290], pick: () => 'duck' },
];

function toyAt(c, key, x, y, s, t, ph, { up = 0, sq = 1, rot = 0, pop = 1 } = {}) {
  const bob = Math.abs(Math.sin(t * 2.6 + ph)) * 7, q = 1 + 0.02 * Math.sin(t * 5.2 + ph);
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s * pop, s * pop);
  c.fillStyle = 'rgba(0,0,0,0.55)'; c.beginPath(); c.ellipse(0, 6, 100, 16, 0, 0, 7); c.fill();
  c.translate(0, -up - bob * 0); c.scale(sq / q * 1, q * (1 / sq) ** 0.5);
  c.drawImage(TOYS[key], -TW / 2, -FOOT, TW, TH); c.restore();
}

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const R = [[b.a, b.aYes], [b.b, b.bYes], [b.c, b.cYes]].map(([ask, yes], i) => ({ ask, yes, ...ROUNDS[i], pos: layout(i), i }));
  const drop = (r) => r.yes.start - 0.3, start = (i) => (i ? R[i].ask.start - 0.45 : 0);
  const OTHER = (r) => R[r.i].pos[r.odd];

  // the world of a round at time t; reveal is 0..1 (how far the answer has come)
  function world(c, r, t, rev) {
    c.drawImage(PLACES[r.place], 0, 0); SHELVES(c, r.place, r.rows);
    const q = t - start(r.i);
    r.pos.forEach(([x, y, s], k) => {
      const isOdd = k === r.odd, delay = 0.04 * k, pop = ease.outBack(inv(delay, delay + 0.42, q));
      if (pop <= 0.001) return;
      if (r.i === 2 && isOdd) { // Inch, very still, pretending
        const jump = rev > 0 ? Math.abs(Math.sin(rev * 16)) * 70 * (1 - rev) ** 0.6 : 0, size = 300 * s;
        c.save(); c.translate(x, y); c.scale(pop, pop); c.translate(-x, -y);
        c.fillStyle = 'rgba(0,0,0,0.55)'; c.beginPath(); c.ellipse(x, y + 6, 100 * s, 16 * s, 0, 0, 7); c.fill();
        drawInch(c, { x, y: y - jump, size, t: t * 0.4, skin: 'pastel', mood: rev > 0 ? 'happy' : 'puzzled', arms: rev > 0.15 ? 'cheer' : 'down', tape: rev > 0.3 ? 150 * s * smooth(0.3, 0.6, rev) : 0, tapeDir: -0.5, blink: blink(t, 1.5), look: [rev > 0 ? 0 : 0.0, 0.1], shadow: false, squash: rev > 0 ? 1 + 0.08 * Math.sin(rev * 30) : 1 });
        c.restore(); return;
      }
      const jump = isOdd && rev > 0 ? Math.abs(Math.sin(rev * 15)) * 90 * (1 - rev) ** 0.7 : 0, spin = isOdd && rev > 0 ? Math.sin(rev * 22) * 0.16 * (1 - rev) : 0;
      toyAt(c, r.pick(k, r.odd), x, y, s, t, k * 1.3, { up: jump, rot: spin, pop });
    });
    // the host: Inch cheers from the bottom (not in the last round, where Inch is a toy)
    if (r.i < 2 && rev === 0) {
      const a = inv(start(r.i) + 0.3, start(r.i) + 0.8, t), yes = rev > 0;
      const hop = yes ? Math.abs(Math.sin(rev * 13)) * 50 * (1 - rev) ** 0.6 : 0;
      drawInch(c, { x: r.i === 0 ? 540 : 540, y: 1385 - hop, size: 190 * ease.outBack(a), t, skin: 'pastel', mood: yes ? 'happy' : 'amazed', arms: yes ? 'cheer' : 'point', look: yes ? [0, -0.2] : [0.6 * Math.sin(t * 1.3), -0.5], blink: blink(t, 0.4), lean: yes ? 0 : 0.03 * Math.sin(t * 2), shadow: false });
    }
  }
  function sparkle(c, x, y, t0, t) { // little stars around the answer
    const q = t - t0; if (q < 0 || q > 1.3) return; const rr = rng(21);
    for (let k = 0; k < 16; k++) { const a = rr() * 6.283, d = 120 + rr() * 220, s = ease.out(q / 1.3); c.save(); c.translate(x + Math.cos(a) * d * s, y - 150 + Math.sin(a) * d * s + 220 * q * q); c.rotate(q * 6 + k); c.globalAlpha = 1 - inv(0.7, 1.3, q); c.fillStyle = [C.orange, C.pink, C.ice, '#FFFFFF', C.brick][k % 5]; c.beginPath(); for (let p = 0; p < 8; p++) { const rad = p % 2 ? 9 : 24; c.lineTo(Math.cos((p / 8) * 6.283) * rad, Math.sin((p / 8) * 6.283) * rad); } c.closePath(); c.fill(); c.restore(); }
  }

  const list = R.flatMap((r) => {
    const [ox, oy, os] = OTHER(r), mid = [540, 900];
    return [
      { t: start(r.i), size: r.i === 1 ? 'wide' : 'medium', into: r.i ? 'push' : 'cut', cam: [[1.0, ...mid], [1.05, 540, 930]], draw: (c, t) => world(c, r, t, 0) },
      { t: drop(r), size: 'close', cam: [[1.05, 540, 930], [r.i === 2 ? 1.75 : 1.6, ox, oy - 130]], draw: (c, t) => { const rev = inv(drop(r), r.yes.end + 1.0, t); world(c, r, t, rev); sparkle(c, ox, oy, drop(r) + 0.3, t); } },
    ];
  });
  const fit = ([z, x, y]) => [z, Math.min(W - 540 / z, Math.max(540 / z, x)), Math.min(H - 1020 / z, Math.max(900 / z, y))];
  list.forEach((s) => { s.cam = s.cam.map(fit); });
  const { draw, shots } = film(T, list);

  function overlay(c, t) { // three, two, one: time to answer
    for (const r of R) {
      const from = r.ask.end + 0.2, each = (drop(r) - 0.2 - from) / 3, n = Math.floor((t - from) / each); if (t < from || n > 2) continue;
      const k = (t - from) / each - n, s = 1 + 0.35 * Math.exp(-k * 9);
      c.save(); c.translate(150, 262); c.scale(s, s); c.beginPath(); c.arc(0, 0, 80, 0, 7); c.fillStyle = '#F7E6CC'; c.fill(); c.lineWidth = 16; c.strokeStyle = 'rgba(11,13,18,0.3)'; c.stroke(); c.strokeStyle = C.pink; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 80, -1.5708, -1.5708 + 6.2832 * (1 - (n + k) / 3)); c.stroke();
      text(c, String(3 - n), 0, 38, { font: 'A900', size: 108, fill: PLUM }); c.restore();
    }
  }
  const at = (t, type, o = {}) => ({ t, type, ...o });
  const cues = R.flatMap((r, i) => { const from = r.ask.end + 0.2, each = (drop(r) - 0.2 - from) / 3; return [
    at(start(i) + 0.05, 'pop', { pitch: 0.9, gain: 0.5 }), ...[1, 2, 3, 4, 5].map((k) => at(start(i) + 0.05 + 0.04 * k, 'pop', { pitch: 0.9 + 0.08 * k, gain: 0.3 })),
    ...[0, 1, 2].map((n) => at(from + n * each, 'note', { note: 72 + n * 2, d: 0.5, gain: 0.6 })),
    at(drop(r), 'whoosh', { d: 0.45, peak: 0.4, up: true, lo: 400, hi: 3200, gain: 0.35 }), at(r.yes.start - 0.02, 'chime', { note: 79 + i, chord: [0, 4, 7, 12], d: 1.8, gain: 0.5 }),
    ...[0, 1, 2, 3].map((k) => at(drop(r) + 0.25 + k * 0.22, 'pop', { pitch: 1.0 + 0.15 * k, gain: 0.35 })),
  ]; });
  const sections = R.flatMap((r, i) => [{ t: start(i), pad: 0.5, bass: 0.6, arp: 0.25, drums: 0.2 }, { t: drop(r), pad: 0.9, bass: 0.9, arp: 0.9, drums: 0.6 }]);
  return { draw, shots, overlay, cues, sections, vignette: 0.1, grain: 0.02, captions: { y: 1476, x: 540, size: 96, max: 880 }, shutter: () => 1 };
}

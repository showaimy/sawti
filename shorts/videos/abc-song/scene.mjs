// The Alphabet Song, sung by Inch: he lands on every giant letter exactly when it is sung, and something that begins with it pops up.
// The example for songs: everything hangs on the notes (engine/lib/song.mjs). Four places, one for each line of letters, then a close face
// and the whole alphabet as a choir. Tune and words: "The A.B.C.", Boston 1835, in the public domain.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import * as L from '../../engine/lib/looks.mjs';
import { film } from '../../engine/lib/shots.mjs';
import { score } from '../../engine/lib/song.mjs';
const { W, H, lerp, inv, smooth, ease, mix, rng } = K;
const C = L.colours('grainy'), DARK = '#2A1440', SHADE = '#3A1F66', CREAM = '#FFF3D8';
const G = 1330, CAP = 500, TOP = G - CAP; // the ground, the height of a letter, where Inch stands on it
const INKS = [C.yolk, C.sky, '#F0705E', C.moss, C.lilac];

const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); };
const B = (c, x, y, r, col, path) => L.ball(c, path ?? null, x, y, r, col, { shade: SHADE, dark: 0.55, light: 0.24 });
const line = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const eyes = (c, x, y, d, r = 8) => { for (const s of [-1, 1]) { oval(c, x + s * d, y, r, r * 1.35, DARK); oval(c, x + s * d - r * 0.25, y - r * 0.45, r * 0.3, r * 0.35, CREAM); } };
const smile = (c, x, y, r) => { c.strokeStyle = DARK; c.lineWidth = r * 0.3; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, 0.35, 2.8); c.stroke(); };

// ---------- one thing for every letter, about 170 across, around 0, 0 ----------
const RED = '#F0584A', THING = {
  A: (c) => { B(c, -22, 8, 62, RED); B(c, 24, 8, 62, RED); line(c, [[0, -44], [10, -84]], 11, C.bottle); oval(c, 42, -78, 30, 14, C.moss, -0.4); },
  B: (c) => { B(c, 0, 0, 80, C.sky); c.save(); c.beginPath(); c.arc(0, 0, 80, 0, 7); c.clip(); line(c, [[-90, 30], [90, -30]], 30, CREAM); c.restore(); oval(c, -28, -36, 16, 9, '#FFFFFF', -0.7); },
  C: (c) => { for (const s of [-1, 1]) poly(c, [[s * 76, 0], [s * 70, -92], [s * 14, -56]], '#F2914A'); B(c, 0, 8, 78, '#F2914A'); eyes(c, 0, 0, 30, 10); oval(c, 0, 24, 9, 6, DARK); smile(c, -9, 28, 10); smile(c, 9, 28, 10); for (const s of [-1, 1]) for (const k of [-6, 8]) line(c, [[s * 46, 26 + k], [s * 98, 20 + k * 2.4]], 5, CREAM); },
  D: (c) => { B(c, -6, 30, 66, C.yolk, (d) => d.ellipse(-6, 34, 84, 54, 0, 0, 7)); B(c, 34, -34, 46, C.yolk); poly(c, [[74, -40], [112, -26], [72, -12]], '#F2914A'); oval(c, 44, -44, 8, 11, DARK); oval(c, -26, 30, 40, 24, '#E8A52A', 0.3); },
  E: (c) => { B(c, 0, 6, 78, CREAM, (d) => d.ellipse(0, 6, 64, 84, 0, 0, 7)); for (const [x, y] of [[-24, -20], [20, 8], [-14, 44], [26, -40]]) oval(c, x, y, 11, 11, C.coral); },
  F: (c) => { poly(c, [[50, 0], [108, -52], [108, 52]], '#F0705E'); B(c, -6, 0, 70, C.coral, (d) => d.ellipse(-6, 0, 78, 56, 0, 0, 7)); oval(c, -42, -12, 9, 12, DARK); smile(c, -66, 8, 13); oval(c, 12, 8, 24, 14, '#F0705E', 0.5); },
  G: (c) => { for (const [x, y] of [[-46, -22], [0, -26], [46, -22], [-24, 14], [24, 14], [0, 52]]) B(c, x, y, 30, C.lilac); line(c, [[0, -50], [6, -88]], 9, C.bottle); oval(c, 34, -74, 28, 15, C.moss, -0.3); },
  H: (c) => { B(c, 0, 0, 74, C.sky, (d) => { d.moveTo(-62, 30); d.lineTo(-52, -80); d.lineTo(52, -80); d.lineTo(62, 30); d.closePath(); }); B(c, 0, 36, 98, C.sky, (d) => d.ellipse(0, 36, 102, 24, 0, 0, 7)); c.fillStyle = C.yolk; c.fillRect(-60, 2, 120, 24); },
  I: (c) => { poly(c, [[-46, -8], [46, -8], [0, 96]], '#D98A4A'); B(c, 0, -34, 56, '#F7A7B4'); B(c, -32, -8, 22, '#F7A7B4'); B(c, 26, -6, 20, '#F7A7B4'); B(c, 4, -92, 15, RED); },
  J: (c) => { c.globalAlpha *= 0.95; B(c, 0, -14, 70, C.lilac, (d) => { d.arc(0, -10, 72, Math.PI, 0); d.closePath(); }); for (const x of [-48, -16, 16, 48]) line(c, [[x, -6], [x - 10, 30], [x + 10, 58], [x, 90]], 13, C.lilac); eyes(c, 0, -34, 24, 8); smile(c, 0, -28, 12); },
  K: (c) => { poly(c, [[0, -96], [62, -14], [0, 66], [-62, -14]], RED); poly(c, [[0, -96], [62, -14], [0, -14]], C.yolk); poly(c, [[0, 66], [-62, -14], [0, -14]], C.yolk); line(c, [[0, 66], [18, 88], [-6, 108]], 7, CREAM); },
  L: (c) => { B(c, 0, 0, 84, '#E8952E'); B(c, 0, 6, 56, C.yolk); eyes(c, 0, -2, 22, 8); oval(c, 0, 18, 11, 7, DARK); smile(c, 0, 20, 12); },
  M: (c) => { B(c, 0, 0, 84, CREAM, (d) => { d.arc(0, 0, 84, 0.9, 5.1); d.arc(44, -8, 66, 4.55, 1.45, true); d.closePath(); }); oval(c, -42, -8, 8, 11, DARK); smile(c, -30, 16, 13); },
  N: (c) => { for (const x of [-34, 0, 34]) B(c, x, -8, 28, '#BFE0E8', (d) => d.ellipse(x, -12, 25, 33, 0, 0, 7)); B(c, 0, 34, 92, '#A8693A', (d) => { d.moveTo(-94, 4); d.quadraticCurveTo(0, 130, 94, 4); d.quadraticCurveTo(0, 40, -94, 4); }); for (const k of [-50, -10, 30]) line(c, [[k, 34], [k + 34, 50]], 6, '#7A4526'); },
  O: (c) => { B(c, 0, 4, 78, '#F58A32'); oval(c, 0, -62, 11, 7, C.bottle); oval(c, 30, -76, 30, 13, C.moss, -0.35); },
  P: (c) => { B(c, 0, 8, 78, '#3E4A7A', (d) => d.ellipse(0, 8, 64, 86, 0, 0, 7)); oval(c, 0, 28, 42, 60, CREAM); eyes(c, 0, -30, 20, 9); poly(c, [[-14, -14], [14, -14], [0, 8]], '#F2914A'); for (const s of [-1, 1]) oval(c, s * 26, 92, 22, 10, '#F2914A'); },
  Q: (c) => { poly(c, [[-78, 50], [-92, -52], [-42, -6], [0, -84], [42, -6], [92, -52], [78, 50]], C.yolk); for (const [x, y] of [[-92, -56], [0, -90], [92, -56]]) B(c, x, y, 15, RED); c.fillStyle = '#E8952E'; c.fillRect(-78, 34, 156, 26); for (const x of [-44, 0, 44]) oval(c, x, 47, 9, 9, C.sky); },
  R: (c) => { [['#F0584A', 92], ['#F8C33A', 72], ['#7FB24A', 52], ['#4A7BCB', 32]].forEach(([col, r]) => { c.beginPath(); c.arc(0, 44, r, Math.PI, 0); c.lineWidth = 21; c.strokeStyle = col; c.lineCap = 'butt'; c.stroke(); }); for (const s of [-1, 1]) for (const [x, y, r] of [[58, 50, 26], [88, 54, 22], [72, 36, 22]]) B(c, s * x, y, r, CREAM); },
  S: (c) => { for (let i = 0; i < 10; i++) { const a = i * 0.628; poly(c, [[Math.cos(a - 0.2) * 62, Math.sin(a - 0.2) * 62], [Math.cos(a) * 104, Math.sin(a) * 104], [Math.cos(a + 0.2) * 62, Math.sin(a + 0.2) * 62]], '#F2914A'); } B(c, 0, 0, 64, C.yolk); eyes(c, 0, -8, 22, 8); smile(c, 0, 4, 18); },
  T: (c) => { c.fillStyle = '#8A5230'; c.fillRect(-15, 20, 30, 78); for (const [x, y, r] of [[-38, 6, 42], [38, 6, 42], [0, -36, 52]]) B(c, x, y, r, C.moss); for (const [x, y] of [[-30, -10], [26, -30], [40, 20]]) oval(c, x, y, 9, 9, RED); },
  U: (c) => { line(c, [[0, -60], [0, 74]], 9, '#8A5230'); c.strokeStyle = '#8A5230'; c.lineWidth = 9; c.beginPath(); c.arc(17, 74, 17, Math.PI, 0, true); c.stroke(); for (let i = 0; i < 4; i++) { c.save(); c.beginPath(); c.rect(-96 + i * 48, -96, 48, 110); c.clip(); B(c, 0, 0, 96, i % 2 ? CREAM : RED, (d) => { d.arc(0, 4, 94, Math.PI, 0); d.closePath(); }); c.restore(); } },
  V: (c) => { B(c, 0, 10, 84, C.bottle, (d) => { d.moveTo(-34, -62); d.lineTo(34, -62); d.bezierCurveTo(30, 0, 92, 20, 92, 90); d.lineTo(-92, 90); d.bezierCurveTo(-92, 20, -30, 0, -34, -62); }); for (const [x, y, r] of [[0, 40, 18], [-44, 62, 13], [42, 66, 14]]) { for (let i = 0; i < 5; i++) oval(c, x + Math.cos(i * 1.257) * r, y + Math.sin(i * 1.257) * r, r * 0.6, r * 0.6, i % 2 ? '#F7A7B4' : C.coral); oval(c, x, y, r * 0.5, r * 0.5, C.yolk); } oval(c, 0, -62, 36, 11, '#0C2A2A'); for (const [x, y] of [[-20, -104], [20, -108]]) { line(c, [[x * 0.4, -64], [x, y]], 7, C.moss); B(c, x, y, 17, C.coral); } },
  W: (c) => { poly(c, [[62, -4], [112, -62], [88, 20]], C.sky); B(c, -8, 16, 80, C.sky, (d) => { d.moveTo(-94, 30); d.bezierCurveTo(-94, -56, 40, -56, 92, 4); d.bezierCurveTo(70, 76, -74, 84, -94, 30); }); oval(c, -46, 14, 8, 11, DARK); smile(c, -66, 26, 13); c.strokeStyle = CREAM; c.lineWidth = 9; for (const s of [-1, 1]) { c.beginPath(); c.arc(-22 + s * 20, -62, 20, s > 0 ? Math.PI : 0, s > 0 ? 5.8 : 3.6, s < 0); c.stroke(); } },
  X: (c) => { for (let i = 0; i < 5; i++) { const col = [RED, C.yolk, C.moss, C.sky, C.lilac][i]; B(c, -72 + i * 36, 30 - i * 2, 40, col, (d) => d.roundRect(-88 + i * 36, -34 + i * 8, 31, 128 - i * 16, 9)); } line(c, [[40, -94], [-18, -38]], 9, '#8A5230'); B(c, -20, -38, 15, CREAM); },
  Y: (c) => { B(c, 0, 22, 66, '#F7A7B4'); c.strokeStyle = '#DB6F86'; c.lineWidth = 7; for (const r of [0.2, 0.9, 1.6]) { c.beginPath(); c.ellipse(0, 22, 64, 26, r, 0, 7); c.stroke(); } line(c, [[52, 62], [88, 84], [64, 104], [104, 110]], 7, '#F7A7B4'); eyes(c, 0, 10, 20, 8); smile(c, 0, 22, 12); },
  Z: (c) => { for (const s of [-1, 1]) oval(c, s * 46, -66, 16, 30, CREAM, s * 0.4); B(c, 0, 0, 80, CREAM, (d) => d.ellipse(0, 0, 60, 86, 0, 0, 7)); for (const [y, l] of [[-54, 20], [-28, 26], [0, 22]]) for (const s of [-1, 1]) line(c, [[s * 58, y], [s * (58 - l), y + 8]], 12, DARK); eyes(c, 0, -18, 28, 9); B(c, 0, 54, 36, '#8C7AA8', (d) => d.ellipse(0, 52, 42, 32, 0, 0, 7)); for (const s of [-1, 1]) oval(c, s * 15, 46, 6, 8, DARK); smile(c, 0, 54, 14); },
};

export default async function ({ timing }) {
  const S = score(timing), T = timing.duration;
  const letters = timing.beats.slice(0, 4).flatMap((b, l) => b.words.filter((w) => /^[A-Z]\W?$/.test(w.text)).map((w) => ({ ch: w.text[0], t: w.start, line: l })));
  // every letter as a thick toy, drawn once
  const probe = K.createCanvas(10, 10).getContext('2d'); probe.font = '1000px A900';
  const SIZE = (CAP / probe.measureText('H').actualBoundingBoxAscent) * 1000, PAD = 60;
  const toy = (ch, col) => { probe.font = `${SIZE}px A900`; const w = probe.measureText(ch).width, k = L.sprite(w + PAD * 2, CAP + PAD * 2, (c) => {
    c.font = `${SIZE}px A900`; const x = PAD, y = PAD + CAP;
    c.fillStyle = mix(col, SHADE, 0.62); for (let i = 26; i > 0; i -= 2) c.fillText(ch, x + i, y + i * 0.25);
    const g = c.createLinearGradient(x, y - CAP, x + w, y); g.addColorStop(0, mix(col, '#FFFFFF', 0.32)); g.addColorStop(0.45, col); g.addColorStop(1, mix(col, SHADE, 0.32)); c.fillStyle = g; c.fillText(ch, x, y);
  }); return { k, w }; };
  let x = 0;
  letters.forEach((l, i) => { Object.assign(l, toy(l.ch, INKS[i % INKS.length]), { i }); if (i && l.line !== letters[i - 1].line) x += 500; l.x = x + l.w / 2; x += l.w + 52; });
  // googly eyes sit on solid parts of the letter, and look at Inch
  const face = (c, l, t, at, size = 1) => { for (const s of [-1, 1]) { const ex = s * 58 * size, blink = (t + l.i * 0.37) % 3.1 > 2.95 ? 0.12 : 1; oval(c, ex, 0, 46 * size, 50 * size * blink, CREAM); if (blink === 1) oval(c, ex + at[0] * 17 * size, at[1] * 20 * size, 21 * size, 24 * size, DARK); } };

  function letter(c, l, t, { at = [0, -1] } = {}) {
    const q = t - l.t, up = ease.outBack(inv(-0.62, -0.3, q)), hit = q > 0 ? Math.exp(-q * 7) * Math.sin(Math.min(1, q / 0.05) * 1.5708) : 0, hum = q > 0 ? 0.02 * S.bounce(t) : 0;
    const sy = up * (1 - 0.16 * hit * Math.cos(q * 16) + hum), sx = 1 + 0.1 * hit * Math.cos(q * 16) - hum * 0.5;
    if (up <= 0.01) return;
    L.longShadow(c, l.x + 20, G, l.w * 0.9, 330, '#7E2F63', 0.4 * up);
    c.save(); c.translate(l.x, G); c.scale(sx, sy); c.drawImage(l.k, -l.w / 2 - PAD, -CAP - PAD); c.translate(0, -CAP * 0.66); face(c, l, t, at); c.restore();
  }
  function thing(c, l, t) { // pops out on the note and floats beside Inch, like a balloon
    const q = t - l.t; if (q < 0) return;
    const k = ease.outBack(inv(0, 0.26, q)), y = lerp(TOP - 60, 285, ease.out(inv(0, 0.3, q))) + Math.sin(q * 3 + l.i) * 10;
    c.save(); c.translate(l.x, y); c.rotate(0.1 * Math.sin(q * 4 + l.i)); c.scale(k * 1.62, k * 1.62); THING[l.ch](c); c.restore();
  }

  // ---------- the four places ----------
  const r = rng(4), puffs = Array.from({ length: 60 }, () => [r(), r(), r()]);
  const PLACES = [
    { sky: ['#3F6FC4', '#8FB1E4'], ground: ['#F79A86', '#E8705F'], far: C.moss },
    { sky: ['#B99DDC', '#F3C7CF'], ground: ['#5E9138', '#3E6E2A'], far: C.sky },
    { sky: ['#F58F7C', '#F9BE9E'], ground: ['#4A7BCB', '#2F5AA6'], far: C.yolk },
    { sky: ['#12402A', '#3E7A4C'], ground: ['#B99DDC', '#8F70BE'], far: '#F0705E' },
  ];
  const wash = (c, x0, y, w, h, [a, b]) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x0, y, w, h); };
  function place(c, p, from, to, cam) {
    const P = PLACES[p], a = cam - W, w = 2 * W;
    wash(c, a, -200, w, 1400, P.sky); // hills slide slower than the letters
    for (let i = 0; i < 14; i++) { const [u, v, s] = puffs[p * 14 + i], hx = from + i * 420 + cam * 0.45 - from * 0.45; if (hx < a - 500 || hx > a + w + 500) continue; B(c, hx, 1210, 210 + s * 170, i % 2 ? P.far : mix(P.far, P.sky[0], 0.35)); if (i % 3 === 0) for (const [dx, dy, q] of [[-70, 0, 54], [0, -26, 72], [76, 0, 50]]) B(c, hx + 200 + dx, 330 + v * 260 + dy, q, mix(CREAM, P.sky[1], 0.25)); }
    wash(c, a, 1180, w, 1000, P.ground);
    for (let i = 0; i < 16; i++) { const [u, v, s] = puffs[(p * 9 + i) % 60], gx = from - 400 + i * 330 + u * 160, gy = 1440 + v * 360, q = 20 + s * 34; L.longShadow(c, gx, gy + q * 0.8, q * 1.6, q * 2.4, DARK, 0.25); B(c, gx, gy, q, INKS[(i + p) % 5]); }
  }

  // Inch: he takes off in time to land on the next letter on its note
  const where = (t) => {
    const n = letters.findLastIndex((l) => l.t <= t), a = letters[Math.max(0, n)], b = letters[n + 1];
    if (n < 0) { const k = inv(a.t - 0.5, a.t, t); return { x: lerp(a.x - 330, a.x, k), y: lerp(G, TOP, k) - 4 * 190 * k * (1 - k), air: k > 0 && k < 1, k, since: 9 }; }
    if (!b) return { x: a.x, y: TOP - 46 * S.bounce(t), air: false, k: 0, since: t - a.t };
    const fly = Math.min(0.42, (b.t - a.t) * 0.72), k = inv(b.t - fly, b.t, t);
    return { x: lerp(a.x, b.x, k), y: TOP - 4 * (120 + 0.1 * (b.x - a.x)) * k * (1 - k), air: k > 0 && k < 1, k, since: t - a.t };
  };
  const follow = (t) => { let s = 0; for (let k = -7; k <= 7; k++) s += where(t + k * 0.045 + 0.1).x; return s / 15; };
  function walk(c, t, p) {
    const own = letters.filter((l) => l.line === p), cam = Math.max(own[0].x + 60, Math.min(own.at(-1).x + 40, follow(t))), me = where(t);
    c.save(); c.translate(W / 2 - cam, 0);
    place(c, p, own[0].x, own.at(-1).x, cam);
    for (const l of own) if (Math.abs(l.x - cam) < 1000) letter(c, l, t, { at: [Math.max(-1, Math.min(1, (me.x - l.x) / 300)), me.x === l.x ? -1 : -0.7] });
    for (const l of own) if (Math.abs(l.x - cam) < 900) thing(c, l, t);
    const land = Math.exp(-me.since * 12);
    c.translate(me.x, me.y);
    drawInch(c, { x: 0, y: 6, size: 300, t, sing: S.open(t), mood: 'happy', look: [me.air ? 0.8 : 0.2, me.air ? 0.5 : -0.3], arms: me.air ? [1.3 + Math.sin(Math.PI * me.k), -1.3 - Math.sin(Math.PI * me.k)] : [0.9 + 0.5 * S.sway(t), -0.9 + 0.5 * S.sway(t)], squash: 1 - 0.26 * land * Math.cos(me.since * 20) + (me.air ? 0.1 * Math.sin(Math.PI * me.k) : 0), lean: me.air ? 0.12 : 0.06 * S.sway(t), shadow: false });
    c.restore();
  }

  // ---------- a close face, letters snowing behind ----------
  const snow = Array.from({ length: 26 }, (_, i) => ({ l: letters[(i * 7) % 26], x: 90 + ((i * 397) % 920), y: r(), s: 0.2 + r() * 0.16, v: 0.16 + r() * 0.12, p: r() * 6 }));
  function close(c, t) {
    wash(c, 0, 0, W, H, ['#F58F7C', '#F8B07E']);
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.12 * S.beat(t); c.fillStyle = 'rgba(255,243,216,0.2)'; c.beginPath(); c.moveTo(540, 900); c.arc(540, 900, 1500, a, a + 0.34); c.fill(); }
    for (const f of snow) { const y = ((f.y + t * f.v) % 1) * (H + 400) - 200; c.save(); c.translate(f.x, y); c.rotate(0.5 * Math.sin(t * 1.6 + f.p)); c.scale(f.s, f.s); c.drawImage(f.l.k, -f.l.w / 2 - PAD, -CAP / 2 - PAD); c.restore(); }
    drawInch(c, { x: 540, y: 1420 - 46 * S.bounce(t), size: 940, t, sing: S.open(t), mood: 'happy', look: [0.35 * S.sway(t), -0.1], arms: [1.9 + 0.5 * S.sway(t), -1.9 + 0.5 * S.sway(t)], lean: 0.09 * S.sway(t), squash: 1 + 0.03 * S.sway(t * 2), shadow: false, blink: (t % 2.4) > 2.28 ? 1 : 0 });
  }

  // ---------- the whole alphabet sings ----------
  const ROWS = [7, 7, 7, 5]; let at = 0;
  const choir = ROWS.flatMap((n, j) => Array.from({ length: n }, (_, i) => ({ l: letters[at++], x: 540 + (i - (n - 1) / 2) * (n === 5 ? 196 : 140), y: 505 + j * 212, j })));
  function all(c, t, k) {
    wash(c, -200, -200, W + 400, 1500, ['#3F6FC4', '#9DBBE8']);
    for (const [hx, hy, s, col] of [[120, 1180, 430, '#1F5A38'], [940, 1230, 470, '#2A6A42'], [540, 1420, 560, '#1F5A38']]) B(c, hx, hy, s, col);
    wash(c, -200, 1300, W + 400, 800, ['#5E9138', '#3E6E2A']);
    for (const m of choir) {
      const s = m.j === 3 ? 0.4 : 0.34, turn = m.l.i % 2 ? 1 : -1, up = Math.max(0, turn * S.sway(t)) * 54, k0 = ease.outBack(inv(0, 0.3, t - S.line(5).t + 0.5 - m.j * 0.05 - (m.l.i % 7) * 0.02));
      L.longShadow(c, m.x + 10, m.y, m.l.w * s, 90, DARK, 0.28);
      c.save(); c.translate(m.x, m.y - up); c.rotate(0.05 * turn * S.sway(t)); c.scale(s * k0, s * k0 * (1 + 0.06 * S.sway(t * 1) * turn)); c.drawImage(m.l.k, -m.l.w / 2 - PAD, -CAP - PAD); c.translate(0, -CAP * 0.66); face(c, m.l, t, [0, 0.9], 1.25);
      if (S.open(t) > 0.05) oval(c, 0, 108, 34, 10 + 40 * S.open(t), DARK);
      c.restore();
    }
    drawInch(c, { x: 540, y: 1385 - 30 * S.bounce(t), size: 225, t, sing: S.open(t), mood: 'happy', look: [0.5 * S.sway(t), -0.8], arms: [2.2 + 0.6 * S.sway(t), -2.2 + 0.6 * S.sway(t)], lean: 0.1 * S.sway(t) });
  }

  const starts = [0, ...[1, 2, 3].map((i) => S.line(i).t - 0.45)], now = S.line(4).t - 0.12, last = S.line(5).t - 0.12;
  const { draw, shots } = film(T, [
    ...starts.map((t, p) => ({ t, size: p % 2 ? 'wide' : 'medium', into: p ? 'push' : 'cut', cam: p % 2 ? [[0.9, 540, 860], [0.94, 540, 850]] : [[1.06, 540, 830], [1, 540, 850]], draw: (c, q) => walk(c, q, p) })),
    { t: now, size: 'close', cam: [[1, 540, 900], [1.08, 540, 940]], draw: close },
    { t: last, size: 'wide', cam: [[1.1, 540, 960], [1, 540, 900]], draw: all },
  ]);
  const cues = [
    ...letters.map((l) => ({ t: l.t, type: 'pop', pitch: 0.8 + l.i * 0.02, gain: 0.42, pan: l.i % 2 ? 0.3 : -0.3 })),
    ...starts.slice(1).map((t) => ({ t: t - 0.05, type: 'whoosh', d: 0.55, gain: 0.3 })),
    { t: last, type: 'whoosh', d: 0.5, gain: 0.25 }, { t: S.line(5).end - 0.1, type: 'chime', note: 77, d: 1.4, gain: 0.5 },
  ];
  return { draw, shots, cues, shutter: () => 1 };
}

// What if clouds weighed nothing? Inch believes it (the wrong idea), we see that silly world, then the real one.
// Facts (checked 2 January 2027): a fluffy cumulus cloud about 1 km across weighs about 1.1 million pounds, 500 tonnes (USGS Water Science School,
//   "How much does a cloud weigh?"), which is about 100 elephants of 5 tonnes each (African elephants weigh 3 to 6 tonnes). We draw exactly 100.
// Why it floats: the drops are tiny (they fall very slowly) and far apart, and rising air holds them up. Said simply, in the picture as dots with gaps.
// Look: cubist. Angles and paper cuts, flat cobalt and cream, a darker half on every body, one hard diagonal shadow across everything.
// The last shot is framed like the first one: a cloud beside Inch, who lifts a finger to it.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import { film } from '../../engine/lib/shots.mjs';
import * as L from '../../engine/lib/looks.mjs';
const { W, H, lerp, inv, smooth, ease, text, rng } = K;
const C = L.colours('cubist'), INKC = C.black, CLOUD = C.cream, CLOUD_D = '#CDB586', GY = 1330;
const blink = (t, a = 0) => { const p = (t + a) % 2.8; return p > 2.65 ? Math.sin(((p - 2.65) / 0.15) * Math.PI) : 0; };
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); };
const disc = (c, x, y, r, fill, n = 14) => poly(c, Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.283) * r, y + Math.sin((i / n) * 6.283) * r]), fill);
const fill = (c, style, x = -1500, y = -1500, w = 4200, h = 5200) => { c.fillStyle = style; c.fillRect(x, y, w, h); };

// ---------- a cloud: a ring of facets, lit half and darker half, a sleepy face that does not match ----------
function cloud(c, x, y, w, h, { seed = 1, face = null, t = 0, squash = 1, tint = 1 } = {}) {
  const r = rng(seed), n = 16, pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, bump = i % 2 ? 0.8 + r() * 0.12 : 1.05 + r() * 0.15, sy = Math.sin(a) > 0.2 ? 0.55 : 1; pts.push([x + Math.cos(a) * (w / 2) * bump, y + Math.sin(a) * (h / 2) * bump * sy * squash]); }
  c.save(); poly(c, pts, CLOUD);
  c.save(); c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.clip();
  poly(c, [[x + w * 0.08, y - h], [x + w, y - h], [x + w, y + h], [x - w * 0.22, y + h]], CLOUD_D);
  poly(c, [[x - w * 0.42, y - h * 0.05], [x - w * 0.2, y - h * 0.5], [x - w * 0.02, y - h * 0.08]], '#F7EDCF');
  poly(c, [[x + w * 0.2, y + h * 0.3], [x + w * 0.38, y - h * 0.05], [x + w * 0.5, y + h * 0.3]], '#B89E6E');
  c.restore();
  if (face) { // eyes that do not match: a diamond and a round one
    const e = face === 'sleep' ? 0 : 1, ex = x - w * 0.1, ey = y - h * 0.03, u = w * 0.06;
    if (e) { poly(c, [[ex - u * 1.6, ey], [ex - u * 0.2, ey - u * 1.6], [ex + u * 1.2, ey], [ex - u * 0.2, ey + u * 1.4]], INKC); disc(c, ex + u * 4.2, ey, u * 1.1, INKC, 10); disc(c, ex + u * 4.0, ey - u * 0.3, u * 0.3, CLOUD, 6); }
    else { c.strokeStyle = INKC; c.lineWidth = u * 0.5; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(ex - u * 1.6, ey); c.lineTo(ex - u * 0.2, ey + u * 0.8); c.lineTo(ex + u * 1.2, ey); c.moveTo(ex + u * 3.1, ey); c.lineTo(ex + u * 4.2, ey + u * 0.8); c.lineTo(ex + u * 5.3, ey); c.stroke(); }
    poly(c, [[ex + u * 0.4, ey + u * 2.8], [ex + u * 2.4, ey + u * 3.4], [ex + u * 4.0, ey + u * 2.8], [ex + u * 2.3, ey + u * 4.4]], C.tomato);
    poly(c, [[ex - u * 2.4, ey + u * 2.2], [ex - u * 1.2, ey + u * 2.0], [ex - u * 1.0, ey + u * 3.0]], C.coral); poly(c, [[ex + u * 6.0, ey + u * 2.2], [ex + u * 5.0, ey + u * 2.0], [ex + u * 4.8, ey + u * 3.0]], C.coral);
  }
  c.restore();
}
// ---------- a little elephant, 100 of them: cream or coral, a darker half, a long trunk ----------
function elephantSprite(col) {
  return L.sprite(110, 96, (c) => {
    const dk = K.mix(col, '#000000', 0.28);
    for (const x of [20, 66]) poly(c, [[x, 66], [x + 16, 66], [x + 14, 92], [x + 2, 92]], dk);
    poly(c, [[6, 34], [30, 18], [72, 22], [84, 40], [76, 68], [18, 70]], col); poly(c, [[48, 20], [72, 22], [84, 40], [76, 68], [44, 69]], dk);
    poly(c, [[66, 22], [92, 14], [104, 36], [92, 52], [76, 44]], col); poly(c, [[92, 14], [104, 36], [92, 52], [86, 40]], dk);
    poly(c, [[92, 42], [104, 44], [108, 78], [98, 80], [96, 56]], col); poly(c, [[98, 80], [108, 78], [107, 70], [99, 72]], dk);
    poly(c, [[60, 28], [74, 24], [80, 46], [62, 50]], dk); poly(c, [[88, 40], [96, 50], [84, 52]], '#FFFFFF');
    disc(c, 90, 26, 3.2, INKC, 6);
  });
}
const ELE = [elephantSprite(CLOUD), elephantSprite(C.coral)];
const GRID = { x0: 66, dx: 95, y0: 630, dy: 72 };

// ---------- the places: two flat colours and one hard diagonal shadow across everything ----------
function sky(c, t, { ground = GY, far = true, pal = 'day' } = {}) {
  const P = { day: [C.cobalt, C.deep, C.cream, '#D9C596'], dusk: [C.coral, '#C2573F', C.deep, C.cobalt], night: [C.deep, '#141F44', C.cobalt, '#2B4F9E'] }[pal];
  fill(c, P[0]);
  if (far) { poly(c, [[-200, ground - 230], [150, ground - 470], [420, ground - 260], [700, ground - 540], [1000, ground - 300], [1300, ground - 460], [1300, ground], [-200, ground]], P[1]); }
  poly(c, [[-300, ground], [1400, ground - 50], [1400, 2300], [-300, 2300]], P[2]); poly(c, [[-300, ground + 200], [1400, ground + 130], [1400, 2300], [-300, 2300]], P[3]);
  for (const [x, y, k] of [[140, ground + 120, 1], [860, ground + 260, 1.4], [450, ground + 330, 0.8]]) poly(c, [[x - 40 * k, y], [x + 20 * k, y - 26 * k], [x + 60 * k, y + 4 * k], [x, y + 16 * k]], C.coral);
}
const diagonal = (c, a = 0.26) => { c.save(); c.globalAlpha *= a; poly(c, [[1500, -200], [1500, 1050], [-300, 1950], [-300, 1300]], INKC); c.restore(); };
const sun = (c, t) => { poly(c, [[860, 250], [930, 200], [1010, 260], [1000, 340], [920, 380], [850, 330]], C.cream); poly(c, [[930, 200], [1010, 260], [1000, 340], [930, 300]], '#CDB586'); };

function shadowUnder(c, x, y, w) { poly(c, [[x - w * 0.5, y], [x + w * 0.2, y - 10], [x + w * 1.1, y - 40], [x + w * 0.6, y + 6], [x - w * 0.3, y + 12]], 'rgba(20,19,26,0.4)'); }
const inch = (c, t, o) => drawInch(c, { t, size: 300, skin: 'cubist', blink: blink(t), shadow: false, ...o });

// ---------- the script, in shots ----------
export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const hundred = b.d.words.find((w) => w.text === 'hundred').start;
  const S = { s2: 3.45, s3: 5.3, s4: b.c.start - 0.15, s5: b.c.end + 0.45, s6: b.e.start - 0.1, s7: b.f.start - 0.15, s8: b.g.start - 0.1 };

  // 1: the wrong world. A cloud drops in and Inch holds it up on one finger.
  const s1 = (c, t) => {
    sky(c, t); sun(c, t);
    const drop = ease.outBack(inv(0, 0.6, t)), bob = Math.sin(t * 2.2) * 10;
    shadowUnder(c, 380, GY + 18, 260);
    inch(c, t, { x: 380, y: GY, mood: t < 1.5 ? 'amazed' : 'proud', arms: [0.35, -2.7], look: [0.1, -0.7], squash: 1 - 0.04 * Math.exp(-(((t - 0.6) * 6) ** 2)) });
    cloud(c, 470 + (1 - drop) * 200, 920 + (1 - drop) * -800 + bob, 470, 300, { seed: 3, t });
    const dx = 380 + 87; void dx;
    diagonal(c);
  };
  // 2: it is so light that Inch walks along with three tiny clouds on strings
  const s2 = (c, t) => {
    sky(c, t, { pal: 'dusk' }); sun(c, t); const q = t - S.s2, x = 200 + q * 260, hop = Math.abs(Math.sin(q * 7)) * 26;
    shadowUnder(c, x, GY + 18, 240);
    inch(c, t, { x, y: GY - hop, mood: 'happy', arms: [2.5, -2.5], look: [0.3, -0.5], lean: 0.05 * Math.sin(q * 7) });
    for (const [k, dx, h, s] of [[0, -90, 620, 1], [1, 20, 760, 0.8], [2, 120, 560, 0.9]]) {
      const cx = x + dx * 1.2 + Math.sin(q * 3 + k) * 26, cy = GY - h - hop * 0.5 + Math.sin(q * 2.6 + k * 2) * 24;
      c.strokeStyle = INKC; c.lineWidth = 5; c.beginPath(); c.moveTo(x + (k - 1) * 40, GY - 260 - hop); c.lineTo(cx, cy + 50 * s); c.stroke();
      cloud(c, cx, cy, 230 * s, 150 * s, { seed: 6 + k, t });
    }
    diagonal(c);
  };
  // 3: a cloud pillow: Inch naps on it
  const s3 = (c, t) => {
    sky(c, t, { ground: 1450, pal: 'night' }); const q = t - S.s3, bob = Math.sin(q * 2.2) * 14;
    fill(c, 'rgba(20,19,26,0.12)');
    cloud(c, 560, 1000 + bob, 760, 420, { seed: 11, t });
    c.save(); c.translate(500, 930 + bob); c.rotate(-1.35); inch(c, t * 0.5, { x: 0, y: 0, size: 380, mood: 'sleepy', arms: 'hug', look: [0, 0.6], blink: 0 }); c.restore();
    for (let k = 0; k < 3; k++) { const p = (q * 0.7 + k / 3) % 1; c.save(); c.globalAlpha = Math.sin(p * Math.PI); text(c, 'Z', 730 + p * 120 + k * 22, 700 - p * 260, { font: 'A900', size: 70 + k * 26, fill: C.cream, stroke: 6, strokeColor: INKC }); c.restore(); }
    diagonal(c);
  };
  // 4: oops! The cloud is heavy. It presses Inch down into the ground, gently and funnily, then Inch steps out.
  const s4 = (c, t) => {
    sky(c, t); sun(c, t); const q = t - S.s4, press = ease.out(inv(0, 0.5, q)) * (1 - smooth(1.0, 1.4, q));
    const sq = 1 - 0.32 * press, px = 380 + (q > 1.05 ? 0 : 0);
    shadowUnder(c, 380, GY + 18, 260 + press * 80);
    inch(c, t, { x: px, y: GY + 26 * press, mood: press > 0.15 ? 'puzzled' : 'amazed', arms: [0.4 + press * 0.5, -2.7 + press * 0.6], look: [0.1, -0.8], squash: sq, lean: 0.03 * Math.sin(q * 30) * press });
    cloud(c, 470 - press * 40 * (1 - smooth(1.0, 1.4, q)), 930 + press * 90, 500, 320, { seed: 3, t, face: 'sleep', squash: 1 - 0.1 * press });
    const k = ease.outBack(inv(0.15, 0.5, q)) * (1 - smooth(1.2, 1.5, q));
    if (k > 0.01) { c.save(); c.translate(540, 330); c.scale(k, k); c.rotate(-0.06); poly(c, [[-250, -80], [220, -100], [260, 40], [-230, 90]], C.tomato); poly(c, [[20, -100], [220, -100], [260, 40], [0, 70]], '#9E1620'); text(c, 'OOPS!', 0, 42, { font: 'A900', size: 112, fill: C.cream, track: 2 }); c.restore(); }
    for (let i = 0; i < 6; i++) { const p = press * Math.sin(q * 30 + i); if (press > 0.3) poly(c, [[380 - 230 + i * 90, GY + 10], [380 - 200 + i * 90 + p * 8, GY - 30 - press * 20], [380 - 170 + i * 90, GY + 10]], 'rgba(235,217,175,0.9)'); }
    diagonal(c);
  };
  // 5: the truth, in elephants. One hundred of them: ten rows of ten, each row popping in.
  const s5 = (c, t) => {
    fill(c, C.cobalt); poly(c, [[-200, 1330], [1300, 1290], [1300, 2200], [-200, 2200]], C.deep);
    const q = t - S.s5;
    cloud(c, 560, 500 + Math.sin(q * 1.6) * 12, 500, 250, { seed: 3, t, face: 'wink' });
    for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) {
      const at = hundred - 0.25 + j * 0.105 + i * 0.006, k = ease.outBack(inv(at, at + 0.3, t)); if (k <= 0) continue;
      const x = GRID.x0 + i * GRID.dx + (j % 2) * 20, y = GRID.y0 + j * GRID.dy, bob = Math.sin(t * 3 + i + j) * 3;
      c.save(); c.translate(x + 50, y + 90 + bob); c.scale(k * 0.92, k * 0.92); c.drawImage(ELE[j % 2], -55, -96); c.restore();
    }
    const lab = ease.out(inv(hundred, hundred + 0.3, t));
    if (lab > 0.01) { c.save(); c.translate(540, 300); c.scale(lab, lab); poly(c, [[-300, -68], [270, -84], [300, 40], [-270, 60]], C.tomato); poly(c, [[60, -80], [270, -84], [300, 40], [20, 56]], '#9E1620'); text(c, '100 elephants', 0, 16, { font: 'A900', size: 74, fill: C.cream, track: 1 }); c.restore(); }
    diagonal(c);
  };
  // 6: so why does it not fall? Inch, small, looks up at the big cloud from low down
  const s6 = (c, t) => {
    sky(c, t, { ground: 1500 }); const q = t - S.s6;
    cloud(c, 620, 610 + Math.sin(q * 1.4) * 14, 900, 540, { seed: 3, t, face: 'wink' });
    shadowUnder(c, 250, 1518, 220);
    inch(c, t, { x: 250, y: 1500, size: 280, mood: 'puzzled', arms: 'hips', look: [0.5, -0.9], lean: -0.04 });
    const k = ease.outBack(inv(0.3, 0.7, q)); if (k > 0.01) { c.save(); c.translate(250, 1080); c.scale(k, k); poly(c, [[-48, -90], [-8, -120], [42, -88], [38, -34], [2, -10], [-8, 20], [-22, 20], [-18, -20], [30, -44], [30, -70], [-4, -94], [-28, -80]], C.cream); c.restore(); }
    diagonal(c);
  };
  // 7: the drops are tiny and far apart: Inch floats among them and measures the gap with his tape
  const drops = Array.from({ length: 40 }, (_, i) => { const r = rng(40 + i); return { x: 60 + r() * 960, y: 260 + r() * 1100, p: r() * 6.28, s: 20 + r() * 12 }; });
  const s7 = (c, t) => {
    fill(c, C.cobalt); poly(c, [[-100, 200], [1300, 0], [1300, 2100], [-100, 2100]], '#2B4F9E'); const q = t - S.s7;
    for (const d of drops) { const x = d.x + Math.sin(t * 0.9 + d.p) * 20, y = d.y + Math.cos(t * 0.7 + d.p) * 16 + q * 10; poly(c, [[x, y - d.s], [x + d.s * 0.7, y], [x, y + d.s * 1.2], [x - d.s * 0.7, y]], CLOUD); poly(c, [[x, y - d.s], [x + d.s * 0.7, y], [x, y + d.s * 1.2]], CLOUD_D); }
    const ix = 420 + Math.sin(q * 1.3) * 30, iy = 900 + Math.cos(q * 1.1) * 25, tl = 330 * smooth(0.4, 1.2, q);
    inch(c, t, { x: ix, y: iy + 140, size: 290, mood: 'amazed', arms: [2.2, -1.5], look: [0.7, -0.2], tape: tl, tapeDir: -0.34, lean: 0.04 * Math.sin(q * 2) });
    const k = smooth(1.3, 1.7, q); // the gap is wide: a tomato bracket between two drops
    if (k > 0) { c.save(); c.globalAlpha *= k; c.strokeStyle = C.tomato; c.lineWidth = 9; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(700, 1250); c.lineTo(700, 1290); c.lineTo(980, 1290); c.lineTo(980, 1250); c.stroke(); c.restore(); }
    diagonal(c);
  };
  // 8: the air holds the drops up. Rising air drawn as cream chevrons; the cloud floats. Framed like the first shot, Inch touches it with one finger.
  const s8 = (c, t) => {
    sky(c, t); sun(c, t); const q = t - S.s8, hover = Math.sin(q * 1.8) * 14, rise = inv(0.2, 1.2, q);
    for (let i = 0; i < 5; i++) { const p = (q * 0.32 + i * 0.2) % 1, x = 690 + ((i % 3) - 1) * 150 + Math.sin(i) * 20, y = GY - 120 - p * 560; c.save(); c.globalAlpha = Math.sin(p * Math.PI) * 0.9 * rise; poly(c, [[x - 46, y + 30], [x, y - 24], [x + 46, y + 30], [x + 46, y + 56], [x, y + 2], [x - 46, y + 56]], C.coral); c.restore(); }
    shadowUnder(c, 380, GY + 18, 260);
    const fin = smooth(3.0, 3.6, q), up = ease.out(fin) * 22;
    inch(c, t, { x: 380, y: GY, mood: q < 3.2 ? 'amazed' : 'proud', arms: [0.35, -2.7 + fin * 0.05], look: [0.1, -0.7], squash: 1 - 0.03 * Math.sin(q * 5) * fin });
    cloud(c, 470, 920 + hover - up, 470, 300, { seed: 3, t });
    diagonal(c);
  };

  const mid = [540, 900];
  const { draw, shots } = film(T, [
    { t: 0, size: 'medium', cam: [[1.0, 540, 940], [1.08, 500, 900]], draw: s1 },
    { t: S.s2, size: 'wide', into: 'push', cam: [[0.9, 540, 1000], [0.9, 660, 1000]], draw: s2 },
    { t: S.s3, size: 'close', into: 'push', cam: [[1.0, 540, 960], [1.1, 560, 980]], draw: s3 },
    { t: S.s4, size: 'medium', cam: [[1.0, 540, 940], [1.1, 520, 1000]], draw: s4 },
    { t: S.s5, size: 'wide', cam: [[1.0, 540, 940], [1.06, 540, 960]], draw: s5 },
    { t: S.s6, size: 'medium', into: 'fade', cam: [[1.0, 540, 1000], [1.08, 540, 960]], draw: s6 },
    { t: S.s7, size: 'close', cam: [[1.0, 540, 900], [1.1, 540, 980]], draw: s7 },
    { t: S.s8, size: 'wide', into: 'push', cam: [[1.0, 540, 940], [1.08, 500, 900]], draw: s8 },
  ].map((s) => ({ ...s, cam: s.cam.map(([z, x, y]) => [z, Math.min(W - 540 / z, Math.max(540 / z, x)), Math.min(H - 1020 / z, Math.max(900 / z, y))]) })));

  const at = (t, type, o = {}) => ({ t, type, ...o });
  const cues = [
    at(0.05, 'whoosh', { d: 0.4, up: false, peak: 0.3, lo: 400, hi: 2600, gain: 0.35 }), at(0.5, 'pop', { pitch: 0.7, gain: 0.5 }),
    at(S.s2, 'whoosh', { d: 0.4, up: true, peak: 0.3, lo: 400, hi: 2400, gain: 0.25 }), ...[0, 1, 2, 3, 4, 5].map((k) => at(S.s2 + 0.3 + k * 0.3, 'note', { note: 76 + [0, 2, 4, 2, 4, 7][k], d: 0.2, gain: 0.35 })),
    at(S.s3, 'whoosh', { d: 0.4, up: true, peak: 0.3, lo: 300, hi: 1800, gain: 0.2 }), at(S.s3 + 0.5, 'note', { note: 64, d: 0.7, gain: 0.3 }), at(S.s3 + 1.3, 'note', { note: 60, d: 0.8, gain: 0.3 }),
    at(S.s4 + 0.1, 'riser', { d: 0.4, note: 55, gain: 0.3 }), at(S.s4 + 0.5, 'impact', { size: 0.4, gain: 0.5 }), at(S.s4 + 1.1, 'pop', { pitch: 1.2, gain: 0.4 }),
    ...Array.from({ length: 10 }, (_, j) => at(hundred - 0.25 + j * 0.105, 'pop', { pitch: 0.7 + j * 0.07, gain: 0.3 })), at(hundred + 0.05, 'stamp', { gain: 0.35 }), at(hundred + 0.08, 'chime', { note: 72, chord: [0, 4, 7, 12], d: 1.4, gain: 0.4 }),
    at(S.s6 + 0.3, 'tick', { pitch: 1.0, gain: 0.5 }), at(S.s7, 'whoosh', { d: 0.5, up: true, peak: 0.4, lo: 300, hi: 2600, gain: 0.25 }), ...[0, 1, 2].map((k) => at(S.s7 + 0.9 + k * 0.5, 'note', { note: 84 + k * 2, d: 0.3, gain: 0.3 })),
    at(S.s8, 'whoosh', { d: 0.5, up: true, peak: 0.4, lo: 300, hi: 2600, gain: 0.25 }), at(S.s8 + 3.0, 'chime', { note: 76, chord: [0, 4, 7, 12], d: 1.6, gain: 0.35 }), at(S.s8 + 3.1, 'pop', { pitch: 1.3, gain: 0.3 }),
  ];
  const sections = [{ t: 0, pad: 0.5, bass: 0.6, arp: 0.3, drums: 0.3 }, { t: S.s2, pad: 0.6, bass: 0.7, arp: 0.6, drums: 0.5 }, { t: S.s4, pad: 0.4, bass: 0.5, arp: 0.2, drums: 0.2 }, { t: S.s5, pad: 0.8, bass: 0.8, arp: 0.7, drums: 0.5 }, { t: S.s6, pad: 0.5, bass: 0.4, arp: 0.3, drums: 0.1 }, { t: S.s8, pad: 0.8, bass: 0.8, arp: 0.8, drums: 0.5 }];
  return { draw, shots, cues, sections, vignette: 0.1, grain: 0.02, captions: { y: 1476, x: 540, size: 96, max: 880 }, shutter: () => 1 };
}

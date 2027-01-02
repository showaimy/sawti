// Loop, grainy look: four clay animals sing "Are you sleeping?" as a round from the windows of a round clay tower, and Inch conducts.
// The tune is "Frère Jacques" (France, 18th century, public domain), sung as a four-part round: each voice comes in two bars after the one before it.
// Because a round is a circle, 8 bars of 4 beats at 112 a minute (17.14 s) show every voice on every line, and the picture at the end is the picture at the start.
// Nothing here is a fact about animals: it is a song. The sound is made by engine/audio.py.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import * as L from '../../engine/lib/looks.mjs';
const { W, H, lerp, inv, smooth, ease, mix, rng, clamp } = K;
const C = L.colours('grainy'), SH = '#7E2F63', PLUM = '#3B2350', DEEP = '#3A1F66';
const BPM = 112, BEAT = 60 / BPM, BARS = 8, T = BARS * 4 * BEAT;
const frac = (x) => x - Math.floor(x);
const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };

// ---------- the tune: [start beat, note, beats long] ----------
const [Cn, Dn, En, Fn, Gn, An, Gl] = [72, 74, 76, 77, 79, 81, 67];
const MEL = [];
const add = (s, n, d) => MEL.push({ s, n, d });
for (const o of [0, 4]) { add(o, Cn, 1); add(o + 1, Dn, 1); add(o + 2, En, 1); add(o + 3, Cn, 1); }
for (const o of [8, 12]) { add(o, En, 1); add(o + 1, Fn, 1); add(o + 2, Gn, 2); }
for (const o of [16, 20]) { add(o, Gn, 0.5); add(o + 0.5, An, 0.5); add(o + 1, Gn, 0.5); add(o + 1.5, Fn, 0.5); add(o + 2, En, 1); add(o + 3, Cn, 1); }
for (const o of [24, 28]) { add(o, Cn, 1); add(o + 1, Gl, 1); add(o + 2, Cn, 2); }
const VOICE = [{ shift: 12, gain: 0.5, pan: -0.5 }, { shift: 0, gain: 0.75, pan: -0.18 }, { shift: -12, gain: 0.85, pan: 0.18 }, { shift: -24, gain: 1, pan: 0.5 }];
const TONES = { 72: C.coral, 74: C.yolk, 76: C.moss, 77: C.lilac, 79: C.sky, 81: '#F5E6B8', 67: C.lilac };
const NOTE_COL = (n) => TONES[n];

/** What voice v is singing at time t. */
function singing(v, t) {
  const lb = (((t / BEAT - 8 * v) % 32) + 32) % 32, n = MEL.findLast((m) => m.s <= lb + 1e-9);
  return { n, since: (lb - n.s) * BEAT, left: (n.s + n.d - lb) * BEAT };
}
const pitch = (n) => clamp((n - 67) / 14);

// ---------- the four windows and the four singers ----------
const X = 420, WIN = [500, 760, 1020, 1280], SILL = (i) => WIN[i] + 20, GROUND = 1385, R = 118;
const PAL = [
  { sky: C.sky, ground: C.coral, sun: '#FBE08A' },
  { sky: '#F2CF62', ground: C.lilac, sun: '#FFF3D8' },
  { sky: C.coral, ground: '#5F9DDB', sun: '#FBE08A' },
  { sky: '#C7B1E6', ground: '#1B5236', sun: '#FBE08A' },
];
const pal = (t) => {
  const b = t / BEAT, p = Math.floor(b / 8) % 4, q = (b % 8) * BEAT, a = PAL[(p + 3) % 4], z = PAL[p], k = smooth(0, 0.9, q);
  return { sky: mix(a.sky, z.sky, k), ground: mix(a.ground, z.ground, k), sun: mix(a.sun, z.sun, k) };
};

function eyes(c, x, y, r, open, t, off = 0) { // happy closed eyes while singing, dots when resting
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.36, ey = y - r * 0.18;
    c.strokeStyle = PLUM; c.lineWidth = r * 0.075; c.lineCap = 'round';
    c.beginPath(); c.arc(ex, ey + r * 0.05, r * 0.11, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    oval(c, x + s * r * 0.58, y + r * 0.1, r * 0.13, r * 0.08, 'rgba(240,92,92,0.35)');
  }
}
function mouth(c, x, y, w, open, tongue = '#F0607A') {
  const h = 6 + open * w * 0.95;
  oval(c, x, y + h * 0.35, w * (0.5 + open * 0.35), h * 0.62, '#4A1530'); oval(c, x, y + h * 0.7, w * 0.3 * (0.6 + open * 0.4), h * 0.28, tongue);
}
const HEADS = {
  pig(c, x, y, o, t) {
    for (const s of [-1, 1]) { c.save(); c.translate(x + s * R * 0.62, y - R * 0.72); c.rotate(s * 0.55); L.ball(c, (d) => d.ellipse(0, 0, R * 0.3, R * 0.42, 0, 0, 7), -R * 0.06, -R * 0.1, R * 0.42, '#E96F63', { shade: DEEP, dark: 0.5 }); c.restore(); }
    L.ball(c, null, x, y, R, C.coral, { shade: '#8C2A5A', dark: 0.6, light: 0.25 });
    eyes(c, x, y, R, o, t);
    L.ball(c, (d) => d.ellipse(x, y + R * 0.1, R * 0.44, R * 0.3, 0, 0, 7), x - R * 0.1, y + R * 0.05, R * 0.44, '#FFB3A1', { shade: '#8C2A5A', dark: 0.4 });
    for (const s of [-1, 1]) oval(c, x + s * R * 0.15, y + R * 0.08, R * 0.06, R * 0.09, '#8C2A5A');
    mouth(c, x, y + R * 0.4, R * 0.42, o);
  },
  penguin(c, x, y, o, t) {
    const G = '#2B6B49';
    L.ball(c, null, x, y, R, G, { shade: '#0C2A1A', dark: 0.6, light: 0.22 });
    L.ball(c, (d) => d.ellipse(x, y + R * 0.2, R * 0.78, R * 0.7, 0, 0, 7), x - R * 0.2, y, R * 0.8, '#EEF1E2', { shade: '#7E8FA8', dark: 0.35, light: 0.05 });
    eyes(c, x, y - R * 0.05, R, o, t);
    const h = 4 + o * R * 0.3; // the beak: a top half and a bottom half
    c.fillStyle = '#E58A1E'; c.beginPath(); c.moveTo(x - R * 0.3, y + R * 0.25); c.quadraticCurveTo(x, y + R * 0.05, x + R * 0.3, y + R * 0.25); c.quadraticCurveTo(x, y + R * 0.3, x - R * 0.3, y + R * 0.25); c.fill();
    oval(c, x, y + R * 0.3 + h * 0.5, R * 0.22, h * 0.5 + 2, '#4A1530'); c.fillStyle = C.yolk; c.beginPath(); c.moveTo(x - R * 0.25, y + R * 0.33 + h); c.quadraticCurveTo(x, y + R * 0.5 + h, x + R * 0.25, y + R * 0.33 + h); c.quadraticCurveTo(x, y + R * 0.3 + h, x - R * 0.25, y + R * 0.33 + h); c.fill();
  },
  lion(c, x, y, o, t) {
    const r = rng(7); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.2; L.ball(c, null, x + Math.cos(a) * R * 0.92, y + Math.sin(a) * R * 0.9, R * 0.36, i % 2 ? '#E0892C' : '#CF6F26', { shade: '#6A2418', dark: 0.5 }); }
    for (const s of [-1, 1]) L.ball(c, null, x + s * R * 0.62, y - R * 0.78, R * 0.24, C.yolk, { shade: '#8C2A5A', dark: 0.5 });
    L.ball(c, null, x, y, R * 0.92, C.yolk, { shade: '#8C2A5A', dark: 0.5, light: 0.3 });
    eyes(c, x, y, R * 0.92, o, t);
    L.ball(c, (d) => d.ellipse(x, y + R * 0.22, R * 0.4, R * 0.28, 0, 0, 7), x - R * 0.1, y + R * 0.18, R * 0.4, '#FFE39A', { shade: '#B86A2A', dark: 0.3 });
    c.fillStyle = '#A8344A'; c.beginPath(); c.moveTo(x - R * 0.13, y + R * 0.12); c.lineTo(x + R * 0.13, y + R * 0.12); c.lineTo(x, y + R * 0.26); c.closePath(); c.fill();
    mouth(c, x, y + R * 0.4, R * 0.36, o);
  },
  hippo(c, x, y, o, t) {
    const P = C.lilac;
    for (const s of [-1, 1]) L.ball(c, null, x + s * R * 0.78, y - R * 0.6, R * 0.22, '#9B7CC8', { shade: DEEP, dark: 0.5 });
    L.ball(c, (d) => d.ellipse(x, y, R * 1.08, R * 0.95, 0, 0, 7), x, y - R * 0.1, R * 1.1, P, { shade: DEEP, dark: 0.6, light: 0.22 });
    for (const s of [-1, 1]) { L.ball(c, null, x + s * R * 0.5, y - R * 0.8, R * 0.2, P, { shade: DEEP, dark: 0.5 }); oval(c, x + s * R * 0.5, y - R * 0.78, R * 0.065, R * 0.06 + 2 * (1 - o * 0), PLUM); }
    L.ball(c, (d) => d.ellipse(x, y + R * 0.25, R * 0.95, R * 0.6, 0, 0, 7), x - R * 0.2, y + R * 0.1, R * 0.95, '#D7C4EE', { shade: '#6A4A9A', dark: 0.35, light: 0.08 });
    for (const s of [-1, 1]) oval(c, x + s * R * 0.3, y, R * 0.07, R * 0.05, '#6A4A9A');
    const h = 8 + o * R * 0.75; oval(c, x, y + R * 0.38 + h * 0.4, R * 0.62, h * 0.6, '#4A1530'); oval(c, x, y + R * 0.38 + h * 0.75, R * 0.4, h * 0.26, '#F0607A');
    c.fillStyle = '#FFF3D8'; c.fillRect(x - R * 0.32, y + R * 0.36, R * 0.16, Math.min(R * 0.22, h * 0.4)); c.fillRect(x + R * 0.16, y + R * 0.36, R * 0.16, Math.min(R * 0.22, h * 0.4));
    for (const s of [-1, 1]) { c.strokeStyle = PLUM; c.lineWidth = R * 0.07; c.lineCap = 'round'; c.beginPath(); c.arc(x + s * R * 0.62, y + R * 0.02, R * 0.1, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
  },
};
const ANIMALS = [HEADS.penguin, HEADS.pig, HEADS.lion, HEADS.hippo], PAW = ['#2B6B49', C.coral, C.yolk, C.lilac];

// ---------- the world, drawn once ----------
const tower = (d) => { d.moveTo(X - 265, GROUND - 6); d.lineTo(X - 265, 560); d.arc(X, 560, 265, Math.PI, 0); d.lineTo(X + 265, GROUND - 6); d.closePath(); };
const back = L.sprite(W, 1500, (c) => { // the tower and its windows, with no sky behind
  L.ball(c, tower, X - 90, 760, 520, C.moss, { shade: C.bottle, dark: 0.82, light: 0.18 });
  c.save(); c.beginPath(); tower(c); c.clip();
  const r = rng(5); c.strokeStyle = 'rgba(255,255,255,0.10)'; c.lineWidth = 14; c.lineCap = 'round';
  for (let i = 0; i < 24; i++) { const y = 340 + i * 50 + r() * 20; c.beginPath(); c.moveTo(X - 265, y); c.quadraticCurveTo(X, y + 26, X + 265, y); c.stroke(); }
  c.restore();
  for (let i = 0; i < 4; i++) {
    const s = SILL(i);
    c.fillStyle = '#10301F'; c.beginPath(); c.moveTo(X - 165, s); c.lineTo(X - 165, s - 70); c.ellipse(X, s - 70, 165, 100, 0, Math.PI, 0); c.lineTo(X + 165, s); c.closePath(); c.fill();
    const g = c.createLinearGradient(0, s - 170, 0, s); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fill();
  }
});
const lip = (c, i) => { const s = SILL(i); L.ball(c, (d) => d.roundRect(X - 195, s - 2, 390, 44, 22), X - 60, s, 190, '#8CBB5A', { shade: C.bottle, dark: 0.55, light: 0.25 }); };

const CLOUDS = [{ x: 780, y: 620, s: 1 }, { x: 930, y: 1000, s: 0.75 }, { x: 610, y: 260, s: 0.8 }];
const PEBBLES = [[60, 1500, 52, C.yolk], [640, 1470, 40, C.lilac], [980, 1560, 70, C.moss], [300, 1640, 84, C.sky], [760, 1700, 58, C.coral]];

// ---------- one picture ----------
export default async function () {
  function draw(c, t) {
    const b = t / BEAT, p = pal(t), ph = Math.floor(b / 8) % 4, fr = (b % 8) / 8;
    // the camera follows the voice that is just coming in, and breathes
    const prev = WIN[(ph + 3) % 4], cyw = lerp(prev, WIN[ph], smooth(0, 0.22, fr)), cy = 880 + (cyw - 890) * 0.32, z = 1.1 + 0.06 * Math.sin((t / T) * 6.2832 * 2 - 1.2);
    c.save(); c.translate(W / 2, 900); c.scale(z, z); c.translate(-W / 2 - 70 * Math.sin((t / T) * 6.2832 * 2), -cy);
    // sky and ground: two plain colours
    c.fillStyle = p.sky; c.fillRect(-300, -700, W + 600, GROUND + 700);
    c.fillStyle = p.ground; c.fillRect(-300, GROUND - 4, W + 600, 1200);
    L.ball(c, null, 905, 300, 125, p.sun, { shade: '#C8742F', dark: 0.35, light: 0.2 });
    for (const [i, k] of CLOUDS.entries()) { const x = ((k.x + (t / T) * W * (1 + i * 0) + 300) % (W + 600)) - 300; L.longShadow(c, x, k.y + 70 * k.s, 150 * k.s, 150 * k.s, SH, 0.22); for (const [dx, dy, r] of [[0, 0, 70], [70, -26, 86], [150, 0, 66], [60, 24, 70]]) L.ball(c, null, x + dx * k.s, k.y + dy * k.s, r * k.s, '#F4EAFB', { shade: '#6A5AA8', dark: 0.35, light: 0.05 }); }
    // long shadows on the ground, all thrown to the right
    L.longShadow(c, X + 10, GROUND + 6, 540, 620, SH, 0.5);
    for (const [x, y, r, col] of PEBBLES) { L.longShadow(c, x, y + r * 0.85, r * 1.5, r * 2.4, SH, 0.45); L.ball(c, null, x, y, r, col, { shade: '#3A1F66', dark: 0.6 }); }
    c.drawImage(back, 0, 0);
    // the four singers
    const balls = [];
    for (let v = 0; v < 4; v++) {
      const { n, since, left } = singing(v, t), pn = pitch(n.n + 0 - VOICE[v].shift), open = clamp(since / 0.04) * clamp((left - 0.015) / 0.06) * (0.55 + 0.45 * pn);
      const up = 0.78 + 0.22 * pn + 0.16 * Math.exp(-since * 11) + (ph === v ? 0.1 * Math.sin(Math.PI * clamp(fr * 4)) : 0);
      const hy = SILL(v) + 30 - 105 * up, sq = 1 + 0.05 * Math.exp(-since * 14) * Math.cos(since * 40);
      c.save(); c.beginPath(); c.rect(0, 0, W, SILL(v) - 1); c.clip();
      c.translate(X, hy); c.scale(1 / Math.sqrt(sq) , sq); c.translate(-X, -hy);
      ANIMALS[v](c, X, hy, open, t); c.restore();
      for (const s of [-1, 1]) { c.save(); c.beginPath(); c.rect(0, 0, W, SILL(v) + 6); c.clip(); L.ball(c, null, X + s * (118 + 6 * open), SILL(v) - 6 - 14 * Math.exp(-since * 10), 34, PAW[v], { shade: '#3A1F66', dark: 0.6 }); c.restore(); }
      lip(c, v);
    }
    // note balls fly out of the mouths
    for (let v = 0; v < 4; v++) for (const m of MEL) for (const cyc of [-1, 0]) {
      const at = (m.s + 8 * v) * BEAT; let age = t - at; age = ((age % T) + T) % T; if (age > 1.5) continue;
      const fromX = X + R * 0.3, hy = SILL(v) + 30 - 105 * 1, k = age / 1.5, r0 = 30 + 22 * pitch(m.n), wob = Math.sin(age * 6 + m.s) * 16;
      balls.push({ x: fromX + 70 + 470 * ease.out(k) + (m.s % 3) * 24, y: hy + 30 - 330 * k + 260 * k * k + wob, r: r0 * (1 - smooth(0.7, 1, k)) * (0.4 + 0.6 * smooth(0, 0.08, k)), col: NOTE_COL(m.n), a: 1 });
      break;
    }
    for (const q of balls) if (q.r > 2) L.ball(c, null, q.x, q.y, q.r, q.col, { shade: '#3A1F66', dark: 0.55, light: 0.25 });
    // Inch conducts
    const up = Math.abs(Math.sin(Math.PI * b)), entry = Math.exp(-((b % 8) * 1.4)), cheer = entry > 0.25;
    drawInch(c, { x: 860, y: 1362 - 22 * up - 70 * entry * Math.sin(Math.PI * clamp((b % 8) / 0.9)), size: 340, t, mood: cheer ? 'amazed' : 'happy', look: [-0.85, -0.55 + 0.3 * (ph / 3)],
      arms: cheer ? [2.5, -0.9 - 0.6 * up] : [1.95 + 0.42 * Math.cos(Math.PI * 2 * b / 2), -0.55 - 0.3 * Math.sin(Math.PI * b)], squash: 1 - 0.06 * Math.exp(-((b % 1)) * 7), lean: -0.05 * Math.cos(Math.PI * 2 * b / 2), shadow: false });
    c.restore();
  }
  const cues = [];
  for (let v = 0; v < 4; v++) for (const m of MEL) {
    const at = ((m.s + 8 * v) * BEAT) % T;
    cues.push({ t: at, type: 'note', note: m.n + VOICE[v].shift, d: m.d * BEAT * 1.6 + 0.3, pan: VOICE[v].pan, gain: VOICE[v].gain * (v === 3 ? 0.62 : 0.42) });
  }
  for (let i = 0; i < 32; i++) if (i % 2) cues.push({ t: i * BEAT, type: 'tick', pitch: 1.2, gain: 0.18 });
  for (let p = 0; p < 4; p++) cues.push({ t: p * 8 * BEAT, type: 'pop', pitch: 0.9 + p * 0.08, gain: 0.35 });
  return { draw, duration: T, cues, sections: [{ t: 0, pad: 0, bass: 0, arp: 0, drums: 0 }], vignette: 0, grain: 0.012, captions: false, shutter: () => 1 };
}

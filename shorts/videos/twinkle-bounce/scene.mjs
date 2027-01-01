// Inch plays "Twinkle, Twinkle, Little Star" by bouncing down a rainbow staircase. The example for loops: no words, one tune, no end.
// The melody is "Ah! vous dirai-je, maman" (France, 1761), in the public domain; the sound is made by engine/audio.py.
// Seamless because everything repeats with the tune: 42 notes = 7 zigzags of 6 bars, and both layers of the background
// are as tall as the fall of one round, so the picture at 24 s is the picture at 0 s.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
const { W, H, lerp, inv, smooth, ease, mix, rng } = K;
const INK = '#3A2410', BEAT = 0.5, STEP = 205, TUNE = 'CCGGAAG- FFEEDDC- GGFFEED- GGFFEED- CCGGAAG- FFEEDDC-'.replaceAll(' ', '');
const TONE = { C: [72, '#FF5A4F'], D: [74, '#FF9A3C'], E: [76, '#FFD23F'], F: [77, '#5CCB6B'], G: [79, '#35B8E8'], A: [81, '#8A6BE8'] };
const BASS = [48, 48, 53, 48, 53, 48, 55, 48, 48, 53, 48, 55, 48, 53, 48, 55, 48, 48, 53, 48, 53, 48, 55, 48]; // one every two beats
const SEATS = [205, 425, 645, 865], ZIG = [0, 1, 2, 3, 2, 1];
const SKIES = [['#2B2F7E', '#6A5FC2'], ['#FF8FA3', '#FFD29B'], ['#3DBBE5', '#C4F2F0'], ['#49B98A', '#DDF5A8'], ['#C77DE0', '#FFC3E1'], ['#26408F', '#5FA6E0']];

const notes = [];
for (let i = 0; i < TUNE.length; i++) if (TUNE[i] !== '-') notes.push({ t: i * BEAT, tone: TUNE[i], long: TUNE[i + 1] === '-', x: SEATS[ZIG[notes.length % 6]], y: notes.length * STEP });
const N = notes.length, T = TUNE.length * BEAT, FALL = N * STEP;
const note = (i) => { const r = Math.floor(i / N), n = notes[i - r * N]; return { ...n, t: n.t + r * T, y: n.y + r * FALL }; };
const hop = (t) => { const r = Math.floor(t / T), q = t - r * T; return notes.findLastIndex((n) => n.t <= q + 1e-6) + r * N; };
const fallen = (t) => { const i = hop(t), a = note(i), b = note(i + 1); return lerp(a.y, b.y, inv(a.t, b.t, t)); };
const camera = (t) => { let s = 0; for (let k = -6; k <= 6; k++) s += fallen(t + k * 0.13); return s / 13; };
const ZOOM = 1.45, across = (t) => { let s = 0; for (let k = -6; k <= 6; k++) { const q = t + k * 0.13, i = hop(q), a = note(i), b = note(i + 1); s += lerp(a.x, b.x, inv(a.t, b.t, q)); } return lerp(W / 2, s / 13, 0.75); };
const wrap = (v, m) => ((v % m) + m) % m;

const far = (() => { const r = rng(8), out = []; for (let i = 0; i < 46; i++) out.push({ x: r() * W, y: (i / 46) * (FALL / 2), s: 60 + r() * 120, k: r(), p: r() * 6 }); return out; })();
function star(c, x, y, r, rot, fill, line = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath();
  for (let i = 0; i < 10; i++) { const q = (i / 10) * 6.2832 - 1.5708, d = i % 2 ? r * 0.5 : r; c.lineTo(Math.cos(q) * d, Math.sin(q) * d); }
  c.closePath(); c.fillStyle = fill; c.fill(); if (line) { c.lineJoin = 'round'; c.lineWidth = line; c.strokeStyle = INK; c.stroke(); } c.restore();
}

export default async function () {
  function draw(c, t) {
    const cam = camera(t), top = cam - 830; // the bar just played sits a little above the middle
    const at = wrap(cam / FALL, 1) * 6, i0 = Math.floor(at) % 6, k = smooth(0.72, 1, at % 1), sky = [0, 1].map((j) => mix(SKIES[i0][j], SKIES[(i0 + 1) % 6][j], k));
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const d of far) { // the far layer moves at half speed
      const y = wrap(d.y - cam / 2 + 300, FALL / 2) - 300; if (y > H + 200) continue;
      c.save(); c.globalAlpha = 0.28;
      if (d.k < 0.5) star(c, d.x, y, d.s * 0.7, Math.sin((t / T) * 6.2832 * 3 + d.p) * 0.4, '#FFFFFF');
      else { c.fillStyle = '#FFFFFF'; c.beginPath(); for (const [a, b, r] of [[0, 0, 0.6], [0.62, -0.2, 0.75], [1.25, 0, 0.55]]) { c.moveTo(d.x + (a - 0.6 + r) * d.s, y + b * d.s); c.arc(d.x + (a - 0.6) * d.s, y + b * d.s, r * d.s, 0, 7); } c.fill(); }
      c.restore();
    }
    c.save(); c.translate(W / 2, 830); c.scale(ZOOM, ZOOM); c.translate(-across(t), -830);
    const now = hop(t), a = note(now), b = note(now + 1), u = inv(a.t, b.t, t);
    for (let i = now - 6; i < now + 9; i++) { // the bars
      const n = note(i), y = n.y - top; if (y < -150 || y > H + 150) continue;
      const since = t - n.t, hit = since >= 0 ? Math.exp(-since * 5) : 0, col = TONE[n.tone][1], push = since >= 0 ? Math.sin(since * 26) * Math.exp(-since * 7) * 26 : 0;
      c.save(); c.translate(n.x, y + push);
      if (hit > 0.02) K.glow(c, 0, 20, 330, col, hit * 0.8);
      c.fillStyle = 'rgba(20,10,40,0.18)'; c.beginPath(); c.roundRect(-104, 18, 208, 62, 31); c.fill();
      c.beginPath(); c.roundRect(-104, 0, 208, 62, 31); c.fillStyle = mix(col, '#FFFFFF', hit * 0.55); c.fill(); c.lineWidth = 9; c.strokeStyle = INK; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.roundRect(-76, 12, 112, 13, 7); c.fill();
      for (const q of [-78, 78]) { c.fillStyle = INK; c.beginPath(); c.arc(q, 38, 8, 0, 7); c.fill(); }
      if (since >= 0 && since < 1.1) for (let j = 0; j < 7; j++) { const q = -2.7 + j * 0.38, d = 330 * ease.out(since / 1.1); star(c, Math.cos(q) * d, Math.sin(q) * d + 260 * since * since, 30 * (1 - since / 1.1), since * 5 + j, j % 2 ? '#FFFFFF' : col, 4); }
      c.restore();
    }
    const high = a.long ? 205 : 130, lift = 4 * high * u * (1 - u), x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u) - lift - top, dir = Math.sign(b.x - a.x);
    const land = Math.exp(-(t - a.t) * 13) * smooth(0, 0.05, t - a.t) * 1.5, near = smooth(0.82, 1, u), flip = a.long ? ease.inOut(inv(0.12, 0.88, u)) * 6.2832 * dir : 0;
    c.save(); c.translate(x, y - 92); c.rotate(flip); c.translate(-x, -(y - 92)); // a somersault on every long note
    drawInch(c, { x, y: y + 4, size: 185, t, mood: a.long && u > 0.1 && u < 0.9 ? 'amazed' : 'happy', look: [dir * 0.8, 0.5], arms: [1 + 1.5 * Math.sin(Math.PI * u), -1 - 1.5 * Math.sin(Math.PI * u)], squash: 1 - 0.28 * land + 0.1 * Math.sin(Math.PI * u) - 0.05 * near, lean: dir * 0.1, shadow: false });
    c.restore(); c.restore();
  }
  const cues = [
    ...notes.map((n) => ({ t: n.t, type: 'note', note: TONE[n.tone][0], d: n.long ? 1.6 : 1.1, pan: (n.x - W / 2) / W, gain: 0.95 })),
    ...BASS.flatMap((m, i) => [{ t: i * 2 * BEAT, type: 'note', note: m, d: 1.1, soft: true, gain: 0.55 }, ...[12, 16, 19].map((q) => ({ t: (i * 2 + 1) * BEAT, type: 'note', note: m + q, d: 0.6, soft: true, gain: 0.16 }))]),
    ...notes.filter((n) => n.long).map((n) => ({ t: n.t + 0.1, type: 'whoosh', d: 0.7, peak: 0.5, lo: 500, hi: 2600, gain: 0.12 })),
  ];
  return { draw, duration: T, cues, sections: [{ t: 0, pad: 0, bass: 0, arp: 0, drums: 0 }], vignette: 0.1, grain: 0.02, captions: false, shutter: () => 1 };
}

// What is the smallest bird? The bee hummingbird, counted against Inch.
// Sources: bee hummingbird (Mellisuga helenae) of Cuba is the smallest bird: about 5-6 cm long, under 2 g (Guinness World Records, smallest bird: male 57 mm;
// National Geographic: 5-6 cm; Audubon: about 2.25 in). Drawn 6 cm. Inch is 30 cm: 30 / 6 = exactly 5 birds end to end.
// One scale everywhere: Inch size S px = 30 cm, so a bird is S/5 px long.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
const { W, H, clamp, lerp, inv, smooth, ease, kf, text, rng } = K;
const INK = '#3A2410';
const S = 560, BL = S / 5; // Inch height and bird length in px
const GY = 1330;           // ground line under Inch's feet
const IX = 330, SX = 660, FX = 920, FY = 1010; // Inch, bird stack, flower

function bird(c, x, y, L, { rot = 0, t = 0, flap = 1, scale = 1, face = 1 } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(scale * face, scale);
  // L spans tail (-L/2) to bill tip (+L/2)
  const u = L;
  const wing = (dir, alpha, ph) => {
    c.save(); c.translate(-0.02 * u, -0.06 * u); c.rotate(-0.7 + Math.sin(t * 60 + ph) * 0.75 * flap);
    c.globalAlpha = alpha; c.fillStyle = '#DFF3FF'; c.strokeStyle = 'rgba(90,140,170,0.5)'; c.lineWidth = u * 0.012;
    c.beginPath(); c.ellipse(-0.05 * u, -0.27 * u, 0.09 * u, 0.3 * u, 0.15, 0, 7); c.fill(); c.stroke(); c.restore();
  };
  wing(1, 0.35, 0); wing(1, 0.3, 1.6);
  // tail
  c.fillStyle = '#1E6E6A'; c.beginPath(); c.moveTo(-0.22 * u, 0); c.lineTo(-0.5 * u, -0.06 * u); c.lineTo(-0.47 * u, 0.07 * u); c.closePath(); c.fill();
  // body
  const g = c.createLinearGradient(0, -0.14 * u, 0, 0.14 * u); g.addColorStop(0, '#3DB6C8'); g.addColorStop(0.5, '#2FBF8A'); g.addColorStop(1, '#F1F7E8');
  c.fillStyle = g; c.strokeStyle = INK; c.lineWidth = u * 0.022; c.lineJoin = 'round';
  c.beginPath(); c.ellipse(-0.06 * u, 0, 0.27 * u, 0.14 * u, 0.1, 0, 7); c.fill(); c.stroke();
  // head with a rosy throat
  c.fillStyle = '#F0506E'; c.beginPath(); c.arc(0.2 * u, -0.02 * u, 0.135 * u, 0, 7); c.fill(); c.stroke();
  // bill
  c.strokeStyle = INK; c.lineWidth = u * 0.03; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.32 * u, 0.0); c.lineTo(0.5 * u, 0.02 * u); c.stroke();
  // eye
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(0.24 * u, -0.05 * u, 0.045 * u, 0, 7); c.fill();
  c.fillStyle = '#2B1B12'; c.beginPath(); c.arc(0.255 * u, -0.05 * u, 0.028 * u, 0, 7); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(0.262 * u, -0.06 * u, 0.01 * u, 0, 7); c.fill();
  wing(1, 0.55, 3.1);
  c.restore();
}
function flower(c, x, y, r, t) {
  c.save(); c.translate(x, y);
  c.strokeStyle = '#3E8A3A'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, r * 0.3); c.quadraticCurveTo(-30, 200, -60, 500); c.stroke();
  c.rotate(Math.sin(t * 1.1) * 0.03);
  for (let k = 0; k < 5; k++) {
    c.save(); c.rotate(k * 1.2566 + 0.3); const g = c.createRadialGradient(0, -r * 0.5, r * 0.05, 0, -r * 0.5, r * 0.8); g.addColorStop(0, '#FF9EC0'); g.addColorStop(1, '#FF5C93');
    c.fillStyle = g; c.strokeStyle = '#B03060'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -r * 0.55, r * 0.42, r * 0.62, 0, 0, 7); c.fill(); c.stroke(); c.restore();
  }
  c.fillStyle = '#C2264F'; c.beginPath(); c.arc(0, 0, r * 0.18, 0, 7); c.fill();
  c.strokeStyle = '#FFE36B'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.2, -r * 0.3, r * 0.3, -r * 0.5); c.stroke();
  c.fillStyle = '#FFD23F'; c.beginPath(); c.arc(r * 0.3, -r * 0.5, 13, 0, 7); c.fill();
  c.restore();
}
function garden(c, t) {
  const g = c.createLinearGradient(0, 0, 0, 1100); g.addColorStop(0, '#5FD0E8'); g.addColorStop(1, '#D8F6F0'); c.fillStyle = g; c.fillRect(-600, -600, W + 1200, 1900);
  K.glow(c, 880, 160, 380, '#FFF6B0', 0.6);
  c.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [cx0, cy0, sc, sp] of [[150, 330, 1.2, 8], [700, 560, 0.9, 5], [950, 200, 0.7, 6]]) { const x = ((cx0 + t * sp + 300) % (W + 700)) - 300; for (const [dx, dy, rr] of [[0, 0, 70], [80, -25, 95], [170, 0, 70], [85, 25, 80]]) { c.beginPath(); c.arc(x + dx * sc, cy0 + dy * sc, rr * sc, 0, 7); c.fill(); } }
  for (const [px, ph, lean] of [[90, 620, 0.12], [1000, 540, -0.15]]) { c.save(); c.translate(px, 1050); c.strokeStyle = '#8A5A2E'; c.lineWidth = 26; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(lean * 200, -ph / 2, lean * 330, -ph); c.stroke();
    c.translate(lean * 330, -ph); c.fillStyle = '#2E9B4F'; for (let k = 0; k < 6; k++) { c.save(); c.rotate(-1.4 + k * 0.56 + Math.sin(t * 1.2 + k) * 0.03); c.beginPath(); c.ellipse(0, -110, 34, 130, 0, 0, 7); c.fill(); c.restore(); } c.restore(); }
  const r = rng(9); // far palm fronds and bushes
  for (const [x, col, s] of [[80, '#2F9A5A', 1.0], [420, '#3BAF64', 0.8], [760, '#2F9A5A', 1.1], [1010, '#3BAF64', 0.9]]) { c.fillStyle = col; c.beginPath(); c.ellipse(x, 1040, 230 * s, 130 * s, 0, Math.PI, 0); c.fill(); }
  c.fillStyle = '#8A5A2E'; c.fillRect(-500, 1060, 2100, 6);
  const gr = c.createLinearGradient(0, 1050, 0, 1700); gr.addColorStop(0, '#8FD86A'); gr.addColorStop(1, '#5FB04C'); c.fillStyle = gr; c.fillRect(-600, 1050, W + 1200, 1600);
  c.strokeStyle = '#4F9A3E'; c.lineWidth = 5; c.lineCap = 'round';
  for (let i = 0; i < 80; i++) { const x = -300 + r() * (W + 600), y = 1090 + r() * 400; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(t + i) * 4, y - 20, x + 8 + Math.sin(t + i) * 6, y - 40); c.stroke(); }
  // big leaves
  for (const [x, y, a] of [[560, 1130, -0.6], [1000, 1150, -2.4], [120, 1160, -0.3]]) { c.save(); c.translate(x, y); c.rotate(a + Math.sin(t + x) * 0.03); c.fillStyle = '#2E9B4F'; c.beginPath(); c.ellipse(0, -80, 40, 120, 0, 0, 7); c.fill(); c.restore(); }
}

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const cw = b.count.words;
  const blinkAt = (t, o = 0) => { const p = (t + o) % 3.1; return p > 2.95 ? Math.sin(((p - 2.95) / 0.15) * Math.PI) : 0; };
  const v2 = (a, bb, k) => [lerp(a[0], bb[0], k), lerp(a[1], bb[1], k)];
  // camera: [zoom, centre x, centre y]
  const cam = (t) => kf(t, [
    [0, [1.0, 540, 1000]], [b.find.start - 0.2, [1.08, 560, 1020], 'inOut'],
    [b.find.end + 0.1, [1.15, 560, 1080], 'inOut'], [b.hover.start + 0.2, [1.22, 540, 1070], 'inOut'], [b.tape.start - 0.2, [1.24, 540, 1065], 'linear'],
    [b.count.start - 0.3, [1.05, 560, 1080], 'inOut'], [b.ans.start - 0.2, [1.08, 570, 1060], 'linear'], [b.ans.start + 0.8, [0.98, 560, 1010], 'inOut'], [T, [1.0, 540, 1000], 'linear'],
  ], (p, q, k) => p.map((v, i) => lerp(v, q[i], k)));

  // the bird: flies in, hovers at the flower, goes to the bottom of the stack, and at the end flies away
  const fly = (t) => {
    const zipA = b.find.start + 0.15, zipB = b.find.end - 0.2;
    const fpos = [FX - 150, FY - 10];
    if (t < zipA) return { x: 1500, y: 700, rot: 0, face: -1, flap: 1 };
    if (t < zipB) { const k = ease.out(inv(zipA, zipB, t)); return { x: lerp(1500, fpos[0], k), y: lerp(700, fpos[1], k) + Math.sin(k * 3) * 40 * (1 - k), rot: 0.2 * (1 - k), face: -1, flap: 1 }; }
    if (t < b.count.start + 0.1) {
      const hv = t < b.tape.end ? 0 : 0;
      return { x: fpos[0] + Math.sin(t * 2.2) * 8, y: fpos[1] + Math.sin(t * 3.1) * 10, rot: 0.15, face: -1, flap: 1 };
    }
    if (t < b.end.start) return null;
    const k = inv(b.end.start, b.end.start + 2.3, t);
    return { x: lerp(SX, 1250, ease.in(k)), y: GY - BL / 2 - 40 - k * 340 - Math.sin(k * 6) * 25, rot: -1.2 * k - Math.PI / 2 * (1 - k) * 0, face: 1, flap: 1, away: true, k };
  };
  const slot = (i) => [SX, GY - BL * (i + 0.5)]; // upright stack, bill up
  function world(c, t) {
    garden(c, t);
    flower(c, FX, FY, 130, t);
    // Inch
    const asked = t < b.look.start, amazed = t > b.find.start + 0.3 && t < b.hover.end + 0.6;
    const mood = t < b.look.start ? 'happy' : t < b.find.start + 0.3 ? 'happy' : amazed ? 'amazed' : t < b.ans.start ? 'proud' : t < b.end.start ? 'amazed' : 'happy';
    const bp = fly(t), lookAt = bp && !bp.away ? [clamp((bp.x - IX) / 500, -1, 1), clamp((bp.y - 1100) / 300, -1, 1)] : [0.8, -0.2];
    const lk = t < b.find.start ? [0.5 * Math.sin(t * 0.9), -0.2 + 0.2 * Math.sin(t * 0.7)] : lookAt;
    const tapeT = smooth(b.tape.start, b.tape.start + 0.6, t) * (1 - smooth(b.ans.end, b.ans.end + 0.5, t));
    const hop = t > b.count.start ? Math.max(0, Math.sin(((t - b.count.start) % 0.6) / 0.6 * Math.PI)) * 14 * (t < b.count.end ? 1 : 0) : 0;
    drawInch(c, { x: IX, y: GY - hop, size: S, mood, look: lk, blink: blinkAt(t), t,
      arms: t > b.ans.start ? 'cheer' : t > b.tape.start ? 'up' : amazed ? 'up' : 'hips', lean: amazed ? -0.07 : 0.03, squash: 1,
      tape: tapeT * 0, tapeDir: 0 });
    // the height line
    const la = tapeT;
    if (la > 0) { c.save(); c.globalAlpha = la; c.strokeStyle = '#E55B2F'; c.lineWidth = 7; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(IX + 20, GY - S); c.lineTo(lerp(IX + 20, SX + 90, ease.out(la)), GY - S); c.stroke(); c.setLineDash([]); c.restore(); }
    // stack of five birds, bill up, popping on each counted word
    for (let i = 0; i < 5; i++) {
      const a = ease.outBack(inv(cw[i].start, cw[i].start + 0.35, t));
      if (a <= 0 || t > b.end.start) continue;
      if (i === 0) continue; // bird one is the visitor, drawn below
      const [sx, sy] = slot(i); bird(c, sx, sy - (1 - a) * 40, BL, { rot: -Math.PI / 2, t: t + i, scale: a });
      c.save(); c.translate(sx + 90, sy); c.scale(a, a); c.fillStyle = '#FFFFFF'; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 30, 0, 7); c.fill(); c.stroke();
      text(c, String(i + 1), 0, 17, { font: 'A900', size: 46, fill: '#E55B2F' }); c.restore();
    }
    if (bp) {
      let { x, y, rot, face } = bp;
      // after "One" the visitor settles into the bottom of the stack
      const mv = smooth(cw[0].start - 0.2, cw[0].start + 0.35, t) * (t < b.end.start ? 1 : 0);
      if (!bp.away && t > b.tape.start) { const [sx, sy] = slot(0); const m = smooth(b.tape.start + 0.4, cw[0].start + 0.3, t); x = lerp(x, sx, m); y = lerp(y, sy, m); rot = lerp(rot, -Math.PI / 2, m); face = 1; void mv; }
      bird(c, x, y, BL, { rot: bp.away ? -0.5 - 0.7 * bp.k : rot, t, face });
      if (t > cw[0].start + 0.2 && t < b.end.start) { const [sx, sy] = slot(0); c.save(); c.translate(sx + 90, sy); c.fillStyle = '#FFFFFF'; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 30, 0, 7); c.fill(); c.stroke(); text(c, '1', 0, 17, { font: 'A900', size: 46, fill: '#E55B2F' }); c.restore(); }
    }
    else if (t > cw[0].start) { const [sx, sy] = slot(0); bird(c, sx, sy, BL, { rot: -Math.PI / 2, t }); }
  }
  function draw(c, t) {
    const [z, cx, cy] = cam(t);
    c.save(); c.translate(540, 900); c.scale(z, z); c.translate(-cx, -cy);
    world(c, t);
    c.restore();
  }
  function overlay(c, t) {
    const a = smooth(b.ans.start + 0.3, b.ans.start + 0.7, t) * (1 - smooth(b.end.start - 0.3, b.end.start, t));
    text(c, '5 birds tall', 540, 240, { font: 'A900', size: 100, fill: '#FFFFFF', alpha: a, stroke: 24, strokeColor: '#E55B2F', track: -1 });
  }
  const at = (tt, type, o = {}) => ({ t: tt, type, ...o });
  const cues = [
    at(0.5, 'pop', { pitch: 1.0, gain: 0.4 }),
    at(b.find.start + 0.15, 'whoosh', { d: 0.7, peak: 0.5, up: false, lo: 500, hi: 3000, gain: 0.4 }),
    at(b.find.end - 0.2, 'pop', { pitch: 1.3, gain: 0.4 }),
    at(b.tape.start + 0.2, 'tick', { gain: 0.5 }),
    ...[0, 1, 2, 3, 4].map((i) => at(cw[i].start, 'pop', { pitch: 0.9 + i * 0.12, gain: 0.55 })),
    at(b.ans.start + 0.05, 'chime', { note: 79, chord: [0, 4, 7, 12], gain: 0.55 }),
    at(b.end.start + 0.3, 'whoosh', { d: 1.6, peak: 0.5, up: true, lo: 300, hi: 2600, gain: 0.35 }),
    at(b.end.start + 0.05, 'chime', { note: 81, chord: [0, 4, 7, 12, 16], gain: 0.5 }),
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0.3, arp: 0.3, drums: 0 },
    { t: b.find.start, pad: 0.8, bass: 0.6, arp: 0.6, drums: 0.3 },
    { t: b.count.start, pad: 0.9, bass: 0.7, arp: 0.7, drums: 0.4 },
    { t: b.end.start, pad: 0.9, bass: 0.6, arp: 0.7, drums: 0.4 },
  ];
  return { draw, overlay, cues, sections, vignette: 0.1, grain: 0.02, captions: { y: 1476, x: 540, size: 92, max: 880 }, shutter: () => 1 };
}

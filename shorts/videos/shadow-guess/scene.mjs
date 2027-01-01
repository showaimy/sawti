// Whose shadow is this? The example for games: three rounds, each harder than the last, a fair pause to answer, and a funny last one.
// A round is two shots: the shadow on a glowing cloth, then the cloth drops and the animal dances in its own place.
// The elephant is an African one (big ears, two tusks); the penguin is an emperor (yellow on the neck, orange on the bill).
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import { film } from '../../engine/lib/shots.mjs';
const { W, H, clamp, lerp, inv, smooth, ease, text, createCanvas, rng } = K;
const INK = '#3A2410', GY = 1290;

const gradient = (c, y0, y1, ...cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; };
const fill = (c, style, x = -2000, y = -2000, w = 6000, h = 6000) => { c.fillStyle = style; c.fillRect(x, y, w, h); };
const shape = (c, style, lw = 10) => { c.fillStyle = style; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } };
const oval = (c, x, y, rx, ry, rot, style, lw) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); shape(c, style, lw); };
const blink = (t) => { const p = (t + 1) % 2.3; return p > 2.15 ? Math.sin(((p - 2.15) / 0.15) * Math.PI) : 0; };
function eye(c, x, y, r, t, look = 0) {
  oval(c, x, y, r, r * 1.15 * Math.max(0.1, 1 - blink(t)), 0, '#FFFFFF', 7);
  if (blink(t) < 0.5) { oval(c, x + look * r * 0.3, y + r * 0.1, r * 0.66, r * 0.74, 0, '#2B1B12', 0); oval(c, x + look * r * 0.3 - r * 0.22, y - r * 0.18, r * 0.23, r * 0.23, 0, '#FFFFFF', 0); }
}

// ---------- who casts the shadows; each stands on y = 0 at x = 0 and is about 800 tall ----------
function elephant(c, t, wave = 0) {
  const sway = Math.sin(t * 5) * 0.03, skin = '#9DB2CF', dark = '#7F96B8';
  c.save(); c.rotate(sway * 0.5);
  for (const x of [-170, 250]) { c.beginPath(); c.roundRect(x - 62, -290, 124, 290, 46); shape(c, dark); }
  c.beginPath(); c.moveTo(380, -430); c.quadraticCurveTo(480, -380, 455 + Math.sin(t * 6) * 26, -250); c.lineWidth = 24; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); c.lineWidth = 10; c.strokeStyle = skin; c.stroke();
  oval(c, 90, -430, 315, 245, 0, skin);
  for (const x of [-70, 165]) { c.beginPath(); c.roundRect(x - 66, -310, 132, 310, 46); shape(c, skin); c.fillStyle = '#F4E7D2'; for (const q of [-36, 0, 36]) { c.beginPath(); c.ellipse(x + q, -14, 17, 14, 0, Math.PI, 0); c.fill(); } }
  fill(c, skin, -128, -420, 350, 130);
  c.save(); c.translate(-170, -590); c.rotate(sway);
  const up = wave * (0.85 + 0.15 * Math.sin(t * 9)), tip = [lerp(-250, -370, up), lerp(430, -210, up)], mid = [lerp(-310, -400, up), lerp(150, 190, up)];
  for (const [w, col] of [[104, INK], [84, skin]]) { c.beginPath(); c.moveTo(-120, 60); c.quadraticCurveTo(...mid, ...tip); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(); }
  oval(c, -40, 0, 205, 190, 0, skin); c.beginPath(); c.moveTo(-95, 130); c.quadraticCurveTo(-130, 250, -235, 225); c.quadraticCurveTo(-170, 190, -165, 105); shape(c, '#FFF8E4', 9);
  c.save(); c.translate(80, -40); c.rotate(-0.1 + Math.sin(t * 5 + 1) * 0.13 * (0.4 + wave)); c.beginPath(); c.moveTo(-40, -150); c.bezierCurveTo(180, -290, 330, -90, 250, 90); c.bezierCurveTo(200, 230, 60, 250, -30, 130); c.bezierCurveTo(-80, 50, -80, -90, -40, -150); shape(c, dark); c.beginPath(); c.moveTo(0, -100); c.bezierCurveTo(140, -190, 240, -60, 190, 60); c.bezierCurveTo(150, 150, 60, 170, 0, 90); c.closePath(); shape(c, '#F3B7C4', 0); c.restore();
  eye(c, -95, -35, 34, t, -0.5); c.restore(); c.restore();
}
function penguin(c, t, wave = 0) {
  const tilt = Math.sin(t * 7) * 0.07 * (0.25 + wave), flap = wave * (0.7 + 0.35 * Math.sin(t * 14));
  for (const s of [-1, 1]) oval(c, s * 95, -14, 92, 34, 0, '#FF9E3D');
  c.save(); c.rotate(tilt);
  for (const s of [-1, 1]) { c.save(); c.translate(s * 205, -480); c.rotate(-s * (0.18 + flap * 1.5)); c.beginPath(); c.moveTo(-50, -20); c.bezierCurveTo(s * 70, 20, s * 70, 230, s * 10, 300); c.bezierCurveTo(-s * 40, 240, -s * 60, 90, -50, -20); shape(c, '#2D3A59'); c.restore(); }
  c.beginPath(); c.moveTo(0, -800); c.bezierCurveTo(175, -800, 190, -640, 200, -540); c.bezierCurveTo(300, -330, 260, -20, 0, -20); c.bezierCurveTo(-260, -20, -300, -330, -200, -540); c.bezierCurveTo(-190, -640, -175, -800, 0, -800); shape(c, '#2D3A59');
  c.beginPath(); c.moveTo(0, -520); c.bezierCurveTo(190, -560, 220, -50, 0, -48); c.bezierCurveTo(-220, -50, -190, -560, 0, -520); shape(c, '#FFFFFF', 0);
  for (const s of [-1, 1]) { oval(c, s * 128, -560, 32, 62, s * 0.35, '#FFD23F', 0); eye(c, s * 66, -672, 34, t); c.save(); c.globalAlpha *= 0.55; oval(c, s * 112, -610, 24, 16, 0, '#FF9FA6', 0); c.restore(); }
  c.beginPath(); c.moveTo(-46, -625); c.quadraticCurveTo(0, -655, 46, -625); c.quadraticCurveTo(0, -560, -46, -625); shape(c, '#FF9E3D', 8);
  c.restore();
}
function cone(c, x, y, rot, col) { // an ice cream held up
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(-58, -150); c.lineTo(58, -150); c.lineTo(0, 30); c.closePath(); shape(c, '#E9A95C'); c.strokeStyle = 'rgba(140,80,30,0.5)'; c.lineWidth = 6; for (const q of [-30, 0, 30]) { c.beginPath(); c.moveTo(q - 18, -146); c.lineTo(q * 0.3 + 10, -40); c.stroke(); }
  c.beginPath(); c.moveTo(-76, -150); c.bezierCurveTo(-90, -270, 90, -270, 76, -150); c.bezierCurveTo(50, -118, 32, -168, 8, -138); c.bezierCurveTo(-18, -112, -40, -168, -76, -150); shape(c, col); oval(c, -26, -212, 16, 10, -0.5, 'rgba(255,255,255,0.7)', 0); oval(c, 0, -262, 22, 22, 0, '#F0384F', 8); c.restore();
}
function monster(c, t, wave = 0) { // Inch with a spiky crown and two ice creams: horns, claws... or not
  const bob = Math.sin(t * 6) * 10 * wave;
  c.save(); c.translate(0, -Math.abs(bob));
  cone(c, -420, -318, -0.12, '#FF9EC4'); cone(c, 420, -318, 0.12, '#8FE0C8');
  drawInch(c, { x: 0, y: 0, size: 640, t, mood: 'happy', look: [0.7 * Math.sin(t * 2), -0.4], arms: [1.62, -1.62], blink: blink(t), shadow: false, lean: 0.03 * Math.sin(t * 6) * wave });
  c.save(); c.translate(0, -610); c.beginPath(); c.moveTo(-205, 45); c.lineTo(-250, -150); c.lineTo(-120, -50); c.lineTo(0, -200); c.lineTo(120, -50); c.lineTo(250, -150); c.lineTo(205, 45); c.quadraticCurveTo(0, -30, -205, 45); shape(c, '#FF6F91'); for (const [x, y, col] of [[-250, -150, '#FFD23F'], [0, -200, '#5CCB6B'], [250, -150, '#35B8E8']]) oval(c, x, y, 26, 26, 0, col, 8); c.restore();
  c.restore();
}

// ---------- their places ----------
function savanna(c, t) {
  fill(c, gradient(c, 0, 1150, '#4FC3F0', '#C9F1EC', '#FFEFB8')); K.glow(c, 850, 330, 360, '#FFF0A0', 0.8); oval(c, 850, 330, 92, 92, 0, '#FFF3B8', 0);
  c.fillStyle = '#F4C56A'; c.beginPath(); c.moveTo(-200, 1100); c.quadraticCurveTo(300, 960, 700, 1060); c.quadraticCurveTo(1000, 1120, 1400, 1020); c.lineTo(1400, 2200); c.lineTo(-200, 2200); c.fill();
  for (const [x, s] of [[130, 1], [970, 0.75]]) { c.save(); c.translate(x, 1080); c.scale(s, s); c.strokeStyle = '#8B5A33'; c.lineWidth = 26; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(20, -190, 0, -330); c.moveTo(6, -190); c.lineTo(90, -310); c.stroke(); for (const [a, b, r] of [[-60, -350, 180], [110, -345, 150], [20, -400, 190]]) oval(c, a + Math.sin(t * 1.4) * 5, b, r, 50, 0, '#6DB34C', 0); c.restore(); }
  fill(c, gradient(c, 1150, 1900, '#EDBB57', '#D9993E'), -2000, 1180); c.strokeStyle = '#B97E2E'; c.lineWidth = 7; for (let i = 0; i < 26; i++) { const x = ((i * 173) % 1400) - 150, y = 1240 + ((i * 97) % 560); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 12 + Math.sin(t * 2 + i) * 5, y - 44); c.moveTo(x + 8, y); c.lineTo(x + 18 + Math.sin(t * 2 + i) * 5, y - 38); c.stroke(); }
}
function ice(c, t) {
  fill(c, gradient(c, 0, 1200, '#27347F', '#4F7FC9', '#BFE9F5'));
  for (const [y, col, p] of [[330, '#7DF0B5', 0], [470, '#8FD6FF', 2]]) { c.save(); c.globalAlpha *= 0.4; c.fillStyle = gradient(c, y - 190, y + 190, 'rgba(255,255,255,0)', col, 'rgba(255,255,255,0)'); c.beginPath(); c.moveTo(-100, y); for (let x = -100; x <= 1200; x += 40) c.lineTo(x, y - 110 + Math.sin(x * 0.006 + t * 1.2 + p) * 70); for (let x = 1200; x >= -100; x -= 40) c.lineTo(x, y + 110 + Math.sin(x * 0.006 + t * 1.2 + p) * 70); c.fill(); c.restore(); }
  for (const [x, w, h] of [[40, 420, 380], [1020, 480, 460], [560, 360, 230]]) { c.beginPath(); c.moveTo(x - w / 2, 1160); c.lineTo(x - w * 0.2, 1160 - h); c.lineTo(x + w * 0.1, 1160 - h * 0.72); c.lineTo(x + w * 0.28, 1160 - h * 0.9); c.lineTo(x + w / 2, 1160); c.closePath(); shape(c, '#D9F4FF', 0); c.beginPath(); c.moveTo(x + w * 0.1, 1160 - h * 0.72); c.lineTo(x + w * 0.28, 1160 - h * 0.9); c.lineTo(x + w / 2, 1160); c.lineTo(x + w * 0.05, 1160); c.fillStyle = '#AFDDF2'; c.fill(); }
  fill(c, gradient(c, 1150, 1900, '#F7FDFF', '#BCE3F5'), -2000, 1150); const r = rng(4); c.fillStyle = '#FFFFFF'; for (let i = 0; i < 46; i++) { const x = r() * 1200 - 60, y = (r() * 1900 + t * (70 + r() * 80)) % 1900; c.beginPath(); c.arc(x + Math.sin(t + i) * 18, y, 5 + r() * 8, 0, 7); c.fill(); }
}
function party(c, t) {
  fill(c, '#FFD9E8'); for (let i = -1; i < 9; i++) fill(c, '#FFC6DC', i * 150, -200, 75, 1500); fill(c, '#B9794A', -2000, 1170); fill(c, '#A86A3D', -2000, 1170, 6000, 18);
  for (const y of [170, 300]) { c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(-60, y - 60); c.quadraticCurveTo(540, y + 130, 1140, y - 60); c.stroke(); for (let i = 0; i < 9; i++) { const k = (i + 0.5) / 9, x = -60 + 1200 * k, q = y - 60 + 380 * k * (1 - k); c.beginPath(); c.moveTo(x - 44, q); c.lineTo(x + 44, q); c.lineTo(x + Math.sin(t * 3 + i) * 8, q + 82); c.closePath(); shape(c, ['#FF6F5A', '#FFD23F', '#5CCB6B', '#35B8E8', '#A77BEA'][(i + y) % 5], 6); } }
  for (const [x, y, col] of [[120, 720, '#35B8E8'], [960, 690, '#5CCB6B'], [70, 940, '#FFD23F'], [1010, 950, '#A77BEA']]) { const d = Math.sin(t * 1.6 + x) * 16; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y + 90 + d); c.quadraticCurveTo(x + 20, y + 190, x, 1180); c.stroke(); oval(c, x, y + d, 78, 94, 0, col, 8); oval(c, x - 26, y - 34 + d, 14, 22, 0.4, 'rgba(255,255,255,0.7)', 0); }
}

const shadowOf = createCanvas(W, H);
function shade(c, who, t, scale, dx, colour) { // the same drawing, as a flat shadow
  const s = shadowOf.getContext('2d'); s.save(); s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, W, H); s.translate(540 + dx, GY); s.scale(scale, scale); who(s, t, 0); s.restore();
  s.save(); s.globalCompositeOperation = 'source-in'; s.fillStyle = colour; s.fillRect(0, 0, W, H); s.restore(); c.drawImage(shadowOf, 0, 0);
}

export default async function ({ timing, beat }) {
  const b = beat, rounds = [
    { ask: b.a, yes: b.aYes, who: elephant, place: savanna, s: 0.88, dx: 50, glow: ['#FFF3C4', '#FFB04D'], dark: '#7A3B1E' },
    { ask: b.b, yes: b.bYes, who: penguin, place: ice, s: 1.02, glow: ['#E9FBFF', '#57B7E6'], dark: '#1F3F70' },
    { ask: b.c, yes: b.cYes, who: monster, place: party, s: 0.86, glow: ['#FFE6F4', '#C27BE0'], dark: '#4B2170' },
  ];
  const drop = (r) => r.yes.start - 0.3, start = (i) => (i ? rounds[i].ask.start - 0.3 : 0);
  const { draw, shots } = film(timing.duration, rounds.flatMap((r, i) => [
    { t: start(i), size: 'medium', into: i ? 'push' : 'cut', cam: [[1, 540, 900], [1.07, 540, 930]], draw: (c, t) => { // the cloth
      const q = t - start(i), g = c.createRadialGradient(540, 820, 60, 540, 820, 1150); g.addColorStop(0, r.glow[0]); g.addColorStop(1, r.glow[1]); fill(c, g);
      c.save(); c.globalAlpha *= 0.16; for (let k = 0; k < 9; k++) fill(c, k % 2 ? '#FFFFFF' : r.dark, k * 140 - 90 + Math.sin(t * 1.5 + k) * 12, -200, 46, 2600); c.restore();
      const pop = ease.outBack(inv(0, 0.45, q)), hop = Math.abs(Math.sin(t * 5)) * 16; c.save(); c.translate(540, GY); c.rotate(Math.sin(t * 3.2) * 0.03); c.scale(1 + (1 - pop) * 0.35, pop); c.translate(-540, -GY - hop); shade(c, r.who, t, r.s, r.dx ?? 0, r.dark); c.restore();
      c.fillStyle = r.dark; c.beginPath(); c.ellipse(540, GY + 24, 430, 30, 0, 0, 7); c.fill();
    } },
    { t: drop(r), size: 'medium', cam: [[1.12, 540, 930], [1, 540, 900]], draw: (c, t) => { // there it is
      r.place(c, t); const q = t - drop(r), pop = 1 + 0.16 * Math.exp(-q * 6) * Math.cos(q * 20);
      c.fillStyle = 'rgba(30,20,40,0.22)'; c.beginPath(); c.ellipse(540, GY + 8, 370, 46, 0, 0, 7); c.fill();
      c.save(); c.translate(540 + (r.dx ?? 0), GY - Math.abs(Math.sin(q * 7)) * 34); c.scale(r.s * (2 - pop), r.s * pop); r.who(c, t, smooth(0.05, 0.45, q)); c.restore();
      const rr = rng(i + 3); for (let k = 0; k < 34; k++) { const vx = (rr() - 0.5) * 1500, vy = -900 - rr() * 900, x = 540 + vx * q, y = 900 + vy * q + 1100 * q * q; c.save(); c.translate(x, y); c.rotate(q * 7 + k); c.fillStyle = ['#FF6F5A', '#FFD23F', '#5CCB6B', '#35B8E8', '#A77BEA'][k % 5]; c.fillRect(-15, -9, 30, 18); c.restore(); }
      if (q < 0.3) { c.save(); c.translate(0, 2300 * ease.in(q / 0.3)); const g = c.createLinearGradient(0, 0, W, 0); for (let k = 0; k <= 8; k++) g.addColorStop(k / 8, k % 2 ? r.glow[0] : r.glow[1]); fill(c, g, -600, -2200, 2300, 4200); c.restore(); } // the cloth falls away
    } },
  ]));

  function overlay(c, t) {
    for (const r of rounds) { // three, two, one: time to answer
      const from = r.ask.end + 0.15, each = (drop(r) - from) / 3, n = Math.floor((t - from) / each); if (t < from || n > 2) continue;
      const k = (t - from) / each - n, s = 1 + 0.35 * Math.exp(-k * 9);
      c.save(); c.translate(540, 270); c.scale(s, s); c.beginPath(); c.arc(0, 0, 84, 0, 7); c.fillStyle = '#FFFFFF'; c.fill(); c.lineWidth = 16; c.strokeStyle = 'rgba(58,36,16,0.2)'; c.stroke(); c.strokeStyle = '#FF5A4F'; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 84, -1.5708, -1.5708 + 6.2832 * (1 - (n + k) / 3)); c.stroke();
      text(c, String(3 - n), 0, 40, { font: 'A900', size: 112, fill: INK }); c.restore();
    }
  }
  const at = (t, type, o = {}) => ({ t, type, ...o });
  const cues = rounds.flatMap((r, i) => { const from = r.ask.end + 0.15, each = (drop(r) - from) / 3; return [
    at(start(i) + 0.05, 'pop', { pitch: 0.7, gain: 0.6 }), ...[0, 1, 2].map((n) => at(from + n * each, 'note', { note: 72 + n * 2, d: 0.5, gain: 0.7 })),
    at(drop(r), 'whoosh', { d: 0.45, peak: 0.4, up: false, lo: 400, hi: 3200, gain: 0.4 }), at(r.yes.start - 0.02, 'chime', { note: 79 + i, chord: [0, 4, 7, 12], d: 1.8, gain: 0.5 }),
  ]; });
  const sections = rounds.flatMap((r, i) => [{ t: start(i), pad: 0.5, bass: 0.6, arp: 0.25, drums: 0.2 }, { t: drop(r), pad: 0.9, bass: 0.9, arp: 0.9, drums: 0.6 }]);
  return { draw, shots, overlay, cues, sections, vignette: 0.1, grain: 0.02, captions: { y: 1476, x: 540, size: 96, max: 880 }, shutter: () => 1 };
}

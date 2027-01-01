// Whose tooth is as tall as Inch? The example for children's videos: eight shots in five places, built with film().
// Sources: the largest Tyrannosaurus tooth found was about 30 cm long with its root (Smith 2005, in Wikipedia "Tyrannosaurus": 30.5 cm;
// History.com on SUE: "a foot long"). Inch is 30 cm, so the two are drawn exactly as tall.
// SUE, Field Museum: 58 teeth ("almost sixty"), skull 1.5 m, 4 m tall at the hip, 12.3 m long.
// Teeth were replaced all life long (Museum für Naturkunde Berlin 2019, on the T. rex Tristan Otto).
// In the jungle 1 m is M pixels for both animals, so Inch really is that small beside T. rex.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import { film } from '../../engine/lib/shots.mjs';
const { W, H, clamp, lerp, inv, smooth, ease, kf, mix, text, rng } = K;
const INK = '#3A2410', SKIN = '#58B88A', SKIN_D = '#3B9470', BELLY = '#F3E6B8', M = 230;

const gradient = (c, y0, y1, ...cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; };
const fill = (c, style, x = -3000, y = -3000, w = 8000, h = 8000) => { c.fillStyle = style; c.fillRect(x, y, w, h); };
const blink = (t, o = 0) => { const p = (t + o) % 2.7; return p > 2.55 ? Math.sin(((p - 2.55) / 0.15) * Math.PI) : 0; };
/** A soft closed shape through points. */
function blob(c, pts, k = 1 / 6) {
  const n = pts.length, p = (i) => pts[(i + n) % n];
  c.beginPath(); c.moveTo(...p(0));
  for (let i = 0; i < n; i++) {
    const [a, b, d, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    c.bezierCurveTo(b[0] + (d[0] - a[0]) * k, b[1] + (d[1] - a[1]) * k, d[0] - (e[0] - b[0]) * k, d[1] - (e[1] - b[1]) * k, ...d);
  }
  c.closePath();
}
const paintShape = (c, style, lw) => { c.fillStyle = style; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); } };

/** The tooth, root down. (x, y): its foot; h: its height. rock 1: dusty grey, 0: clean. */
function tooth(c, x, y, h, { rock = 0, rot = 0, shine = -1 } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(h, h);
  const body = [[-0.13, 0], [0.13, -0.01], [0.19, -0.3], [0.18, -0.52], [0.11, -0.78], [-0.05, -1], [-0.1, -0.97], [-0.07, -0.78], [-0.13, -0.5], [-0.17, -0.25]];
  blob(c, body); const g = c.createLinearGradient(-0.17, 0, 0.2, 0);
  g.addColorStop(0, mix('#FFFBEA', '#B9B2A6', rock)); g.addColorStop(1, mix('#E8D3A0', '#8D867B', rock));
  paintShape(c, g); c.save(); c.clip();
  c.beginPath(); c.moveTo(-0.4, -0.43); c.quadraticCurveTo(0, -0.34, 0.4, -0.47); c.lineTo(0.4, 0.2); c.lineTo(-0.4, 0.2); c.fillStyle = mix('#C98F4E', '#97907F', rock); c.fill();
  c.strokeStyle = mix('#9C6632', '#7D7668', rock); c.lineWidth = 0.008; for (const q of [-0.07, 0.01, 0.09]) { c.beginPath(); c.moveTo(q, -0.02); c.quadraticCurveTo(q - 0.015, -0.2, q + 0.01, -0.35); c.stroke(); }
  if (rock > 0.05) { c.globalAlpha *= rock; c.fillStyle = '#7F786B'; for (const [a, b, r] of [[-0.03, -0.62, 0.035], [0.08, -0.5, 0.025], [0, -0.2, 0.04], [-0.02, -0.85, 0.02]]) { c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); } c.globalAlpha /= rock; }
  if (shine > 0 && shine < 1) { c.globalAlpha *= 0.75; c.fillStyle = '#FFFFFF'; c.rotate(-0.5); c.fillRect(lerp(-0.5, 1, shine), -1.3, 0.09, 2); }
  c.restore(); blob(c, body); c.lineWidth = 0.02; c.strokeStyle = INK; c.stroke(); c.restore();
}
function sparkle(c, x, y, r, a) {
  if (a <= 0) return;
  c.save(); c.translate(x, y); c.rotate(a * 0.8); c.globalAlpha *= Math.sin(a * Math.PI); c.fillStyle = '#FFFFFF'; c.beginPath();
  for (let i = 0; i < 8; i++) { const q = (i / 8) * 6.283, d = i % 2 ? r * 0.25 : r; c.lineTo(Math.cos(q) * d, Math.sin(q) * d); } c.fill(); c.restore();
}
function dust(c, x, y, k, n = 9, size = 60) { // k 0..1 through the puff
  if (k <= 0 || k >= 1) return;
  const r = rng(n * 31); c.save(); c.globalAlpha *= (1 - k) * 0.8; c.fillStyle = '#F7E2B4';
  for (let i = 0; i < n; i++) { const q = Math.PI + r() * Math.PI, d = (80 + r() * 190) * ease.out(k); c.beginPath(); c.arc(x + Math.cos(q) * d * 1.3, y + Math.sin(q) * d * 0.55, size * (0.4 + r() * 0.6) * (0.5 + k), 0, 7); c.fill(); }
  c.restore();
}

// ---------- places ----------
function desert(c, t, y) {
  fill(c, gradient(c, y - 1300, y, '#39B6E6', '#BDEBF2', '#FFF0C2'));
  K.glow(c, 860, y - 1000, 420, '#FFF2A8', 0.9); c.fillStyle = '#FFF6C9'; c.beginPath(); c.arc(860, y - 1000, 88, 0, 7); c.fill();
  for (const [col, h, x, w] of [['#EFA05E', 330, 60, 520], ['#E58B52', 250, 900, 620], ['#F3B06C', 190, 420, 480]]) { c.fillStyle = col; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w * 0.55, y - h); c.lineTo(x + w * 0.4, y - h * 1.02); c.lineTo(x + w * 0.9, y); c.fill(); c.fillStyle = 'rgba(160,70,40,0.16)'; c.fillRect(x - w * 0.62, y - h * 0.62, w * 1.18, h * 0.13); }
  fill(c, gradient(c, y, y + 900, '#FFD98F', '#EDB25F'), -3000, y);
  c.strokeStyle = 'rgba(190,120,50,0.35)'; c.lineWidth = 7; c.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const x = -500 + ((i * 367) % 2100), q = y + 60 + ((i * 131) % 600); c.beginPath(); c.moveTo(x, q); c.quadraticCurveTo(x + 50, q - 14, x + 110, q); c.stroke(); }
}
function fern(c, x, y, s, a, col) {
  c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round'; c.lineWidth = s * 0.03; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 0.05, -s * 0.5, s * 0.3, -s * 0.95); c.stroke();
  for (let i = 1; i < 9; i++) { const k = i / 9, px = s * 0.3 * k * k, py = -s * 0.95 * k, l = s * 0.3 * (1 - k * 0.75); for (const d of [-1, 1]) { c.save(); c.translate(px, py); c.rotate(d * 1.1 + 0.2); c.beginPath(); c.ellipse(0, -l / 2, l * 0.17, l / 2, 0, 0, 7); c.fill(); c.restore(); } }
  c.restore();
}
function jungle(c, t, y, s = 1) {
  fill(c, gradient(c, y - 1500 * s, y, '#FFD98A', '#FFF1C4', '#C9EFC0'));
  K.glow(c, 250, y - 1050 * s, 700 * s, '#FFF6CF', 0.8);
  for (const [col, off, w, top] of [['#A9DDB0', 0, 60, 1500], ['#7CC592', 170, 84, 1700]]) for (let i = -2; i < 7; i++) {
    const x = i * 330 * s + off * s, h = (top + ((i * 53) % 5) * 60) * s; c.strokeStyle = col; c.lineWidth = w * s * 0.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 40 * s, y - h / 2, x + 10 * s, y - h); c.stroke();
    c.fillStyle = col; for (let k = 0; k < 7; k++) { c.save(); c.translate(x + 10 * s, y - h); c.rotate(-1.9 + k * 0.63 + Math.sin(t * 1.3 + i + k) * 0.03); c.beginPath(); c.ellipse(0, -150 * s, 34 * s, 175 * s, 0, 0, 7); c.fill(); c.restore(); }
  }
  fill(c, gradient(c, y, y + 700 * s, '#8FD46B', '#4FA150'), -3000, y);
  for (let i = -2; i < 9; i++) fern(c, i * 190 * s + 40, y + 12, (190 + ((i * 71) % 4) * 40) * s, -0.35 + ((i * 37) % 7) * 0.1 + Math.sin(t * 1.5 + i) * 0.03, i % 2 ? '#4DA65C' : '#3C9553');
}

// ---------- T. rex, in metres, facing left ----------
/** Origin: the hinge of the jaw. The skull is 1.5 m long. jaw: radians open. */
function rexHead(c, { jaw = 0.1, shut = 0, look = [-0.4, 0.5], t = 0 } = {}) {
  const LW = 0.022, tooths = (list, dir) => { for (const [x, y, h] of list) { c.beginPath(); c.moveTo(x - h * 0.28, y); c.quadraticCurveTo(x - h * 0.16, y + dir * h * 0.75, x, y + dir * h); c.quadraticCurveTo(x + h * 0.24, y + dir * h * 0.7, x + h * 0.28, y); paintShape(c, '#FFFDF0', 0.012); } };
  c.beginPath(); c.moveTo(0, -0.1); c.lineTo(-1.1, -0.12); c.quadraticCurveTo(-0.75, 0.5 * Math.sin(jaw), -0.85 * Math.cos(jaw), 0.1 + 0.85 * Math.sin(jaw)); c.lineTo(0, 0.2); c.closePath(); c.fillStyle = '#7E2433'; c.fill(); // the inside of the mouth
  c.save(); c.rotate(-jaw); // the lower jaw
  blob(c, [[0.16, -0.1], [-0.3, 0.02], [-0.85, 0.04], [-1.3, 0], [-1.4, 0.1], [-1.24, 0.25], [-0.7, 0.33], [-0.1, 0.36], [0.2, 0.2]]); paintShape(c, '#A8323F', LW);
  tooths([-1.24, -1.1, -0.95, -0.8, -0.65].map((x, i) => [x, 0.06, 0.13 - i * 0.008]), -1);
  blob(c, [[-0.25, 0.03], [-0.7, -0.02 - jaw * 0.12], [-1.05, 0.06], [-0.7, 0.16], [-0.3, 0.16]]); paintShape(c, '#FF8B8B');
  blob(c, [[0.2, 0], [-0.25, 0.13], [-0.85, 0.11], [-1.36, 0.06], [-1.43, 0.13], [-1.26, 0.29], [-0.7, 0.37], [-0.1, 0.41], [0.24, 0.26]]); paintShape(c, BELLY, LW);
  c.restore();
  tooths([[-1.36, -0.03, 0.15], [-1.22, -0.01, 0.19], [-1.07, 0, 0.22], [-0.91, 0, 0.21], [-0.76, 0, 0.19], [-0.62, 0, 0.16], [-0.49, 0, 0.13]], 1);
  blob(c, [[0.3, -0.42], [0.05, -0.74], [-0.32, -0.8], [-0.62, -0.62], [-1.1, -0.56], [-1.42, -0.42], [-1.52, -0.18], [-1.42, 0.01], [-0.9, 0.05], [-0.4, 0.04], [-0.12, 0.1], [0.25, 0.02]]); paintShape(c, SKIN, LW);
  c.fillStyle = SKIN_D; for (const [x, y, r] of [[-0.1, -0.62, 0.06], [0.08, -0.5, 0.045], [-0.82, -0.49, 0.045], [-0.98, -0.45, 0.03], [0.02, -0.3, 0.035]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  c.fillStyle = INK; c.beginPath(); c.ellipse(-1.36, -0.34, 0.045, 0.028, -0.4, 0, 7); c.fill();
  c.strokeStyle = INK; c.lineWidth = LW; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.2, 0.08); c.quadraticCurveTo(-0.06, 0.05, -0.03, -0.07); c.stroke(); // the corner of the smile
  c.globalAlpha *= 0.5; c.fillStyle = '#FF9F86'; c.beginPath(); c.ellipse(-0.12, -0.16, 0.1, 0.065, 0, 0, 7); c.fill(); c.globalAlpha *= 2;
  // one big kind eye
  c.save(); c.translate(-0.33, -0.47); c.beginPath(); c.ellipse(0, 0, 0.17, 0.19 * Math.max(0.07, 1 - shut), 0, 0, 7); paintShape(c, '#FFFFFF', LW);
  if (shut < 0.8) { c.clip(); c.fillStyle = '#2B1B12'; c.beginPath(); c.arc(look[0] * 0.06, look[1] * 0.07, 0.115, 0, 7); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(look[0] * 0.06 - 0.04, look[1] * 0.07 - 0.045, 0.04, 0, 7); c.fill(); } c.restore();
  c.lineWidth = 0.035; c.beginPath(); c.moveTo(-0.52, -0.76); c.quadraticCurveTo(-0.36, -0.82, -0.17, -0.71); c.stroke();
}
/** Origin: on the ground under the hip. bow 0..1 lowers the head. */
function rex(c, { t = 0, bow = 0, jaw = 0.1, look } = {}) {
  const br = Math.sin(t * 1.8) * 0.03, LW = 0.035, hx = -2.55 - bow * 0.25, hy = -3.95 + bow * 1.15 + br;
  const leg = (dx, col) => { blob(c, [[dx - 0.55, -3.1], [dx + 0.6, -3.2], [dx + 0.72, -2.2], [dx + 0.38, -1.35], [dx + 0.5, -0.75], [dx + 0.2, -0.25], [dx + 0.28, -0.02], [dx - 0.75, -0.02], [dx - 0.72, -0.2], [dx - 0.12, -0.38], [dx + 0.05, -0.85], [dx - 0.2, -1.5], [dx - 0.62, -2.2]]); paintShape(c, col, LW); c.fillStyle = BELLY; for (const q of [-0.66, -0.44, -0.22]) { c.beginPath(); c.ellipse(dx + q, -0.07, 0.09, 0.07, 0, 0, 7); paintShape(c, BELLY, 0.02); } };
  leg(0.55, SKIN_D);
  blob(c, [[hx + 0.2, hy - 0.45], [-1.7, -4.25 + bow * 0.35], [-0.8, -4.35], [0.3, -4.25], [1.6, -3.8], [3.6, -3.35], [6.6, -3.5], [6.7, -3.35], [3.4, -2.75], [1.5, -2.35], [0.2, -1.95], [-0.9, -2.1], [-1.75, -2.6 + bow * 0.2], [hx + 0.35, hy + 0.5]]); paintShape(c, gradient(c, -4.4, -1.9, '#6ECB9B', SKIN, SKIN_D), LW);
  c.save(); c.clip(); blob(c, [[hx + 0.1, hy + 0.35], [-1.5, -2.95 + bow * 0.2], [-0.7, -2.45], [0.4, -2.3], [1.6, -2.55], [1.6, -1.5], [-1.2, -1.5], [-2.6, -2.2]]); paintShape(c, BELLY);
  c.fillStyle = SKIN_D; for (const [x, y, r] of [[-1.2, -4.1, 0.16], [-0.6, -4.05, 0.12], [0.1, -4.0, 0.18], [0.8, -3.75, 0.13], [-0.2, -3.6, 0.1], [1.5, -3.5, 0.15]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.restore();
  leg(-0.2, SKIN);
  const w = Math.sin(t * 5) * 0.12; c.save(); c.translate(-1.55, -2.85 + bow * 0.15 + br); c.rotate(0.5 + w); // the famous little arm
  blob(c, [[-0.12, -0.12], [0.14, -0.08], [0.12, 0.35], [-0.02, 0.5], [-0.34, 0.56], [-0.36, 0.44], [-0.12, 0.34]]); paintShape(c, SKIN, LW * 0.8); c.restore();
  c.save(); c.translate(hx, hy); c.rotate(-bow * 0.12); rexHead(c, { jaw, shut: blink(t, 1.1), look, t }); c.restore();
  return [hx, hy];
}

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration, cutAt = (x) => x.start - 0.15;
  const tTooth = b.tooth.words.at(-1).start, tOut = b.new.words[2].start, tNew = b.new.words[5].start;
  const GY = 1290, S = 620; // the ground in the close shots, and Inch's height there

  const { draw, shots } = film(T, [
    { t: 0, size: 'close', cam: [[1.12, 560, 980], [1, 540, 930]], draw: (c, t) => { // the rock shoots out of the sand beside Inch
      desert(c, t, 1120);
      const up = ease.outBack(inv(0, 0.45, t)), hop = Math.sin(Math.PI * inv(0.12, 0.62, t)) * 130;
      c.save(); c.beginPath(); c.rect(-500, -500, 3000, GY + 500); c.clip(); tooth(c, 745, GY + S * (1 - up) * 0.75, S, { rock: 1, rot: 0.03 * Math.sin(t * 9) * (1 - inv(0.4, 1.2, t)) }); c.restore();
      c.fillStyle = '#F4C477'; c.beginPath(); c.ellipse(745, GY + 6, 190, 34, 0, 0, 7); c.fill(); dust(c, 745, GY, inv(0, 1.1, t), 12, 75);
      drawInch(c, { x: 320, y: GY - hop, size: S, t, blink: blink(t, 0.4), mood: 'amazed', look: [0.9, -0.1], arms: hop > 20 ? 'up' : [0.5, -1.75], squash: t < 0.8 ? 1 + 0.1 * Math.sin(Math.PI * inv(0.12, 0.62, t)) - 0.12 * Math.sin(Math.PI * inv(0.62, 0.8, t)) : 1, lean: 0.03 * Math.sin(t * 3) });
      const l = smooth(b.rock.words[4].start, b.rock.words[4].start + 0.35, t); // both reach this line
      if (l > 0) { c.strokeStyle = '#E5482F'; c.lineWidth = 12; c.lineCap = 'round'; c.setLineDash([30, 26]); c.beginPath(); c.moveTo(110, GY - S); c.lineTo(lerp(110, 950, l), GY - S); c.stroke(); c.setLineDash([]); }
    } },
    { t: cutAt(b.no), size: 'wide', cam: [[0.92, 560, 1010], [1, 590, 1010]], draw: (c, t) => { // the whole dig; Inch taps it
      desert(c, t, 640); const s = 350, y = 1180;
      c.save(); c.translate(-20, -210); c.fillStyle = '#E8664A'; c.beginPath(); c.moveTo(-60, 1130); c.lineTo(190, 660); c.lineTo(440, 1130); c.closePath(); c.fill(); c.lineWidth = 9; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#8F2F2A'; c.beginPath(); c.moveTo(110, 1126); c.lineTo(190, 810); c.lineTo(270, 1126); c.fill(); c.restore();
      c.fillStyle = '#E3A656'; c.beginPath(); c.ellipse(715, 1170, 430, 120, 0, 0, 7); c.fill(); c.fillStyle = '#D0904A'; c.beginPath(); c.ellipse(715, 1185, 370, 88, 0, 0, 7); c.fill();
      for (const x of [420, 1010]) { c.strokeStyle = '#8A5A2E'; c.lineWidth = 16; c.beginPath(); c.moveTo(x, 1040); c.lineTo(x, 900); c.stroke(); }
      c.strokeStyle = '#E5482F'; c.lineWidth = 8; c.beginPath(); c.moveTo(420, 925); c.quadraticCurveTo(715, 975 + Math.sin(t * 3) * 8, 1010, 925); c.stroke();
      const tap = Math.sin(t * 15) * (t > b.no.words[1].start ? 1 : 0), wob = tap * 0.035;
      tooth(c, 800, y, s, { rock: 1, rot: wob }); dust(c, 800, y - 200, (t * 1.6) % 1, 6, 26);
      drawInch(c, { x: 560, y, size: s, t, mood: 'puzzled', look: [0.9, -0.2], arms: [0.3, -1.45 + tap * 0.3], lean: 0.1, blink: blink(t) });
    } },
    { t: cutAt(b.tooth), size: 'close', cam: [[1, 560, 880], [1.14, 600, 860]], draw: (c, t) => { // the dust flies off: a clean tooth
      fill(c, gradient(c, 0, 1500, '#FFB84D', '#FFE08A')); c.save(); c.translate(700, 800); c.rotate(t * 0.25); c.fillStyle = 'rgba(255,255,255,0.28)'; for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, 0); c.lineTo(-170, -1900); c.lineTo(170, -1900); c.fill(); } c.restore();
      const k = smooth(tTooth - 0.25, tTooth + 0.15, t), pop = 1 + 0.07 * Math.sin(Math.PI * inv(tTooth, tTooth + 0.3, t));
      drawInch(c, { x: 250, y: 1560, size: 1000, t, mood: k > 0.5 ? 'amazed' : 'puzzled', look: [0.9, -0.3], arms: k > 0.5 ? 'up' : 'hips', shadow: false, lean: -0.05 * k });
      tooth(c, 790, 1545, 1000 * 1.13 * pop, { rock: 1 - k, rot: 0.06, shine: inv(tTooth + 0.1, tTooth + 0.75, t) });
      dust(c, 790, 900, inv(tTooth - 0.2, tTooth + 0.8, t), 16, 120); for (const [x, y, o] of [[650, 560, 0.2], [960, 760, 0.4], [700, 980, 0.6]]) sparkle(c, x, y, 70, inv(tTooth + o, tTooth + o + 0.6, t));
    } },
    { t: cutAt(b.who), size: 'medium', into: 'push', cam: [[1, 540, 930], [1.1, 500, 950]], draw: (c, t) => { // the jungle; something heavy is walking
      const step = (t - b.who.start) % 0.75, jolt = t > b.who.start ? Math.exp(-step * 7) * Math.sin(step * 40) * 10 : 0;
      c.translate(0, jolt); jungle(c, t, 1080);
      const sh = smooth(b.who.start + 0.5, b.who.end + 0.6, t); c.save(); c.globalAlpha *= 0.3 * sh; c.fillStyle = '#123C34'; c.beginPath(); c.ellipse(lerp(1500, 620, sh), 1260, 620, 150, 0, 0, 7); c.fill(); c.restore();
      const back = smooth(b.who.end - 0.2, b.who.end + 0.6, t);
      tooth(c, 650, 1290, 440, { rot: 0.05 * Math.sin(t * 2) });
      drawInch(c, { x: 380 - back * 40, y: 1290 + Math.min(0, jolt) * 2, size: 440, t, mood: back > 0.3 ? 'amazed' : 'puzzled', look: [lerp(0.8, 0.9, back), lerp(0, -1, back)], arms: [0.3, -1.3 - back], blink: blink(t, 1), lean: -0.06 * back });
      for (const [x, s, a] of [[-60, 560, 0.35], [1120, 620, -0.75]]) fern(c, x, 1560, s, a + Math.sin(t * 1.7 + x) * 0.03, '#1F7A49');
    } },
    { t: cutAt(b.rex), size: 'wide', cam: [[1.02, 530, 870], [0.93, 510, 850]], draw: (c, t) => { // true size: Inch 69 px, T. rex 4 m at the hip
      jungle(c, t, 1180, 1.25); const gx = 1010, gy = 1300, bow = ease.inOut(inv(b.rex.end - 0.5, b.rex.end + 0.7, t));
      c.save(); c.translate(gx, gy); c.fillStyle = 'rgba(20,60,40,0.28)'; c.beginPath(); c.ellipse(-100, 6, 520, 44, 0, 0, 7); c.fill(); c.scale(M, M); rex(c, { t, bow, jaw: 0.1 + 0.16 * Math.sin(Math.PI * inv(b.rex.start, b.rex.end, t)), look: [-0.7, 1] }); c.restore();
      const hop = Math.abs(Math.sin(t * 7)) * 16;
      drawInch(c, { x: 215, y: gy + 20 - hop, size: 0.3 * M, t, mood: 'amazed', look: [0.5, -1], arms: 'wave' }); tooth(c, 290, gy + 20, 0.3 * M);
    } },
    { t: cutAt(b.many), size: 'medium', cam: [[1, 560, 850], [1.1, 500, 860]], draw: (c, t) => { // face to face; Inch sits on the nose, still at true size
      fill(c, gradient(c, 0, 1500, '#8ED8F0', '#E6F8D8')); for (let i = 0; i < 9; i++) { c.save(); c.translate(i * 150 - 40, 1560); c.rotate(-0.4 + i * 0.1 + Math.sin(t + i) * 0.03); c.fillStyle = i % 2 ? '#8FD3A0' : '#74C48D'; c.beginPath(); c.ellipse(0, -260, 90, 420, 0, 0, 7); c.fill(); c.restore(); }
      const q = 640, jaw = kf(t, [[b.many.start - 0.1, 0.12], [b.many.start + 0.5, 0.36, 'outBack'], [b.many.end + 0.5, 0.3]]), nod = Math.sin(t * 2.2) * 0.02;
      c.save(); c.translate(1030, 850); c.rotate(nod); c.scale(q, q);
      blob(c, [[0.1, -0.62], [0.9, -0.5], [2, 0.3], [2, 2.6], [0.7, 2.6], [0.3, 1.2], [-0.02, 0.4]]); paintShape(c, SKIN, 0.022);
      rexHead(c, { jaw, shut: blink(t, 0.5), look: [-0.9, -0.5], t });
      c.scale(1 / q, 1 / q); drawInch(c, { x: -1.13 * q, y: -0.54 * q, size: 0.3 * q, t, mood: 'happy', look: [0.2, 0.9], arms: 'cheer', shadow: false, lean: 0.06 * Math.sin(t * 4) }); c.restore();
      for (let i = 0; i < 6; i++) sparkle(c, 170 + i * 105, 880 + (i % 2) * 40, 52, inv(b.many.words[3].start + i * 0.09, b.many.words[3].start + 0.5 + i * 0.09, t));
    } },
    { t: cutAt(b.new), size: 'close', cam: [[1, 540, 850], [1.06, 540, 880]], draw: (c, t) => { // along the gum: one wobbles, falls, and the next grows
      fill(c, gradient(c, 300, 1700, '#7E2433', '#C04A55')); blob(c, [[-400, 1500], [100, 1330], [540, 1390], [1000, 1330], [1500, 1500], [1500, 2600], [-400, 2600]]); paintShape(c, '#FF8B8B', 10);
      const one = (x, h, y = 560, rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(-105, -60); c.quadraticCurveTo(-80, h * 0.7, 8, h); c.quadraticCurveTo(92, h * 0.65, 105, -60); c.closePath(); const g = c.createLinearGradient(-100, 0, 110, 0); g.addColorStop(0, '#FFFFF6'); g.addColorStop(1, '#F0DCA6'); paintShape(c, g, 11); c.restore(); };
      const wob = Math.sin(t * 22) * 0.07 * inv(b.new.start, tOut, t) * (t < tOut ? 1 : 0), f = Math.max(0, t - tOut);
      one(540, lerp(-70, 430, ease.outBack(inv(tNew, tNew + 0.7, t))));
      if (f < 1.2) one(540 + f * 60, 560, 560 + 2600 * f * f, wob + f * 1.1);
      for (const [x, h] of [[40, 520], [290, 600], [790, 590], [1040, 500]]) one(x, h);
      blob(c, [[-500, -900], [1600, -900], [1600, 500], [1150, 590], [910, 525], [790, 590], [665, 525], [540, 585], [415, 525], [290, 590], [165, 525], [40, 590], [-500, 500]]); paintShape(c, '#F58A8F', 10);
      blob(c, [[-500, -1200], [1600, -1200], [1600, 250], [1000, 330], [540, 350], [80, 330], [-500, 250]]); paintShape(c, SKIN, 12);
      c.fillStyle = SKIN_D; for (const [x, y, r] of [[180, 120, 70], [420, 30, 44], [820, 140, 84], [1010, 20, 40]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      for (const [x, o] of [[430, 0.5], [660, 0.65]]) sparkle(c, x, 860, 80, inv(tNew + o, tNew + o + 0.6, t));
    } },
    { t: cutAt(b.end), size: 'medium', into: 'fade', cam: [[0.88, 540, 940], [1.02, 540, 930]], draw: (c, t) => { // bedtime; ends framed like the first shot, so the loop starts again naturally
      fill(c, gradient(c, 0, 1500, '#3E4C9A', '#7E78C8')); c.fillStyle = '#F7E7C0'; c.beginPath(); c.roundRect(560, 130, 430, 470, 34); c.fill(); fill(c, '#25306E', 590, 160, 370, 410);
      K.glow(c, 800, 330, 230, '#FFF3C8', 0.6); c.fillStyle = '#FFF6D2'; c.beginPath(); c.arc(800, 330, 82, 0, 7); c.fill(); for (let i = 0; i < 9; i++) sparkle(c, 620 + ((i * 97) % 310), 190 + ((i * 61) % 350), 15, (t * 0.5 + i * 0.13) % 1); c.fillStyle = '#F7E7C0'; c.fillRect(768, 150, 14, 430);
      fill(c, '#B5713F', -400, 1180, 2000, 900); const sink = ease.out(inv(b.end.start, b.end.start + 0.5, t)) * 26;
      blob(c, [[60, 1010 + sink], [300, 965 + sink], [780, 965 + sink], [1020, 1010 + sink], [1060, 1180], [1010, 1330], [540, 1350], [70, 1330], [20, 1180]]); paintShape(c, gradient(c, 960, 1350, '#FFFFFF', '#CFE4FF'), 10); // the pillow
      tooth(c, 745, 1130 + sink, S * 0.9, { rot: 0.05 + 0.02 * Math.sin(t * 2) });
      drawInch(c, { x: 350, y: 1130 + sink, size: S * 0.9, t, mood: t > b.end.end ? 'happy' : 'proud', look: [0.9, -0.1], arms: [0.5, -1.6], blink: Math.max(blink(t, 0.3), smooth(b.end.end, b.end.end + 0.25, t)), shadow: false, lean: 0.07 + 0.02 * Math.sin(t * 2) });
      blob(c, [[-300, 1330], [200, 1270], [540, 1300], [900, 1270], [1400, 1330], [1400, 2400], [-300, 2400]]); paintShape(c, gradient(c, 1270, 1900, '#FF8F6B', '#E5604A'), 10);
      c.fillStyle = '#FFD23F'; for (const [x, y] of [[120, 1430], [380, 1560], [700, 1430], [960, 1560], [200, 1700], [800, 1720]]) { c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill(); }
    } },
  ]);

  function overlay(c, t) {
    const label = (str, y, from, to, col) => { const a = smooth(from, from + 0.2, t) * (1 - smooth(to - 0.2, to, t)); if (a <= 0) return; const s = 0.8 + 0.2 * ease.outBack(inv(from, from + 0.3, t)); c.save(); c.translate(540, y); c.scale(s, s); text(c, str, 0, 0, { font: 'A900', size: 118, alpha: a, stroke: 28, strokeColor: col, track: -1 }); c.restore(); };
    label('30 cm', 300, b.rock.words[4].start, cutAt(b.no), '#E5482F');
    label('58 teeth', 240, b.many.words[3].start, cutAt(b.new), '#E5482F');
  }
  const at = (t, type, o = {}) => ({ t, type, ...o });
  const cues = [
    at(0.02, 'whoosh', { d: 0.5, peak: 0.4, lo: 300, hi: 2600, gain: 0.4 }), at(0.3, 'pop', { pitch: 0.8, gain: 0.6 }),
    at(b.rock.words[4].start, 'chime', { note: 76, chord: [0, 7], d: 1.2, gain: 0.35 }),
    ...[0, 0.42].map((d) => at(b.no.words[1].start + d, 'tick', { pitch: 0.7, gain: 0.5 })),
    at(tTooth - 0.2, 'paper', { d: 0.5, gain: 0.35 }), at(tTooth, 'chime', { note: 79, chord: [0, 4, 7, 12], gain: 0.5 }),
    at(cutAt(b.who), 'whoosh', { d: 0.5, peak: 0.5, lo: 300, hi: 2000, gain: 0.3 }),
    ...[0, 1, 2].map((i) => at(b.who.start + i * 0.75, 'impact', { size: 0.5, gain: 0.2 + i * 0.06 })),
    at(b.rex.start, 'chime', { note: 72, chord: [0, 4, 7, 12, 16], gain: 0.5 }),
    at(b.many.words[3].start, 'chime', { note: 84, chord: [0, 4, 7, 12], d: 1.4, gain: 0.35 }),
    at(tOut, 'pop', { pitch: 0.7, gain: 0.6 }), at(tNew, 'pop', { pitch: 1.5, gain: 0.6 }), at(tNew + 0.5, 'chime', { note: 83, chord: [0, 7], d: 1.2, gain: 0.3 }),
    at(b.end.start, 'chime', { note: 76, chord: [0, 4, 7, 11], gain: 0.4 }),
  ];
  const sections = [
    { t: 0, pad: 0.7, bass: 0.6, arp: 0.6, drums: 0.35 }, { t: cutAt(b.who), pad: 0.9, bass: 0.3, arp: 0.35, drums: 0 },
    { t: b.rex.start, pad: 0.9, bass: 0.8, arp: 0.8, drums: 0.5 }, { t: cutAt(b.end), pad: 0.9, bass: 0.4, arp: 0.6, drums: 0.15 },
  ];
  return { draw, shots, overlay, cues, sections, vignette: 0.1, grain: 0.02, captions: { y: 1476, x: 540, size: 92, max: 880 }, shutter: () => 1 };
}

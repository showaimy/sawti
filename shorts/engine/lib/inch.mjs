// Inch: the channel's character. A small round creature made of a coiled yellow measuring tape.
// drawInch(c, { x, y, size, look, mood, blink, squash, lean, arms, tape })
//   x, y   : ground point between the feet (pixels). size: full height in pixels (Inch is 30 cm tall).
//   look   : [-1..1, -1..1] where the eyes look.  mood: happy amazed puzzled scared proud sleepy
//   blink  : 0 open .. 1 shut.  squash: 1 normal, <1 squashed flat (landing), >1 stretched (jump).
//   lean   : radians, tilts the whole body about the feet.
//   arms   : 'down' | 'up' | 'point' | 'wave' | 'hips' | 'hug', or [leftAngle, rightAngle] in radians (0 = hanging down).
//   tape   : length in pixels of the tape tongue-tail pulled out to the right (0 = a small curled tail).
//   tapeDir: radians for the tape direction (0 = right, negative = up). t: seconds, for tiny idle motion.
import { Path2D } from '@napi-rs/canvas';
import { noteBox } from './core.mjs';

const Y = '#FFD23F', Y_LIGHT = '#FFE680', Y_DARK = '#E9A800', INK = '#3A2410', EYE = '#2B1B12', CHEEK = '#FF8F7A';
const ARMS = {
  down: [0.25, -0.25], up: [2.6, -2.6], point: [0.2, -1.55], wave: [0.3, -2.5], hips: [0.55, -0.55], hug: [-0.9, 0.9], cheer: [2.3, -2.3],
};

function tapeStrip(c, x0, y0, len, dir, w, ticks = true) {
  // a strip of yellow tape with black tick marks, drawn from (x0,y0) along dir, ending in a rounded tip
  c.save(); c.translate(x0, y0); c.rotate(dir);
  c.beginPath(); c.roundRect(0, -w / 2, len, w, w * 0.45);
  const g = c.createLinearGradient(0, -w / 2, 0, w / 2);
  g.addColorStop(0, Y_LIGHT); g.addColorStop(0.5, Y); g.addColorStop(1, Y_DARK);
  c.fillStyle = g; c.fill(); c.lineWidth = w * 0.09; c.strokeStyle = INK; c.stroke();
  if (ticks) {
    c.save(); c.clip(); c.strokeStyle = INK; c.lineWidth = w * 0.07; c.lineCap = 'round';
    const step = w * 0.5;
    for (let i = 0, p = w * 0.4; p < len - w * 0.2; p += step, i++) {
      c.beginPath(); c.moveTo(p, w / 2); c.lineTo(p, w / 2 - w * (i % 5 === 0 ? 0.42 : 0.22)); c.stroke();
    }
    c.restore();
  }
  c.restore();
}

function limb(c, x0, y0, ang, len, w) {
  c.save(); c.translate(x0, y0); c.rotate(ang);
  c.beginPath(); c.roundRect(-w / 2, -w * 0.4, w, len + w * 0.4, w / 2);
  c.fillStyle = Y; c.fill(); c.lineWidth = w * 0.22; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
  // a little round hand
  c.beginPath(); c.arc(0, len, w * 0.62, 0, 7); c.fillStyle = Y_LIGHT; c.fill(); c.stroke();
  c.restore();
}

export function drawInch(c, o = {}) {
  const { x = 540, y = 1000, size = 300, look = [0, 0], mood = 'happy', blink = 0, squash = 1, lean = 0,
    arms = 'down', tape = 0, tapeDir = 0, t = 0, shadow = true } = o;
  const s = size, R = s * 0.42, footH = s * 0.16;
  const idle = Math.sin(t * 2.4) * 0.012; // breathes
  const sy = squash * (1 + idle), sx = 1 / Math.sqrt(squash) * (1 - idle * 0.5);
  const [aL, aR] = Array.isArray(arms) ? arms : ARMS[arms] ?? ARMS.down;

  if (shadow) {
    c.save(); c.translate(x, y + s * 0.02); c.scale(1, 0.18);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, s * 0.62 * sx); g.addColorStop(0, 'rgba(40,30,10,0.32)'); g.addColorStop(1, 'rgba(40,30,10,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * 0.62 * sx, 0, 7); c.fill(); c.restore();
  }
  c.save();
  c.translate(x, y); c.rotate(lean); c.scale(sx, sy);
  const cy = -footH - R; // body centre
  // tape tongue-tail, behind the body
  const tl = tape > 1 ? tape : 0;
  if (tl) tapeStrip(c, R * 0.55, cy + R * 0.55, tl, tapeDir, s * 0.13);
  // legs and feet
  for (const sgn of [-1, 1]) {
    const lx = sgn * R * 0.42;
    c.beginPath(); c.roundRect(lx - s * 0.05, cy + R * 0.7, s * 0.1, footH + R * 0.3 - s * 0.03, s * 0.05); c.fillStyle = Y_DARK; c.fill();
    c.beginPath(); c.ellipse(lx + sgn * s * 0.02, -s * 0.035, s * 0.105, s * 0.05, 0, 0, 7); c.fillStyle = Y_LIGHT; c.fill();
    c.lineWidth = s * 0.014; c.strokeStyle = INK; c.stroke();
  }
  // arms (behind for the hug/hips poses is fine: drawn before the body for 'down', after for raised)
  const armY = cy + R * 0.12, armW = s * 0.085, armL = R * 0.62;
  const drawArms = () => { limb(c, -R * 0.93, armY, aL, armL, armW); limb(c, R * 0.93, armY, aR, armL, armW); };
  const armsFront = Array.isArray(arms) || ['hug', 'hips'].includes(arms);
  if (!armsFront) drawArms();

  // body: a coiled tape seen end-on. Layered rings, lit from the top left.
  c.save();
  c.translate(0, cy);
  const body = new Path2D(); body.arc(0, 0, R, 0, 7);
  const g = c.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R * 1.05);
  g.addColorStop(0, '#FFEE9E'); g.addColorStop(0.55, Y); g.addColorStop(1, Y_DARK);
  c.fillStyle = g; c.fill(body);
  c.save(); c.clip(body);
  // coil lines: a soft spiral, very faint, so it reads as a wound tape without clutter
  c.strokeStyle = 'rgba(190,120,0,0.25)'; c.lineWidth = s * 0.012;
  for (let k = 1; k <= 2; k++) { c.beginPath(); c.arc(0, 0, R * (1 - 0.13 * k), 0, 7); c.stroke(); }
  c.restore();
  // tick marks around the edge
  const n = 36;
  c.strokeStyle = INK; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, big = i % 3 === 0, r1 = R * 0.985, r2 = R * (big ? 0.86 : 0.915);
    c.lineWidth = s * (big ? 0.016 : 0.01);
    c.beginPath(); c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); c.stroke();
  }
  c.lineWidth = s * 0.02; c.strokeStyle = INK; c.stroke(body);
  // a shine
  c.save(); c.globalAlpha = 0.5; c.fillStyle = '#FFFBE0'; c.beginPath(); c.ellipse(-R * 0.5, -R * 0.58, R * 0.16, R * 0.09, -0.6, 0, 7); c.fill(); c.restore();
  face(c, s, R, { look, mood, blink });
  noteBox(c, -R * 0.6, -R * 0.5, R * 0.6, R * 0.6, { kind: 'face' });
  c.restore();
  if (armsFront) drawArms();
  c.restore();
}

function face(c, s, R, { look, mood, blink }) {
  const ey = -R * 0.06, ex = R * 0.34, er = R * 0.22; // eye height, spread, radius
  const open = (mood === 'sleepy' ? 0.35 : mood === 'amazed' ? 1.18 : mood === 'scared' ? 1.1 : 1) * (1 - blink * 0.94);
  const [lx, ly] = look;
  for (const sgn of [-1, 1]) {
    const cx = sgn * ex;
    c.save(); c.translate(cx, ey);
    // white
    c.beginPath(); c.ellipse(0, 0, er * 1.02, er * 1.18 * Math.max(0.08, open), 0, 0, 7);
    c.fillStyle = '#FFFFFF'; c.fill(); c.lineWidth = s * 0.014; c.strokeStyle = INK; c.stroke();
    if (open > 0.2) {
      c.save(); c.clip();
      const pr = er * (mood === 'amazed' ? 0.78 : mood === 'scared' ? 0.5 : 0.7);
      const px = lx * er * 0.32, py = ly * er * 0.3;
      c.fillStyle = EYE; c.beginPath(); c.arc(px, py, pr, 0, 7); c.fill();
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(px - pr * 0.3, py - pr * 0.34, pr * 0.32, 0, 7); c.fill();
      c.beginPath(); c.arc(px + pr * 0.32, py + pr * 0.3, pr * 0.14, 0, 7); c.fill();
      c.restore();
    }
    // sleepy lid, clipped to the eye
    if (mood === 'sleepy') { c.save(); c.beginPath(); c.ellipse(0, 0, er * 1.02, er * 1.18 * Math.max(0.08, open), 0, 0, 7); c.clip(); c.fillStyle = Y; c.fillRect(-er * 1.2, -er * 1.4, er * 2.4, er * 1.05); c.beginPath(); c.moveTo(-er, -er * 0.35); c.lineTo(er, -er * 0.35); c.lineWidth = s * 0.016; c.strokeStyle = INK; c.stroke(); c.restore(); }
    c.restore();
    // brows
    c.save(); c.translate(cx, ey - er * 1.55); c.lineWidth = s * 0.018; c.lineCap = 'round'; c.strokeStyle = INK;
    let a0 = 0, a1 = 0, dy = 0;
    if (mood === 'amazed') { dy = -er * 0.35; a0 = a1 = 0; }
    else if (mood === 'puzzled') { if (sgn > 0) { dy = -er * 0.45; a0 = -0.15; a1 = 0.15; } else { dy = er * 0.05; a0 = 0.25; a1 = -0.1; } }
    else if (mood === 'scared') { a0 = sgn * -0.35; a1 = sgn * 0.35; dy = -er * 0.2; }
    else if (mood === 'proud') { dy = -er * 0.3; a0 = sgn * -0.08; a1 = sgn * 0.08; } // inner ends down would read as angry
    else if (mood === 'sleepy') { dy = er * 0.5; a0 = a1 = 0; }
    else { dy = -er * 0.1; a0 = sgn * -0.08; a1 = sgn * 0.08; }
    c.beginPath(); c.moveTo(-er * 0.6, dy + a0 * er * 2); c.quadraticCurveTo(0, dy - er * 0.22, er * 0.6, dy + a1 * er * 2); c.stroke();
    c.restore();
    // cheeks
    c.save(); c.globalAlpha = 0.5; c.fillStyle = CHEEK; c.beginPath(); c.ellipse(sgn * R * 0.6, R * 0.3, R * 0.11, R * 0.07, 0, 0, 7); c.fill(); c.restore();
  }
  // mouth
  const my = R * 0.36;
  c.save(); c.translate(0, my); c.lineWidth = s * 0.02; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = INK;
  const mw = R * 0.24;
  if (mood === 'amazed') { c.beginPath(); c.ellipse(0, R * 0.04, mw * 0.55, mw * 0.72, 0, 0, 7); c.fillStyle = '#6B2A22'; c.fill(); c.stroke(); c.beginPath(); c.ellipse(0, R * 0.12, mw * 0.32, mw * 0.2, 0, 0, 7); c.fillStyle = '#FF8F8F'; c.fill(); }
  else if (mood === 'scared') { c.beginPath(); c.moveTo(-mw * 0.7, R * 0.05); c.quadraticCurveTo(-mw * 0.3, -R * 0.06, 0, R * 0.03); c.quadraticCurveTo(mw * 0.3, -R * 0.06, mw * 0.7, R * 0.05); c.stroke(); }
  else if (mood === 'puzzled') { c.beginPath(); c.moveTo(-mw * 0.7, R * 0.05); c.quadraticCurveTo(-mw * 0.1, -R * 0.03, mw * 0.7, R * 0.0); c.stroke(); }
  else if (mood === 'sleepy') { c.beginPath(); c.ellipse(0, R * 0.04, mw * 0.3, mw * 0.24, 0, 0, 7); c.fillStyle = '#6B2A22'; c.fill(); c.stroke(); }
  else if (mood === 'proud') { c.beginPath(); c.moveTo(-mw, -R * 0.02); c.quadraticCurveTo(0, R * 0.22, mw, -R * 0.02); c.quadraticCurveTo(0, R * 0.05, -mw, -R * 0.02); c.fillStyle = '#6B2A22'; c.fill(); c.stroke(); }
  else { c.beginPath(); c.moveTo(-mw, -R * 0.02); c.quadraticCurveTo(0, R * 0.2, mw, -R * 0.02); c.stroke(); }
  c.restore();
}

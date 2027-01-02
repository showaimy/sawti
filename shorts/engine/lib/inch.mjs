// Inch: the channel's character. A small round creature made of a coiled yellow measuring tape.
// drawInch(c, { x, y, size, look, mood, blink, squash, lean, arms, tape })
//   x, y   : ground point between the feet (pixels). size: full height in pixels (Inch is 30 cm tall).
//   look   : [-1..1, -1..1] where the eyes look.  mood: happy amazed puzzled scared proud sleepy
//   blink  : 0 open .. 1 shut.  squash: 1 normal, <1 squashed flat (landing), >1 stretched (jump).
//   lean   : radians, tilts the whole body about the feet.
//   arms   : 'down' | 'up' | 'point' | 'wave' | 'hips' | 'hug', or [leftAngle, rightAngle] in radians (0 = hanging down).
//   tape   : length in pixels of the tape tongue-tail pulled out to the right (0 = a small curled tail).
//   tapeDir: radians for the tape direction (0 = right, negative = up). t: seconds, for tiny idle motion.
//   sing   : 0 shut .. 1 wide open: the mouth of a singer (engine/lib/song.mjs); 0 leaves the mouth of his mood.
//   skin   : the look he is drawn in (engine/lib/looks.mjs). Left out, it is the "look" of the video.
import { Path2D } from '@napi-rs/canvas';
import { noteBox } from './core.mjs';
import { ball, scratches, strokes, wet } from './looks.mjs';

const Y = '#FFD23F', Y_LIGHT = '#FFE680', Y_DARK = '#E9A800', INK = '#3A2410', EYE = '#2B1B12', CHEEK = '#FF8F7A';
const ARMS = {
  down: [0.25, -0.25], up: [2.6, -2.6], point: [0.2, -1.55], wave: [0.3, -2.5], hips: [0.55, -0.55], hug: [-0.9, 0.9], cheer: [2.3, -2.3],
};
// main, light, dark: the tape. ink: ticks, mouth, brows. line: 1 with outlines, 0 without. limb: arms and legs when they differ. mark: how strong the ticks are.
// eyes: 'full' (white with a pupil), 'glass' (with a coloured ring), 'dot' (a dark bean), 'small' (a pale bean with a dot), 'odd' (two that do not match).
const SKINS = {
  ink: { main: Y, light: Y_LIGHT, dark: Y_DARK, ink: INK, line: 1, eyes: 'full', white: '#FFFFFF', cheek: CHEEK, mark: 1 },
  grainy: { main: '#F8C33A', light: '#FFD964', dark: '#D98A2A', ink: '#3B2350', line: 0, eyes: 'dot', white: '#FFF3D8', cheek: '#F2705E', mark: 0.75 },
  glaze: { main: '#F8BC22', light: '#FFD75A', dark: '#C9731A', ink: '#5A2810', line: 0, eyes: 'glass', iris: '#2E9C8C', white: '#FFFDF6', cheek: '#F0607A', mark: 0.8 },
  cutaway: { main: '#E6B23C', light: '#F3CE72', dark: '#B97F26', limb: '#C98F2C', ink: '#33241C', line: 0, eyes: 'small', white: '#FFF8E4', cheek: '#DE5A42', mark: 0.9 },
  pastel: { main: '#F5B42E', light: '#FFD36B', dark: '#C9741F', limb: '#DE9228', ink: '#0B0D12', line: 0, eyes: 'small', white: '#FFF6E0', cheek: '#EE5C8B', mark: 0.9 },
  linocut: { main: '#E9A93A', light: '#F4E2B8', dark: '#15161B', limb: '#15161B', ink: '#15161B', line: 0, eyes: 'dot', white: '#F4E2B8', cheek: '#D9593F', mark: 1.1 },
  cubist: { main: '#F2B632', light: '#F7D27A', dark: '#C0641E', limb: '#14131A', ink: '#14131A', line: 0, eyes: 'odd', white: '#F6E9C8', cheek: '#E2281E', mark: 0.9 },
};
let worn = 'ink';
/** Every Inch drawn from now on wears this look, unless it says its own skin. */
export const wear = (look) => { worn = SKINS[look] ? look : 'ink'; };

const outline = (c, k, path) => { if (k.line) { if (path) c.stroke(path); else c.stroke(); } };

function tapeStrip(c, k, x0, y0, len, dir, w, ticks = true) {
  // a strip of yellow tape with black tick marks, drawn from (x0,y0) along dir, ending in a rounded tip
  c.save(); c.translate(x0, y0); c.rotate(dir);
  c.beginPath(); c.roundRect(0, -w / 2, len, w, w * (k.eyes === 'odd' ? 0.1 : 0.45));
  const g = c.createLinearGradient(0, -w / 2, 0, w / 2);
  g.addColorStop(0, k.light); g.addColorStop(0.5, k.main); g.addColorStop(1, k.eyes === 'dot' && !k.line ? k.main : k.dark);
  c.fillStyle = g; c.fill(); c.lineWidth = w * 0.09; c.strokeStyle = k.ink; outline(c, k);
  if (ticks) {
    c.save(); c.clip(); c.strokeStyle = k.ink; c.lineWidth = w * 0.07; c.lineCap = 'round';
    const step = w * 0.5;
    for (let i = 0, p = w * 0.4; p < len - w * 0.2; p += step, i++) {
      c.beginPath(); c.moveTo(p, w / 2); c.lineTo(p, w / 2 - w * (i % 5 === 0 ? 0.42 : 0.22)); c.stroke();
    }
    c.restore();
  }
  c.restore();
}

function limb(c, k, x0, y0, ang, len, w) {
  c.save(); c.translate(x0, y0); c.rotate(ang);
  if (k.eyes === 'odd') { c.beginPath(); c.moveTo(-w * 0.62, -w * 0.4); c.lineTo(w * 0.62, -w * 0.4); c.lineTo(w * 0.3, len); c.lineTo(-w * 0.3, len); c.closePath(); } else { c.beginPath(); c.roundRect(-w / 2, -w * 0.4, w, len + w * 0.4, w / 2); }
  c.fillStyle = k.limb ?? k.main; c.fill(); c.lineWidth = w * 0.22; c.strokeStyle = k.ink; c.lineJoin = 'round'; outline(c, k);
  // a little round hand
  if (k.eyes === 'odd') { c.beginPath(); c.moveTo(-w * 0.8, len - w * 0.5); c.lineTo(w * 0.7, len - w * 0.6); c.lineTo(w * 0.5, len + w * 0.7); c.lineTo(-w * 0.5, len + w * 0.5); c.closePath(); } else { c.beginPath(); c.arc(0, len, w * 0.62, 0, 7); }
  c.fillStyle = k.light; c.fill(); outline(c, k);
  c.restore();
}

export function drawInch(c, o = {}) {
  const { x = 540, y = 1000, size = 300, look = [0, 0], mood = 'happy', blink = 0, squash = 1, lean = 0,
    arms = 'down', tape = 0, tapeDir = 0, t = 0, shadow = true, sing = 0, skin = worn } = o;
  const k = SKINS[skin] ?? SKINS.ink, s = size, R = s * 0.42, footH = s * 0.16;
  const idle = Math.sin(t * 2.4) * 0.012; // breathes
  const sy = squash * (1 + idle), sx = 1 / Math.sqrt(squash) * (1 - idle * 0.5);
  const [aL, aR] = Array.isArray(arms) ? arms : ARMS[arms] ?? ARMS.down;

  if (shadow && skin !== 'ink' && skin !== 'glaze') { c.save(); c.globalAlpha *= 0.55; c.fillStyle = k.ink; c.beginPath(); c.ellipse(x, y, s * 0.36 * sx, s * 0.045, 0, 0, 7); c.fill(); c.restore(); } // hand-made looks have no soft shadows
  else if (shadow) {
    c.save(); c.translate(x, y + s * 0.02); c.scale(1, 0.18);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, s * 0.62 * sx); g.addColorStop(0, 'rgba(40,30,10,0.32)'); g.addColorStop(1, 'rgba(40,30,10,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * 0.62 * sx, 0, 7); c.fill(); c.restore();
  }
  c.save();
  c.translate(x, y); c.rotate(lean); c.scale(sx, sy);
  const cy = -footH - R; // body centre
  // tape tongue-tail, behind the body
  const tl = tape > 1 ? tape : 0;
  if (tl) tapeStrip(c, k, R * 0.55, cy + R * 0.55, tl, tapeDir, s * 0.13);
  // legs and feet
  for (const sgn of [-1, 1]) {
    const lx = sgn * R * 0.42;
    c.beginPath(); c.roundRect(lx - s * 0.05, cy + R * 0.7, s * 0.1, footH + R * 0.3 - s * 0.03, s * 0.05); c.fillStyle = k.limb ?? k.dark; c.fill();
    c.beginPath(); c.ellipse(lx + sgn * s * 0.02, -s * 0.035, s * 0.105, s * 0.05, 0, 0, 7); c.fillStyle = k.limb ?? k.light; c.fill();
    c.lineWidth = s * 0.014; c.strokeStyle = k.ink; outline(c, k);
  }
  // arms (behind for the hug/hips poses is fine: drawn before the body for 'down', after for raised)
  const armY = cy + R * 0.12, armW = s * 0.085, armL = R * 0.62;
  const drawArms = () => { limb(c, k, -R * 0.93, armY, aL, armL, armW); limb(c, k, R * 0.93, armY, aR, armL, armW); };
  const armsFront = Array.isArray(arms) || ['hug', 'hips'].includes(arms);
  if (!armsFront) drawArms();

  // body: a coiled tape seen end-on. Layered rings, lit from the top left.
  c.save();
  c.translate(0, cy);
  const body = new Path2D();
  if (skin === 'cubist') [[-0.3, -1.06], [0.42, -1.0], [0.98, -0.5], [1.07, 0.16], [0.7, 0.84], [0.08, 1.06], [-0.66, 0.86], [-1.08, 0.22], [-0.92, -0.58]].forEach(([a, b], i) => (i ? body.lineTo(a * R, b * R) : body.moveTo(a * R, b * R)));
  else body.arc(0, 0, R, 0, 7);
  body.closePath();
  paintBody(c, k, skin, body, R, s);
  // tick marks around the edge
  const n = 36;
  c.save(); c.globalAlpha *= Math.min(1, k.mark);
  c.strokeStyle = k.ink; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, big = i % 3 === 0, r1 = R * 0.985, r2 = R * (big ? 0.86 : 0.915);
    if (!big && skin !== 'ink' && skin !== 'glaze') continue; // the hand-made looks keep only the long ones
    c.lineWidth = s * (big ? 0.016 : 0.01) * (k.line ? 1 : 1.25);
    c.beginPath(); c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); c.stroke();
  }
  c.restore();
  c.lineWidth = s * 0.02; c.strokeStyle = k.ink; c.lineCap = 'round'; outline(c, k, body);
  // a shine
  if (k.line) { c.save(); c.globalAlpha = 0.5; c.fillStyle = '#FFFBE0'; c.beginPath(); c.ellipse(-R * 0.5, -R * 0.58, R * 0.16, R * 0.09, -0.6, 0, 7); c.fill(); c.restore(); }
  face(c, k, s, R, { look, mood, blink, sing });
  noteBox(c, -R * 0.6, -R * 0.5, R * 0.6, R * 0.6, { kind: 'face' });
  c.restore();
  if (armsFront) drawArms();
  c.restore();
}

/** The coil itself, in the material of the look. */
function paintBody(c, k, skin, body, R, s) {
  const box = [-R * 1.1, -R * 1.1, R * 2.2, R * 2.2];
  if (skin === 'grainy') ball(c, body, 0, 0, R, k.main, { light: 0.2, dark: 0.55, shade: '#8A2F4A' });
  else if (skin === 'glaze') { ball(c, body, 0, 0, R, k.main, { light: 0.3, dark: 0.5, shade: '#8A3A0C' }); wet(c, body, 0, 0, R, { n: 70 }); }
  else if (skin === 'cutaway') { c.fillStyle = k.main; c.fill(body); strokes(c, body, box, k.main, { angle: 72, width: R * 0.17, vary: 0.13, alpha: 0.7, seed: 21 }); strokes(c, body, [-R * 0.9, R * 0.45, R * 1.9, R * 0.8], k.dark, { angle: 8, width: R * 0.16, gap: 0.3, alpha: 0.55, seed: 22 }); }
  else if (skin === 'pastel') { c.fillStyle = k.dark; c.fill(body); strokes(c, body, box, k.main, { angle: -28, width: R * 0.2, gap: 0.16, vary: 0.2, seed: 23 }); strokes(c, body, [-R * 0.95, -R, R * 1.1, R * 0.9], k.light, { angle: -28, width: R * 0.15, gap: 0.45, alpha: 0.8, seed: 24 }); strokes(c, body, [R * 0.5, R * 0.45, R * 0.6, R * 0.6], k.ink, { angle: -42, width: R * 0.1, gap: 0.3, vary: 0, alpha: 0.8, seed: 25 }); }
  else if (skin === 'linocut') { c.fillStyle = k.main; c.fill(body); scratches(c, body, [-R, -R, R * 0.9, R * 1.9], k.light, { angle: 62, n: 26, width: s * 0.012, alpha: 0.8, seed: 26 }); }
  else if (skin === 'cubist') {
    c.fillStyle = k.main; c.fill(body);
    c.save(); c.clip(body); c.fillStyle = k.dark; c.beginPath(); c.moveTo(R * 0.62, -R * 1.2); c.lineTo(R * 1.3, -R * 1.2); c.lineTo(R * 1.3, R * 1.3); c.lineTo(-R * 0.5, R * 1.3); c.closePath(); c.fill(); c.restore();
  } else {
    const g = c.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R * 1.05);
    g.addColorStop(0, '#FFEE9E'); g.addColorStop(0.55, Y); g.addColorStop(1, Y_DARK);
    c.fillStyle = g; c.fill(body);
  }
  // coil lines: a soft spiral, very faint, so it reads as a wound tape without clutter
  c.save(); c.clip(body);
  c.strokeStyle = 'rgba(190,120,0,0.25)'; c.lineWidth = s * 0.012;
  for (let i = 1; i <= 2; i++) { c.beginPath(); c.arc(0, 0, R * (1 - 0.13 * i), 0, 7); c.stroke(); }
  c.restore();
}

function eye(c, k, s, er, sgn, { look: [lx, ly], mood, open }) {
  const shut = open <= 0.2;
  if (k.eyes === 'dot') { // a bean; wide eyes get a pale ring, so surprise still reads from far away
    const big = mood === 'amazed' || mood === 'scared';
    if (big && !shut) { c.beginPath(); c.ellipse(0, 0, er * 0.98, er * 1.12 * open, 0, 0, 7); c.fillStyle = k.white; c.fill(); }
    c.fillStyle = k.ink; c.beginPath(); c.ellipse(lx * er * 0.34, ly * er * 0.3, er * 0.46, er * Math.max(0.1, 0.68 * Math.min(1, open)), 0, 0, 7); c.fill();
    if (!shut) { c.fillStyle = k.white; c.beginPath(); c.arc(lx * er * 0.34 - er * 0.14, ly * er * 0.3 - er * 0.24, er * 0.12, 0, 7); c.fill(); }
    return;
  }
  const f = k.eyes === 'small' ? 0.86 : k.eyes === 'odd' ? (sgn > 0 ? 1.12 : 0.86) : 1, h = er * 1.18 * Math.max(0.08, open) * f;
  const white = () => {
    c.beginPath();
    if (k.eyes === 'odd' && sgn > 0) { c.moveTo(-er * 1.15, h * 0.25); c.lineTo(-er * 0.1, -h); c.lineTo(er * 1.1, -h * 0.35); c.lineTo(er * 0.55, h * 0.85); c.closePath(); } else c.ellipse(0, 0, er * 1.02 * f, h, 0, 0, 7);
  };
  white(); c.fillStyle = k.white; c.fill(); c.lineWidth = s * 0.014; c.strokeStyle = k.ink; outline(c, k);
  if (shut && !k.line) { c.fillStyle = k.ink; c.fill(); }
  if (!shut) {
    c.save(); c.clip();
    const pr = er * (mood === 'amazed' ? 0.78 : mood === 'scared' ? 0.5 : 0.7) * (k.eyes === 'small' ? 0.62 : k.eyes === 'odd' ? 0.66 : 1), px = lx * er * 0.32 / (k.eyes === 'small' ? 0.8 : 1), py = ly * er * 0.3;
    if (k.iris) { const g = c.createRadialGradient(px, py + pr * 0.4, 0, px, py, pr * 1.15); g.addColorStop(0, '#BFF3E2'); g.addColorStop(0.55, k.iris); g.addColorStop(1, '#0E4640'); c.fillStyle = g; c.beginPath(); c.arc(px, py, pr * 1.12, 0, 7); c.fill(); }
    c.fillStyle = k.line ? EYE : k.ink; c.beginPath(); c.arc(px, py, k.iris ? pr * 0.58 : pr, 0, 7); c.fill();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(px - pr * 0.3, py - pr * 0.34, pr * (k.iris ? 0.26 : 0.32), 0, 7); c.fill();
    c.beginPath(); c.arc(px + pr * 0.32, py + pr * 0.3, pr * 0.14, 0, 7); c.fill();
    if (k.iris) { const g = c.createLinearGradient(0, -h, 0, h * 0.2); g.addColorStop(0, 'rgba(90,30,10,0.38)'); g.addColorStop(1, 'rgba(90,30,10,0)'); c.fillStyle = g; c.fillRect(-er * 1.2, -h, er * 2.4, h * 2); }
    c.restore();
  }
  // sleepy lid, clipped to the eye
  if (mood === 'sleepy') { c.save(); white(); c.clip(); c.fillStyle = k.main; c.fillRect(-er * 1.2, -er * 1.4, er * 2.4, er * 1.05); c.beginPath(); c.moveTo(-er, -er * 0.35); c.lineTo(er, -er * 0.35); c.lineWidth = s * 0.016; c.strokeStyle = k.ink; c.stroke(); c.restore(); }
}

function face(c, k, s, R, { look, mood, blink, sing }) {
  const ey = -R * 0.06, ex = R * 0.34, er = R * 0.22; // eye height, spread, radius
  const open = (mood === 'sleepy' ? 0.35 : mood === 'amazed' ? 1.18 : mood === 'scared' ? 1.1 : 1) * (1 - blink * 0.94);
  for (const sgn of [-1, 1]) {
    const cx = sgn * ex;
    c.save(); c.translate(cx, ey); eye(c, k, s, er, sgn, { look, mood, open }); c.restore();
    // brows
    c.save(); c.translate(cx, ey - er * 1.55); c.lineWidth = s * 0.018; c.lineCap = 'round'; c.strokeStyle = k.ink;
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
    c.save(); c.globalAlpha = k.line ? 0.5 : 0.75; c.fillStyle = k.cheek; c.beginPath(); c.ellipse(sgn * R * 0.6, R * 0.3, R * 0.11, R * 0.07, 0, 0, 7); c.fill(); c.restore();
  }
  // mouth
  const my = R * 0.36;
  c.save(); c.translate(0, my); c.lineWidth = s * 0.02; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = k.ink;
  const mw = R * 0.24;
  if (sing > 0.04) { const h = mw * (0.16 + 0.72 * sing), w = mw * (0.82 - 0.12 * sing); c.beginPath(); c.ellipse(0, R * 0.06, w, h, 0, 0, 7); c.fillStyle = '#6B2A22'; c.fill(); c.stroke(); c.save(); c.clip(); c.beginPath(); c.ellipse(0, R * 0.06 + h * 0.85, w * 0.8, h * 0.6, 0, 0, 7); c.fillStyle = '#FF8F8F'; c.fill(); c.restore(); }
  else if (mood === 'amazed') { c.beginPath(); c.ellipse(0, R * 0.04, mw * 0.55, mw * 0.72, 0, 0, 7); c.fillStyle = '#6B2A22'; c.fill(); c.stroke(); c.beginPath(); c.ellipse(0, R * 0.12, mw * 0.32, mw * 0.2, 0, 0, 7); c.fillStyle = '#FF8F8F'; c.fill(); }
  else if (mood === 'scared') { c.beginPath(); c.moveTo(-mw * 0.7, R * 0.05); c.quadraticCurveTo(-mw * 0.3, -R * 0.06, 0, R * 0.03); c.quadraticCurveTo(mw * 0.3, -R * 0.06, mw * 0.7, R * 0.05); c.stroke(); }
  else if (mood === 'puzzled') { c.beginPath(); c.moveTo(-mw * 0.7, R * 0.05); c.quadraticCurveTo(-mw * 0.1, -R * 0.03, mw * 0.7, R * 0.0); c.stroke(); }
  else if (mood === 'sleepy') { c.beginPath(); c.ellipse(0, R * 0.04, mw * 0.3, mw * 0.24, 0, 0, 7); c.fillStyle = '#6B2A22'; c.fill(); c.stroke(); }
  else if (mood === 'proud') { c.beginPath(); c.moveTo(-mw, -R * 0.02); c.quadraticCurveTo(0, R * 0.22, mw, -R * 0.02); c.quadraticCurveTo(0, R * 0.05, -mw, -R * 0.02); c.fillStyle = '#6B2A22'; c.fill(); c.stroke(); }
  else { c.beginPath(); c.moveTo(-mw, -R * 0.02); c.quadraticCurveTo(0, R * 0.2, mw, -R * 0.02); c.stroke(); }
  c.restore();
}

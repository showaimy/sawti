// The balloon that was stronger than Inch: a cartoon without words. Inch holds a huge balloon and floats; he ties his tape to a bench
// so he cannot float away... and the bench floats away too. The balloon then slowly lets its air out and zigzags the bench home,
// and at the end a new balloon, as big as the first one, floats down into Inch's hand: the last picture is the first one.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import { film } from '../../engine/lib/shots.mjs';
const { W, H, lerp, inv, smooth, ease, kf, rng, mix } = K;
const INK = '#3A2410', G = 1300, BENCH_X = 900, TREE_X = 1030;
const gradient = (c, x0, y0, x1, y1, ...cols) => { const g = c.createLinearGradient(x0, y0, x1, y1); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; };
const shape = (c, style, lw = 9) => { c.fillStyle = style; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } };
const oval = (c, x, y, rx, ry, rot, style, lw) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); shape(c, style, lw); };
const blink = (t) => { const p = (t + 0.4) % 2.9; return p > 2.75 ? Math.sin(((p - 2.75) / 0.15) * Math.PI) : 0; };

// ---------- the story, as numbers ----------
const benchY = (t) => kf(t, [[0, G - 10], [5.3, G - 10], [5.9, G - 40], [6.6, G - 150], [8.0, 560, 'inOut'], [10, -700, 'linear'], [12, -1800, 'linear'], [12.9, -2050, 'out'], [14.3, -300, 'inOut'], [16.2, G - 10, 'out']]);
const zig = (t) => kf(t, [[12.1, 0], [12.9, 250], [15.4, 210], [16.2, 0]]);
const benchX = (t) => BENCH_X + zig(t) * Math.sin((t - 12.1) * 3.1) + (t > 5.3 && t < 12 ? Math.sin(t * 1.3) * 12 : 0);
const benchRot = (t) => kf(t, [[5.2, 0], [5.6, 0.07], [6.1, -0.05], [6.8, 0.02], [12, 0.02], [16, 0.0]]) + (t > 12.1 && t < 16.3 ? Math.cos((t - 12.1) * 3.1) * 0.2 * zig(t) / 250 : 0) + (t > 16.3 ? 0.03 * Math.exp(-(t - 16.3) * 5) * Math.sin((t - 16.3) * 20) : 0);
const bounce = (t) => (t > 16.2 ? Math.abs(Math.sin((t - 16.2) * 9)) * 40 * Math.exp(-(t - 16.2) * 3.2) : 0); // the bench lands softly and bounces
const radius = (t) => kf(t, [[0, 290], [11.4, 290], [11.6, 300, 'out'], [14.2, 76, 'out'], [16.3, 70]]);
const theta = (t) => (t < 11.4 ? 0.05 * Math.sin(t * 1.7) : Math.sin(t * 7.3) * kf(t, [[11.4, 0.05], [12.2, 0.8], [15, 1.25], [16.3, 0.5]]));

function inch(t) { // where Inch's feet are, and what he does
  let x = 540, y = G, o = { arms: [0.3, -2.7], mood: 'happy', look: [0.3, -0.5], squash: 1, lean: 0, tape: 0, tapeDir: 0, tie: false };
  if (t < 5.3) { // floating, then tied to the bench
    const lift = kf(t, [[0, 24], [0.4, 0], [0.9, 0], [1.5, 120, 'out'], [2.2, 80], [2.9, 135], [3.6, 135], [4.6, 135], [5.1, 0, 'inOut']]);
    y = G - lift - (lift > 5 ? Math.sin(t * 3) * 8 : 0);
    o.mood = t < 1.0 ? 'proud' : 'amazed'; o.arms = [0.4 + Math.sin(t * 11) * 0.7 * smooth(1, 1.5, t), -2.7]; o.lean = lift > 5 ? 0.09 * Math.sin(t * 2.4) : 0;
    if (t > 5.0) { o.mood = 'proud'; o.arms = [0.55, -2.7]; o.lean = -0.1; }
    o.look = [0.4, t < 3.2 ? -0.4 : 0.3];
  } else if (t < 6.7) { // the bench lifts, and Inch with it
    const lift = G - 10 - benchY(t);
    x = kf(t, [[5.3, 540], [6.7, 650]]); y = G - lift; o.mood = t < 6.0 ? 'puzzled' : 'amazed'; o.look = [0.9, 0.5]; o.arms = [0.5, -2.7]; o.lean = -0.1 + 0.05 * Math.sin(t * 6);
    y -= t > 6.2 ? Math.sin(t * 9) * 5 : 0;
  } else if (t < 7.6) { // a hop onto the seat
    const u = inv(6.7, 7.5, t), bx = benchX(t), seatY = benchY(t) - 100;
    x = lerp(650, bx - 30, ease.inOut(u)); y = lerp(benchY(t) - 150, seatY, u) - Math.sin(Math.PI * u) * 150 * 0.8;
    o.mood = 'amazed'; o.arms = [2.4, -2.7]; o.squash = 1 + 0.15 * Math.sin(Math.PI * u) - 0.25 * Math.exp(-Math.max(0, t - 7.5) * 12) * (t >= 7.5 ? 1 : 0); o.look = [0.5, -0.3];
  } else if (t < 16.3) { // riding the bench
    const bx = benchX(t), seatY = benchY(t) - 100;
    x = bx - 30; y = seatY + (t > 16.2 ? 0 : 0); const calm = t < 11.5;
    o.mood = t < 8.5 ? 'amazed' : calm ? 'proud' : 'amazed'; o.arms = calm ? (t < 8.6 ? [1.6, -2.7] : [0.55, -2.7]) : [1.5, -2.7]; o.lean = calm ? -0.06 + 0.04 * Math.sin(t * 1.5) : Math.sin(t * 3.1) * 0.12;
    o.look = calm ? [0.3, -0.2 + 0.4 * Math.sin(t)] : [Math.sin(t * 7), 0.2];
    if (t > 7.6 && t < 10) o.look = [-0.6, 0.4];
  } else if (t < 17.6) { // hops off
    const u = inv(16.5, 17.3, t);
    x = lerp(BENCH_X - 30, 540, ease.inOut(u)); y = lerp(G - 110, G, ease.in(u)) - Math.sin(Math.PI * u) * 120 * 0.9; if (t < 16.5) { x = BENCH_X - 30; y = G - 110 - bounce(t); }
    o.mood = 'happy'; o.arms = 'cheer'; o.squash = u >= 1 ? 1 - 0.2 * Math.exp(-(t - 17.3) * 12) : 1 + 0.1 * Math.sin(Math.PI * u); o.look = [0, 0];
    if (t < 16.5) { o.squash = 1 - 0.2 * Math.exp(-(t - 16.2) * 8) * Math.abs(Math.cos((t - 16.2) * 9)); o.mood = 'amazed'; o.arms = [1.5, -1.5]; }
  } else { // standing in the grass with the empty balloon, then a surprise from above
    const look = smooth(19.0, 19.6, t);
    o.mood = t < 19.2 ? 'proud' : 'amazed'; o.arms = t < 18.6 ? 'hips' : t < 19.9 ? [0.4, -0.4] : [0.3, -2.7]; o.look = [lerp(-0.6 * Math.sin(t * 2), 0.2, look), lerp(0.1, -1, look)]; o.squash = 1 + (t < 17.9 ? -0.12 * Math.exp(-(t - 17.3) * 10) : 0); o.lean = t < 19 ? 0.04 * Math.sin(t * 2) : 0;
    if (t > 18.3 && t < 19.0) { o.mood = 'puzzled'; o.arms = [0.5, -0.9]; }
  }
  return { x, y, ...o };
}
const handOf = (i, s = 300) => ({ x: i.x + 151 * (s / 300), y: i.y - 229 * (s / 300) });

// ---------- drawings ----------
const clouds = (() => { const r = rng(7), out = []; for (let i = 0; i < 70; i++) out.push({ x: r() * 2400 - 600, y: -3600 + r() * 4500, s: 0.8 + r() * 1.4, v: 6 + r() * 14, face: false }); out.push({ x: 1500, y: -1250, s: 1.6, v: -90, face: true }); return out; })();
function cloud(c, x, y, s, t, face) {
  c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); for (const [a, b, r] of [[0, 0, 60], [70, -25, 80], [145, 0, 58], [70, 20, 70]]) { c.moveTo(x + (a + r) * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, 7); } c.fill();
  if (face) { for (const e of [-1, 1]) { oval(c, x + (70 + e * 30) * s, y - 15 * s, 9 * s, 12 * s * (1 - blink(t) * 0.9), 0, '#2B1B12', 0); oval(c, x + (70 + e * 52) * s, y + 12 * s, 11 * s, 7 * s, 0, 'rgba(255,140,150,0.6)', 0); } c.strokeStyle = INK; c.lineWidth = 5 * s; c.lineCap = 'round'; c.beginPath(); c.arc(x + 70 * s, y + 5 * s, 18 * s, 0.2, Math.PI - 0.2); c.stroke(); }
}
function sky(c, t) {
  c.fillStyle = gradient(c, 0, -3800, 0, G, '#1F7FE0', '#5CB8F5', '#BDEBFF', '#E3F8FF'); c.fillRect(-2500, -4200, 6200, 6000);
  for (const d of clouds) cloud(c, ((d.x + t * d.v + 900) % 2400) - 900 + (d.face ? 0 : 0), d.y, d.s, t, d.face);
}
function hill(c, t) {
  c.fillStyle = '#9FE07A'; c.beginPath(); c.moveTo(-500, 1150); c.quadraticCurveTo(200, 1020, 700, 1130); c.quadraticCurveTo(1000, 1190, 1600, 1080); c.lineTo(1600, 2600); c.lineTo(-500, 2600); c.fill();
  c.fillStyle = gradient(c, 0, 1270, 0, 2000, '#6FD45A', '#4DB043'); c.fillRect(-900, 1285, 3000, 2600);
  for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(-300 + i * 220, 1285, 90, 800); }
  c.strokeStyle = '#3E9A3A'; c.lineWidth = 6; c.lineCap = 'round'; const r = rng(3); for (let i = 0; i < 40; i++) { const x = r() * 1400 - 150, y = 1310 + r() * 500; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 7, y - 20); c.moveTo(x, y); c.lineTo(x + 8, y - 22); c.stroke(); }
  for (const [x, col] of [[120, '#FF7BAC'], [300, '#FFD23F'], [430, '#FFFFFF'], [760, '#B58CF0']]) { const sw = Math.sin(t * 1.7 + x) * 6; c.strokeStyle = '#3E9A3A'; c.lineWidth = 7; c.beginPath(); c.moveTo(x, 1330); c.quadraticCurveTo(x + sw, 1280, x + sw, 1250); c.stroke(); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; oval(c, x + sw + Math.cos(a) * 17, 1250 + Math.sin(a) * 17, 12, 12, 0, col, 4); } oval(c, x + sw, 1250, 9, 9, 0, '#FFF3B0', 4); }
  // the tree, at the right edge
  c.beginPath(); c.roundRect(TREE_X - 42, 720, 84, 590, 30); shape(c, '#B9794A'); c.fillStyle = 'rgba(0,0,0,0.1)'; c.fillRect(TREE_X, 740, 40, 560);
  for (const [dx, dy, r] of [[0, 620, 250], [-180, 700, 170], [170, 720, 150], [-40, 500, 170]]) { c.beginPath(); c.arc(TREE_X + dx, dy, r, 0, 7); shape(c, '#56C05A', 0); }
  c.strokeStyle = '#B9794A'; c.lineWidth = 22; c.beginPath(); c.moveTo(TREE_X - 30, 840); c.lineTo(TREE_X - 150, 790); c.stroke();
}
function bird(c, x, y, t, flap) {
  c.save(); c.translate(x, y); const w = flap ? Math.sin(t * 30) * 0.9 : 0.1 * Math.sin(t * 2);
  c.beginPath(); c.ellipse(0, 0, 40, 32, 0, 0, 7); shape(c, '#4FB8FF', 7); c.beginPath(); c.moveTo(-36, 0); c.lineTo(-68, 10); c.lineTo(-62, -12); c.closePath(); shape(c, '#3690D6', 6);
  c.save(); c.rotate(w); c.beginPath(); c.ellipse(-4, -6, 24, 13, -0.4, 0, 7); shape(c, '#3690D6', 6); c.restore();
  c.beginPath(); c.moveTo(36, -4); c.lineTo(62, 4); c.lineTo(36, 12); c.closePath(); shape(c, '#FFB13D', 6); oval(c, 20, -10, 8, 9 * (1 - blink(t)), 0, '#2B1B12', 0); c.restore();
}
function bench(c, x, y, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = 'rgba(40,30,10,0.2)'; if (rot < 0.3 && y > 1200) { c.beginPath(); c.ellipse(0, 8, 175, 20, 0, 0, 7); c.fill(); }
  for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * 125 - 13, -110, 26, 110, 8); shape(c, '#7A4A22', 8); }
  for (const yy of [-200, -160]) { c.beginPath(); c.roundRect(-155, yy, 310, 30, 10); shape(c, '#F0AE66', 8); }
  for (const s of [-1, 1]) { c.beginPath(); c.roundRect(s * 135 - 11, -205, 22, 100, 8); shape(c, '#7A4A22', 8); }
  c.beginPath(); c.roundRect(-165, -122, 330, 28, 10); shape(c, '#F0AE66', 8); c.restore();
}
function balloon(c, x, y, r, t, limp = 0) {
  c.save(); c.translate(x, y);
  if (limp) { c.beginPath(); c.moveTo(-r * 1.3, 10); c.quadraticCurveTo(-r * 0.7, -r * 0.7, 0, -r * 0.35); c.quadraticCurveTo(r * 0.8, -r * 0.8, r * 1.4, 12); c.quadraticCurveTo(0, 30, -r * 1.3, 10); shape(c, '#FF5A4F', 8); c.strokeStyle = 'rgba(120,20,20,0.35)'; c.lineWidth = 5; c.beginPath(); c.moveTo(-r * 0.3, -10); c.lineTo(r * 0.2, 6); c.stroke(); c.restore(); return; }
  c.beginPath(); c.moveTo(-9, r * 0.98); c.lineTo(-22, r * 1.1); c.lineTo(22, r * 1.1); c.lineTo(9, r * 0.98); c.closePath(); shape(c, '#D63B33', 6);
  c.beginPath(); c.ellipse(0, 0, r * 0.9, r, 0, 0, 7); c.fillStyle = gradient(c, -r * 0.5, -r * 0.6, r * 0.7, r, '#FF8A7D', '#FF4B3E', '#D63B33'); c.fill(); c.lineWidth = 10; c.strokeStyle = INK; c.stroke();
  c.save(); c.globalAlpha = 0.5; c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.45, r * 0.13, r * 0.26, 0.5, 0, 7); c.fill(); c.restore(); c.restore();
}
function string(c, a, b, sag = 40) { c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo((a.x + b.x) / 2 + sag * 0.3, (a.y + b.y) / 2 + sag, b.x, b.y); c.stroke(); }

export default async function ({ timing }) {
  const T = timing.duration;
  function world(c, t) {
    sky(c, t); hill(c, t);
    // the bird on the branch flaps off as the bench goes by
    const by = benchY(t), flown = t > 7.55;
    if (!flown) bird(c, TREE_X - 120, 780, t, false); else { const q = t - 7.55; if (q < 3) bird(c, TREE_X - 120 + q * 300, 780 - q * 260 + Math.sin(q * 5) * 30, t, true); }
    const i = inch(t), bx = benchX(t), yb = by - bounce(t);
    bench(c, bx, yb, benchRot(t));
    // Inch's tape to the bench leg, from his tail while he ties it
    let tape = 0, tapeDir = 0;
    if (t > 3.5 && t < 7.6) {
      const tail = { x: i.x + 69, y: i.y - 105 }, leg = { x: bx - 135, y: yb - 20 }, d = Math.hypot(leg.x - tail.x, leg.y - tail.y);
      tape = d * kf(t, [[3.5, 0], [4.5, 1, 'out'], [6.9, 1], [7.3, 0, 'in']]); tapeDir = Math.atan2(leg.y - tail.y, leg.x - tail.x);
      if (t > 4.45 && t < 7.4) { c.save(); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(leg.x, leg.y, 20, 0, 7); c.stroke(); c.strokeStyle = '#FFD23F'; c.lineWidth = 3; c.stroke(); c.restore(); }
    }
    // the balloon is tied to Inch's hand, and goes wild when its air lets out
    const h = handOf(i), r = radius(t), th = theta(t);
    const ball = { x: h.x + Math.sin(th) * (330 + r) + (t < 11.4 ? Math.sin(t * 1.9) * 14 : 0), y: h.y - Math.cos(th) * (330 + r) };
    if (t < 16.3) { const knot = { x: ball.x, y: ball.y + r * 1.1 }; string(c, knot, h, t < 11.4 ? 10 : 60); balloon(c, ball.x, ball.y, r, t); }
    else if (t < 19.3) { // the empty balloon floats down into the grass and lies there
      const u = inv(16.3, 17.6, t), bx2 = lerp(ball.x, 400, ease.inOut(u)) + Math.sin(u * 8) * 40 * (1 - u), by2 = lerp(ball.y, G - 16, ease.in(u));
      if (t < 17.6) balloon(c, bx2, by2, lerp(r, 50, u), t, u > 0.8 ? 1 : 0); else { const gone = smooth(19.0, 19.4, t); balloon(c, 400 + gone * 900, G - 16 - gone * 900 - Math.sin(gone * 9) * 30, 50, t, 1); }
    }
    if (t >= 16.3 || t < 0) { /* nothing */ }
    // Inch (the tape goes behind him)
    const shown = t < 16.3 || true;
    const newBall = t > 19.2 ? (() => { const u = ease.out(inv(19.2, 20.85, t)); return { x: 541 + 151 + 0, y: lerp(-520, 1071 - 330 - 290, u) }; })() : null;
    if (newBall) { const kn = { x: newBall.x, y: newBall.y + 290 * 1.1 }, hand = handOf(i), grab = smooth(20.4, 20.85, t); string(c, kn, { x: lerp(kn.x, hand.x, grab), y: lerp(kn.y + 330, hand.y, grab) }, 20); balloon(c, newBall.x, newBall.y, 290, t); }
    drawInch(c, { x: i.x, y: i.y, size: 300, t, mood: i.mood, arms: i.arms, look: i.look, blink: blink(t), squash: i.squash, lean: i.lean, tape, tapeDir, shadow: i.y > G - 160 });
    // puffs of dust when the bench lands
    if (t > 16.2 && t < 17) { const q = t - 16.2; for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; c.fillStyle = `rgba(255,255,255,${0.7 * (1 - q / 0.8)})`; c.beginPath(); c.arc(BENCH_X + Math.cos(a) * (150 + q * 200) , G + Math.abs(Math.sin(a)) * -30 * q, 20 + q * 20, 0, 7); c.fill(); } }
  }
  // the camera, as one continuous thing
  function camera(t) {
    const by = benchY(t), bx = benchX(t);
    if (t < 3.2) return [kf(t, [[0, 1.15], [3.2, 1.2]]), 540, kf(t, [[0, 760], [3.2, 800]])];
    if (t < 6.6) return [kf(t, [[3.2, 0.78], [6.6, 0.86]]), 560, kf(t, [[3.2, 1010], [6.6, 1000]])];
    if (t < 10) return [kf(t, [[6.6, 1.3], [10, 1.05]]), lerp(640, 800, smooth(6.6, 9, t)), by - 200 + kf(t, [[6.6, 0], [10, -150]])];
    if (t < 14) return [kf(t, [[10, 1.3], [14, 0.9]]), lerp(540, bx, 0.5), by - 120];
    if (t < 17.6) return [kf(t, [[14, 0.82], [17.6, 0.66]]), lerp(540, 720, smooth(14, 17.6, t)), Math.min(by - 150, 1000) + smooth(16, 17.6, t) * -330];
    return [kf(t, [[17.6, 2.2], [19.0, 2.0], [20.2, 1.6], [21, 1.15]]), kf(t, [[17.6, 470], [19, 560], [21, 540]]), kf(t, [[17.6, 1200], [19.0, 1110], [20.2, 950], [21, 760]])];
  }
  const { draw, shots } = film(T, [
    { t: 0, size: 'close', cam: [[1, 540, 900]], draw: (c, t) => { const [z, x, y] = camera(t); c.save(); c.translate(540, 900); c.scale(z, z); c.translate(-x, -y); world(c, t); c.restore(); } },
    ...[[3.2, 'wide'], [6.6, 'medium'], [10, 'close'], [14, 'wide'], [17.6, 'medium']].map(([t, size]) => ({ t, size, into: 'cut', cam: [[1, 540, 900]], draw: (c, tt) => { const [z, x, y] = camera(tt); c.save(); c.translate(540, 900); c.scale(z, z); c.translate(-x, -y); world(c, tt); c.restore(); } })),
  ]);
  const at = (t, type, o = {}) => ({ t, type, ...o });
  const cues = [
    at(0.02, 'pop', { pitch: 1.1, gain: 0.6 }), at(1.3, 'whoosh', { d: 0.4, up: true, peak: 0.5, lo: 400, hi: 2600, gain: 0.3 }), at(1.5, 'note', { note: 79, d: 0.3, gain: 0.5 }), at(1.62, 'note', { note: 84, d: 0.4, gain: 0.5 }),
    at(3.6, 'whoosh', { d: 0.9, up: true, peak: 0.4, lo: 300, hi: 2000, gain: 0.25 }), at(4.5, 'pop', { pitch: 0.8, gain: 0.7 }), at(4.55, 'chime', { note: 76, chord: [0, 7], d: 1.0, gain: 0.35 }),
    at(5.1, 'impact', { size: 0.3, gain: 0.35 }), at(5.55, 'tick', { pitch: 0.6, gain: 0.6 }), at(5.85, 'tick', { pitch: 0.5, gain: 0.6 }), at(6.0, 'whoosh', { d: 0.7, up: true, peak: 0.5, lo: 300, hi: 1800, gain: 0.3 }),
    at(6.6, 'pop', { pitch: 1.3, gain: 0.5 }), at(7.4, 'impact', { size: 0.3, gain: 0.3 }), at(7.5, 'note', { note: 76, d: 0.4, gain: 0.5 }), at(7.55, 'whoosh', { d: 0.5, up: true, peak: 0.6, lo: 600, hi: 3000, gain: 0.25 }), at(7.6, 'whoosh', { d: 0.4, up: false, peak: 0.4, lo: 500, hi: 2600, gain: 0.25 }),
    at(8.6, 'chime', { note: 84, chord: [0, 4, 7, 12], d: 1.6, gain: 0.35 }), at(10.6, 'chime', { note: 79, chord: [0, 4, 7], d: 1.6, gain: 0.3 }),
    at(11.4, 'tick', { pitch: 1.4, gain: 0.5 }), at(11.6, 'bubbles', { d: 2.4, n: 22, gain: 0.5 }), at(11.7, 'whoosh', { d: 1.2, up: false, peak: 0.3, lo: 500, hi: 3500, gain: 0.35 }),
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => at(12.2 + k * 0.52, 'whoosh', { d: 0.4, up: k % 2 === 0, peak: 0.5, lo: 500, hi: 2800, gain: 0.25 })),
    ...[0, 1, 2, 3].map((k) => at(13.2 + k * 0.65, 'pop', { pitch: 0.7 + k * 0.1, gain: 0.35 })),
    at(16.25, 'impact', { size: 0.5, gain: 0.5 }), at(16.65, 'impact', { size: 0.25, gain: 0.3 }), at(17.3, 'impact', { size: 0.3, gain: 0.3 }), at(17.4, 'note', { note: 72, d: 0.4, gain: 0.4 }),
    at(18.3, 'note', { note: 67, d: 0.5, gain: 0.5 }), at(18.7, 'note', { note: 64, d: 0.7, gain: 0.5 }), at(19.0, 'whoosh', { d: 0.6, up: true, peak: 0.6, lo: 400, hi: 3200, gain: 0.3 }),
    at(19.4, 'riser', { d: 1.4, note: 60, gain: 0.25 }), at(20.55, 'pop', { pitch: 1.0, gain: 0.6 }), at(20.6, 'chime', { note: 79, chord: [0, 4, 7, 12], d: 1.2, gain: 0.35 }),
  ];
  const sections = [{ t: 0, pad: 0.6, bass: 0.6, arp: 0.5, drums: 0.4 }, { t: 5.3, pad: 0.5, bass: 0.5, arp: 0.3, drums: 0.2 }, { t: 7.5, pad: 0.8, bass: 0.7, arp: 0.7, drums: 0.5 }, { t: 11.4, pad: 0.6, bass: 0.9, arp: 0.9, drums: 0.7 }, { t: 16.3, pad: 0.8, bass: 0.5, arp: 0.5, drums: 0.2 }];
  return { draw, shots, cues, sections, vignette: 0.1, grain: 0.02, captions: false, shutter: () => 1 };
}

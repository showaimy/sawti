// Funny, no words, grainy look: a big lilac egg has the hiccups, and Inch tries to stop them (hold it, tie it, sit on it, surprise it).
// It works, the egg cracks, a tiny chick comes out and hiccups once: and then Inch has the hiccups. The last picture is the first one.
// Nothing here is a fact about eggs: it is a silly cartoon. The music is the channel's own tune, with no melody borrowed.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import { film } from '../../engine/lib/shots.mjs';
import * as L from '../../engine/lib/looks.mjs';
const { W, H, lerp, inv, ease, kf, rng, text, clamp } = K;
const C = L.colours('grainy'), PLUM = '#3B2350', SH = '#7E2F63', LILD = '#8C6FB8';
const blink = (t, a = 0) => { const p = (t + a) % 2.7; return p > 2.55 ? Math.sin(((p - 2.55) / 0.15) * Math.PI) : 0; };
const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };
const wash = (c, x, y, w, h, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, h); };

// ---------- the hiccups: every one is a hop with a squash before it and a squash after it ----------
const HIC = [0.55, 1.55, 2.55, 3.7, 4.6, 5.5, 7.9, 10.8, 11.75, 12.6, 13.75];
function hop(t, list, dur = 0.5) {
  let y = 0, sq = 1, at = -1;
  for (const h of list) {
    if (t >= h - 0.14 && t < h) sq = 1 - 0.16 * ease.out((t - h + 0.14) / 0.14), at = h;
    else if (t >= h && t < h + dur) { const q = (t - h) / dur; y = 4 * q * (1 - q); sq = 1 + 0.07 * Math.sin(q * Math.PI); at = h; }
    else if (t >= h + dur && t < h + dur + 0.25) { sq = 1 - 0.15 * Math.exp(-(t - h - dur) * 14) * Math.cos((t - h - dur) * 26); }
  }
  return { y, sq, at };
}
const hicBubble = (c, x, y, t, t0, s = 1) => { // "HIC!" pops up and goes
  const q = t - t0; if (q < 0 || q > 0.7) return;
  const k = ease.outBack(inv(0, 0.18, q)) * (1 - ease.in(inv(0.5, 0.7, q)));
  c.save(); c.translate(x, y - q * 40); c.scale(k * s, k * s); c.rotate(-0.08);
  L.ball(c, null, 0, 0, 92, C.yolk, { shade: SH, dark: 0.4 }); text(c, 'HIC!', 0, 20, { font: 'A900', size: 64, fill: C.bottle, track: -1 }); c.restore();
};

// ---------- drawing ----------
const eggPath = (w, h) => (d) => { d.moveTo(0, -h); d.bezierCurveTo(w * 0.36, -h, w * 0.56, -h * 0.58, w * 0.5, -h * 0.3); d.bezierCurveTo(w * 0.47, -h * 0.07, w * 0.26, 0, 0, 0); d.bezierCurveTo(-w * 0.26, 0, -w * 0.47, -h * 0.07, -w * 0.5, -h * 0.3); d.bezierCurveTo(-w * 0.56, -h * 0.58, -w * 0.36, -h, 0, -h); d.closePath(); };
const CUT = 0.52; // the egg splits this far up
const zig = (w, h, k = 1) => { const y = -h * CUT, pts = [[-w, y]]; for (let i = 0; i <= 8; i++) pts.push([-w * 0.56 + (w * 1.12 * i) / 8, y + (i % 2 ? -1 : 1) * h * 0.035]); pts.push([w, y]); return pts; };
function face(c, w, h, { mood = 'happy', look = 0, t = 0 } = {}) {
  const ey = -h * 0.74, ex = w * 0.14, o = 1 - blink(t, 1);
  for (const s of [-1, 1]) { if (mood === 'wow') { oval(c, s * ex, ey, w * 0.055, w * 0.075, PLUM); oval(c, s * ex - 4, ey - 6, 5, 6, '#FFF3D8'); } else { oval(c, s * ex + look * 5, ey, w * 0.04, w * 0.05 * o + 1.5, PLUM); oval(c, s * ex + look * 5 - 3, ey - 5, 4, 5 * o, '#FFF3D8'); } oval(c, s * ex * 1.9, ey + h * 0.05, w * 0.06, w * 0.038, 'rgba(242,112,94,0.7)'); }
  c.strokeStyle = PLUM; c.lineWidth = w * 0.02; c.lineCap = 'round'; c.beginPath();
  if (mood === 'wow') c.ellipse(0, ey + h * 0.09, w * 0.04, w * 0.055, 0, 0, 7); else if (mood === 'hic') { c.ellipse(0, ey + h * 0.085, w * 0.05, w * 0.04, 0, 0, 7); } else c.arc(0, ey + h * 0.03, w * 0.07, 0.3, 2.85);
  c.stroke();
}
/** part: 'all' | 'top' | 'bottom'. The egg stands on y = 0 at x = 0. */
function egg(c, x, y, w, h, { sq = 1, rot = 0, part = 'all', mood = 'happy', t = 0, look = 0, crack = 0, open = false } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1 / Math.sqrt(sq), sq);
  const path = eggPath(w, h);
  c.save();
  if (part !== 'all') { c.beginPath(); const z = zig(w, h); if (part === 'top') { c.moveTo(-w, -h * 2); c.lineTo(w, -h * 2); [...z].reverse().forEach(([a, b]) => c.lineTo(a, b)); } else { c.moveTo(-w, h); c.lineTo(w, h); z.forEach(([a, b]) => c.lineTo(a, b)); } c.closePath(); c.clip(); }
  L.ball(c, path, 0, -h * 0.5, h * 0.56, C.lilac, { shade: '#3A1F66', dark: 0.62, light: 0.2 });
  c.save(); c.beginPath(); path(c); c.clip();
  for (const [a, b, r] of [[-0.22, -0.3, 0.07], [0.2, -0.22, 0.05], [0.05, -0.42, 0.045], [-0.05, -0.12, 0.04], [0.26, -0.5, 0.05], [-0.28, -0.52, 0.04]]) L.ball(c, null, a * w * 1.4, b * h, r * h, C.yolk, { shade: SH, dark: 0.3 });
  c.restore();
  if (part !== 'bottom') face(c, w, h, { mood, look, t });
  if (part === 'bottom' && open) { c.save(); c.beginPath(); path(c); c.clip(); const z = zig(w, h); oval(c, 0, -h * CUT, w * 0.44, h * 0.045, '#4A2F6E'); c.restore(); }
  if (crack > 0 && part === 'all') { const z = zig(w, h); c.save(); c.beginPath(); path(c); c.clip(); c.strokeStyle = LILD; c.lineWidth = w * 0.03; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); const n = Math.min(z.length - 1, Math.floor(z.length * crack)); for (let i = 1; i <= n; i++) c[i === 1 ? 'moveTo' : 'lineTo'](...z[i]); if (n >= 2) c.stroke(); c.strokeStyle = '#FFF3D8'; c.lineWidth = w * 0.01; c.stroke(); c.restore(); }
  c.restore(); c.restore();
}
function chick(c, x, y, r, t, { mood = 'happy', up = 0, hic = 0 } = {}) {
  c.save(); c.translate(x, y); c.scale(1 + hic * 0.06, 1 - hic * 0.09);
  L.tube(c, [[-r * 0.2, -r * 1.7], [-r * 0.5, -r * 2.2], [-r * 0.1, -r * 2.2], [r * 0.1, -r * 2.05]], r * 0.2, r * 0.08, C.coral, { shade: SH });
  L.ball(c, null, 0, -r, r, C.yolk, { shade: SH, dark: 0.5, light: 0.3 });
  for (const s of [-1, 1]) L.ball(c, (d) => d.ellipse(s * r * 0.92, -r * 0.8, r * 0.24, r * 0.42, s * 0.5, 0, 7), s * r * 0.92, -r * 0.8, r * 0.4, '#FFD964', { shade: SH, dark: 0.4 });
  const o = 1 - blink(t, 0.5);
  for (const s of [-1, 1]) { oval(c, s * r * 0.36, -r * 1.12, r * 0.09, r * 0.12 * o + 1, PLUM); oval(c, s * r * 0.36 - 2, -r * 1.16, r * 0.03, r * 0.04, '#FFF3D8'); oval(c, s * r * 0.62, -r * 0.82, r * 0.14, r * 0.09, 'rgba(242,112,94,0.7)'); }
  const bk = mood === 'open' ? r * 0.17 : r * 0.09;
  L.ball(c, (d) => { d.moveTo(-r * 0.24, -r * 0.86); d.quadraticCurveTo(0, -r * 0.6 - bk, r * 0.24, -r * 0.86); d.quadraticCurveTo(0, -r * 1.02, -r * 0.24, -r * 0.86); d.closePath(); }, 0, -r * 0.8, r * 0.3, C.coral, { shade: SH, dark: 0.5 });
  c.restore();
}
function tree(c, x, y, s, t, shake = 0, fruit = 1) {
  c.save(); c.translate(x, y);
  L.longShadow(c, 0, 8, 150 * s, 620 * s, SH, 0.5);
  L.tube(c, [[0, 0], [10, -200 * s], [-20, -380 * s], [0, -560 * s]], 120 * s, 70 * s, '#8E5A8C', { shade: '#2A1440' });
  const sw = Math.sin(t * 40) * shake * 14;
  for (const [a, b, r, col] of [[-150, -700, 170, C.moss], [140, -690, 160, C.moss], [0, -820, 200, C.bottle]]) L.ball(c, null, a * s + sw, b * s, r * s, col, { shade: '#06180E', dark: 0.7, light: 0.14 });
  if (fruit) for (const [a, b] of [[-120, -650], [90, -780], [160, -640], [-40, -860]]) L.ball(c, null, a * s + sw, b * s, 42 * s, C.yolk, { shade: SH, dark: 0.35 });
  c.restore();
}
function bush(c, x, y, s) {
  L.longShadow(c, x, y + 6, 330 * s, 300 * s, SH, 0.5);
  L.ball(c, null, x - 120 * s, y - 130 * s, 160 * s, C.moss, { shade: '#06180E', dark: 0.7 }); L.ball(c, null, x + 110 * s, y - 120 * s, 150 * s, C.bottle, { shade: '#06180E', dark: 0.6, light: 0.18 }); L.ball(c, null, x, y - 190 * s, 190 * s, C.moss, { shade: '#06180E', dark: 0.7 });
  for (const [a, b] of [[-100, -250], [70, -300], [150, -140]]) L.ball(c, null, x + a * s, y + b * s, 22 * s, C.coral, { shade: SH, dark: 0.3 });
}
const cloud = (c, x, y, s) => { for (const [a, b, r] of [[0, 0, 70], [80, 14, 58], [-78, 18, 52], [30, -44, 52]]) L.ball(c, null, x + a * s, y + b * s, r * s, '#F3E8FF', { shade: '#7A5FB0', dark: 0.35, light: 0.05 }); };

const sprites = {
  meadow: L.sprite(W, H, (c) => { // two plain colours, one moss hill, a sun
    wash(c, 0, 0, W, 1010, '#3F6FC4', '#86AAE0'); wash(c, 0, 1000, W, 920, '#F79A86', '#E8705F');
    L.ball(c, null, 880, 330, 120, C.yolk, { shade: '#C23B3B', dark: 0.25, light: 0.3 }); cloud(c, 260, 330, 1.3); cloud(c, 720, 560, 0.8);
    L.ball(c, (d) => d.ellipse(110, 1010, 420, 290, 0, Math.PI, 0), 90, 990, 420, C.moss, { shade: C.bottle, dark: 0.85 }); L.longShadow(c, 330, 1015, 330, 340, SH, 0.45);
    for (const [x, y, r, col] of [[120, 1560, 70, C.sky], [930, 1500, 56, C.lilac], [520, 1730, 96, C.yolk], [930, 1780, 60, C.moss]]) { L.longShadow(c, x, y + r * 0.8, r * 1.5, r * 2.6, SH, 0.5); L.ball(c, null, x, y, r, col, { shade: '#3A1F66', dark: 0.6 }); }
  }),
  field: L.sprite(W * 2, H, (c) => { // a strip that repeats every 1080 px, for the ride
    wash(c, 0, 0, W * 2, 1060, '#3F6FC4', '#86AAE0'); wash(c, 0, 1050, W * 2, 870, '#8AC04F', '#4E8A30');
    for (const o of [0, W]) { cloud(c, o + 240, 380, 1.1); cloud(c, o + 780, 560, 0.7); L.ball(c, (d) => d.ellipse(o + 330, 1060, 380, 250, 0, Math.PI, 0), o + 300, 1040, 380, C.lilac, { shade: C.bottle, dark: 0.85 }); L.ball(c, (d) => d.ellipse(o + 820, 1060, 250, 160, 0, Math.PI, 0), o + 800, 1045, 250, '#D6C3F0', { shade: C.bottle, dark: 0.7 });
      for (const [x, y, r, col] of [[o + 140, 1600, 64, C.sky], [o + 700, 1540, 50, C.yolk], [o + 460, 1780, 80, C.lilac], [o + 960, 1720, 58, C.moss]]) { L.longShadow(c, x, y + r * 0.8, r * 1.5, r * 2.6, SH, 0.5); L.ball(c, null, x, y, r, col, { shade: '#3A1F66', dark: 0.6 }); } }
  }),
  plain: L.sprite(W, H, (c) => { wash(c, 0, 0, W, 1000, '#3F6FC4', '#7FA4DE'); wash(c, 0, 990, W, 930, '#F79A86', '#E8705F'); cloud(c, 800, 330, 1.4); cloud(c, 200, 560, 0.8);
    for (const [x, y, r, col] of [[960, 1540, 90, C.lilac], [110, 1700, 60, C.yolk]]) { L.longShadow(c, x, y + r * 0.8, r * 1.5, r * 2.6, SH, 0.5); L.ball(c, null, x, y, r, col, { shade: '#3A1F66', dark: 0.6 }); } }),
};

const stage = (sky, ground, { hill = null, sun = C.yolk, balls = [] } = {}) => L.sprite(W, H, (c) => {
  wash(c, 0, 0, W, 1000, ...sky); wash(c, 0, 990, W, 930, ...ground);
  if (sun) L.ball(c, null, 200, 300, 100, sun, { shade: '#C23B3B', dark: 0.25, light: 0.3 });
  cloud(c, 790, 400, 1.2); cloud(c, 260, 620, 0.7);
  if (hill) for (const [x, r, col] of hill) L.ball(c, (d) => d.ellipse(x, 1000, r, r * 0.6, 0, Math.PI, 0), x, 985, r, col, { shade: C.bottle, dark: 0.8 });
  for (const [x, y, r, col] of balls) { L.longShadow(c, x, y + r * 0.8, r * 1.5, r * 2.6, SH, 0.5); L.ball(c, null, x, y, r, col, { shade: '#3A1F66', dark: 0.6 }); }
});
sprites.dusk = stage(['#E9816E', '#FBCFAE'], ['#6FA046', '#3F7A2C'], { sun: '#FFE9A0', balls: [[900, 1600, 80, C.yolk], [150, 1720, 60, C.lilac]] });
sprites.lilac = stage(['#8F6FC4', '#CDB8EC'], ['#EFBE58', '#D99A34'], { sun: null, balls: [[140, 1560, 70, C.coral], [960, 1700, 90, C.sky]] });
sprites.pale = stage(['#F4B82E', '#FBE08A'], ['#F58F7C', '#E2705E'], { sun: C.coral, hill: [[900, 360, '#7FB24E']], balls: [[120, 1700, 80, C.lilac], [900, 1560, 60, C.sky]] });
sprites.grass = stage(['#2F5CB0', '#6F98D8'], ['#8AC04F', '#4E8A30'], { sun: '#FFF3B8', hill: [[160, 400, C.bottle], [980, 300, '#3F7A2C']], balls: [[500, 1740, 90, C.coral], [980, 1620, 60, C.lilac]] });

export default async function ({ timing }) {
  const T = timing.duration, GY = 1300;
  const inch = (c, t, o) => drawInch(c, { t, size: 300, blink: blink(t), mood: 'happy', ...o });

  // 1 (0 to 3.2): the egg hiccups beside Inch
  const s1 = (c, t) => {
    c.drawImage(sprites.meadow, 0, 0); const e = hop(t, HIC), x = 690, ex = 270;
    L.longShadow(c, x, GY + 6, 380 - e.y * 30, 330, SH, 0.6 - e.y * 0.3);
    egg(c, x, GY - e.y * 140, 400, 540, { sq: e.sq, t, mood: 'hic', rot: 0.03 * Math.sin(t * 9) * e.y });
    inch(c, t, { x: 270, y: GY, mood: t < 1.0 ? 'amazed' : 'puzzled', look: [0.8, -0.3], arms: t < 1.3 ? 'up' : 'hips', squash: 1 - 0.05 * Math.exp(-(((t - 0.05) * 7) ** 2)) });
    for (const h of HIC.slice(0, 3)) hicBubble(c, x + 120, 560, t, h + 0.08);
    if (t < 0.6) for (let k = 0; k < 6; k++) oval(c, ex - 60 + k * 60, 1100 - (t + k * 0.1) * 150, 14, 14, C.yolk); // a few stars around Inch as it starts
  };

  // 2 (3.2 to 6.4): Inch hugs the egg and gets taken for a ride
  const s2 = (c, t) => {
    const hs = hop(t, HIC, 0.62), gx = t < 3.2 ? 0 : (t - 3.2) * 330 + HIC.filter((h) => h + 0.5 < t && h > 3).length * 60;
    c.drawImage(sprites.field, -((gx * 0.45) % W), 0);
    const g = 1290, e = 0.82;
    // ground marks that slide past
    for (let i = 0; i < 9; i++) { const x = ((i * 260 - gx) % 2340 + 2340) % 2340 - 400; L.ball(c, null, x, g + 120 + (i % 3) * 110, 30 + (i % 2) * 14, i % 2 ? C.moss : C.lilac, { shade: '#3A1F66', dark: 0.6 }); }
    L.longShadow(c, 540, g + 8, 260 - hs.y * 30, 230, SH, 0.6 - hs.y * 0.3);
    const ey = g - hs.y * 230; egg(c, 540, ey, 400 * e, 540 * e, { sq: hs.sq, rot: 0.05 * Math.sin(t * 7), t, mood: 'hic' });
    inch(c, t, { x: 540 + 6 * Math.sin(t * 9), y: ey - 540 * e * hs.sq + 20, size: 300 * e, mood: 'amazed', arms: 'hug', look: [0, 0.4], squash: 1 + (hs.sq - 1) * -1, shadow: false, lean: 0.08 * Math.sin(t * 6) });
    for (const h of [3.7, 4.6, 5.5]) hicBubble(c, 800, 420, t, h + 0.08, 0.9);
  };

  // 3 (6.4 to 10): a tape leash to the egg; Inch holds the tree; the leash snaps
  const s3 = (c, t) => {
    c.drawImage(sprites.dusk, 0, 0); const sn = inv(8.5, 8.6, t);
    // the egg: waits, leaps on the hiccup at 7.9 (the tape stretches), then the tape pulls it back into the tree
    const len = kf(t, [[6.4, 0], [7.4, 470, 'out'], [7.9, 470], [8.35, 690, 'out'], [8.5, 30, 'in'], [9.0, 30], [9.6, 470, 'inOut'], [10, 470]]);
    const tail = { x: 430 + 69, y: GY - 105 };
    tree(c, 215, GY, 0.85, t, t > 8.5 && t < 9.2 ? 1 - inv(8.5, 9.2, t) : 0, t < 8.7 ? 1 : t < 9.0 ? 1 : 1);
    const ex = tail.x + len + 150, air = t > 7.9 && t < 8.5 ? Math.sin(inv(7.9, 8.5, t) * Math.PI * 0.5) * 240 : t >= 8.5 && t < 9.4 ? Math.abs(Math.sin((t - 8.5) * 5)) * 90 * (1 - inv(8.5, 9.4, t)) : 0;
    const e = hop(t, [7.9], 0.2), ss = t > 8.5 && t < 8.7 ? 0.8 : t < 7.9 ? e.sq : 1;
    L.longShadow(c, ex, GY + 6, 300, 280, SH, 0.55 - Math.min(0.3, air / 600));
    if (len > 5) { c.save(); c.strokeStyle = '#D98A2A'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(tail.x, tail.y); c.lineTo(ex - 100, GY - 105 - air); c.stroke(); c.restore(); }
    egg(c, ex + (t > 8.5 && t < 8.7 ? -20 : 0), GY - air, 400 * 0.78, 540 * 0.78, { sq: ss, t, mood: t > 8.5 && t < 9.3 ? 'wow' : 'hic', rot: t > 8.5 && t < 9.6 ? 0.2 * Math.sin((t - 8.5) * 8) : 0 });
    inch(c, t, { x: 430, y: GY, size: 300, mood: t < 7.85 ? 'proud' : t < 8.5 ? 'scared' : 'amazed', arms: 'hug', look: [1, 0], lean: t > 7.9 && t < 8.5 ? 0.28 * ease.out(inv(7.9, 8.2, t)) : 0, tape: 0 });
    // the leash, with Inch at its root
    if (len > 5) { const a = Math.atan2(GY - 105 - air - tail.y, ex - 100 - tail.x); /* drawn above; the short tail stub sits under Inch */ }
    // fruit falling on Inch's head
    if (t > 8.6) for (const [a, d, k] of [[300, 0.0, 0], [360, 0.18, 1], [250, 0.3, 2]]) { const q = t - 8.6 - d; if (q > 0) { const y = Math.min(GY - 42, 380 + 1500 * q * q) - (q > 0.55 ? Math.abs(Math.sin((q - 0.55) * 7)) * 120 * Math.exp(-(q - 0.55) * 2) : 0); L.ball(c, null, a, y, 42, C.yolk, { shade: SH, dark: 0.35 }); } }
    hicBubble(c, 760, 640, t, 7.95, 1);
    if (t > 8.5 && t < 9.2) text(c, 'BONK!', 330, 420, { font: 'A900', size: 70, fill: C.bottle, alpha: 1 - inv(8.9, 9.2, t) });
  };

  // 4 (10 to 13): Inch sits on the egg and is shot up by every hiccup
  const s4 = (c, t) => {
    c.drawImage(sprites.lilac, 0, 0); const z = 1.15, g = 1400, e = hop(t, [10.8, 11.75, 12.6], 0.5), eh = 540 * z;
    L.longShadow(c, 540, g + 8, 430 - e.y * 40, 330, SH, 0.6 - e.y * 0.3);
    const ey = g - e.y * 120; egg(c, 540, ey, 400 * z, eh, { sq: e.sq, t, mood: 'hic' });
    // Inch: sits on the top, and flies higher than the egg after each hiccup
    let fly = 0; for (const h of [10.8, 11.75, 12.6]) if (t >= h && t < h + 0.7) fly = Math.max(fly, Math.sin(((t - h) / 0.7) * Math.PI) * 190);
    const top = ey - eh * e.sq + 24;
    inch(c, t, { x: 540, y: top - fly, size: 300, mood: fly > 20 ? 'amazed' : 'puzzled', arms: fly > 20 ? 'up' : 'hips', look: [0, 0.6], squash: fly > 20 ? 1.12 : 1 - 0.1 * (1 - e.sq) * 3, shadow: false });
    for (const h of [10.8, 11.75, 12.6]) hicBubble(c, 800, 570, t, h + 0.1, 0.95);
  };

  // 5 (13 to 16.2): Inch hides behind a bush and jumps out: BOO!
  const s5 = (c, t) => {
    c.drawImage(sprites.grass, 0, 0); const g = 1250, sc = 0.7, boo = 14.95;
    const e = hop(t, [13.75], 0.5), frozen = t >= boo, wobble = t >= boo + 0.25;
    const ey = frozen ? g - 150 * Math.exp(-(t - boo) * 3) * (t < boo + 0.3 ? 1 : 0) : g - e.y * 120;
    L.longShadow(c, 720, g + 6, 300, 270, SH, 0.55);
    egg(c, 720, frozen ? Math.min(g, g - 160 * (1 - ease.in(inv(boo, boo + 0.35, t)))) : ey, 400 * sc, 540 * sc, { sq: frozen ? 1 : e.sq, t, mood: frozen ? 'wow' : 'hic', crack: inv(boo + 0.35, boo + 1.0, t), rot: wobble ? 0.07 * Math.sin((t - boo) * 30) * (1 - inv(boo + 0.3, boo + 1.3, t)) : 0 });
    // Inch: peeks over the bush (two eyes and a hat of tape), then leaps out
    const out = ease.outBack(inv(boo - 0.15, boo + 0.2, t)), ix = lerp(220, 430, out), iy = lerp(g + 90, g, out) - (t > boo ? Math.abs(Math.sin((t - boo) * 6)) * 40 * Math.exp(-(t - boo) * 2) : 0);
    inch(c, t, { x: ix, y: iy, size: 210, mood: t < boo - 0.2 ? 'proud' : 'happy', arms: t < boo - 0.2 ? 'hips' : 'up', look: [1, 0], shadow: t > boo });
    bush(c, 230, g + 20, 1.05);
    if (t >= boo - 0.05 && t < boo + 1.2) { const k = ease.outBack(inv(boo, boo + 0.2, t)) * (1 - inv(boo + 0.9, boo + 1.2, t)); c.save(); c.translate(400, 780); c.scale(k, k); L.ball(c, null, 0, 0, 120, C.yolk, { shade: SH, dark: 0.4 }); text(c, 'BOO!', 0, 24, { font: 'A900', size: 84, fill: C.bottle, track: -1 }); c.restore(); }
    // shell bits
    if (t > boo + 0.95) for (let i = 0; i < 6; i++) { const q = t - boo - 0.95; L.ball(c, null, 720 + (i - 2.5) * 40 * (1 + q * 2), g - 330 - q * 160 * (1 - q) * 1.5 + q * q * 200 * (i % 2), 10, C.lilac, { shade: '#3A1F66', dark: 0.5 }); }
  };

  // 6 (16.2 to 19.2): the egg pops open, a tiny chick, and the big shell lands on Inch like a hat
  const s6 = (c, t) => {
    c.drawImage(sprites.pale, 0, 0); const z = 1.15, g = 1400, cx = 660, ew = 400 * z, eh = 540 * z, t0 = 16.5;
    const ch = hop(t, [17.95], 0.35), capQ = t - t0;
    L.longShadow(c, cx, g + 8, 430, 320, SH, 0.6);
    egg(c, cx, g, ew, eh, { part: 'bottom', open: true, t });
    // the chick rises out of the egg cup
    const rise = ease.outBack(inv(16.7, 17.3, t)); if (t > 16.55) { c.save(); c.beginPath(); c.rect(0, 0, W, g - eh * CUT + 6 + 200); c.clip(); chick(c, cx, g - eh * CUT + 40 + (1 - rise) * 190 - ch.y * 70, 100, t, { mood: t > 17.3 ? 'open' : 'happy', hic: t > 17.95 && t < 18.3 ? 1 : 0 }); c.restore(); }
    // the cap flies up and lands on Inch's head
    const ix = 190, isz = 330, headTop = g - isz * 0.98;
    let cx2, cy2, rot;
    if (capQ < 0) { cx2 = cx; cy2 = g; rot = 0; } else if (capQ < 0.5) { const q = capQ / 0.5; cx2 = lerp(cx, 400, q); cy2 = g - 4 * 520 * q * (1 - q) * 0.6 - q * 420; rot = -q * 3; } else if (capQ < 1.0) { const q = (capQ - 0.5) / 0.5; cx2 = lerp(400, ix + 10, ease.inOut(q)); cy2 = lerp(g - 420, headTop + 70, ease.in(q)); rot = lerp(-3, -6.28 + 0.14, q); } else { cx2 = ix + 10; cy2 = headTop + 70 - (t > 18.4 && t < 18.8 ? Math.sin(((t - 18.4) / 0.4) * Math.PI) * 50 : 0); rot = 0.14; }
    const sh = capQ > 1 ? 0 : 0; c.save(); c.translate(cx2, cy2); c.rotate(rot); egg(c, 0, eh * 0.66 * CUT, ew * 0.66, eh * 0.66, { part: 'top', t, mood: capQ > 1 ? 'wow' : 'happy' }); c.restore();
    const landed = capQ > 1; inch(c, t, { x: ix, y: g, size: isz, mood: capQ < 0.6 ? 'amazed' : 'happy', arms: capQ < 0.6 ? 'up' : 'hug', look: [0.9, -0.2], squash: landed ? 1 - 0.1 * Math.exp(-(capQ - 1) * 10) * Math.cos((capQ - 1) * 26) : 1 });
    if (capQ > -0.05 && capQ < 0.6) for (let i = 0; i < 8; i++) { const q = capQ + 0.05, a = i * 0.8; L.ball(c, null, cx + Math.cos(a) * q * 520, g - eh * CUT - Math.abs(Math.sin(a * 2)) * q * 300 + q * q * 300, 9 + (i % 3) * 3, i % 2 ? C.lilac : C.yolk, { shade: '#3A1F66', dark: 0.5 }); }
    hicBubble(c, cx + 140, g - eh * CUT - 300, t, 18.0, 0.7);
    if (t > 17.35 && t < 17.9) { const k = ease.outBack(inv(17.35, 17.5, t)) * (1 - inv(17.7, 17.9, t)); c.save(); c.translate(cx - 150, g - eh * CUT - 290); c.scale(k, k); text(c, 'peep!', 0, 0, { font: 'A900', size: 70, fill: C.bottle }); c.restore(); }
  };

  // 7 (19.2 to 21): the same picture as the first, with a small egg cup: now Inch has the hiccups, and the cap jumps
  const s7 = (c, t) => {
    c.drawImage(sprites.meadow, 0, 0); const x = 690, q = t - 19.2;
    const hi = [19.75, 20.5], ih = hop(t, hi, 0.5), ch = hop(t, [20.5], 0.4);
    L.longShadow(c, x, GY + 6, 330, 300, SH, 0.6);
    egg(c, x, GY, 400, 540, { part: 'bottom', open: true, t });
    c.save(); c.beginPath(); c.rect(0, 0, W, GY - 540 * CUT + 6 + 200); c.clip(); chick(c, x, GY - 540 * CUT + 40 - ch.y * 60, 100, t, { mood: 'open', hic: t > 20.5 && t < 20.8 ? 1 : 0 }); c.restore();
    const iy = GY - ih.y * 150, capLift = Math.max(0, ih.y) * 170 + (t > 19.75 && t < 20.3 ? 40 : 0);
    inch(c, t, { x: 270, y: iy, mood: 'amazed', arms: ih.y > 0.05 ? 'up' : 'hug', look: [0.7, -0.1], squash: ih.sq, shadow: true });
    c.save(); c.translate(280, iy - 300 * 0.98 + 70 - capLift * (ih.y > 0 ? 1 : 0.4)); c.rotate(0.14 + (ih.y > 0 ? 0.25 * Math.sin(q * 20) : 0)); egg(c, 0, 540 * 0.66 * CUT, 400 * 0.66, 540 * 0.66, { part: 'top', t, mood: 'wow' }); c.restore();
    for (const h of hi) hicBubble(c, h < 20 ? 290 : 290, 520, t, h + 0.08, 0.95);
  };

  const cam = (z) => [[1, 540, 900], [z, 540, 900]];
  const { draw, shots } = film(T, [
    { t: 0, size: 'medium', cam: cam(1.05), draw: s1 },
    { t: 3.2, size: 'wide', cam: cam(1.04), draw: s2 },
    { t: 6.4, size: 'medium', cam: cam(1.04), draw: s3 },
    { t: 10, size: 'close', cam: cam(1.04), draw: s4 },
    { t: 13, size: 'wide', cam: cam(1.05), draw: s5 },
    { t: 16.2, size: 'close', cam: cam(1.04), draw: s6 },
    { t: 19.2, size: 'medium', cam: cam(1.03), draw: s7 },
  ]);
  const at = (t, type, o = {}) => ({ t, type, ...o });
  const hics = [...HIC.slice(0, 7), 10.8, 11.75, 12.6, 13.75, 18.0, 19.75, 20.5];
  const cues = [
    ...hics.map((h) => at(h, 'pop', { pitch: 1.5, gain: 0.55 })), ...hics.map((h) => at(h + 0.04, 'note', { note: 84, d: 0.16, gain: 0.3 })),
    at(3.22, 'whoosh', { d: 0.4, up: true, peak: 0.4, lo: 400, hi: 2400, gain: 0.25 }),
    at(6.9, 'whoosh', { d: 0.6, up: true, peak: 0.5, lo: 300, hi: 1800, gain: 0.25 }), at(7.5, 'tick', { pitch: 1, gain: 0.5 }), at(8.2, 'riser', { d: 0.3, note: 60, gain: 0.3 }), at(8.5, 'impact', { size: 0.5, gain: 0.5 }), at(8.55, 'whoosh', { d: 0.3, up: false, peak: 0.6, lo: 500, hi: 3000, gain: 0.35 }),
    at(8.7, 'note', { note: 60, d: 0.3, gain: 0.4 }), at(9.0, 'pop', { pitch: 0.8, gain: 0.4 }), at(9.2, 'pop', { pitch: 0.9, gain: 0.35 }), at(9.4, 'pop', { pitch: 1.0, gain: 0.3 }),
    at(10.05, 'pop', { pitch: 0.6, gain: 0.5 }), ...[10.85, 11.8, 12.65].map((h) => at(h, 'whoosh', { d: 0.5, up: true, peak: 0.5, lo: 400, hi: 2800, gain: 0.25 })),
    at(14.8, 'riser', { d: 0.3, note: 55, gain: 0.25 }), at(14.95, 'stamp', { gain: 0.4 }), at(14.97, 'chime', { note: 79, chord: [0, 4, 7, 12], d: 1.0, gain: 0.4 }), at(15.4, 'tick', { pitch: 1.3, gain: 0.5 }), at(15.6, 'tick', { pitch: 1.5, gain: 0.5 }), at(15.8, 'tick', { pitch: 1.7, gain: 0.5 }),
    at(16.5, 'impact', { size: 0.3, gain: 0.5 }), at(16.52, 'whoosh', { d: 0.5, up: true, peak: 0.4, lo: 600, hi: 3200, gain: 0.3 }), at(16.6, 'chime', { note: 84, chord: [0, 7, 12], d: 1.4, gain: 0.35 }),
    at(17.4, 'note', { note: 88, d: 0.25, gain: 0.5 }), at(17.5, 'note', { note: 91, d: 0.3, gain: 0.5 }), at(17.5, 'whoosh', { d: 0.4, up: false, peak: 0.5, lo: 500, hi: 2800, gain: 0.25 }), at(17.52, 'pop', { pitch: 0.7, gain: 0.5 }),
    at(19.2, 'pop', { pitch: 1.0, gain: 0.3 }), at(20.15, 'whoosh', { d: 0.4, up: true, peak: 0.4, lo: 500, hi: 2600, gain: 0.2 }),
  ];
  const sections = [{ t: 0, pad: 0.5, bass: 0.6, arp: 0.3, drums: 0.3 }, { t: 3.2, pad: 0.6, bass: 0.7, arp: 0.6, drums: 0.5 }, { t: 6.4, pad: 0.5, bass: 0.6, arp: 0.3, drums: 0.3 }, { t: 10, pad: 0.7, bass: 0.8, arp: 0.7, drums: 0.5 }, { t: 13, pad: 0.4, bass: 0.4, arp: 0.2, drums: 0.1 }, { t: 15, pad: 0.8, bass: 0.9, arp: 0.9, drums: 0.7 }, { t: 19.2, pad: 0.7, bass: 0.6, arp: 0.6, drums: 0.3 }];
  return { draw, shots, cues, sections, vignette: 0.08, grain: 0.02, captions: false, shutter: () => 1 };
}

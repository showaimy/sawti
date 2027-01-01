// How tall is a giraffe? Measured in children, with Inch.
// Sources: adult giraffe about 4.3-5.5 m, drawn 5 m (San Diego Zoo Wildlife Alliance; National Geographic Kids);
// newborn calf about 1.8 m / 6 ft (Giraffe Conservation Foundation; San Diego Zoo); child of 6-7 years about 1.2 m (CDC growth charts);
// grown-up about 1.75 m. Four children = 4.8 m, "about" as tall as the giraffe.
// Inch is drawn larger in the foreground (nearer the camera) in the wide shots, and the giraffe stands further back.
import { Path2D } from '@napi-rs/canvas';
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';

const { W, H, clamp, lerp, inv, smooth, ease, kf, text, rng } = K;
const BROWN = '#8A4B1E', SPOT = '#B8692A', TAN = '#F2B84B', TAN_D = '#D9972E', INK = '#3A2410';

// ---------- scenery ----------
function sky(c, t) {
  const g = c.createLinearGradient(0, 0, 0, 1150);
  g.addColorStop(0, '#79C9FF'); g.addColorStop(0.7, '#BFE8FF'); g.addColorStop(1, '#FFEFC4');
  c.fillStyle = g; c.fillRect(-100, -100, W + 200, 1400);
  K.glow(c, 800, 330, 420, '#FFF3B0', 0.55);
  c.fillStyle = '#FFE36B'; c.beginPath(); c.arc(800, 330, 86, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [cx, cy, s, v] of [[180, 300, 1, 9], [640, 520, 0.8, 6], [900, 760, 0.6, 5]]) {
    const x = ((cx + t * v + 300) % (W + 600)) - 300;
    for (const [dx, dy, r] of [[0, 0, 70], [70, -20, 90], [150, 0, 70], [75, 22, 80]]) { c.beginPath(); c.arc(x + dx * s, cy + dy * s, r * s, 0, 7); c.fill(); }
  }
}
function hills(c, horizon, shift) {
  for (const [col, amp, off, f] of [['#F3CB7A', 90, 0, 0.0045], ['#E6B455', 60, 120, 0.007]]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(-100, 1500);
    for (let x = -100; x <= W + 100; x += 20) c.lineTo(x, horizon - off * 0.25 - amp * (0.5 + 0.5 * Math.sin((x + shift * (off ? 1 : 0.5)) * f + off)));
    c.lineTo(W + 100, 1500); c.fill();
  }
}
function acacia(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#7A4A26'; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-6, -120); c.lineTo(-40, -170); c.lineTo(-30, -176); c.lineTo(0, -140); c.lineTo(34, -180); c.lineTo(42, -172); c.lineTo(8, -118); c.lineTo(12, 0); c.fill();
  c.fillStyle = '#4E9A3C'; c.beginPath(); c.ellipse(0, -190, 120, 34, 0, 0, 7); c.fill();
  c.fillStyle = '#63B04A'; c.beginPath(); c.ellipse(-20, -200, 90, 22, 0, 0, 7); c.fill();
  c.restore();
}
function grass(c, y0, t, sway = 1) {
  const g = c.createLinearGradient(0, y0, 0, H); g.addColorStop(0, '#B9D65A'); g.addColorStop(1, '#7FAE3E');
  c.fillStyle = g; c.fillRect(-100, y0, W + 200, H);
  const r = rng(5);
  c.strokeStyle = '#6E9B35'; c.lineWidth = 5; c.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = y0 + 30 + r() * (H - y0 - 40), h = 20 + (y - y0) * 0.09;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(t * 1.6 + i) * 4 * sway, y - h * 0.6, x + 8 + Math.sin(t * 1.6 + i) * 8 * sway, y - h); c.stroke();
  }
}
function flowers(c, y0, t) {
  const r = rng(21);
  for (let i = 0; i < 14; i++) {
    const x = r() * W, y = y0 + 80 + r() * 420, s = 0.7 + (y - y0) / 600;
    c.fillStyle = ['#FF8FB3', '#FFFFFF', '#FF9E57'][i % 3];
    for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.256) * 8 * s, y + Math.sin(k * 1.256) * 8 * s, 6 * s, 0, 7); c.fill(); }
    c.fillStyle = '#FFE36B'; c.beginPath(); c.arc(x, y, 5 * s, 0, 7); c.fill();
  }
}

// ---------- giraffe: metre space, facing right, feet on y = 0 ----------
const spots = (() => { const r = rng(3), a = []; for (let i = 0; i < 70; i++) a.push({ x: -1.5 + r() * 4.2, y: 0.2 + r() * 5.2, w: 0.17 + r() * 0.15, h: 0.15 + r() * 0.13, a: r() * 3 }); return a; })();
function giraffe(c, x, y, heightM, pxm, { k = 1, hs = 1, t = 0, nod = 0, blink = 0, tone = 1 } = {}) {
  const B = [0.6, 3.05], T1 = [1.7, 4.5], topAt = (kk) => 3.55 + 1.45 * kk;
  const m = heightM / topAt(k), s = pxm * m;
  const T = [B[0] + (T1[0] - B[0]) * k, B[1] + (T1[1] - B[1]) * k];
  c.save(); c.translate(x, y); c.scale(s, -s); c.lineJoin = 'round'; c.lineCap = 'round';
  const sw = Math.sin(t * 1.3) * 0.04;
  const leg = (lx, far) => {
    c.fillStyle = far ? '#D08A26' : TAN; c.beginPath(); c.moveTo(lx - 0.13, 2.4); c.lineTo(lx - 0.085 + sw * far, 0.22); c.lineTo(lx + 0.085 + sw * far, 0.22); c.lineTo(lx + 0.13, 2.4); c.fill();
    c.fillStyle = INK; c.beginPath(); c.roundRect(lx - 0.11 + sw * far, 0, 0.22, 0.24, 0.07); c.fill();
    c.fillStyle = BROWN; c.fillRect(lx - 0.1, 0.5, 0.2, 0.08);
  };
  leg(-0.95, 1); leg(0.95, 1); leg(-0.65, 0); leg(0.68, 0);
  // tail
  c.strokeStyle = TAN_D; c.lineWidth = 0.07; c.beginPath(); c.moveTo(-1.32, 2.7); c.quadraticCurveTo(-1.6 + Math.sin(t * 2) * 0.07, 2.2, -1.5 + Math.sin(t * 2) * 0.12, 1.55); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.ellipse(-1.5 + Math.sin(t * 2) * 0.12, 1.45, 0.08, 0.17, 0.1, 0, 7); c.fill();
  // body + neck as one shape
  const body = new Path2D();
  body.moveTo(-1.38, 2.35); body.bezierCurveTo(-1.55, 2.7, -1.2, 3.0, -0.7, 3.08); body.bezierCurveTo(-0.2, 3.2, 0.2, 3.26, B[0] - 0.3, 3.2);
  body.lineTo(B[0] - 0.3, 3.2);
  body.quadraticCurveTo((B[0] + T[0]) / 2 - 0.25, (B[1] + T[1]) / 2 + 0.1, T[0] - 0.22, T[1] + 0.05);
  body.lineTo(T[0] + 0.2, T[1] - 0.02);
  body.quadraticCurveTo((B[0] + T[0]) / 2 + 0.4, (B[1] + T[1]) / 2 - 0.3, B[0] + 0.5, B[1] - 0.2);
  body.bezierCurveTo(1.2, 2.9, 1.3, 2.5, 1.05, 2.25); body.bezierCurveTo(0.4, 2.05, -0.6, 2.05, -1.1, 2.15); body.closePath();
  c.fillStyle = TAN; c.fill(body);
  c.save(); c.clip(body); c.fillStyle = SPOT;
  for (const p of spots) { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.beginPath(); c.ellipse(0, 0, p.w, p.h, 0, 0, 7); c.fill(); c.restore(); }
  c.restore();
  // belly shade
  c.save(); c.clip(body); c.fillStyle = 'rgba(160,80,0,0.16)'; c.fillRect(-2, 2.0, 5, 0.35); c.restore();
  // mane along the back of the neck
  c.strokeStyle = BROWN; c.lineWidth = 0.09; c.beginPath(); c.moveTo(B[0] - 0.3, 3.2); c.quadraticCurveTo((B[0] + T[0]) / 2 - 0.25, (B[1] + T[1]) / 2 + 0.1, T[0] - 0.22, T[1] + 0.05); c.stroke();
  // head, nodding a little
  c.save(); c.translate(T[0], T[1]); c.scale(hs, hs); c.rotate(-nod);
  c.fillStyle = TAN; c.beginPath(); c.ellipse(0.1, 0.13, 0.27, 0.22, 0.2, 0, 7); c.fill();
  c.beginPath(); c.moveTo(0.1, 0.32); c.bezierCurveTo(0.45, 0.33, 0.66, 0.2, 0.66, 0.06); c.bezierCurveTo(0.66, -0.07, 0.4, -0.12, 0.1, -0.06); c.fill();
  c.fillStyle = '#F7D9A0'; c.beginPath(); c.ellipse(0.55, 0.06, 0.13, 0.1, 0.1, 0, 7); c.fill();
  c.fillStyle = INK; c.beginPath(); c.ellipse(0.63, 0.1, 0.025, 0.02, 0, 0, 7); c.fill();
  c.strokeStyle = INK; c.lineWidth = 0.02; c.beginPath(); c.moveTo(0.58, -0.0); c.quadraticCurveTo(0.44, -0.05, 0.36, 0.01); c.stroke();
  // ear, eye, ossicones
  c.fillStyle = TAN_D; c.beginPath(); c.ellipse(-0.14, 0.27, 0.15, 0.07, 0.6, 0, 7); c.fill();
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(0.26, 0.24, 0.07, 0.07 * (1 - blink * 0.9), 0, 0, 7); c.fill();
  c.fillStyle = INK; c.beginPath(); c.ellipse(0.275, 0.24, 0.045, 0.045 * (1 - blink * 0.9), 0, 0, 7); c.fill();
  c.strokeStyle = TAN_D; c.lineWidth = 0.065; c.beginPath(); c.moveTo(0.0, 0.32); c.lineTo(-0.03, 0.5); c.moveTo(0.14, 0.34); c.lineTo(0.14, 0.5); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(-0.03, 0.52, 0.06, 0, 7); c.arc(0.14, 0.52, 0.06, 0, 7); c.fill();
  c.restore();
  c.restore();
}

// ---------- people ----------
function person(c, x, y, h, { shirt = '#FF7A59', pants = '#3D6FD8', skin = '#E8B48A', hair = '#3A2410', adult = false, wave = 0, t = 0 } = {}) {
  const hr = adult ? 0.075 : 0.14; // head radius / height
  c.save(); c.translate(x, y); c.lineJoin = 'round';
  const lw = h * 0.012;
  // legs
  c.fillStyle = pants; c.strokeStyle = INK; c.lineWidth = lw;
  for (const sx of [-1, 1]) { c.beginPath(); c.roundRect(sx * h * 0.065 - h * 0.05, -h * 0.34, h * 0.1, h * 0.32, h * 0.04); c.fill(); c.stroke(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(sx * h * 0.065 + sx * h * 0.02, -h * 0.02, h * 0.075, h * 0.04, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = pants; }
  // arms
  c.fillStyle = skin;
  for (const sx of [-1, 1]) { c.save(); c.translate(sx * h * (adult ? 0.12 : 0.17), -h * (adult ? 0.79 : 0.62)); c.rotate(sx * (0.25 + (sx > 0 ? wave * (1.6 + Math.sin(t * 8) * 0.3) : 0))); c.beginPath(); c.roundRect(-h * 0.03, 0, h * 0.06, h * (adult ? 0.34 : 0.24), h * 0.03); c.fill(); c.stroke(); c.restore(); }
  // body
  c.fillStyle = shirt; c.beginPath(); c.roundRect(-h * (adult ? 0.1 : 0.17), -h * (adult ? 0.82 : 0.66), h * (adult ? 0.2 : 0.34), h * (adult ? 0.5 : 0.36), h * 0.06); c.fill(); c.stroke();
  // head
  const hy = -h + hr * h + h * 0.01;
  c.fillStyle = skin; c.beginPath(); c.arc(0, hy, hr * h, 0, 7); c.fill(); c.stroke();
  c.fillStyle = hair; c.beginPath(); c.arc(0, hy - hr * h * 0.12, hr * h * 1.02, Math.PI, 0); c.lineTo(hr * h * 0.9, hy - hr * h * 0.15); c.quadraticCurveTo(0, hy - hr * h * 0.55, -hr * h * 0.9, hy - hr * h * 0.15); c.fill(); c.stroke();
  c.fillStyle = INK; for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * hr * h * 0.38, hy + hr * h * 0.08, hr * h * 0.1, 0, 7); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = lw; c.beginPath(); c.arc(0, hy + hr * h * 0.2, hr * h * 0.32, 0.15, Math.PI - 0.15); c.stroke();
  c.restore();
}

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const tKids = b.kids.start - 0.15, tBaby = b.baby.start - 0.3, X = 0.45; // crossfade length
  const blinkAt = (t, o = 0) => { const p = (t + o) % 3.1; return p > 2.95 ? Math.sin(((p - 2.95) / 0.15) * Math.PI) : 0; };

  // ----- view A: Inch, and the giraffe far behind him -----
  function viewA(c, t) {
    const z = 1 + 0.07 * inv(0, tKids + 0.5, t);
    c.save(); c.translate(540, 1100); c.scale(z, z); c.translate(-540 - 14 * inv(0, tKids, t), -1100);
    sky(c, t); hills(c, 1020, 0);
    acacia(c, 160, 1070, 0.9); acacia(c, 960, 1060, 0.7);
    grass(c, 1070, t, 1); flowers(c, 1070, t);
    giraffe(c, 560, 1150, 5, 150, { t, nod: 0.06 * Math.sin(t * 1.2), blink: blinkAt(t, 1) });
    // Inch in front
    const tapeLen = kf(t, [[b.try.start + 0.3, 0], [b.try.end - 0.1, 470, 'outBack'], [b.short.start + 0.2, 470, 'linear'], [b.short.end + 0.6, 300, 'inOut'], [tKids, 0, 'inOut']]);
    const wob = t > b.short.start ? Math.sin((t - b.short.start) * 9) * 0.06 * (1 - inv(b.short.start, b.short.end + 0.5, t)) : 0;
    const lookUp = kf(t, [[0, [0.6, -0.3]], [b.q.end, [0.7, -0.9]]], (a, bb, k) => [lerp(a[0], bb[0], k), lerp(a[1], bb[1], k)]);
    const mood = t < b.try.start ? 'happy' : t < b.short.start ? 'proud' : 'puzzled';
    const jump = Math.max(0, Math.sin(inv(b.try.start + 0.2, b.try.start + 0.7, t) * Math.PI)) * 40;
    drawInch(c, { x: 330, y: 1390 - jump, size: 440, look: t < b.try.start ? lookUp : [0.3, -1], mood, blink: blinkAt(t), t,
      arms: t < b.try.start ? 'hips' : 'up', tape: tapeLen, tapeDir: -1.42 + wob, lean: t < b.try.start ? 0.05 : -0.04 + wob,
      squash: t > b.short.start + 0.1 && t < b.short.start + 0.5 ? 0.9 : 1 });
    c.restore();
  }

  // ----- view B: the measuring, at true relative size -----
  const GY = 1250, PX = 178; // ground row, pixels per metre
  const kidH = 1.2, units = 4;
  function viewB(c, t) {
    const z = 1 + 0.05 * inv(tKids, tBaby, t);
    c.save(); c.translate(540, 900); c.scale(z, z); c.translate(-540, -900);
    sky(c, t); hills(c, 930, 200);
    acacia(c, 930, 990, 0.55);
    grass(c, 1000, t, 0.7); flowers(c, 1000, t);
    giraffe(c, 230, GY, 5, PX, { t: t + 2, nod: 0.05 * Math.sin(t), blink: blinkAt(t, 2) });
    // the four children, counted one by one
    const cnt = (i) => ease.outBack(inv(b.count.start + 0.15 + i * 0.37, b.count.start + 0.5 + i * 0.37, t));
    for (let i = 0; i < units; i++) {
      const a = i === 0 ? ease.outBack(inv(tKids + 0.2, tKids + 0.6, t)) : cnt(i), kx = 840;
      if (a <= 0) continue;
      const base = GY - i * kidH * PX;
      c.save(); c.globalAlpha = i === 0 ? 1 : 0.9;
      c.translate(kx, base - (1 - a) * 30);
      if (i === 0) {
        person(c, 0, 0, kidH * PX, { t, wave: smooth(b.count.start, b.count.start + 1, t) * (1 - smooth(b.ans.start, b.ans.start + 0.3, t)) });
      } else {
        // a ghost of the child, as a measuring block
        const h = kidH * PX;
        c.fillStyle = ['', 'rgba(255,122,89,0.55)', 'rgba(61,111,216,0.5)', 'rgba(255,211,63,0.7)'][i]; c.strokeStyle = 'rgba(58,36,16,0.6)'; c.lineWidth = 5; c.setLineDash([14, 10]);
        c.beginPath(); c.roundRect(-78, -h, 156, h, 26); c.fill(); c.stroke(); c.setLineDash([]);
        c.globalAlpha *= 0.85; person(c, 0, 0, h * 0.92, { shirt: '#FFFFFF', pants: '#FFFFFF', skin: '#FFFFFF', hair: '#FFFFFF' });
      }
      c.restore();
      // the number
      const bx = kx + 110, by = base - kidH * PX / 2;
      c.save(); c.translate(bx, by); c.scale(a, a); c.fillStyle = '#FFFFFF'; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill(); c.stroke();
      text(c, String(i + 1), 0, 22, { font: 'A900', size: 62, fill: '#E55B2F' }); c.restore();
    }
    // the line from the giraffe's head across to the top of the children
    const ln = smooth(b.ans.start - 0.1, b.ans.start + 0.5, t);
    if (ln > 0) {
      const y = GY - 5 * PX;
      c.save(); c.globalAlpha = ln; c.strokeStyle = '#E55B2F'; c.lineWidth = 7; c.setLineDash([18, 12]);
      c.beginPath(); c.moveTo(560, y); c.lineTo(lerp(560, 930, ease.out(ln)), y); c.stroke(); c.restore();
    }
    // Inch cheers in front, counting along
    const ctn = t > b.count.start ? Math.floor(clamp((t - b.count.start - 0.1) / 0.37, 0, 3.99)) : -1;
    const hop = t > b.count.start ? Math.max(0, Math.sin(((t - b.count.start - 0.1) % 0.37) / 0.37 * Math.PI)) * 24 : 0;
    const mood = t < b.count.start ? 'happy' : t < b.ans.start + 0.3 ? 'happy' : 'amazed';
    drawInch(c, { x: 215, y: 1410 - (t < b.ans.end ? hop : 0), size: 300, mood, look: t < b.count.start ? [0.5, -0.2] : [0.7, -0.6], blink: blinkAt(t, 1.4), t,
      arms: t > b.ans.start ? 'cheer' : ctn >= 0 ? (ctn % 2 ? 'point' : [0.3, -2.2]) : 'hips', lean: 0.06 });
    c.restore();
  }

  // ----- view C: the baby and the grown-up -----
  function viewC(c, t) {
    const z = 1 + 0.06 * inv(tBaby, T, t);
    c.save(); c.translate(540, 1000); c.scale(z, z); c.translate(-540 - 16 * inv(tBaby, T, t), -1000);
    sky(c, t); hills(c, 980, 400);
    acacia(c, 120, 1030, 0.7); acacia(c, 1000, 1040, 0.6);
    grass(c, 1040, t, 1); flowers(c, 1040, t);
    const PXC = 300, gy = 1290, rise = ease.out(inv(b.baby.start, b.baby.start + 1.0, t));
    const sh = 1.8 / 1.8;
    giraffe(c, 240, gy, 1.8, PXC, { k: 0.38, hs: 1.55, t: t * 1.4, nod: 0.1 * Math.sin(t * 2), blink: blinkAt(t, 0.5) });
    person(c, 640, gy, 1.75 * PXC * sh, { adult: true, shirt: '#6AB04C', pants: '#4A5A7A', hair: '#3A2410', t, wave: smooth(b.end.start, b.end.start + 0.4, t) * 0.5 });
    // a soft line across both heads
    const ln = smooth(b.baby.start + 1.2, b.baby.start + 1.8, t);
    if (ln > 0) { const y = gy - 1.8 * PXC; c.save(); c.globalAlpha = ln; c.strokeStyle = '#E55B2F'; c.lineWidth = 7; c.setLineDash([18, 12]); c.beginPath(); c.moveTo(250, y); c.lineTo(lerp(250, 880, ease.out(ln)), y); c.stroke(); c.restore(); }
    void rise;
    const mood = t < b.baby.start + 1.3 ? 'happy' : t < b.end.start ? 'amazed' : 'proud';
    const jump = t > b.end.start ? Math.abs(Math.sin((t - b.end.start) * 5)) * 26 * (1 - inv(b.end.start, b.end.end + 0.5, t)) : 0;
    drawInch(c, { x: 900, y: 1410 - jump, size: 280, mood, look: [-0.7, -0.3], blink: blinkAt(t, 2.1), t, arms: t > b.end.start ? 'cheer' : 'hug', lean: -0.05 });
    c.restore();
  }

  function draw(c, t) {
    if (t < tKids + X) viewA(c, t);
    if (t > tKids && t < tBaby + X) { c.save(); c.globalAlpha = smooth(tKids, tKids + X, t); viewB(c, t); c.restore(); }
    if (t > tBaby) { c.save(); c.globalAlpha = smooth(tBaby, tBaby + X, t); viewC(c, t); c.restore(); }
  }
  function overlay(c, t) {
    // labels: at most three words, away from Inch and the captions
    const a = smooth(b.ans.start + 0.3, b.ans.start + 0.7, t) * (1 - smooth(b.baby.start - 0.4, b.baby.start - 0.1, t));
    text(c, '4 children tall', 540, 230, { font: 'A900', size: 84, fill: '#FFFFFF', alpha: a, stroke: 22, strokeColor: '#E55B2F', track: -1 });
    const a2 = smooth(b.baby.start + 1.6, b.baby.start + 2.0, t);
    text(c, 'same height!', 540, 230, { font: 'A900', size: 84, fill: '#FFFFFF', alpha: a2, stroke: 22, strokeColor: '#3D8F2E', track: -1 });
  }
  const at = (tt, type, o = {}) => ({ t: tt, type, ...o });
  const cues = [
    at(0.5, 'pop', { pitch: 1.0, gain: 0.4 }),
    at(b.try.start + 0.3, 'whoosh', { d: 1.1, peak: 0.5, up: true, lo: 300, hi: 2600, gain: 0.45 }),
    at(b.short.start + 0.1, 'pop', { pitch: 0.7, gain: 0.5 }),
    at(tKids, 'whoosh', { d: 0.7, peak: 0.5, up: false, lo: 400, hi: 2400, gain: 0.3 }),
    ...[0, 1, 2, 3].map((i) => at(b.count.start + 0.15 + i * 0.37, 'pop', { pitch: 0.9 + i * 0.12, gain: 0.55 })),
    at(b.ans.start + 0.05, 'chime', { note: 79, chord: [0, 4, 7, 12], gain: 0.55 }),
    at(b.baby.start + 1.4, 'tick', { gain: 0.5 }),
    at(b.end.start + 0.05, 'chime', { note: 81, chord: [0, 4, 7, 12, 16], gain: 0.55 }),
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0.3, arp: 0.3, drums: 0 },
    { t: b.try.start, pad: 0.8, bass: 0.6, arp: 0.5, drums: 0.3 },
    { t: b.count.start, pad: 0.9, bass: 0.7, arp: 0.7, drums: 0.4 },
    { t: b.baby.start, pad: 0.8, bass: 0.5, arp: 0.6, drums: 0.3 },
    { t: b.end.start, pad: 0.9, bass: 0.6, arp: 0.7, drums: 0.4 },
  ];
  return { draw, overlay, cues, sections, vignette: 0.12, grain: 0.02, captions: { y: 1476, x: 540, size: 92, max: 880 }, shutter: () => 1 };
}

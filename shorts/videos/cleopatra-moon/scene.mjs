// Cleopatra stood closer in time to the Moon landing than to the building of the Great Pyramid. A timeline at one true time scale (x = years); the figures are drawn at their own size, not to scale.
// Great Pyramid of Giza: built for Khufu, finished about 2560 BC (World History Encyclopedia; Egyptologists, 10-20 year build ending about 2560 BC).
// Cleopatra VII: born 69 BC, died 30 BC (World History Encyclopedia, "Cleopatra VII").
// Apollo 11 landed on the Moon 20 July 1969 (NASA); launched 16 July 1969.
// Pyramid to Cleopatra's birth: 2560 - 69 = 2,491 years (about 2,500). Her birth to Apollo 11: 69 + 1969 - 1 = 2,037, with no year zero (about 2,000). Her birth to now (2026): about 2,095 (about 2,100). Pyramid to now: about 4,586 (about 4,600).
// The pyramid is drawn at its original shape; the Saturn V in its real stage proportions (111 m tall, 10 m wide).
import * as K from '../../engine/lib/core.mjs';
import { Path2D } from '@napi-rs/canvas';

const { W, H, C, clamp, lerp, smooth, kf, kfLog, text, rgba } = K;
const Y_PYR = -2560, Y_CLE = -69, Y_APO = 1969, GROUND = 1060;

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const stars = K.makeStars(404, 800);
  const dunes = [0, 1, 2].map((k) => Array.from({ length: 14 }, (_, i) => ({ x: i * 340 - 200, h: 18 + K.rng(k * 40 + i)() * 50 })));
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const vis = (t, a, z, off, z2 = 0.3) => on(t, a, z) * (1 - smooth(off, off + z2, t));

  const s = (t) => kfLog(t, [[0, 0.27], [b.gap1.end, 0.27, 'linear'], [b.gap2.start + 0.1, 0.27, 'linear'], [b.gap2.start + 2.2, 0.18, 'inOut'], [b.loop.start - 0.2, 0.18, 'linear'], [b.loop.start + 1.2, 0.27, 'inOut'], [T, 0.275, 'linear']]);
  const cam = (t) => kf(t, [[0, -1314], [b.gap1.end, -1250, 'linear'], [b.gap2.start + 2.2, -295, 'inOut'], [b.loop.start - 0.2, -295, 'linear'], [b.loop.start + 1.2, -1314, 'inOut'], [T, -1300, 'linear']]);
  const X = (yr, t) => 540 + (yr - cam(t)) * s(t);
  const launchT = b.gap2.start + 1.0;
  const rise = (t) => { const u = Math.max(0, t - launchT); return 0.5 * 160 * u * u; }; // px climbed

  // ---------- subjects ----------
  function pyramid(c, x, h) {
    const w = h * 1.57; // 230 m base / 146.6 m high
    const L = new Path2D(); L.moveTo(x - w / 2, GROUND); L.lineTo(x + w * 0.06, GROUND - h); L.lineTo(x + w * 0.12, GROUND); L.closePath();
    const R = new Path2D(); R.moveTo(x + w * 0.06, GROUND - h); R.lineTo(x + w / 2, GROUND); R.lineTo(x + w * 0.12, GROUND); R.closePath();
    let g = c.createLinearGradient(x - w / 2, 0, x + w * 0.1, 0); g.addColorStop(0, '#E9C98A'); g.addColorStop(1, '#C79A55'); c.fillStyle = g; c.fill(L);
    c.fillStyle = '#6E5A5C'; c.fill(R);
    c.save(); c.clip(L); c.strokeStyle = 'rgba(90,60,30,0.28)'; c.lineWidth = 2;
    for (let i = 1; i < 18; i++) { const y = GROUND - (h * i) / 18; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.stroke(); } c.restore();
    c.strokeStyle = 'rgba(255,240,200,0.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - w / 2, GROUND); c.lineTo(x + w * 0.06, GROUND - h); c.stroke();
  }
  function cleopatra(c, x, h, t) {
    const u = h / 260, sway = Math.sin(t * 1.4) * 1.2;
    c.save(); c.translate(x, GROUND); c.scale(u, u); c.rotate(sway * 0.004);
    // dress and body
    c.fillStyle = '#EDE6D6'; c.beginPath(); c.moveTo(-26, 0); c.bezierCurveTo(-30, -60, -20, -110, -18, -150); c.lineTo(20, -150); c.bezierCurveTo(22, -110, 28, -60, 26, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(120,100,80,0.35)'; c.lineWidth = 2; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 7, -4); c.lineTo(i * 6, -120); c.stroke(); }
    // arm holding a staff
    c.strokeStyle = '#B98755'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(14, -142); c.lineTo(34, -108); c.lineTo(44, -128); c.stroke();
    c.strokeStyle = '#D9A94A'; c.lineWidth = 5; c.beginPath(); c.moveTo(46, -138); c.lineTo(46, -4); c.stroke(); c.fillStyle = '#D9A94A'; c.beginPath(); c.arc(46, -146, 9, 0, 7); c.fill();
    // collar
    c.fillStyle = '#E3B04B'; c.beginPath(); c.moveTo(-22, -152); c.bezierCurveTo(-10, -128, 12, -128, 24, -152); c.closePath(); c.fill();
    c.strokeStyle = '#2C6F7C'; c.lineWidth = 3; c.beginPath(); c.moveTo(-17, -148); c.bezierCurveTo(-6, -132, 10, -132, 19, -148); c.stroke();
    // neck, head in profile (facing right)
    c.fillStyle = '#B98755'; c.fillRect(-5, -170, 11, 24);
    c.beginPath(); c.moveTo(-14, -176); c.bezierCurveTo(-16, -196, 2, -206, 16, -198); c.bezierCurveTo(22, -190, 24, -184, 28, -181); c.lineTo(23, -178); c.lineTo(25, -172); c.bezierCurveTo(20, -166, 8, -164, -2, -166); c.closePath(); c.fill();
    // wig, gold diadem, cobra and sun disc
    c.fillStyle = '#16151C'; c.beginPath(); c.moveTo(-20, -150); c.bezierCurveTo(-26, -190, -16, -210, 4, -208); c.bezierCurveTo(14, -207, 18, -198, 14, -192); c.bezierCurveTo(6, -192, 2, -184, 0, -170); c.bezierCurveTo(0, -160, -4, -152, -8, -148); c.closePath(); c.fill();
    c.strokeStyle = '#E3B04B'; c.lineWidth = 4; c.beginPath(); c.moveTo(-14, -194); c.bezierCurveTo(-2, -208, 10, -206, 17, -197); c.stroke();
    c.fillStyle = '#E3B04B'; c.beginPath(); c.arc(19, -203, 5, 0, 7); c.fill();
    c.fillStyle = '#E3B04B'; c.beginPath(); c.arc(-3, -224, 13, 0, 7); c.fill(); c.fillStyle = '#C0392B'; c.beginPath(); c.arc(-3, -224, 8, 0, 7); c.fill();
    c.strokeStyle = '#E3B04B'; c.lineWidth = 5; c.beginPath(); c.moveTo(-14, -212); c.bezierCurveTo(-18, -222, -18, -230, -12, -234); c.moveTo(8, -212); c.bezierCurveTo(12, -222, 12, -230, 6, -234); c.stroke();
    c.restore();
  }
  function saturn(c, x, y, k, t, lit) { // base at (x,y); k px per metre
    const wBody = 10.1 * k, stages = [[42, '#F2F2EE'], [24.8, '#ECECE6'], [17.8, '#F2F2EE'], [3.5, '#D8D8D2']];
    let yy = y;
    // flame
    if (lit > 0) { const fl = (60 + 34 * Math.sin(t * 40)) * k * 1.4; const g = c.createLinearGradient(x, y, x, y + fl); g.addColorStop(0, 'rgba(255,250,210,0.95)'); g.addColorStop(0.3, 'rgba(255,170,60,0.8)'); g.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - wBody * 0.55, y); c.quadraticCurveTo(x, y + fl * 1.1, x + wBody * 0.55, y); c.fill(); }
    // fins
    c.fillStyle = '#2B2D36'; c.beginPath(); c.moveTo(x - wBody / 2, y - 6 * k); c.lineTo(x - wBody * 0.95, y + 1 * k); c.lineTo(x - wBody * 0.95, y + 1 * k); c.lineTo(x - wBody / 2, y - 14 * k); c.fill(); c.beginPath(); c.moveTo(x + wBody / 2, y - 6 * k); c.lineTo(x + wBody * 0.95, y + 1 * k); c.lineTo(x + wBody / 2, y - 14 * k); c.fill();
    stages.forEach(([m, col], i) => {
      const hgt = m * k, w = i === 3 ? wBody * 0.7 : wBody;
      yy -= hgt; c.fillStyle = col; c.fillRect(x - w / 2, yy, w, hgt);
      c.fillStyle = 'rgba(90,100,130,0.35)'; c.fillRect(x + w * 0.18, yy, w * 0.32, hgt); // shade
      if (i === 0) { c.fillStyle = '#17181F'; for (let j = 0; j < 4; j++) c.fillRect(x - w / 2, yy + hgt * (0.15 + j * 0.22), w, hgt * 0.07); }
      if (i === 1) { c.fillStyle = '#17181F'; c.fillRect(x - w / 2, yy + hgt * 0.5, w, hgt * 0.06); }
    });
    // capsule and escape tower
    c.fillStyle = '#E4E4DE'; c.beginPath(); c.moveTo(x - wBody * 0.35, yy); c.lineTo(x - wBody * 0.12, yy - 8 * k); c.lineTo(x + wBody * 0.12, yy - 8 * k); c.lineTo(x + wBody * 0.35, yy); c.fill();
    c.strokeStyle = '#2B2D36'; c.lineWidth = Math.max(2, k * 0.5); c.beginPath(); c.moveTo(x, yy - 8 * k); c.lineTo(x, yy - 18 * k); c.stroke();
  }
  const smoke = Array.from({ length: 26 }, (_, i) => { const r = K.rng(i + 700); return { a: r() * 6.28, d: 20 + r() * 40, v: 8 + r() * 14, rad: 20 + r() * 26 }; });

  function draw(c, t) {
    const sc = s(t);
    // night sky, moon
    let g = c.createLinearGradient(0, 0, 0, GROUND + 80); g.addColorStop(0, '#070B1F'); g.addColorStop(0.55, '#1B2750'); g.addColorStop(1, '#5A4A68');
    c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    c.save(); c.globalAlpha = 0.95; c.drawImage(stars, 0, -((t * 3) % 30), W, H); c.restore();
    const mx = 150 + Math.sin(t * 0.2) * 6, my = 470;
    K.glow(c, mx, my, 330, '#BFD4FF', 0.35);
    g = c.createRadialGradient(mx - 22, my - 22, 8, mx, my, 92); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#C9D4E6'); c.fillStyle = g; c.beginPath(); c.arc(mx, my, 92, 0, 7); c.fill();
    c.fillStyle = 'rgba(130,145,175,0.35)'; for (const [dx, dy, r] of [[-30, -10, 22], [24, 26, 16], [10, -38, 12], [-14, 40, 11], [40, -8, 9]]) { c.beginPath(); c.arc(mx + dx, my + dy, r, 0, 7); c.fill(); }
    // far dunes with parallax
    dunes.forEach((row, k) => {
      const par = 0.12 + k * 0.1, off = -cam(t) * sc * par; c.fillStyle = ['#2C2E55', '#3A3558', '#4A3F5C'][k];
      c.beginPath(); c.moveTo(-20, GROUND + 40); for (let i = -2; i < 16; i++) { const p = row[(i + 2) % row.length], x = i * 340 + (off % 340); c.quadraticCurveTo(x + 170, GROUND - 20 - k * 12 - p.h, x + 340, GROUND - 4 - k * 8); } c.lineTo(W + 20, GROUND + 60); c.lineTo(-20, GROUND + 60); c.fill();
    });
    // ground
    g = c.createLinearGradient(0, GROUND, 0, 1300); g.addColorStop(0, '#5A4C5E'); g.addColorStop(1, '#15152A'); c.fillStyle = g; c.fillRect(-20, GROUND, W + 40, 1000);
    c.fillStyle = 'rgba(255,230,190,0.5)'; c.fillRect(-20, GROUND - 1, W + 40, 3);
    // ruler: one tick every 500 years
    c.save(); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-20, GROUND + 70); c.lineTo(W + 20, GROUND + 70); c.stroke();
    for (let yr = -3000; yr <= 2500; yr += 100) { const x = X(yr, t); if (x < -10 || x > W + 10) continue; const major = yr % 500 === 0; c.lineWidth = major ? 4 : 2; c.beginPath(); c.moveTo(x, GROUND + 70); c.lineTo(x, GROUND + (major ? 104 : 88)); c.stroke(); }
    c.restore();

    // subjects
    const px = X(Y_PYR, t), cx = X(Y_CLE, t), ax = X(Y_APO, t);
    const zf = lerp(1, 0.72, smooth(0.27, 0.18, sc));
    pyramid(c, px, 250 * zf);
    cleopatra(c, cx, 350 * zf, t);
    // Apollo: pad, rocket, smoke
    const lit = t >= launchT ? 1 : 0, climb = rise(t);
    if (ax > -200 && ax < W + 200) {
      c.fillStyle = '#2A2C3A'; c.fillRect(ax - 42, GROUND - 14, 84, 14); c.fillRect(ax + 34, GROUND - 330, 12, 330);
      c.strokeStyle = '#2A2C3A'; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(ax + 34, GROUND - 330 + i * 36); c.lineTo(ax + 46, GROUND - 294 + i * 36); c.moveTo(ax + 46, GROUND - 330 + i * 36); c.lineTo(ax + 34, GROUND - 294 + i * 36); c.stroke(); }
      if (t >= b.gap2.start - 0.1 && climb < 1200) saturn(c, ax, GROUND - 14 - climb, 3.6 * zf, t, lit);
      if (lit) { const u = t - launchT; for (const p of smoke) { const a = clamp(1 - u / 3.5) * 0.5 * clamp(u * 3); if (a < 0.01) continue; const dx = Math.cos(p.a) * (p.d + u * p.v * 3), dy = -Math.abs(Math.sin(p.a)) * (14 + u * p.v * 0.6); c.fillStyle = `rgba(235,230,225,${a})`; c.beginPath(); c.arc(ax + dx, GROUND - 14 + dy, p.rad + u * 6, 0, 7); c.fill(); } }
    }
    K.drawVignette(c, 0.45);
  }

  function bracket(c, x0, x1, y, label, sub, a, col = C.yellow, full = x1) {
    const wd = Math.abs(x1 - x0) < 600 ? 1 : 0; const ls = 62;
    if (a <= 0.01) return;
    c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.moveTo(x0, y - 18); c.lineTo(x0, y + 18); c.moveTo(x1, y - 18); c.lineTo(x1, y + 18); c.stroke(); c.restore();
    text(c, label, (x0 + full) / 2, y - 34, { font: 'B800', size: ls, fill: col, alpha: a, stroke: 12, track: 2 });
    if (sub) text(c, sub, (x0 + full) / 2, y + 52, { font: 'B700', size: 34, fill: '#F4EBDC', alpha: a, stroke: 8, track: 2 });
  }
  function overlay(c, t) {
    const px = X(Y_PYR, t), cx = X(Y_CLE, t), ax = X(Y_APO, t), sc = s(t);
    // labels under figures (on the ruler band)
    const names = (a) => {
      text(c, 'GREAT PYRAMID', px, GROUND + 172, { font: 'B800', size: 40, alpha: a, stroke: 9, track: 2 });
      text(c, 'c. 2560 BC', px, GROUND + 218, { font: 'B700', size: 38, fill: C.yellow, alpha: a, stroke: 9 });
      text(c, 'CLEOPATRA', cx, GROUND + 172, { font: 'B800', size: 40, alpha: a, stroke: 9, track: 2 });
      text(c, 'BORN 69 BC', cx, GROUND + 218, { font: 'B700', size: 38, fill: C.yellow, alpha: a, stroke: 9 });
    };
    const n1 = vis(t, 0.2, 0.3, b.gap2.start + 1.0, 0.25); names(n1);
    const wide = on(t, b.gap2.start + 1.9, 0.3);
    if (wide > 0) {
      text(c, 'PYRAMID', px, GROUND + 172, { font: 'B800', size: 36, alpha: wide * 0.0, stroke: 9 });
      text(c, 'PYRAMID', px + 6, GROUND + 172, { font: 'B800', size: 34, alpha: wide, stroke: 8, track: 1 }); text(c, '2560 BC', px + 6, GROUND + 214, { font: 'B700', size: 32, fill: C.yellow, alpha: wide, stroke: 8 });
      text(c, 'CLEOPATRA', cx, GROUND + 172, { font: 'B800', size: 34, alpha: wide, stroke: 8, track: 1 }); text(c, '69 BC', cx, GROUND + 214, { font: 'B700', size: 32, fill: C.yellow, alpha: wide, stroke: 8 });
      text(c, 'APOLLO 11', ax - 20, GROUND + 172, { font: 'B800', size: 34, alpha: wide, stroke: 8, track: 1 }); text(c, '1969', ax - 20, GROUND + 214, { font: 'B700', size: 32, fill: C.yellow, alpha: wide, stroke: 8 });
    }
    text(c, 'ONE TICK = 100 YEARS', 540, GROUND + 290, { font: 'B600', size: 30, fill: '#BFD6F2', alpha: 0.85, stroke: 7, track: 2 });
    // hook
    const h1 = vis(t, 0.1, 0.3, b.pyr.start - 0.1, 0.3);
    text(c, 'CLEOPATRA', 540, 250, { font: 'B800', size: 130, fill: '#FFFFFF', alpha: h1, stroke: 14, track: 4 });
    text(c, 'AND THE PYRAMIDS', 540, 330, { font: 'B800', size: 62, fill: C.yellow, alpha: h1, stroke: 12, track: 5 });
    // pyramid age
    const p1 = vis(t, b.pyr.start + 0.8, 0.3, b.cleo.start - 0.05, 0.3);
    text(c, '4,600', 540, 255, { font: 'B800', size: 190, fill: '#FFFFFF', alpha: p1, stroke: 16, track: 2 });
    text(c, 'YEARS OLD', 540, 330, { font: 'B800', size: 62, fill: C.yellow, alpha: p1, stroke: 12, track: 5 });
    if (p1 > 0) { c.save(); c.globalAlpha = p1; c.strokeStyle = C.yellow; c.lineWidth = 5; c.beginPath(); c.arc(px, GROUND - 95, 150 + 6 * Math.sin(t * 5), 0, 7); c.stroke(); c.restore(); }
    // cleopatra age
    const c1 = vis(t, b.cleo.start + 0.9, 0.3, b.gap1.start - 0.05, 0.3);
    text(c, '2,100', 540, 255, { font: 'B800', size: 190, fill: '#FFFFFF', alpha: c1, stroke: 16, track: 2 });
    text(c, 'YEARS AGO', 540, 330, { font: 'B800', size: 62, fill: C.yellow, alpha: c1, stroke: 12, track: 5 });
    if (c1 > 0) { c.save(); c.globalAlpha = c1; c.strokeStyle = C.yellow; c.lineWidth = 5; c.beginPath(); c.arc(cx, GROUND - 130, 170 + 6 * Math.sin(t * 5), 0, 7); c.stroke(); c.restore(); }
    // gap 1
    const w1 = clamp((t - b.gap1.start - 0.15) / 1.0);
    const g1 = on(t, b.gap1.start + 0.1, 0.3) * (1 - smooth(b.loop.start - 0.1, b.loop.start + 0.5, t));
    bracket(c, px, lerp(px, cx, smooth(0, 1, w1)), 640, '≈ 2,500 YEARS', 'PYRAMID → CLEOPATRA', g1, C.yellow, cx);
    // gap 2
    const w2 = clamp((t - b.gap2.start - 1.8) / 1.0);
    const g2 = on(t, b.gap2.start + 1.7, 0.3) * (1 - smooth(b.loop.start - 0.1, b.loop.start + 0.5, t));
    bracket(c, cx, lerp(cx, ax, smooth(0, 1, w2)), 640, '≈ 2,000 YEARS', 'CLEOPATRA → MOON LANDING', g2, '#7FE3FF', ax);
    // gap2 line, before the zoom-out
    const g2t = vis(t, b.gap2.start + 0.05, 0.3, b.gap2.start + 1.8, 0.3);
    text(c, '2,000 YEARS', 540, 255, { font: 'B800', size: 170, fill: '#FFFFFF', alpha: g2t, stroke: 16, track: 2 });
    text(c, 'BEFORE THE MOON LANDING', 540, 330, { font: 'B800', size: 52, fill: '#7FE3FF', alpha: g2t, stroke: 11, track: 3 });
    // closer
    const cl = vis(t, b.closer.start + 0.1, 0.3, b.loop.start - 0.1, 0.3);
    text(c, 'CLOSER TO', 540, 255, { font: 'B800', size: 100, fill: '#FFFFFF', alpha: cl, stroke: 14, track: 4 });
    text(c, 'THE MOON LANDING', 540, 335, { font: 'B800', size: 80, fill: '#7FE3FF', alpha: cl, stroke: 13, track: 4 });
    text(c, '2,000  <  2,500', 540, 430, { font: 'B800', size: 64, fill: C.yellow, alpha: cl, stroke: 12, track: 4 });
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 28, gain: 0.7 }, { t: 0.1, type: 'whoosh', d: 1.6, peak: 0.5, up: true, lo: 200, hi: 2000, gain: 0.5 },
    { t: b.pyr.start + 0.8, type: 'impact', size: 0.8, gain: 0.55 }, { t: b.cleo.start + 0.9, type: 'impact', size: 0.8, gain: 0.55 },
    { t: b.gap1.start + 0.25, type: 'riser', d: 1.6, note: 40, gain: 0.5 }, { t: b.gap1.start + 1.2, type: 'pop', pitch: 1.0, gain: 0.5 },
    { t: launchT - 0.8, type: 'riser', d: 1.6, note: 36, gain: 0.5 }, { t: launchT, type: 'impact', size: 1.2, gain: 0.8 }, { t: launchT, type: 'whoosh', d: 3, peak: 0.6, up: true, lo: 120, hi: 1800, gain: 0.6 },
    { t: b.gap2.start + 2.4, type: 'pop', pitch: 1.2, gain: 0.5 }, { t: b.closer.start + 0.1, type: 'chime', note: 62, chord: [0, 7, 12], gain: 0.5 },
    { t: b.loop.start, type: 'whoosh', d: 1.8, peak: 0.5, up: false, lo: 200, hi: 2200, gain: 0.5 },
  ];
  const sections = [
    { t: 0, pad: 0.5, bass: 0.2, arp: 0.2, drums: 0 }, { t: b.gap1.start, pad: 0.8, bass: 0.5, arp: 0.4, drums: 0.4 }, { t: b.gap2.start, pad: 1, bass: 0.8, arp: 0.7, drums: 0.7 },
    { t: b.closer.start, pad: 0.9, bass: 0.5, arp: 0.5, drums: 0.2 }, { t: b.loop.start, pad: 0.7, bass: 0, arp: 0, drums: 0 },
  ];
  return { draw, overlay, cues, sections, captions: { y: 1476, x: 575, size: 92, max: 830 }, shutter: () => 1 };
}

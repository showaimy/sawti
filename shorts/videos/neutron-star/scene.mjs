// A neutron star over Manhattan, then beside the Sun.
// Neutron star: radius 12.45 +/- 0.65 km for a 1.4-solar-mass star (NASA NICER, NTRS 20210026095; Miller et al. 2021), so about 25 km across.
//   Mass 1.4 Suns is NASA's "standard neutron star" (NASA Goddard, "NICER probes the squeezability of neutron stars").
// Manhattan: about 13 miles = 21 km long, up to 2.3 miles = 3.7 km wide; the axis runs 29 degrees east of north. Outline simplified.
// Sun: 1,391,400 km across (NASA Sun Fact Sheet). One sugar cube of neutron-star matter: about a billion tons (NASA Imagine the Universe, "Pulsars").
// Disc and city are drawn at one scale (34 px per km). In the zoom-out the star is below one pixel: its dot is enlarged and says so.
import { Path2D } from '@napi-rs/canvas';
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, smooth, kf, kfLog, text, num } = K;
const R_NS = 12.45, R_SUN = 695700, LEN = 21.6, ROT = 29 * Math.PI / 180, PPK = 36;

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const stars = K.makeStars(77, 700);
  const r = K.rng(12);
  // Manhattan's width (km) along its axis, south tip to north tip
  const prof = [[0, 0.5], [1, 1.5], [3, 2.0], [5, 2.7], [7, 3.5], [10, 3.6], [13, 3.1], [16, 2.7], [18, 2.5], [20, 2.0], [21.6, 1.2]];
  const wAt = (y) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][0]) return lerp(prof[i - 1][1], prof[i][1], (y - prof[i - 1][0]) / (prof[i][0] - prof[i - 1][0])); return 1.2; };
  const inIsland = (x, y) => { const yy = y + LEN / 2; return yy >= 0 && yy <= LEN && Math.abs(x) <= wAt(yy) / 2; };
  // the city, drawn once in its own frame (x east of the axis, y along it) at PPK pixels per km
  const city = K.createCanvas(1300, 1300), cc = city.getContext('2d'), M = 650;
  const P = (x, y) => [M + x * PPK, M - y * PPK];
  cc.fillStyle = '#070F22'; cc.fillRect(0, 0, 1300, 1300);
  const edge = []; for (let y = 0; y <= LEN; y += 0.3) edge.push([y, wAt(y) / 2 + Math.sin(y * 1.3) * 0.07]);
  const isl = new Path2D();
  edge.forEach(([y, w], i) => { const [px, py] = P(-w, y - LEN / 2); i ? isl.lineTo(px, py) : isl.moveTo(px, py); });
  [...edge].reverse().forEach(([y, w]) => { const [px, py] = P(w, y - LEN / 2); isl.lineTo(px, py); });
  isl.closePath();
  for (let y = -17; y <= 17; y += 0.1) for (let x = -17; x <= 17; x += 0.1) {
    const yy = y + LEN / 2, w2 = wAt(clamp(yy, 0, LEN)) / 2, ox = Math.abs(x) - w2;
    const west = x < 0 && ox > 1.6, east = x > 0 && ox > 0.8, far = Math.hypot(Math.max(0, -yy, yy - LEN), Math.max(ox, 0));
    if (ox > 0 && !west && !east) continue;
    if (ox <= 0 && (yy < 0 || yy > LEN)) continue;
    const park = ox <= 0 && yy > 8.4 && yy < 12.4 && Math.abs(x) < 0.42;
    const [px, py] = P(x, y);
    if (ox <= 0) {
      cc.fillStyle = park ? '#12331F' : '#3A2C2A'; cc.fillRect(px - 1.9, py - 1.9, 3.8, 3.8);
      if (!park && r() < 0.8 - 0.25 * Math.abs(yy - 6) / 16) { cc.fillStyle = r() < 0.15 ? '#FFF1CC' : (r() < 0.5 ? '#FFC873' : '#FFAE4F'); cc.fillRect(px - 1.2, py - 1.2, 2.4, 2.4); }
    } else {
      const d = (ox - (west ? 1.6 : 0.8));
      if (d > 11) continue;
      cc.fillStyle = '#0F1B34'; cc.globalAlpha = 0.9 * Math.exp(-d / 7); cc.fillRect(px - 1.9, py - 1.9, 3.8, 3.8); cc.globalAlpha = 1;
      if (r() < 0.4 * Math.exp(-d / 4)) { cc.fillStyle = '#C98F58'; cc.fillRect(px - 1, py - 1, 2, 2); }
    }
  }
  cc.save(); cc.strokeStyle = 'rgba(255,215,150,0.75)'; cc.lineWidth = 3; cc.stroke(isl); cc.restore();

  const CY = 780, CX0 = 594;
  const sc = (t) => t < b.sun.start ? kf(t, [[0, 34], [b.mass.start, 34, 'linear'], [b.mass.end, 36.5, 'inOut'], [b.sun.start, 37, 'linear']])
    : t < b.cube.start ? kfLog(t, [[b.sun.start, 37], [b.sun.start + 2.7, 0.00055, 'inOut'], [b.cube.start, 0.00052, 'linear']])
    : kf(t, [[b.loop.start - 0.5, 28, 'linear'], [b.loop.start + 0.1, 28], [T, 33, 'inOut']]);
  const prog = (t) => clamp(Math.log(37 / sc(Math.min(t, b.cube.start - 0.001))) / Math.log(37 / 0.00055));
  const starX = (t) => t < b.sun.start ? CX0 : t < b.cube.start ? lerp(CX0, 212, smooth(0, 1, prog(t) ** 0.4)) : CX0;
  const enter = (t) => 1180 * (1 - K.ease.outCubic ? 0 : 0);
  const slide = (t) => 620 * (1 - smooth(0, 1.7, t)) ** 2;
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const vis = (t, a, z, off, z2 = 0.3) => on(t, a, z) * (1 - smooth(off, off + z2, t));
  const cubeA = (t) => vis(t, b.cube.start - 0.35, 0.35, b.loop.start - 0.45, 0.4);

  function disc(c, x, y, rad, a, t, fillA = 1) {
    if (a <= 0) return;
    const hot = Math.max(rad, 6);
    K.glow(c, x, y, hot * 2.2 + 30, '#6FB0FF', 0.75 * a * (rad < 6 ? 1.3 : 1));
    // pulsar beams
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 2; k++) {
      const an = t * 2.4 + k * Math.PI, L = Math.max(rad * 2.4, 120), wd = 0.09;
      const g = c.createRadialGradient(x, y, 0, x, y, L); g.addColorStop(0, `rgba(190,225,255,${0.3 * a})`); g.addColorStop(1, 'rgba(190,225,255,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.arc(x, y, L, an - wd, an + wd); c.closePath(); c.fill();
    }
    c.restore();
    if (rad < 1.5) { c.fillStyle = `rgba(235,245,255,${a})`; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); return; }
    const g = c.createRadialGradient(x - rad * 0.25, y - rad * 0.3, rad * 0.05, x, y, rad);
    g.addColorStop(0, `rgba(255,255,255,${a * fillA})`); g.addColorStop(0.5, `rgba(168,208,255,${a * fillA})`); g.addColorStop(0.92, `rgba(70,120,255,${a * fillA * 0.9})`); g.addColorStop(1, `rgba(120,180,255,${a * fillA})`);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
    c.strokeStyle = `rgba(200,230,255,${a * 0.9})`; c.lineWidth = 4; c.beginPath(); c.arc(x, y, rad, 0, 7); c.stroke();
  }

  function cube3d(c, t, x, y, s, a) {
    const ay = t * 0.8, ax = 0.5, rot = ([X, Y, Z]) => { const X1 = X * Math.cos(ay) + Z * Math.sin(ay), Z1 = -X * Math.sin(ay) + Z * Math.cos(ay); return [X1, Y * Math.cos(ax) - Z1 * Math.sin(ax), Y * Math.sin(ax) + Z1 * Math.cos(ax)]; };
    const faces = [[[1, 0, 0], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]], [[-1, 0, 0], [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]]],
      [[0, 1, 0], [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]]], [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
      [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]]]];
    K.glow(c, x, y, s * 3.2, '#9CC8FF', 0.5 * a);
    c.save(); c.globalAlpha = a;
    for (const [n, vs] of faces) {
      const rn = rot(n); if (rn[2] > 0) continue; // faces turned away from the viewer
      const lum = 140 + 100 * clamp(0.5 + rn[1] * 0.55 - rn[0] * 0.25);
      c.fillStyle = `rgb(${lum | 0},${(lum + 4) | 0},${(lum + 12) | 0})`; c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3;
      c.beginPath(); vs.forEach((q, i) => { const p = rot(q); i ? c.lineTo(x + p[0] * s, y - p[1] * s) : c.moveTo(x + p[0] * s, y - p[1] * s); }); c.closePath(); c.fill(); c.stroke();
    }
    c.restore();
  }

  function draw(c, t) {
    const s = sc(t), cx = starX(t) - (t < b.cube.start ? slide(t) : 0), sunMode = t >= b.sun.start && t < b.cube.start;
    c.fillStyle = '#050A1A'; c.fillRect(-20, -20, W + 40, H + 40);
    c.save(); c.globalAlpha = 0.9; c.drawImage(stars, (t * 3) % 30 - 30, 0, W + 30, H); c.restore();
    const showSpace = t < b.cube.start - 0.1 || t > b.loop.start - 0.6;
    if (showSpace) {
      const cityA = s > 2.5 ? 1 : 0, mid = t >= b.mass.start && t < b.sun.start ? 0.55 : 1;
      if (cityA) {
        const f = s / PPK; c.save(); c.translate(cx, CY); c.rotate(ROT); c.scale(f, f); c.globalAlpha = mid * (s > 6 ? 1 : smooth(2.5, 6, s));
        c.drawImage(city, -M, -M); c.restore();
      }
      if (sunMode && s < 3) { const q = smooth(3, 0.02, s); K.glow(c, cx, CY, 520, '#5C9BFF', 0.55 * q); K.glow(c, cx + 0.5 * W, CY, 900, '#FF9A3A', 0.35 * smooth(0.05, 0.004, s)); c.save(); c.strokeStyle = `rgba(150,200,255,${0.35 * q})`; c.lineWidth = 3; for (let i = 0; i < 3; i++) { const k = ((t * 0.7 + i / 3) % 1); c.beginPath(); c.arc(cx, CY, 40 + k * 420, 0, 7); c.globalAlpha = 1 - k; c.stroke(); } c.restore(); }
      // the Sun, off to the right of the star
      if (sunMode && s < 0.011) {
        const Rpx = R_SUN * s, sx = cx + 800000 * s;
        const g = c.createRadialGradient(sx, CY, Rpx * 0.2, sx, CY, Rpx); g.addColorStop(0, '#FFF2B8'); g.addColorStop(0.7, '#FFB938'); g.addColorStop(1, '#E4620F');
        K.glow(c, sx, CY, Rpx * 1.5, '#FF9A3A', 0.6);
        c.fillStyle = g; c.beginPath(); c.arc(sx, CY, Rpx, 0, 7); c.fill();
      }
      const inC = t < b.manh.start ? 1 : 1, fillA = t >= b.manh.start && t < b.star.start ? 0.18 : (t >= b.star.start && t < b.mass.start ? 0.18 + 0.82 * smooth(b.star.start, b.star.start + 0.8, t) : 1);
      const rad = R_NS * s, cityOver = cityA ? (t >= b.mass.start && t < b.sun.start ? 0.9 : 1) : 1;
      disc(c, cx, CY, rad, 1, t, cityA && t < b.star.start + 0.8 || (cityA && t > b.loop.start - 0.6) ? Math.min(fillA, t > b.loop.start - 0.6 ? 0.3 : 1) : 1);
    }
    const ca = cubeA(t);
    if (ca > 0) {
      let g = c.createRadialGradient(540, 820, 50, 540, 820, 1100); g.addColorStop(0, '#16284A'); g.addColorStop(1, '#050A1A');
      c.save(); c.globalAlpha = ca; c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40); c.restore();
      cube3d(c, t, 594, 540, 140 + 5 * Math.sin(t), ca);
      c.save(); c.globalAlpha = ca; const mx = 594, my = 1290, k = 1 + 0.02 * (t - b.cube.start);
      const m = S.mountain(560, 420, 7);
      S.silhouette(c, m.body, mx, my, 0.62 * k, { fill: '#22304A', rim: '#9FC8FF', rimSide: -1, rimPx: 3 });
      S.silhouette(c, m.cap, mx, my, 0.62 * k, { fill: '#E8EEF5', rim: '#FFFFFF', rimSide: -1, rimPx: 2 });
      c.restore();
    }
    K.drawVignette; 
  }

  function overlay(c, t) {
    const s = sc(t), cx = starX(t) - (t < b.cube.start ? slide(t) : 0);
    const ink = { stroke: 10, track: 1 };
    const spaceA = t < b.cube.start - 0.1 ? 1 : on(t, b.loop.start - 0.3, 0.4);
    const top = vis(t, 0.2, 0.4, b.sun.start - 0.2, 0.4);
    text(c, 'MANHATTAN, NEW YORK · FROM ABOVE', 594, 190, { font: 'B700', size: 44, fill: '#F4EBDC', alpha: top, ...ink, track: 2 });
    // length of the island
    const m = vis(t, b.manh.start + 0.1, 0.4, b.star.start - 0.1, 0.4) + vis(t, b.loop.start + 0.3, 0.4, T + 1, 0.3) * 0.0;
    if (m > 0) {
      const f = s / PPK, ux = Math.sin(ROT), uy = -Math.cos(ROT), L = LEN * PPK * f, sxp = cx - ux * L / 2, syp = CY - uy * L / 2, exp_ = cx + ux * L / 2, eyp = CY + uy * L / 2;
      const reach = smooth(b.manh.start + 0.2, b.manh.end - 0.4, t);
      const mx = lerp(sxp, exp_, reach), my = lerp(syp, eyp, reach);
      c.save(); c.globalAlpha = m; c.strokeStyle = C.yellow; c.lineWidth = 6; c.beginPath(); c.moveTo(sxp - uy * 18, syp + ux * 18); c.lineTo(sxp + uy * 18, syp - ux * 18); c.moveTo(sxp, syp); c.lineTo(mx, my); c.stroke(); c.restore();
      text(c, '≈ 21 km', cx - 260 - ux * 0, CY + 40, { font: 'B800', size: 66, fill: C.yellow, alpha: m, stroke: 12 });
      text(c, 'MANHATTAN (13 MILES)', cx - 260, CY + 90, { font: 'B700', size: 32, alpha: m, stroke: 8, track: 1 });
    }
    // diameter of the star
    const d = vis(t, b.star.start + 0.1, 0.4, b.mass.start - 0.1, 0.3);
    if (d > 0) {
      const rad = R_NS * s, y = CY - rad - 40 + 0, reach = smooth(b.star.start + 0.2, b.star.end - 0.5, t);
      c.save(); c.globalAlpha = d; c.strokeStyle = C.yellow; c.lineWidth = 6; c.beginPath(); c.moveTo(cx - rad, CY + rad + 40); c.lineTo(lerp(cx - rad, cx + rad, reach), CY + rad + 40);
      c.moveTo(cx - rad, CY + rad + 20); c.lineTo(cx - rad, CY + rad + 60); c.moveTo(cx + rad, CY + rad + 20); c.lineTo(cx + rad, CY + rad + 60); c.stroke(); c.restore();
      text(c, 'NEUTRON STAR  ≈ 25 km', cx, CY + rad + 112, { font: 'B800', size: 56, fill: C.yellow, alpha: d, stroke: 12 });
    }
    const ms = vis(t, b.mass.start + 0.1, 0.4, b.sun.start + 0.2, 0.4);
    if (ms > 0) text(c, '1.4 × THE SUN’S MASS', 594, 1300, { font: 'B800', size: 68, fill: '#FFFFFF', alpha: ms, stroke: 12 });
    if (t >= b.sun.start - 0.2 && t < b.cube.start + 0.1) {
      const f = s, sxp = cx + 800000 * f, Rpx = R_SUN * f, a = on(t, b.sun.start + 1.6, 0.5) * (1 - smooth(b.cube.start - 0.35, b.cube.start, t));
      if (a > 0) {
        text(c, 'THE SUN', sxp, CY - Rpx - 60, { font: 'B800', size: 56, alpha: a, stroke: 11 });
        c.save(); c.globalAlpha = a; c.strokeStyle = C.yellow; c.lineWidth = 6; const yb = CY + Rpx + 50; c.beginPath(); c.moveTo(sxp - Rpx, yb); c.lineTo(sxp + Rpx, yb); c.moveTo(sxp - Rpx, yb - 18); c.lineTo(sxp - Rpx, yb + 18); c.moveTo(sxp + Rpx, yb - 18); c.lineTo(sxp + Rpx, yb + 18); c.stroke(); c.restore();
        text(c, '1.4 MILLION km', sxp, CY + Rpx + 118, { font: 'B800', size: 52, fill: C.yellow, alpha: a, stroke: 11 });
        text(c, 'NEUTRON STAR', cx + 60, CY - 70, { font: 'B800', size: 40, alpha: a, stroke: 9, track: 1 });
        text(c, '(DOT ENLARGED)', cx + 60, CY - 30, { font: 'B600', size: 28, alpha: a * 0.9, stroke: 8, track: 2, fill: '#C9CFDC' });
      }
    }
    const ca = cubeA(t);
    if (ca > 0) {
      const n = Math.round(1e9 * smooth(b.cube.start + 0.5, b.cube.start + 2.4, t));
      text(c, 'ONE SUGAR CUBE OF IT', 594, 880, { font: 'B800', size: 54, alpha: ca, stroke: 11, track: 1 });
      text(c, `${num(n)} tons`, 594, 975, { font: 'B800', size: 78, fill: C.yellow, alpha: ca, stroke: 13 });
      text(c, 'ROUGHLY THE WEIGHT OF A MOUNTAIN', 594, 1352, { font: 'B700', size: 38, alpha: ca * smooth(b.cube.start + 2, b.cube.start + 2.5, t), stroke: 9, track: 1 });
      text(c, '(CUBE ENLARGED)', 594, 270, { font: 'B600', size: 30, alpha: ca * 0.85, stroke: 8, track: 2, fill: '#C9CFDC' });
    }
    const lp = on(t, b.loop.start + 0.3, 0.4);
    if (lp > 0) { text(c, 'STAR 25 km', cx, 190, { font: 'B800', size: 52, fill: C.yellow, alpha: lp, stroke: 11 }); text(c, 'CITY 21 km', cx, 1330, { font: 'B800', size: 52, alpha: lp, stroke: 11 }); }
  }

  const cues = [
    { t: 0, type: 'drone', d: 6, note: 29, gain: 0.7 }, { t: 0.05, type: 'whoosh', d: 1.8, peak: 0.5, up: true, lo: 200, hi: 2400, gain: 0.7 }, { t: 1.4, type: 'impact', size: 1.1, gain: 0.8 },
    { t: b.manh.start, type: 'tick', gain: 0.5 }, { t: b.star.start, type: 'pop', pitch: 1.1, gain: 0.5 }, { t: b.mass.start, type: 'chime', note: 55, chord: [0, 7, 12], gain: 0.5 },
    { t: b.sun.start, type: 'riser', d: 2.7, note: 36, gain: 0.7 }, { t: b.sun.start + 2.7, type: 'impact', size: 1.1, gain: 0.8 },
    { t: b.cube.start, type: 'whoosh', d: 1, peak: 0.4, up: false, lo: 300, hi: 2000, gain: 0.6 }, { t: b.cube.start + 2.2, type: 'impact', size: 1.3, gain: 0.9 }, { t: b.loop.start, type: 'drone', d: 2.2, note: 31, gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.3, drums: 0 }, { t: b.star.start, pad: 0.9, bass: 0.7, arp: 0.5, drums: 0.5 }, { t: b.sun.start, pad: 1, bass: 0.8, arp: 0.7, drums: 0.7 },
    { t: b.cube.start, pad: 1, bass: 0.5, arp: 0.5, drums: 0.3 }, { t: b.loop.start, pad: 0.7, bass: 0, arp: 0, drums: 0 },
  ];
  return { draw, overlay, cues, sections, captions: { y: 1476, x: 575, size: 92, max: 830 }, shutter: () => 1 };
}

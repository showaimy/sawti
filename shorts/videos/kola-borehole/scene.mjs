// The Kola Superdeep Borehole, then the whole Earth: a plunge down the hole, and a zoom out to its true size.
// Sources (checked 29 Dec 2026):
//  - depth 12,262 m (Guinness World Records lists 12,261 m; Wikipedia, Atlas Obscura 12,262 m), drilling ended 1992
//  - diameter 23 cm (Scientific American, Wikipedia); bottom temperature about 180 C (BBC Future via Atlas Obscura, IFLScience)
//  - Everest 8,849 m (Nepal/China survey 2020); Burj Khalifa 828 m (CTBUH); 8,849 + 4 x 828 = 12,161 m, 101 m short of the hole
//  - Earth mean radius 6,371 km (NASA fact sheet); inner core 1,220 km, outer core 3,480 km (USGS)
//  - 12,262 / 6,371,000 = 0.192 %;  12,262 / 0.23 = 53,000 times deeper than wide;  water boils at 100 C
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text, num } = K;
const HOLE = 12262, R = 6371000, WIDTH = 0.23, EVEREST = 8849, BURJ = 828, FY = 760;

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(5), stars = K.makeStars(21, 700);
  const zoomT = b.zoom.start, zoomEnd = b.centre.end - 0.4, upT = b.never.start + 0.35;
  const sEarth = 420 / R;

  // ---- strata: a stack of bands that thicken with depth, warm as they get deeper ----
  const bands = []; { let d = 0, th = 2.2, i = 0; while (d < HOLE + 4000) { bands.push({ d, th, jit: r() * 2 - 1, ph: r() * 6, seed: i }); d += th; th *= 1.33; i++; } }
  const RAMP = [[0, '#5B6B78'], [40, '#3F4A57'], [400, '#3A3947'], [2000, '#43343C'], [6000, '#58352F'], [10000, '#6E3B2A'], [12262, '#86432A'], [30000, '#A04D2A']];
  const rock = (d, j) => shade(K.ramp(d, RAMP), j);
  function shade(col, j) { const m = col.match(/[\d.]+/g).map(Number); const k = 1 + j * 0.16; return `rgb(${Math.round(clamp(m[0] * k, 0, 255))},${Math.round(clamp(m[1] * k, 0, 255))},${Math.round(clamp(m[2] * k, 0, 255))})`; }

  // ---- camera ----
  // descent: depth at screen row FY and pixels per metre; zoom-out: the surface row and pixels per metre
  const camU = (t) => kfLog(t, [[0, 20], [b.hook.end, 40, 'linear'], [b.deep.start + 0.05, 42, 'linear'], [b.deep.start + 2.1, 6280, 'inOut'], [b.stack.end - 0.3, 6280, 'linear'],
    [b.wide.start + 0.5, 12000, 'inOut'], [b.wide.start + 1.7, 12261 + 80, 'inOut'], [b.stop.start, 12261 + 80, 'linear'], [b.stop.start + 1.3, 6280, 'inOut']]);
  const cam = (t) => camU(t) - 80;
  const sDesc = (t) => kfLog(t, [[0, 7], [b.hook.end, 5.6, 'linear'], [b.deep.start + 0.05, 5.4, 'linear'], [b.deep.start + 2.1, 0.1, 'inOut'], [b.stack.end - 0.3, 0.1, 'linear'],
    [b.wide.start + 0.5, 0.9, 'inOut'], [b.wide.start + 1.7, 380, 'inOut'], [b.hot.end, 300, 'inOut'], [b.stop.start, 300, 'linear'], [b.stop.start + 1.3, 0.1, 'inOut']]);
  const surfDesc = (t) => FY - cam(t) * sDesc(t);
  const s = (t) => (t < zoomT ? sDesc(t) : kfLog(t, [[zoomT, 0.1], [zoomEnd, sEarth, 'inOut5'], [upT, sEarth, 'linear'], [T, 7, 'inOut5']]));
  const surfY = (t) => (t < zoomT ? surfDesc(t) : kf(t, [[zoomT, surfDesc(zoomT)], [zoomEnd, 470, 'inOut'], [upT, 470, 'linear'], [T, SURF0, 'inOut5']]));
  const hx = (t) => (t < zoomT ? 900 : kf(t, [[zoomT, 900], [zoomEnd, 554, 'inOut'], [upT, 554, 'linear'], [T, 900, 'inOut5']]));
  const yOf = (D, t) => surfY(t) + D * s(t);
  const SURF0 = surfDesc(0);

  // ---- sky: an Arctic night with aurora, then space ----
  function aurora(c, t, a) {
    if (a <= 0) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [k, col, y0, amp, hgt] of [[0, '60,255,160', 330, 70, 520], [1, '90,200,255', 430, 55, 420], [2, '190,110,255', 260, 90, 360]]) {
      for (let x = 0; x <= W; x += 10) {
        const f = x / W, wob = Math.sin(f * 6 + t * (0.5 + k * 0.17) + k * 2) * amp + Math.sin(f * 15 - t * 0.9 + k) * amp * 0.3;
        const h = hgt * (0.55 + 0.45 * Math.sin(f * 9 + t * 0.7 + k * 3)), y = y0 + wob;
        const g = c.createLinearGradient(0, y - h, 0, y + 40); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.75, `rgba(${col},${0.2 * a})`); g.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = g; c.fillRect(x, y - h, 11, h + 40);
      }
    }
    c.restore();
  }
  function sky(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#040A1C'); g.addColorStop(0.6, '#07142A'); g.addColorStop(1, '#0B1E33');
    c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
    c.save(); c.globalAlpha = 0.9; c.drawImage(stars, 0, 0); c.restore();
    const hz = surfY(t); if (hz > 0 && hz < H + 600) { const hg = c.createLinearGradient(0, hz - 520, 0, hz); hg.addColorStop(0, 'rgba(60,140,170,0)'); hg.addColorStop(1, `rgba(70,160,180,${0.38 * smooth(0.4, 3, s(t))})`); c.fillStyle = hg; c.fillRect(0, hz - 520, W, 520); }
    aurora(c, t, smooth(0.4, 3, s(t)));
  }

  // grains in the rock: a fixed grid in metres, coarse to fine as the camera moves in
  function grains(c, t, top, bottom) {
    const sc = s(t), cell = 2 ** Math.round(Math.log2(46 / sc)), px = cell * sc;
    if (px < 20 || px > 90) return;
    const y0 = Math.max(top, 0), y1 = Math.min(bottom, H);
    const j0 = Math.floor(((y0 - surfY(t)) / sc) / cell), j1 = Math.ceil(((y1 - surfY(t)) / sc) / cell);
    c.save(); c.globalAlpha = 0.16;
    for (let j = j0; j <= j1; j++) {
      for (let i = 0; i < W / px + 1; i++) {
        const h = Math.sin(i * 127.1 + j * 311.7 + Math.log2(cell) * 17.3) * 43758.5453, f = h - Math.floor(h), g2 = Math.abs((h * 7.3) % 1);
        const x = i * px + f * px * 0.8, y = surfY(t) + (j + g2) * px;
        c.fillStyle = f > 0.5 ? '#000' : '#FFF'; c.globalAlpha = 0.08 + 0.12 * f;
        c.beginPath(); c.ellipse(x, y, px * (0.1 + 0.22 * f), px * (0.05 + 0.1 * g2), f * 3, 0, 7); c.fill();
      }
    }
    c.restore();
  }

  const round0 = (sc) => R * sc >= 1.5e6;
  function earth(c, t) {
    const sc = s(t), top = surfY(t), clipTop = round0(sc) ? Math.max(top, -200) : top, x0 = hx(t), Rp = R * sc;
    c.save();
    const round = Rp < 1.5e6;
    c.beginPath();
    if (round) c.arc(x0, top + Rp, Rp, 0, 7); else c.rect(-40, clipTop, W + 80, H * 4);
    // atmosphere glow just outside the rim
    if (round && Rp < 5000) { c.save(); c.shadowColor = 'rgba(110,190,255,0.8)'; c.shadowBlur = 30; c.fillStyle = '#10151F'; c.fill(); c.restore(); }
    c.clip();
    c.fillStyle = '#4A2A26'; c.fillRect(-40, clipTop, W + 80, H * 4);
    // the bands of rock
    const a = smooth(0.004, 0.02, sc);
    if (a > 0) {
      c.save(); c.globalAlpha = a;
      for (const bd of bands) {
        const y = top + bd.d * sc, h = bd.th * sc;
        if (y > H + 40 || y + h < -40 || h < 0.6) continue;
        c.fillStyle = rock(bd.d + bd.th / 2, bd.jit);
        const amp = Math.min(h * 0.1, 22);
        c.beginPath(); c.moveTo(-40, y);
        for (let x = -40; x <= W + 40; x += 40) c.lineTo(x, y + Math.sin(x * 0.006 + bd.ph) * amp);
        c.lineTo(W + 40, y + h + 2); c.lineTo(-40, y + h + 2); c.fill();
      }
      c.restore();
      grains(c, t, top, H);
    }
    // inside the planet, once it is small enough to see
    const ci = smooth(0.0004, 0.00012, sc);
    if (ci > 0 && round) {
      c.save(); c.globalAlpha = ci;
      const cy = top + Rp;
      for (const [rad, col] of [[R * 0.9, '#7C2D1E'], [3480000, '#E8741F'], [1220000, '#FFD98A']]) { c.fillStyle = col; c.beginPath(); c.arc(x0, cy, rad * sc, 0, 7); c.fill(); }
      const rg = c.createRadialGradient(x0, cy, 0, x0, cy, Rp); rg.addColorStop(0, 'rgba(255,230,160,0.25)'); rg.addColorStop(0.7, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.5)');
      c.fillStyle = rg; c.fillRect(x0 - Rp, cy - Rp, Rp * 2, Rp * 2);
      c.restore();
    }
    // the sun-side shading toward the surface
    c.restore();
    if (round && Rp < 5000) { c.save(); c.strokeStyle = 'rgba(150,210,255,0.8)'; c.lineWidth = 3; c.beginPath(); c.arc(x0, top + Rp, Rp, 0, 7); c.stroke(); c.restore(); }
  }

  const pine = [[-330, 12], [-250, 16], [-170, 10], [-110, 15], [70, 14], [130, 11], [220, 17], [310, 13], [-60, 9], [390, 15], [-420, 14]];
  function rig(c, t) {
    const sc = s(t), a = smooth(0.12, 0.9, sc);
    if (a <= 0) return;
    const x0 = hx(t), y0 = surfY(t);
    c.save(); c.globalAlpha = a;
    // snow bank under the ground line, then the dark spruces
    for (const [dx, h] of pine) S.tree(c, x0 + dx * sc, y0 + 1.5 * sc, sc, h, '#0C1624');
    c.translate(x0, y0); c.scale(sc, sc);
    c.fillStyle = '#16263A';
    // the derrick: a tall lattice tower, its legs and braces
    const hw = 6;
    c.beginPath(); c.moveTo(-hw, 0); c.lineTo(-1.6, -46); c.lineTo(1.6, -46); c.lineTo(hw, 0); c.lineTo(hw - 0.9, 0); c.lineTo(1.0, -44); c.lineTo(-1.0, -44); c.lineTo(-hw + 0.9, 0); c.fill();
    c.strokeStyle = '#2A4262'; c.lineWidth = 0.5; c.beginPath();
    for (let y = 0; y > -44; y -= 5.5) { const w1 = lerp(hw - 0.5, 1.4, -y / 46), w2 = lerp(hw - 0.5, 1.4, (-y + 5.5) / 46); c.moveTo(-w1, y); c.lineTo(w2, y - 5.5); c.moveTo(w1, y); c.lineTo(-w2, y - 5.5); c.moveTo(-w1, y); c.lineTo(w1, y); }
    c.stroke();
    c.fillRect(-2.2, -49, 4.4, 3.2); c.fillRect(-0.3, -53, 0.6, 4);
    // the work shed, with lit windows
    c.fillRect(11, -9, 22, 9); c.fillRect(-34, -6, 18, 6); c.fillRect(13, -12.5, 7, 3.5);
    c.fillStyle = '#FFCF7A'; for (let i = 0; i < 4; i++) c.fillRect(14 + i * 4.5, -6.5, 2.3, 2.6); c.fillRect(-31, -4, 2.2, 2.2); c.fillRect(-27, -4, 2.2, 2.2);
    // the aircraft warning light, blinking
    if (Math.sin(t * 5) > 0.2) { c.fillStyle = '#FF4B3E'; c.beginPath(); c.arc(0, -53.4, 0.6, 0, 7); c.fill(); }
    c.restore();
    K.glow(c, x0, y0 - 52 * sc, 120 * sc * 0.4 + 30, '#FF4B3E', 0.12 * a * (Math.sin(t * 5) > 0.2 ? 1 : 0.2));
    K.glow(c, x0 + 22 * sc, y0 - 5 * sc, 36 * sc, '#FFB65C', 0.3 * a);
  }

  function hole(c, t) {
    const sc = s(t), x0 = hx(t), y0 = surfY(t), y1 = yOf(HOLE, t), far = 1 - smooth(0.004, 0.03, sc);
    const w = Math.max(WIDTH * sc, lerp(1.3, 3.2, far), sc < 0.5 ? 3.5 : 0);
    const top = Math.max(y0, -20), bot = Math.min(y1, H + 20);
    if (bot <= top) return;
    // the hole, very dark with a faint rim; far away it is a bright scratch so the eye can find it
    const fz = smooth(0.003, 0.0004, sc);
    c.save();
    if (fz > 0) { c.globalAlpha = fz; c.fillStyle = C.yellow; c.fillRect(x0 - w, top, w * 2, Math.max(bot - top, 3)); c.globalAlpha = 1; }
    c.fillStyle = '#030204'; c.fillRect(x0 - w / 2, top, w, bot - top);
    if (w > 6) { c.strokeStyle = 'rgba(255,170,110,0.35)'; c.lineWidth = 2; c.strokeRect(x0 - w / 2, top, w, bot - top); }
    c.restore();
    // the bottom of the hole glows with the heat
    const hot = smooth(b.hot.start - 0.3, b.hot.start + 0.6, t) * (1 - smooth(b.stop.end, b.stop.end + 1.0, t));
    if (hot > 0 && y1 < H + 300 && sc > 0.05) {
      K.glow(c, x0, y1 - 20 * Math.min(sc, 1), Math.max(60, 3.5 * sc), '#FF6A1F', 0.65 * hot * (0.85 + 0.15 * Math.sin(t * 9)));
      K.glow(c, x0, y1, Math.max(120, 6 * sc), '#FF3B1A', 0.25 * hot);
    }
  }

  // the mountain and the towers, hung downward so they measure the hole
  function stack(c, t) {
    const a = smooth(b.stack.start - 0.1, b.stack.start + 0.3, t) * (1 - smooth(b.wide.start - 0.4, b.wide.start + 0.2, t)) * (t < zoomT ? 1 : 0);
    if (a <= 0) return;
    const sc = s(t), y0 = surfY(t), x0 = 520;
    const grow = ease.out(inv(b.stack.start, b.stack.start + 1.4, t));
    const mt = S.mountain(6000, EVEREST, 11);
    c.save(); c.globalAlpha = a * 0.55; c.translate(x0, y0); c.scale(sc, -sc * grow);
    c.fillStyle = '#9DB4D8'; c.fill(mt.body); c.fillStyle = '#EAF2FF'; c.fill(mt.cap); c.restore();
    for (let k = 0; k < 4; k++) {
      const d = EVEREST + BURJ * k, g = smooth(b.stack.start + 1.3 + k * 0.28, b.stack.start + 1.6 + k * 0.28, t);
      if (g <= 0) continue;
      c.save(); c.translate(x0, y0 + d * sc); c.scale(1, -1); S.silhouette(c, S.burj, 0, 0, sc, { fill: k % 2 ? '#7FD0FF' : '#FFD426', alpha: a * g }); c.restore();
    }
  }

  let later = [];
  const lab = (...a) => later.push((c) => text(c, ...a));
  function draw(c, t) {
    later = [];
    c.translate(...K.shake(t, b.deep.start + 2.1, 16));
    c.translate(11 * Math.sin(t * 1.1), 9 * Math.cos(t * 0.8)); // a slow handheld drift keeps every hold alive
    sky(c, t);
    earth(c, t);
    rig(c, t);
    stack(c, t);
    hole(c, t);
    K.drawTape(c, { y0: surfY(t), scale: s(t), dir: -1 });
  }

  function overlay(c, t) {
    const sc = s(t), x0 = hx(t), y1 = yOf(HOLE, t);
    // the depth readout
    const g = smooth(b.deep.start, b.deep.start + 0.3, t) * (1 - smooth(zoomT - 0.3, zoomT, t)) * (1 - smooth(b.hot.start + 0.1, b.hot.start + 0.4, t) * (1 - smooth(b.stop.end - 0.1, b.stop.end + 0.5, t)));
    const D = clamp(cam(t) - 0, 0, HOLE);
    if (g > 0) {
      text(c, 'DEPTH', 594, 150, { font: 'A800', size: 46, alpha: g * 0.9, stroke: 12, track: 2 });
      text(c, `${num(Math.round(D))} m`, 594, 250, { font: 'A900', size: 104, fill: C.yellow, alpha: g, stroke: 20, track: -2 });
    }
    // 12,262 m flag at the bottom of the hole
    const f1 = smooth(b.deep.start + 2.0, b.deep.start + 2.4, t) * (1 - smooth(b.stack.end, b.stack.end + 0.4, t));
    if (f1 > 0 && y1 < 1420) K.drawFlag(c, y1, '12,262 m', '7.6 miles', { alpha: f1, to: x0 - 8, dy: -70 });
    // the stack labels
    const a = smooth(b.stack.start + 0.4, b.stack.start + 0.8, t) * (1 - smooth(b.wide.start - 0.4, b.wide.start + 0.1, t)) * (t < zoomT ? 1 : 0);
    if (a > 0) {
      const y0 = surfY(t), ye = y0 + EVEREST * sc, yb = y0 + (EVEREST + BURJ * 4) * sc;
      text(c, 'EVEREST', 400, y0 + 4150 * sc * 0.5 + 60, { size: 48, fill: '#EAF2FF', alpha: a, stroke: 10, track: 2 });
      text(c, '8,849 m', 400, y0 + 4150 * sc * 0.5 + 112, { font: 'B700', size: 46, alpha: a, stroke: 10 });
      const b4 = smooth(b.stack.start + 2.4, b.stack.start + 2.8, t) * a;
      text(c, '4 × BURJ KHALIFA', 560, (ye + yb) / 2 + 6, { font: 'B700', size: 38, fill: C.yellow, align: 'left', alpha: b4, stroke: 10, track: 1 });
      text(c, '4 × 828 = 3,312 m', 560, (ye + yb) / 2 + 48, { font: 'B600', size: 36, align: 'left', alpha: b4, stroke: 10 });
      const sh = smooth(b.stack.start + 3.0, b.stack.start + 3.4, t) * a;
      text(c, '(hole line drawn wider than life)', 560, 1400, { font: 'B600', size: 30, fill: '#C9CFDC', alpha: a * 0.9, stroke: 8 });
      if (sh > 0) { text(c, 'STILL 101 m SHORT', 840, y1 - 46, { size: 42, fill: C.red, align: 'right', alpha: sh, stroke: 10 }); }
    }
    // how thin: a metre rule beside the hole
    const w = smooth(b.wide.start + 1.3, b.wide.start + 1.8, t) * (1 - smooth(b.stop.start + 0.1, b.stop.start + 0.5, t));
    if (w > 0 && sc > 100) {
      const yb = y1 - 150 * 0 - 330, m = sc;
      c.save(); c.globalAlpha = w; c.strokeStyle = C.cyan; c.lineWidth = 6;
      c.beginPath(); c.moveTo(x0 - 0.115 * sc, yb); c.lineTo(x0 + 0.115 * sc, yb); c.stroke();
      for (const x of [x0 - 0.115 * sc, x0 + 0.115 * sc]) { c.beginPath(); c.moveTo(x, yb - 16); c.lineTo(x, yb + 16); c.stroke(); }
      c.strokeStyle = C.yellow; c.beginPath(); c.moveTo(x0 + 0.115 * sc - m, yb - 130); c.lineTo(x0 + 0.115 * sc, yb - 130); c.stroke();
      for (const x of [x0 + 0.115 * sc - m, x0 + 0.115 * sc]) { c.beginPath(); c.moveTo(x, yb - 146); c.lineTo(x, yb - 114); c.stroke(); }
      c.restore();
      text(c, '23 cm', x0, yb - 34, { size: 56, fill: C.cyan, alpha: w, stroke: 12 });
      text(c, '1 METRE', x0 + 0.115 * sc - m / 2, yb - 160, { size: 44, fill: C.yellow, alpha: w, stroke: 10, track: 1 });
      const r2 = smooth(b.wide.end - 0.8, b.wide.end - 0.4, t) * w;
      text(c, '53,000× DEEPER THAN WIDE', 560, 1330, { font: 'B800', size: 50, fill: C.white, alpha: r2, stroke: 12, track: 1 });
    }
    // the heat
    const h = smooth(b.hot.start + 0.2, b.hot.start + 0.6, t) * (1 - smooth(b.stop.end - 0.1, b.stop.end + 0.5, t));
    if (h > 0) {
      text(c, '180 °C', 580, 250, { font: 'A900', size: 150, fill: '#FF7A2E', alpha: h, stroke: 24, track: -2 });
      text(c, 'WATER BOILS AT 100 °C', 580, 322, { font: 'B800', size: 42, fill: '#FFE1C2', alpha: h, stroke: 10, track: 1 });
    }
    // the whole Earth
    const ez = smooth(b.centre.start, b.centre.start + 0.5, t) * (1 - smooth(upT - 0.2, upT + 0.2, t));
    if (ez > 0 && t >= zoomT) {
      const top = surfY(t), cyE = top + R * sc;
      c.save(); c.globalAlpha = ez; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; c.setLineDash([12, 10]);
      c.beginPath(); c.moveTo(x0 + 26, top + 10); c.lineTo(x0 + 26, cyE); c.stroke(); c.restore();
      text(c, '6,371 km', x0 + 46, (top + cyE) / 2 - 30, { size: 54, fill: C.white, align: 'left', alpha: ez, stroke: 12 });
      text(c, 'TO THE CENTRE', x0 + 46, (top + cyE) / 2 + 14, { font: 'B700', size: 36, align: 'left', alpha: ez, stroke: 10, track: 1 });
    }
    const sz = smooth(b.scratch.start + 0.2, b.scratch.start + 0.7, t) * (1 - smooth(upT - 0.2, upT + 0.2, t));
    if (sz > 0 && t >= zoomT) {
      const top = surfY(t);
      c.save(); c.globalAlpha = sz; c.strokeStyle = C.yellow; c.lineWidth = 5; c.beginPath(); c.arc(x0, top + HOLE * sc / 2, 48 + 6 * Math.sin(t * 6), 0, 7); c.stroke();
      c.lineWidth = 4; c.beginPath(); c.moveTo(x0 + 48, top + HOLE * sc / 2 - 20); c.lineTo(x0 + 150, top - 34); c.stroke(); c.restore();
      text(c, 'THE HOLE', x0 + 160, top - 74, { font: 'B800', size: 44, fill: C.yellow, align: 'left', alpha: sz, stroke: 10, track: 1 });
      text(c, '12.3 km deep', x0 + 160, top - 28, { font: 'B700', size: 36, align: 'left', alpha: sz, stroke: 10 });
      text(c, '0.19%', x0, 1130, { font: 'A900', size: 170, fill: C.yellow, alpha: sz, stroke: 26, track: -2 });
      text(c, 'OF THE WAY TO THE CENTRE', x0, 1200, { font: 'B800', size: 40, alpha: sz, stroke: 10, track: 1 });
      text(c, '(hole drawn wider than life)', x0, 1262, { font: 'B600', size: 30, fill: '#C9CFDC', alpha: sz * 0.9, stroke: 8 });
    }
    later.forEach((f) => f(c));
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 33, gain: 0.7 }, { t: b.deep.start - 0.5, type: 'riser', d: 0.55, note: 40, gain: 0.5 },
    { t: b.deep.start + 0.2, type: 'whoosh', d: 2.0, peak: 0.8, up: false, lo: 120, hi: 3000, gain: 0.85 }, { t: b.deep.start + 2.1, type: 'impact', size: 1.2, gain: 0.9 },
    { t: b.deep.start + 2.2, type: 'chime', note: 69, chord: [0, 7, 12], gain: 0.5 }, { t: b.stack.start + 0.1, type: 'riser', d: 1.2, note: 38, gain: 0.5 },
    { t: b.stack.start + 1.4, type: 'tick', gain: 0.6 }, { t: b.stack.start + 1.7, type: 'tick', gain: 0.6 }, { t: b.stack.start + 2.0, type: 'tick', gain: 0.6 }, { t: b.stack.start + 2.3, type: 'tick', gain: 0.6 },
    { t: b.stack.start + 3.0, type: 'pop', pitch: 0.9, gain: 0.5 }, { t: b.wide.start + 0.4, type: 'whoosh', d: 1.4, peak: 0.6, up: false, lo: 150, hi: 2500, gain: 0.7 },
    { t: b.wide.start + 1.7, type: 'impact', size: 0.7, gain: 0.7 }, { t: b.hot.start, type: 'riser', d: 0.9, note: 36, gain: 0.7 }, { t: b.hot.start + 0.9, type: 'impact', size: 1.4, gain: 0.9 },
    { t: b.zoom.start - 0.3, type: 'riser', d: 0.8, note: 41, gain: 0.5 }, { t: b.zoom.start + 0.1, type: 'whoosh', d: 4.5, peak: 0.55, up: true, lo: 100, hi: 2800, gain: 0.8 },
    { t: b.scratch.start + 0.2, type: 'sonar', note: 76, d: 3, gain: 0.7 }, { t: b.never.start, type: 'chime', note: 62, chord: [0, 3, 7, 12], gain: 0.6 },
    { t: upT, type: 'whoosh', d: T - upT, peak: 0.7, up: false, lo: 100, hi: 3000, gain: 0.8 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.2, drums: 0 }, { t: b.deep.start, pad: 0.9, bass: 0.8, arp: 0.5, drums: 0.5 }, { t: b.wide.start, pad: 1, bass: 0.5, arp: 0.4, drums: 0 },
    { t: b.hot.start, pad: 1.1, bass: 1, arp: 0.6, drums: 0.7 }, { t: b.zoom.start, pad: 1, bass: 0.4, arp: 0.5, drums: 0 }, { t: b.scratch.start, pad: 0.9, bass: 0.6, arp: 0.3, drums: 0.3 },
    { t: b.never.start, pad: 0.7, bass: 0, arp: 0, drums: 0 },
  ];
  const shutter = (t) => {
    let v = 0;
    for (const D of [30, 300, 3000, HOLE]) v = Math.max(v, Math.abs(yOf(D, t + 0.008) - yOf(D, t - 0.008)) / 0.016 / 60);
    return v < 2.5 ? 1 : clamp(Math.ceil(v / 2), 3, 10);
  };
  return { draw, overlay, cues, sections, captions: { y: 1476, x: 575, size: 92, max: 830 }, shutter };
}

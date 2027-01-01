// Starship (stacked, V3) against the Saturn V and the Statue of Liberty, all drawn at one true height scale, at a coastal launch site before dawn.
// Sources: Starship V3 full stack 124.4 m / 408 ft, ship ~52 m (Space.com, "How SpaceX's new Starship V3 differs"; Scientific American: 124 m);
// Saturn V 110.6 m / 363 ft with Apollo on top (NASA Solar System "10 things we love: Saturn V"); Statue of Liberty ground to torch 305 ft 1 in = 92.99 m,
// base to torch 46.05 m, heel to top of head 33.86 m (National Park Service, Statue Statistics). Differences: 124.4-110.6 = 13.8 m; 124.4-93 = 31.4 m.
// Saturn V stage heights (S-IC 42.1 m, S-II 24.9 m, S-IVB 17.8 m) and diameters (10.1 m, 6.6 m) are NASA's; Starship diameter 9 m (SpaceX).
import { Path2D } from '@napi-rs/canvas';
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text } = K;
const STAR = 124.4, SAT = 110.6, LIB = 92.99;
const XL = 250, XS = 505, XT = 745; // Liberty, Saturn V, Starship

const P = (f) => { const p = new Path2D(); f(p); p.closePath(); return p; };
const up = (p, pts) => pts.forEach(([x, h], i) => (i ? p.lineTo(x, -h) : p.moveTo(x, -h)));

// ---- shapes, metres, y up ----
const liberty = P((p) => {
  up(p, [[-19, 0], [-19, 7], [-13.5, 7], [-13.5, 46], [-11, 47], [-11, 55], [-6.5, 55], [-5, 62], [-6, 70], [-3.6, 74], [-3.2, 76], [-3.4, 78], [-2.6, 80.5], [-1.6, 79.2], [-0.8, 81], [0.2, 79.6], [1.4, 81], [2, 79.2], [3.2, 80.2], [3.6, 77], [3.4, 74.5], [5, 73], [6.2, 78], [7.2, 86], [7.6, 88], [6.2, 88.2], [6.4, 92], [8, 92.99], [9.6, 91], [9.4, 88.2], [8.6, 88], [8.8, 86], [7.8, 77], [6.4, 71.5], [8, 66], [7, 55], [11, 55], [11, 47], [13.5, 46], [13.5, 7], [19, 7], [19, 0]]);
  p.closePath(); p.moveTo(-8.5, 64); p.lineTo(-12, 68); p.lineTo(-10.8, 59); p.lineTo(-7.4, 59);
});
const saturn = P((p) => {
  up(p, [[-5.05, 0], [-5.05, 72.5], [-3.3, 76], [-3.3, 92.6], [-1.95, 93.2], [-1.95, 99.6], [-1.3, 102.2], [-0.4, 104.6], [-0.2, 110.6], [0.2, 110.6], [0.4, 104.6], [1.3, 102.2], [1.95, 99.6], [1.95, 93.2], [3.3, 92.6], [3.3, 76], [5.05, 72.5], [5.05, 0]]);
  p.closePath(); p.moveTo(-5.05, -1); p.lineTo(-9.4, 0); p.lineTo(-9.4, -1); p.lineTo(-5.05, -14); // a fin on each side
  p.moveTo(5.05, -1); p.lineTo(9.4, 0); p.lineTo(9.4, -1); p.lineTo(5.05, -14);
});
const starship = P((p) => {
  const R = 4.5;
  up(p, [[-R, 0], [-R, 72.4], [-R, 113.2], [-3.9, 117], [-2.8, 120.6], [-1.3, 123.3], [0, STAR], [1.3, 123.3], [2.8, 120.6], [3.9, 117], [R, 113.2], [R, 72.4], [R, 0]]);
  p.closePath(); // grid fins on the booster, flaps on the ship
  p.moveTo(-R, -69); p.lineTo(-R - 3.2, -69); p.lineTo(-R - 3.2, -66.2); p.lineTo(-R, -66.2);
  p.moveTo(R, -69); p.lineTo(R + 3.2, -69); p.lineTo(R + 3.2, -66.2); p.lineTo(R, -66.2);
  p.moveTo(-R, -112); p.lineTo(-R - 3.6, -111); p.lineTo(-R - 3.6, -104); p.lineTo(-R, -104);
  p.moveTo(R, -112); p.lineTo(R + 3.6, -111); p.lineTo(R + 3.6, -104); p.lineTo(R, -104);
  p.moveTo(-R, -76); p.lineTo(-R - 6, -72); p.lineTo(-R - 6, -62.5); p.lineTo(-R, -62.5);
  p.moveTo(R, -76); p.lineTo(R + 6, -72); p.lineTo(R + 6, -62.5); p.lineTo(R, -62.5);
});

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(21), stars = K.makeStars(7, 260);
  const vapor = Array.from({ length: 34 }, () => ({ h: 2 + r() * 60, ph: r(), side: r() < 0.5 ? -1 : 1, sz: 3 + r() * 5, v: 0.05 + r() * 0.06 }));
  const clouds = Array.from({ length: 7 }, () => ({ x: r() * 1600, h: 60 + r() * 110, w: 200 + r() * 260, v: 5 + r() * 9 }));
  const waves = Array.from({ length: 16 }, () => ({ x: r() * W, y: r(), w: 20 + r() * 50, ph: r() * 6 }));
  const tanks = [[60, 14, 9], [120, 20, 7], [980, 11, 12], [1040, 16, 9]]; // distant storage tanks, true size, not labelled

  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.4) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));
  let later = [];
  const label = (...a) => later.push((c) => text(c, ...a));

  // ---- camera: px per metre, and the screen row of the ground ----
  const tZoom = b.star.start + 0.15, tTops = b.wins.start + 0.1, tEnd = b.end.start - 0.1;
  const s = (t) => (1 + 0.004 * t) * kfLog(t, [[0, 21], [b.hook.end - 0.1, 22, 'inOut'], [tZoom, 22, 'inOut'], [tZoom + 1.25, 9.3, 'inOut'], [tTops, 9.5, 'inOut'], [tTops + 1.3, 16, 'inOut'], [b.short.end + 0.3, 16.6, 'inOut'], [tEnd, 17, 'inOut'], [tEnd + 1.6, 22, 'inOut'], [T, 22.4, 'linear']]);
  const gy = (t) => 14 * Math.sin(t * 0.8) + kf(t, [[0, 1380], [b.hook.end - 0.1, 2850, 'inOut'], [tZoom, 2850, 'inOut'], [tZoom + 1.25, 1430, 'inOut'], [tTops, 1438, 'inOut'], [tTops + 1.3, 2700, 'inOut'], [b.short.end + 0.3, 2750, 'inOut'], [tEnd, 2760, 'inOut'], [tEnd + 1.6, 1380, 'inOut'], [T, 1372, 'linear']]);
  const yOf = (h, t) => gy(t) - h * s(t);
  const worldShift = (t) => kf(t, [[0, 0], [tTops, 0], [tTops + 1.3, 0]]);

  // the stack-ups
  const libIn = b.lib.start + 0.1, satIn = b.sat.start + 0.1;
  const libDrop = (t) => ease.outBounce(inv(libIn, libIn + 1.0, t));
  const satRise = (t) => ease.out(inv(satIn, satIn + 1.1, t));

  function sky(c, t) {
    const g = c.createLinearGradient(0, yOf(260, t), 0, yOf(0, t));
    g.addColorStop(0, '#0B1433'); g.addColorStop(0.45, '#3B3A78'); g.addColorStop(0.8, '#C2667F'); g.addColorStop(1, '#FFB27A');
    c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
    // above 260 m, and the gap beyond the gradient
    c.fillStyle = '#0B1433'; c.fillRect(-40, -40, W + 80, Math.max(0, yOf(260, t)) + 40);
    const top = yOf(0, t);
    c.save(); c.globalAlpha = clamp((top - 500) / 1500) * 0.9; c.drawImage(stars, 0, Math.min(0, top - 1500) * 0 - 0, W, H); c.restore();
    K.glow(c, 240, top - 20, 620, '#FFC58A', 0.5); K.glow(c, 240, top - 10, 200, '#FFE6B8', 0.55);
    c.save(); c.fillStyle = 'rgba(255,190,170,0.22)';
    for (const k of clouds) { const x = (k.x + t * k.v) % 1700 - 300, y = yOf(k.h, t); c.beginPath(); c.ellipse(x, y, k.w, k.w * 0.07, 0, 0, 7); c.ellipse(x + k.w * 0.4, y - k.w * 0.04, k.w * 0.5, k.w * 0.06, 0, 0, 7); c.fill(); }
    c.restore();
  }
  function ground(c, t) {
    const y0 = yOf(0, t), sc = s(t);
    if (y0 > H + 20) return;
    // sea, then sand flats, tanks on the horizon
    c.fillStyle = '#2B3868'; c.fillRect(-40, y0 - 5 * sc * 0.12 - 14, W + 80, 40);
    c.save(); c.fillStyle = 'rgba(255,200,150,0.5)';
    for (const w of waves) { const x = (w.x + Math.sin(t * 0.5 + w.ph) * 12); c.fillRect(x, y0 - 12 + w.y * 8, w.w, 2); }
    c.restore();
    for (const [x, h, wd] of tanks) { c.fillStyle = '#1A1B36'; c.fillRect(x - wd * sc * 0.5, y0 - h * sc, wd * sc, h * sc); c.beginPath(); c.ellipse(x, y0 - h * sc, wd * sc * 0.5, wd * sc * 0.12, 0, Math.PI, 0); c.fill(); }
    const g = c.createLinearGradient(0, y0, 0, y0 + 260); g.addColorStop(0, '#3A2F3C'); g.addColorStop(0.05, '#221B27'); g.addColorStop(1, '#0C0910');
    c.fillStyle = g; c.fillRect(-40, y0, W + 80, H - y0 + 60);
    // the concrete pad under all three
    c.fillStyle = '#4D4455'; c.fillRect(-40, y0, W + 80, 3 * sc * 0.3 + 5);
    c.save(); c.globalAlpha = 0.25; c.fillStyle = '#FFC08A'; c.fillRect(-40, y0, W + 80, 4); c.restore();
  }
  function steel(c, t, x, h, fill, rim, a = 1) { /* placeholder to keep the call sites short */ }

  function draw(c, t) {
    later = [];
    const sc = s(t), y0 = yOf(0, t);
    sky(c, t); ground(c, t);

    // ---- Liberty (behind) ----
    const ld = libDrop(t);
    if (t > libIn) {
      const lift = (1 - ld) * 150 * (1 - 0) ;
      const ly = y0 - lift * sc;
      S.silhouette(c, liberty, XL, ly, sc, { fill: '#2F7266', rim: '#FFC08A', rimSide: 1, rimPx: 2.5, alpha: smooth(libIn, libIn + 0.15, t) });
      c.save(); c.globalAlpha = smooth(libIn, libIn + 0.15, t); c.fillStyle = '#6A5F6B'; c.fillRect(XL - 19 * sc, ly - 7 * sc, 38 * sc, 7 * sc); c.fillRect(XL - 13.5 * sc, ly - 46 * sc, 27 * sc, 39 * sc);
      c.fillStyle = 'rgba(20,10,40,0.35)'; c.fillRect(XL, ly - 46 * sc, 13.5 * sc, 46 * sc); c.fillStyle = '#FFC08A'; c.fillRect(XL - 13.5 * sc, ly - 46 * sc, 27 * sc, Math.max(2, 0.25 * sc)); c.restore();
      // the torch lit
      K.glow(c, XL + 8.7 * sc, ly - 91 * sc, 70 + 6 * sc, '#FFCF70', 0.55 * smooth(libIn + 0.8, libIn + 1.2, t));
    }
    // ---- Saturn V ----
    if (t > satIn) {
      const k = satRise(t);
      c.save(); c.translate(XS, y0); c.scale(1, Math.max(0.001, k)); // stacks up from the pad
      S.silhouette(c, saturn, 0, 0, sc, { fill: '#D9D6E3', rim: '#FFD2A0', rimSide: 1, rimPx: 3, alpha: 1 });
      // black bands and the S-IC / S-II / S-IVB joints
      c.fillStyle = '#1B1A24';
      for (const [h0, h1] of [[8, 16], [30, 42.1], [60, 66], [74, 76]]) c.fillRect(-5.05 * sc, -h1 * sc, 10.1 * sc, (h1 - h0 > 0 ? (h1 - h0) : 2) * sc * (h0 === 30 ? 0.55 : 0.4));
      c.fillStyle = 'rgba(20,14,40,0.45)'; c.fillRect(0, -72.5 * sc, 5.05 * sc, 72.5 * sc); // the shaded side
      c.restore();
    }
    // ---- Starship ----
    {
      c.save(); c.translate(XT, y0);
      S.silhouette(c, starship, 0, 0, sc, { fill: '#8E93A8', rim: '#FFD2A0', rimSide: 1, rimPx: 3, alpha: 1 });
      const m = c.createLinearGradient(-4.5 * sc, 0, 4.5 * sc, 0); m.addColorStop(0, 'rgba(255,255,255,0.22)'); m.addColorStop(0.4, 'rgba(255,255,255,0)'); m.addColorStop(1, 'rgba(10,8,30,0.5)');
      c.fillStyle = m; c.fillRect(-4.5 * sc, -113.2 * sc, 9 * sc, 113.2 * sc);
      // weld lines and the booster / ship joint
      c.strokeStyle = 'rgba(20,20,40,0.35)'; c.lineWidth = Math.max(1, 0.12 * sc);
      for (let h = 3; h < 113; h += 3.1) { c.beginPath(); c.moveTo(-4.5 * sc, -h * sc); c.lineTo(4.5 * sc, -h * sc); c.stroke(); }
      c.fillStyle = '#1B1D2E'; c.fillRect(-4.5 * sc, -73 * sc, 9 * sc, 1.2 * sc);
      c.restore();
      // cold vapour venting off the tanks
      c.save();
      for (const v of vapor) {
        const ph = (v.ph + t * v.v) % 1, h = v.h + ph * 24, x = XT + v.side * (4.6 * sc + ph * 26 * sc * 0.25 + Math.sin(t + v.ph * 9) * 2);
        K.glow(c, x, y0 - h * sc, v.sz * sc * (0.5 + ph), '#DDE6FF', 0.13 * Math.sin(Math.PI * ph));
      }
      c.restore();
    }
    // the person at the foot of it all, 1.75 m
    S.silhouette(c, S.person, XT + 6 * sc + 40, y0, sc, { fill: '#07060C', rim: '#FFC08A', rimSide: 1, rimPx: 2, alpha: 1 });

    // ---- height lines and labels ----
    const lineAt = (h, col, a, x0 = K.TAPE + 14, x1 = W) => { const y = yOf(h, t); if (a <= 0) return y; c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 3; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); c.restore(); return y; };
    const wide = 1 - smooth(tTops - 0.1, tTops + 0.5, t) ;
    const near = 1 - smooth(tZoom - 0.3, tZoom + 0.4, t);
    const sv = on(t, b.star.start + 1.6, 0.3) * wide;
    if (sv > 0) { lineAt(STAR, C.yellow, sv * 0.8, XT + 60, 880); const y = yOf(STAR, t); label('STARSHIP', XT, y - 66, { font: 'B700', size: 36, fill: C.yellow, alpha: sv, track: 1, stroke: 8 }); label('124 m', XT, y - 12, { font: 'A900', size: 56, alpha: sv, stroke: 12 }); }
    const lv = between(t, libIn + 1.2, 0.3, tTops - 0.1, 0.4);
    if (lv > 0) { const y = yOf(LIB, t); lineAt(LIB, '#7FE0F5', lv * 0.7, XL + 30, 880); label('LIBERTY', XL, y - 66, { font: 'B700', size: 36, fill: '#7FE0F5', alpha: lv, track: 1, stroke: 8 }); label('93 m', XL, y - 12, { font: 'A900', size: 56, alpha: lv, stroke: 12 }); }
    const tv = on(t, satIn + 1.2, 0.3) * wide;
    if (tv > 0) { const y = yOf(SAT, t); lineAt(SAT, '#FFB86B', tv * 0.7, XS + 30, 880); label('SATURN V', XS, y - 66, { font: 'B700', size: 36, fill: '#FFB86B', alpha: tv, track: 1, stroke: 8 }); label('111 m', XS, y - 12, { font: 'A900', size: 56, alpha: tv, stroke: 12 }); }
    // close shot on the tops: 14 m, then 31 m
    const wv = on(t, b.wins.start + 1.3, 0.3);
    if (wv > 0) {
      const ya = yOf(STAR, t), yb = yOf(SAT, t), yc = yOf(LIB, t), sh = 1 - smooth(b.short.start - 0.1, b.short.start + 0.3, t);
      lineAt(STAR, C.yellow, wv * 0.9, XL, 880); lineAt(SAT, '#FFB86B', wv * 0.9 * sh, XL, 880);
      const br = (y1, y2, col, x) => { c.save(); c.globalAlpha = wv; c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y1); c.lineTo(x, y2); c.moveTo(x - 18, y1); c.lineTo(x + 18, y1); c.moveTo(x - 18, y2); c.lineTo(x + 18, y2); c.stroke(); c.restore(); };
      if (sh > 0) { br(ya, yb, C.green, 900); label('14 m', 920, (ya + yb) / 2 + 20, { font: 'A900', size: 50, fill: C.green, align: 'left', alpha: wv * sh, stroke: 11 }); }
      const sv2 = on(t, b.short.start + 0.25, 0.3);
      if (sv2 > 0) { lineAt(LIB, '#7FE0F5', sv2 * 0.9, XL, 880); br(ya, yc, C.red, 900); label('31 m', 916, (ya + yc) / 2 + 20, { font: 'A900', size: 50, fill: C.red, align: 'left', alpha: sv2, stroke: 11 }); }
    }
    // a gull, for company
    const gx = kf(t, [[b.lib.start, -80], [b.short.end, 1160]]), gy2 = yOf(60, t) + 40 * Math.sin(t * 1.3), f = Math.sin(t * 9) * 9;
    if (t > b.lib.start && t < b.short.end && sc < 20) { c.save(); c.strokeStyle = '#1B1A2C'; c.lineWidth = 3; c.beginPath(); c.moveTo(gx - 18, gy2 - f); c.quadraticCurveTo(gx - 8, gy2 - 8, gx, gy2); c.quadraticCurveTo(gx + 8, gy2 - 8, gx + 18, gy2 - f); c.stroke(); c.restore(); }
    K.drawTape(c, { y0: y0, scale: sc, dir: 1 });
  }

  function overlay(c, t) {
    later.forEach((f) => f(c));
    const n = on(t, b.hook.start + 0.6, 0.3) * (1 - smooth(tZoom - 0.3, tZoom + 0.4, t));
    if (n > 0) { text(c, 'STARSHIP · 124 m', 594, 330, { font: 'A900', size: 64, fill: C.yellow, alpha: n, stroke: 14 }); }
    const e = on(t, b.end.start + 1.3, 0.3);
    if (e > 0) text(c, 'YOU: 1.75 m', 594, 1180, { font: 'A900', size: 54, fill: C.white, alpha: e, stroke: 12 });
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 33, gain: 0.7 }, { t: 0.05, type: 'whoosh', d: 2.2, peak: 0.5, up: true, lo: 150, hi: 2400, gain: 0.6 },
    { t: tZoom, type: 'whoosh', d: 1.2, peak: 0.6, up: false, lo: 200, hi: 2800, gain: 0.6 }, { t: b.star.start + 1.6, type: 'impact', size: 1.0, gain: 0.7 },
    { t: libIn + 0.95, type: 'impact', size: 1.0, gain: 0.8 }, { t: libIn + 1.2, type: 'tick', gain: 0.6 },
    { t: satIn, type: 'riser', d: 1.1, note: 40, gain: 0.5 }, { t: satIn + 1.1, type: 'impact', size: 0.9, gain: 0.7 }, { t: satIn + 1.2, type: 'tick', gain: 0.6 },
    { t: tTops, type: 'whoosh', d: 1.3, peak: 0.6, up: true, lo: 200, hi: 2600, gain: 0.6 }, { t: b.wins.start + 1.3, type: 'pop', pitch: 1.1, gain: 0.5 },
    { t: b.short.start + 0.25, type: 'impact', size: 1.1, gain: 0.8 }, { t: tEnd, type: 'whoosh', d: 1.6, peak: 0.6, up: false, lo: 150, hi: 2200, gain: 0.6 }, { t: b.end.start + 1.3, type: 'chime', note: 69, chord: [0, 3, 7, 12], gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.3, drums: 0 }, { t: b.star.start, pad: 0.9, bass: 0.6, arp: 0.5, drums: 0.5 }, { t: satIn, pad: 1, bass: 0.8, arp: 0.6, drums: 0.6 },
    { t: tTops, pad: 1, bass: 0.8, arp: 0.7, drums: 0.7 }, { t: b.end.start, pad: 0.8, bass: 0, arp: 0.2, drums: 0 },
  ];
  return {
    draw, overlay, cues, sections,
    captions: { y: 1476, x: 575, size: 92, max: 830 },
    shutter: (t) => { const v = Math.abs(gy(t + 0.008) - gy(t - 0.008)) / 0.016 / 60; return v < 2.5 ? 1 : clamp(Math.ceil(v), 3, 10); },
  };
}

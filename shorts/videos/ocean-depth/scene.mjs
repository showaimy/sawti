// One unbroken dive from the surface to the bottom of the Mariana Trench, depths to true scale.
// Burj Khalifa 828 m, deepest scuba dive 332.35 m, last sunlight ~1,000 m, Cuvier's beaked whale 2,992 m,
// Titanic wreck ~3,800 m, deepest fish filmed 8,336 m, Everest 8,849 m, Challenger Deep ~10,925 m, plastic bag 10,898 m.
import { Path2D } from '@napi-rs/canvas';
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text, num, rgba } = K;
const BOTTOM = 10925, BAG = 10898, FY = 760; // FY: the screen row the camera depth sits on

// small icons in screen pixels, nose right, centred on (0, 0)
const icon = (draw) => { const p = new Path2D(); draw(p); p.closePath(); return p; };
const whale = icon((p) => { p.moveTo(-60, -4); p.bezierCurveTo(-30, -22, 30, -24, 58, -10); p.bezierCurveTo(72, -6, 76, 2, 66, 6); p.bezierCurveTo(40, 14, -20, 16, -60, 6); p.lineTo(-86, 18); p.lineTo(-80, 0); p.lineTo(-90, -16); p.closePath(); p.moveTo(6, 10); p.lineTo(-4, 24); p.lineTo(14, 12); });
const fish = icon((p) => { p.moveTo(-34, 0); p.bezierCurveTo(-20, -16, 16, -18, 34, -6); p.bezierCurveTo(40, -2, 40, 4, 34, 8); p.bezierCurveTo(14, 18, -20, 14, -34, 0); p.lineTo(-52, -10); p.lineTo(-48, 0); p.lineTo(-52, 10); });
const ship = icon((p) => { // a broken bow, settled on the mud
  p.moveTo(-150, 0); p.lineTo(-150, -34); p.lineTo(-40, -36); p.lineTo(-40, -52); p.lineTo(60, -52); p.lineTo(60, -38); p.lineTo(140, -42); p.lineTo(176, -60); p.lineTo(170, -18); p.lineTo(150, 0);
  for (const x of [-120, -80]) { p.moveTo(x, -36); p.lineTo(x + 6, -76); p.lineTo(x + 26, -76); p.lineTo(x + 22, -36); }
});
const diver = icon((p) => { p.ellipse(28, -2, 9, 9, 0, 0, 7); p.moveTo(18, -6); p.lineTo(-30, -8); p.lineTo(-48, -14); p.lineTo(-52, -2); p.lineTo(-30, 4); p.lineTo(18, 6); p.moveTo(-10, -9); p.lineTo(-4, -18); p.lineTo(8, -18); p.lineTo(4, -8); });

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(11), snow = Array.from({ length: 220 }, () => ({ x: r() * W, y: r() * H, s: 0.6 + r() * 2.2, v: 0.3 + r(), a: 0.2 + r() * 0.6 }));
  const bubbles = Array.from({ length: 60 }, () => ({ x: 360 + r() * 560, d: r() * 900, s: 2 + r() * 7, w: r() * 6 }));
  const everest = S.mountain(9000, 8849, 11);
  const sunk = b.gone.start + 0.05, zoomBag = b.found.start - 0.1;

  // ---- camera: depth at row FY, and pixels per metre ----
  const cam = (t) => kf(t, [[0, -150], [b.sink.end - 0.3, -60, 'inOut'], [sunk, 420, 'inOut'], [b.diver.start + 0.4, 380, 'inOut'], [b.dark.start, 520, 'inOut'], [b.dark.end, 980, 'inOut'],
    [b.whale.start + 0.6, 2700, 'inOut'], [b.titanic.start, 3150, 'inOut'], [b.titanic.end, 3600, 'inOut'], [b.fish.start + 0.4, 7600, 'inOut'], [b.fish.end, 8200, 'inOut'],
    [b.everest.start + 0.6, 6000, 'inOut'], [b.everest.end, 6200, 'linear'], [b.bottom.start + 1.2, 10400, 'inOut'], [zoomBag, 10860, 'inOut'], [T, BOTTOM - 0.25, 'inOut']]);
  const scale = (t) => kfLog(t, [[0, 0.98], [b.sink.end - 0.3, 1.02, 'linear'], [sunk, 1.3, 'inOut'], [b.diver.start + 0.4, 1.45, 'inOut'], [b.dark.start, 1.25, 'inOut'], [b.dark.end, 0.72, 'inOut'],
    [b.whale.start + 0.6, 0.3, 'inOut'], [b.titanic.end, 0.26, 'inOut'], [b.fish.start + 0.4, 0.22, 'inOut'], [b.fish.end, 0.2, 'linear'],
    [b.everest.start + 0.6, 0.106, 'inOut'], [b.everest.end, 0.104, 'linear'], [b.bottom.start + 1.2, 0.5, 'inOut'], [zoomBag, 6, 'inOut'], [T, 520, 'inOut5']]);
  const yOf = (D, t) => FY + (D - cam(t)) * scale(t);

  // ---- water colour by depth ----
  const waterAt = (D) => K.ramp(D, [[0, '#2C86BE'], [60, '#1C5F98'], [200, '#0D3A6E'], [600, '#0A2551'], [1000, '#06142F'], [3000, '#030A1A'], [6000, '#02060F'], [11000, '#010207']]);
  function water(c, t, s) {
    const top = yOf(0, t);
    if (top > 0) { // a dusk sky above the surface
      const g = c.createLinearGradient(0, 0, 0, top); g.addColorStop(0, '#1A1F4E'); g.addColorStop(0.7, '#7C4A87'); g.addColorStop(1, '#F2905F');
      c.fillStyle = g; c.fillRect(-40, -40, W + 80, top + 40);
    }
    const g = c.createLinearGradient(0, Math.max(top, 0), 0, H);
    for (let i = 0; i <= 12; i++) { const y = lerp(Math.max(top, 0), H, i / 12); g.addColorStop(i / 12, waterAt(cam(t) + (y - FY) / s)); }
    c.fillStyle = g; c.fillRect(-40, Math.max(top, -40), W + 80, H + 80);
    const sea = yOf(BOTTOM, t); // the trench floor
    if (sea < H + 40) {
      const f = c.createLinearGradient(0, sea, 0, sea + 260); f.addColorStop(0, '#2A2433'); f.addColorStop(0.08, '#141019'); f.addColorStop(1, '#050407');
      c.fillStyle = f; c.fillRect(-40, sea, W + 80, H - sea + 60);
      c.save(); c.globalAlpha = 0.5; c.strokeStyle = '#6E6178'; c.lineWidth = 2; c.beginPath(); c.moveTo(-40, sea); c.lineTo(W + 40, sea); c.stroke(); c.restore();
    }
    return top;
  }
  function sunRays(c, t, top) {
    const a = 1 - smooth(-200, 900, cam(t) - 400);
    if (a <= 0 || top > H) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const x = 180 + i * 150 + Math.sin(t * 0.6 + i * 1.7) * 40, len = 1300, g = c.createLinearGradient(0, top, 0, top + len);
      g.addColorStop(0, `rgba(170,220,255,${0.13 * a})`); g.addColorStop(1, 'rgba(170,220,255,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - 30, top); c.lineTo(x + 30, top); c.lineTo(x + 140, top + len); c.lineTo(x - 10, top + len); c.fill();
    }
    c.restore();
  }
  function marineSnow(c, t) {
    const a = smooth(200, 1500, cam(t));
    if (a <= 0) return;
    c.save(); c.fillStyle = '#C9DAF0';
    for (const p of snow) { const y = (p.y + t * 40 * p.v - cam(t) * 0.02) % H; c.globalAlpha = p.a * a; c.beginPath(); c.arc(p.x + Math.sin(t + p.y) * 6, (y + H) % H, p.s, 0, 7); c.fill(); }
    c.restore();
  }

  // labels are drawn later, on the sharp overlay, never inside the motion-blurred pass
  let later = [];
  const label = (_c, ...a) => later.push((c) => text(c, ...a));
  // a dashed depth line with its name and value on the right
  function mark(c, t, D, name, value, a, col = '#BFD2FF') {
    const y = yOf(D, t);
    if (a <= 0 || y < 40 || y > 1460) return;
    c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 3; c.setLineDash([16, 12]);
    c.beginPath(); c.moveTo(K.TAPE + 14, y); c.lineTo(W, y); c.stroke(); c.restore();
    label(c, name, W - 34, y - 16, { font: 'B700', size: 38, fill: col, align: 'right', alpha: a, track: 1, stroke: 8 });
    label(c, value, W - 34, y + 42, { font: 'B600', size: 36, fill: C.white, align: 'right', alpha: a, stroke: 8 });
  }
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.4) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));

  function draw(c, t) {
    later = [];
    const s = scale(t), [sx, sy] = K.shake(t, sunk, 18);
    c.translate(sx, sy);
    const top = water(c, t, s);
    sunRays(c, t, top);

    // the tower goes under, base first, until its spire is at the waterline
    const base = kf(t, [[0.2, 30], [sunk, 828, 'in']]), bx = 620;
    S.silhouette(c, S.burj, bx, yOf(base, t), s, { fill: '#0B1530', rim: '#FF9E6B', rimSide: -1, rimPx: 2.5, alpha: 1 - smooth(b.whale.start, b.whale.start + 1, t) });
    S.windows(c, S.burj, bx, yOf(base, t), s, { w: 64, h: 770, seed: 8, dx: 8, dy: 13, density: 0.5, alpha: 1 - smooth(sunk - 0.4, sunk + 1.2, t) });
    if (top > -40 && top < H) { // the surface, and the splash when the tower drops
      c.save(); c.fillStyle = 'rgba(210,235,255,0.55)'; c.fillRect(-40, top - 2, W + 80, 4); c.restore();
      const sp = inv(sunk - 0.1, sunk + 1.4, t);
      if (sp > 0 && sp < 1) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(220,240,255,${0.8 * (1 - sp)})`; c.lineWidth = 8 * (1 - sp) + 1; c.beginPath(); c.ellipse(bx, top, 80 + sp * 520, 18 + sp * 40, 0, Math.PI, 0); c.stroke(); c.restore(); }
    }
    for (const p of bubbles) { // bubbles rising off the sinking tower
      const a = between(t, sunk - 0.9, 0.2, b.diver.end - 1);
      if (a <= 0) break;
      const D = p.d - (t - sunk + 1) * 120 * (0.6 + p.s / 10), y = yOf(Math.max(0, D), t);
      if (D > 0) { c.save(); c.globalAlpha = a * 0.6; c.strokeStyle = '#CFEFFF'; c.lineWidth = 2; c.beginPath(); c.arc(bx - 60 + (p.x - 640) * 0.3 + Math.sin(t * 3 + p.w) * 8, y, p.s, 0, 7); c.stroke(); c.restore(); }
    }

    // the diver, and half the tower for comparison
    const dv = between(t, b.diver.start + 0.5, 0.3, b.dark.end - 0.5);
    if (dv > 0) {
      const y = yOf(332.35, t);
      mark(c, t, 332.35, 'DEEPEST SCUBA DIVE', '332 m', dv, C.cyan);
      S.silhouette(c, diver, 380, y - 34, 1.6, { fill: '#E9F8FF', alpha: dv });
      const hv = between(t, b.diver.start + 2.4, 0.3, b.dark.start);
      if (hv > 0) { const y2 = yOf(414, t); c.save(); c.globalAlpha = hv; c.strokeStyle = C.yellow; c.lineWidth = 5; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(K.TAPE + 14, y2); c.lineTo(lerp(K.TAPE + 14, W - 40, ease.out(hv)), y2); c.stroke(); c.restore(); label(c, 'HALFWAY: 414 m', W - 34, y2 + 50, { size: 46, fill: C.yellow, align: 'right', alpha: hv, stroke: 10 }); }
    }
    mark(c, t, 1000, 'THE LAST SUNLIGHT', '1,000 m', between(t, b.dark.start + 0.9, 0.3, b.whale.end), '#FFD9A0');

    // the whale, on its record dive
    const wv = between(t, b.whale.start + 1.0, 0.3, b.titanic.end + 0.3);
    if (wv > 0) { const y = yOf(2992, t), x = lerp(300, 640, inv(b.whale.start, b.titanic.end, t)); mark(c, t, 2992, "CUVIER'S BEAKED WHALE", '2,992 m', wv); S.silhouette(c, whale, x, y - 40, 1.7, { fill: '#0E2140', rim: '#7FB8FF', rimSide: -1, rimPx: 3, alpha: wv }); }
    // the Titanic, sitting on the floor of the North Atlantic
    const tv = between(t, b.titanic.start + 0.3, 0.3, b.fish.start + 1);
    if (tv > 0) { const y = yOf(3800, t); mark(c, t, 3800, 'TITANIC', '3,800 m', tv); S.silhouette(c, ship, 560, y - 4, 1.4, { fill: '#1A120E', rim: '#E28A5A', rimSide: 1, rimPx: 3, alpha: tv }); K.glow(c, 560, y - 50, 260, '#5A90D0', 0.12 * tv); }
    // the deepest fish ever filmed
    const fv = between(t, b.fish.start + 1.2, 0.3, b.everest.start + 1);
    if (fv > 0) { const y = yOf(8336, t), x = 560 + Math.sin(t * 1.4) * 30; mark(c, t, 8336, 'DEEPEST FISH FILMED', '8,336 m', fv); K.glow(c, x, y - 40, 120, '#B7E6FF', 0.25 * fv); S.silhouette(c, fish, x, y - 40, 1.8, { fill: '#F2E7EC', alpha: fv }); }

    // Everest stood on the bottom: its summit is still 2 km under
    const ev = between(t, b.everest.start + 0.6, 0.5, b.bottom.start + 1.2, 0.6);
    if (ev > 0) {
      const rise = ease.out(inv(b.everest.start + 0.4, b.everest.start + 2.2, t)), foot = yOf(BOTTOM, t), sh = foot - 8849 * s * rise;
      c.save(); c.globalAlpha = ev; c.translate(600, foot); c.scale(s, s * rise); c.fillStyle = '#1D1D42'; c.fill(everest.body); c.fillStyle = '#C8C4E8'; c.fill(everest.cap); c.restore();
      const gap = smooth(b.everest.start + 2.4, b.everest.start + 2.8, t) * ev;
      if (gap > 0) {
        const y0 = yOf(0, t), y1 = sh;
        c.save(); c.globalAlpha = gap; c.strokeStyle = C.yellow; c.lineWidth = 5; c.beginPath(); c.moveTo(1000, Math.max(y0, 30)); c.lineTo(1000, y1); c.stroke();
        for (const y of [Math.max(y0, 30), y1]) { c.beginPath(); c.moveTo(980, y); c.lineTo(1020, y); c.stroke(); }
        c.restore();
        label(c, '2,076 m', 970, (Math.max(y0, 30) + y1) / 2 + 4, { size: 52, fill: C.yellow, align: 'right', alpha: gap, stroke: 10 });
        label(c, 'OF WATER ON TOP', 970, (Math.max(y0, 30) + y1) / 2 + 44, { font: 'B700', size: 32, align: 'right', alpha: gap, stroke: 8 });
      }
      label(c, 'EVEREST', 560, sh + 10, { font: 'B700', size: 38, fill: '#E9E6FF', align: 'right', alpha: ev * smooth(0.6, 1, rise), stroke: 8, track: 1 });
      label(c, '8,849 m', 560, sh + 54, { font: 'B600', size: 36, align: 'right', alpha: ev * smooth(0.6, 1, rise), stroke: 8 });
    }
    mark(c, t, BOTTOM, 'CHALLENGER DEEP', '10,925 m', between(t, b.bottom.start + 1.0, 0.3, zoomBag + 0.4) * (yOf(BOTTOM, t) < 1300 ? 1 : 0));

    // the bag, lying on the mud
    const bv = on(t, b.bottom.start + 2, 0.6);
    if (bv > 0) {
      const y = yOf(BAG, t), k = s, cx = 600;
      K.glow(c, cx, y - 0.2 * k, Math.max(60, 0.9 * k), '#9FD8FF', 0.18 * bv);
      c.save(); c.globalAlpha = bv * 0.9; c.translate(cx, yOf(BOTTOM - 0.02, t)); c.scale(k, k);
      // a slumped shopping bag: soft body, two handle loops, a few crumple lines
      const body = new Path2D();
      body.moveTo(-0.26, 0); body.bezierCurveTo(-0.3, -0.08, -0.2, -0.2, -0.17, -0.24); body.lineTo(0.15, -0.26); body.bezierCurveTo(0.2, -0.2, 0.31, -0.08, 0.27, 0); body.closePath();
      const g = c.createLinearGradient(0, -0.26, 0, 0); g.addColorStop(0, 'rgba(236,242,248,0.82)'); g.addColorStop(1, 'rgba(170,186,204,0.62)');
      c.fillStyle = g; c.fill(body); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 0.008; c.stroke(body);
      c.lineWidth = 0.022; c.strokeStyle = 'rgba(230,238,246,0.8)';
      for (const [x0, x1, h] of [[-0.15, -0.05, 0.13], [0.04, 0.13, 0.11]]) { c.beginPath(); c.moveTo(x0, -0.24); c.bezierCurveTo(x0 - 0.02, -0.24 - h, x1 + 0.02, -0.25 - h, x1, -0.25); c.stroke(); }
      c.lineWidth = 0.005; c.strokeStyle = 'rgba(120,136,156,0.7)';
      for (const [x0, y0, x1, y1] of [[-0.18, -0.06, -0.04, -0.16], [0.02, -0.04, 0.16, -0.18], [-0.08, -0.02, 0.06, -0.1]]) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + 0.03, (y0 + y1) / 2, x1, y1); c.stroke(); }
      c.restore();
    }
    marineSnow(c, t);
    K.drawTape(c, { y0: yOf(0, t), scale: s, dir: -1 });
  }

  function overlay(c, t) {
    later.forEach((f) => f(c));
    const D = clamp(cam(t), 0, BOTTOM);
    // the depth gauge, out of the way while Everest stands in the water
    const g = smooth(b.sink.start + 0.3, b.sink.start + 0.7, t) * (1 - smooth(b.everest.start + 0.2, b.everest.start + 0.6, t) + smooth(b.bottom.start + 0.6, b.bottom.start + 1.0, t));
    if (g > 0) {
      text(c, 'DEPTH', 594, 150, { font: 'A800', size: 46, alpha: g * 0.9, stroke: 12, track: 2 });
      text(c, `${num(Math.round(D))} m`, 594, 250, { font: 'A900', size: 104, fill: C.yellow, alpha: g, stroke: 20, track: -2 });
    }
    const bag = on(t, b.found.start + 0.5, 0.4);
    if (bag > 0) text(c, 'FOUND HERE, 10,898 m DOWN, IN 1998', 594, 1290, { font: 'B700', size: 44, fill: '#D6DBEC', alpha: bag, stroke: 10, track: 1 });
  }

  // ---- sound: few hits, layered, with air around them ----
  const cues = [
    { t: 0, type: 'drone', d: 6, note: 36, gain: 0.7 }, { t: sunk - 1.3, type: 'riser', d: 1.25, note: 43, gain: 0.5 }, { t: sunk, type: 'splash', gain: 1 }, { t: sunk + 0.02, type: 'impact', size: 1.1, gain: 0.8 },
    { t: sunk + 0.3, type: 'bubbles', d: 3, n: 40, gain: 0.9 }, { t: b.diver.start + 0.5, type: 'pop', pitch: 1.2, gain: 0.45 }, { t: b.diver.start + 2.4, type: 'tick', gain: 0.6 },
    { t: b.dark.start + 0.9, type: 'sonar', note: 79, gain: 0.8 }, { t: b.dark.end - 0.4, type: 'whoosh', d: 2.4, peak: 0.6, up: false, lo: 150, hi: 2400, gain: 0.7 }, { t: b.whale.start + 1.0, type: 'sonar', note: 74, d: 3.5, gain: 0.7 },
    { t: b.titanic.start + 0.3, type: 'impact', size: 0.9, gain: 0.7 }, { t: b.titanic.end, type: 'whoosh', d: 2.6, peak: 0.55, up: false, lo: 120, hi: 2000, gain: 0.7 }, { t: b.fish.start + 1.2, type: 'chime', note: 79, chord: [0, 7, 12], gain: 0.5 },
    { t: b.everest.start + 0.4, type: 'riser', d: 1.8, note: 38, gain: 0.6 }, { t: b.everest.start + 2.3, type: 'impact', size: 1.3, gain: 0.9 }, { t: b.bottom.start, type: 'drone', d: 6.5, note: 33, gain: 0.9 },
    { t: b.bottom.start + 0.2, type: 'whoosh', d: 2.4, peak: 0.7, up: false, lo: 100, hi: 1600, gain: 0.7 }, { t: b.found.start + 0.05, type: 'impact', size: 0.6, gain: 0.6 }, { t: b.found.start + 0.1, type: 'chime', note: 69, chord: [0, 3, 7, 12], gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.3, drums: 0 }, { t: sunk, pad: 0.9, bass: 0.8, arp: 0.6, drums: 0.5 }, { t: b.dark.start, pad: 1, bass: 0.6, arp: 0.4, drums: 0 },
    { t: b.whale.start, pad: 1, bass: 0.8, arp: 0.6, drums: 0.4 }, { t: b.everest.start, pad: 1, bass: 0, arp: 0.5, drums: 0 }, { t: b.everest.start + 2.3, pad: 1.1, bass: 1, arp: 0.7, drums: 0.7 },
    { t: b.bottom.start, pad: 0.9, bass: 0.5, arp: 0.2, drums: 0 }, { t: b.found.start, pad: 0.7, bass: 0, arp: 0, drums: 0 },
  ];
  return {
    draw, overlay, cues, sections,
    captions: { y: 1476, x: 575, size: 92, max: 830 },
    shutter: (t) => { const v = Math.abs(cam(t + 0.008) - cam(t - 0.008)) / 0.016 * scale(t) / 60; return v < 2.5 ? 1 : clamp(Math.ceil(v), 3, 10); },
  };
}

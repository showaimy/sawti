// The Sun against Earth: one zoom, one true scale. 1 world unit = 1 Earth radius.
// Earth equatorial diameter 12,756 km; Sun diameter about 1,392,700 km: 109 times wider (NASA Space Place "How big is the Sun"; NASA Sun Fact Sheet).
// Volume ratio about 1.3 million (NASA Sun Fact Sheet; Stanford Solar Center vital stats). 109.2^3 = 1.30 million. It is a volume ratio: real spheres leave gaps, so packed it is fewer (stated on screen).
// Planet diameters in Earth diameters (NASA planetary fact sheet): Mercury 0.38, Venus 0.95, Earth 1, Mars 0.53, Jupiter 11.2, Saturn 9.45 (without rings), Uranus 4.01, Neptune 3.88.
// Sun's share of the solar system's mass: 99.8% (NASA Sun facts / NASA Science).
// The distance between Earth and Sun (about 23,500 Earth radii) is NOT to scale: the two are drawn side by side, and the picture says so.
import * as K from '../../engine/lib/core.mjs';
import { createCanvas } from '@napi-rs/canvas';
import { drawPlanet, textureFrom, makeNoise, fbm } from '../../engine/lib/globe.mjs';

const { W, H, C, clamp, lerp, smooth, kf, kfLog, text, num, rgba } = K;
const SUN_R = 109.2, GAP = 3, EX = -(SUN_R + GAP + 1), CY = 760, K_END = 4.1;

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const day = await textureFrom(K.earthImage('earth-blue-marble.jpg'));
  const stars = K.makeStars(77, 700);
  // a tiny Earth for the many-Earths shots
  const spr = createCanvas(48, 48); drawPlanet(spr.getContext('2d'), { cx: 24, cy: 24, R: 22, tex: day, lon: 0.6, lat: 0.3, light: [0.2, 0.2, 1], ambient: 0.25, gain: 1.35, air: '#5DB4FF', airSize: 0.03 });
  // sun surface: granules, once
  const N = makeNoise(5), gran = createCanvas(540, 540), gc = gran.getContext('2d'), im = gc.createImageData(540, 540);
  for (let j = 0; j < 540; j++) for (let i = 0; i < 540; i++) { const v = fbm(N, i / 26, j / 26, 0.5, 4, 0.55), o = (j * 540 + i) * 4, m = 0.5 + v * 0.9; im.data[o] = 255; im.data[o + 1] = 200 + 40 * m; im.data[o + 2] = 90 + 70 * m; im.data[o + 3] = 90 + 80 * Math.abs(v); }
  gc.putImageData(im, 0, 0);
  // hex layer of Earths inside the Sun's disc at the final scale
  const d = 2 * K_END, dots = [];
  for (let r = 0, y = -SUN_R * K_END; y < SUN_R * K_END; y += d * 0.866, r++) for (let x = -SUN_R * K_END + (r % 2) * d / 2; x < SUN_R * K_END; x += d) if (Math.hypot(x, y) < SUN_R * K_END - d * 0.45) { const q = K.rng(dots.length + 3)(); dots.push({ x, y, q }); }
  dots.sort((a, p) => a.q - p.q);
  const dust = Array.from({ length: 40 }, (_, i) => { const r = K.rng(i + 5); return { x: r() * W, y: r() * H, s: 1 + r() * 2, a: 0.1 + r() * 0.25, v: 6 + r() * 14 }; });

  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const vis = (t, a, z, off, z2 = 0.3) => on(t, a, z) * (1 - smooth(off, off + z2, t));
  const k = (t) => kfLog(t, [[0, 262], [b.sun.start, 285, 'linear'], [b.wide.start - 0.35, K_END, 'inOut'], [b.fill.end + 0.2, K_END, 'linear'], [b.loop.start - 0.2, K_END * 1.04, 'linear'], [b.loop.start + 0.2, K_END * 1.04, 'inOut'], [T, 270, 'linear']]);
  const camx = (t) => kf(t, [[0, EX], [b.sun.start, EX, 'linear'], [b.wide.start - 0.35, 0, 'inOut'], [b.loop.start + 0.2, 0, 'linear'], [T - 0.05, EX, 'inOut']]);
  const sx = (wx, t) => 540 + (wx - camx(t)) * k(t), sy = (wy, t) => CY + wy * k(t);
  const progress = (t) => smooth(b.fill.start + 0.3, b.fill.end - 0.5, t);
  const counter = (t) => 1_300_000 * Math.pow(progress(t), 2.2);

  function sun(c, t) {
    const s = k(t), cx = sx(0, t), cy = sy(0, t), R = SUN_R * s;
    let g = c.createRadialGradient(cx, cy, R * 1.0, cx, cy, R * 1.12);
    g.addColorStop(0, 'rgba(255,170,70,0.7)'); g.addColorStop(0.3, 'rgba(255,120,40,0.25)'); g.addColorStop(1, 'rgba(255,90,20,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R * 1.12, 0, 7); c.fill();
    g = c.createRadialGradient(cx - R * 0.12, cy - R * 0.12, R * 0.05, cx, cy, R);
    g.addColorStop(0, '#FFF3C4'); g.addColorStop(0.55, '#FFC845'); g.addColorStop(0.88, '#FF8C1F'); g.addColorStop(1, '#C94A0E');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
    const sz = Math.min(R * 2, 1400) , o = (t * 6) % 40;
    c.globalAlpha = 0.55 * (1 - smooth(60, 260, s));
    if (c.globalAlpha > 0.01) c.drawImage(gran, cx - sz / 2 + o, cy - sz / 2, sz, sz);
    c.restore();
    // flares along the limb
    if (s < 40) { c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.98 + i * 0.7 + Math.sin(t * 0.8 + i) * 0.05, h = (14 + 18 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1))) * s / 4, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
        const gg = c.createRadialGradient(px, py, 0, px, py, h * 2); gg.addColorStop(0, 'rgba(255,150,60,0.55)'); gg.addColorStop(1, 'rgba(255,100,30,0)'); c.fillStyle = gg; c.beginPath(); c.arc(px, py, h * 2, 0, 7); c.fill(); }
      c.restore(); }
  }

  function draw(c, t) {
    c.fillStyle = '#04060E'; c.fillRect(-20, -20, W + 40, H + 40);
    c.save(); c.globalAlpha = 0.9; c.drawImage(stars, 0, -((t * 5) % 40), W, H); c.restore();
    sun(c, t);
    const s = k(t), p = progress(t);
    // Earth at its place beside the Sun
    const ex = sx(EX, t), ey = sy(0, t), R = s;
    const layerA = on(t, b.fill.start, 0.2) * (1 - smooth(b.planets.start - 0.1, b.planets.start + 0.4, t));
    if (R > 26) drawPlanet(c, { cx: ex, cy: ey, R, tex: day, lon: 0.6 + t * 0.09 - 0.09 * T * smooth(b.loop.start, T, t), lat: 0.3, light: [1, 0.25, 0.55], ambient: 0.04, gain: 1.15, air: '#5DB4FF', airSize: 0.03 });
    else if (R > 1.2) { c.drawImage(spr, ex - R * 1.09, ey - R * 1.09, R * 2.18, R * 2.18); }
    // row of 109 Earths across the Sun
    const row = vis(t, b.wide.start + 0.1, 0.2, b.fill.start + 0.1, 0.4);
    if (row > 0) {
      const n = Math.round(109 * smooth(b.wide.start + 0.2, b.wide.end - 0.3, t));
      c.save(); c.globalAlpha = row;
      c.fillStyle = 'rgba(6,10,24,0.7)'; c.fillRect(sx(-SUN_R, t), sy(0, t) - s * 1.6, SUN_R * 2 * s, s * 3.2);
      c.strokeStyle = C.yellow; c.lineWidth = 3; const yb = sy(0, t) + s * 11, xa = sx(-SUN_R, t), xb2 = lerp(xa, sx(SUN_R, t), n / 109); c.beginPath(); c.moveTo(xa, yb); c.lineTo(xb2, yb); c.moveTo(xa, yb - 14); c.lineTo(xa, yb + 14); c.moveTo(xb2, yb - 14); c.lineTo(xb2, yb + 14); c.stroke();
      for (let i = 0; i < n; i++) { const wx = -SUN_R + 1 + i * 2 * (SUN_R - 0) / 109 * 1.0; c.drawImage(spr, sx(wx, t) - s * 1.05, sy(0, t) - s * 1.05, s * 2.1, s * 2.1); }
      c.restore();
    }
    // the layer of Earths filling the disc
    if (layerA > 0.01) {
      c.save(); c.globalAlpha = layerA; c.fillStyle = `rgba(4,8,22,${0.45 * p})`; c.beginPath(); c.arc(sx(0, t), sy(0, t), SUN_R * s, 0, 7); c.fill();
      const n = Math.floor(dots.length * p), cx = sx(0, t), cy = sy(0, t), sz = d * 1.02;
      for (let i = 0; i < n; i++) c.drawImage(spr, cx + dots[i].x - sz / 2, cy + dots[i].y - sz / 2, sz, sz);
      c.restore();
    }
    // drifting dust, so even the holds move
    c.save(); for (const q of dust) { c.fillStyle = `rgba(255,230,200,${q.a * 0.5})`; c.beginPath(); c.arc((q.x + t * q.v) % W, (q.y - t * q.v * 0.4 + H) % H, q.s, 0, 7); c.fill(); } c.restore();
    K.drawVignette(c, 0.5);
  }

  const planets = [['MERCURY', 0.38], ['VENUS', 0.95], ['EARTH', 1], ['MARS', 0.53], ['JUPITER', 11.2], ['SATURN', 9.45], ['URANUS', 4.01], ['NEPTUNE', 3.88]];
  const cols = ['#9C9A98', '#E2C18A', '#3E7FD0', '#C4673F', '#D8B58E', '#E6CC94', '#9CDCE0', '#4A6FE0'];
  function overlay(c, t) {
    const s = k(t);
    // hook
    const h1 = vis(t, 0.1, 0.3, b.sun.start + 0.2, 0.3);
    text(c, 'EARTH', 540, 250, { font: 'B800', size: 140, fill: '#FFFFFF', alpha: h1, stroke: 14, track: 4 });
    text(c, '12,756 km WIDE', 540, 330, { font: 'B700', size: 52, fill: C.yellow, alpha: h1, stroke: 10, track: 3 });
    // sun
    const s1 = vis(t, b.sun.start + 0.9, 0.3, b.wide.start + 0.1, 0.3);
    text(c, 'THE SUN', 540, 250, { font: 'B800', size: 130, fill: '#FFFFFF', alpha: s1, stroke: 14, track: 4 });
    text(c, 'SIDE BY SIDE · NOT TO DISTANCE', 540, 318, { font: 'B700', size: 38, fill: '#FFE7B0', alpha: s1, stroke: 9, track: 3 });
    const ex = sx(EX, t), ey = sy(0, t);
    if (s1 > 0) { c.save(); c.globalAlpha = s1; c.strokeStyle = C.yellow; c.lineWidth = 4; c.beginPath(); c.arc(ex, ey, 24 + 5 * Math.sin(t * 6), 0, 7); c.stroke(); c.restore();
      text(c, 'EARTH', Math.max(130, ex + 60), ey + 190, { font: 'B800', size: 56, fill: '#FFFFFF', alpha: s1, stroke: 10, track: 2 });
      c.save(); c.globalAlpha = s1; c.strokeStyle = '#FFFFFF'; c.lineWidth = 3; c.beginPath(); c.moveTo(ex + 14, ey + 18); c.lineTo(Math.max(130, ex + 60) - 30, ey + 150); c.stroke(); c.restore(); }
    // 109
    const w1 = vis(t, b.wide.start + 0.2, 0.3, b.fill.start + 0.1, 0.35);
    const cnt = Math.max(1, Math.round(109 * smooth(b.wide.start + 0.2, b.wide.end - 0.3, t)));
    text(c, `${cnt} ×`, 540, 250, { font: 'B800', size: 190, fill: '#FFFFFF', alpha: w1, stroke: 16, track: 2 });
    text(c, 'EARTHS ACROSS', 540, 322, { font: 'B800', size: 62, fill: C.yellow, alpha: w1, stroke: 12, track: 5 });
    // fill
    const f1 = vis(t, b.fill.start + 0.15, 0.3, b.planets.start - 0.05, 0.3);
    text(c, num(Math.round(counter(t) / 1000) * 1000), 540, 252, { font: 'B800', size: 150, fill: C.yellow, alpha: f1, stroke: 14, track: 1 });
    text(c, 'EARTHS INSIDE THE SUN', 540, 326, { font: 'B800', size: 56, fill: '#FFFFFF', alpha: f1, stroke: 11, track: 3 });
    text(c, 'ONE LAYER SHOWN · THE SUN IS 109 LAYERS DEEP', 540, 1228, { font: 'B600', size: 32, fill: '#FFE7B0', alpha: f1 * 0.95, stroke: 8, track: 1 });
    text(c, 'BY VOLUME, GAPS IGNORED', 540, 1270, { font: 'B600', size: 32, fill: '#BFD6F2', alpha: f1 * 0.9, stroke: 8, track: 2 });
    // planets in true relative size, under the Sun
    const pa = vis(t, b.planets.start + 0.3, 0.3, b.loop.start - 0.1, 0.3), pd = 2 * s;
    if (pa > 0) {
      const x0 = 100, step = 125, y = 1305;
      planets.forEach(([nm, dd], i) => {
        const ord = nm === 'JUPITER' ? 0 : i + (i > 4 ? 0 : 1), a = pa * on(t, b.planets.start + 0.35 + ord * 0.22, 0.2), r = dd * pd / 2, x = x0 + i * step * 1.0;
        if (a <= 0) return;
        c.save(); c.globalAlpha = a;
        const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, Math.max(r, 1.5)); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.25, cols[i]); g.addColorStop(1, '#10131C');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, Math.max(r, 1.6), 0, 7); c.fill(); c.restore();
        if (r > 15 || nm === 'EARTH' || nm === 'MARS') text(c, nm, x, y + 70, { font: 'B800', size: 34, alpha: a, stroke: 8, track: 1 });
      });
      text(c, 'ALL 8 PLANETS · SAME SCALE AS THE SUN', 540, 1240, { font: 'B700', size: 36, fill: '#FFE7B0', alpha: pa, stroke: 9, track: 2 });
    }
    // mass
    const m1 = vis(t, b.mass.start + 0.3, 0.3, b.loop.start - 0.1, 0.3);
    text(c, '99.8%', 540, 560, { font: 'B800', size: 230, fill: '#FFFFFF', alpha: m1, stroke: 20, track: 2 });
    text(c, 'OF THE SOLAR SYSTEM\'S MASS', 540, 640, { font: 'B800', size: 56, fill: C.yellow, alpha: m1, stroke: 11, track: 2 });
    // loop
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 31, gain: 0.7 },
    { t: b.sun.start + 0.1, type: 'whoosh', d: 1.8, peak: 0.6, up: true, lo: 200, hi: 3000, gain: 0.7 },
    { t: b.sun.start + 1.5, type: 'impact', size: 1.0, gain: 0.6 },
    ...Array.from({ length: 8 }, (_, i) => ({ t: b.wide.start + 0.3 + i * 0.28, type: 'tick', pitch: 1 + i * 0.06, gain: 0.3 })),
    { t: b.fill.start + 0.3, type: 'riser', d: 3.2, note: 40, gain: 0.6 },
    { t: b.fill.start + 3.4, type: 'impact', size: 1.0, gain: 0.7 },
    ...Array.from({ length: 8 }, (_, i) => ({ t: b.planets.start + 0.35 + i * 0.22, type: 'pop', pitch: 1 + i * 0.05, gain: 0.35 })),
    { t: b.mass.start + 0.3, type: 'chime', note: 62, chord: [0, 7, 12], gain: 0.5 },
    { t: b.loop.start, type: 'whoosh', d: 2.0, peak: 0.5, up: false, lo: 200, hi: 2400, gain: 0.5 },
  ];
  const sections = [
    { t: 0, pad: 0.5, bass: 0, arp: 0.2, drums: 0 }, { t: b.sun.start, pad: 0.9, bass: 0.6, arp: 0.5, drums: 0.4 }, { t: b.fill.start, pad: 1, bass: 0.8, arp: 0.7, drums: 0.7 },
    { t: b.mass.start, pad: 0.9, bass: 0.4, arp: 0.4, drums: 0 }, { t: b.loop.start, pad: 0.7, bass: 0, arp: 0, drums: 0 },
  ];
  return { draw, overlay, cues, sections, captions: { y: 1476, x: 575, size: 92, max: 830 }, shutter: () => 1 };
}

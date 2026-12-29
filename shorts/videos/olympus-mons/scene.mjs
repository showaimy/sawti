// Everest against Olympus Mons, one continuous zoom at a single true scale (horizontal and vertical).
// Everest: 8,848.86 m above sea level (Nepal/China 2020 survey; National Geographic / Britannica).
// Olympus Mons: 21.9 km above the Mars datum, about 600 km across (NASA/JPL Mars Orbiter Laser Altimeter; NASA Mars facts, 624 km wide).
// 21.9 / 8.849 = 2.47 Everests; 2 x 8.849 = 17.7 km. The flank profile is a simplified shield; its height, width and datum are the measured ones.
// Everest's footprint (about 9 km each side) is drawn as a typical mountain shape. "Highest point" is on Earth; Olympus Mons is the tallest volcano known.
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, smooth, kf, kfLog, text, num } = K;
const EV = 8.849, OM = 21.9, HALF = 300, EVX = -322, CX = 594;

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const stars = K.makeStars(21, 520);
  const ev = S.mountain(9000, 8849, 5);
  const dust = Array.from({ length: 40 }, (_, i) => { const r = K.rng(i + 9); return { x: r() * W, y: r() * 1500, v: 10 + r() * 30, s: 1 + r() * 3, a: 0.1 + r() * 0.25 }; });

  const sc = (t) => kfLog(t, [[0, 55], [b.everest.start, 50, 'linear'], [b.mars.start, 38, 'inOut'], [b.mars.end, 12, 'inOut'], [b.twice.start + 0.2, 13, 'linear'],
    [b.height.start, 17, 'inOut'], [b.wide.start - 0.1, 16.5, 'linear'], [b.wide.end - 0.2, 1.42, 'inOut'], [T, 1.36, 'linear']]);
  const camx = (t) => kf(t, [[0, EVX], [b.mars.start, EVX + 2, 'linear'], [b.mars.end, -40, 'inOut'], [b.twice.start, -30, 'inOut'], [b.height.start, 0, 'inOut'],
    [b.wide.start, 0, 'linear'], [b.wide.end - 0.2, -26, 'inOut'], [T, -24, 'linear']]);
  const gy = (t) => kf(t, [[0, 1300], [b.height.end, 1260, 'inOut'], [b.wide.end - 0.2, 1040, 'inOut'], [T, 1000, 'linear']]);
  const sx = (km, t) => CX + (km - camx(t)) * sc(t);
  const olymp = (km) => { const r = Math.abs(km) / HALF; if (r >= 1) return 0; return OM * (r < 0.05 ? 1 - 0.0 : (1 - (r - 0.05) / 0.95)) ** 0.72 * 1; };
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const vis = (t, a, z, off, z2 = 0.3) => on(t, a, z) * (1 - smooth(off, off + z2, t));

  function draw(c, t) {
    const s = sc(t), G = gy(t), pk = s / 1000;
    let g = c.createLinearGradient(0, G - 1000, 0, G);
    g.addColorStop(0, '#0A0E2A'); g.addColorStop(0.6, '#3A2646'); g.addColorStop(0.9, '#9A4B45'); g.addColorStop(1, '#E3946A');
    c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    c.save(); c.globalAlpha = 0.8; c.drawImage(stars, 0, -(t * 6) % 40 - 40 + 0, W, H); c.restore();
    K.glow(c, 800, G - 40, 700, '#FFB07A', 0.35);
    // far hazy bands
    for (let i = 0; i < 3; i++) { const y = G - 20 - i * 60; g = c.createLinearGradient(0, y - 60, 0, y + 10); g.addColorStop(0, 'rgba(230,140,100,0)'); g.addColorStop(1, `rgba(230,140,100,${0.12 - i * 0.03})`); c.fillStyle = g; c.fillRect(0, y - 60, W, 70); }

    // Olympus Mons
    c.beginPath(); c.moveTo(-10, G + 2);
    for (let x = -10; x <= W + 10; x += 5) { const km = camx(t) + (x - CX) / s; c.lineTo(x, G - olymp(km) * 1000 * pk); }
    c.lineTo(W + 10, G + 2); c.closePath();
    g = c.createLinearGradient(0, G - OM * s, 0, G); g.addColorStop(0, '#D98A58'); g.addColorStop(0.5, '#A8512F'); g.addColorStop(1, '#6E2F20');
    c.fillStyle = g; c.fill();
    // crest light along the profile, left slope lit
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,200,150,0.55)'; c.lineWidth = Math.max(2, Math.min(5, s * 0.3)); c.beginPath();
    for (let x = -10; x <= W + 10; x += 5) { const km = camx(t) + (x - CX) / s, y = G - olymp(km) * 1000 * pk; if (x === -10) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); c.restore();
    // lava flow streaks, on the flank, only when big enough to see
    if (s > 6) { c.save(); c.strokeStyle = 'rgba(60,20,12,0.28)'; c.lineWidth = 3;
      for (let i = 0; i < 40; i++) { const km = -280 + i * 14.5 + Math.sin(i * 7) * 5, x = sx(km, t); if (x < 0 || x > W) continue; const y0 = G - olymp(km) * 1000 * pk; c.beginPath(); c.moveTo(x, y0 + 6); c.lineTo(x + (i % 2 ? 12 : -10), y0 + 40 + (i % 5) * 18); c.stroke(); } c.restore(); }
    // the caldera at the summit
    if (s > 8) { const x = sx(0, t), y = G - OM * 1000 * pk; c.fillStyle = '#7A3623'; c.beginPath(); c.ellipse(x, y + 3, 40 * s / 10, 4, 0, 0, 7); c.fill(); }

    // ground: Earth on the left, Mars on the right of the boundary
    const bx = sx(-310, t);
    g = c.createLinearGradient(0, G, 0, H); g.addColorStop(0, '#7A3524'); g.addColorStop(1, '#2A1210');
    c.fillStyle = g; c.fillRect(Math.max(-10, bx), G, W + 20, H - G + 10);
    g = c.createLinearGradient(0, G, 0, H); g.addColorStop(0, '#3E4A5C'); g.addColorStop(1, '#141A24');
    c.save(); c.globalAlpha = smooth(3, 12, s); c.fillStyle = g; if (bx > 0) c.fillRect(-10, G, Math.min(W, bx) + 10, H - G + 10); c.restore();
    if (s < 12 && bx > 0) { c.save(); c.globalAlpha = 1 - smooth(3, 12, s); c.fillStyle = '#7A3524'; c.fillRect(-10, G, Math.min(W, bx) + 10, H - G + 10); c.restore(); }
    c.fillStyle = 'rgba(255,225,190,0.35)'; c.fillRect(-10, G - 1, W + 20, 3);
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 3;
    for (let i = 0; i < 7; i++) { const y = G + 24 + i * i * 7 + i * 14, x0 = ((i * 263 + t * (10 + i * 7)) % 1300) - 150; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + 200 + i * 20, y + 2); c.stroke(); }

    // Everest
    const ex = sx(EVX, t);
    S.silhouette(c, ev.body, ex, G, pk, { fill: '#2B3648', rim: '#F4C79A', rimSide: -1, rimPx: 3 });
    S.silhouette(c, ev.cap, ex, G, pk, { fill: '#E8EEF5', rim: '#FFFFFF', rimSide: -1, rimPx: 2 });

    // two Everests stacked on the summit column
    const tw = vis(t, b.twice.start - 0.1, 0.4, b.height.start + 0.4, 0.5);
    if (tw > 0) {
      const x0 = sx(0, t);
      for (let k = 0; k < 2; k++) {
        const kk = clamp((t - b.twice.start - 0.15 - k * 0.7) / 0.5), y = G - k * EV * 1000 * pk - (1 - smooth(0, 1, kk)) * -300;
        c.save(); c.globalAlpha = tw * smooth(0, 1, kk) * 0.9;
        S.silhouette(c, ev.body, x0, y, pk, { fill: 'rgba(43,54,72,0.9)', rim: '#9FE6FF', rimSide: 1, rimPx: 3 });
        S.silhouette(c, ev.cap, x0, y, pk, { fill: '#E8EEF5', rim: '#FFFFFF', rimSide: 1, rimPx: 2 });
        c.restore();
      }
      c.save(); c.globalAlpha = tw; c.strokeStyle = C.yellow; c.lineWidth = 4; c.setLineDash([14, 10]); c.lineDashOffset = -t * 30;
      const y2 = G - 2 * EV * 1000 * pk; c.beginPath(); c.moveTo(K.TAPE + 14, y2); c.lineTo(W - 80, y2); c.stroke(); c.restore();
    }
    // dust
    c.save(); for (const p of dust) { const x = (p.x + t * p.v * 3) % (W + 40), y = (p.y + Math.sin(t * 0.7 + p.x) * 8) % H; c.fillStyle = `rgba(255,205,165,${p.a * 0.6})`; c.beginPath(); c.arc(x, y, p.s, 0, 7); c.fill(); } c.restore();
    K.drawTape(c, { y0: G, scale: pk, dir: 1 });
  }

  function overlay(c, t) {
    const s = sc(t), G = gy(t), pk = s / 1000;
    const t1 = vis(t, 0.1, 0.4, b.mars.start - 0.2);
    text(c, 'MOUNT EVEREST · EARTH', 594, 190, { font: 'B700', size: 46, fill: '#F4EBDC', alpha: t1, stroke: 10, track: 2 });
    const t2 = vis(t, b.mars.start + 0.3, 0.4, b.wide.start - 0.2);
    text(c, 'OLYMPUS MONS · MARS', 594, 190, { font: 'B700', size: 46, fill: '#F4EBDC', alpha: t2, stroke: 10, track: 2 });
    // Everest's flag
    const fe = vis(t, b.everest.start - 0.1, 0.4, b.mars.start + 0.8, 0.5);
    if (fe > 0) { const y = G - EV * 1000 * pk; K.drawFlag(c, y, '8,849 m', '29,032 FT', { alpha: fe, to: sx(EVX, t) - 20, dy: 90 }); }
    // 2 x Everest
    const tw = vis(t, b.twice.start + 1.0, 0.4, b.height.start + 0.2, 0.4);
    if (tw > 0) text(c, '2 × EVEREST = 17.7 km', 640, G - 2 * EV * 1000 * pk - 28, { font: 'B800', size: 46, fill: C.yellow, alpha: tw, stroke: 10 });
    // Olympus flag
    const fo = vis(t, b.height.start + 0.1, 0.4, b.wide.start + 0.1, 0.4);
    if (fo > 0) { const y = G - OM * 1000 * pk; K.drawFlag(c, y, '21.9 km', 'ABOVE MARS DATUM', { alpha: fo, to: sx(0, t), dy: 100 }); }
    const r = vis(t, b.height.start + 2.2, 0.5, b.wide.start + 0.2, 0.4);
    if (r > 0) text(c, '≈ 2.5 × EVEREST', 640, G - OM * 1000 * pk - 34, { font: 'B800', size: 50, fill: '#FFFFFF', alpha: r, stroke: 10 });
    // width
    const w = on(t, b.wide.start + 0.5, 0.5);
    if (w > 0) {
      const xa = sx(-HALF, t), xb = sx(HALF, t), y = G + 70;
      c.save(); c.globalAlpha = w; c.strokeStyle = C.yellow; c.lineWidth = 5;
      const reach = smooth(b.wide.start + 0.5, b.wide.end - 0.3, t), xe = lerp(CX, xb, reach), xs = lerp(CX, xa, reach);
      c.beginPath(); c.moveTo(xs, y); c.lineTo(xe, y); c.moveTo(xa, y - 20); c.lineTo(xa, y + 20); c.moveTo(xb, y - 20); c.lineTo(xb, y + 20); c.stroke(); c.restore();
      text(c, '≈ 600 km WIDE', 594, y + 66, { font: 'B800', size: 50, fill: C.yellow, alpha: w, stroke: 10 });
      text(c, 'ONE SCALE, SIDEWAYS TOO', 594, y + 118, { font: 'B600', size: 30, fill: '#FFFFFF', alpha: w * 0.9, stroke: 8, track: 2 });
      const n = on(t, b.speck.start - 0.1, 0.4);
      const x = sx(EVX, t), y0 = G - EV * 1000 * pk;
      if (n > 0) {
        c.save(); c.globalAlpha = n; c.strokeStyle = C.yellow; c.lineWidth = 4; c.beginPath(); c.arc(x, y0, 16 + 5 * Math.sin(t * 6), 0, 7); c.stroke(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y0 - 8); c.lineTo(x + 60, y0 - 130); c.stroke(); c.restore();
        text(c, 'EVEREST', x + 70, y0 - 148, { font: 'B800', size: 54, alpha: n, stroke: 10, track: 1 });
        text(c, '8.85 km', x + 70, y0 - 200, { font: 'B800', size: 48, fill: C.yellow, alpha: n, stroke: 9 });
        text(c, 'OLYMPUS MONS 21.9 km', 640, G - OM * 1000 * pk - 70, { font: 'B800', size: 52, alpha: n, stroke: 10, track: 1 });
      }
    }
  }

  const cues = [
    { t: 0, type: 'drone', d: 6, note: 31, gain: 0.7 }, { t: 0.05, type: 'whoosh', d: 2.4, peak: 0.5, up: true, lo: 200, hi: 2400, gain: 0.6 },
    { t: b.everest.start, type: 'pop', pitch: 1.1, gain: 0.5 }, { t: b.mars.start, type: 'riser', d: 3, note: 38, gain: 0.6 }, { t: b.mars.start + 2.9, type: 'impact', size: 1.0, gain: 0.7 },
    { t: b.twice.start + 0.2, type: 'pop', pitch: 1.2, gain: 0.5 }, { t: b.twice.start + 0.9, type: 'pop', pitch: 1.4, gain: 0.5 },
    { t: b.height.start + 0.1, type: 'chime', note: 62, chord: [0, 7, 12], gain: 0.5 }, { t: b.wide.start, type: 'whoosh', d: 2.6, peak: 0.6, up: true, lo: 200, hi: 3000, gain: 0.6 },
    { t: b.speck.start, type: 'tick', gain: 0.5 }, { t: b.loop.start, type: 'drone', d: 2.4, note: 33, gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.3, drums: 0 }, { t: b.mars.start, pad: 0.9, bass: 0.7, arp: 0.5, drums: 0.5 }, { t: b.height.start, pad: 1, bass: 0.8, arp: 0.7, drums: 0.7 },
    { t: b.speck.start, pad: 0.9, bass: 0.4, arp: 0.4, drums: 0 }, { t: b.loop.start, pad: 0.7, bass: 0, arp: 0, drums: 0 },
  ];
  return { draw, overlay, cues, sections, captions: { y: 1476, x: 575, size: 92, max: 830 }, shutter: () => 1 };
}

// The 1958 Lituya Bay megatsunami: water ran up a mountainside to 524 m, drawn to true scale beside real towers.
// Run-up (the height the water reached on the slope, marked by the stripped-forest trimline): 524 m = 1,720 ft.
//   NASA Earth Observatory, "Lituya Bay's Apocalyptic Wave"; USGS Professional Paper 354-C (Miller, 1960): trimline 1,720 ft.
// Eiffel Tower 330 m including antennas; Empire State Building 443.2 m to the tip (esbnyc.com, NPS). Both stand on the left, same scale.
// The run-up is not the height of the wave in open water: the bay's shape and the slope pushed the water that high.
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, text, num, rgba } = K;
const RUNUP = 524, X0 = 690, SLOPE = 0.45, CY = 600, GROUND = 1380;

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(5);
  const trees = [];
  for (let h = 4; h < 760; h += 6.5) for (let k = 0; k < 3; k++) trees.push({ h: h + r() * 5, dx: r() * 60 + k * 22, hh: 20 + r() * 16, shade: r() });
  const mist = Array.from({ length: 14 }, () => ({ x: r() * W, y: r() * 1400, w: 300 + r() * 500, v: 8 + r() * 22, a: 0.05 + r() * 0.07 }));
  const spray = Array.from({ length: 40 }, () => ({ p: r(), a: r() * 6.28, v: 20 + r() * 70, s: 2 + r() * 5 }));
  const rocks = Array.from({ length: 26 }, () => ({ x: 150 + r() * 650, d: r() * 0.5, s: 6 + r() * 22, v: 700 + r() * 500 }));
  const ridge = (seed, amp, base) => { const q = K.rng(seed); const pts = []; for (let x = -40; x <= W + 40; x += 60) pts.push([x, base - q() * amp - amp * 0.5 * Math.sin(x / 190 + seed)]); return pts; };
  const ridges = [[ridge(3, 120, 880), '#7C8C8A'], [ridge(8, 150, 960), '#566A6A'], [ridge(14, 130, 1060), '#3A4D4E']];

  // crest height in metres, by beat
  const hc = (t) => kf(t, [[0, 6], [b.hook.end - 0.2, 80, 'inOut'], [b.where.end, 140, 'inOut'], [b.cause.start + 0.3, 150, 'linear'], [b.cause.end, 292, 'inOut'], [b.eiffel.start, 300, 'linear'],
    [b.eiffel.end, 346, 'inOut'], [b.empire.start + 0.1, 350, 'linear'], [b.empire.end, 450, 'inOut'], [b.trees.start + 0.1, 455, 'linear'], [b.trees.end - 0.2, RUNUP, 'inOut'], [T, RUNUP, 'linear']]);
  const scaleAt = (t) => Math.min(10, 780 / hc(t)) * (1 + 0.012 * Math.max(0, t - b.record.start)); // creeps in the last holds
  const gy = (t) => { const h = hc(t), s = scaleAt(t); return h * s < 780 ? CY + h * s : GROUND - 0 + (CY + h * s - GROUND) * 0; };
  const wallX = (h, s, t = 0) => { const q = Math.min(h * s, 1250); return X0 + SLOPE * q - 0.00018 * q * q + (Math.sin(h * 0.09) * 9 + Math.sin(h * 0.31 + 2) * 4) * Math.min(s, 3); };
  const _unused = (h, s) => X0 + (Math.sin(h * 0.09) * 9 + Math.sin(h * 0.31 + 2) * 4) * Math.min(s, 3);

  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.4) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));

  function conifer(c, x, y, hpx, col) {
    const w = hpx * 0.2;
    c.fillStyle = col; c.beginPath(); c.moveTo(x, y - hpx); c.lineTo(x + w, y - hpx * 0.28); c.lineTo(x + w * 0.4, y - hpx * 0.28); c.lineTo(x + w * 1.2, y - hpx * 0.02); c.lineTo(x - w * 1.2, y - hpx * 0.02); c.lineTo(x - w * 0.4, y - hpx * 0.28); c.lineTo(x - w, y - hpx * 0.28); c.closePath(); c.fill();
  }

  function draw(c, t) {
    const h = hc(t), s = scaleAt(t), G = gy(t), crestY = G - h * s;
    const [sx, sy] = K.shake(t, b.cause.start + 0.1, 14, 1.4);
    c.save(); c.translate(sx, sy);
    // sky: cold dawn, warmer toward the water
    let g = c.createLinearGradient(0, 0, 0, 1400); g.addColorStop(0, '#4E666E'); g.addColorStop(0.55, '#A9B9B2'); g.addColorStop(1, '#E3C9A0');
    c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
    K.glow(c, 330, 940, 520, '#FFD9A0', 0.45);
    // far ridges, sliding a little as the camera climbs
    ridges.forEach(([pts, col], i) => {
      const drop = (G - GROUND) * 0.12 * (i + 1) + t * (2 + i);
      c.fillStyle = col; c.beginPath(); c.moveTo(-40, 1500);
      pts.forEach(([x, y]) => c.lineTo(x - drop * 0.15, y + (GROUND - 1380) + (1380 - Math.min(G, 1380)) * -0.1));
      c.lineTo(W + 40, 1500); c.fill();
    });
    mist.forEach((m) => { const x = ((m.x + t * m.v) % (W + m.w)) - m.w * 0.5; const gg = c.createRadialGradient(x, m.y, 0, x, m.y, m.w * 0.5); gg.addColorStop(0, `rgba(235,240,235,${m.a})`); gg.addColorStop(1, 'rgba(235,240,235,0)'); c.fillStyle = gg; c.fillRect(x - m.w, m.y - m.w * 0.5, m.w * 2, m.w); });

    // the far wall of the bay: forest, then bare rock where the water has been
    const top = -60, steps = [];
    for (let y = G; y >= top; y -= 12) steps.push([wallX((G - y) / s, s), y]);
    const wallPath = () => { c.beginPath(); c.moveTo(W + 60, G + 2); steps.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(W + 60, top); c.closePath(); };
    g = c.createLinearGradient(X0, 0, W, 0); g.addColorStop(0, '#1B2A24'); g.addColorStop(1, '#0F1A17');
    c.fillStyle = g; wallPath(); c.fill();
    c.save(); wallPath(); c.clip();
    for (const tr of trees) { // trees only stand above the crest
      if (tr.h < h + 3) continue;
      const y = G - tr.h * s, x = wallX(tr.h, s) + tr.dx * Math.min(s, 3) * 0.6 + 6;
      if (y < -80 || y > H) continue;
      conifer(c, x, y + tr.hh * s * 0.15, tr.hh * s, tr.shade > 0.5 ? '#0C1A14' : '#13271E');
    }
    // stripped slope: bare, wet rock under the crest
    const cx = wallX(h, s);
    c.beginPath(); c.moveTo(W + 60, G + 2); for (let y = G; y >= crestY; y -= 12) c.lineTo(wallX((G - y) / s, s), y); c.lineTo(cx, crestY); c.lineTo(W + 60, crestY); c.closePath();
    g = c.createLinearGradient(0, crestY, 0, G); g.addColorStop(0, '#6D6458'); g.addColorStop(1, '#3B3832'); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(20,18,16,0.35)'; c.lineWidth = 3;
    for (let i = 0; i < 18; i++) { const hh = (i * 53 % 520) + 8; if (hh > h) continue; const y = G - hh * s, x = wallX(hh, s) + 20 + (i * 37 % 120); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 40, y + 26 * Math.min(s, 2)); c.stroke(); }
    c.restore();
    // the water tongue climbing the slope, with a bright, moving front
    c.save(); c.beginPath(); c.moveTo(W + 60, G + 2); for (let y = G; y >= crestY; y -= 12) c.lineTo(wallX((G - y) / s, s), y); c.lineTo(cx, crestY); c.lineTo(cx + 140, crestY + 40); c.lineTo(W + 60, G + 2); c.closePath();
    g = c.createLinearGradient(0, crestY, 0, G); g.addColorStop(0, 'rgba(225,240,235,0.55)'); g.addColorStop(1, 'rgba(60,110,120,0.55)'); c.fillStyle = g; c.fill(); c.restore();
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 6; c.beginPath();
    for (let y = G; y >= crestY; y -= 10) { const x = wallX((G - y) / s, s) + Math.sin(y * 0.05 + t * 9) * 4; if (y === G) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); c.restore();
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 3;
    for (let i = 0; i < 26; i++) { const k = (i * 0.137 + t * 0.35) % 1, y = crestY + k * (G - crestY); if (y > G) continue; const x = wallX((G - y) / s, s); c.beginPath(); c.moveTo(x + 10 + (i * 29 % 60), y); c.lineTo(x + 50 + (i * 29 % 60), y + 30); c.stroke(); }
    c.restore();
    for (const p of spray) { // spray thrown off the leading edge
      const k = (t * 0.9 + p.p) % 1, x = cx + Math.cos(p.a) * p.v * k * 1.2 - 40 * k, y = crestY - Math.abs(Math.sin(p.a)) * p.v * 1.4 * k + 90 * k * k;
      c.fillStyle = `rgba(245,250,250,${0.8 * (1 - k)})`; c.beginPath(); c.arc(x, y, p.s * (1 - k * 0.5), 0, 7); c.fill();
    }

    // the sea at the foot of the wall
    if (G < H + 40) {
      g = c.createLinearGradient(0, G, 0, G + 520); g.addColorStop(0, '#3C6670'); g.addColorStop(0.15, '#244A55'); g.addColorStop(1, '#0E2430');
      c.fillStyle = g; c.fillRect(-40, G, W + 80, H - G + 60);
      c.strokeStyle = 'rgba(235,245,240,0.4)'; c.lineWidth = 3;
      for (let i = 0; i < 9; i++) { const y = G + 14 + i * i * 4 + i * 10, x0 = ((i * 211 + t * (18 + i * 6)) % 700) - 100; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(x0 + 80, y - 9, x0 + 170, y); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-40, G - 2, W + 80, 4);
    }

    // rocks falling into the bay, as the mountainside lets go
    const rk = between(t, b.cause.start + 0.1, 0.1, b.cause.start + 2.2, 0.5);
    if (rk > 0) for (const q of rocks) { const k = clamp((t - b.cause.start - 0.1 - q.d) * 0.9, 0, 1.4); if (k <= 0) continue; const qx = q.x + Math.sin(q.d * 9) * 30 * k, qy = -40 + q.v * k * k * 0.9; c.strokeStyle = `rgba(70,60,52,${rk * 0.5})`; c.lineWidth = q.s * 0.7; c.beginPath(); c.moveTo(qx, qy - 60 * k); c.lineTo(qx, qy); c.stroke(); c.fillStyle = `rgba(52,45,40,${rk})`; c.beginPath(); c.moveTo(qx - q.s, qy); c.lineTo(qx - q.s * 0.3, qy - q.s); c.lineTo(qx + q.s, qy - q.s * 0.4); c.lineTo(qx + q.s * 0.6, qy + q.s); c.lineTo(qx - q.s * 0.5, qy + q.s * 0.8); c.fill(); }

    // the two towers, drawn at the same scale as the slope
    const e = on(t, b.eiffel.start - 0.2, 0.5), em = on(t, b.empire.start - 0.1, 0.5);
    S.silhouette(c, S.eiffel, 262, G, s, { fill: '#0F1B1E', rim: '#F2C58A', rimSide: -1, rimPx: 2.5, alpha: e });
    S.silhouette(c, S.empire, 565, G, s, { fill: '#0F1B1E', rim: '#F2C58A', rimSide: -1, rimPx: 2.5, alpha: em });
    S.windows(c, S.empire, 565, G, s, { w: 60, h: 380, seed: 4, dx: 8, dy: 12, density: 0.4, alpha: em });
    // the crest line across the picture
    const cl = on(t, b.eiffel.start - 0.2, 0.4);
    if (cl > 0) { c.save(); c.globalAlpha = cl; c.strokeStyle = C.yellow; c.lineWidth = 4; c.setLineDash([16, 12]); c.lineDashOffset = -t * 30; c.beginPath(); c.moveTo(K.TAPE + 14, crestY); c.lineTo(cx, crestY); c.stroke(); c.restore(); }
    c.restore();
    K.drawTape(c, { y0: G, scale: s, dir: 1 });
  }

  function overlay(c, t) {
    const h = hc(t), s = scaleAt(t), G = gy(t), crestY = G - h * s;
    const sh = (id, from, to) => between(t, b[id].start - 0.1, 0.3, to, 0.3);
    text(c, 'LITUYA BAY, ALASKA  1958', 594, 190, { font: 'B700', size: 46, fill: '#F4EBDC', alpha: between(t, b.where.start, 0.35, b.cause.end - 0.3, 0.5), stroke: 10, track: 2 });
    const ea = on(t, b.eiffel.start - 0.1, 0.4) * (1 - smooth(b.empire.start + 0.9, b.empire.start + 1.3, t));
    if (ea > 0) { const y = G - 330 * s; text(c, 'EIFFEL TOWER', 262, y - 58, { font: 'B800', size: 42, alpha: ea, stroke: 9, track: 1 }); text(c, '330 m', 262, y - 12, { font: 'B800', size: 44, fill: C.yellow, alpha: ea, stroke: 9 }); }
    const ma = on(t, b.empire.start - 0.1, 0.4) * (1 - smooth(b.trees.start + 0.5, b.trees.start + 0.9, t));
    if (ma > 0) { const y = G - 443.2 * s; text(c, 'EMPIRE STATE', 565, y - 58, { font: 'B800', size: 42, alpha: ma, stroke: 9, track: 1 }); text(c, '443 m', 565, y - 12, { font: 'B800', size: 44, fill: C.yellow, alpha: ma, stroke: 9 }); }
    const f = on(t, b.eiffel.start - 0.2, 0.4);
    if (f > 0) {
      const done = h >= RUNUP - 0.05, m = done ? RUNUP : Math.round(h), ft = done ? 1720 : Math.round(h * 3.28084);
      K.drawFlag(c, crestY, `${num(m)} m`, `${num(ft)} FT`, { alpha: f, dy: 96 });
    }
    const tr = on(t, b.trees.start + 0.6, 0.4);
    if (tr > 0) text(c, 'NO TREES BELOW THE LINE', 640, Math.max(220, crestY - 40), { font: 'B700', size: 40, fill: '#FFFFFF', alpha: tr * (1 - smooth(T - 1.8, T - 1.2, t)), stroke: 9, track: 1 });
  }

  const cues = [
    { t: 0, type: 'drone', d: 6, note: 33, gain: 0.7 }, { t: 0.05, type: 'whoosh', d: 3, peak: 0.6, up: true, lo: 200, hi: 2600, gain: 0.7 },
    { t: b.where.start, type: 'tick', gain: 0.5 }, { t: b.cause.start + 0.1, type: 'impact', size: 1.2, gain: 0.9 }, { t: b.cause.start + 0.15, type: 'splash', gain: 0.9 },
    { t: b.cause.start + 1, type: 'riser', d: 2.8, note: 38, gain: 0.55 }, { t: b.eiffel.start, type: 'pop', pitch: 1.1, gain: 0.5 }, { t: b.empire.start, type: 'pop', pitch: 1.3, gain: 0.5 },
    { t: b.trees.start, type: 'riser', d: 2.2, note: 40, gain: 0.6 }, { t: b.trees.end - 0.4, type: 'impact', size: 1.3, gain: 0.9 },
    { t: b.record.start, type: 'chime', note: 62, chord: [0, 7, 12], gain: 0.5 }, { t: b.loop.start, type: 'drone', d: 2.4, note: 36, gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.3, drums: 0 }, { t: b.cause.start, pad: 0.9, bass: 0.8, arp: 0.5, drums: 0.6 }, { t: b.eiffel.start, pad: 1, bass: 0.8, arp: 0.7, drums: 0.7 },
    { t: b.record.start, pad: 1, bass: 0.4, arp: 0.5, drums: 0 }, { t: b.loop.start, pad: 0.7, bass: 0, arp: 0, drums: 0 },
  ];
  return { draw, overlay, cues, sections, captions: { y: 1476, x: 575, size: 92, max: 830 }, shutter: () => 1 };
}

// Angel Falls' longest single drop against the Eiffel Tower and the Empire State Building stacked, then the Burj Khalifa, at one true height scale.
// Sources: Angel Falls uninterrupted drop 807 m (Guinness World Records, tallest single drop in a waterfall; total height 979 m is not used).
// Eiffel Tower 330 m since the March 2022 antenna (toureiffel.paris, "Eiffel Tower grows 330 meters tall").
// Empire State Building 443.2 m with antenna (CTBUH Skyscraper Center). Burj Khalifa 828 m (CTBUH).  330 + 443.2 = 773.2 m.
import { Path2D } from '@napi-rs/canvas';
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, text } = K;
const G = 1340, DROP = 807, EIF = 330, EMP = 443.2, BURJ = 828, BX = 215, FX = 770;

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(5);
  const streaks = Array.from({ length: 110 }, () => ({ u: r(), v: 0.5 + r() * 0.9, ph: r(), w: 1.5 + r() * 3.5, a: 0.25 + r() * 0.6 }));
  const mist = Array.from({ length: 36 }, () => ({ u: r() - 0.5, ph: r(), s: 70 + r() * 150, v: 0.05 + r() * 0.1 }));
  const clouds = Array.from({ length: 8 }, () => ({ x: r() * 1500, y: 150 + r() * 700, w: 220 + r() * 300, v: 6 + r() * 12 }));
  const birds = Array.from({ length: 6 }, () => ({ y: 330 + r() * 600, x0: r() * 1500, v: 34 + r() * 30, ph: r() * 6, s: 9 + r() * 7 }));
  // a rough tepui cliff: x edge of the face for every 30 m of height
  const edge = Array.from({ length: 31 }, (_, i) => 505 + Math.sin(i * 1.7) * 14 + (r() - 0.5) * 22);
  const trees = Array.from({ length: 22 }, (_, i) => ({ x: -60 + i * 56 + (r() - 0.5) * 30, h: 40 + r() * 38 }));

  const s = (t) => lerp(1.33, 1.375, t / T);              // px per metre, a slow creep
  const yOf = (h, t) => G - h * s(t);
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.4) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));
  let later = [];
  const label = (...a) => later.push((c) => text(c, ...a));

  // timeline of the stacking
  const eifIn = b.eiffel.start + 0.15, empIn = b.empire.start + 0.15, burjIn = b.burj.start + 0.2;
  const eifH = (t) => EIF * ease.out(inv(eifIn, eifIn + 0.9, t));
  const empDrop = (t) => ease.outBounce(inv(empIn, empIn + 1.1, t));       // falls onto the spire
  const burjH = (t) => BURJ * ease.out(inv(burjIn, burjIn + 1.0, t));
  const towersGone = (t) => smooth(burjIn - 0.1, burjIn + 0.5, t);

  function sky(c, t) {
    const g = c.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, '#13304A'); g.addColorStop(0.4, '#3E7A86'); g.addColorStop(0.75, '#F0B27A'); g.addColorStop(1, '#F7D9A4');
    c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
    K.glow(c, 880, G - 520, 560, '#FFE0A8', 0.5); K.glow(c, 880, G - 520, 150, '#FFF3D6', 0.7);
    c.save(); c.fillStyle = 'rgba(255,236,206,0.22)';
    for (const k of clouds) { const x = (k.x + t * k.v) % 1700 - 300; c.beginPath(); c.ellipse(x, k.y, k.w, k.w * 0.1, 0, 0, 7); c.ellipse(x + k.w * 0.4, k.y - k.w * 0.05, k.w * 0.55, k.w * 0.09, 0, 0, 7); c.fill(); }
    c.restore();
  }
  function farRidge(c, t) { // blue distant tepuis
    c.fillStyle = '#7C9CA3'; c.beginPath(); c.moveTo(0, G);
    for (let x = 0; x <= W; x += 40) { const h = 120 + Math.max(0, 260 * Math.sin(x * 0.0048 + 0.8)) * (x > 120 ? 1 : 0.3) + 40 * Math.sin(x * 0.03); c.lineTo(x, G - h); }
    c.lineTo(W, G); c.fill();
  }
  function cliff(c, t) {
    const sc = s(t), top = yOf(DROP, t);
    c.save();
    const g = c.createLinearGradient(480, 0, W, 0); g.addColorStop(0, '#6B3524'); g.addColorStop(0.45, '#4A2418'); g.addColorStop(1, '#2A1410');
    c.fillStyle = g; c.beginPath(); c.moveTo(edge[0], G);
    for (let i = 0; i < edge.length; i++) c.lineTo(edge[i] + (i > 24 ? (i - 24) * 3 : 0), yOf(i * 30, t) - 0);
    c.lineTo(edge[30] - 6, top); c.lineTo(W + 40, top - 6); c.lineTo(W + 40, G); c.closePath(); c.fill();
    // vertical rock striations and a lit left edge
    c.save(); c.clip();
    c.strokeStyle = 'rgba(20,6,4,0.45)'; c.lineWidth = 3;
    const sr = K.rng(2);
    for (let i = 0; i < 26; i++) { const x = 520 + sr() * 560; c.beginPath(); c.moveTo(x, top); c.lineTo(x + (sr() - 0.5) * 40, G); c.stroke(); }
    const lg = c.createLinearGradient(0, top, 0, G); lg.addColorStop(0, 'rgba(255,190,120,0.35)'); lg.addColorStop(0.5, 'rgba(255,150,90,0.08)'); lg.addColorStop(1, 'rgba(0,0,0,0.5)');
    c.fillStyle = lg; c.fillRect(0, top - 10, W, G - top + 10);
    c.restore();
    // plateau scrub on top
    c.fillStyle = '#1B2A1A'; for (let x = 540; x < W + 40; x += 34) { c.beginPath(); c.arc(x, top - 2, 22 + (x * 7 % 13), Math.PI, 0); c.fill(); }
    c.restore();
  }
  function fall(c, t) {
    const sc = s(t), top = yOf(DROP, t), len = G - top;
    const xAt = (v) => FX + Math.sin(v * 3.1 + t * 0.5) * 4 * v;                // slight sway
    const hw = (v) => lerp(16, 54, v ** 0.8);                                   // the column widens as it falls
    c.save();
    const body = c.createLinearGradient(0, top, 0, G);
    body.addColorStop(0, 'rgba(240,250,255,0.95)'); body.addColorStop(0.7, 'rgba(225,240,250,0.7)'); body.addColorStop(1, 'rgba(225,240,250,0.3)');
    c.fillStyle = body; c.beginPath();
    for (let i = 0; i <= 30; i++) { const v = i / 30; c.lineTo(xAt(v) - hw(v), top + v * len); }
    for (let i = 30; i >= 0; i--) { const v = i / 30; c.lineTo(xAt(v) + hw(v), top + v * len); }
    c.fill();
    c.clip();
    c.lineCap = 'round';
    for (const k of streaks) { // streaks that run down the column
      const v0 = ((k.ph + t * 0.55 * k.v) % 1), v1 = Math.min(1, v0 + 0.16 * k.v), x = (u, v) => xAt(v) + (k.u - 0.5) * 2 * hw(v) * 0.92;
      c.strokeStyle = `rgba(255,255,255,${k.a})`; c.lineWidth = k.w;
      c.beginPath(); c.moveTo(x(0, v0), top + v0 * len); c.lineTo(x(0, v1), top + v1 * len); c.stroke();
    }
    c.restore();
    // the lip
    c.save(); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(FX - 18, top - 4, 36, 8); c.restore();
  }
  function mistAt(c, t) { // spray and cloud at the foot
    const sc = s(t);
    c.save();
    for (const m of mist) {
      const ph = (m.ph + t * m.v) % 1, x = FX + m.u * 340 + Math.sin(t * 0.8 + m.ph * 9) * 14, y = G - 20 - ph * 260;
      K.glow(c, x, y, m.s * (0.6 + ph * 0.7), '#EAF6FF', 0.11 * Math.sin(Math.PI * ph) + 0.02);
    }
    c.restore();
  }
  function jungle(c, t) {
    const g = c.createLinearGradient(0, G - 20, 0, H); g.addColorStop(0, '#16301F'); g.addColorStop(0.12, '#0C1A12'); g.addColorStop(1, '#050B08');
    c.fillStyle = g; c.fillRect(-40, G, W + 80, H - G + 40);
    for (const q of trees) S.tree(c, q.x, G + 6, s(t) * 1.15, q.h, '#0B1B12');
    const m = c.createLinearGradient(0, G - 110, 0, G + 40); m.addColorStop(0, 'rgba(240,226,200,0)'); m.addColorStop(0.7, 'rgba(240,226,200,0.3)'); m.addColorStop(1, 'rgba(240,226,200,0)');
    c.fillStyle = m; c.fillRect(0, G - 110, W, 150);
  }
  // a dashed height line; the name and value go on the right (above or below the line)
  function line(c, t, h, col, a) {
    if (a <= 0) return;
    const y = yOf(h, t);
    c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 3; c.setLineDash([16, 12]);
    c.beginPath(); c.moveTo(K.TAPE + 14, y); c.lineTo(W, y); c.stroke(); c.restore();
    return y;
  }

  function draw(c, t) {
    later = [];
    sky(c, t); farRidge(c, t); cliff(c, t); fall(c, t); mistAt(c, t); jungle(c, t);

    // the drop line, from the moment the number is said
    const dv = on(t, b.drop.start + 0.5, 0.3) * (1 - smooth(burjIn + 0.8, burjIn + 1.2, t));
    const dl = on(t, b.drop.start + 0.5, 0.3);
    let y = line(c, t, DROP, C.yellow, dl);
    if (y !== undefined) {
      label('ANGEL FALLS', 980, y - 66, { font: 'B700', size: 38, fill: C.yellow, align: 'right', alpha: dv, track: 1, stroke: 8 });
      label('807 m DROP', 980, y - 12, { font: 'A900', size: 54, fill: C.white, align: 'right', alpha: dv, stroke: 12 });
    }
    // Eiffel, then the Empire State on its spire
    const tw = 1 - towersGone(t), sc = s(t);
    const eh = eifH(t);
    if (eh > 0.5 && tw > 0) {
      c.save(); c.translate(BX, G); c.scale(1, eh / EIF); // rises out of the ground to its true height
      S.silhouette(c, S.eiffel, 0, 0, sc, { fill: '#15202C', rim: '#FFC98A', rimSide: 1, rimPx: 2.5, alpha: tw });
      c.restore();
      c.save(); c.strokeStyle = '#15202C'; c.lineWidth = 3.2; c.globalAlpha = tw; c.beginPath(); c.moveTo(BX, G - 250 * sc * eh / EIF); c.lineTo(BX, G - eh * sc); c.stroke(); c.restore();
    }
    const ed = empDrop(t);
    if (b.empire.start < t && tw > 0) {
      const base = EIF + (1 - ed) * 330; // dropped in from above
      S.silhouette(c, S.empire, BX, yOf(base, t), sc, { fill: '#2A1F1C', rim: '#FFC98A', rimSide: 1, rimPx: 2.5, alpha: tw * smooth(empIn, empIn + 0.2, t) });
      S.windows(c, S.empire, BX, yOf(base, t), sc, { w: 60, h: 380, seed: 4, dx: 6, dy: 9, density: 0.4, alpha: tw * 0.7 });
    }
    // labels for the towers sit to the right of them, below their top lines
    const ev = between(t, b.eiffel.start + 0.9, 0.3, b.empire.start + 0.6, 0.4);
    if (ev > 0) { const yy = yOf(EIF, t); line(c, t, EIF, '#7FE0F5', ev * 0.7); label('EIFFEL TOWER', 340, yy - 70, { font: 'B700', size: 38, fill: '#7FE0F5', align: 'left', alpha: ev, track: 1, stroke: 8 }); label('330 m', 340, yy - 14, { font: 'A900', size: 54, align: 'left', alpha: ev, stroke: 12 }); }
    const mv = between(t, b.empire.start + 1.5, 0.3, b.burj.start, 0.4);
    if (mv > 0) { const yy = yOf(EIF, t); label('EMPIRE STATE', 340, yy + 40, { font: 'B700', size: 38, fill: '#FFB86B', align: 'left', alpha: mv, track: 1, stroke: 8 }); label('443 m', 340, yy + 96, { font: 'A900', size: 54, align: 'left', alpha: mv, stroke: 12 }); }
    // together: 773 m, with the 34 m still missing
    const sv = between(t, b.sum.start + 0.4, 0.3, b.burj.start - 0.1, 0.4);
    if (sv > 0) {
      const y773 = yOf(EIF + EMP, t), y807 = yOf(DROP, t);
      line(c, t, EIF + EMP, '#FFB86B', sv);
      c.save(); c.globalAlpha = sv; c.strokeStyle = C.red; c.lineWidth = 6; c.beginPath(); c.moveTo(1010, y807); c.lineTo(1010, y773); c.moveTo(992, y807); c.lineTo(1028, y807); c.moveTo(992, y773); c.lineTo(1028, y773); c.stroke(); c.restore();
      label('TWO TOWERS 773 m', 960, y773 + 56, { font: 'A900', size: 46, fill: '#FFB86B', align: 'right', alpha: sv, stroke: 11 });
      label('34 m SHORT', 960, y773 + 104, { font: 'B800', size: 44, fill: C.red, align: 'right', alpha: sv, stroke: 10, track: 1 });
    }
    // the Burj Khalifa stands in their place
    const bh = burjH(t);
    if (bh > 0.5) {
      c.save(); c.translate(BX, G); c.scale(1, bh / BURJ);
      S.silhouette(c, S.burj, 0, 0, sc, { fill: '#1B2A38', rim: '#FFD9A0', rimSide: 1, rimPx: 2.5 });
      c.restore();
      S.windows(c, S.burj, BX, G - 0 * sc, sc * bh / BURJ, { w: 64, h: 770, seed: 8, dx: 8, dy: 13, density: 0.4, alpha: 0.6 });
      const bv = on(t, burjIn + 1.0, 0.3);
      const yb = line(c, t, BURJ, '#FFB86B', bv * 0.0);
      if (bv > 0) {
        const y828 = yOf(BURJ, t), y807 = yOf(DROP, t);
        c.save(); c.globalAlpha = bv; c.strokeStyle = '#FFB86B'; c.lineWidth = 3; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(K.TAPE + 14, y828); c.lineTo(420, y828); c.stroke(); c.restore();
        label('BURJ KHALIFA 828 m', 330, y828 + 56, { font: 'A900', size: 44, fill: '#FFB86B', align: 'left', alpha: bv, stroke: 11 });
        label('21 m TALLER', 330, y828 + 112, { font: 'B800', size: 44, fill: C.white, align: 'left', alpha: bv, stroke: 10, track: 1 });
      }
    }
    // birds
    c.save(); c.strokeStyle = '#223038'; c.lineWidth = 3;
    for (const bd of birds) { const x = (bd.x0 + t * bd.v) % 1600 - 260, y2 = bd.y + Math.sin(t * 0.7 + bd.ph) * 20, f = Math.sin(t * 7 + bd.ph) * bd.s * 0.5; c.beginPath(); c.moveTo(x - bd.s, y2 - f); c.quadraticCurveTo(x - bd.s * 0.4, y2 - bd.s * 0.3, x, y2); c.quadraticCurveTo(x + bd.s * 0.4, y2 - bd.s * 0.3, x + bd.s, y2 - f); c.stroke(); }
    c.restore();
    K.drawTape(c, { y0: G, scale: s(t), dir: 1 });
  }

  function overlay(c, t) {
    later.forEach((f) => f(c));
    const f = on(t, b.end.start - 0.1, 0.4);
    text(c, '807 m: ONE UNBROKEN DROP', 594, 1230, { font: 'A900', size: 56, fill: C.yellow, alpha: f, stroke: 14 });
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 35, gain: 0.7 }, { t: 0.05, type: 'whoosh', d: 1.6, peak: 0.5, up: false, lo: 200, hi: 2600, gain: 0.5 },
    { t: b.drop.start + 0.5, type: 'impact', size: 1.0, gain: 0.7 }, { t: b.eiffel.start + 0.15, type: 'whoosh', d: 0.9, peak: 0.5, up: true, lo: 200, hi: 2400, gain: 0.5 },
    { t: b.eiffel.start + 1.0, type: 'tick', gain: 0.6 }, { t: empIn + 0.5, type: 'impact', size: 1.1, gain: 0.8 }, { t: b.empire.start + 1.5, type: 'tick', gain: 0.6 },
    { t: b.sum.start + 0.4, type: 'pop', pitch: 0.9, gain: 0.5 }, { t: b.sum.start + 1.4, type: 'tick', gain: 0.7 },
    { t: burjIn - 0.4, type: 'riser', d: 1.2, note: 45, gain: 0.6 }, { t: burjIn + 1.0, type: 'impact', size: 1.2, gain: 0.9 }, { t: burjIn + 1.0, type: 'chime', note: 79, chord: [0, 4, 7, 12], gain: 0.5 },
    { t: b.end.start + 0.1, type: 'chime', note: 69, chord: [0, 3, 7, 12], gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.3, drums: 0 }, { t: b.drop.start, pad: 0.9, bass: 0.6, arp: 0.5, drums: 0.4 }, { t: b.eiffel.start, pad: 1, bass: 0.8, arp: 0.6, drums: 0.6 },
    { t: burjIn - 0.4, pad: 1, bass: 0.8, arp: 0.7, drums: 0.7 }, { t: b.end.start, pad: 0.8, bass: 0, arp: 0, drums: 0 },
  ];
  return {
    draw, overlay, cues, sections,
    captions: { y: 1476, x: 575, size: 92, max: 830 },
    shutter: () => 1,
  };
}

// The longest lightning flash ever recorded, against the Burj Khalifa laid end to end.
// Sources: WMO-certified record, 829 +/- 8 km, 22 Oct 2017, eastern Texas to near Kansas City, duration 7.39 s,
//   NASA GOES-16 GLM data (Peterson et al., Bulletin of the American Meteorological Society 106(9), 2025; WMO press release 31 Jul 2025).
// Burj Khalifa 828 m tall (CTBUH Skyscraper Center). 829,000 / 828 = 1,001 towers: the row of 1,000 reaches 828 km.
// Scale: the bolt and the row of towers always share one horizontal scale (metres to pixels). Tower length is true;
// from 10 towers on, their height is exaggerated so they stay visible (said on screen). The bolt's wiggles are only a drawing.
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text, num } = K;
const L = 829000, TOW = 828, TH = 128, X0 = 100, G = 1180, BY = 470, DUR = 7.39;
const S3 = 880 / L, S0 = 1.05;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(21);
  const clouds = Array.from({ length: 16 }, () => ({ x: r() * 1300 - 100, y: 40 + r() * 230, r: 190 + r() * 190, v: 6 + r() * 10 }));
  const rain = Array.from({ length: 150 }, () => ({ x: r() * W, y: r() * H, v: 1500 + r() * 900, l: 26 + r() * 40, a: 0.1 + r() * 0.2 }));
  const hills = (seed, amp, step) => { const q = K.rng(seed); return Array.from({ length: 40 }, () => amp * (0.3 + q())); };
  const hillA = hills(5, 70, 40), hillB = hills(9, 40, 40);
  const branches = Array.from({ length: 60 }, () => ({ u: r(), l: 50 + r() * 110, d: r() < 0.5 ? -1 : 1, k: r() }));
  const strokes = Array.from({ length: 8 }, (_, i) => ({ u: 0.06 + (i + r() * 0.7) / 8.6 * 0.9, p: 0.9 + r() * 1.2, ph: r() * 3 }));

  // ---- camera: pixels per metre, anchored at the left end of everything ----
  const topple0 = b.burj.start + 1.15;
  const scale = (t) => kfLog(t, [[0, S3], [b.burj.start - 0.5, S3, 'linear'], [b.burj.start + 0.8, S0, 'inOut'], [b.ten.start - 0.05, S0, 'linear'], [b.ten.start + 1.0, 0.105, 'inOut'],
    [b.hundred.start - 0.1, 0.105, 'linear'], [b.hundred.start + 0.9, 0.0105, 'inOut'], [b.thousand.start - 0.1, 0.0105, 'linear'], [b.thousand.start + 1.4, S3, 'inOut'], [T, S3 * 1.03, 'linear']]);
  const sc = (t) => scale(t) * Math.exp(0.012 * t / T);
  const head = (t) => clamp(0.1 + 0.9 * t / DUR);
  const upr = (t) => ease.outBounce(inv(topple0, topple0 + 1.0, t)); // 0 standing .. 1 lying
  // how many towers are laid down
  const count = (t) => kf(t, [[0, 1], [b.ten.start + 0.2, 1, 'linear'], [b.ten.start + 1.9, 10, 'out'], [b.hundred.start + 0.1, 10, 'linear'], [b.hundred.start + 1.1, 100, 'inOut'],
    [b.thousand.start + 0.05, 100, 'linear'], [b.thousand.start + 1.45, 1000, 'inOut']]);
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.4) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));

  const flash = (t) => {
    let f = t < DUR + 0.3 ? 0.35 + 0.65 * hash(Math.floor(t * 16)) : 0.12 * hash(Math.floor(t * 12));
    for (const k of strokes) { const ph = (t + k.ph) % k.p; if (k.u < head(t) && ph < 0.16) f = Math.max(f, 1 - ph / 0.16); }
    return clamp(f);
  };
  const wander = (u) => 80 * Math.sin(u * 7 + 1) + 45 * Math.sin(u * 19);

  function sky(c, t) {
    const f = flash(t), g = c.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, '#050816'); g.addColorStop(0.55, '#101A3E'); g.addColorStop(0.9, '#2B3A6B'); g.addColorStop(1, '#4A5C8C');
    c.fillStyle = g; c.fillRect(-40, -40, W + 80, G + 40);
    K.glow(c, 540, G - 80, 900, '#7FA0FF', 0.1 + 0.16 * f);
    for (const k of clouds) { // a heavy ceiling of cloud, lit from inside when it flashes
      const x = ((k.x + t * k.v) % 1400) - 160;
      c.save(); const q = c.createRadialGradient(x, k.y, 0, x, k.y, k.r);
      q.addColorStop(0, 'rgba(8,10,26,0.95)'); q.addColorStop(0.6, 'rgba(10,14,36,0.7)'); q.addColorStop(1, 'rgba(10,14,36,0)');
      c.fillStyle = q; c.fillRect(x - k.r, k.y - k.r, k.r * 2, k.r * 2); c.restore();
      K.glow(c, x, k.y + 40, k.r * 0.7, '#6F8CE0', 0.14 * f);
    }
  }
  function land(c, t) {
    const g = c.createLinearGradient(0, G, 0, H); g.addColorStop(0, '#0C1426'); g.addColorStop(0.2, '#070B18'); g.addColorStop(1, '#03050C');
    c.fillStyle = g; c.fillRect(-40, G - 2, W + 80, H - G + 60);
    for (const [arr, col, k] of [[hillA, '#0A1020', 2.2], [hillB, '#070C19', 3.4]]) {
      c.fillStyle = col; c.beginPath(); c.moveTo(-40, G + 2);
      for (let i = 0; i < arr.length; i++) c.lineTo(-40 + i * 40 - ((t * k) % 40), G - arr[i]);
      c.lineTo(W + 80, G + 2); c.fill();
    }
  }
  function bolt(c, t) {
    const s = sc(t), h = head(t), f = flash(t);
    const pts = []; let tipX = null;
    for (let x = X0; x < W + 20; x += 12) {
      const w = (x - X0) / s, u = w / L; if (u > h) { tipX = X0 + h * L * s; break; }
      const j = (hash(Math.floor(x / 12) + Math.floor(t * 18) * 131) - 0.5) * 30;
      pts.push([x, BY + wander(u) + j]);
    }
    if (tipX !== null && tipX < W + 20) { const u = h; pts.push([tipX, BY + wander(u)]); }
    if (pts.length < 2) return;
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.globalCompositeOperation = 'lighter';
    const draw = (lw, col, a) => { c.lineWidth = lw; c.strokeStyle = col; c.globalAlpha = a * (0.7 + 0.3 * f); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
    draw(34, '#4C6DE0', 0.16); draw(14, '#8FB0FF', 0.35); draw(6, '#DCE8FF', 0.9); draw(2.4, '#FFFFFF', 1);
    // branches hang off the main channel
    c.lineWidth = 3; c.strokeStyle = '#BCD0FF';
    for (const k of branches) {
      if (k.u > h) continue;
      const x = X0 + k.u * L * s; if (x < X0 || x > W) continue;
      c.globalAlpha = 0.5 * (0.4 + 0.6 * hash(k.k * 99 + Math.floor(t * 10)));
      let px = x, py = BY + wander(k.u); c.beginPath(); c.moveTo(px, py);
      for (let i = 1; i <= 4; i++) { px += k.d * (8 + hash(k.k * 7 + i + Math.floor(t * 12)) * 16); py += k.l / 4; c.lineTo(px, py); }
      c.stroke();
    }
    c.restore();
    if (tipX !== null && tipX < W && t < DUR + 0.1) K.glow(c, tipX, BY + wander(h), 120, '#BFD4FF', 0.9);
    // the strokes that reach the ground
    for (const k of strokes) {
      const ph = (t + k.ph) % k.p, x = X0 + k.u * L * s;
      if (k.u > h || ph > 0.16 || x < X0 || x > W - 20) continue;
      const a = 1 - ph / 0.16; let px = x, py = BY + wander(k.u) + 10;
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
      const path = [[px, py]]; for (let i = 1; i <= 14; i++) { px += (hash(k.u * 500 + i + Math.floor(t * 30)) - 0.5) * 60; py = BY + 10 + (G - BY - 10) * i / 14; path.push([px, py]); }
      for (const [lw, col, al] of [[22, '#4C6DE0', 0.18], [8, '#9FBBFF', 0.5], [3, '#FFFFFF', 1]]) { c.lineWidth = lw; c.strokeStyle = col; c.globalAlpha = a * al; c.beginPath(); path.forEach(([x2, y2], i) => (i ? c.lineTo(x2, y2) : c.moveTo(x2, y2))); c.stroke(); }
      c.restore(); K.glow(c, px, G, 90, '#BFD4FF', 0.5 * a);
    }
  }
  function rainFx(c, t) {
    c.save(); c.strokeStyle = '#A8C0F0'; c.lineWidth = 1.6;
    for (const q of rain) { const y = (q.y + t * q.v) % (H + 80) - 40, x = (q.x - t * q.v * 0.18 + 2000) % (W + 60); c.globalAlpha = q.a; c.beginPath(); c.moveTo(x, y); c.lineTo(x - q.l * 0.18, y + q.l); c.stroke(); }
    c.restore();
  }

  // one tower lying down with its base at world metre w0, its spire to the right
  function lying(c, w0, s, ky, fill, rim) {
    c.save(); c.translate(X0 + w0 * s, G); c.rotate(Math.PI / 2); c.scale(1, ky);
    S.silhouette(c, S.burj, -TH / 2 * s / (s) * s, 0, s, { fill, rim, rimSide: 1, rimPx: 1.5 });
    c.restore();
  }
  const palette = ['#B9CBE6', '#8CA3C6'];
  function towers(c, t) {
    const s = sc(t), n = count(t), stand = 1 - upr(t);
    const th = TH * s, ky = Math.max(1, 16 / th);
    if (t < topple0 + 1.1 && n <= 1.01) { // the first tower: it stands, then topples to the right
      const ang = (1 - stand) * Math.PI / 2;
      c.save(); c.translate(X0, G); c.rotate(ang);
      S.silhouette(c, S.burj, -TH / 2 * s, 0, s, { fill: palette[0], rim: '#FFC98A', rimSide: 1, rimPx: 2 });
      S.windows(c, S.burj, -TH / 2 * s, 0, s, { w: 64, h: 770, seed: 8, dx: 8, dy: 13, density: 0.35, alpha: 0.5 });
      c.restore(); return;
    }
    const px = TOW * s;
    c.save(); c.beginPath(); c.rect(X0 - 4, 0, n * px + 4, H); c.clip();
    if (px >= 3) {
      const k0 = Math.max(0, Math.floor((0 - X0) / px) - 1), k1 = Math.min(Math.ceil(n), Math.ceil((W - X0) / px) + 1);
      for (let k = k0; k < k1; k++) lying(c, k * TOW, s, ky, palette[k % 2], k === 0 ? '#FFC98A' : undefined);
    } else { // too small for shapes: one bar of the true length, with a tick at every hundred towers
      const hh = 16, g = c.createLinearGradient(0, G - hh, 0, G); g.addColorStop(0, '#DCE8FF'); g.addColorStop(1, '#8CA3C6');
      c.fillStyle = g; c.fillRect(X0, G - hh, n * px, hh);
      c.fillStyle = 'rgba(8,12,26,0.6)'; for (let k = 100; k < n; k += 100) c.fillRect(X0 + k * px - 1, G - hh, 2, hh);
    }
    c.restore();
    // the head of the row, where the next tower lands
    if (n < 999.5 && n > 1.5) K.glow(c, X0 + n * px, G - 8, 60, '#FFD426', 0.35);
  }
  let later = [];
  const label = (...a) => later.push((c) => text(c, ...a));

  function draw(c, t) {
    later = [];
    const [sx, sy] = K.shake(t, topple0 + 0.28, 16);
    c.translate(sx + Math.sin(t * 0.8) * 2, sy);
    sky(c, t); land(c, t); bolt(c, t); towers(c, t); rainFx(c, t);
    K.reflect(c, G, 0.22, 200);
  }

  function overlay(c, t) {
    const s = sc(t), h = head(t);
    // the whole flash: its length, then the two ends
    const st = between(t, b.time.start + 0.55, 0.15, b.burj.start - 0.2, 0.3);
    const dim = (1 - st) * on(t, 0.9, 0.35) * (1 - smooth(b.burj.start - 0.5, b.burj.start, t)) + on(t, b.thousand.start + 1.3, 0.4);
    if (dim > 0) {
      const x1 = X0 + L * s, y = BY + 200;
      c.save(); c.globalAlpha = Math.min(1, dim); c.strokeStyle = C.yellow; c.lineWidth = 5;
      c.beginPath(); c.moveTo(X0, y); c.lineTo(x1, y); c.moveTo(X0, y - 18); c.lineTo(X0, y + 18); c.moveTo(x1, y - 18); c.lineTo(x1, y + 18); c.stroke(); c.restore();
      text(c, '829 km', (X0 + x1) / 2, y + 190, { font: 'A900', size: 150, fill: C.yellow, stroke: 22, alpha: Math.min(1, dim) });
    }
    const ends = between(t, b.where.start + 0.1, 0.3, b.time.start + 0.4, 0.4);
    text(c, 'EAST TEXAS', X0 - 40, BY + 262, { font: 'B700', size: 38, align: 'left', alpha: ends, stroke: 9, track: 1 });
    text(c, 'NEAR KANSAS CITY', X0 + L * s + 30, BY + 262, { font: 'B700', size: 40, align: 'right', alpha: ends, stroke: 9, track: 1 });
    // the stopwatch stamp, when the flash has finished
    if (st > 0) {
      const k = ease.outBack(inv(b.time.start + 0.55, b.time.start + 0.95, t));
      c.save(); c.translate(540, 900); c.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k);
      text(c, '7.39 s', 0, 0, { font: 'A900', size: 190, fill: C.white, stroke: 26, alpha: st });
      text(c, 'FROM FIRST SPARK TO LAST', 0, 70, { font: 'B700', size: 42, fill: '#BFD0FF', stroke: 10, alpha: st, track: 2 });
      c.restore();
    }
    // the tower: its name, then the running count
    const bj = between(t, topple0 + 1.3, 0.3, b.ten.start - 0.1, 0.3);
    text(c, 'BURJ KHALIFA', 540, G - 230, { font: 'B700', size: 40, fill: '#FFC98A', alpha: bj, stroke: 9, track: 2 });
    text(c, '828 m', 540, G - 170, { font: 'A900', size: 72, alpha: bj, stroke: 14 });
    const n = count(t), cv = on(t, b.ten.start + 0.15, 0.3) * (1 - smooth(T - 0.01, T, t));
    const len = n * TOW / 1000, nn = Math.round(n);
    if (cv > 0) {
      text(c, `${num(nn)} TOWERS`, 540, G + 105, { font: 'A900', size: 100, fill: C.yellow, stroke: 20, alpha: cv });
      text(c, `${num(len, len < 100 ? 1 : 0)} km, END TO END`, 540, G + 168, { font: 'B700', size: 42, fill: '#D6DBEC', stroke: 10, alpha: cv, track: 1 });
    }
    if (t > b.ten.start + 0.5 && t < b.thousand.start + 1.4) text(c, 'LENGTH TO SCALE, HEIGHT EXAGGERATED', 540, G + 218, { font: 'B600', size: 34, fill: '#8FA0C8', stroke: 8, alpha: on(t, b.ten.start + 0.8, 0.3) * 0.9, track: 1 });
    later.forEach((f) => f(c));
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 31, gain: 0.7 }, { t: 0.0, type: 'zap', gain: 0.9 }, { t: 0.35, type: 'impact', size: 1.3, gain: 0.7 }, { t: 1.7, type: 'zap', gain: 0.6 },
    { t: 3.3, type: 'zap', gain: 0.6 }, { t: 5.0, type: 'riser', d: 2.3, note: 43, gain: 0.5 }, { t: DUR + 0.02, type: 'impact', size: 1.1, gain: 0.8 }, { t: b.time.start + 0.55, type: 'stamp', gain: 0.8 },
    { t: b.burj.start - 0.3, type: 'whoosh', d: 1.3, peak: 0.6, up: true, lo: 200, hi: 2400, gain: 0.6 }, { t: topple0 + 0.28, type: 'impact', size: 1.2, gain: 0.9 }, { t: topple0 + 1.3, type: 'tick', gain: 0.6 },
    { t: b.ten.start + 0.1, type: 'whoosh', d: 1.0, peak: 0.5, up: false, lo: 300, hi: 2600, gain: 0.5 },
    ...Array.from({ length: 9 }, (_, i) => ({ t: b.ten.start + 0.25 + i * 0.17, type: 'tick', gain: 0.45 })),
    { t: b.hundred.start - 0.1, type: 'whoosh', d: 1.0, peak: 0.6, up: false, lo: 200, hi: 2800, gain: 0.6 }, { t: b.hundred.start + 1.0, type: 'pop', pitch: 1.1, gain: 0.5 },
    { t: b.thousand.start - 0.1, type: 'riser', d: 1.5, note: 47, gain: 0.6 }, { t: b.thousand.start + 1.45, type: 'impact', size: 1.3, gain: 0.9 }, { t: b.thousand.start + 1.45, type: 'chime', note: 79, chord: [0, 4, 7, 12], gain: 0.5 },
    { t: b.end.start + 0.1, type: 'zap', gain: 0.5 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0.4, arp: 0.3, drums: 0 }, { t: b.time.start, pad: 0.9, bass: 0.7, arp: 0.6, drums: 0.5 }, { t: b.burj.start, pad: 1, bass: 0.8, arp: 0.6, drums: 0.6 },
    { t: b.thousand.start, pad: 1, bass: 1, arp: 0.8, drums: 0.8 }, { t: b.end.start, pad: 0.8, bass: 0, arp: 0.2, drums: 0 },
  ];
  return {
    draw, overlay, cues, sections,
    captions: { y: 1476, x: 575, size: 92, max: 830 },
    shutter: (t) => { const v = Math.abs(Math.log(scale(t + 0.01) / scale(t - 0.01))) / 0.02; return v < 0.6 ? 1 : clamp(Math.ceil(v * 2.2), 2, 8); },
  };
}

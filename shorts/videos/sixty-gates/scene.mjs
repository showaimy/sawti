// The Danyang–Kunshan Grand Bridge (China, Jinghu high-speed railway viaduct) against the Golden Gate Bridge, at one horizontal scale.
// Sources: Guinness World Records "Longest bridge": Danyang–Kunshan Grand Bridge, 164.8 km (102.4 mi), opened June 2011 (guinnessworldrecords.com/world-records/longest-bridge).
// Golden Gate Bridge District, "Facts and figures": total length 8,981 ft = 2,737 m; main span 4,200 ft = 1,280 m; towers 746 ft = 227 m above water (goldengate.org).
// 164.8 / 2.737 = 60.2, so "sixty". Bullet train: 164.8 km / 300 km/h = 33 min (line runs at up to 300 km/h), "about half an hour".
// Horizontal scale is true everywhere. Vertical: the viaduct deck height (25 m), the scenery and the train are illustrative; in the zoomed-out shots heights are
// stretched (x4, then x8) and the screen says so. The last bar is a diagram: each icon is one Golden Gate, not to scale in height.
import * as K from '../../engine/lib/core.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text } = K;
const L0 = -300, GG = 2737, NGG = 60, LEN = GG * NGG;        // bridge start (m), one Golden Gate, copies, laid length
const DECK = 25, HC = 12, V = 83.3;                           // viaduct deck height, camera height (m), train speed 300 km/h in m/s

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(21);
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.3) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));
  const clouds = Array.from({ length: 9 }, () => ({ x: r() * 1400, y: 160 + r() * 620, w: 150 + r() * 260, v: 5 + r() * 9, a: 0.35 + r() * 0.4 }));
  const birds = Array.from({ length: 7 }, () => ({ x: r() * 1300, y: 300 + r() * 450, v: 40 + r() * 40, ph: r() * 6 }));
  const glints = Array.from({ length: 70 }, () => ({ x: r() * 3000, y: r(), w: 20 + r() * 60, a: 0.2 + r() * 0.5 }));
  const hills = Array.from({ length: 14 }, (_, i) => ({ x: i * 240 - 200, h: 20 + r() * 40, w: 200 + r() * 200 }));

  const tGG = b.gg.start + 0.1, tLine = b.line.start, tStill = b.still.start, tHalf = b.half.start, tEnd = b.end.start;
  const tZoom0 = b.rail.start + 0.6, tZoom1 = tGG - 0.6, tIn = tEnd + 1.9;
  const xn = (t) => 300 + V * t;                             // the nose of the train, metres
  const sc = (t) => kfLog(t, [[0, 14], [tZoom0, 12], [tZoom1, 0.34, 'inOut'], [tLine + 0.1, 0.34], [tLine + 1.6, 0.0365, 'inOut'], [tIn, 0.0365], [T, 14, 'inOut5']]);
  const wyOf = (t) => kf(t, [[0, 1330], [tZoom0, 1330], [tZoom1, 1090, 'inOut'], [tLine + 0.1, 1090], [tLine + 1.6, 1060, 'inOut'], [tIn, 1060], [T, 1330, 'inOut5']]);
  const eyOf = (t) => kf(t, [[0, 1], [tZoom1 - 0.6, 1], [tZoom1 + 0.4, 4, 'inOut'], [tLine + 0.1, 4], [tLine + 1.6, 8, 'inOut'], [tIn, 8], [T - 0.5, 1, 'inOut5']]);
  const CX_LINE = L0 + (540 - 120) / 0.0365, CX_END = L0 + LEN - (960 - 540) / 0.0365;
  const pan = (t) => ease.inOut(inv(tStill - 0.05, tStill + 2.55, t));
  const cxOf = (t) => {
    const follow = xn(t) - lerp(230, 0, smooth(tZoom0, tZoom1, t)) / sc(t);
    const toLine = smooth(tLine + 0.1, tLine + 1.6, t);
    const endX = (q) => lerp(CX_LINE, CX_END - 1800, pan(q)) + 700 * Math.max(0, q - tStill);
    let x = lerp(follow, CX_LINE, toLine);
    if (t > tStill - 0.05) x = endX(t);
    if (t > tIn) { const k = ease.inOut5(inv(tIn, T, t)); x = Math.exp(lerp(Math.log(endX(tIn) + 1e6), Math.log(xn(T) - 230 / 14 + 1e6), k)) - 1e6; }
    return x;
  };
  let cam = {};
  const setCam = (t) => { const s = sc(t); cam = { s, cx: cxOf(t), wy: wyOf(t), ey: eyOf(t) }; cam.hy = cam.wy - HC * s; };
  const X = (x) => 540 + (x - cam.cx) * cam.s;
  const Y = (h) => cam.wy - h * cam.s * cam.ey;

  let later = [];
  const label = (...a) => later.push((c) => text(c, ...a));

  function sky(c, t) {
    const hy = Math.min(cam.hy, H);
    const g = c.createLinearGradient(0, 0, 0, hy);
    g.addColorStop(0, '#5E97B0'); g.addColorStop(0.55, '#EDC3A0'); g.addColorStop(1, '#FBE6C6');
    c.fillStyle = g; c.fillRect(-40, -40, W + 80, hy + 80);
    K.glow(c, 760, hy - 330, 520, '#FFE3B0', 0.55);
    c.fillStyle = '#FFF4DA'; c.beginPath(); c.arc(760, hy - 330, 64, 0, 7); c.fill();
    const drift = cam.cx * Math.min(cam.s, 1) * 0.02;
    for (const k of clouds) {
      const x = ((k.x + t * k.v - drift) % 1500 + 1500) % 1500 - 200, y = k.y * (hy / 1300);
      c.save(); c.globalAlpha = k.a; c.fillStyle = '#FFF1E0';
      c.beginPath(); c.ellipse(x, y, k.w, k.w * 0.16, 0, 0, 7); c.ellipse(x + k.w * 0.3, y - k.w * 0.09, k.w * 0.55, k.w * 0.14, 0, 0, 7); c.fill(); c.restore();
    }
    // far shore: haze hills and a line of fields and trees, far away and not to scale
    const par = cam.cx * Math.min(cam.s, 0.6) * 0.05;
    c.fillStyle = '#B5BFA8';
    for (const h of hills) { const x = ((h.x - par) % 2900 + 2900) % 2900 - 300; c.beginPath(); c.ellipse(x, hy + 2, h.w, h.h, 0, Math.PI, 0); c.fill(); }
    c.fillStyle = '#8CA47C'; c.fillRect(-40, hy - 9, W + 80, 14);
    c.fillStyle = '#6F8B63';
    for (let i = 0; i < 40; i++) { const x = ((i * 53 - par * 1.6) % 2200 + 2200) % 2200 - 400; if (x < W + 20 && x > -20) { c.beginPath(); c.ellipse(x, hy - 9, 9 + (i % 4) * 2, 10 + (i % 3) * 4, 0, Math.PI, 0); c.fill(); } }
    for (const k of birds) {
      const x = ((k.x + t * k.v) % 1400) - 150, y = (k.y + Math.sin(t * 0.8 + k.ph) * 30) * (hy / 1300), f = Math.sin(t * 9 + k.ph) * 7;
      c.strokeStyle = 'rgba(40,50,60,0.7)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 14, y - f); c.quadraticCurveTo(x - 6, y - 7, x, y); c.quadraticCurveTo(x + 6, y - 7, x + 14, y - f); c.stroke();
    }
  }
  function water(c, t) {
    const hy = cam.hy;
    const g = c.createLinearGradient(0, hy, 0, H);
    g.addColorStop(0, '#CFE3D2'); g.addColorStop(0.15, '#8FC0BE'); g.addColorStop(1, '#27606A');
    c.fillStyle = g; c.fillRect(-40, hy, W + 80, H - hy + 40);
    c.save(); c.lineCap = 'round';
    for (const k of glints) {
      const depth = Math.pow(k.y, 1.6), y = hy + 6 + depth * (H - hy), len = k.w * (0.4 + depth * 2.2);
      const x = (((k.x - cam.cx * Math.min(cam.s, 40) * (0.15 + depth)) % 2600) + 2600) % 2600 - 700 + Math.sin(t * 1.5 + k.x) * 6;
      if (x < -100 || x > W + 100) continue;
      c.globalAlpha = k.a * (0.5 + 0.5 * Math.sin(t * 3 + k.x)); c.strokeStyle = '#FFF3D6'; c.lineWidth = 1.5 + depth * 3;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke();
    }
    c.restore();
  }

  // ---- the Golden Gate, one unit, left end at x0 (metres) ----
  function goldenGate(c, x0, col, a) {
    const s = cam.s, u = (m) => X(x0 + m), c0 = 1368.5, tw = 640.1, dk = 67, top = 227;
    const px = GG * s;
    if (u(GG) < -20 || u(0) > W + 20) return;
    c.save(); c.globalAlpha = a; c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'butt';
    const lw = (m, min) => Math.max(min, m * s * cam.ey * 0.5);
    // deck
    c.lineWidth = Math.max(2, 7 * s * cam.ey); c.beginPath(); c.moveTo(u(0), Y(dk - 6)); c.lineTo(u(GG), Y(dk - 6)); c.stroke();
    // cables
    c.lineWidth = Math.max(1.6, 2.6 * s * cam.ey * 1.2);
    const mid = 72;
    c.beginPath(); c.moveTo(u(c0 - 983), Y(dk + 2)); c.quadraticCurveTo(u(c0 - 811), Y(dk + 20), u(c0 - tw), Y(top - 6));
    c.quadraticCurveTo(u(c0), Y(2 * mid - top + 6), u(c0 + tw), Y(top - 6));
    c.quadraticCurveTo(u(c0 + 811), Y(dk + 20), u(c0 + 983), Y(dk + 2)); c.stroke();
    // hangers
    if (15 * s > 4.5) { c.lineWidth = 1; c.globalAlpha = a * 0.6; c.beginPath(); for (let m = c0 - tw + 30; m < c0 + tw; m += 30) { const f = (m - c0) / tw, cy = mid + (top - 6 - mid) * f * f; c.moveTo(u(m), Y(cy)); c.lineTo(u(m), Y(dk - 4)); } c.stroke(); c.globalAlpha = a; }
    // towers
    for (const sg of [-1, 1]) {
      const x = u(c0 + sg * tw), w = Math.max(3.5, 15 * s), h0 = Y(0), h1 = Y(top);
      c.fillRect(x - w / 2, h1, w, h0 - h1);
      c.fillRect(x - w * 0.9, h1 - 1, w * 1.8, Math.max(2, 4 * s * cam.ey));
      for (const hh of [105, 150, 195]) c.fillRect(x - w * 0.9, Y(hh), w * 1.8, Math.max(1.5, 5 * s * cam.ey));
    }
    c.restore();
  }

  // ---- the viaduct and the train ----
  function viaduct(c, t) {
    const s = cam.s, xl = cam.cx - 540 / s - 50, xr = cam.cx + 540 / s + 50;
    const a = Math.max(xl, L0), z = Math.min(xr, L0 + LEN);
    if (z <= a) return;
    const yd = Y(DECK), th = Math.max(3, 3.2 * s * cam.ey);
    // reflection of the deck
    c.fillStyle = 'rgba(40,70,80,0.22)'; c.fillRect(X(a), cam.wy + (cam.wy - yd), X(z) - X(a), th);
    // piers every 32 m
    if (32 * s > 5) {
      const pw = Math.max(2, 3.4 * s);
      for (let m = Math.ceil((a - L0) / 32) * 32 + L0; m < z; m += 32) {
        const x = X(m) - pw / 2;
        const g = c.createLinearGradient(x, 0, x + pw, 0); g.addColorStop(0, '#D8D2CA'); g.addColorStop(1, '#8C8783');
        c.fillStyle = g; c.fillRect(x, yd, pw, cam.wy - yd + 2);
        c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x - 1, cam.wy - 1, pw + 2, 3);
      }
    }
    // the box girder: lit top, shaded underside
    c.fillStyle = '#E4DED4'; c.fillRect(X(a), yd, X(z) - X(a), th * 0.55);
    c.fillStyle = '#8F8A88'; c.fillRect(X(a), yd + th * 0.55, X(z) - X(a), th * 0.45);
    // catenary masts every 50 m, and the wire
    if (s > 0.12) {
      const mh = 9 * s * cam.ey, y0 = yd;
      c.strokeStyle = '#6A6661'; c.lineWidth = Math.max(1.2, 0.5 * s);
      c.beginPath(); for (let m = Math.ceil((a - L0) / 50) * 50 + L0; m < z; m += 50) { c.moveTo(X(m), y0); c.lineTo(X(m), y0 - mh); } c.stroke();
      c.lineWidth = Math.max(1, 0.25 * s); c.beginPath(); c.moveTo(X(a), y0 - mh * 0.62); c.lineTo(X(z), y0 - mh * 0.62); c.stroke();
    }
    // the ends of the bridge
    if (xl < L0 + 200 && L0 > xl) { c.fillStyle = '#7C7770'; c.fillRect(X(L0) - 16, yd - 2, 16, cam.wy - yd + 2); }
  }
  function train(c, t) {
    const s = cam.s, x = xn(t), ey = cam.ey, yd = Y(DECK), len = 400;
    if (X(x) < -50 || X(x - len) > W + 50) return;
    if (s < 0.2) { // far: a single bright streak
      c.fillStyle = '#FFFFFF'; c.fillRect(X(x - len), yd - Math.max(5, 3.7 * s * ey), Math.max(7, len * s), Math.max(5, 3.7 * s * ey)); return;
    }
    const ch = 3.7 * s * ey, cw = 25 * s, gap = 0.6 * s;
    for (let i = 0; i < 16; i++) {
      const xr = X(x - i * 25.6 * 1), x0 = xr - cw;
      if (xr < -20 || x0 > W + 20) continue;
      c.save(); c.translate(0, yd);
      c.fillStyle = '#F5F3EE';
      c.beginPath();
      if (i === 0) {
        c.moveTo(x0, 0); c.lineTo(xr + 0, 0); c.lineTo(xr + 2 * s, -ch * 0.2);
        c.quadraticCurveTo(xr + 1.5 * s, -ch * 0.55, xr - 9 * s, -ch); c.lineTo(x0, -ch); c.closePath();
      } else c.rect(x0, -ch, cw - gap, ch);
      c.fill();
      c.fillStyle = '#1F3552'; // windows
      if (i === 0) { c.beginPath(); c.moveTo(xr - 13 * s, -ch * 0.52); c.lineTo(xr - 1.5 * s, -ch * 0.52); c.quadraticCurveTo(xr - 3 * s, -ch * 0.78, xr - 9 * s, -ch * 0.92); c.lineTo(xr - 13 * s, -ch * 0.92); c.fill(); }
      const wn = i === 0 ? 3 : 8;
      for (let k = 0; k < wn; k++) c.fillRect(x0 + (1.2 + k * 2.9) * s, -ch * 0.92, 2 * s, ch * 0.4);
      c.fillStyle = '#2B67B1'; c.fillRect(x0, -ch * 0.3, i === 0 ? cw + 1 * s : cw - gap, ch * 0.09);
      c.fillStyle = '#3A3A40'; c.fillRect(x0, -ch * 0.05, cw - gap, ch * 0.05);
      if (i === 3 && s > 3) { c.fillStyle = '#3A3A40'; c.fillRect(x0 + 10 * s, -ch - 0.5 * s, 4 * s, 0.5 * s); }
      c.restore();
    }
  }

  const copyAlpha = (t) => on(t, tGG, 0.6) * (1 - smooth(tIn, T - 0.4, t));
  const nShown = (t) => (t < tLine + 0.2 ? 1 : t < tStill - 0.2 ? Math.min(NGG, 1 + Math.floor((t - tLine - 0.2) / 0.16)) : NGG);
  const inView = () => Math.max(1, Math.min(NGG, Math.ceil((cam.cx + 540 / cam.s - L0) / GG)));

  function panel(c, t) {
    const a = between(t, tHalf - 0.05, 0.35, T, 0.5) * (1 - smooth(tIn - 0.3, tIn + 0.6, t));
    if (a <= 0) return;
    const x0 = 66, x1 = 1000, y = 905, k = (x1 - x0) / NGG;
    c.save(); c.globalAlpha = a;
    c.fillStyle = 'rgba(10,18,26,0.72)'; c.beginPath(); c.roundRect(34, 690, 990, 560, 26); c.fill();
    text(c, 'ONE ICON = ONE GOLDEN GATE', 540, 752, { font: 'B700', size: 32, fill: '#FFD98A', track: 2 });
    for (let i = 0; i < NGG; i++) {
      const x = x0 + i * k, col = i % 2 ? '#F28C55' : '#D9482B';
      c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 1.4;
      c.fillRect(x + 2.5, y - 34, 1.7, 34); c.fillRect(x + k - 4.2, y - 34, 1.7, 34);
      c.beginPath(); c.moveTo(x + 3.3, y - 33); c.quadraticCurveTo(x + k / 2, y - 6, x + k - 3.3, y - 33); c.stroke();
    }
    c.fillStyle = '#E4DED4'; c.fillRect(x0, y, x1 - x0, 5);
    // the train crossing, in time-lapse
    const f = ease.inOut(inv(tHalf + 0.3, tHalf + 2.9, t)), tx = lerp(x0, x1, f);
    K.glow(c, tx, y, 40, '#FFFFFF', 0.9); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(tx, y, 8, 0, 7); c.fill();
    c.fillStyle = '#2B67B1'; c.fillRect(Math.max(x0, tx - 40), y - 3, Math.min(40, tx - x0), 6);
    const mins = Math.round(32.96 * f);
    text(c, `${mins} MIN`, 540, 1090, { font: 'A900', size: 124, fill: '#FFFFFF', stroke: 0 });
    text(c, 'AT 300 KM/H · TIME-LAPSE', 540, 1150, { font: 'B700', size: 34, fill: '#9FD4D0', track: 2 });
    text(c, '60 × 2.7 km ≈ 165 km', 540, 1214, { font: 'B800', size: 42, fill: C.yellow, alpha: smooth(tEnd - 0.3, tEnd + 0.3, t) });
    c.restore();
  }

  function draw(c, t) {
    later = []; setCam(t);
    sky(c, t); water(c, t);
    // Golden Gate copies lie behind the viaduct
    const ca = copyAlpha(t);
    if (ca > 0.01 && cam.s < 1.5) {
      const n = nShown(t);
      const i0 = Math.max(0, Math.floor((cam.cx - 540 / cam.s - L0) / GG)), i1 = Math.min(n - 1, Math.floor((cam.cx + 540 / cam.s - L0) / GG));
      for (let i = i0; i <= i1; i++) {
        const born = i === 0 ? tGG : tLine + 0.2 + (i - 1) * 0.16, pop = t < tStill ? smooth(born, born + 0.25, t) : 1;
        goldenGate(c, L0 + i * GG, i % 2 ? '#EE8A56' : '#C9402A', ca * pop * (cam.s > 0.3 ? 0.92 : 1));
      }
    }
    viaduct(c, t); train(c, t);

    // speed lines in the chase shot
    const fast = 1 - smooth(tZoom0, tZoom0 + 1, t);
    if (fast > 0) { c.save(); c.globalAlpha = 0.28 * fast; c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; for (let i = 0; i < 14; i++) { const y = 200 + ((i * 337) % 900), x = ((i * 613 - t * (2400 + i * 90)) % 1500 + 1500) % 1500 - 200; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 160 + (i % 3) * 60, y); c.stroke(); } c.restore(); }
    // mist in the zoomed-out views
    const mist = smooth(tZoom1 - 1, tZoom1, t);
    if (mist > 0) { const g = c.createLinearGradient(0, cam.hy - 40, 0, cam.hy + 160); g.addColorStop(0, 'rgba(255,236,205,0)'); g.addColorStop(0.3, `rgba(255,236,205,${0.35 * mist})`); g.addColorStop(1, 'rgba(255,236,205,0)'); c.fillStyle = g; c.fillRect(0, cam.hy - 40, W, 200); }
    K.drawVignette(c, 0.35);

    // ---- words on the picture ----
    const big = between(t, b.hook.start + 1.0, 0.3, tZoom1, 0.4);
    label('165 km', 540, 340, { font: 'A900', size: 170, fill: C.white, alpha: big, stroke: 22 });
    label('LONGEST BRIDGE ON EARTH · GUINNESS', 540, 410, { font: 'B800', size: 34, fill: C.yellow, alpha: big, track: 1, stroke: 9 });
    const name = between(t, b.rail.start + 0.1, 0.3, tGG - 1.2, 0.4);
    label('DANYANG–KUNSHAN GRAND BRIDGE', 540, 520, { font: 'B800', size: 42, fill: C.white, alpha: name, track: 1, stroke: 10 });
    label('JIANGSU, CHINA · A HIGH-SPEED RAILWAY', 540, 568, { font: 'B700', size: 30, fill: '#FFD98A', alpha: name, track: 1, stroke: 8 });
    const gg = between(t, tGG + 0.3, 0.3, tLine + 0.2, 0.4);
    label('GOLDEN GATE', 540, 270, { font: 'B800', size: 44, fill: '#FFB08A', alpha: gg, track: 2, stroke: 10 });
    label('2.7 km', 540, 410, { font: 'A900', size: 130, fill: C.white, alpha: gg, stroke: 20 });
    const cnt = between(t, tLine + 0.3, 0.3, tHalf - 0.1, 0.3);
    if (cnt > 0) {
      const n = t < tStill - 0.05 ? nShown(t) : Math.max(1, Math.min(NGG, inView()));
      label(String(n), 540, 430, { font: 'A900', size: 230, fill: C.white, alpha: cnt, stroke: 26 });
      label('GOLDEN GATES, END TO END', 540, 270, { font: 'B800', size: 40, fill: '#FFB08A', alpha: cnt, track: 2, stroke: 10 });
    }
    const st = cam.ey > 1.4 && t < tHalf ? on(t, tGG - 0.3, 0.4) * (1 - smooth(tHalf - 0.3, tHalf, t)) : 0;
    label(`HEIGHTS STRETCHED ×${cam.ey > 6 ? 8 : cam.ey > 2.4 ? 4 : Math.round(cam.ey)}`, 540, 1200, { font: 'B700', size: 30, fill: '#FFFFFF', alpha: st * 0.85, track: 2, stroke: 8 });
  }
  function overlay(c, t) { later.forEach((f) => f(c)); panel(c, t); }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 33, gain: 0.5 }, { t: 0.02, type: 'whoosh', d: 2.4, peak: 0.5, up: false, lo: 300, hi: 3200, gain: 0.5 },
    { t: b.hook.start + 1.2, type: 'pop', pitch: 1.0, gain: 0.5 },
    { t: tZoom0, type: 'whoosh', d: tZoom1 - tZoom0, peak: 0.8, up: true, lo: 150, hi: 3000, gain: 0.7 },
    { t: tGG + 0.3, type: 'impact', size: 0.9, gain: 0.7 },
    { t: tLine + 1.0, type: 'whoosh', d: 0.9, peak: 0.6, up: true, lo: 200, hi: 2600, gain: 0.5 },
    ...Array.from({ length: 6 }, (_, i) => ({ t: tLine + 0.3 + i * 0.32, type: 'tick', gain: 0.4 })),
    { t: tStill, type: 'whoosh', d: 2.5, peak: 0.9, up: true, lo: 200, hi: 3600, gain: 0.7 },
    { t: tHalf + 0.3, type: 'pop', pitch: 1.2, gain: 0.5 },
    { t: tEnd + 0.1, type: 'chime', note: 64, chord: [0, 4, 7, 12], gain: 0.55 },
    { t: tIn, type: 'whoosh', d: T - tIn, peak: 0.8, up: false, lo: 150, hi: 3000, gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0.5, arp: 0.3, drums: 0.3 }, { t: tZoom0, pad: 0.9, bass: 0.7, arp: 0.6, drums: 0.5 },
    { t: tLine, pad: 1, bass: 0.8, arp: 0.8, drums: 0.7 }, { t: tEnd, pad: 0.9, bass: 0.6, arp: 0.5, drums: 0.3 },
  ];
  return { draw, overlay, cues, sections, captions: { y: 1476, x: 575, size: 92, max: 830 }, shutter: (t) => (t < 4 ? 3 : 1) };
}

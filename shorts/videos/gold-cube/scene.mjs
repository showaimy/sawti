// All the gold ever mined, melted into one cube, beside a tennis court and 13 people, at one true scale.
// Sources: above-ground gold stocks about 220,000 tonnes (World Gold Council, gold.org/goldhub/data/how-much-gold; 216,265 t end-2024, 224,200 t end-Q3 2026),
// density of gold 19.32 g/cm3 -> 220,000 t = 11,387 m3 = a cube 22.5 m on a side (222 m3 per 1 m... computed: 22.5^3 = 11,390).
// Standard 400 oz bar about 12.4 kg, about 250 x 70 x 35 mm (LBMA Good Delivery rules), 220,000 t / 12.4 kg = about 17.7 million bars.
// Tennis court 23.77 m long (ITF Rules of Tennis), net 0.914 m at the centre. Person 1.75 m, 13 x 1.75 = 22.75 m.
import { Path2D } from '@napi-rs/canvas';
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text } = K;
const SIDE = 22.5, COURT = 23.77, PH = 1.75, N = 13, BAR = [0.25, 0.035], AY = 900;

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(4);
  const dust = Array.from({ length: 110 }, () => ({ x: r() * W, y: r() * H, s: 0.8 + r() * 2.2, v: 0.2 + r() * 0.8, a: 0.15 + r() * 0.5 }));
  const sparks = Array.from({ length: 26 }, () => ({ x: r(), y: r(), ph: r() * 6, v: 0.6 + r() * 1.4 }));

  const zin = b.bars.start - 0.2, zout = b.cube.start - 0.35;
  // camera: pixels per metre s and the world point (fx, fy) at screen (540, AY)
  const sc = (t) => kfLog(t, [[0, 26], [zin, 28, 'linear'], [b.bars.start + 1.0, 520, 'inOut'], [zout, 540, 'linear'], [b.cube.start + 0.8, 26, 'inOut'], [T, 24, 'linear']]);
  const fx = (t) => kf(t, [[0, 3.4], [zin, 3.3, 'linear'], [b.bars.start + 1.0, -10.45, 'inOut'], [zout, -10.45, 'linear'], [b.cube.start + 0.8, 3.4, 'inOut'], [T, 3.4, 'linear']]);
  const fy = (t) => kf(t, [[0, 11.15], [zin, 11.0, 'linear'], [b.bars.start + 1.0, 0.669, 'inOut'], [zout, 0.669, 'linear'], [b.cube.start + 0.8, 11.15, 'inOut'], [T, 11.9, 'linear']]);
  const X = (wx, t) => 540 + (wx - fx(t)) * sc(t), Y = (wy, t) => AY + (fy(t) - wy) * sc(t);

  let later = [];
  const label = (...a) => later.push((c) => text(c, ...a));
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.4) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));

  const coin = (c, x, y, s) => { c.save(); c.translate(x, y); c.fillStyle = '#FFD45A'; c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill(); c.strokeStyle = '#B98410'; c.lineWidth = s * 0.1; c.beginPath(); c.arc(0, 0, s * 0.72, 0, 7); c.stroke(); c.fillStyle = '#B98410'; c.fillRect(-s * 0.08, -s * 0.4, s * 0.16, s * 0.8); c.restore(); };
  const ring = (c, x, y, s) => { c.save(); c.translate(x, y); c.strokeStyle = '#FFD45A'; c.lineWidth = s * 0.22; c.beginPath(); c.arc(0, s * 0.18, s * 0.7, 0, 7); c.stroke(); c.fillStyle = '#BFF0FF'; c.beginPath(); c.moveTo(0, -s * 0.95); c.lineTo(s * 0.3, -s * 0.62); c.lineTo(0, -s * 0.38); c.lineTo(-s * 0.3, -s * 0.62); c.closePath(); c.fill(); c.restore(); };
  const crown = (c, x, y, s) => { c.save(); c.translate(x, y); c.fillStyle = '#FFD45A'; c.beginPath(); c.moveTo(-s, s * 0.6); c.lineTo(-s, -s * 0.5); c.lineTo(-s * 0.5, 0); c.lineTo(0, -s * 0.75); c.lineTo(s * 0.5, 0); c.lineTo(s, -s * 0.5); c.lineTo(s, s * 0.6); c.closePath(); c.fill(); c.fillStyle = '#B98410'; c.fillRect(-s, s * 0.36, s * 2, s * 0.24); c.fillStyle = '#FF5A6A'; c.beginPath(); c.arc(0, s * 0.1, s * 0.12, 0, 7); c.fill(); c.restore(); };

  function room(c, t) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#04141A'); g.addColorStop(0.55, '#0A2A31'); g.addColorStop(1, '#03080B');
    c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
    // light falls on the cube from above
    c.save(); c.globalCompositeOperation = 'lighter';
    const cone = c.createLinearGradient(0, 0, 0, 1300); cone.addColorStop(0, 'rgba(255,214,140,0.22)'); cone.addColorStop(1, 'rgba(255,214,140,0.02)');
    c.fillStyle = cone; c.beginPath(); c.moveTo(380, -20); c.lineTo(620, -20); c.lineTo(1000, 1300); c.lineTo(-80, 1300); c.fill(); c.restore();
  }
  function floor(c, t) {
    const y0 = Y(0, t);
    if (y0 > H) return;
    const g = c.createLinearGradient(0, y0, 0, y0 + 500); g.addColorStop(0, '#1A3036'); g.addColorStop(0.12, '#0C1C21'); g.addColorStop(1, '#03080A');
    c.fillStyle = g; c.fillRect(-40, y0, W + 80, H); K.glow(c, X(0, t), y0 + 8, 520, '#FFC970', 0.35);
  }

  // the cube: front face at z 0, depth offset (ox, oy) metres on screen
  function cube(c, t) {
    const s = sc(t), x0 = X(-SIDE / 2, t), x1 = X(SIDE / 2, t), yb = Y(0, t), yt = Y(SIDE, t);
    const ox = (4.6 + 2 * Math.sin(t * 0.55)) * s * Math.min(1, 26 / s) , oy = ox * 0.34;
    const front = new Path2D(); front.rect(x0, yt, x1 - x0, yb - yt);
    const top = new Path2D(); top.moveTo(x0, yt); top.lineTo(x1, yt); top.lineTo(x1 + ox, yt - oy); top.lineTo(x0 + ox, yt - oy); top.closePath();
    const side = new Path2D(); side.moveTo(x1, yt); side.lineTo(x1 + ox, yt - oy); side.lineTo(x1 + ox, yb - oy); side.lineTo(x1, yb); side.closePath();
    let g = c.createLinearGradient(x0, yt, x1, yb); g.addColorStop(0, '#FFD770'); g.addColorStop(0.5, '#E8A62A'); g.addColorStop(1, '#B67A14');
    c.fillStyle = g; c.fill(front);
    g = c.createLinearGradient(0, yt - oy, 0, yt); g.addColorStop(0, '#FFF0B8'); g.addColorStop(1, '#FFD974'); c.fillStyle = g; c.fill(top);
    g = c.createLinearGradient(x1, 0, x1 + ox, 0); g.addColorStop(0, '#9D6A12'); g.addColorStop(1, '#6F4808'); c.fillStyle = g; c.fill(side);
    // the wall of bars, once close enough to see them
    const rowPx = BAR[1] * s, ba = smooth(2.5, 7, rowPx);
    if (ba > 0) {
      c.save(); c.clip(front); c.globalAlpha = ba;
      const bw = BAR[0] * s, bh = BAR[1] * s;
      const r0 = Math.max(0, Math.floor((yb - H) / bh)), r1 = Math.min(Math.ceil(SIDE / BAR[1]), Math.ceil((yb + 10) / bh));
      for (let row = Math.max(0, Math.floor((yb - (H + 40)) / bh)); row < Math.ceil(SIDE / BAR[1]); row++) {
        const y = yb - (row + 1) * bh;
        if (y > H + 20) continue; if (y + bh < -20) break;
        const off = (row % 2) * bw * 0.5;
        for (let x = x0 - off; x < Math.min(x1, W + 20); x += bw) {
          if (x + bw < 0) continue;
          const hue = ((row * 7 + Math.round((x - x0) / bw) * 13) % 5) / 5;
          const bg = c.createLinearGradient(0, y, 0, y + bh); bg.addColorStop(0, `rgb(255,${222 - hue * 14 | 0},${130 - hue * 20 | 0})`); bg.addColorStop(0.5, `rgb(${226 - hue * 10 | 0},${166 - hue * 10 | 0},44)`); bg.addColorStop(1, '#9A6410');
          c.fillStyle = bg; c.beginPath(); c.roundRect(x + 1, y + 1, bw - 2, bh - 2, Math.min(5, bh * 0.2)); c.fill();
          c.fillStyle = 'rgba(255,255,230,0.5)'; c.fillRect(x + 4, y + 2, bw - 8, Math.max(1, bh * 0.08));
        }
      }
      c.restore();
    }
    // a shine sweeps over the front, slow and steady
    c.save(); c.clip(front); c.globalCompositeOperation = 'lighter';
    const sx = lerp(x0 - 300, x1 + 100, (t * 0.22) % 1), sg = c.createLinearGradient(sx, 0, sx + 220, 0);
    sg.addColorStop(0, 'rgba(255,248,210,0)'); sg.addColorStop(0.5, 'rgba(255,248,210,0.38)'); sg.addColorStop(1, 'rgba(255,248,210,0)');
    c.fillStyle = sg; c.save(); c.translate(0, 0); c.transform(1, 0, -0.3, 1, 0, 0); c.fillRect(sx, yt, 220, yb - yt); c.restore(); c.restore();
    if (s < 60) for (const p of sparks) { const a = Math.max(0, Math.sin(t * p.v * 2 + p.ph)); if (a < 0.7) continue; const x = lerp(x0, x1 + ox, p.x), y = lerp(yt - oy, yb, p.y); K.glow(c, x, y, 26, '#FFF6D0', (a - 0.7) * 2.2); }
    return { x0, x1, yb, yt, ox, oy };
  }

  function draw(c, t) {
    later = [];
    const s = sc(t);
    room(c, t); floor(c, t);
    const q = cube(c, t), y0 = Y(0, t);
    // coin, ring, crown: what the gold became
    const iv = between(t, b.what.start + 0.2, 0.3, b.what.end + 0.3, 0.4);
    if (iv > 0) {
      const icons = [[coin, b.what.start + 0.3, 200], [ring, b.what.start + 0.95, 400], [crown, b.what.start + 1.55, 620]];
      icons.forEach(([fn, t0, x], i) => { const a = on(t, t0, 0.3) * (1 - smooth(b.what.end + 0.1, b.what.end + 0.5, t)), bob = Math.sin(t * 2 + i) * 10; c.save(); c.globalAlpha = a; K.glow(c, x, 360 + bob, 90, '#FFD27A', 0.5); fn(c, x, 360 + bob - (1 - ease.out(inv(t0, t0 + 0.4, t))) * -40, 64); c.restore(); });
    }
    // 13 people beside the cube
    const pv = between(t, b.people.start - 0.1, 0.3, b.court.start + 0.5, 0.5);
    if (pv > 0) {
      const n = Math.max(1, Math.round(1 + (N - 1) * ease.inOut(inv(b.people.start + 0.05, b.people.end - 0.15, t)))), px = X(SIDE / 2, t) + 5.6 * 26 + 70;
      K.glow(c, px, Y(n * PH / 2, t), 120, '#BFF0FF', 0.25 * pv);
      for (let i = 0; i < n; i++) S.silhouette(c, S.person, px, Y(i * PH, t), s, { fill: i % 2 ? '#FFFFFF' : '#BFF0FF', alpha: pv });
      c.save(); c.globalAlpha = pv * 0.9; c.strokeStyle = C.yellow; c.lineWidth = 4; c.beginPath(); c.moveTo(px - 22, Y(n * PH, t)); c.lineTo(px + 22, Y(n * PH, t)); c.stroke(); c.restore();
    }
    // the tennis court in front: baselines, a net at the middle
    const cv = on(t, b.court.start + 0.1, 0.4);
    if (cv > 0 && y0 < 1330) {
      const cx0 = X(-COURT / 2, t), cx1 = X(COURT / 2, t), yc = y0 + 22, yc2 = y0 + 78;
      c.save(); c.globalAlpha = cv;
      c.fillStyle = '#2F6F8F'; c.beginPath(); c.moveTo(cx0 + 14, yc); c.lineTo(cx1 - 14, yc); c.lineTo(cx1, yc2); c.lineTo(cx0, yc2); c.closePath(); c.fill();
      c.strokeStyle = '#F6F9FF'; c.lineWidth = 4; c.stroke();
      c.beginPath(); c.moveTo((cx0 + cx1) / 2, yc); c.lineTo((cx0 + cx1) / 2, yc2); c.stroke();
      // net, 0.914 m high, on its posts
      const nx = (cx0 + cx1) / 2, nh = 0.914 * s;
      c.fillStyle = 'rgba(240,245,255,0.35)'; c.fillRect(nx - 70, yc2 - nh - 4, 140, nh);
      c.strokeStyle = '#EEF3FF'; c.lineWidth = 3; c.beginPath(); c.moveTo(nx - 70, yc2 - nh - 4); c.lineTo(nx + 70, yc2 - nh - 4); c.moveTo(nx - 70, yc2 - nh - 4); c.lineTo(nx - 70, yc2); c.moveTo(nx + 70, yc2 - nh - 4); c.lineTo(nx + 70, yc2); c.stroke();
      c.restore();
      // brackets, same scale
      const by = yc2 + 62;
      c.save(); c.globalAlpha = cv; c.lineWidth = 5; c.strokeStyle = C.cyan; c.beginPath(); c.moveTo(cx0, by); c.lineTo(cx1, by); c.moveTo(cx0, by - 14); c.lineTo(cx0, by + 14); c.moveTo(cx1, by - 14); c.lineTo(cx1, by + 14); c.stroke();
      c.strokeStyle = C.yellow; c.beginPath(); c.moveTo(q.x0, by + 28); c.lineTo(q.x1, by + 28); c.moveTo(q.x0, by + 14); c.lineTo(q.x0, by + 42); c.moveTo(q.x1, by + 14); c.lineTo(q.x1, by + 42); c.stroke(); c.restore();
      label('TENNIS COURT 23.77 m', (cx0 + cx1) / 2, by - 16, { font: 'B800', size: 34, fill: C.cyan, alpha: cv, stroke: 9, track: 1 });
    }
    // width bracket for "22 m on each side"
    const wv = between(t, b.side.start + 0.9, 0.3, b.people.start, 0.3);
    if (wv > 0) {
      const y = q.yt - q.oy - 56;
      c.save(); c.globalAlpha = wv; c.strokeStyle = C.yellow; c.lineWidth = 5; c.beginPath(); c.moveTo(q.x0, y); c.lineTo(q.x1, y); c.moveTo(q.x0, y - 14); c.lineTo(q.x0, y + 14); c.moveTo(q.x1, y - 14); c.lineTo(q.x1, y + 14); c.stroke(); c.restore();
      label('22.5 m', (q.x0 + q.x1) / 2, y - 24, { font: 'A900', size: 70, fill: C.yellow, alpha: wv, stroke: 14 });
    }
    // dust in the light
    c.save(); c.fillStyle = '#FFE9B8';
    for (const p of dust) { c.globalAlpha = p.a * 0.6; c.beginPath(); c.arc((p.x + t * 10 * p.v + Math.sin(t * p.v + p.y) * 14) % W, ((p.y - t * 16 * p.v) % H + H) % H, p.s, 0, 7); c.fill(); }
    c.restore();
    K.drawVignette(c, 0.4);
    // the tape reads along the cube's front, from the floor
    K.drawTape(c, { y0: y0, scale: s, dir: 1 });
    // one highlighted bar, in the close view
    const hv = between(t, b.bars.start + 1.3, 0.3, zout + 0.1, 0.3);
    if (hv > 0) {
      const col = 5, row = 3, bw = BAR[0] * s, bh = BAR[1] * s, bx = X(-SIDE / 2, t) + col * bw, by2 = Y(0, t) - (row + 1) * bh;
      c.save(); c.globalAlpha = hv; c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.roundRect(bx, by2, bw, bh, 6); c.fill(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 7; c.stroke(); c.restore();
      label('ONE BAR: 25 cm, ABOUT 12.5 kg', 590, by2 - 40, { font: 'A900', size: 44, fill: C.white, alpha: hv, stroke: 12 });
    }
  }

  function overlay(c, t) {
    later.forEach((f) => f(c));
    const h = 1 - smooth(b.hook.end - 0.1, b.hook.end + 0.3, t);
    text(c, 'ALL THE GOLD EVER MINED', 594, 200, { font: 'A900', size: 60, fill: C.yellow, alpha: h, stroke: 15, track: 1 });
    const m = between(t, b.mass.start + 0.3, 0.3, b.bars.start - 0.1, 0.3);
    text(c, 'ABOUT 220,000 TONNES', 594, 250, { font: 'A900', size: 66, fill: C.yellow, alpha: m, stroke: 15 });
    text(c, 'WORLD GOLD COUNCIL ESTIMATE', 594, 306, { font: 'B700', size: 36, fill: '#F2E4C0', alpha: m, stroke: 9, track: 1 });
    const bar = between(t, b.bars.start + 0.9, 0.3, zout, 0.3);
    text(c, 'ABOUT 18 MILLION BARS', 594, 250, { font: 'A900', size: 62, fill: C.yellow, alpha: bar, stroke: 15 });
    const n = Math.max(1, Math.round(1 + (N - 1) * ease.inOut(inv(b.people.start + 0.05, b.people.end - 0.15, t))));
    const pp = between(t, b.people.start + 0.1, 0.3, b.court.start, 0.3);
    text(c, 'PEOPLE', 594, 150, { font: 'A800', size: 46, alpha: pp * 0.9, stroke: 12, track: 2 });
    text(c, `${n}`, 594, 250, { font: 'A900', size: 104, fill: C.yellow, alpha: pp, stroke: 20 });
    const e = on(t, b.court.end - 0.2, 0.4);
    text(c, 'A CUBE 22.5 m WIDE', 594, 250, { font: 'A900', size: 60, fill: C.yellow, alpha: e, stroke: 14 });
    text(c, 'ALL GOLD EVER MINED', 594, 306, { font: 'B700', size: 38, fill: '#F2E4C0', alpha: e, stroke: 9, track: 1 });
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 31, gain: 0.7 }, { t: 0.1, type: 'chime', note: 84, chord: [0, 7, 12], gain: 0.4 },
    { t: b.what.start + 0.3, type: 'pop', pitch: 1.2, gain: 0.5 }, { t: b.what.start + 0.95, type: 'pop', pitch: 1.4, gain: 0.5 }, { t: b.what.start + 1.55, type: 'pop', pitch: 1.6, gain: 0.5 },
    { t: b.mass.start + 0.3, type: 'impact', size: 0.9, gain: 0.7 }, { t: zin - 0.2, type: 'riser', d: 1.2, note: 43, gain: 0.5 }, { t: zin + 0.9, type: 'whoosh', d: 1.2, peak: 0.6, up: true, lo: 150, hi: 2400, gain: 0.6 },
    { t: b.bars.start + 1.3, type: 'tick', gain: 0.7 }, { t: zout - 0.2, type: 'whoosh', d: 1.2, peak: 0.6, up: false, lo: 150, hi: 2200, gain: 0.6 }, { t: b.cube.start + 0.8, type: 'impact', size: 1.2, gain: 0.9 },
    { t: b.side.start + 0.9, type: 'tick', gain: 0.6 }, { t: b.people.start, type: 'riser', d: 1.2, note: 45, gain: 0.5 }, { t: b.people.end - 0.15, type: 'impact', size: 0.9, gain: 0.7 },
    { t: b.court.start + 0.1, type: 'pop', pitch: 1.0, gain: 0.6 }, { t: b.end.start + 0.1, type: 'chime', note: 72, chord: [0, 3, 7, 12], gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.3, drums: 0 }, { t: b.mass.start, pad: 0.9, bass: 0.6, arp: 0.5, drums: 0.4 }, { t: b.cube.start, pad: 1, bass: 0.8, arp: 0.7, drums: 0.6 },
    { t: b.end.start, pad: 0.8, bass: 0, arp: 0, drums: 0 },
  ];
  return {
    draw, overlay, cues, sections,
    captions: { y: 1476, x: 575, size: 92, max: 830 },
    shutter: (t) => { const v = Math.abs(Math.log(sc(t + 0.01) / sc(t - 0.01))) / 0.02; return v < 0.8 ? 1 : clamp(Math.ceil(v * 5), 3, 16); },
  };
}

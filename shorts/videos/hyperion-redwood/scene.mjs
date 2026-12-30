// Hyperion, the tallest known living tree, against a Boeing 747-8, the Statue of Liberty and 66 people, all at one true scale.
// Sources: Hyperion 116.07 m (Guinness World Records, measured 2019; 115.92 m in the 2006 survey), trunk diameter ~4.8 m (Wikipedia/NPS Redwood).
// Statue of Liberty 92.99 m ground to torch tip (NPS Statue Statistics), pedestal and foundation 46.94 m, statue 46.05 m.
// Boeing 747-8 Intercontinental 76.3 m long (Boeing). Person 1.75 m. 66 x 1.75 = 115.5 m.
import { Path2D } from '@napi-rs/canvas';
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text, num } = K;
const G = 1340, TX = 560, HY = 116.07, LIB = 92.99, JET = 76.3, N = 66, PH = 1.75;

const poly = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, -y) : p.moveTo(x, -y))); p.closePath(); return p; };
// Statue of Liberty: pedestal 0..46.94 m, statue on top to 92.99 m
const libPed = poly([[-13.5, 0], [-12.5, 8], [-11.5, 8], [-10.5, 30], [-12, 30], [-12, 33], [-10, 33], [-9, 46.94], [9, 46.94], [10, 33], [12, 33], [12, 30], [10.5, 30], [11.5, 8], [12.5, 8], [13.5, 0]]);
const libStat = (() => {
  const p = new Path2D(), y0 = 46.94;
  const body = [[-7.5, 0], [-6.5, 10], [-6, 20], [-5.2, 27], [-3.8, 31], [-2.4, 32], [-2.6, 35], [-2.1, 38], [-1.2, 39.2], [0.4, 39.4], [1.6, 38.6], [2.2, 36.6], [2.3, 33], [2.8, 31.5], [4.6, 31], [6, 34], [6.6, 38], [7.2, 41], [6.8, 43], [7.8, 43], [8.2, 46.05], [7.0, 46.05], [6.6, 43.5], [5.4, 43.5], [4.8, 37], [3.8, 33.5], [4, 28], [6.2, 18], [7.5, 0]];
  p.addPath(poly(body.map(([x, y]) => [x, y + y0])));
  // crown rays
  for (const [dx, dy] of [[-3.4, 41.6], [-2.4, 42.5], [-1.2, 43], [0, 43.3], [1.2, 43.1], [2.3, 42.3]]) p.addPath(poly([[dx - 0.35, 39 + y0], [dx + 0.35, 39 + y0], [dx + dx * 0.15, dy + y0 - 0.4 + 0.0]]));
  // tablet held on the left arm
  p.addPath(poly([[-9.5, 20 + y0], [-5.5, 17.5 + y0], [-4.6, 27.5 + y0], [-8.6, 29.5 + y0]]));
  return p;
})();

// a 747-8 standing on its tail: x is sideways, y the height above the tail (metres)
const jetPath = (() => {
  const p = new Path2D(), L = JET;
  const fus = []; for (let i = 0; i <= 24; i++) { const h = (i / 24) * L; const w = h < 15 ? 1.2 + (3.25 - 1.2) * (h / 15) ** 0.8 : h > L - 12 ? 3.25 * Math.sqrt(Math.max(0, 1 - ((h - (L - 12)) / 12) ** 2)) : 3.25; fus.push([w, h]); }
  p.addPath(poly([...fus, ...[...fus].reverse().map(([w, h]) => [-w, h])]));
  for (const sd of [-1, 1]) {
    p.addPath(poly([[2.8 * sd, 49.3], [34.2 * sd, 23], [34.2 * sd, 19], [2.8 * sd, 33]]));
    p.addPath(poly([[2 * sd, 11], [11 * sd, 3.3], [11 * sd, 1], [2 * sd, 3]]));
    for (const ex of [12.5, 23]) { const x = ex * sd; p.moveTo(x + 1.3, -(26 - (ex - 2.8) * 0.76)); p.ellipse(x, -(26 - (ex - 2.8) * 0.76 + 0), 1.3, 3.2, 0, 0, 7); }
  }
  p.addPath(poly([[-2.5, 15], [-19.4, 3], [-19.4, 0.5], [-2.5, 2]]));
  return p;
})();

// redwood: trunk plus drooping branches, in metres
const redwood = (() => {
  const r = K.rng(21), trunk = new Path2D(), bands = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  const wTrunk = (h) => (h < 3 ? 2.4 + (3 - h) * 0.5 : 2.4 * (1 - h / HY) ** 0.85 + 0.12);
  const left = [], right = [];
  for (let i = 0; i <= 60; i++) { const h = (i / 60) * HY, w = wTrunk(h) + (i % 2 ? 0.03 : 0); left.push([-w, h]); right.push([w, h]); }
  trunk.addPath(poly([...left, ...right.reverse()]));
  for (let h = 24; h < HY - 1; h += 0.9 + r() * 0.9) {
    const reach = (7.2 * (1 - (h - 24) / (HY - 24)) ** 0.75 + 1.1) * (0.75 + r() * 0.5);
    for (const side of [-1, 1]) {
      if (r() < 0.12) continue;
      const band = bands[Math.min(3, Math.floor(((h - 24) / (HY - 24)) * 4))];
      const droop = 0.6 + r() * 1.1, n = 4;
      for (let k = 0; k <= n; k++) {
        const f = k / n, x = side * (wTrunk(h) * 0.6 + reach * f), y = h - droop * f * f * 2 + (r() - 0.5) * 0.3, rad = (0.55 + r() * 0.5) * (1.1 - 0.5 * f) * (0.7 + 0.5 * (1 - h / HY));
        band.moveTo(x + rad * 1.5, -y); band.ellipse(x, -y, rad * 1.5, rad * 0.8, 0, 0, 7);
      }
    }
  }
  const tip = poly([[-0.3, HY - 4], [0.3, HY - 4], [0.02, HY + 0.01]]);
  bands[3].addPath(tip);
  return { trunk, bands };
})();

// a nearer, lower redwood for the layers behind (unit height 1, base at 0)
const conifer = (() => { const p = new Path2D(), r = K.rng(5); p.moveTo(-0.02, 0); p.lineTo(-0.012, -1); p.lineTo(0.012, -1); p.lineTo(0.02, 0); p.closePath();
  for (let i = 0; i < 26; i++) { const y = 0.3 + i * 0.027, w = 0.07 * (1 - (y - 0.3) / 0.75) + 0.008; p.moveTo(-w, -y); p.lineTo(0, -y - 0.022 - r() * 0.01); p.lineTo(w, -y); p.closePath(); } return p; })();

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(9), motes = Array.from({ length: 120 }, () => ({ x: r() * W, y: r() * H, s: 0.8 + r() * 2.4, v: 0.2 + r() * 0.8, a: 0.2 + r() * 0.5 }));
  const forest = [0, 1, 2].flatMap((layer) => Array.from({ length: 12 }, (_, i) => ({ layer, x: -100 + i * 120 + (r() - 0.5) * 80, h: [55, 70, 85][layer] * (0.7 + r() * 0.5) })));
  const birds = Array.from({ length: 7 }, (_, i) => ({ y: 300 + r() * 500, x0: r() * 1600, v: 30 + r() * 30, ph: r() * 6, s: 10 + r() * 8 }));
  const tp = b.people.start - 0.1; // when the camera drops to the foot of the tree

  // person count: one at first, then a fast build to 66 by the end of the line
  const count = (t) => (t < tp + 0.9 ? 1 : 1 + (N - 1) * ease.inOut(inv(tp + 0.9, b.sixty.end - 0.1, t)));
  const scale = (t) => {
    if (t < tp) return kfLog(t, [[0, 10.4], [b.jet.start, 10.15, 'linear'], [tp, 10, 'linear']]);
    const n = count(t), follow = clamp(1190 / (Math.max(n * PH, 6) + 4), 10, 70);
    return t < tp + 1.4 ? Math.exp(lerp(Math.log(10), Math.log(follow), ease.inOut(inv(tp, tp + 1.4, t)))) : follow;
  };
  const sx = (dx, s) => TX + dx * s;

  let later = [];
  const label = (...a) => later.push((c) => text(c, ...a));
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.4) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));
  // a dashed height line with its name and value, on the right
  function mark(c, s, h, name, value, a, col) {
    if (a <= 0) return;
    const y = G - h * s;
    c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 3; c.setLineDash([16, 12]);
    c.beginPath(); c.moveTo(K.TAPE + 14, y); c.lineTo(W, y); c.stroke(); c.restore();
    label(name, 980, y - 16, { font: 'B700', size: 38, fill: col, align: 'right', alpha: a, track: 1, stroke: 8 });
    label(value, 980, y + 44, { font: 'A900', size: 56, fill: C.white, align: 'right', alpha: a, stroke: 12 });
  }

  function sky(c, t) {
    const g = c.createLinearGradient(0, 0, 0, G);
    g.addColorStop(0, '#16324A'); g.addColorStop(0.45, '#4C7C86'); g.addColorStop(0.75, '#E6B57A'); g.addColorStop(1, '#F6D9A0');
    c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
    K.glow(c, 170, G - 300, 700, '#FFD9A0', 0.55); K.glow(c, 170, G - 300, 200, '#FFF1CF', 0.7);
  }
  function backForest(c, t, s) {
    for (let layer = 0; layer < 3; layer++) {
      const k = [0.42, 0.62, 0.82][layer], ps = s * k, y = G + [-6, 0, 14][layer] * 0.0;
      const col = ['#8FA9A0', '#5E8478', '#2E5348'][layer];
      c.save(); c.fillStyle = col;
      for (const f of forest.filter((q) => q.layer === layer)) {
        const x = TX + (f.x - TX) * (0.7 + 0.3 * ps / 10) , hh = f.h * ps;
        c.save(); c.translate(x, y - (layer === 2 ? 0 : 0)); c.scale(hh, hh); c.fill(conifer); c.restore();
      }
      c.restore();
      const m = c.createLinearGradient(0, y - 700, 0, y + 20); m.addColorStop(0, 'rgba(246,222,180,0)'); m.addColorStop(1, `rgba(246,222,180,${0.3 + layer * 0.08})`);
      c.fillStyle = m; c.fillRect(0, y - 700, W, 720);
    }
  }
  function rays(c, t) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const x0 = -100 + i * 130 + Math.sin(t * 0.4 + i) * 30, g = c.createLinearGradient(0, 0, 0, 1500);
      g.addColorStop(0, 'rgba(255,225,170,0.16)'); g.addColorStop(1, 'rgba(255,225,170,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + 50, 0); c.lineTo(x0 + 520, 1500); c.lineTo(x0 + 330, 1500); c.fill();
    }
    c.restore();
  }
  function ground(c, t, s) {
    const g = c.createLinearGradient(0, G, 0, H); g.addColorStop(0, '#1B2A22'); g.addColorStop(0.1, '#0F1A15'); g.addColorStop(1, '#070C0A');
    c.fillStyle = g; c.fillRect(-40, G, W + 80, H - G + 40);
    // ferns along the forest floor
    c.fillStyle = '#16301F';
    const fr = K.rng(3);
    for (let i = 0; i < 40; i++) { const x = fr() * W, sz = (0.6 + fr() * 1.2) * Math.min(s, 20) * 1.1; c.beginPath(); for (let k = -3; k <= 3; k++) { c.moveTo(x, G + 6); c.quadraticCurveTo(x + k * sz * 0.7, G - sz * (1 - Math.abs(k) * 0.2), x + k * sz * 1.1, G + 6); } c.fill(); }
    const m = c.createLinearGradient(0, G - 90, 0, G + 50); m.addColorStop(0, 'rgba(246,222,180,0)'); m.addColorStop(0.7, 'rgba(246,222,180,0.28)'); m.addColorStop(1, 'rgba(246,222,180,0)');
    c.fillStyle = m; c.fillRect(0, G - 90, W, 140);
  }

  function draw(c, t) {
    later = [];
    const s = scale(t), sway = (k) => Math.sin(t * 0.9 + k) * 0.18 * Math.min(1, 10 / s * 1.0);
    sky(c, t); backForest(c, t, s); rays(c, t); ground(c, t, s);

    // Hyperion
    const tx = TX, fadeBits = 1;
    c.save(); c.translate(tx, G); c.scale(s, s);
    const dark = '#0E2218';
    c.fillStyle = '#1A1612'; c.fill(redwood.trunk); // bark
    c.save(); c.clip(redwood.trunk); // warm light from the left, shade on the right, ridges
    const lg = c.createLinearGradient(-3, 0, 3, 0); lg.addColorStop(0, 'rgba(255,190,120,0.55)'); lg.addColorStop(0.35, 'rgba(140,90,60,0.25)'); lg.addColorStop(1, 'rgba(0,0,0,0.5)');
    c.fillStyle = lg; c.fillRect(-4, -HY, 8, HY);
    c.strokeStyle = 'rgba(10,6,4,0.55)'; c.lineWidth = 0.09; const br = K.rng(4);
    for (let i = 0; i < 18; i++) { const x = -2.3 + br() * 4.6; c.beginPath(); c.moveTo(x, 0); c.lineTo(x * 0.55 + (br() - 0.5) * 0.2, -HY * 0.5); c.stroke(); }
    c.restore();
    redwood.bands.forEach((band, i) => {
      c.save(); c.translate(sway(i * 1.3) * (i + 1) * 0.5, 0);
      c.fillStyle = dark; c.fill(band);
      c.save(); c.clip(band); c.translate(-0.2, 0.12); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,200,130,0.0)'; c.restore();
      c.restore();
    });
    // sunlit left edge of the crown
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; c.fillStyle = '#6E5A2A'; c.translate(-0.35, 0.18);
    redwood.bands.forEach((band, i) => { c.save(); c.translate(sway(i * 1.3) * (i + 1) * 0.5, 0); c.clip(redwood.trunk, 'evenodd'); c.restore(); });
    c.restore();
    c.restore();

    // the jet, nose up, on its tail
    const jv = between(t, b.jet.start + 0.2, 0.4, b.tree.start + 0.5);
    if (jv > 0) {
      S.silhouette(c, jetPath, sx(6, s), G, s, { fill: '#DCE4EE', rim: '#FFFFFF', rimSide: -1, rimPx: 3, alpha: jv });
      mark(c, s, JET, 'BOEING 747-8', '76 m', jv, '#FFB86B');
    }
    // Liberty
    const lv = 1 - smooth(b.people.start + 0.1, b.people.start + 0.6, t);
    if (lv > 0) {
      S.silhouette(c, libPed, sx(-25, s), G, s, { fill: '#59616B', rim: '#FFD9A0', rimSide: -1, rimPx: 3, alpha: lv });
      S.silhouette(c, libStat, sx(-25, s), G, s, { fill: '#3F9C86', rim: '#FFE3B0', rimSide: -1, rimPx: 3, alpha: lv });
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.9 * lv; K.glow(c, sx(-25, s) + 8.0 * s, G - LIB * s + 1.5 * s, 4 * s + 20, '#FFD27A', 0.8); c.restore();
      mark(c, s, LIB, 'STATUE OF LIBERTY', '93 m', between(t, b.liberty.start + 0.9, 0.3, b.tree.end + 0.3), C.cyan);
    }
    mark(c, s, HY, 'HYPERION', '116 m', between(t, b.tree.start + 0.9, 0.3, b.people.start - 0.2), C.yellow);

    // the people, stacked head to toe, in warm light
    const n = Math.floor(count(t) + 1e-6), pv = on(t, tp + 0.2, 0.3);
    if (pv > 0) {
      const px = sx(-0.9, s);
      for (let i = 0; i < n; i++) {
        const y = G - i * PH * s;
        if (y < -200) break;
        S.silhouette(c, S.person, px, y, s, { fill: i % 2 ? '#FFF1CC' : '#FFD88A', alpha: pv });
      }
      const top = G - n * PH * s;
      if (n > 3) { c.save(); c.globalAlpha = pv * 0.9; c.strokeStyle = C.yellow; c.lineWidth = 4; c.beginPath(); c.moveTo(px - 18, top); c.lineTo(px + 18, top); c.stroke(); c.restore(); }
    }
    // motes drift through the light, birds cross the sky
    c.save(); c.fillStyle = '#FFF0C8';
    for (const p of motes) { c.globalAlpha = p.a * 0.7; c.beginPath(); c.arc((p.x + t * 14 * p.v + Math.sin(t * p.v + p.y) * 12) % W, ((p.y - t * 18 * p.v) % H + H) % H, p.s, 0, 7); c.fill(); }
    c.restore();
    c.save(); c.strokeStyle = '#1B2A2E'; c.lineWidth = 3;
    for (const bd of birds) { const x = (bd.x0 + t * bd.v) % 1600 - 260, y = bd.y + Math.sin(t * 0.7 + bd.ph) * 20, f = Math.sin(t * 7 + bd.ph) * bd.s * 0.5; c.beginPath(); c.moveTo(x - bd.s, y - f); c.quadraticCurveTo(x - bd.s * 0.4, y - bd.s * 0.3, x, y); c.quadraticCurveTo(x + bd.s * 0.4, y - bd.s * 0.3, x + bd.s, y - f); c.stroke(); }
    c.restore();
    K.drawTape(c, { y0: G, scale: s, dir: 1 });
  }

  function overlay(c, t) {
    later.forEach((f) => f(c));
    const n = Math.floor(count(t) + 1e-6), a = on(t, tp + 0.4, 0.3);
    if (a > 0 && t < b.end.start) {
      text(c, 'PEOPLE', 594, 150, { font: 'A800', size: 46, alpha: a * 0.9, stroke: 12, track: 2 });
      text(c, `${n}`, 594, 250, { font: 'A900', size: 104, fill: C.yellow, alpha: a, stroke: 20 });
      text(c, 'EACH 1.75 m', 594, 306, { font: 'B700', size: 38, fill: '#E8DCC0', alpha: a, stroke: 9, track: 1 });
    }
    const f = on(t, b.end.start - 0.1, 0.4);
    text(c, 'HYPERION: 116.07 m TALL', 594, 250, { font: 'A900', size: 56, fill: C.yellow, alpha: f, stroke: 14 });
    text(c, 'MEASURED IN 2019', 594, 306, { font: 'B700', size: 38, fill: '#E8DCC0', alpha: f, stroke: 9, track: 1 });
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 33, gain: 0.7 }, { t: b.meet.start, type: 'chime', note: 76, chord: [0, 7, 12], gain: 0.4 },
    { t: b.jet.start + 0.2, type: 'whoosh', d: 1.2, peak: 0.5, up: true, lo: 200, hi: 2400, gain: 0.5 }, { t: b.jet.start + 0.6, type: 'pop', pitch: 1.0, gain: 0.5 },
    { t: b.liberty.start + 0.9, type: 'tick', gain: 0.6 }, { t: b.tree.start + 0.9, type: 'impact', size: 1.0, gain: 0.8 }, { t: b.tree.start + 0.9, type: 'chime', note: 81, chord: [0, 4, 7, 12], gain: 0.5 },
    { t: tp, type: 'whoosh', d: 1.0, peak: 0.5, up: false, lo: 150, hi: 2200, gain: 0.7 }, { t: b.sixty.start - 0.2, type: 'riser', d: 1.8, note: 45, gain: 0.6 },
    { t: b.sixty.end - 0.1, type: 'impact', size: 1.2, gain: 0.9 }, { t: b.end.start + 0.1, type: 'chime', note: 69, chord: [0, 3, 7, 12], gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.3, drums: 0 }, { t: b.jet.start, pad: 0.9, bass: 0.6, arp: 0.5, drums: 0.4 }, { t: b.tree.start, pad: 1, bass: 0.8, arp: 0.6, drums: 0.6 },
    { t: tp, pad: 1, bass: 0.7, arp: 0.7, drums: 0.7 }, { t: b.end.start, pad: 0.8, bass: 0, arp: 0, drums: 0 },
  ];
  return {
    draw, overlay, cues, sections,
    captions: { y: 1476, x: 575, size: 92, max: 830 },
    shutter: (t) => { const v = Math.abs(Math.log(scale(t + 0.01) / scale(t - 0.01))) / 0.02; return v < 0.8 ? 1 : clamp(Math.ceil(v * 5), 3, 16); },
  };
}

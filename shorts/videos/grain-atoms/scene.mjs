// One grain of sand zoomed from half a millimetre down to the spacing between atoms, red blood cells and DNA drawn beside it at true size.
// Sand: grain 0.5 mm wide (medium sand is 0.25-0.5 mm on the Udden-Wentworth scale, USGS/IODP tables).
// Red blood cell ~7 um (6-8 um; Harvard BioNumbers 7.27 +/- 0.52 um). 0.5 mm / 7 um = 71 across ("about seventy").
// DNA (B-form) 2 nm wide (Lancaster Univ., LMU Concepts in Biology, Wikipedia B-DNA 20 A). 0.5 mm / 2 nm = 250,000.
// Silicon-oxygen bond in quartz 0.16 nm (1.60-1.61 A, Materials Project SiO2 entries). 0.5 mm / 0.16 nm = 3.1 million.
// The lattice is a flat, simplified picture of quartz; the atoms are drawn as dots smaller than their spacing.
import * as K from '../../engine/lib/core.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text, rgba } = K;
const OX = 820, OY = 1240;              // screen position of the grain's bottom-right corner
const UM = 1e-6, NM = 1e-9, A = 0.16 * NM;
// the grain in micrometres: x from -500 to 0, y up from the flat bottom
const GRAIN = [[0, 0], [-5, 55], [-22, 120], [-60, 195], [-120, 265], [-200, 322], [-285, 352], [-350, 360], [-410, 318], [-455, 250], [-488, 165], [-500, 80], [-496, 0]];
const FACETS = [[[-60, 195], [-250, 150]], [[-250, 150], [-285, 352]], [[-250, 150], [-496, 40]], [[-120, 265], [-330, 210]], [[-330, 210], [-455, 250]], [[-250, 150], [-60, 20]]];

function clipPoly(pts, x0, y0, x1, y1) { // Sutherland-Hodgman against a box, in double precision
  const edges = [[(p) => p[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]], [(p) => p[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]],
    [(p) => p[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]], [(p) => p[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]]];
  let out = pts;
  for (const [inside, cut] of edges) {
    const inp = out; out = [];
    inp.forEach((p, i) => { const q = inp[(i + inp.length - 1) % inp.length], pi = inside(p), qi = inside(q); if (pi) { if (!qi) out.push(cut(q, p)); out.push(p); } else if (qi) out.push(cut(q, p)); });
    if (!out.length) break;
  }
  return out;
}

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(17);
  // neighbouring grains on the same surface, only seen at the first zoom level
  const blob = (cx, w, h, seed) => { const q = K.rng(seed), n = 11, pts = [[cx + w / 2, 0]]; for (let i = 1; i < n; i++) { const a = (i / n) * Math.PI; pts.push([cx + (Math.cos(a) * w) / 2 * (0.9 + q() * 0.2), Math.sin(a) * h * (0.85 + q() * 0.3)]); } pts.push([cx - w / 2, 0]); return pts; };
  const neighbours = [blob(-720, 300, 230, 1), blob(-980, 260, 200, 2), blob(180, 340, 260, 3), blob(480, 300, 190, 4), blob(-610, 200, 120, 5), blob(80, 150, 90, 6)]
    .map((p, i) => ({ p, c: ['#B98B52', '#C79D66', '#A87B46', '#D3A96F', '#9A6F3E', '#C09259'][i] }));
  const dust = Array.from({ length: 90 }, () => ({ x: r() * W, y: r() * H, s: 0.8 + r() * 2.4, v: 0.3 + r(), a: 0.15 + r() * 0.5 }));

  // ---- camera: log10 of pixels per metre ----
  const L = (t) => kf(t, [[0, 6.1], [b.rbc.start + 0.9, 6.125, 'linear'], [b.rbc.start + 2.3, 7.5, 'inOut'], [b.dna.start - 0.2, 7.55, 'linear'], [b.dna.start + 1.7, 11.0, 'inOut'],
    [b.atom.start - 0.4, 11.12, 'linear'], [b.atom.start + 1.6, 11.9, 'inOut'], [b.steps.start - 0.3, 11.93, 'linear'], [b.steps.end + 0.1, 6.1, 'inOut'], [T, 6.13, 'linear']]);
  const sc = (t) => 10 ** L(t);
  const px = (x, y, s) => [OX + x * s, OY - y * s];                // metres -> screen
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.4) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));
  const POS = (ls) => ls; // readability

  function background(c, t, ls) {
    const top = K.ramp(ls, [[6, '#4A3320'], [7.5, '#142A33'], [9.5, '#0E1236'], [11, '#07081C'], [12, '#030308']]);
    const bot = K.ramp(ls, [[6, '#150E0A'], [7.5, '#07131A'], [9.5, '#05071A'], [12, '#010103']]);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot);
    c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
    if (ls < 7) K.glow(c, 880, 300, 800, '#FFD79A', 0.28 * (1 - smooth(6.3, 7, ls)));
  }
  function poly(c, pts, s, dx = 0, dy = 0) { // a micrometre polygon, clipped to the screen first
    const q = pts.map(([x, y]) => [OX + (x + dx) * UM * s, OY - (y + dy) * UM * s]);
    const cl = clipPoly(q, -600, -600, W + 600, H + 600);
    if (cl.length < 3) return false;
    c.beginPath(); cl.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
    return true;
  }
  function neighboursDraw(c, t, s, ls) {
    const a = 1 - smooth(6.3, 6.9, ls);
    if (a <= 0) return;
    c.save(); c.globalAlpha = a;
    for (const n of neighbours) {
      if (!poly(c, n.p, s)) continue;
      const g = c.createLinearGradient(0, OY - 300 * UM * s, 0, OY); g.addColorStop(0, n.c); g.addColorStop(1, '#4B3220');
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(255,225,170,0.35)'; c.lineWidth = 2; c.stroke();
    }
    c.restore();
  }
  function grainFill(ls) { return K.ramp(ls, [[6, '#D9AE70'], [7.2, '#9A7A58'], [8.5, '#3E3350'], [10, '#161A3C'], [11.2, '#0B0D26'], [12, '#080A1E']]); }
  function grain(c, t, s, ls) {
    // the highlighted grain: translucent quartz with facets and a lit edge
    if (!poly(c, GRAIN, s)) return;
    const hi = K.ramp(ls, [[6, '#F2D29A'], [7.5, '#B99A78'], [9, '#4B4262'], [11, '#1C2048']]);
    const g = c.createLinearGradient(OX - 500 * UM * s, OY - 360 * UM * s, OX, OY); g.addColorStop(0, hi); g.addColorStop(0.55, grainFill(ls)); g.addColorStop(1, K.ramp(ls, [[6, '#7A5232'], [9, '#1A1A3A'], [12, '#0A0C22']]));
    c.fillStyle = g; c.fill();
    c.save(); c.clip();
    c.strokeStyle = `rgba(255,236,200,${0.4 * (1 - smooth(6.3, 7.8, ls))})`; c.lineWidth = 3;
    for (const [p0, p1] of FACETS) { const a0 = px(p0[0] * UM, p0[1] * UM, s), a1 = px(p1[0] * UM, p1[1] * UM, s); c.beginPath(); c.moveTo(...a0); c.lineTo(...a1); c.stroke(); }
    // a slow glint sliding across the quartz
    const gl = (t * 0.2) % 1;
    if (ls < 6.8) K.glow(c, OX - (60 + gl * 440) * UM * s, OY - (120 + 120 * Math.sin(gl * 6)) * UM * s, 90 * UM * s, '#FFF1D0', 0.25 * (1 - smooth(6.3, 6.8, ls)));
    c.restore();
    poly(c, GRAIN, s); c.strokeStyle = K.ramp(ls, [[6, 'rgba(255,238,200,0.9)'], [9, 'rgba(160,170,255,0.7)'], [12, 'rgba(140,160,255,0.8)']]); c.lineWidth = 3.5; c.stroke();
    // the flat surface it rests on
    c.fillStyle = K.ramp(ls, [[6, '#24160E'], [9, '#05061A'], [12, '#020208']]); c.fillRect(-40, OY, W + 80, H - OY + 40);
    c.strokeStyle = 'rgba(255,230,190,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, OY); c.lineTo(W, OY); c.stroke();
  }
  // red blood cells, a row of them across the grain, built from the right
  const NRBC = 71, discDrawn = (t) => Math.min(NRBC, Math.floor(NRBC * ease.inOut(inv(b.rbc.start + 0.1, b.rbc.start + 1.7, t))) + 1);
  function rbcs(c, t, s, ls) {
    const a = between(t, b.rbc.start - 0.1, 0.3, b.dna.start + 0.1, 0.5);
    if (a <= 0 || 7 * UM * s < 2) return;
    const n = discDrawn(t), R = 3.5 * UM * s;
    c.save(); c.globalAlpha = a;
    if (R < 12) { const gx = OX - n * 3.5 * UM * s; const gg = c.createLinearGradient(0, OY - 40, 0, OY); gg.addColorStop(0, 'rgba(255,60,40,0)'); gg.addColorStop(1, 'rgba(255,70,50,0.95)'); c.fillStyle = gg; c.fillRect(gx, OY - 40, OX - gx, 40); c.fillStyle = '#FF5A44'; c.fillRect(gx, OY - 7, OX - gx, 7); }
    for (let i = 0; i < n; i++) {
      const x = OX - (i + 0.5) * 7 * UM * s; if (x < -R || x > W + R) continue;
      const y = OY - R;
      const g = c.createRadialGradient(x - R * 0.3, y - R * 0.3, R * 0.1, x, y, R); g.addColorStop(0, '#FF7B6B'); g.addColorStop(0.55, '#D8281F'); g.addColorStop(1, '#7A0D12');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, R * 0.96, 0, 7); c.fill();
      if (R > 7) { const d = c.createRadialGradient(x, y, 0, x, y, R * 0.55); d.addColorStop(0, 'rgba(70,6,10,0.65)'); d.addColorStop(1, 'rgba(70,6,10,0)'); c.fillStyle = d; c.beginPath(); c.arc(x, y, R * 0.6, 0, 7); c.fill(); }
      if (R > 14) { c.strokeStyle = 'rgba(255,190,170,0.5)'; c.lineWidth = Math.min(3, R * 0.03); c.beginPath(); c.arc(x, y, R * 0.96, 0, 7); c.stroke(); }
    }
    c.restore();
  }
  // DNA lying along the bottom of the grain, 2 nm wide, 3.4 nm per turn
  function dna(c, t, s, ls) {
    const a = between(t, b.dna.start + 0.4, 0.6, b.atom.start - 0.1, 0.8);
    if (a <= 0) return;
    const w = 2 * NM * s; if (w < 3) return;
    const per = 3.4 * NM * s, y0 = OY - w / 2, amp = w * 0.42, x1 = OX - 1 * NM * s;
    const xs = []; for (let x = x1; x > -per; x -= Math.max(3, per / 40)) xs.push(x);
    c.save(); c.globalAlpha = a; c.lineCap = 'round';
    for (let i = 0; i < xs.length; i += Math.max(1, Math.round(0.34 * NM * s / Math.max(3, per / 40)))) { // base-pair rungs
      const x = xs[i], ph = ((x1 - x) / per) * Math.PI * 2, ya = y0 + Math.sin(ph) * amp, yb = y0 - Math.sin(ph) * amp;
      c.strokeStyle = 'rgba(140,220,255,0.35)'; c.lineWidth = Math.max(1.5, w * 0.03); c.beginPath(); c.moveTo(x, ya); c.lineTo(x, yb); c.stroke();
    }
    for (const sg of [1, -1]) {
      c.strokeStyle = sg > 0 ? '#7FE0F5' : '#FF9BD0'; c.lineWidth = Math.max(2, w * 0.12); c.beginPath();
      xs.forEach((x, i) => { const y = y0 + sg * Math.sin(((x1 - x) / per) * Math.PI * 2) * amp; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
    }
    c.restore();
  }
  // a flat, simplified quartz lattice inside the grain: Si and O alternate on a honeycomb, bonds 0.16 nm
  function lattice(c, t, s, ls) {
    const a = on(t, b.atom.start - 0.2, 0.9) * (1 - smooth(b.steps.start + 0.1, b.steps.start + 0.8, t));
    const p = A * s; if (a <= 0 || p < 12) return;
    c.save(); c.globalAlpha = a * smooth(12, 40, p);
    c.beginPath(); c.rect(0, 0, OX - 0.3 * p, OY + 0.35 * p); c.clip();
    const dx = Math.sqrt(3) * p, dy = 1.5 * p, sites = [];
    for (let j = 0; ; j++) { const y = OY - j * dy; if (y < -p) break;
      for (let i = -Math.ceil((OX + 40) / dx) - 2; i <= 2; i++) { const x = OX + (i * dx) + (j % 2 ? dx / 2 : 0) - 2 * dx; if (x < -p || x > OX) continue; sites.push([x, y, j, i]); } }
    c.strokeStyle = 'rgba(180,200,255,0.5)'; c.lineWidth = Math.max(2, p * 0.05); c.beginPath();
    for (const [x, y] of sites) { c.moveTo(x, y); c.lineTo(x, y - p); c.moveTo(x, y - p); c.lineTo(x - dx / 2, y - p * 1.5); c.moveTo(x, y - p); c.lineTo(x + dx / 2, y - p * 1.5); }
    c.stroke();
    for (const [x, y] of sites) {
      for (const [ax, ay, rad, col, hi] of [[x, y, 0.27, '#A9BFEA', '#EAF1FF'], [x, y - p, 0.19, '#FF6B5A', '#FFC4B8']]) {
        const R = rad * p, g = c.createRadialGradient(ax - R * 0.35, ay - R * 0.35, R * 0.1, ax, ay, R); g.addColorStop(0, hi); g.addColorStop(1, col);
        c.fillStyle = g; c.beginPath(); c.arc(ax, ay, R, 0, 7); c.fill();
      }
    }
    c.restore();
    // the measured bond: the Si on the ruler's zero line and the O just above it
    const m = on(t, b.atom.start + 1.5, 0.4) * (1 - smooth(b.steps.start, b.steps.start + 0.5, t));
    if (m > 0 && p > 40) {
      const x = OX - 2 * dx, y0 = OY, y1 = OY - p;
      c.save(); c.globalAlpha = m;
      for (const [yy, col, R] of [[y0, '#FFFFFF', 0.27], [y1, '#FFFFFF', 0.19]]) { c.strokeStyle = C.yellow; c.lineWidth = 5; c.beginPath(); c.arc(x, yy, R * p + 7, 0, 7); c.stroke(); }
      c.strokeStyle = C.yellow; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 0.62 * p, y0); c.lineTo(x + 0.62 * p, y1); c.moveTo(x + 0.5 * p, y0); c.lineTo(x + 0.75 * p, y0); c.moveTo(x + 0.5 * p, y1); c.lineTo(x + 0.75 * p, y1); c.stroke();
      c.restore();
      later.push((cc) => text(cc, '0.16 nm', x + 0.95 * p, (y0 + y1) / 2 + 20, { font: 'A900', size: 66, fill: C.yellow, align: 'left', alpha: m, stroke: 14 }));
    }
  }
  let later = [];

  function draw(c, t) {
    later = [];
    const ls = L(t), s = 10 ** ls;
    background(c, t, ls);
    for (const d of dust) { c.save(); c.globalAlpha = d.a * 0.6 * (1 - smooth(6.3, 8, ls)); c.fillStyle = '#FFE6B8'; c.beginPath(); c.arc((d.x + t * 22 * d.v) % W, ((d.y - t * 9 * d.v) % H + H) % H, d.s, 0, 7); c.fill(); c.restore(); }
    neighboursDraw(c, t, s, ls);
    grain(c, t, s, ls);
    rbcs(c, t, s, ls);
    dna(c, t, s, ls);
    lattice(c, t, s, ls);
    // the ruler: its unit follows the zoom, mm, then um, then nm
    const hi = (u) => Math.log10(OY / (s * u));
    const units = [['mm', 1e-3], ['µm', 1e-6], ['nm', 1e-9]];
    const k = units.map(([, u], i) => (i ? smooth(2.9, 2.5, hi(u)) : 1));
    units.forEach(([name, u], i) => {
      const next = k[i + 1] ?? 0;
      if (next < 0.999 && k[i] > 0.01) K.drawTape(c, { y0: OY, scale: s * u, dir: 1, unit: name, alpha: i ? k[i] : 1 });
    });
  }
  function overlay(c, t) {
    later.forEach((f) => f(c));
    const s = sc(t);
    const head = (str, sub, a) => { text(c, str, 594, 250, { font: 'A900', size: 62, fill: C.yellow, alpha: a, stroke: 15 }); if (sub) text(c, sub, 594, 312, { font: 'B700', size: 38, fill: '#EBDFC8', alpha: a, stroke: 9, track: 1 }); };
    head('ONE GRAIN OF SAND', 'MEDIUM SAND GRAIN', between(t, 0.1, 0.4, b.rbc.start + 0.3, 0.4));
    // the width bracket under the grain
    const wb = between(t, b.width.start + 0.2, 0.4, b.rbc.start + 1.6, 0.5);
    if (wb > 0) {
      const x0 = OX - 500 * UM * s, y = OY + 44;
      c.save(); c.globalAlpha = wb; c.strokeStyle = C.yellow; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y); c.lineTo(OX, y); c.moveTo(x0, y - 16); c.lineTo(x0, y + 16); c.moveTo(OX, y - 16); c.lineTo(OX, y + 16); c.stroke(); c.restore();
      text(c, '0.5 mm', (x0 + OX) / 2 + 40, y + 78, { font: 'A900', size: 62, fill: C.white, alpha: wb, stroke: 14 });
    }
    // red cells: the count while the row builds, then one cell at true size
    const cnt = between(t, b.rbc.start + 0.5, 0.3, b.rbc.start + 1.9, 0.4);
    if (cnt > 0) { text(c, 'ABOUT 70 ACROSS', 594, 250, { font: 'A900', size: 62, fill: C.yellow, alpha: cnt, stroke: 15 }); text(c, 'RED BLOOD CELLS, 7 µm EACH', 594, 312, { font: 'B700', size: 38, fill: '#FFD2CC', alpha: cnt, stroke: 9, track: 1 }); }
    const one = between(t, b.rbc.start + 2.3, 0.3, b.dna.start + 0.2, 0.4);
    head('RED BLOOD CELL: 7 µm', 'DRAWN FOR SCALE', one);
    const dn = between(t, b.dna.start + 1.9, 0.3, b.dna.start + 3.6, 0.4);
    head('DNA: 2 nm WIDE', 'DRAWN FOR SCALE', dn);
    const q = between(t, b.dna.start + 3.9, 0.3, b.atom.start + 0.2, 0.4);
    head('250,000 ACROSS', 'DNA STRANDS SIDE BY SIDE: 0.5 mm', q);
    head('ATOMS IN QUARTZ', 'SIMPLIFIED PICTURE', between(t, b.atom.start + 0.4, 0.4, b.steps.start - 0.2, 0.4));
    const st = on(t, b.steps.start + 0.2, 0.4);
    head('3.1 MILLION STEPS', '3,100,000 × 0.16 nm ≈ 0.5 mm', st * (1 - smooth(b.end.start + 1.0, b.end.start + 1.3, t)) * (t > b.steps.start ? 1 : 0));
  }
  const cues = [
    { t: 0, type: 'drone', d: 8, note: 31, gain: 0.7 }, { t: b.width.start, type: 'tick', gain: 0.6 }, { t: b.rbc.start + 0.3, type: 'riser', d: 1.4, note: 47, gain: 0.5 },
    { t: b.rbc.start + 1.7, type: 'pop', pitch: 1.1, gain: 0.5 }, { t: b.rbc.start + 2.2, type: 'whoosh', d: 1.6, peak: 0.7, up: false, lo: 120, hi: 2600, gain: 0.7 },
    { t: b.dna.start - 0.5, type: 'whoosh', d: 2.2, peak: 0.8, up: false, lo: 100, hi: 3200, gain: 0.8 }, { t: b.dna.start + 1.9, type: 'chime', note: 81, chord: [0, 7, 12], gain: 0.5 },
    { t: b.dna.start + 3.9, type: 'impact', size: 0.9, gain: 0.7 }, { t: b.atom.start - 0.5, type: 'whoosh', d: 2.2, peak: 0.8, up: false, lo: 80, hi: 3000, gain: 0.8 },
    { t: b.atom.start + 1.5, type: 'tick', gain: 0.7 }, { t: b.atom.start + 1.5, type: 'chime', note: 88, chord: [0, 4, 7, 12], gain: 0.5 },
    { t: b.steps.start - 0.1, type: 'riser', d: 0.9, note: 50, gain: 0.55 }, { t: b.steps.start + 0.1, type: 'whoosh', d: 3.0, peak: 0.7, up: true, lo: 80, hi: 3600, gain: 0.7 },
    { t: b.steps.end, type: 'impact', size: 1.1, gain: 0.65 }, { t: b.end.start + 0.1, type: 'chime', note: 69, chord: [0, 3, 7, 12], gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.3, drums: 0 }, { t: b.rbc.start, pad: 0.9, bass: 0.6, arp: 0.5, drums: 0.4 }, { t: b.dna.start, pad: 1, bass: 0.7, arp: 0.6, drums: 0.5 },
    { t: b.atom.start, pad: 1, bass: 0.8, arp: 0.7, drums: 0 }, { t: b.steps.start, pad: 1.1, bass: 1, arp: 0.8, drums: 0.8 }, { t: b.end.start, pad: 0.7, bass: 0, arp: 0, drums: 0 },
  ];
  return {
    draw, overlay, cues, sections,
    captions: { y: 1476, x: 575, size: 92, max: 830 },
    shutter: (t) => { const v = Math.abs(L(t + 0.01) - L(t - 0.01)) / 0.02; return v < 0.5 ? 1 : clamp(Math.ceil(v * 6), 3, 16); },
  };
}

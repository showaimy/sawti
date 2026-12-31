// Typhoon Tip (October 1979) at its true size, then the same circle laid over Europe.
// Sources and figures:
//  - Diameter of circulation about 2,220 km (1,380 mi), the largest tropical cyclone on record: Guinness World Records, "Largest tropical cyclone"
//    (US Air Force measurement, 12 Oct 1979); Scientific American / Live Science agree.
//  - Lowest sea-level pressure ever measured, 870 hPa (= 870 mb), 12 Oct 1979: WMO Global Weather and Climate Extremes Archive; Physics Today.
//  - Standard sea-level pressure 1,013.25 hPa (ICAO / NOAA).
//  - Distances from Vienna (great-circle, computed here from city coordinates): Paris 1,034 km, Rome 765 km, Copenhagen 868 km, all inside the 1,110 km radius.
// The map is an azimuthal equidistant projection (true distances from its centre) of NASA's Blue Marble. The storm's cloud pattern is a drawing:
// only its size, 2,220 km across, is measured. Its eye (about 20 km) is drawn at that scale.
import * as K from '../../engine/lib/core.mjs';
import * as G from '../../engine/lib/globe.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text, num } = K;
const R_EARTH = 6371, RAD = 1110, TEX = 0.63, MAPS = 0.3, CX = 570, CY = 800;
const d2r = Math.PI / 180;
const CITIES = [['VIENNA', 48.208, 16.373], ['PARIS', 48.857, 2.352], ['ROME', 41.903, 12.496], ['COPENHAGEN', 55.676, 12.568]];

function forward(lat0, lon0, lat, lon) { // azimuthal equidistant: km east, km north
  const p = lat * d2r, p0 = lat0 * d2r, dl = (lon - lon0) * d2r;
  const cc = Math.acos(clamp(Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(dl), -1, 1));
  const k = cc < 1e-9 ? 1 : cc / Math.sin(cc);
  return [R_EARTH * k * Math.cos(p) * Math.sin(dl), R_EARTH * k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(dl)), R_EARTH * cc];
}

async function makeMap(src, lat0, lon0) {
  const tex = await G.textureFrom(src), w = Math.round(2 * 2500 * MAPS), h = Math.round(2 * 4400 * MAPS);
  const k = K.createCanvas(w, h), g = k.getContext('2d'), im = g.createImageData(w, h), d = im.data, p0 = lat0 * d2r;
  for (let j = 0; j < h; j++) {
    const y = (h / 2 - (j + 0.5)) / MAPS;
    for (let i = 0; i < w; i++) {
      const x = ((i + 0.5) - w / 2) / MAPS, rho = Math.hypot(x, y), c = rho / R_EARTH, o = (j * w + i) * 4;
      let lat, lon;
      if (rho < 1e-6) { lat = p0; lon = lon0 * d2r; } else {
        lat = Math.asin(clamp(Math.cos(c) * Math.sin(p0) + y * Math.sin(c) * Math.cos(p0) / rho, -1, 1));
        lon = lon0 * d2r + Math.atan2(x * Math.sin(c), rho * Math.cos(p0) * Math.cos(c) - y * Math.sin(p0) * Math.sin(c));
      }
      let u = lon / (2 * Math.PI) + 0.5; u -= Math.floor(u);
      const v = 0.5 - lat / Math.PI, fx = u * tex.w - 0.5, fy = clamp(v * tex.h - 0.5, 0, tex.h - 1.001), x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0;
      const xa = ((x0 % tex.w) + tex.w) % tex.w, xb = (xa + 1) % tex.w, q = [(y0 * tex.w + xa) * 4, (y0 * tex.w + xb) * 4, ((y0 + 1) * tex.w + xa) * 4, ((y0 + 1) * tex.w + xb) * 4], gm = [0.8, 0.86, 0.98];
      for (let ch = 0; ch < 3; ch++) d[o + ch] = ((tex.d[q[0] + ch] * (1 - ax) + tex.d[q[1] + ch] * ax) * (1 - ay) + (tex.d[q[2] + ch] * (1 - ax) + tex.d[q[3] + ch] * ax) * ay) * gm[ch];
      d[o + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  return k;
}

function makeStorm() {
  const n = G.makeNoise(5), size = Math.round(2 * RAD * TEX) + 4, k = K.createCanvas(size, size), g = k.getContext('2d'), im = g.createImageData(size, size), d = im.data;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + 0.5 - size / 2) / TEX, y = (j + 0.5 - size / 2) / TEX, r = Math.hypot(x, y), th = Math.atan2(y, x), o = (j * size + i) * 4, rn = r / RAD;
    if (rn > 1) continue;
    const w1 = G.fbm(n, x * 0.004 + 3, y * 0.004, 0.7, 4), a = 3 * (th + 2.3 * Math.log(1 + r / 70)) + 2.2 * w1, band = 0.5 + 0.5 * Math.cos(a);
    const det = G.fbm(n, x * 0.016, y * 0.016 + 4, 2.1, 5, 0.55), dens = (1 - smooth(0.35, 1, rn)) * 0.85 + 0.14;
    let v = dens * (0.28 + 0.72 * band ** 1.4) + 0.3 * det * dens + 0.1 * w1;
    let al = clamp(v * 1.55) * (1 - smooth(0.93, 1, rn));
    const eye = smooth(12, 26, r), wall = Math.exp(-(((r - 42) / 22) ** 2));
    al *= eye; v += wall * 0.5; al = Math.max(al, wall * 0.95 * eye + 0);
    const L = clamp(0.62 + 0.45 * v + 0.35 * det, 0, 1.15);
    d[o] = Math.min(255, 238 * L); d[o + 1] = Math.min(255, 245 * L); d[o + 2] = Math.min(255, 252 * L); d[o + 3] = 255 * clamp(al);
  }
  g.putImageData(im, 0, 0);
  return k;
}

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const pac = await makeMap(K.earthImage('earth-blue-marble.jpg'), 17, 138), eur = await makeMap(K.earthImage('earth-blue-marble.jpg'), CITIES[0][1], CITIES[0][2]);
  const storm = makeStorm(), stars = K.makeStars(4, 300);
  const word = (id, i) => timing.beats.find((x) => x.id === id).words[i];
  const mv0 = b.move.start - 0.1, mv1 = b.move.end + 0.1;
  const city = CITIES.map(([name, la, lo]) => ({ name, xy: forward(CITIES[0][1], CITIES[0][2], la, lo) }));
  const ang = (t) => -0.16 * t;

  // storm scale (px per km), all the camera there is
  const sc = (t) => kfLog(t, [[0, 0.95], [b.hook.end - 0.2, 0.4, 'out'], [b.name.start + 3.2, 0.37, 'inOut'], [b.name.start + 5.2, 0.52, 'inOut'], [b.name.end, 0.34, 'inOut'], [b.move.start + 0.6, 0.37, 'inOut'],
    [b.eye.start, 0.37, 'linear'], [b.eye.start + 0.9, 0.62, 'inOut'], [b.reach.start + 0.1, 0.4, 'inOut'], [b.reach.end, 0.37, 'linear'], [b.low.start - 0.1, 0.37, 'inOut'], [b.low.start + 1.2, 1.3, 'inOut'],
    [b.low.end, 1.5, 'linear'], [b.loop.start, 0.9, 'in'], [b.loop.start + 1.1, 0.37, 'out'], [T, 0.34, 'linear']]);
  const slide = (t) => ease.inOut(inv(mv0, mv1, t)); // 0 Pacific, 1 Europe
  const over = (t) => smooth(b.low.start - 0.2, b.low.start + 0.5, t) * (1 - smooth(b.low.end + 0.0, b.low.end + 0.5, t)); // the dial covers the storm
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);

  function drawMap(c, t) {
    const s = sc(t), u = slide(t), k = s / MAPS, dx = -u * 1200, ex = (1 - u) * 1200;
    c.fillStyle = '#06101E'; c.fillRect(0, 0, W, H);
    for (const [m, off, ph] of [[pac, dx, 1 - u], [eur, ex * 1, u]]) {
      if (ph <= 0.001) continue;
      c.save(); c.globalAlpha = 1; c.translate(CX + off - (m === eur ? 0 : 0), CY); c.scale(k, k); c.drawImage(m, -m.width / 2, -m.height / 2); c.restore();
    }
    const g = c.createRadialGradient(CX, CY, 300, CX, CY, 1300); g.addColorStop(0, 'rgba(2,6,16,0)'); g.addColorStop(1, 'rgba(2,6,16,0.7)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function whip(c, t) {
    const a = Math.sin(Math.PI * inv(mv0, mv1, t)); if (a <= 0.02) return;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const r = K.rng(i + 3), y = 200 + r() * 1200, len = 200 + r() * 600, x = ((r() * 2000 - t * (1400 + r() * 1200) * 1) % 1800 + 1800) % 1800 - 300;
      c.strokeStyle = `rgba(190,215,255,${0.35 * a * (0.3 + r())})`; c.lineWidth = 2 + r() * 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y); c.stroke(); }
    c.restore();
  }
  function stormDraw(c, t) {
    const s = sc(t), dm = over(t), al = lerp(1, 0.62, slide(t)) * (1 - 0.7 * dm);
    c.save(); c.globalAlpha = al; c.translate(CX, CY); c.rotate(ang(t)); c.scale(s / TEX, s / TEX);
    c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 40; c.drawImage(storm, -storm.width / 2, -storm.height / 2); c.restore();
  }

  function draw(c, t) {
    drawMap(c, t); stormDraw(c, t); whip(c, t);
    const s = sc(t);
    K.drawTape(c, { y0: CY + RAD * s, scale: s, dir: 1, unit: 'km', alpha: (1 - over(t)) * on(t, 0.0, 0.4) });
  }

  const dash = (c, r, col, a, lw = 5) => { c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = lw; c.setLineDash([22, 16]); c.lineDashOffset = -t0 * 30; c.beginPath(); c.arc(CX, CY, r, 0, 7); c.stroke(); c.restore(); };
  let t0 = 0;
  function overlay(c, t) {
    t0 = t;
    const s = sc(t), u = slide(t), dm = over(t);
    // the measured circle, with its diameter
    const ring = on(t, 1.0, 0.5) * (1 - dm);
    if (ring > 0) dash(c, RAD * s, C.yellow, ring * 0.9);
    const fl = on(t, 1.3, 0.4) * (1 - smooth(b.name.start + 2.8, b.name.start + 3.2, t)) + on(t, b.eye.start + 1.0, 0.3) * 0 + on(t, b.loop.start + 0.9, 0.4) * (1 - smooth(T - 0.2, T, t));
    if (fl > 0 && CY - RAD * s > 150) K.drawFlag(c, CY - RAD * s, '2,220 km', 'ACROSS', { alpha: Math.min(1, fl) });
    // title
    const ti = on(t, b.name.start + 0.1, 0.4) * (1 - smooth(b.name.start + 5.6, b.name.start + 6.0, t));
    text(c, 'TYPHOON TIP', 596, 250, { font: 'A900', size: 92, fill: C.white, stroke: 18, alpha: ti, track: 1 });
    text(c, '12 OCTOBER 1979 · WESTERN PACIFIC', 596, 318, { font: 'B700', size: 44, fill: C.cyan, stroke: 10, alpha: ti, track: 2 });
    const wd = on(t, b.name.start + 5.3, 0.4) * (1 - smooth(b.name.end - 0.2, b.name.end + 0.3, t));
    text(c, 'WIDEST STORM EVER MEASURED', 596, 250, { font: 'A900', size: 46, fill: C.yellow, stroke: 12, alpha: wd });
    // Europe
    const eu = u > 0.6 ? 1 : 0;
    if (eu) {
      const nd = t < b.low.start ? 1 - smooth(b.low.start - 0.2, b.low.start + 0.2, t) : smooth(b.low.end + 0.4, b.low.end + 0.8, t), tag = on(t, mv1 - 0.1, 0.3) * nd;
      text(c, 'SAME STORM. SAME SIZE.', 596, 230, { font: 'A900', size: 54, fill: C.yellow, stroke: 14, alpha: tag });
      text(c, 'MOVED OVER EUROPE', 596, 292, { font: 'B700', size: 46, fill: C.white, stroke: 10, alpha: tag, track: 2 });
      const reachT = [b.reach.start + 0.0, word('reach', 3).start - 0.15, word('reach', 5).start - 0.15];
      city.forEach((q, i) => {
        const px = CX + q.xy[0] * s, py = CY - q.xy[1] * s;
        const a = (i === 0 ? on(t, b.eye.start + 0.3, 0.3) : on(t, reachT[i - 1], 0.25)) * nd;
        if (a <= 0) return;
        if (i) { c.save(); c.globalAlpha = a * 0.9; c.strokeStyle = '#FFFFFF'; c.lineWidth = 4; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(CX, CY); c.lineTo(CX + (px - CX) * ease.out(clamp(a * 1.4)), CY + (py - CY) * ease.out(clamp(a * 1.4))); c.stroke(); c.restore(); }
        K.glow(c, px, py, 46, C.yellow, 0.7 * a);
        c.save(); c.globalAlpha = a; c.fillStyle = C.yellow; c.strokeStyle = C.ink; c.lineWidth = 5; c.beginPath(); c.arc(px, py, 11, 0, 7); c.stroke(); c.fill(); c.restore();
        const right = true, ly = i === 3 ? py - 34 : i === 2 ? py + 56 : i === 1 ? py - 36 : py - 30;
        text(c, q.name, right ? px + 24 : px - 24, ly + (i === 0 ? 62 : 0), { font: 'A900', size: 44, fill: C.white, stroke: 12, align: right ? 'left' : 'right', alpha: a, track: 1 });
        if (i === 0) text(c, 'EYE', px + 24, py - 6, { font: 'B800', size: 34, fill: C.yellow, stroke: 9, align: 'left', alpha: a, track: 2 });
      });
    }
    // the barometer
    if (dm > 0.01) {
      const cx = 540, cy = 780, r = 310, a0 = 150 * d2r, a1 = 390 * d2r, hp = (v) => lerp(a0, a1, (v - 850) / 200);
      const fall = ease.inOut(inv(b.low.start + 1.0, word('low', 6).start + 0.15, t)), val = lerp(1013, 870, fall) + (fall > 0 && fall < 1 ? Math.sin(t * 40) * 1.6 : 0);
      c.save(); c.globalAlpha = dm;
      c.fillStyle = 'rgba(6,10,20,0.78)'; c.beginPath(); c.arc(cx, cy, r + 70, 0, 7); c.fill();
      c.strokeStyle = '#5E6C88'; c.lineWidth = 10; c.beginPath(); c.arc(cx, cy, r + 40, 0, 7); c.stroke();
      for (let v = 850; v <= 1050; v += 10) { const a = hp(v), big = v % 50 === 0, r1 = r - (big ? 46 : 24); c.strokeStyle = big ? '#FFFFFF' : '#8FA0C0'; c.lineWidth = big ? 6 : 3; c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.stroke();
        if (big) text(c, num(v), cx + Math.cos(a) * (r - 88), cy + Math.sin(a) * (r - 88) + 12, { font: 'B800', size: 38, fill: '#DCE6FA', alpha: dm }); }
      // normal pressure arc, green
      c.strokeStyle = C.green; c.lineWidth = 12; c.beginPath(); c.arc(cx, cy, r + 14, hp(1013) - 0.03, hp(1013) + 0.03); c.stroke();
      const pn = hp(1013); text(c, 'NORMAL', cx + Math.cos(pn) * (r + 30) - 10, cy + Math.sin(pn) * (r + 30) - 60, { font: 'B800', size: 34, fill: C.green, stroke: 9, align: 'right', alpha: dm, track: 1 });
      const an = hp(clamp(val, 850, 1050));
      c.strokeStyle = C.red; c.lineWidth = 14; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - Math.cos(an) * 40, cy - Math.sin(an) * 40); c.lineTo(cx + Math.cos(an) * (r - 20), cy + Math.sin(an) * (r - 20)); c.stroke();
      c.fillStyle = C.white; c.beginPath(); c.arc(cx, cy, 24, 0, 7); c.fill();
      c.restore();
      text(c, `${num(Math.round(val))} mb`, cx, cy + 250, { font: 'A900', size: 112, fill: fall > 0.98 ? C.yellow : C.white, stroke: 22, alpha: dm * on(t, b.low.start + 0.8, 0.3) });
      text(c, 'SEA-LEVEL PRESSURE', cx, cy + 310, { font: 'B700', size: 40, fill: '#C9D4EC', stroke: 10, alpha: dm * on(t, b.low.start + 0.8, 0.3), track: 2 });
      text(c, 'LOWEST EVER RECORDED', cx, 250, { font: 'A900', size: 58, fill: C.yellow, stroke: 14, alpha: dm * on(t, word('low', 8).start - 0.1, 0.3) });
    }
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 31, gain: 0.8 }, { t: 0.0, type: 'whoosh', d: 2.6, peak: 0.5, up: false, lo: 120, hi: 2200, gain: 0.6 }, { t: 1.3, type: 'tick', gain: 0.6 },
    { t: b.name.start + 0.1, type: 'impact', size: 0.9, gain: 0.7 }, { t: b.name.start + 5.3, type: 'chime', note: 71, chord: [0, 7, 12], gain: 0.5 },
    { t: mv0, type: 'whoosh', d: 1.1, peak: 0.55, up: true, lo: 200, hi: 3400, gain: 0.9 }, { t: mv1, type: 'impact', size: 0.7, gain: 0.7 },
    { t: b.eye.start + 0.3, type: 'pop', pitch: 1.1, gain: 0.5 }, { t: word('reach', 1).start, type: 'pop', pitch: 0.95, gain: 0.5 }, { t: word('reach', 3).start, type: 'pop', pitch: 1.1, gain: 0.5 }, { t: word('reach', 5).start, type: 'pop', pitch: 1.3, gain: 0.5 },
    { t: b.low.start - 0.2, type: 'riser', d: 1.4, note: 38, gain: 0.7 }, { t: b.low.start + 1.0, type: 'whoosh', d: 2.6, peak: 0.6, up: false, lo: 80, hi: 1400, gain: 0.7 },
    { t: word('low', 6).start + 0.1, type: 'impact', size: 1.2, gain: 0.9 }, { t: b.loop.start + 0.1, type: 'whoosh', d: 1.2, peak: 0.5, up: true, lo: 200, hi: 3000, gain: 0.7 }, { t: b.loop.start + 1.1, type: 'chime', note: 62, chord: [0, 5, 10], gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.2, drums: 0 }, { t: b.name.start, pad: 0.9, bass: 0.7, arp: 0.5, drums: 0.4 }, { t: mv0, pad: 1, bass: 0.8, arp: 0.7, drums: 0.7 },
    { t: b.low.start - 0.2, pad: 1, bass: 0.4, arp: 0.3, drums: 0 }, { t: word('low', 6).start, pad: 1.1, bass: 1, arp: 0.7, drums: 0.5 }, { t: b.loop.start, pad: 0.8, bass: 0.5, arp: 0.5, drums: 0.3 },
  ];
  return {
    draw, overlay, cues, sections,
    captions: { y: 1476, x: 575, size: 92, max: 830 },
    shutter: (t) => (t > mv0 - 0.1 && t < mv1 + 0.1 ? 8 : Math.abs(Math.log(sc(t + 0.01) / sc(t - 0.01))) > 0.12 ? 5 : 1),
  };
}

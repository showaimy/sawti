// Earth's whole history as one 24-hour clock, then a zoom into the last second before midnight.
// Sources (checked 29 Dec 2026):
//  - age of the Earth 4.54 billion years, uncertainty under 1 % (USGS, pubs.usgs.gov/gip/geotime/age.html)
//  - base of the Cambrian 538.8 +/- 0.2 million years (International Commission on Stratigraphy chart 2024/12): 21:09 on the clock
//  - the first dinosaurs 230 to 245 million years ago (AMNH, Natural History Museum): 22:47 at 230, about 10:45 pm
//  - non-avian dinosaurs end 66 million years ago (AMNH): 23:39:05
//  - Homo sapiens 300,000 years (Jebel Irhoud, Smithsonian): 300,000 / 4.54e9 x 86,400 s = 5.7 s before midnight
//  - recorded history about 5,000 years: 5,000 / 4.54e9 x 86,400 s = 0.095 s
import * as K from '../../engine/lib/core.mjs';

const { W, H, C, clamp, lerp, inv, smooth, kf, kfLog, text } = K;
const AGE = 4.54e9, DAY = 86400;
const F_ANIMALS = 1 - 538.8e6 / AGE, F_DINO = 1 - 230e6 / AGE, F_DINO_END = 1 - 66e6 / AGE;
const S_HUMANS = (300000 / AGE) * DAY, S_HISTORY = (5000 / AGE) * DAY;
const F_HUMANS = 1 - S_HUMANS / DAY, F_HISTORY = 1 - S_HISTORY / DAY;
const R = 420;
const ERAS = [[0, F_ANIMALS, '#2FB5A8'], [F_ANIMALS, F_DINO, '#7BDB5A'], [F_DINO, F_DINO_END, '#FF8A3D'], [F_DINO_END, F_HUMANS, '#F2D16B'], [F_HUMANS, 1, '#FF4B3E']];
const eraColor = (f) => (ERAS.find(([a, b]) => f >= a && f < b) ?? ERAS.at(-1))[2];

const fmt = (sod, dec = 0, ap = true) => {
  const h = Math.floor(sod / 3600) % 24, m = Math.floor((sod % 3600) / 60), sec = sod % 60;
  const ss = dec ? sec.toFixed(dec).padStart(3 + dec, '0') : String(Math.floor(sec + 1e-6)).padStart(2, '0');
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}:${ss}${ap ? (h < 12 ? ' AM' : ' PM') : ''}`;
};
const hm = (sod) => { const h = Math.floor(sod / 3600) % 24, m = Math.floor((sod % 3600) / 60); return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const stars = K.makeStars(77, 500);
  const zin = b.dino.end + 0.05, zA = b.humans.start + 2.0, zB = b.history.start + 1.5, zout = b.end.start + 0.15;
  const K_A = 2800, K_B = 2.3e5;

  // ---- time: the hand, the paint, the zoom ----
  const hand = (t) => (t < b.mid.start - 0.02
    ? kf(t, [[0, 0], [b.hook.end - 0.35, 1, 'inOut']])
    : kf(t, [[b.mid.start, 0], [b.animals.start + 1.3, 0, 'linear'], [b.animals.start + 2.2, F_ANIMALS, 'inOut'], [b.dino.start + 1.3, F_ANIMALS, 'linear'], [b.dino.start + 1.95, F_DINO, 'inOut'],
      [b.dino.start + 4.1, F_DINO, 'linear'], [b.dino.end - 0.3, F_DINO_END, 'inOut']]));
  const paint = (t) => kf(t, [[0, 0], [b.hook.end - 0.3, 1, 'inOut'], [zout, 1, 'linear'], [T - 0.6, 0, 'inOut']]);
  const k = (t) => kfLog(t, [[0, 1], [zin, 1], [zA, K_A, 'inOut'], [b.history.start - 0.3, K_A, 'linear'], [zB, K_B, 'inOut'], [zout, K_B, 'linear'], [T - 0.25, 1, 'inOut']]);
  const pv = (t) => kf(t, [[0, 470], [zin, 470], [zA, 880, 'inOut'], [zout, 880, 'linear'], [T - 0.25, 470, 'inOut']]);
  const pivX = (t) => kf(t, [[0, 554], [zin, 554], [zA, 790, 'inOut'], [zout, 790, 'linear'], [T - 0.25, 554, 'inOut']]);

  // a point on the rim at clock fraction f (0 = midnight start, 1 = midnight end), pushed `off` px outward; the pivot is the top of the dial
  const P = (t, f, off = 0) => {
    const Re = R * k(t), d = 2 * Math.PI * (f - 1), r = Re + off;
    return [pivX(t) + r * Math.sin(d), pv(t) + 2 * Re * Math.sin(d / 2) ** 2 - off * Math.cos(d), d];
  };
  const dRange = (t) => { const Re = R * k(t); return Re < 1700 ? Math.PI : Math.asin(Math.min(1, 1700 / Re)); };

  function bandSegments(t, fn) { // sample the rim around the pivot, both sides, in angle
    const Re = R * k(t), full = Re < 1700, dm = dRange(t), lo = full ? -2 * Math.PI : -dm, hi = full ? 0 : dm, n = 240;
    const right = 1 - smooth(1.5, 40, k(t));
    for (let i = 0; i < n; i++) {
      const d0 = lo + ((hi - lo) * i) / n, d1 = lo + ((hi - lo) * (i + 1)) / n, dc = (d0 + d1) / 2;
      let f = 1 + dc / (2 * Math.PI); const wrapped = f > 1; if (wrapped) f -= 1;
      fn(d0, d1, f, wrapped ? right : 1);
    }
  }
  const xy = (t, d, off = 0) => { const Re = R * k(t), r = Re + off; return [pivX(t) + r * Math.sin(d), pv(t) + 2 * Re * Math.sin(d / 2) ** 2 - off * Math.cos(d)]; };

  let later = [];
  const lab = (...a) => later.push((c) => text(c, ...a));

  function dial(c, t) {
    const kk = k(t), Re = R * kk, x0 = pivX(t), pf = paint(t);
    // the face
    const dm = dRange(t);
    c.save(); c.beginPath();
    if (Re < 1700) c.arc(x0, pv(t) + Re, Re, 0, 7);
    else { const [xa, ya] = xy(t, -dm), n = 60; c.moveTo(xa, ya); for (let i = 1; i <= n; i++) { const [x, y] = xy(t, -dm + (2 * dm * i) / n); c.lineTo(x, y); } c.lineTo(x0 + 3000, H + 200); c.lineTo(x0 - 3000, H + 200); }
    const fg = c.createLinearGradient(0, pv(t), 0, pv(t) + 2 * R); fg.addColorStop(0, '#241A38'); fg.addColorStop(1, '#120C20');
    c.fillStyle = fg; c.fill(); c.restore();
    // the era band: painted as the hand sweeps by, a faint ghost before
    c.save(); c.lineCap = 'butt';
    bandSegments(t, (d0, d1, f, a) => {
      if (a <= 0.01) return;
      const [xa, ya] = xy(t, d0), [xb, yb] = xy(t, d1);
      if (Math.max(xa, xb) < -60 || Math.min(xa, xb) > W + 60) return;
      const lit = f <= pf ? 1 : 0.2;
      c.globalAlpha = a * lit; c.strokeStyle = eraColor(f); c.lineWidth = 34; c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, yb); c.stroke();
    });
    c.restore();
    // brass edges either side of the band
    c.save(); c.strokeStyle = '#D9A441'; c.lineWidth = 3; c.globalAlpha = 0.9;
    for (const off of [-19, 19]) { c.beginPath(); let first = true; bandSegments(t, (d0, d1, f, a) => { const [xa, ya] = xy(t, d0, off), [xb, yb] = xy(t, d1, off); if (first) { c.moveTo(xa, ya); first = false; } c.lineTo(xb, yb); }); c.stroke(); }
    c.restore();
    ticks(c, t);
  }

  // ticks: every unit of time that is far enough apart to see, with its clock reading
  const UNITS = [3600, 600, 60, 10, 1, 0.1, 0.01], LEN = [40, 30, 26, 22, 32, 24, 18];
  function ticks(c, t) {
    const Re = R * k(t), dm = dRange(t);
    UNITS.forEach((u, li) => {
      const sp = (2 * Math.PI * Re * u) / DAY;
      if (sp < 9) return;
      const next = UNITS[li - 1], ratio = next ? Math.round(next / u) : 0;
      const sMax = Re < 1700 ? DAY : (dm / (2 * Math.PI)) * DAY, a = smooth(9, 18, sp);
      const wantLabel = sp >= 150 && !(li === 0 && Re < 1700);
      for (let j = 0; j * u <= sMax + u; j++) {
        if (j === 0 || (ratio && j % ratio === 0)) continue;
        const f = 1 - (j * u) / DAY; if (f < 0) break;
        const [x, y, d] = P(t, f, 0);
        if (x < 112 || x > W) continue;
        const len = LEN[li], [x1, y1] = P(t, f, -19 - len);
        const [x2, y2] = P(t, f, -19);
        c.save(); c.globalAlpha = a; c.strokeStyle = '#E9D9B0'; c.lineWidth = lerp(2, 4, smooth(30, 200, sp)); c.beginPath(); c.moveTo(x2, y2); c.lineTo(x1, y1); c.stroke(); c.restore();
        if (wantLabel && sp * 1 >= 150) {
          const sod = DAY - j * u, dec = u >= 1 ? 0 : u === 0.1 ? 1 : 2;
          const s = u >= 60 ? hm(sod) : fmt(sod, dec, false);
          const [lx, ly] = P(t, f, -19 - len - 30);
          lab(s, lx, ly + 6, { font: 'B700', size: 38, fill: '#D9C9A0', alpha: a * smooth(150, 200, sp), stroke: 8 });
        }
      }
    });
    // numerals on the full dial
    const nA = 1 - smooth(1.8, 6, k(t));
    if (nA > 0) for (const [f, s2] of [[0, '12 AM'], [0.25, '6 AM'], [0.5, 'NOON'], [0.75, '6 PM']]) { const [x, y] = f === 0 ? P(t, 1, -96) : P(t, f, -96); lab(s2, x, y + 11, { font: 'A800', size: 34, fill: '#CBBF9C', alpha: nA, stroke: 8, track: 1 }); }
  }

  function handMarker(c, t) {
    const f = hand(t), kk = k(t); if (kk > 3 || t > zin) return;
    const [x, y, d] = P(t, f, 0), len = Math.min(R * kk * 0.92, 340);
    const ix = -Math.sin(d), iy = Math.cos(d);
    c.save(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 6; c.lineCap = 'round'; c.shadowColor = 'rgba(255,255,255,0.6)'; c.shadowBlur = 16;
    c.beginPath(); c.moveTo(x + ix * 22, y + iy * 22); c.lineTo(x + ix * len, y + iy * len); c.stroke();
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); c.restore();
    const [hx, hy] = [pivX(t), pv(t) + R * kk]; c.fillStyle = '#D9A441'; c.beginPath(); c.arc(hx, hy, 14, 0, 7); c.fill();
    K.glow(c, x, y, 70, eraColor(Math.min(f, 0.9999)), 0.55);
  }

  function pins(c, t) {
    const kk = k(t);
    // brackets on the rim for the last stretch of time
    for (const [f0, col, name, sub, a0, sz] of [[F_HUMANS, '#FF4B3E', 'HUMANS', '300,000 YEARS = 5.7 SECONDS', b.humans.start + 1.0, 1], [F_HISTORY, '#FFFFFF', 'ALL RECORDED HISTORY', '5,000 YEARS = 0.095 SECONDS', b.history.start + 1.2, 1]]) {
      const a = smooth(a0, a0 + 0.4, t) * (f0 === F_HUMANS ? 1 - smooth(b.history.start + 0.7, b.history.start + 1.1, t) : 1);
      if (a <= 0 || kk < 200) continue;
      const [xa, ya] = P(t, f0, 36), [xb, yb] = P(t, 1, 36);
      const xl = Math.max(xa, 130);
      c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 8; c.lineCap = 'square'; c.beginPath(); c.moveTo(xl, ya); c.lineTo(xb, yb); c.stroke();
      c.lineWidth = 6; for (const x of [xl, xb]) { c.beginPath(); c.moveTo(x, ya - 14); c.lineTo(x, ya + 14); c.stroke(); } c.restore();
      const mx = (xl + xb) / 2;
      lab(name, mx, ya - 64, { font: 'A900', size: 56, fill: col, alpha: a, stroke: 12, track: 1 });
      lab(sub, mx, ya - 22, { font: 'B800', size: 34, fill: '#FFFFFF', alpha: a, stroke: 9, track: 1 });
    }
    // where the dinosaurs ended, as it slides past
    if (kk > 1.2 && kk < 700) {
      const [x, y] = P(t, F_DINO_END, 0), [xl, yl] = P(t, F_DINO_END, 70);
      const a = smooth(1.2, 3, kk) * (1 - smooth(300, 700, kk));
      if (x > 120 && x < W - 40) { c.save(); c.globalAlpha = a; c.strokeStyle = '#FF8A3D'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y + 24); c.lineTo(xl, yl); c.stroke(); c.restore(); lab('DINOSAURS END', xl, yl - 40, { font: 'A800', size: 38, fill: '#FF8A3D', alpha: a, stroke: 10, track: 1 }); lab('11:39 PM', xl, yl - 2, { font: 'B800', size: 36, alpha: a, stroke: 9 }); }
    }
    // the full-dial callouts, in the margin beside the rim
    const dA = (1 - smooth(1.01, 1.12, kk)) * (1 - smooth(T - 0.7, T - 0.2, t));
    if (dA > 0) {
      const item = (f, a0, name, sub, col, lx, ly, align) => {
        const a = smooth(a0, a0 + 0.35, t) * dA; if (a <= 0) return;
        const [x, y] = P(t, f, 22);
        c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(lx + (align === 'left' ? 4 : -4), ly - 10); c.stroke();
        c.fillStyle = col; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.restore();
        lab(name, lx, ly - 12, { font: 'A900', size: 44, fill: col, align, alpha: a, stroke: 10, track: 1 }); lab(sub, lx, ly + 28, { font: 'B800', size: 36, align, alpha: a, stroke: 9 });
      };
      item(0.0001, b.mid.start + 0.3, 'EARTH FORMS', '4.54 BILLION YEARS AGO', '#2FB5A8', 40, 350, 'left');
      item(F_ANIMALS, b.animals.start + 2.0, 'ANIMALS', '≈ 9 PM', '#7BDB5A', 40, 570, 'left');
      item((F_DINO + F_DINO_END) / 2, b.dino.start + 2.0, 'DINOSAURS', '10:47–11:39 PM', '#FF8A3D', 40, 462, 'left');
    }
  }

  function draw(c, t) {
    later = [];
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0A0716'); bg.addColorStop(0.6, '#150C26'); bg.addColorStop(1, '#0A0612');
    c.fillStyle = bg; c.fillRect(-40, -40, W + 80, H + 80);
    c.save(); c.globalAlpha = 0.5; { const ox = -((t * 14) % W), oy = -((t * 9) % H); for (const dx of [0, W]) for (const dy of [0, H]) c.drawImage(stars, ox + dx, oy + dy); } c.restore();
    c.translate(...K.shake(t, zin, 10, 0.4));
    c.translate(11 * Math.sin(t * 1.1), 9 * Math.cos(t * 0.8)); // a slow drift keeps every hold alive
    dial(c, t);
    pins(c, t);
    handMarker(c, t);
  }

  function overlay(c, t) {
    const kk = k(t);
    // the clock readout
    let main, sub, col = C.yellow;
    if (t < zin) { const f = hand(t); main = hm(f * DAY); sub = t < b.mid.start - 0.02 ? 'ONE DAY = EARTH’S WHOLE HISTORY' : f < 0.001 ? 'EARTH FORMS' : f <= F_ANIMALS + 0.001 && t < b.dino.start ? 'MOSTLY MICROBES' : t < b.dino.start + 1.5 ? 'ANIMALS ARRIVE' : f < F_DINO_END - 0.001 ? 'THE DINOSAURS' : 'DINOSAURS GONE'; if (t < b.mid.start - 0.02) sub = 'THE WHOLE OF EARTH’S HISTORY'; }
    else if (t < b.history.start + 0.9) { main = t < b.humans.start + 1.4 ? '11:39 PM' : '11:59:54 PM'; sub = t < b.humans.start + 1.4 ? 'ZOOMING IN ON MIDNIGHT' : 'HUMANS ARRIVE'; col = t < b.humans.start + 1.4 ? C.yellow : '#FF6B5E'; }
    else if (t < zout) { main = t < b.history.start + 1.5 ? '11:59:55 PM' : '11:59:59.9 PM'; sub = 'LAST TENTH OF A SECOND'; col = '#FFFFFF'; }
    else { main = '12:00 AM'; sub = 'THE DAY, SO FAR'; }
    const hudA = 1 - smooth(zout, zout + 0.3, t) * 0 ;
    text(c, sub, 554, 160, { font: 'A800', size: 40, fill: '#D9C9A0', alpha: hudA, stroke: 12, track: 2 });
    text(c, main, 554, 262, { font: 'A900', size: 112, fill: col, alpha: hudA, stroke: 22, track: -2 });
    // the centre of the dial
    const cA = 1 - smooth(1.2, 2.4, kk);
    if (cA > 0) {
      text(c, '4.54 BILLION YEARS', 554, 975, { font: 'A900', size: 50, alpha: cA, stroke: 10, track: 1 });
      text(c, '= 24 HOURS', 554, 1040, { font: 'A900', size: 64, fill: C.yellow, alpha: cA, stroke: 12, track: 1 });
    }
    const big = (str, sub, col, a) => { if (a <= 0) return; text(c, str, pivX(t) - 220, 1180, { font: 'A900', size: 190, fill: col, alpha: a, stroke: 28, track: -3 }); text(c, sub, pivX(t) - 220, 1250, { font: 'B800', size: 44, alpha: a, stroke: 10, track: 1 }); };
    big('5.7 s', 'HUMANS, SO FAR', '#FF6B5E', smooth(b.humans.start + 1.2, b.humans.start + 1.6, t) * (1 - smooth(b.history.start + 0.7, b.history.start + 1.1, t)));
    big('0.095 s', 'ALL OF RECORDED HISTORY', '#FFFFFF', smooth(zB + 0.2, zB + 0.6, t) * (1 - smooth(zout, zout + 0.3, t)));
    later.forEach((f) => f(c));
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 38, gain: 0.55 }, { t: 0.15, type: 'whoosh', d: 2.4, peak: 0.8, up: true, lo: 200, hi: 3500, gain: 0.7 },
    { t: b.mid.start, type: 'impact', size: 1.0, gain: 0.8 }, { t: b.animals.start + 2.1, type: 'chime', note: 72, chord: [0, 7, 12], gain: 0.55 },
    { t: b.dino.start + 1.9, type: 'impact', size: 0.9, gain: 0.7 }, { t: b.dino.end - 0.6, type: 'impact', size: 1.2, gain: 0.8 },
    { t: zin - 0.1, type: 'riser', d: 2.1, note: 40, gain: 0.7 }, { t: zin + 0.1, type: 'whoosh', d: 2.4, peak: 0.8, up: true, lo: 150, hi: 4000, gain: 0.8 },
    { t: zA - 0.1, type: 'impact', size: 1.2, gain: 0.9 }, { t: b.humans.start + 1.1, type: 'pop', pitch: 1.0, gain: 0.5 },
    { t: zB - 1.5, type: 'riser', d: 1.5, note: 45, gain: 0.7 }, { t: zB, type: 'impact', size: 1.4, gain: 1 }, { t: zB + 0.05, type: 'chime', note: 76, chord: [0, 4, 7, 12], gain: 0.7 },
    { t: zout, type: 'whoosh', d: T - zout - 0.2, peak: 0.7, up: false, lo: 120, hi: 3500, gain: 0.8 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.5, drums: 0 }, { t: b.mid.start, pad: 0.8, bass: 0.6, arp: 0.3, drums: 0.4 }, { t: b.dino.start, pad: 1, bass: 0.8, arp: 0.6, drums: 0.6 },
    { t: zin, pad: 1, bass: 0.5, arp: 0.7, drums: 0.8 }, { t: zB, pad: 1.1, bass: 1, arp: 0.7, drums: 0.9 }, { t: b.kings.start, pad: 0.9, bass: 0.4, arp: 0.3, drums: 0.2 }, { t: b.end.start, pad: 0.7, bass: 0, arp: 0.2, drums: 0 },
  ];
  const shutter = (t) => { const v = Math.abs(Math.log(k(t + 0.008) / k(t - 0.008))) / 0.016; return v < 0.6 ? 1 : clamp(Math.ceil(v * 2), 3, 8); };
  return { draw, overlay, cues, sections, captions: { y: 1476, x: 575, size: 92, max: 830 }, shutter };
}

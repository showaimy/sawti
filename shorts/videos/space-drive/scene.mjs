// How far up space begins, with every height at one true scale (the camera zooms out between them).
// Sources: Burj Khalifa 828 m (CTBUH, skyscrapercenter.com), Everest 8,848.86 m (China and Nepal, Dec 2020),
// airliner cruise ~11 km = about 36,000 ft (typical 31,000-42,000 ft), Karman line 100 km (FAI), ISS ~400 km (NASA),
// Earth radius 6,371 km (NASA), 100 km at 100 km/h = 1 hour (arithmetic). Jet, car and station icons are NOT to scale and say so.
import { Path2D } from '@napi-rs/canvas';
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text } = K;
const BURJ = 828, EVR = 8848.86, JET = 11000, KARMAN = 100000, ISS = 400000, R_EARTH = 6371000, BX = 330;

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(5);
  const stars = K.makeStars(8, 1400);
  const city = Array.from({ length: 60 }, (_, i) => ({ dx: -420 + i * 22 + r() * 14, w: 18 + r() * 34, h: 20 + r() * r() * 330, lit: r() }));
  const clouds = Array.from({ length: 9 }, () => ({ x: r() * 1400, alt: 1500 + r() * 5500, w: 700 + r() * 1500, v: 8 + r() * 10 }));
  const birds = Array.from({ length: 6 }, () => ({ x: r() * 1300, y: 500 + r() * 400, v: 22 + r() * 16, ph: r() * 6 }));
  const everest = S.mountain(6000, EVR, 11);
  const car = new Path2D(); car.moveTo(-34, 0); car.lineTo(-34, -13); car.lineTo(-20, -15); car.lineTo(-10, -28); car.lineTo(14, -28); car.lineTo(24, -15); car.lineTo(36, -12); car.lineTo(36, 0); car.closePath();

  // camera: pixels per metre, and the screen row of the ground
  const sc = (t) => kfLog(t, [[0, 0.86], [b.burj.end, 0.8, 'linear'], [b.everest.start - 0.15, 0.8, 'inOut'], [b.everest.start + 0.9, 0.118, 'inOut'], [b.everest.end, 0.112, 'linear'],
    [b.jet.start - 0.1, 0.112, 'inOut'], [b.jet.start + 0.8, 0.085, 'inOut'], [b.jet.end, 0.082, 'linear'], [b.karman.start - 0.3, 0.082, 'inOut'], [b.karman.start + 1.0, 0.0085, 'inOut'],
    [b.drive.end, 0.0083, 'linear'], [b.iss.start - 0.1, 0.0083, 'inOut'], [b.iss.start + 1.1, 0.0026, 'inOut'], [T, 0.0025, 'linear']]);
  const gy = (t) => kf(t, [[0, 1330], [b.burj.end, 1345, 'linear'], [b.everest.start - 0.15, 1345, 'inOut'], [b.everest.start + 0.9, 1340, 'inOut'], [b.jet.start - 0.1, 1340, 'inOut'],
    [b.jet.start + 0.8, 1500, 'inOut'], [b.karman.start - 0.3, 1500, 'inOut'], [b.karman.start + 1.0, 1385, 'inOut'], [b.iss.start + 1.1, 1385, 'inOut'], [T, 1400, 'linear']]);
  const yAt = (h, t) => gy(t) - h * sc(t);

  let later = [];
  const label = (...a) => later.push((c) => text(c, ...a));
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.4) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));

  function mark(c, t, h, name, value, a, col, ox = 0) {
    if (a <= 0) return;
    const y = yAt(h, t);
    c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 3; c.setLineDash([16, 12]);
    c.beginPath(); c.moveTo(K.TAPE + 14, y); c.lineTo(W, y); c.stroke(); c.restore();
    label(name, 980 - ox, y - 18, { font: 'B700', size: 38, fill: col, align: 'right', alpha: a, track: 1, stroke: 8 });
    label(value, 980 - ox, y + 46, { font: 'A900', size: 58, fill: C.white, align: 'right', alpha: a, stroke: 12 });
  }

  const skyCol = (h) => K.ramp(h, [[0, '#F59E5B'], [1500, '#C9708A'], [6000, '#5A5C9E'], [14000, '#2A3F85'], [35000, '#12204F'], [70000, '#070C24'], [110000, '#02030A']]);
  function sky(c, t) {
    const s = sc(t), g0 = gy(t), g = c.createLinearGradient(0, 0, 0, g0);
    for (let i = 0; i <= 16; i++) { const y = (g0 * i) / 16; g.addColorStop(i / 16, skyCol(Math.max(0, (g0 - y) / s))); }
    c.fillStyle = g; c.fillRect(-40, -40, W + 80, g0 + 60);
    const top = g0 / s, sa = smooth(30000, 110000, top);
    if (sa > 0) { c.save(); c.globalAlpha = sa; c.drawImage(stars, 0, 0, W, Math.min(H, g0)); c.restore(); }
    K.glow(c, 120, g0 - 20, 520 * Math.min(1, 0.4 + s * 3), '#FFC27A', 0.45 * (1 - smooth(0.02, 0.1, s)) + 0.16);
  }
  function earth(c, t) {
    const s = sc(t), g0 = gy(t), Rs = R_EARTH * s;
    c.beginPath(); c.moveTo(-40, H + 40);
    for (let x = -40; x <= W + 40; x += 40) c.lineTo(x, g0 + ((x - 540) ** 2) / (2 * Rs));
    c.lineTo(W + 40, H + 40); c.closePath();
    const g = c.createLinearGradient(0, g0, 0, g0 + 260); g.addColorStop(0, '#16192B'); g.addColorStop(1, '#05060C');
    c.fillStyle = g; c.fill();
    c.save(); c.strokeStyle = 'rgba(255,190,130,0.55)'; c.lineWidth = 3; c.beginPath();
    for (let x = -40; x <= W + 40; x += 40) c.lineTo(x, g0 + ((x - 540) ** 2) / (2 * Rs)); c.stroke(); c.restore();
    // a thin blue skin of air along the horizon
    const a = c.createLinearGradient(0, g0 - 40, 0, g0 + 6); a.addColorStop(0, 'rgba(120,180,255,0)'); a.addColorStop(1, 'rgba(120,190,255,0.35)');
    c.fillStyle = a; c.fillRect(0, g0 - 40, W, 46);
  }
  function town(c, t) {
    const s = sc(t), g0 = gy(t), a = 1 - smooth(0.2, 0.5, s) * 0 ;
    if (s < 0.02) { // a lit band, the city seen from far
      const al = 1 - smooth(0.008, 0.02, s);
      c.save(); c.globalAlpha = al * 0.5; K.glow(c, 380, g0 + 4, 220, '#FFB35A', 0.5); c.restore();
      return;
    }
    for (const q of city) {
      const x = BX + q.dx * s, w = q.w * s, h = q.h * s;
      if (x + w < 0 || x > W) continue;
      c.fillStyle = q.lit < 0.5 ? '#1A1C33' : '#222544'; c.fillRect(x, g0 - h, w, h + 6);
      c.fillStyle = 'rgba(255,200,120,0.7)';
      if (w > 7) for (let yy = 6; yy < h - 4; yy += 8) for (let xx = 2; xx < w - 3; xx += 7) if (((xx * 7 + yy * 13 + q.dx * 3) | 0) % 5 === 0) c.fillRect(x + xx, g0 - yy - 3, 2.4, 3);
    }
  }

  function draw(c, t) {
    later = [];
    const s = sc(t), g0 = gy(t);
    sky(c, t);
    // clouds, between the peak and the airliner
    for (const q of clouds) {
      const x = ((q.x + t * q.v) % 2000) - 400, y = yAt(q.alt, t), wd = q.w * s;
      if (wd < 24 || y < -50 || y > H) continue;
      c.save(); c.globalAlpha = 0.5 * smooth(0.03, 0.09, s) * (1 - smooth(0.095, 0.12, s) * 0.4); c.fillStyle = '#F3C7C0';
      c.beginPath(); c.ellipse(x, y, wd / 2, Math.max(6, 160 * s), 0, 0, 7); c.fill(); c.restore();
    }
    // Everest rises as the camera pulls back
    const ev = on(t, b.everest.start + 0.0, 0.5);
    if (ev > 0) {
      const rise = ease.out(inv(b.everest.start, b.everest.start + 1.4, t));
      c.save(); c.globalAlpha = ev; c.translate(790, g0); c.scale(s, s * rise);
      c.fillStyle = '#2A2F5C'; c.fill(everest.body); c.fillStyle = '#E9E2F2'; c.fill(everest.cap);
      c.restore();
    }
    earth(c, t); town(c, t);
    // the Burj
    const bs = 1 - smooth(0.03, 0.06, s);
    S.silhouette(c, S.burj, BX, g0, s, { fill: '#2B2E52', rim: '#FFC98A', rimSide: -1, rimPx: 3, alpha: 1 });
    if (s > 0.3) { c.save(); c.globalCompositeOperation = 'lighter'; K.glow(c, BX, g0 - BURJ * s, 22 + 40 * Math.min(1, s), '#FFD9A0', 0.55); c.restore(); }
    mark(c, t, BURJ, 'BURJ KHALIFA', '828 m', between(t, b.burj.start + 0.9, 0.3, b.everest.start - 0.2), C.cyan);
    mark(c, t, EVR, 'MOUNT EVEREST', '8,849 m', between(t, b.everest.start + 1.4, 0.3, b.jet.start + 0.3), C.yellow);

    // a jet, an icon (the real one would be 6 pixels long here)
    const jv = between(t, b.jet.start + 0.9, 0.3, b.karman.start + 0.8, 0.6);
    if (jv > 0) {
      const jx = 120 + (t - b.jet.start) * 46, jy = yAt(JET, t);
      c.save(); c.globalAlpha = jv; S.airliner(c, jx, jy - 22, 190, '#F4F6FA'); c.restore();
      label('JET, NOT TO SCALE', jx, jy - 74, { font: 'B700', size: 28, fill: '#FFDDB0', alpha: jv, stroke: 8, track: 1 });
      mark(c, t, JET, 'AIRLINER CRUISE', '11 km', jv, '#FFB86B');
    }
    // the edge of space
    const kv = between(t, b.karman.start + 0.9, 0.3, b.iss.start + 0.4, 0.5);
    mark(c, t, KARMAN, 'EDGE OF SPACE', '100 km', kv, C.green);
    // 100 km sideways, by car
    const dv = between(t, b.karman.end - 0.3, 0.4, b.iss.start - 0.2, 0.5);
    if (dv > 0) {
      const x0 = 130, x1 = x0 + 100000 * s, y = g0 - 52, p = ease.inOut(inv(b.drive.start - 0.1, b.drive.end + 0.3, t));
      c.save(); c.globalAlpha = dv; c.strokeStyle = '#FFE38A'; c.lineWidth = 6; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.moveTo(x0, y - 18); c.lineTo(x0, y + 18); c.moveTo(x1, y - 18); c.lineTo(x1, y + 18); c.stroke();
      c.translate(lerp(x0, x1, p), y - 4); c.scale(1.5, 1.5); c.fillStyle = '#FF5A47'; c.fill(car); c.fillStyle = '#10131F'; for (const wx of [-20, 22]) { c.beginPath(); c.arc(wx, 0, 6, 0, 7); c.fill(); } c.restore();
      label('100 km ON THE ROAD', (x0 + x1) / 2, y - 44, { font: 'A900', size: 50, fill: '#FFE38A', alpha: dv, stroke: 12 });
      label('CAR, NOT TO SCALE', (x0 + x1) / 2, y + 74, { font: 'B700', size: 28, fill: '#FFE9B8', alpha: dv * 0.9, stroke: 8, track: 1 });
    }
    // the station
    const iv = on(t, b.iss.start + 0.9, 0.4);
    if (iv > 0) {
      const ix = 560 + Math.sin(t * 0.5) * 20 + (t - b.iss.start) * 6, iy = yAt(ISS, t) - 4;
      S.station(c, ix, iy - 84, 240, iv);
      label('STATION, NOT TO SCALE', ix, iy - 14, { font: 'B700', size: 28, fill: '#D6E0FF', alpha: iv, stroke: 8, track: 1 });
      mark(c, t, ISS, 'SPACE STATION', '400 km', iv, '#8FB8FF');
    }
    // birds at the start, a little life in the first frame
    c.save(); c.strokeStyle = '#2A2740'; c.lineWidth = 3; c.globalAlpha = 1 - smooth(0.2, 0.5, s) * 0 - smooth(0.4, 0.6, 1 - Math.min(1, s * 1.2));
    if (s > 0.5) for (const bd of birds) { const x = ((bd.x + t * bd.v) % 1500) - 200, y = g0 - 800 + bd.y * 0.2 + Math.sin(t + bd.ph) * 18, f = Math.sin(t * 7 + bd.ph) * 6; c.beginPath(); c.moveTo(x - 12, y - f); c.quadraticCurveTo(x - 5, y - 6, x, y); c.quadraticCurveTo(x + 5, y - 6, x + 12, y - f); c.stroke(); }
    c.restore();
    K.drawTape(c, { y0: g0, scale: s, dir: 1 });
  }

  function overlay(c, t) {
    later.forEach((f) => f(c));
    const h = 1 - smooth(b.hook.end - 0.1, b.hook.end + 0.3, t);
    text(c, 'HOW FAR IS SPACE?', 594, 190, { font: 'A900', size: 64, fill: C.yellow, alpha: h, stroke: 16, track: 1 });
    const e = on(t, b.end.start + 0.1, 0.4);
    text(c, 'SPACE STARTS 100 km UP', 594, 800, { font: 'A900', size: 56, fill: C.yellow, alpha: e, stroke: 14 });
    text(c, 'ONE HOUR BY CAR, SIDEWAYS', 594, 856, { font: 'B700', size: 38, fill: '#E8E0F4', alpha: e, stroke: 9, track: 1 });
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 35, gain: 0.6 }, { t: b.burj.start + 0.9, type: 'tick', gain: 0.6 },
    { t: b.everest.start - 0.2, type: 'whoosh', d: 1.2, peak: 0.55, up: true, lo: 200, hi: 2600, gain: 0.6 }, { t: b.everest.start + 1.4, type: 'impact', size: 0.9, gain: 0.7 },
    { t: b.jet.start + 0.4, type: 'whoosh', d: 1.0, peak: 0.5, up: true, lo: 200, hi: 2400, gain: 0.5 }, { t: b.jet.start + 0.9, type: 'pop', pitch: 1.1, gain: 0.5 },
    { t: b.karman.start - 0.5, type: 'riser', d: 1.6, note: 47, gain: 0.6 }, { t: b.karman.start + 0.9, type: 'impact', size: 1.3, gain: 0.9 }, { t: b.karman.start + 0.9, type: 'chime', note: 81, chord: [0, 4, 7, 12], gain: 0.5 },
    { t: b.drive.start, type: 'whoosh', d: 1.4, peak: 0.5, up: true, lo: 150, hi: 1800, gain: 0.5 },
    { t: b.iss.start - 0.2, type: 'whoosh', d: 1.4, peak: 0.6, up: true, lo: 150, hi: 2600, gain: 0.7 }, { t: b.iss.start + 0.9, type: 'sonar', note: 79, gain: 0.6 },
    { t: b.end.start + 0.1, type: 'chime', note: 69, chord: [0, 3, 7, 12], gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.3, drums: 0 }, { t: b.everest.start - 0.2, pad: 0.9, bass: 0.6, arp: 0.5, drums: 0.4 }, { t: b.karman.start, pad: 1, bass: 0.8, arp: 0.7, drums: 0.6 },
    { t: b.iss.start, pad: 1, bass: 0.7, arp: 0.6, drums: 0.5 }, { t: b.end.start, pad: 0.8, bass: 0, arp: 0, drums: 0 },
  ];
  return {
    draw, overlay, cues, sections,
    captions: { y: 1476, x: 575, size: 92, max: 830 },
    shutter: (t) => { const v = Math.abs(Math.log(sc(t + 0.01) / sc(t - 0.01))) / 0.02; return v < 0.8 ? 1 : clamp(Math.ceil(v * 5), 3, 16); },
  };
}

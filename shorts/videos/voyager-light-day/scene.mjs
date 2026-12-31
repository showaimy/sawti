// Voyager 1 reaches one light-day from Earth (18 November 2026), against how fast light and Voyager travel.
// Figures and sources:
//  - One light-day = 25,902,068,356 km; Voyager 1 passed it on 18 Nov 2026, the first human-made object to do so: NASA news release
//    "NASA's Voyager 1 Makes History, Reaching One Light-Day from Earth" and NASA SVS 15120.
//  - Speed of light 299,792.458 km/s (exact). 25,902,068,356 km / 299,792.458 km/s = 86,400 s = 24 h.
//  - Earth-Moon mean distance 384,400 km (NASA): light takes 1.28 s. Earth-Sun 149.6 million km: 499 s = 8.3 min. Neptune mean 4,495 million km (NASA fact sheet): 14,994 s = 4.2 h.
//  - Voyager 1: launched 5 Sep 1977; about 17 km/s (61,000 km/h), NASA. 17 km/s x 86,400 s = 1.47 million km a day = 3.8 Earth-Moon distances.
//  - 18 Nov 2026 - 5 Sep 1977 = 49.2 years. A command takes about 23.5 h each way (NASA), so about 2 days round trip.
// Distances are true on one axis at every moment (the tape re-marks itself in millions of km); the planets, Moon and Sun are icons, not to scale.
// Voyager's climb in the "49 years" shot is drawn at a constant speed, which is close to its real average (25.9 billion km over 49.2 years = 16.7 km/s).
import * as K from '../../engine/lib/core.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text, num } = K;
const MOON = 0.3844, SUN = 149.6, NEP = 4495, DV = 25902.07, CLIGHT = 0.299792458; // millions of km, Mkm per second
const DAY = 86400, VDAY = 17 * DAY / 1e6; // Voyager's km per day, in Mkm
const XC = 600, Y0 = 1330, YT = 700;

function craft(c, x, y, u, rot = 0, a = 1) { // Voyager 1, u = pixels per drawing unit
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(rot); c.scale(u, u); c.lineCap = 'round'; c.lineJoin = 'round';
  const line = (x0, y0, x1, y1, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  line(0, 0, 118, -62, 1.6, '#9AA3B5'); line(112, -59, 124, -66, 3, '#CFD6E4'); // magnetometer boom
  line(-14, 14, -86, 62, 2.2, '#7C8498'); c.fillStyle = '#5E667A'; c.fillRect(-100, 56, 26, 20); c.fillStyle = '#2C3140'; c.fillRect(-97, 59, 8, 14); // scan platform
  line(8, 14, 100, 40, 3, '#8890A4'); for (const k of [0.35, 0.62, 0.88]) { c.save(); c.translate(8 + 92 * k, 14 + 26 * k); c.rotate(0.27); c.fillStyle = '#4A5062'; c.fillRect(-10, -7, 20, 14); c.fillStyle = '#7B8296'; c.fillRect(-10, -7, 20, 4); c.restore(); } // RTGs
  line(-10, -6, -120, -14, 1.2, '#B8BFCE'); line(-10, -2, -118, 24, 1.2, '#B8BFCE'); // plasma-wave antennas
  c.beginPath(); for (let i = 0; i < 10; i++) { const a2 = (i / 10) * Math.PI * 2 + 0.15; c.lineTo(Math.cos(a2) * 24, Math.sin(a2) * 24 + 2); } c.closePath(); // bus
  const g = c.createLinearGradient(-24, -24, 24, 24); g.addColorStop(0, '#D6B866'); g.addColorStop(1, '#8C7236'); c.fillStyle = g; c.fill(); c.strokeStyle = '#3A2F18'; c.lineWidth = 2; c.stroke();
  line(-18, -14, 18, -14, 1.5, 'rgba(60,45,20,0.6)'); line(-20, 2, 20, 2, 1.5, 'rgba(60,45,20,0.6)');
  // the 3.7 m dish
  c.save(); c.translate(-6, -34); c.rotate(-0.3);
  const dg = c.createRadialGradient(-6, -4, 4, 0, 0, 54); dg.addColorStop(0, '#FFFFFF'); dg.addColorStop(1, '#AEB6C8'); c.fillStyle = dg; c.beginPath(); c.ellipse(0, 0, 54, 22, 0, 0, 7); c.fill(); c.strokeStyle = '#6B7388'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = 'rgba(110,120,145,0.6)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 0, 30, 12, 0, 0, 7); c.stroke();
  line(-30, -8, 0, -54, 1.6, '#8F98AC'); line(30, -8, 0, -54, 1.6, '#8F98AC'); line(0, 8, 0, -54, 1.6, '#8F98AC'); c.fillStyle = '#D8DEEA'; c.beginPath(); c.arc(0, -54, 3.5, 0, 7); c.fill();
  c.restore(); c.restore();
}

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const word = (id, i) => timing.beats.find((x) => x.id === id).words[i];
  const stars = K.makeStars(77, 700), stars2 = K.makeStars(78, 260);
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  // ---- the chase: tau is the light's travel time so far, D the distance the camera frames ----
  const tMoon = b.moon.start + 1.55, tSun = word('sun', 3).end - 0.1, tNep = word('nep', 3).end, tVoy = b.voy.start - 0.1;
  const zoomIn0 = b.light.end - 0.5, zoomIn1 = b.moon.start + 0.1, leave = b.moon.start + 0.25;
  const D = (t) => kfLog(t, [[0, DV], [zoomIn0, DV, 'linear'], [zoomIn1, MOON, 'inOut'], [tMoon - 1.0, MOON, 'linear'], [tMoon, MOON, 'inOut'], [tSun, SUN, 'inOut'], [tNep, NEP, 'inOut'], [tVoy, DV, 'inOut']]);
  const tau = (t) => kfLog(t, [[0, 0.02], [leave, 0.02, 'linear'], [tMoon, MOON / CLIGHT, 'inOut'], [tSun, SUN / CLIGHT, 'inOut'], [tNep, NEP / CLIGHT, 'inOut'], [tVoy, DAY, 'inOut']]);
  // the second trip: out and back to Voyager
  const out0 = word('msg', 3).start, out1 = word('msg', 5).start + 0.1, back1 = word('msg', 10).end - 0.1;
  const climb0 = b.voy.start + 0.35, climb1 = word('voy', 2).end + 0.1;
  const s0 = (YT - Y0) / -DV; // pixels per Mkm in the wide shot: Voyager's line sits at YT
  const sc = (t) => {
    const end = kfLog(t, [[b.end.start - 0.2, s0], [b.end.start + 1.3, 408, 'inOut'], [b.loop.start - 0.1, 408, 'linear'], [b.loop.start + 1.4, s0 * 1.15, 'inOut']]);
    return t < b.end.start - 0.2 ? (t < tVoy ? (Y0 - YT) / D(t) : s0) : end;
  };
  const yV = (t) => kf(t, [[0, YT], [b.end.start - 0.2, YT, 'linear'], [b.end.start + 1.3, 1290, 'inOut'], [b.loop.start - 0.1, 1290, 'linear'], [b.loop.start + 1.4, YT, 'inOut']]);
  // screen row of a distance d (Mkm). Before the end shot Earth is at Y0.
  const yOf = (d, t) => {
    if (t < tVoy - 0.2) return Y0 - d * sc(t);
    const s = sc(t); return Y0 - (d - (DV - (Y0 - yV(t)) / s)) * s;
  };
  // Voyager's own distance
  const dVoy = (t) => {
    if (t < climb0 - 0.2) return DV;
    if (t < climb0) return lerp(DV, 0, ease.inOut(inv(climb0 - 0.2, climb0, t)));
    if (t < climb1) return DV * inv(climb0, climb1, t);
    if (t < b.end.start + 1.3) return DV;
    return DV + VDAY * ease.inOut(inv(b.end.start + 1.5, b.end.end + 0.3, t)) * 1 + VDAY * 0.04 * inv(b.end.end + 0.3, T, t);
  };
  const stripOn = (t) => on(t, b.end.start + 1.2, 0.3) * (1 - smooth(b.loop.start - 0.2, b.loop.start + 0.3, t));

  function bodies(c, t, s) {
    const items = [['EARTH', 0, 0], ['MOON', MOON, 1], ['SUN', SUN, 2], ['NEPTUNE', NEP, 3]];
    for (const [name, d, k] of items) {
      const y = yOf(d, t), yE = yOf(0, t);
      if (y < -120 || y > (k ? 1560 : 1440)) continue;
      const sep = k ? smooth(70, 170, Math.abs(y - yE)) : 1; if (sep <= 0.01) continue;
      c.save(); c.globalAlpha *= sep;
      if (k === 0) { // Earth
        K.glow(c, XC, y, 110, '#4FA6FF', 0.45);
        const g = c.createRadialGradient(XC - 12, y - 14, 4, XC, y, 44); g.addColorStop(0, '#9CD2FF'); g.addColorStop(0.5, '#2F78C8'); g.addColorStop(1, '#0E2A5E');
        c.fillStyle = g; c.beginPath(); c.arc(XC, y, 40, 0, 7); c.fill();
        c.fillStyle = 'rgba(80,170,90,0.75)'; c.beginPath(); c.ellipse(XC - 10, y - 6, 16, 11, 0.5, 0, 7); c.fill(); c.beginPath(); c.ellipse(XC + 16, y + 14, 9, 6, -0.4, 0, 7); c.fill();
      } else if (k === 1) {
        const g = c.createRadialGradient(XC - 5, y - 5, 2, XC, y, 20); g.addColorStop(0, '#F2F2F0'); g.addColorStop(1, '#8D8F96'); c.fillStyle = g; c.beginPath(); c.arc(XC, y, 19, 0, 7); c.fill();
      } else if (k === 2) {
        K.glow(c, XC, y, 420, '#FF9A3A', 0.55); K.glow(c, XC, y, 150, '#FFE08A', 0.9);
        const g = c.createRadialGradient(XC, y, 10, XC, y, 96); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.55, '#FFE27A'); g.addColorStop(1, '#FF9A2E'); c.fillStyle = g; c.beginPath(); c.arc(XC, y, 96, 0, 7); c.fill();
      } else {
        K.glow(c, XC, y, 90, '#5B8CFF', 0.4);
        const g = c.createRadialGradient(XC - 8, y - 8, 4, XC, y, 36); g.addColorStop(0, '#8FB4FF'); g.addColorStop(1, '#2547B5'); c.fillStyle = g; c.beginPath(); c.arc(XC, y, 34, 0, 7); c.fill();
      }
      c.restore();
    }
  }

  const label = (c, name, y, a, col = C.white) => text(c, name, XC + 120, y + 14, { font: 'A900', size: 46, fill: col, align: 'left', stroke: 12, alpha: a, track: 1 });
  const fmtTau = (x) => (x < 60 ? `${x < 9.95 ? x.toFixed(1) : Math.round(x)} s` : x < 3600 ? `${(x / 60).toFixed(1)} min` : x < 86300 ? `${(x / 3600).toFixed(1)} h` : '24 h');

  const tapeAt = (t) => smooth(b.light.start - 0.2, b.light.start + 0.7, t) * (1 - smooth(b.end.start - 0.2, b.end.start + 0.4, t));
  let later = [];
  function draw(c, t) {
    later = [];
    const s = sc(t), hook = 1 - smooth(b.hook.end - 0.2, b.light.start + 0.7, t);
    c.fillStyle = '#04050F'; c.fillRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B0C2A'); g.addColorStop(1, '#190B2E'); c.globalAlpha = 0.9; c.fillStyle = g; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    c.save(); c.globalAlpha = 0.85; c.drawImage(stars, 0, -((t * 5) % 120) - 20, W, H + 120); c.restore();
    c.save(); c.globalAlpha = 0.6; c.drawImage(stars2, 0, -((t * 14) % 160) - 30, W, H + 160); c.restore();
    const mid = 1 - hook;
    if (mid > 0) {
      c.save(); c.globalAlpha = mid;
      // the light's path and the pulse
      const yE = yOf(0, t);
      bodies(c, t, s);
      // Voyager icon in the wide shots
      const dv = dVoy(t), yv = yOf(dv, t);
      // trail of light
      let dp = null, back = false;
      if (t < tVoy) dp = CLIGHT * tau(t);
      else if (t >= out0 - 0.2 && t < back1 + 0.2) { const k = t < out1 ? ease.inOut(inv(out0, out1, t)) : 1 - ease.inOut(inv(out1 + 0.2, back1, t)); dp = DV * k; back = t >= out1 + 0.2; }
      if (dp != null && t < b.end.start + 0.4) {
        const yp = yOf(dp, t);
        c.save(); c.globalCompositeOperation = 'lighter'; const lg = c.createLinearGradient(0, yE, 0, yp); lg.addColorStop(0, 'rgba(111,227,255,0)'); lg.addColorStop(1, 'rgba(160,240,255,0.9)');
        c.strokeStyle = lg; c.lineWidth = 7; c.beginPath(); c.moveTo(XC, Math.min(yE, 1900)); c.lineTo(XC, yp); c.stroke();
        K.glow(c, XC, yp, 90, '#9FEFFF', 1); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(XC, yp, 11, 0, 7); c.fill(); c.restore();
      }
      c.restore();
      // Voyager (drawn at its own distance); sized up when it matters
      const vs = kf(t, [[0, 0.5], [tNep, 0.5], [tVoy, 0.5], [b.end.start + 0.6, 0.62, 'inOut'], [b.end.start + 1.6, 1.0, 'inOut'], [b.loop.start - 0.1, 1.0, 'linear'], [b.loop.start + 1.0, 1.7, 'inOut']]);
      const showV = on(t, tNep + 0.4, 0.5);
      if (showV > 0 && yv > -100 && yv < 2000) { K.glow(c, XC, yv, 150, '#FFD88A', 0.35 * showV); craft(c, XC, yv, vs, 0.12, showV * mid); }
      // strip: one day of flight against the Earth-Moon distance
      const so = stripOn(t);
      if (so > 0) {
        const yA = yOf(DV, t), yB = yOf(DV + VDAY, t), mk = MOON * s;
        c.save(); c.globalAlpha = so; c.strokeStyle = C.yellow; c.lineWidth = 5; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(XC, yA); c.lineTo(XC, yB); c.stroke(); c.setLineDash([]);
        for (let k = 0; k <= 3; k++) { const y = yA - k * mk; c.fillStyle = C.yellow; c.fillRect(XC - 26, y - 3, 52, 6); if (k) { c.fillStyle = '#C9CBD0'; c.beginPath(); c.arc(XC + 52, y, 11, 0, 7); c.fill(); later.push((cc) => text(cc, `×${k}`, XC + 82, y + 14, { font: 'A900', size: 40, fill: C.yellow, align: 'left', stroke: 10, alpha: so })); } }
        c.restore();
      }
    }
    // the first shot: Voyager up close
    if (hook > 0) {
      const sh = K.shake(t, 99, 0)[0], rot = 0.2 + Math.sin(t * 0.7) * 0.05, u = kf(t, [[0, 3.1], [b.hook.end, 3.8, 'out'], [b.light.start + 0.7, 0.5, 'inOut']]);
      const cx = kf(t, [[0, 640], [b.hook.end, 600, 'out'], [b.light.start + 0.7, XC, 'inOut']]), cy = kf(t, [[0, 820], [b.hook.end, 780, 'linear'], [b.light.start + 0.7, YT, 'inOut']]);
      K.glow(c, cx, cy, 560 * u / 3.4, '#FFD88A', 0.2 * hook); craft(c, cx + sh, cy, u, rot - (t * 0.02), hook);
    }
    K.drawTape(c, { y0: yOf(0, t), scale: s, dir: 1, unit: 'M km', alpha: tapeAt(t) });
    // light-year-sized vignette
    const vg = c.createRadialGradient(W / 2, H * 0.46, H * 0.3, W / 2, H * 0.5, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,5,0.55)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
  }

  function overlay(c, t) {
    later.forEach((f) => f(c));
    const s = sc(t), chase = t >= leave && t < tVoy + 0.3;
    // light travel time
    const tm = chase ? fmtTau(tau(t)) : (t >= out0 - 0.2 && t < back1 + 0.9 ? (t < out1 + 0.1 ? fmtTau(DAY * ease.inOut(inv(out0, out1, t))) : t < back1 ? fmtTau(DAY * (1 + ease.inOut(inv(out1 + 0.2, back1, t)))) : '2 DAYS') : null);
    const ta = chase ? on(t, leave, 0.3) * (1 - smooth(tVoy + 0.1, tVoy + 0.5, t)) : (tm ? on(t, out0 - 0.2, 0.3) * (1 - smooth(back1 + 0.9, back1 + 1.3, t)) : 0);
    if (ta > 0 && tm) {
      text(c, t >= out0 - 0.2 ? 'ROUND TRIP FOR A COMMAND' : 'TIME FOR LIGHT TO TRAVEL', 596, 196, { font: 'B700', size: 40, fill: C.cyan, stroke: 10, alpha: ta, track: 2 });
      text(c, tm, 596, 310, { font: 'A900', size: 124, fill: C.yellow, stroke: 22, alpha: ta });
    }
    // names
    const nm = (name, d, a0, a1) => { const y = yOf(d, t), a = on(t, a0, 0.25) * (1 - smooth(a1, a1 + 0.3, t)); if (a > 0 && y > 150 && y < 1420) label(c, name, y, a); };
    nm('EARTH', 0, zoomIn1 - 0.3, tMoon + 0.4); nm('MOON', MOON, tMoon - 0.5, tMoon + 0.5); nm('SUN', SUN, tSun - 0.6, tSun + 0.6); nm('NEPTUNE', NEP, tNep - 0.8, tNep + 0.8);
    // Voyager's name and the wide-shot tags
    const vy = yOf(dVoy(t), t);
    const vn = on(t, tNep + 0.8, 0.3) * (1 - smooth(climb0 - 0.4, climb0 - 0.2, t)) + on(t, climb1, 0.3) * (1 - smooth(b.end.start - 0.2, b.end.start + 0.2, t));
    if (vn > 0 && vy > 150) label(c, 'VOYAGER 1', vy - 30, Math.min(1, vn));
    const wide = on(t, b.light.start + 0.9, 0.4) * (1 - smooth(zoomIn0 - 0.1, zoomIn0 + 0.5, t));
    text(c, '1 DAY OF LIGHT', XC + 36, (yOf(DV, t) + yOf(0, t)) / 2, { font: 'A900', size: 44, fill: C.cyan, stroke: 14, alpha: wide, align: 'left' });
    if (wide > 0) { c.save(); c.globalAlpha = wide * 0.8; c.strokeStyle = C.cyan; c.lineWidth = 5; c.setLineDash([18, 14]); c.lineDashOffset = -t * 40; c.beginPath(); c.moveTo(XC, yOf(0, t)); c.lineTo(XC, yOf(DV, t)); c.stroke(); c.restore(); }
    // year counter for the climb
    const yc = on(t, climb0 - 0.1, 0.2) * (1 - smooth(climb1 - 0.15, climb1 + 0.05, t));
    if (yc > 0) {
      const yr = Math.round(lerp(1977, 2026, ease.inOut(inv(climb0, climb1, t))));
      text(c, 'LAUNCHED 1977', 596, 196, { font: 'B700', size: 40, fill: C.cyan, stroke: 10, alpha: yc, track: 2 });
      text(c, String(yr), 596, 310, { font: 'A900', size: 124, fill: C.yellow, stroke: 22, alpha: yc });
    }
    const yrs = on(t, climb1 + 0.05, 0.25) * (1 - smooth(b.msg.start + 0.4, b.msg.start + 0.8, t));
    text(c, '49 YEARS', 596, 310, { font: 'A900', size: 124, fill: C.yellow, stroke: 22, alpha: yrs });
    text(c, 'VS 1 DAY FOR LIGHT', 596, 196, { font: 'B700', size: 40, fill: C.cyan, stroke: 10, alpha: yrs, track: 2 });
    // the end strip
    const so = stripOn(t);
    text(c, 'ONE DAY OF FLIGHT', 596, 196, { font: 'B700', size: 40, fill: C.cyan, stroke: 10, alpha: so, track: 2 });
    text(c, '3.8 × EARTH–MOON', 596, 296, { font: 'A900', size: 76, fill: C.yellow, stroke: 18, alpha: so * on(t, word('end', 5).start - 0.2, 0.3) });
    // the closing tag, and honesty about the icons
    const lp = on(t, b.loop.start + 0.5, 0.3);
    text(c, 'ONE LIGHT-DAY', 596, 196, { font: 'A900', size: 64, fill: C.yellow, stroke: 14, alpha: lp });
    text(c, '25.9 BILLION KM FROM EARTH', 596, 262, { font: 'B700', size: 42, fill: C.white, stroke: 10, alpha: lp, track: 1 });
    const note = tapeAt(t) * (1 - so) * on(t, zoomIn1, 0.4);
    text(c, 'DISTANCES TRUE · ICONS NOT TO SCALE', 596, 1536, { font: 'B700', size: 30, fill: '#9FB0D6', stroke: 8, alpha: note * 0.9, track: 1 });
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 31, gain: 0.8 }, { t: 0.2, type: 'chime', note: 74, chord: [0, 7, 12], gain: 0.5 },
    { t: b.light.start + 0.3, type: 'whoosh', d: 1.8, peak: 0.6, up: false, lo: 150, hi: 2600, gain: 0.8 }, { t: zoomIn0 + 0.1, type: 'whoosh', d: 1.3, peak: 0.7, up: true, lo: 150, hi: 3600, gain: 0.9 },
    { t: leave + 0.1, type: 'tick', gain: 0.7 }, { t: tMoon, type: 'pop', pitch: 1.2, gain: 0.7 }, { t: tSun, type: 'pop', pitch: 0.9, gain: 0.7 }, { t: tNep, type: 'pop', pitch: 1.0, gain: 0.7 },
    { t: tMoon - 0.6, type: 'whoosh', d: 0.9, peak: 0.5, up: true, lo: 300, hi: 3000, gain: 0.5 }, { t: tSun - 1.4, type: 'whoosh', d: 1.4, peak: 0.6, up: true, lo: 200, hi: 3500, gain: 0.6 }, { t: tNep - 1.6, type: 'whoosh', d: 1.6, peak: 0.6, up: true, lo: 200, hi: 3500, gain: 0.6 },
    { t: tVoy - 0.5, type: 'riser', d: 0.7, note: 50, gain: 0.5 }, { t: tVoy, type: 'impact', size: 1.0, gain: 0.8 }, { t: tVoy, type: 'chime', note: 79, chord: [0, 7, 12], gain: 0.6 },
    { t: climb0, type: 'riser', d: 1.4, note: 43, gain: 0.5 }, { t: climb1, type: 'impact', size: 0.8, gain: 0.7 },
    { t: out0, type: 'sonar', note: 79, d: 2.4, gain: 0.5 }, { t: out1 + 0.2, type: 'sonar', note: 74, d: 2.4, gain: 0.5 }, { t: back1, type: 'chime', note: 72, chord: [0, 5, 9], gain: 0.5 },
    { t: b.end.start - 0.1, type: 'whoosh', d: 1.4, peak: 0.6, up: true, lo: 200, hi: 3000, gain: 0.7 }, { t: word('end', 5).start, type: 'impact', size: 0.7, gain: 0.7 },
    { t: b.loop.start, type: 'whoosh', d: 1.6, peak: 0.6, up: false, lo: 150, hi: 2400, gain: 0.6 }, { t: b.loop.start + 1.2, type: 'chime', note: 67, chord: [0, 7, 12], gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.7, bass: 0, arp: 0.3, drums: 0 }, { t: b.light.start, pad: 0.9, bass: 0.6, arp: 0.5, drums: 0.3 }, { t: zoomIn0, pad: 1, bass: 0.8, arp: 0.7, drums: 0.7 },
    { t: tVoy, pad: 1, bass: 0.5, arp: 0.5, drums: 0.2 }, { t: b.msg.start, pad: 0.9, bass: 0.3, arp: 0.6, drums: 0 }, { t: b.end.start, pad: 1, bass: 0.8, arp: 0.7, drums: 0.6 }, { t: b.loop.start, pad: 0.8, bass: 0.3, arp: 0.3, drums: 0 },
  ];
  return {
    draw, overlay, cues, sections,
    captions: { y: 1476, x: 575, size: 92, max: 830 },
    shutter: (t) => (Math.abs(Math.log(sc(t + 0.01) / sc(t - 0.01))) > 0.25 || Math.abs(Math.log(D(t + 0.01) / D(t - 0.01))) > 0.25 ? 8 : 1),
  };
}

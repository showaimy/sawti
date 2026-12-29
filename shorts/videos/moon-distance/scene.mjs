// The textbook picture of the Earth and the Moon, then the real gap, to true scale.
// The Moon at its farthest (apogee): 405,500 km centre to centre. Earth 12,742 km across, Moon 3,474 km.
// Gap surface to surface: 397,392 km, which holds 31 Earths, or every other planet side by side
// (380,010 km, Saturn without its rings) with 17,382 km to spare. Light takes 1.35 s. Apollo 11 took about 3 days.
import * as K from '../../engine/lib/core.mjs';
import { drawPlanet, textureFrom } from '../../engine/lib/globe.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, text, num, rgba } = K;
const DIST = 405500, RE = 6371, RM = 1737, LIGHT = DIST / 299792.458;
const PLANETS = [ // name, diameter km, colours
  ['MERCURY', 4879, ['#B8AEA4', '#6E655E']], ['VENUS', 12104, ['#F2DCA6', '#B48A4C']], ['MARS', 6779, ['#E07A4A', '#8A2E12']],
  ['JUPITER', 139820, ['#E9D2B0', '#A9714A']], ['SATURN', 116460, ['#F1DFAE', '#B49352']], ['URANUS', 50724, ['#BFF1F2', '#5AA9B8']], ['NEPTUNE', 49244, ['#6E93F2', '#2B47A8']],
];

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration, day = await textureFrom(K.earthImage('earth-blue-marble.jpg')), stars = K.makeStars(19, 1300);
  const word = (id, i) => b[id].words.at(i);
  const stampT = word('lie', -1).start + 0.08, pulse0 = b.light.end + 0.1, back = word('loop', -2).start;

  // ---- the true-scale layout: Earth at the bottom, the Moon at the top ----
  const EY = 1300, s = 1000 / DIST, ex = 600; // s: pixels per km
  const moonY = EY - DIST * s, gapTop = moonY + RM * s, gapBot = EY - RE * s;
  // the camera blends between the textbook page (0) and the real layout (1)
  const real = (t) => (t < back ? smooth(b.real.start - 0.1, b.here.end - 0.1, t) : 1 - smooth(back, T - 0.05, t));
  // the Moon walks away in three steps: "way", "way", "up here"
  const moonStep = (t) => kf(t, [[b.real.start + 0.3, 0], [b.real.end, 0.33, 'inOut'], [b.way.end, 0.62, 'inOut'], [b.here.end, 1, 'inOut']]);

  function page(c, a) { // a school book, slightly warm, with ruled lines
    if (a <= 0) return;
    c.save(); c.globalAlpha = a;
    c.fillStyle = '#EFE4CC'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(80,110,160,0.18)'; c.lineWidth = 2;
    for (let y = 260; y < H; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.strokeStyle = 'rgba(200,70,70,0.35)'; c.beginPath(); c.moveTo(180, 0); c.lineTo(180, H); c.stroke();
    text(c, 'FIG. 4  THE EARTH AND THE MOON', 600, 520, { font: 'B700', size: 44, fill: '#3B342A', track: 2 });
    c.restore();
  }
  function moon(c, x, y, R, a = 1) {
    if (a <= 0) return;
    c.save(); c.globalAlpha *= a;
    K.glow(c, x, y, R * 3.2 + 10, '#C9D4FF', 0.22);
    const g = c.createRadialGradient(x - R * 0.35, y - R * 0.35, R * 0.1, x, y, R);
    g.addColorStop(0, '#F2F2EE'); g.addColorStop(0.7, '#B9B9B4'); g.addColorStop(1, '#7E7E7A');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
    if (R > 12) { c.fillStyle = 'rgba(90,90,96,0.35)'; for (const [dx, dy, r] of [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.38, 0.12], [0.35, -0.35, 0.1]]) { c.beginPath(); c.arc(x + dx * R, y + dy * R, r * R, 0, 7); c.fill(); } }
    c.restore();
  }
  function earth(c, x, y, R, t, a = 1) {
    K.glow(c, x, y, R * 2.4 + 14, '#5DB4FF', 0.3 * a);
    drawPlanet(c, { cx: x, cy: y, R, tex: day, lon: 0.9 + t * 0.05, lat: 0.25, light: [-0.6, 0.45, 0.65], ambient: 0.06, gain: 1.1, air: '#5DB4FF', airSize: 0.03, alpha: a });
  }
  function ball(c, x, y, R, [hi, lo], name, a, bands) {
    if (a <= 0) return;
    c.save(); c.globalAlpha *= a;
    const g = c.createRadialGradient(x - R * 0.4, y - R * 0.4, R * 0.05, x, y, R);
    g.addColorStop(0, hi); g.addColorStop(1, lo);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
    if (bands && R > 30) { c.save(); c.clip(); c.fillStyle = rgba(lo, 0.35); for (let i = -4; i <= 4; i++) c.fillRect(x - R, y + i * R * 0.22 - R * 0.05, R * 2, R * (0.05 + 0.04 * Math.abs(Math.sin(i * 1.7)))); c.restore(); }
    c.restore();
  }

  // the thirty Earths and the seven planets, stacked up the gap from Earth
  const earthsT = (i) => b.thirty.start + 0.15 + 1.5 * (i / 30) ** 0.85;
  const planetT = (i) => b[PLANETS[i][0].toLowerCase()].start;
  let acc = 0;
  const stackY = PLANETS.map(([, d]) => { const y = gapBot - (acc + d / 2) * s; acc += d; return y; });
  const spare = DIST - RE - RM - acc;

  let later = [];
  const label = (_c, ...a) => later.push((c) => text(c, ...a));

  function draw(c, t) {
    later = [];
    const r = real(t), [sx, sy] = K.shake(t, stampT, 16);
    c.translate(sx, sy);
    c.fillStyle = '#04050C'; c.fillRect(-40, -40, W + 80, H + 80);
    // stars always drift and the camera breathes, so no frame is ever a still
    const sd = (t * 14) % H;
    c.save(); c.globalAlpha = r; c.drawImage(stars, 0, sd - H); c.drawImage(stars, 0, sd); c.restore();
    const z = 1 + 0.025 * r * Math.sin(t * 0.42), pan = 10 * r * Math.sin(t * 0.31);
    c.translate(W / 2 + pan, H * 0.48); c.scale(z, z); c.translate(-W / 2, -H * 0.48);
    page(c, 1 - r);

    // Earth and Moon: from the textbook positions to the true ones
    const eR = lerp(170, RE * s, ease.inOut(r)), eX = lerp(420, ex, r), eY = lerp(1000, EY, ease.inOut(r));
    const m = moonStep(t) * (t < back ? 1 : r), mR = lerp(48, RM * s, ease.inOut(clamp(r * 1.4))), mX = lerp(760, ex, r), mY = lerp(930, lerp(EY - 200, moonY, m), r);
    if (r < 1) { // book labels
      label(c, 'Earth', eX, eY + eR + 64, { font: 'B700', size: 44, fill: '#3B342A', alpha: 1 - r });
      label(c, 'Moon', mX, mY + mR + 58, { font: 'B700', size: 40, fill: '#3B342A', alpha: 1 - r });
    }

    // thirty Earths, dropping into the gap one after another
    const ev = 1 - smooth(b.planets.start - 0.1, b.planets.start + 0.4, t);
    for (let i = 0; i < 30 && ev > 0 && t < back; i++) {
      const k = ease.outBack(inv(earthsT(i), earthsT(i) + 0.18, t));
      if (k <= 0) continue;
      const y = gapBot - (i + 0.5) * 2 * RE * s;
      c.save(); c.globalAlpha = ev * clamp(k);
      const g = c.createRadialGradient(ex - 5, y - 5, 1, ex, y, RE * s); g.addColorStop(0, '#9FD2FF'); g.addColorStop(0.6, '#2F7BD0'); g.addColorStop(1, '#163E80');
      c.fillStyle = g; c.beginPath(); c.arc(ex, y, RE * s * k, 0, 7); c.fill();
      c.restore();
    }
    if (ev > 0 && t > earthsT(0) && t < back) {
      const n = Math.min(30, Math.floor(30 * clamp(inv(earthsT(0), earthsT(29) + 0.1, t)) ** 1) + (t > earthsT(29) ? 1 : 0));
      label(c, `${Math.min(30, n)} EARTHS`, 880, EY - 560, { size: 76, fill: C.yellow, alpha: ev, stroke: 14 });
    }

    // every other planet, in order, each landing on the one below
    for (let i = 0; i < PLANETS.length && t < back + 0.4; i++) {
      const [name, d, col] = PLANETS[i], t0 = planetT(i), k = inv(t0 - 0.12, t0 + 0.22, t);
      if (k <= 0) continue;
      // dimmed while the light and Apollo cross the gap, so they own the frame
      const y = lerp(-d * s, stackY[i], ease.outBounce(k)), a = (1 - smooth(back - 0.1, back + 0.3, t)) * (1 - 0.65 * smooth(pulse0 - 0.5, pulse0, t));
      if (name === 'SATURN') { // the rings are left out of the sum, drawn faint so nobody misses them
        c.save(); c.globalAlpha = 0.25 * a; c.strokeStyle = '#E8D6A8'; c.lineWidth = 6; c.beginPath(); c.ellipse(ex, y, d * s * 1.1, d * s * 0.16, -0.08, 0, 7); c.stroke(); c.restore();
      }
      ball(c, ex, y, (d / 2) * s, col, name, a, i >= 3 && i <= 4);
      // the three small ones would collide: Mercury and Mars on the left, the rest on the right
      const la = smooth(t0 + 0.1, t0 + 0.3, t) * a, left = i === 0 || i === 2, small = d < 20000;
      label(c, name, ex + (left ? -1 : 1) * Math.max(44, (d / 2) * s + 30), y + (small ? 12 : 14), { font: 'B800', size: small ? 36 : 44, align: left ? 'right' : 'left', alpha: la, stroke: 10, track: 1 });
    }

    moon(c, mX, mY, mR);
    earth(c, eX, eY, eR, t);
    const ml = smooth(b.here.end - 0.2, b.here.end + 0.2, t) * (t < back ? 1 : 1 - smooth(back, back + 0.3, t));
    label(c, 'THE MOON', ex + 30, moonY + 12, { font: 'B800', size: 40, align: 'left', alpha: ml, stroke: 10, track: 1 });
    label(c, 'EARTH', ex + 34, EY + 13, { font: 'B800', size: 40, align: 'left', alpha: ml * (1 - smooth(b.mercury.start - 0.2, b.mercury.start, t)), stroke: 10, track: 1 });

    // the room left over, between Neptune and the Moon
    const rv = smooth(b.room.start + 0.9, b.room.start + 1.2, t) * (1 - smooth(b.light.start + 0.3, b.light.start + 0.7, t));
    if (rv > 0) {
      const y0 = gapTop, y1 = gapTop + spare * s;
      c.save(); c.globalAlpha = rv; c.strokeStyle = C.yellow; c.lineWidth = 5;
      c.beginPath(); c.moveTo(ex - 120, y0); c.lineTo(ex - 120, y1); c.stroke();
      for (const y of [y0, y1]) { c.beginPath(); c.moveTo(ex - 140, y); c.lineTo(ex - 100, y); c.stroke(); }
      c.restore();
      label(c, `${num(Math.round(spare / 100) * 100)} km`, ex - 150, (y0 + y1) / 2 + 2, { size: 52, fill: C.yellow, align: 'right', alpha: rv, stroke: 10 });
      label(c, 'TO SPARE', ex - 150, (y0 + y1) / 2 + 40, { font: 'B700', size: 32, align: 'right', alpha: rv, stroke: 8 });
    }

    // a pulse of light leaves Earth and reaches the Moon in 1.35 real seconds
    const p = inv(pulse0, pulse0 + LIGHT, t);
    if (p > 0 && t < b.apollo.start + 0.6) {
      const y = lerp(gapBot, gapTop, p), fade = 1 - smooth(b.apollo.start, b.apollo.start + 0.5, t);
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(0, y, 0, Math.min(gapBot, y + 260)); g.addColorStop(0, `rgba(255,246,200,${0.9 * fade})`); g.addColorStop(1, 'rgba(255,246,200,0)');
      c.fillStyle = g; c.fillRect(ex - 3, y, 6, Math.min(gapBot, y + 260) - y);
      c.restore();
      K.glow(c, ex, y, 46, '#FFF2B8', 0.9 * fade * (p < 1 ? 1 : 0.4));
      if (p >= 1) K.glow(c, ex, moonY, 80 * (1 - inv(pulse0 + LIGHT, pulse0 + LIGHT + 0.6, t)) + 10, '#FFF2B8', 0.6 * fade);
    }

    // Apollo: a tiny craft on its curved path, three days long
    const ap = inv(b.apollo.start + 0.1, b.apollo.end + 0.3, t);
    if (ap > 0 && t < back + 0.2) {
      const q = ease.inOut(ap), x = ex + Math.sin(q * Math.PI) * 170, y = lerp(gapBot - 6, gapTop + 6, q), a = 1 - smooth(back - 0.1, back + 0.2, t);
      c.save(); c.globalAlpha = a * 0.6; c.strokeStyle = '#BFD2FF'; c.lineWidth = 3; c.setLineDash([10, 12]); c.beginPath();
      for (let i = 0; i <= 40; i++) { const u = (i / 40) * q; const px = ex + Math.sin(u * Math.PI) * 170, py = lerp(gapBot - 6, gapTop + 6, u); i ? c.lineTo(px, py) : c.moveTo(px, py); }
      c.stroke(); c.restore();
      c.save(); c.globalAlpha = a; c.translate(x, y); c.fillStyle = '#F4F6FF'; c.beginPath(); c.moveTo(0, -12); c.lineTo(9, 6); c.lineTo(-9, 6); c.closePath(); c.fill(); c.restore();
      K.glow(c, x, y, 30, '#BFD2FF', 0.5 * a);
    }

    // the stamp
    const st = inv(stampT - 0.06, stampT + 0.12, t) * (1 - smooth(b.real.start, b.real.start + 0.4, t) + smooth(back + 0.6, T, t) * 0);
    if (st > 0) {
      const z = 1 + 1.8 * (1 - ease.outExpo(clamp(st))), a = clamp(st * 3) * (1 - smooth(b.real.start, b.real.start + 0.4, t));
      c.save(); c.globalAlpha = a * 0.92; c.translate(610, 1000); c.rotate(-0.21); c.scale(z, z);
      c.strokeStyle = '#D4262A'; c.lineWidth = 16; c.beginPath(); c.roundRect(-250, -100, 500, 200, 26); c.stroke();
      c.lineWidth = 5; c.beginPath(); c.roundRect(-226, -76, 452, 152, 16); c.stroke();
      text(c, 'LIE', 0, 56, { font: 'A900', size: 170, fill: '#D4262A', track: 10 });
      c.restore();
    }

    K.drawTape(c, { y0: gapBot, scale: s / 1000, alpha: r * (1 - smooth(b.apollo.end, back, t)) });
  }

  function overlay(c, t) {
    later.forEach((f) => f(c));
    // the reading that matters on each beat, at the top of the frame
    const top = (str, sub, a, col = C.yellow) => {
      if (a <= 0) return;
      text(c, str, 594, 190, { font: 'A900', size: 96, fill: col, alpha: a, stroke: 18, track: -2 });
      if (sub) text(c, sub, 594, 250, { font: 'B700', size: 38, fill: '#D6DBEC', alpha: a, stroke: 9, track: 1 });
    };
    const w = (a, z, b0, b1 = 0.3) => smooth(a, a + z, t) * (1 - smooth(b0, b0 + b1, t));
    top('405,500 km', 'THE MOON AT ITS FARTHEST', w(b.here.start, 0.3, b.planets.start + 0.2));
    top(`${Math.min(LIGHT, Math.max(0, t - pulse0)).toFixed(2)} s`, 'LIGHT, EARTH TO MOON', w(b.light.start + 0.6, 0.3, b.apollo.start + 0.2), '#FFF2B8');
    const days = clamp(inv(b.apollo.start + 0.1, b.apollo.end + 0.3, t)) * 3;
    top(`${days.toFixed(1)} DAYS`, 'APOLLO 11', w(b.apollo.start + 0.1, 0.3, back - 0.1));
    const note = w(b.mercury.start, 0.4, b.light.start);
    if (note > 0) text(c, "SATURN'S RINGS NOT COUNTED", 594, 1366, { font: 'B600', size: 30, fill: '#AEB6CC', alpha: note * 0.9, stroke: 7, track: 1 });
  }

  // ---- sound ----
  const cues = [
    { t: stampT, type: 'stamp', gain: 1 }, { t: stampT + 0.02, type: 'impact', size: 0.6, gain: 0.5 },
    { t: b.real.start + 0.2, type: 'whoosh', d: 1.4, peak: 0.6, gain: 0.7 }, { t: b.way.start - 0.1, type: 'whoosh', d: 1.1, peak: 0.6, lo: 260, hi: 5200, gain: 0.6 },
    { t: b.here.start - 0.3, type: 'riser', d: 0.45, note: 52, gain: 0.4 }, { t: b.here.end - 0.15, type: 'impact', size: 0.8, gain: 0.7 }, { t: b.here.end - 0.1, type: 'chime', note: 76, chord: [0, 7, 12], gain: 0.55 },
    ...Array.from({ length: 30 }, (_, i) => ({ t: earthsT(i), type: 'tick', pitch: 0.75 + i * 0.02, gain: 0.45 })), { t: earthsT(29) + 0.2, type: 'chime', note: 81, chord: [0, 4, 7], gain: 0.5 },
    ...PLANETS.map(([, d], i) => (d > 40000 ? { t: planetT(i) + 0.15, type: 'impact', size: 0.4 + d / 140000, gain: 0.55 } : { t: planetT(i) + 0.15, type: 'pop', pitch: 1.4 - d / 20000, gain: 0.5 })),
    { t: b.room.start + 0.9, type: 'tick', gain: 0.7 }, { t: pulse0 - 0.02, type: 'zap', gain: 0.8 }, { t: pulse0 + LIGHT, type: 'chime', note: 86, chord: [0, 7], gain: 0.6 },
    { t: b.apollo.start, type: 'riser', d: 1.6, note: 45, gain: 0.45 }, { t: b.apollo.end + 0.25, type: 'sonar', note: 81, gain: 0.5 }, { t: back, type: 'whoosh', d: T - back, peak: 0.9, up: false, gain: 0.9 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.2, drums: 0 }, { t: b.real.start, pad: 0.9, bass: 0, arp: 0.5, drums: 0 }, { t: b.here.end - 0.15, pad: 1, bass: 0.8, arp: 0.8, drums: 0.6 },
    { t: b.planets.start, pad: 1, bass: 1, arp: 1, drums: 0.9 }, { t: b.room.end, pad: 0.9, bass: 0, arp: 0.3, drums: 0 }, { t: pulse0 - 0.3, pad: 0.5, bass: 0, arp: 0, drums: 0 },
    { t: b.apollo.start, pad: 0.9, bass: 0.6, arp: 0.6, drums: 0.4 }, { t: back, pad: 0.7, bass: 0, arp: 0.3, drums: 0 },
  ];
  return { draw, overlay, cues, sections, captions: { y: 1500, x: 575, size: 92, max: 830 }, shutter: (t) => (Math.abs(moonStep(t + 0.01) - moonStep(t - 0.01)) > 0.012 ? 6 : 1) };
}

// One second of light, around the Earth.
// Speed of light 299,792.458 km/s (exact, SI definition, NIST). Earth equatorial circumference 40,075.017 km (NASA Earth fact sheet: radius 6,378.137 km).
//   One lap = 40,075.017 / 299,792.458 = 0.13367 s, so 1 s = 7.48 laps. Shown slowed 10x: a lap takes 1.3367 s on screen.
// Airliner at 900 km/h: 40,075 / 900 = 44.5 h per lap.
// Sun: 1 AU = 149,597,870.7 km (IAU), light takes 499.0 s = 8 min 19 s = 3,733 laps. The Sun-Earth picture is not to scale.
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';
import { drawPlanet, textureFrom } from '../../engine/lib/globe.mjs';

const { W, H, C, clamp, lerp, inv, smooth, kf, text, num } = K;
const LAP = 40075.017 / 299792.458 * 10; // seconds on screen per lap (slowed 10x)
const SUN_S = 149597870.7 / 299792.458, LAPS_SUN = SUN_S / (40075.017 / 299792.458);
const TILT = 0.3;

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const day = await textureFrom(K.earthImage('earth-blue-marble.jpg')), night = await textureFrom(K.earthImage('earth-night.jpg'));
  const stars = K.makeStars(77, 1100);
  const end1 = 10.02, loop0 = b.loop.start - 0.2;
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.4) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));
  // 0: the Earth centred, 1: the Sun-Earth layout
  const q = (t) => smooth(b.sun.start - 0.3, b.sun.start + 1.1, t) * (1 - smooth(b.many.start - 0.3, b.many.start + 0.8, t));
  const lapsAt = (t) => (t < end1 ? t / LAP : t >= loop0 ? (t - loop0) / LAP : 7.5);

  function ringHalf(c, cx, cy, rx, front, a, w = 5, col = '#BFF3FF') {
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col; c.globalAlpha = a; c.lineWidth = w; c.beginPath();
    c.ellipse(cx, cy, rx, rx * TILT, 0, front ? 0 : Math.PI, front ? Math.PI : 2 * Math.PI); c.stroke(); c.restore();
  }
  function comet(c, cx, cy, rx, th, front, a, len = 1.7) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) {
      const ang = th - (i / 90) * len, sn = Math.sin(ang);
      if ((sn > 0) !== front) continue;
      const k = 1 - i / 90, x = cx + Math.cos(ang) * rx, y = cy + sn * rx * TILT;
      c.fillStyle = `rgba(${150 + 100 * k},${230 + 25 * k},255,${a * k * k * 0.9})`; c.beginPath(); c.arc(x, y, 3 + 9 * k * k, 0, 7); c.fill();
    }
    const sn = Math.sin(th);
    if ((sn > 0) === front) { const x = cx + Math.cos(th) * rx, y = cy + sn * rx * TILT; K.glow(c, x, y, 70, '#9FEFFF', 0.9 * a); K.glow(c, x, y, 24, '#FFFFFF', a); }
    c.restore();
  }

  function draw(c, t) {
    const Q = q(t);
    c.fillStyle = '#03050D'; c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = 0.9; c.drawImage(stars, -((t * 5) % 40), ((t * 3) % 30) - 20); c.restore();
    // the camera creeps in on the Earth in every hold
    const zoom = 1 + 0.03 * Math.sin(t * 0.25) + (t > b.jet.start && t < b.sun.start - 0.2 ? 0.16 * inv(b.jet.start, b.sun.start, t) : 0);
    const R = Math.exp(lerp(Math.log(300 * zoom), Math.log(17), Q)), cx = lerp(540, 940, Q), cy = lerp(800, 800, Q) + (1 - Q) * 0;
    const rx = R * 1.24;

    // the Sun, far to the left
    if (Q > 0.01) {
      const sx = 20, g = c.createRadialGradient(sx, 800, 0, sx, 800, 520); g.addColorStop(0, `rgba(255,236,190,${Q})`); g.addColorStop(0.3, `rgba(255,160,60,${0.7 * Q})`); g.addColorStop(1, 'rgba(255,100,20,0)');
      c.fillStyle = g; c.fillRect(-40, 300, 700, 1000);
      c.save(); c.globalAlpha = Q; c.fillStyle = '#FFF3D2'; c.beginPath(); c.arc(sx, 800, 190 + Math.sin(t * 3) * 3, 0, 7); c.fill(); c.restore();
    }
    // the ring and light behind the planet
    const ringA = (1 - Q);
    const lightOn = (t < end1 + 0.5 ? 1 - smooth(end1, end1 + 0.5, t) : 0) + on(t, loop0 - 0.3, 0.3) * 1;
    const spin = t > b.many.start && t < b.many.end;
    const th = t < b.many.start ? 2.3 + (t / LAP) * 2 * Math.PI : 2.3 + ((t - loop0) / LAP) * 2 * Math.PI;
    ringHalf(c, cx, cy, rx, false, 0.22 * ringA);
    if (spin) ringHalf(c, cx, cy, rx, false, 0.8 * ringA * on(t, b.many.start, 0.3) * (0.75 + 0.25 * Math.sin(t * 60)), 8, '#9FEFFF');
    if (lightOn > 0.01 && !spin) comet(c, cx, cy, rx, th, false, Math.min(1, lightOn) * ringA);
    K.glow(c, cx, cy, R * 1.9, '#4C8DFF', 0.14 * (1 - Q * 0.7));
    drawPlanet(c, { cx, cy, R, tex: day, night, lon: 0.5 + t * 0.12, lat: 0.3, light: [lerp(0.7, -1, Q), 0.35, lerp(0.55, 0.3, Q)], ambient: 0.05, gain: 1.15, air: '#5DB4FF', airSize: 0.03 });
    ringHalf(c, cx, cy, rx, true, 0.22 * ringA);
    if (spin) ringHalf(c, cx, cy, rx, true, 0.8 * ringA * on(t, b.many.start, 0.3) * (0.75 + 0.25 * Math.sin(t * 60 + 2)), 8, '#9FEFFF');
    if (lightOn > 0.01 && !spin) comet(c, cx, cy, rx, th, true, Math.min(1, lightOn) * ringA);

    // the airliner, standing still on the ring in front of the Earth
    const ja = between(t, b.jet.start - 0.2, 0.4, b.sun.start - 0.6, 0.5);
    if (ja > 0) { const jx = cx + Math.cos(Math.PI / 2 + 0.002 * (t - b.jet.start)) * rx, jy = cy + rx * TILT; c.save(); c.globalAlpha = ja; K.glow(c, jx, jy, 60, '#FFFFFF', 0.25); S.airliner(c, jx, jy - 8, 190 * zoom, '#FFFFFF'); c.restore(); }

    // the light from the Sun, crossing the gap in 8 minutes 19 seconds (shown faster)
    if (Q > 0.5) {
      const p = inv(b.sun.start + 0.4, b.sun.end - 0.1, t), x0 = 230, x1 = cx - R - 6, x = lerp(x0, x1, p), a = (Q - 0.5) * 2 * smooth(0, 0.05, p);
      c.save(); c.globalCompositeOperation = 'lighter';
      const g = c.createLinearGradient(x - 380, 0, x, 0); g.addColorStop(0, 'rgba(255,200,120,0)'); g.addColorStop(1, `rgba(255,236,190,${0.9 * a})`);
      c.fillStyle = g; c.fillRect(Math.max(x0, x - 380), 794, x - Math.max(x0, x - 380), 12);
      c.restore(); K.glow(c, x, 800, 80, '#FFE9B8', a); K.glow(c, x, 800, 26, '#FFFFFF', a);
    }
    // a burst each time the lap count jumps in "many"
    if (spin) K.glow(c, cx, cy, R * 1.5, '#9FEFFF', 0.12 + 0.06 * Math.sin(t * 50));
  }

  function overlay(c, t) {
    const Q = q(t);
    // laps readout
    const lapA = (on(t, 0.15, 0.2) * (1 - smooth(b.jet.start - 0.3, b.jet.start, t))) + on(t, loop0, 0.3) * 0.0;
    const showLaps = lapA > 0 ? lapA : on(t, loop0, 0.3);
    if (showLaps > 0) {
      text(c, 'LAPS', 594, 1190, { font: 'A800', size: 40, alpha: 0.9 * showLaps, stroke: 10, track: 4 });
      text(c, lapsAt(t).toFixed(1), 594, 1316, { font: 'A900', size: 132, fill: C.yellow, alpha: showLaps, stroke: 22, track: -2 });
    }
    const sl = between(t, 0.25, 0.3, end1 + 0.3) + on(t, loop0, 0.3);
    if (sl > 0) text(c, 'SLOWED DOWN 10×', 594, 210, { font: 'B800', size: 56, fill: '#BFF3FF', alpha: Math.min(1, sl), stroke: 12, track: 3 });
    const one = between(t, end1 - 0.15, 0.2, b.jet.start - 0.2, 0.3);
    if (one > 0) text(c, '= 1 SECOND', 594, 1390, { font: 'A900', size: 70, fill: '#FFFFFF', alpha: one, stroke: 16, track: 1 });
    // the jet
    const ja = between(t, b.jet.start + 0.1, 0.4, b.sun.start - 0.6, 0.5);
    if (ja > 0) {
      text(c, 'AIRLINER  900 KM/H', 594, 1180, { font: 'B800', size: 52, alpha: ja, stroke: 12, track: 2 });
      text(c, '44 HOURS PER LAP', 594, 1300, { font: 'A900', size: 90, fill: C.yellow, alpha: ja, stroke: 20, track: -1 });
    }
    // the Sun
    const sa = between(t, b.sun.start + 0.2, 0.4, b.many.start - 0.2, 0.3);
    if (sa > 0) {
      const s = clamp((t - b.sun.start - 0.4) / (b.sun.end - b.sun.start - 0.5)) * 499, mm = Math.floor(s / 60), ss = Math.floor(s % 60);
      text(c, 'SUN', 130, 1000, { font: 'B800', size: 44, fill: '#FFE3A8', alpha: sa, stroke: 10, track: 2 });
      text(c, 'EARTH', 930, 1000, { font: 'B800', size: 44, alpha: sa, stroke: 10, track: 2 });
      text(c, `${mm}:${String(ss).padStart(2, '0')}`, 594, 1290, { font: 'A900', size: 150, fill: C.yellow, alpha: sa, stroke: 24 });
      text(c, 'NOT TO SCALE', 594, 1370, { font: 'B700', size: 36, fill: '#C9CFDC', alpha: sa, stroke: 8, track: 3 });
    }
    // laps in the 8 minutes
    const ma = between(t, b.many.start + 0.1, 0.3, T - 0.1, 0.01) * (1 - smooth(loop0 - 0.2, loop0 + 0.1, t));
    if (ma > 0) {
      const n = Math.round(LAPS_SUN * ease(clamp((t - b.many.start - 0.1) / 1.7)));
      text(c, 'LAPS IN 8 MIN 19 S', 594, 1190, { font: 'B800', size: 46, alpha: ma, stroke: 11, track: 2 });
      text(c, num(n), 594, 1330, { font: 'A900', size: 150, fill: C.yellow, alpha: ma, stroke: 24, track: -2 });
    }
  }
  const ease = K.ease.out;

  const cues = [
    { t: 0, type: 'whoosh', d: 2.2, peak: 0.5, up: true, lo: 200, hi: 3000, gain: 0.6 }, { t: 0, type: 'drone', d: 8, note: 40, gain: 0.7 },
    { t: b.slow.start, type: 'pop', pitch: 0.9, gain: 0.5 }, { t: b.around.start, type: 'riser', d: 2.4, note: 52, gain: 0.5 },
    { t: end1, type: 'stamp', gain: 0.8 }, { t: b.jet.start + 0.1, type: 'tick', gain: 0.6 }, { t: b.jet.start + 0.9, type: 'tick', gain: 0.5 },
    { t: b.sun.start - 0.2, type: 'whoosh', d: 1.6, peak: 0.5, up: false, lo: 150, hi: 2200, gain: 0.7 }, { t: b.sun.start + 0.4, type: 'riser', d: 2, note: 45, gain: 0.7 },
    { t: b.many.start, type: 'impact', size: 1.2, gain: 0.9 }, { t: b.many.start + 0.05, type: 'zap', gain: 0.6 }, { t: b.loop.start, type: 'chime', note: 69, chord: [0, 7, 12], gain: 0.5 },
  ];
  const sections = [
    { t: 0, pad: 0.7, bass: 0.6, arp: 0.5, drums: 0.5 }, { t: b.jet.start, pad: 0.8, bass: 0.4, arp: 0.2, drums: 0 }, { t: b.sun.start, pad: 1, bass: 0.7, arp: 0.6, drums: 0.4 },
    { t: b.many.start, pad: 1.1, bass: 1, arp: 0.8, drums: 0.8 }, { t: b.loop.start, pad: 0.8, bass: 0.3, arp: 0.3, drums: 0 },
  ];
  return { draw, overlay, cues, sections, captions: { y: 1476, x: 575, size: 92, max: 830 }, shutter: () => 1 };
}

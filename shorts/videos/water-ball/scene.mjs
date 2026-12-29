// The sharp 2D layer over the Blender frames: the tape, the readings, the labels and the sound cues.
// Where each ball is on screen comes from build/screen.json, written by `engine/blender.py <dir> prepare`.
// Figures: USGS Water Science School (all water 1,385 km / 860 mi; liquid fresh water 272.8 km / 169.5 mi;
// lakes and rivers 56.2 km / 34.9 mi; oceans ~96.5 %), NASA Earth fact sheet (mean radius 6,371 km).
import * as K from '../../engine/lib/core.mjs';

const { C, clamp, lerp, inv, smooth, text } = K;
const SIZE = { earth: 12742, all: 1385, fresh: 272.8, lakes: 56.2 };

export default async function ({ timing, beat, screen }) {
  const b = beat, T = timing.duration, fps = screen.fps, F = screen.frames;
  const at = (t) => F[clamp(Math.round(t * fps), 0, F.length - 1)];
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.35) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));

  // what the tape measures, and from when
  const measure = [
    [0, 'earth'], [b.squeeze.end - 0.3, 'all'], [b.nine.start + 0.6, 'earth'], [b.salt.start + 0.8, 'all'],
    [b.freshsize.start - 0.2, 'fresh'], [b.lakesize.start - 0.2, 'lakes'], [b.blue.start + 0.6, 'earth'],
  ];
  const tapeOf = (t, key) => { const [, y, r] = at(t)[key]; return { y0: y + r, scale: (2 * r) / SIZE[key] }; };
  function tape(t) {
    let i = 0;
    while (i + 1 < measure.length && t >= measure[i + 1][0]) i++;
    const cur = tapeOf(t, measure[i][1]);
    if (i === 0) return cur;
    const prev = tapeOf(t, measure[i - 1][1]), k = K.ease.inOut(inv(measure[i][0], measure[i][0] + 0.7, t));
    return { y0: lerp(prev.y0, cur.y0, k), scale: Math.exp(lerp(Math.log(prev.scale), Math.log(cur.scale), k)) };
  }

  function flag(c, t, key, main, sub, a) {
    if (a <= 0) return;
    const [x, y, r] = at(t)[key];
    K.drawFlag(c, y - r, main, sub, { alpha: a, to: x, dy: -86 });
  }
  function tag(c, t, key, name, a) {
    const [x, y, r] = at(t)[key];
    if (a <= 0 || r < 14 || r > 520 || y - r < 120 || x < 80 || x > 1000) return;
    text(c, name, x, y - r - 22, { font: 'B700', size: 34, fill: '#DCEBFF', alpha: a * 0.95, stroke: 8, track: 2 });
  }
  function bracket(c, x0, x1, y, label, value, a, up = true) {
    if (a <= 0) return;
    const k = K.ease.out(clamp(a * 1.4)), xm = (x0 + x1) / 2, h = (x1 - x0) / 2 * k;
    c.save(); c.globalAlpha = a; c.strokeStyle = C.yellow; c.lineWidth = 4;
    c.beginPath(); c.moveTo(xm - h, y + (up ? 14 : -14)); c.lineTo(xm - h, y); c.lineTo(xm + h, y); c.lineTo(xm + h, y + (up ? 14 : -14)); c.stroke(); c.restore();
    const ty = up ? y - 16 : y + 44;
    text(c, `${label}  ${value}`, xm, ty, { font: 'B800', size: 40, fill: C.yellow, alpha: a, stroke: 10, track: 1 });
  }

  function overlay(c, t) {
    const s = at(t);
    // names on the balls, while they are the story
    tag(c, t, 'all', 'ALL THE WATER', between(t, b.size.start + 1.2, 0.4, b.nine.start) + between(t, b.salt.start + 1.2, 0.4, b.freshsize.start));
    tag(c, t, 'fresh', 'FRESH WATER', between(t, b.fresh.start + 1.6, 0.4, b.lakesize.start));
    tag(c, t, 'lakes', 'LAKES & RIVERS', between(t, b.lakes.start + 1.2, 0.4, b.lakesize.start - 0.1));

    flag(c, t, 'all', '1,385 km', '860 MILES ACROSS', between(t, b.size.start, 0.3, b.nine.start - 0.1));
    flag(c, t, 'fresh', '273 km', '170 MILES ACROSS', between(t, b.freshsize.start, 0.3, b.lakes.start - 0.1));
    flag(c, t, 'lakes', '56 km', '35 MILES ACROSS', between(t, b.lakesize.start, 0.3, b.blue.start + 0.3));

    // nine in a row against the planet's width
    const nine = between(t, b.nine.start + 2.0, 0.5, b.salt.start - 0.1);
    if (nine > 0) {
      const r0 = s.row[0], r8 = s.row[8], [ex, ey, er] = s.earth;
      bracket(c, r0[0] - r0[2], r8[0] + r8[2], r0[1] - r0[2] - 16, '9 BALLS', '12,465 km', nine);
      bracket(c, ex - er, ex + er, ey + er + 22, 'EARTH', '12,742 km', nine, false);
    }
    const salt = between(t, b.salt.start + 0.5, 0.3, b.fresh.start + 0.4);
    if (salt > 0) {
      text(c, '96.5%', 594, 214, { font: 'A900', size: 120, fill: C.yellow, alpha: salt, stroke: 20, track: -2 });
      text(c, 'SALT WATER, IN THE OCEANS', 594, 276, { font: 'B700', size: 40, fill: '#D6DBEC', alpha: salt, stroke: 9, track: 1 });
    }
    const tp = tape(t);
    K.drawTape(c, { y0: tp.y0, scale: tp.scale, unit: 'km', alpha: on(t, 0.1, 0.5) });
  }

  // ---- sound ----
  const rowT = (i) => b.nine.start + 0.9 + i * 0.17;
  const cues = [
    { t: b.every.start - 0.2, type: 'drone', d: 5.5, note: 38, gain: 0.6 },
    { t: b.every.start + 0.2, type: 'bubbles', d: 2.6, n: 30, gain: 0.5 },
    { t: b.squeeze.start - 0.2, type: 'riser', d: 2.0, note: 50, gain: 0.55 },
    { t: b.squeeze.end + 0.15, type: 'splash', gain: 0.6 }, { t: b.squeeze.end + 0.2, type: 'impact', size: 1.2, gain: 0.85 },
    { t: b.size.start + 0.05, type: 'chime', note: 74, chord: [0, 7, 12], gain: 0.5 },
    { t: b.nine.start - 0.1, type: 'whoosh', d: 1.3, peak: 0.6, up: false, gain: 0.6 },
    ...Array.from({ length: 9 }, (_, i) => ({ t: rowT(i) + 0.05, type: 'pop', pitch: 0.9 + i * 0.05, gain: 0.5 })),
    { t: b.nine.start + 2.1, type: 'tick', gain: 0.6 },
    { t: b.salt.start, type: 'whoosh', d: 1.4, peak: 0.6, gain: 0.6 },
    { t: b.fresh.start + 0.4, type: 'bubbles', d: 1.8, n: 18, gain: 0.45 },
    { t: b.freshsize.start + 0.05, type: 'chime', note: 79, chord: [0, 7], gain: 0.5 },
    { t: b.lakes.start + 0.3, type: 'pop', pitch: 1.5, gain: 0.55 },
    { t: b.lakesize.start + 0.05, type: 'chime', note: 86, chord: [0, 5], gain: 0.5 },
    { t: b.blue.start - 0.3, type: 'whoosh', d: 2.2, peak: 0.85, up: false, gain: 0.85 },
    { t: b.blue.start + 1.9, type: 'impact', size: 0.7, gain: 0.55 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.3, drums: 0 }, { t: b.every.start, pad: 0.8, bass: 0.4, arp: 0.5, drums: 0 },
    { t: b.squeeze.end + 0.2, pad: 1, bass: 0.9, arp: 0.8, drums: 0.6 }, { t: b.salt.start, pad: 0.9, bass: 0.5, arp: 0.5, drums: 0.3 },
    { t: b.fresh.start, pad: 0.9, bass: 0.7, arp: 0.7, drums: 0.5 }, { t: b.lakes.start, pad: 0.8, bass: 0.3, arp: 0.4, drums: 0 },
    { t: b.blue.start, pad: 0.7, bass: 0, arp: 0.2, drums: 0 },
  ];
  return { overlay, cues, sections, captions: { y: 1500, x: 575, size: 92, max: 830 }, vignette: 0.3, grain: 0.04 };
}

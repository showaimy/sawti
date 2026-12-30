// A blue whale's heart against a human heart, then their pulse. Drawn at one true scale (1 unit = 1 cm) except where labelled.
// Whale heart 180 kg: Royal Ontario Museum, the first preserved blue whale heart (2015); Smithsonian Magazine "400-pound blue whale heart"; Africa Check.
// Human heart about 300 g (AHA / NHLBI: roughly the size of a fist, 250-350 g). 180 / 0.3 = 600 times heavier.
// Drawn heart: same shape, volume x600 -> length x 600^(1/3) = 8.43; human heart about 12 cm long, so the whale's is about 100 cm. This is a scaling of the weight, not a measured length.
// Diving pulse: Goldbogen et al., PNAS 2019 (one tagged blue whale): 4-8 beats a minute on dives, as low as 2; resting about 15 expected. 2 a minute = one beat every 30 s.
// Human resting pulse 60-100 a minute (AHA); 70 a minute x 30 s = 35 beats.
// Whale outline is a simplified silhouette, about 25 m long (blue whales reach about 30 m, NOAA). Its heart sits behind the flippers, behind the head.
import * as K from '../../engine/lib/core.mjs';
import { Path2D } from '@napi-rs/canvas';

const { W, H, C, clamp, lerp, inv, smooth, kf, kfLog, text, rgba } = K;
const HEART_CM = 100, HUMAN_CM = 12, WX = -520, WY = 30; // heart centre in whale space (cm)

// unit heart: x in [-0.5, 0.5], y up is negative, apex at +0.5
function heartPaths() {
  const body = new Path2D();
  body.moveTo(0.02, 0.5);
  body.bezierCurveTo(-0.2, 0.34, -0.42, 0.06, -0.38, -0.12);
  body.bezierCurveTo(-0.36, -0.26, -0.22, -0.3, -0.12, -0.24);
  body.bezierCurveTo(-0.02, -0.3, 0.1, -0.32, 0.22, -0.26);
  body.bezierCurveTo(0.44, -0.2, 0.46, 0.04, 0.34, 0.2);
  body.bezierCurveTo(0.24, 0.34, 0.12, 0.44, 0.02, 0.5);
  body.closePath();
  const aorta = new Path2D(); aorta.moveTo(0.04, -0.2); aorta.bezierCurveTo(0.02, -0.5, 0.2, -0.56, 0.3, -0.42); aorta.lineTo(0.31, -0.2);
  const pulm = new Path2D(); pulm.moveTo(-0.1, -0.22); aorta.moveTo(0.04, -0.2); pulm.bezierCurveTo(-0.12, -0.38, -0.24, -0.5, -0.36, -0.46);
  const vena = new Path2D(); vena.moveTo(0.3, -0.22); vena.lineTo(0.36, -0.52);
  const cor1 = new Path2D(); cor1.moveTo(-0.2, -0.2); cor1.bezierCurveTo(-0.3, 0.0, -0.18, 0.26, 0.0, 0.42);
  const cor2 = new Path2D(); cor2.moveTo(0.06, -0.22); cor2.bezierCurveTo(0.1, 0.0, 0.08, 0.22, 0.02, 0.4);
  return { body, aorta, pulm, vena, cor1, cor2 };
}
const HP = heartPaths();

// one beat: a strong "lub" and a softer "dub"
const kick = (dt) => (dt < 0 ? 0 : Math.min(1, dt / 0.05) * Math.exp(-dt * 7));
const beatAt = (t, t0) => kick(t - t0) + 0.55 * kick(t - t0 - 0.3);

function drawHeart(c, x, y, h, pulse = 0, { tint = 1, alpha = 1, rot = -0.12, glow = 0 } = {}) {
  if (alpha <= 0.003) return;
  const s = h * (1 + 0.07 * pulse);
  c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.rotate(rot); c.scale(s, s);
  if (glow > 0) { const g = c.createRadialGradient(0, 0, 0.1, 0, 0, 1.1); g.addColorStop(0, rgba('#FF4A55', 0.35 * glow)); g.addColorStop(1, rgba('#FF4A55', 0)); c.fillStyle = g; c.fillRect(-1.2, -1.2, 2.4, 2.4); }
  const lw = (w) => w;
  const vessel = (p, w, col) => { c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#2A0710'; c.lineWidth = w + 0.025; c.stroke(p); c.strokeStyle = col; c.lineWidth = w; c.stroke(p); };
  vessel(HP.vena, 0.1, '#7A1630'); vessel(HP.pulm, 0.11, '#9A2A44'); vessel(HP.aorta, 0.13, '#C23548');
  let g = c.createRadialGradient(-0.12, -0.08, 0.04, 0, 0.05, 0.62);
  g.addColorStop(0, '#FF7A7A'); g.addColorStop(0.35, '#D93A4C'); g.addColorStop(0.75, '#8F1530'); g.addColorStop(1, '#4C0A1C');
  c.fillStyle = g; c.fill(HP.body);
  c.save(); c.clip(HP.body);
  c.lineCap = 'round'; c.strokeStyle = 'rgba(255,214,150,0.55)'; c.lineWidth = 0.028; c.stroke(HP.cor1); c.stroke(HP.cor2);
  g = c.createLinearGradient(0.5, 0.5, -0.1, -0.1); g.addColorStop(0, 'rgba(20,0,10,0.55)'); g.addColorStop(0.6, 'rgba(20,0,10,0)'); c.fillStyle = g; c.fillRect(-0.6, -0.6, 1.2, 1.2);
  c.restore();
  c.strokeStyle = 'rgba(255,170,160,0.7)'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(-0.3, -0.16); c.bezierCurveTo(-0.32, 0.0, -0.22, 0.14, -0.12, 0.24); c.stroke();
  c.restore();
}

function whalePath() {
  const p = new Path2D();
  p.moveTo(-1250, 30);
  p.bezierCurveTo(-1230, -90, -1100, -190, -900, -215);
  p.bezierCurveTo(-600, -250, -200, -245, 300, -190);
  p.bezierCurveTo(700, -140, 950, -85, 1130, -45);
  p.lineTo(1190, -150); p.bezierCurveTo(1240, -190, 1300, -200, 1340, -190);
  p.bezierCurveTo(1300, -120, 1270, -60, 1250, -20);
  p.bezierCurveTo(1290, 40, 1320, 100, 1330, 150);
  p.bezierCurveTo(1270, 120, 1210, 70, 1160, 30);
  p.bezierCurveTo(900, 90, 600, 150, 200, 215);
  p.bezierCurveTo(-300, 270, -800, 270, -1000, 200);
  p.bezierCurveTo(-1160, 150, -1240, 100, -1250, 30);
  p.closePath();
  return p;
}
const WHALE = whalePath();
const FLIPPER = (() => { const p = new Path2D(); p.moveTo(-720, 190); p.bezierCurveTo(-640, 300, -520, 380, -430, 410); p.bezierCurveTo(-440, 330, -480, 250, -520, 220); p.closePath(); return p; })();
const DORSAL = (() => { const p = new Path2D(); p.moveTo(650, -150); p.bezierCurveTo(690, -215, 730, -235, 760, -235); p.bezierCurveTo(745, -200, 745, -170, 760, -130); p.closePath(); return p; })();

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const snow = Array.from({ length: 70 }, (_, i) => { const r = K.rng(i + 31); return { x: r() * W, y: r() * H, v: 12 + r() * 26, s: 1 + r() * 3.2, a: 0.1 + r() * 0.3, ph: r() * 7 }; });

  // ----- the camera: px per cm, and where the whale's heart sits on screen -----
  const sc = (t) => kfLog(t, [
    [0, 6.4], [b.hook.end, 6.7, 'linear'], [b.whale.start + 0.15, 6.9, 'inOut'], [b.whale.start + 2.2, 0.34, 'inOut'], [b.whale.end + 0.2, 0.35, 'linear'],
    [b.yours.start + 0.2, 5.4, 'inOut'], [b.times.end, 5.8, 'linear'], [b.slow.start + 0.1, 5.2, 'inOut'], [b.slow.end, 5.6, 'linear'],
    [b.thirty.start, 5.0, 'inOut'], [b.thirty.end, 5.7, 'linear'], [b.count.start + 0.25, 3.3, 'inOut'], [b.count.end, 3.4, 'linear'],
    [b.loop.start + 0.2, 6.2, 'inOut'], [T, 6.4, 'linear']]);
  const ax = (t) => kf(t, [[0, 540], [b.whale.start, 540], [b.whale.start + 2.2, 400, 'inOut'], [b.whale.end + 0.2, 400, 'linear'], [b.yours.start + 0.2, 660, 'inOut'], [b.times.end, 640, 'inOut'], [b.slow.start, 540, 'inOut'],
    [b.count.start, 540], [b.count.start + 0.25, 330, 'inOut'], [b.loop.start, 330, 'linear'], [b.loop.start + 0.3, 540, 'inOut'], [T, 540, 'linear']]);
  const ay = (t) => kf(t, [[0, 800], [b.whale.start + 2.2, 700, 'inOut'], [b.yours.start + 0.2, 840, 'inOut'], [b.slow.start, 800, 'inOut'], [b.count.start, 800], [b.count.start + 0.25, 710, 'inOut'], [b.loop.start, 710], [b.loop.start + 0.3, 800, 'inOut'], [T, 800, 'linear']]);
  // beats of the whale heart: a steady show-pulse at first, then the slow real thing
  const showBeats = []; for (let x = 0.3; x < b.slow.start - 0.4; x += 1.0) showBeats.push(x);
  const tSlow = b.slow.start + 2.4, tThirty = b.thirty.end - 0.25, tCount = b.count.end - 0.35;
  const tLoop = [b.loop.start + 0.3, T - 1.0];
  const whaleBeats = [...showBeats, tSlow, tThirty, tCount, ...tLoop];
  const wpulse = (t) => whaleBeats.reduce((m, x) => m + beatAt(t, x), 0);
  // human heart: 70 a minute shown as 35 beats across the "count" beat
  const c0 = b.count.start + 0.35, c1 = b.count.end - 0.15, nHuman = 35;
  const humanBeats = Array.from({ length: nHuman }, (_, i) => lerp(c0, c1, (i + 0.5) / nHuman));
  const hpulseCount = (t) => humanBeats.reduce((m, x) => m + beatAt(t, x) * 0.9, 0);
  const hpulseCalm = (t) => beatAt(t, 0.3 + Math.floor((t - 0.3) / 0.85) * 0.85) * 0.5;
  const counter = (t) => humanBeats.filter((x) => t >= x).length;

  const S = (t) => sc(t);
  const toX = (wx, t) => ax(t) + (wx - WX) * S(t), toY = (wy, t) => ay(t) + (wy - WY) * S(t);
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const vis = (t, a, z, off, z2 = 0.3) => on(t, a, z) * (1 - smooth(off, off + z2, t));

  function draw(c, t) {
    const s = S(t);
    // water: deep blue-green, lighter above
    let g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0B3A4E'); g.addColorStop(0.45, '#08283A'); g.addColorStop(1, '#030D17');
    c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    // light shafts
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const x0 = 120 + i * 230 + Math.sin(t * 0.25 + i * 1.7) * 60, w = 70 + 40 * Math.sin(i * 2.3 + 1);
      g = c.createLinearGradient(x0, 0, x0 - 260, 1500); g.addColorStop(0, 'rgba(120,220,230,0.13)'); g.addColorStop(1, 'rgba(120,220,230,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x0 - w, 0); c.lineTo(x0 + w, 0); c.lineTo(x0 - 260 + w * 2.4, 1500); c.lineTo(x0 - 260 - w * 2.4, 1500); c.fill();
    }
    c.restore();
    // the whale, in cm space
    const whaleA = 1 - smooth(0.9, 2.0, s);
    if (whaleA > 0.003) {
      const k = Math.min(s, 1.2), wob = Math.sin(t * 0.9) * 0.004;
      c.save(); c.globalAlpha *= whaleA; c.translate(toX(0, t), toY(0, t)); c.rotate(wob); c.scale(s, s);
      g = c.createLinearGradient(0, -250, 0, 280); g.addColorStop(0, '#3F6B8C'); g.addColorStop(0.55, '#2C4F70'); g.addColorStop(1, '#6C93A8');
      c.fillStyle = g; c.fill(WHALE); c.fillStyle = '#244560'; c.fill(FLIPPER); c.fill(DORSAL);
      c.save(); c.clip(WHALE); c.strokeStyle = 'rgba(190,225,235,0.18)'; c.lineWidth = 5 / k;
      for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(-900 + i * 20, 215 - i * 3); c.bezierCurveTo(-520, 200, -100, 230, 150 - i * 6, 205 - i * 3); c.stroke(); } c.restore();
      c.strokeStyle = 'rgba(190,235,245,0.55)'; c.lineWidth = 5 / k; c.stroke(WHALE);
      c.restore();
    }
    // marine snow
    c.save(); for (const p of snow) { const x = (p.x + Math.sin(t * 0.4 + p.ph) * 26 + t * 4) % (W + 20), y = ((p.y - t * p.v) % (H + 40) + H + 40) % (H + 40); c.fillStyle = `rgba(200,240,245,${p.a})`; c.beginPath(); c.arc(x, y, p.s, 0, 7); c.fill(); } c.restore();

    // whale heart
    const hx = toX(WX, t), hy = toY(WY, t), hh = HEART_CM * s;
    const countMode = t > b.count.start - 0.2;
    drawHeart(c, hx, hy, hh, wpulse(t), { glow: 0.8 + 0.5 * wpulse(t) });
    // human heart, true scale beside it (12 cm); later enlarged for the count
    const hu = on(t, b.yours.start + 0.3, 0.5) * (1 - smooth(b.count.start - 0.3, b.count.start + 0.1, t));
    if (hu > 0) {
      const ux = ax(t) - 330 + 0, uy = hy + hh * 0.5 - HUMAN_CM * s * 0.5;
      drawHeart(c, ux, uy, HUMAN_CM * s, hpulseCalm(t), { glow: 0.5, alpha: hu });
    }
    if (countMode) {
      const e = on(t, b.count.start + 0.1, 0.4) * (1 - smooth(b.loop.start - 0.1, b.loop.start + 0.3, t));
      const hx2 = 780, hy2 = 710, size = 140;
      drawHeart(c, hx2, hy2, size, hpulseCount(t), { glow: 0.9, alpha: e });
      // ripples at every human beat
      c.save(); c.lineWidth = 5;
      for (const x of humanBeats) { const dt = t - x; if (dt > 0 && dt < 0.4) { c.strokeStyle = `rgba(255,120,130,${0.5 * (1 - dt / 0.4)})`; c.beginPath(); c.arc(hx2, hy2, size * 0.5 + dt * 300, 0, 7); c.stroke(); } }
      c.restore();
    }
    // a gentle vignette
    K.drawVignette(c, 0.55);
  }

  function overlay(c, t) {
    const s = S(t), hx = toX(WX, t), hy = toY(WY, t), hh = HEART_CM * s;
    // hook: weight flag beside the heart
    const w1 = vis(t, 0.15, 0.35, b.whale.start + 0.1, 0.3);
    text(c, '180 kg', 540, 250, { font: 'B800', size: 150, fill: C.yellow, alpha: w1, stroke: 14, track: 2 });
    text(c, 'ONE BLUE WHALE HEART', 540, 330, { font: 'B700', size: 46, fill: '#F4EBDC', alpha: w1, stroke: 10, track: 4 });
    // whale reveal: labels
    const wr = vis(t, b.whale.start + 1.9, 0.4, b.yours.start - 0.1, 0.4);
    if (wr > 0) {
      text(c, 'BLUE WHALE', 540, 330, { font: 'B800', size: 80, fill: '#F4EBDC', alpha: wr, stroke: 12, track: 3 });
      text(c, 'about 25 m long', 540, 390, { font: 'B600', size: 38, fill: '#BFE3EE', alpha: wr, stroke: 9, track: 2 });
      c.save(); c.globalAlpha *= wr; c.strokeStyle = C.yellow; c.lineWidth = 5; c.beginPath(); c.arc(hx, hy, 34 + 5 * Math.sin(t * 6), 0, 7); c.stroke();
      c.strokeStyle = '#FFFFFF'; c.lineWidth = 3; c.beginPath(); c.moveTo(hx + 20, hy + 26); c.lineTo(hx + 90, hy + 150); c.stroke(); c.restore();
      text(c, 'HEART', hx + 100, hy + 215, { font: 'B800', size: 66, fill: C.yellow, alpha: wr, stroke: 11, track: 2, align: 'left' });
      text(c, 'drawn to scale', hx + 100, hy + 262, { font: 'B600', size: 34, fill: '#FFFFFF', alpha: wr * 0.9, stroke: 8, align: 'left' });
    }
    // yours vs whale
    const yv = vis(t, b.yours.start + 0.5, 0.4, b.times.start - 0.05, 0.25);
    if (yv > 0) {
      const ux = ax(t) - 330, uy = hy + hh * 0.5 - HUMAN_CM * s - 40;
      text(c, 'YOURS', ux, uy - 52, { font: 'B800', size: 56, fill: '#FFFFFF', alpha: yv, stroke: 10, track: 2 });
      text(c, '300 g', ux, uy, { font: 'B800', size: 58, fill: C.yellow, alpha: yv, stroke: 10 });
      text(c, 'BLUE WHALE', hx, hy - hh * 0.62 - 100, { font: 'B800', size: 56, fill: '#FFFFFF', alpha: yv, stroke: 10, track: 2 });
      text(c, '180 kg', hx, hy - hh * 0.62 - 38, { font: 'B800', size: 80, fill: C.yellow, alpha: yv, stroke: 11 });
      text(c, 'same shape, scaled by weight', 540, 1330, { font: 'B600', size: 34, fill: '#BFE3EE', alpha: yv * 0.9, stroke: 8, track: 2 });
    }
    const tv = vis(t, b.times.start + 0.2, 0.3, b.slow.start - 0.1, 0.4);
    text(c, '600 ×', 540, 250, { font: 'B800', size: 200, fill: '#FFFFFF', alpha: tv, stroke: 16, track: 2 });
    text(c, 'HEAVIER', 540, 328, { font: 'B800', size: 64, fill: C.yellow, alpha: tv, stroke: 12, track: 6 });
    // slow
    const sv = vis(t, b.slow.start + 1.8, 0.4, b.thirty.start - 0.1, 0.4);
    text(c, '2 BEATS / MIN', 540, 250, { font: 'B800', size: 112, fill: C.yellow, alpha: sv, stroke: 14, track: 2 });
    text(c, 'LOWEST RECORDED · DIVING WHALE', 540, 322, { font: 'B700', size: 38, fill: '#F4EBDC', alpha: sv, stroke: 9, track: 3 });
    text(c, 'YOURS AT REST: 60–100', 540, 372, { font: 'B600', size: 34, fill: '#BFE3EE', alpha: sv * 0.9, stroke: 8, track: 2 });
    // thirty: a clock sweeping 0 -> 30 s
    const th = vis(t, b.thirty.start, 0.3, b.count.start - 0.15, 0.2);
    if (th > 0) {
      const k = clamp((t - b.thirty.start - 0.15) / (tThirty - b.thirty.start - 0.15)), sec = Math.round(30 * k);
      c.save(); c.globalAlpha *= th; c.lineWidth = 12; c.lineCap = 'round';
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc(540, 250, 130, 0, 7); c.stroke();
      c.strokeStyle = C.yellow; c.beginPath(); c.arc(540, 250, 130, -Math.PI / 2, -Math.PI / 2 + k * 2 * Math.PI); c.stroke(); c.restore();
      text(c, String(sec), 540, 282, { font: 'B800', size: 110, fill: '#FFFFFF', alpha: th, stroke: 12 });
      text(c, 'SECONDS · SPED UP', 540, 450, { font: 'B700', size: 40, fill: '#F4EBDC', alpha: th, stroke: 9, track: 3 });
      text(c, '1 BEAT', 540, 1120, { font: 'B800', size: 120, fill: C.yellow, alpha: th * on(t, tThirty - 0.4, 0.2), stroke: 14, track: 2 });
    }
    // count
    const cv = vis(t, b.count.start + 0.2, 0.4, T, 0.1) * (1 - smooth(b.loop.start - 0.1, b.loop.start + 0.3, t));
    if (cv > 0) {
      const k = clamp((t - c0) / (c1 - c0)), sec = Math.round(30 * k);
      text(c, 'WHALE', 330, 440, { font: 'B800', size: 50, fill: '#FFFFFF', alpha: cv, stroke: 10, track: 2 });
      text(c, 'YOU', 780, 440, { font: 'B800', size: 50, fill: '#FFFFFF', alpha: cv, stroke: 10, track: 2 });
      text(c, 'SAME 30 s', 540, 250, { font: 'B800', size: 64, fill: C.yellow, alpha: cv, stroke: 12, track: 4 });
      text(c, `${sec} s`, 540, 322, { font: 'B700', size: 52, fill: '#F4EBDC', alpha: cv, stroke: 10, track: 2 });
      const n = counter(t);
      text(c, String(n), 780, 1130, { font: 'B800', size: 250, fill: C.yellow, alpha: cv, stroke: 18 });
      text(c, 'BEATS', 780, 1210, { font: 'B800', size: 60, fill: '#FFFFFF', alpha: cv, stroke: 11, track: 4 });
      const wn = t >= tCount ? 1 : 0;
      text(c, String(wn), 330, 1130, { font: 'B800', size: 250, fill: '#FFFFFF', alpha: cv, stroke: 18 });
      text(c, wn === 1 ? 'BEAT' : 'BEATS', 330, 1210, { font: 'B800', size: 60, fill: '#FFFFFF', alpha: cv, stroke: 11, track: 4 });
      text(c, 'SPED UP · HEARTS NOT TO SAME SCALE', 540, 1300, { font: 'B600', size: 32, fill: '#BFE3EE', alpha: cv * 0.9, stroke: 8, track: 2 });
    }
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 28, gain: 0.7 },
    ...showBeats.map((x) => ({ t: x, type: 'stamp', gain: 0.32 })),
    { t: b.whale.start + 0.1, type: 'whoosh', d: 2.2, peak: 0.5, up: false, lo: 200, hi: 2000, gain: 0.5 },
    { t: b.whale.start + 2.2, type: 'sonar', note: 70, gain: 0.35 },
    { t: b.yours.start + 0.3, type: 'pop', pitch: 1.2, gain: 0.5 },
    { t: b.times.start + 0.2, type: 'impact', size: 1.0, gain: 0.6 },
    { t: tSlow, type: 'stamp', gain: 0.5 }, { t: tThirty, type: 'stamp', gain: 0.55 }, { t: tCount, type: 'stamp', gain: 0.55 },
    ...humanBeats.map((x, i) => ({ t: x, type: 'tick', pitch: 1.0, gain: i % 5 === 0 ? 0.35 : 0.2 })),
    ...tLoop.map((x) => ({ t: x, type: 'stamp', gain: 0.4 })),
  ];
  const sections = [
    { t: 0, pad: 0.5, bass: 0.2, arp: 0, drums: 0 }, { t: b.whale.start, pad: 0.8, bass: 0.4, arp: 0.2, drums: 0 }, { t: b.times.start, pad: 1, bass: 0.6, arp: 0.4, drums: 0.3 },
    { t: b.slow.start, pad: 0.8, bass: 0.2, arp: 0.1, drums: 0 }, { t: b.count.start, pad: 0.9, bass: 0.5, arp: 0.5, drums: 0.4 }, { t: b.loop.start, pad: 0.7, bass: 0, arp: 0, drums: 0 },
  ];
  return { draw, overlay, cues, sections, captions: { y: 1476, x: 575, size: 92, max: 830 }, shutter: () => 1 };
}

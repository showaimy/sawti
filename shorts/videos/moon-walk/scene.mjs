// Could you walk to the Moon? With Inch.
// Sources: mean Earth-Moon distance 384,400 km (NASA Moon fact sheet; Royal Museums Greenwich). Earth diameter 12,742 km, Moon 3,474 km (NASA).
// A grown-up walks about 5 km/h: 384,400 / 5 = 76,880 h = 3,203 days = 8.8 years, "about nine". Apollo 11 took about 3 days (76 h) to reach lunar orbit (NASA).
// The long flight shot is drawn to true scale for Earth and Moon (the rocket is drawn bigger so it can be seen): Earth 100 px wide, Moon 27 px wide, 3,020 px apart (30 Earth-widths).
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
const { W, H, clamp, lerp, inv, smooth, ease, kf, text, rng } = K;
const INK = '#3A2410';

const stars = (() => { const r = rng(11), a = []; for (let i = 0; i < 90; i++) a.push([r() * W, r() * 1200, 1 + r() * 2.4, r() * 6]); return a; })();
function sky(c, t, top = '#5B4FA8', mid = '#B98AD0', bot = '#FFC3A0') {
  const g = c.createLinearGradient(0, 0, 0, 1100); g.addColorStop(0, top); g.addColorStop(0.6, mid); g.addColorStop(1, bot);
  c.fillStyle = g; c.fillRect(-100, -100, W + 200, 1300);
  for (const [x, y, r, p] of stars) { c.fillStyle = `rgba(255,255,240,${0.35 + 0.35 * Math.sin(t * 1.3 + p)})`; c.beginPath(); c.arc(x, y * 0.85, r, 0, 7); c.fill(); }
}
function moon(c, x, y, r, t = 0) {
  K.glow(c, x, y, r * 2.4, '#FFF3C8', 0.5);
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, '#FFFBEA'); g.addColorStop(1, '#F1E2A6');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.fillStyle = 'rgba(200,170,90,0.35)';
  for (const [dx, dy, s] of [[-0.35, -0.25, 0.22], [0.3, 0.05, 0.3], [-0.1, 0.4, 0.16], [0.35, -0.42, 0.12], [-0.5, 0.2, 0.1]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, s * r, 0, 7); c.fill(); }
  c.restore();
}
function hills(c, y, shift, cols = ['#8A6FC0', '#6D9E7A']) {
  cols.forEach((col, k) => { c.fillStyle = col; c.beginPath(); c.moveTo(-100, 1500);
    for (let x = -100; x <= W + 100; x += 20) c.lineTo(x, y + k * 60 - 70 * (0.5 + 0.5 * Math.sin((x + shift * (0.4 + k * 0.4)) * (0.005 + k * 0.003) + k * 2)));
    c.lineTo(W + 100, 1500); c.fill(); });
}
function ground(c, y0) { const g = c.createLinearGradient(0, y0, 0, H); g.addColorStop(0, '#8CCB6A'); g.addColorStop(1, '#5FA84F'); c.fillStyle = g; c.fillRect(-100, y0, W + 200, H); }
function badge(c, x, y, n, a) {
  if (a <= 0) return; c.save(); c.translate(x, y); c.scale(a, a);
  c.fillStyle = '#FFD23F'; c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283, r = i % 2 ? 40 : 52; c.lineTo(Math.cos(an) * r, Math.sin(an) * r); } c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#FFF0A0'; c.beginPath(); c.arc(0, 0, 34, 0, 7); c.fill();
  text(c, String(n), 0, 19, { font: 'A900', size: 54, fill: '#E55B2F' }); c.restore();
}
function rocket(c, x, y, s, { flame = 1, t = 0, inch = false, mood = 'happy' } = {}) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (flame) { const f = 1 + 0.15 * Math.sin(t * 30); K.glow(c, 0, 160, 120, '#FFB347', 0.6);
    c.fillStyle = '#FF9E3D'; c.beginPath(); c.moveTo(-28, 110); c.quadraticCurveTo(0, 230 * f, 28, 110); c.fill();
    c.fillStyle = '#FFE36B'; c.beginPath(); c.moveTo(-16, 110); c.quadraticCurveTo(0, 180 * f, 16, 110); c.fill(); }
  c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = INK;
  c.fillStyle = '#FF6F5A'; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 40, 40); c.lineTo(sx * 88, 125); c.lineTo(sx * 36, 105); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(0, -150); c.bezierCurveTo(70, -90, 60, 40, 44, 115); c.lineTo(-44, 115); c.bezierCurveTo(-60, 40, -70, -90, 0, -150); c.fill(); c.stroke();
  c.fillStyle = '#FF6F5A'; c.beginPath(); c.moveTo(0, -150); c.bezierCurveTo(30, -125, 44, -105, 50, -85); c.lineTo(-50, -85); c.bezierCurveTo(-44, -105, -30, -125, 0, -150); c.fill(); c.stroke();
  c.fillStyle = '#BFE8FF'; c.beginPath(); c.arc(0, -20, 34, 0, 7); c.fill(); c.stroke();
  if (inch) { c.save(); c.beginPath(); c.arc(0, -20, 31, 0, 7); c.clip(); drawInch(c, { x: 0, y: 24, size: 104, mood, shadow: false, look: [0, -0.6], arms: 'down', t }); c.restore(); c.beginPath(); c.arc(0, -20, 34, 0, 7); c.stroke(); }
  c.restore();
}

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration, X = 0.5;
  const blinkAt = (t, o = 0) => { const p = (t + o) % 3.1; return p > 2.95 ? Math.sin(((p - 2.95) / 0.15) * Math.PI) : 0; };
  const tWalk = b.go.start - 0.2, tAns = b.ans.start - 0.35, tRocket = b.rocket.start - 0.4, tEnd = b.end.start - 0.5;

  // A: Inch on the road, looking up at the Moon
  function A(c, t) {
    const z = 1 + 0.08 * inv(0, tWalk + 0.5, t);
    c.save(); c.translate(540, 1000); c.scale(z, z); c.translate(-540, -1000);
    sky(c, t); moon(c, 760, 430, 200, t); hills(c, 1020, 0); ground(c, 1080);
    c.fillStyle = '#F2D9A0'; c.beginPath(); c.moveTo(500, 1080); c.lineTo(600, 1080); c.lineTo(1000, 1700); c.lineTo(-40, 1700); c.closePath(); c.fill();
    c.strokeStyle = '#FFFFFF'; c.lineWidth = 10; c.setLineDash([40, 40]); c.lineDashOffset = -t * 20; c.beginPath(); c.moveTo(550, 1090); c.lineTo(500, 1700); c.stroke(); c.setLineDash([]);
    const mood = t < b.q.end ? 'happy' : 'proud';
    drawInch(c, { x: 330, y: 1330, size: 420, mood, look: [0.7, -0.9], blink: blinkAt(t), t, arms: t > b.q.start + 1 ? 'point' : 'hips', lean: 0.04 + 0.03 * Math.sin(t * 2) });
    c.restore();
  }
  // B: walking, side view, scrolling world; the nine year-badges pop along the top
  function B(c, t) {
    const sc = (t - tWalk) * 120;
    sky(c, t, '#5B4FA8', '#C78FD0', '#FFB89A'); moon(c, 800 - sc * 0.01, 600, 130, t);
    hills(c, 1000, sc * 0.5); ground(c, 1050);
    c.fillStyle = '#F2D9A0'; c.fillRect(-100, 1290, W + 200, 160);
    c.strokeStyle = '#FFFFFF'; c.lineWidth = 10; c.setLineDash([60, 50]); c.lineDashOffset = sc; c.beginPath(); c.moveTo(-100, 1370); c.lineTo(W + 100, 1370); c.stroke(); c.setLineDash([]);
    // trees passing
    for (let k = 0; k < 6; k++) { const x = ((k * 330 - sc * 1.3) % (6 * 330) + 6 * 330) % (6 * 330) - 200; c.fillStyle = '#7A4A26'; c.fillRect(x - 8, 1130, 16, 160); c.fillStyle = k % 2 ? '#4E9A3C' : '#63B04A'; c.beginPath(); c.arc(x, 1110, 70, 0, 7); c.fill(); }
    const ph = t * 5.2, hop = Math.abs(Math.sin(ph)) * 18, sq = 1 - 0.06 * (1 - Math.abs(Math.sin(ph)));
    const mood = t < b.count.start ? 'happy' : t < b.count.end - 0.3 ? 'happy' : 'sleepy';
    drawInch(c, { x: 400, y: 1335 - hop, size: 400, mood: t > b.rule.start && t < b.count.start ? 'proud' : mood, look: [0.8, -0.1], blink: blinkAt(t, 1), t, arms: [0.9 * Math.sin(ph), -0.9 * Math.sin(ph)], lean: -0.1 + 0.03 * Math.sin(ph), squash: sq });
    // badges
    for (let i = 1; i <= 9; i++) {
      const w = timing.beats.find((q) => q.id === 'count').words[i === 1 ? 0 : i];
      const a = ease.outBack(inv(w.start, w.start + 0.3, t));
      badge(c, 130 + (i - 1) * 102, 230, i, a * 0.95);
    }
  }
  // C: big picture, to scale: Earth and Moon 30 Earth-widths apart, the rocket flies between
  const E = { x: 540, y: 1500 }, ED = 100, MD = 27, GAP = 3020, MY = E.y - GAP;
  function C(c, t) {
    const k = ease.inOut(inv(tRocket + 0.5, tEnd + 0.6, t)); // rocket progress 0..1
    const zoom = lerp(2.6, 1, ease.out(inv(tRocket, tRocket + 2.2, t))) * lerp(1, 2.4, ease.in(inv(tEnd - 1.0, tEnd + 0.9, t)));
    const ry = lerp(E.y - 130, MY + 90, k);
    // the camera follows the rocket; after the launch it sits a little above it
    const cy = lerp(E.y - 200, ry - 120, ease.out(inv(tRocket, tRocket + 2.0, t)));
    c.save(); c.translate(540, 900); c.scale(zoom, zoom); c.translate(-540, -cy);
    const g = c.createLinearGradient(0, MY - 1600, 0, E.y + 400); g.addColorStop(0, '#231B5E'); g.addColorStop(0.5, '#4A3C96'); g.addColorStop(1, '#8B74C8'); c.fillStyle = g; c.fillRect(-600, MY - 1600, W + 1200, GAP + 2400);
    const r = rng(5); for (let i = 0; i < 200; i++) { const x = r() * W, y = MY - 1400 + r() * (GAP + 1800); c.fillStyle = `rgba(255,255,240,${0.4 + 0.3 * Math.sin(t * 1.2 + i)})`; c.beginPath(); c.arc(x, y, 1.5 + r() * 2, 0, 7); c.fill(); }
    // dotted road
    c.strokeStyle = 'rgba(255,240,170,0.8)'; c.lineWidth = 6; c.setLineDash([3, 18]); c.lineCap = 'round'; c.beginPath(); c.moveTo(540, E.y - 60); c.lineTo(540, MY + 20); c.stroke(); c.setLineDash([]);
    // Earth (blue, green land)
    const eg = c.createRadialGradient(E.x - 15, E.y - 15, 5, E.x, E.y, ED / 2); eg.addColorStop(0, '#7FD0FF'); eg.addColorStop(1, '#2E7FD0');
    K.glow(c, E.x, E.y, 120, '#8FD3FF', 0.4); c.fillStyle = eg; c.beginPath(); c.arc(E.x, E.y, ED / 2, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(E.x, E.y, ED / 2, 0, 7); c.clip(); c.fillStyle = '#6DC26A'; c.beginPath(); c.ellipse(E.x - 12, E.y - 8, 18, 12, 0.5, 0, 7); c.ellipse(E.x + 14, E.y + 14, 12, 9, -0.4, 0, 7); c.fill(); c.restore();
    moon(c, 540, MY, MD / 2, t);
    const fl = t > tRocket + 0.4 && t < tEnd + 0.3 ? 1 : 0.0;
    if (t < tEnd - 0.2) rocket(c, 540, ry, 0.5, { flame: fl, t });
    c.restore();
  }
  // D: the end, Inch in the window of the rocket, Moon ahead
  function D(c, t) {
    const z = 1 + 0.06 * inv(tEnd, T, t);
    c.save(); c.translate(540, 900); c.scale(z, z); c.translate(-540, -900);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#231B5E'); g.addColorStop(1, '#6E58B8'); c.fillStyle = g; c.fillRect(-100, -100, W + 200, H + 200);
    for (const [x, y, r, p] of stars) { c.fillStyle = `rgba(255,255,240,${0.4 + 0.3 * Math.sin(t * 1.3 + p)})`; c.beginPath(); c.arc(x, y * 1.4, r, 0, 7); c.fill(); }
    moon(c, 780, 400, 170, t);
    rocket(c, 430, 950 + 14 * Math.sin(t * 2), 2.1, { flame: 1, t, inch: true, mood: t < b.end.start + 0.3 ? 'amazed' : 'happy' });
    c.restore();
  }
  function draw(c, t) {
    if (t < tWalk + X) A(c, t);
    if (t > tWalk && t < tAns + X) { c.save(); c.globalAlpha = smooth(tWalk, tWalk + X, t); B(c, t); c.restore(); }
    if (t > tAns && t < tEnd + X) {
      c.save(); c.globalAlpha = smooth(tAns, tAns + X, t); C(c, t); c.restore();
    }
    if (t > tEnd) { c.save(); c.globalAlpha = smooth(tEnd, tEnd + X, t); D(c, t); c.restore(); }
  }
  function overlay(c, t) {
    const a = smooth(b.ans.start + 0.3, b.ans.start + 0.7, t) * (1 - smooth(tRocket - 0.2, tRocket + 0.1, t));
    text(c, '9 years', 540, 260, { font: 'A900', size: 110, fill: '#FFFFFF', alpha: a, stroke: 26, strokeColor: '#E55B2F', track: -1 });
    const a2 = smooth(b.rocket.start + 0.9, b.rocket.start + 1.3, t) * (1 - smooth(tEnd - 0.2, tEnd + 0.2, t));
    text(c, '3 days', 540, 260, { font: 'A900', size: 110, fill: '#FFFFFF', alpha: a2, stroke: 26, strokeColor: '#3D8F2E', track: -1 });
  }
  const at = (tt, type, o = {}) => ({ t: tt, type, ...o });
  const cw = timing.beats.find((q) => q.id === 'count').words;
  const cues = [
    at(0.5, 'pop', { pitch: 1.0, gain: 0.4 }),
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => at(cw[i === 1 ? 0 : i].start, 'pop', { pitch: 0.8 + i * 0.07, gain: 0.45 })),
    at(tAns, 'whoosh', { d: 0.7, peak: 0.5, up: false, lo: 400, hi: 2400, gain: 0.3 }),
    at(b.ans.start + 0.05, 'chime', { note: 79, chord: [0, 4, 7, 12], gain: 0.5 }),
    at(b.rocket.start + 0.5, 'whoosh', { d: 3.5, peak: 0.5, up: true, lo: 200, hi: 2200, gain: 0.35 }),
    at(b.end.start + 0.05, 'chime', { note: 81, chord: [0, 4, 7, 12, 16], gain: 0.55 }),
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0.3, arp: 0.3, drums: 0 },
    { t: b.go.start, pad: 0.8, bass: 0.6, arp: 0.5, drums: 0.3 },
    { t: b.count.start, pad: 0.9, bass: 0.7, arp: 0.7, drums: 0.4 },
    { t: b.rocket.start, pad: 0.8, bass: 0.5, arp: 0.7, drums: 0.3 },
    { t: b.end.start, pad: 0.9, bass: 0.6, arp: 0.7, drums: 0.4 },
  ];
  return { draw, overlay, cues, sections, vignette: 0.12, grain: 0.02, captions: { y: 1476, x: 540, size: 92, max: 880 }, shutter: () => 1 };
}

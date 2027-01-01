// The Vivian, South Dakota hailstone (23 July 2010) beside a tennis ball, a baseball and a volleyball, all drawn at one true size scale (px per cm).
// Sources: hailstone 8.0 in (20.3 cm) diameter, 1.9375 lb (0.88 kg), fell ~6 pm CDT on 23 July 2010, a US record for diameter and weight
// (NWS Aberdeen, weather.gov/abr/vivianhailstone; NOAA NCEI verification memo "vivian-hailstone-final.pdf"; previous records 7.0 in Aurora NE 2003, 1.67 lb Coffeyville KS 1970).
// Tennis ball 6.54-6.86 cm (ITF, drawn 6.7 cm); baseball 7.3-7.5 cm (MLB rule 3.01 circumference 9-9.25 in, drawn 7.4 cm); volleyball 65-67 cm circumference = ~21 cm (FIVB, drawn 21 cm).
// The barn, silo and clouds are far away and are not to scale.
import { Path2D } from '@napi-rs/canvas';
import * as K from '../../engine/lib/core.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text } = K;
const R = { hail: 10.16, tennis: 3.35, base: 3.7, vol: 10.5 };
const X = { hail: 5, tennis: -21, base: -12.5, vol: 28 };
const GY = 1250;

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(33);
  const bumps = Array.from({ length: 16 }, () => 1 + (r() - 0.5) * 0.09);
  const rings = Array.from({ length: 5 }, (_, i) => ({ k: 0.25 + i * 0.16, ph: r() * 6, a: 0.2 + r() * 0.3 }));
  const grass = Array.from({ length: 330 }, () => ({ x: -110 + r() * 230, h: 4 + r() * 9, lean: (r() - 0.5) * 0.6, ph: r() * 6, z: r() }));
  const streaks = Array.from({ length: 90 }, () => ({ x: r() * W, y: r() * H, l: 60 + r() * 220, a: 0.15 + r() * 0.4, w: 1.5 + r() * 3, v: 0.6 + r() * 0.8 }));
  const clouds = Array.from({ length: 16 }, () => ({ x: r() * 1500 - 200, y: r() * 500, w: 160 + r() * 300, v: 4 + r() * 8, a: 0.25 + r() * 0.3 }));

  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.4) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));
  let later = [];
  const label = (...a) => later.push((c) => text(c, ...a));

  // ---- timeline ----
  const tL = b.where.start + 0.05;              // the stone lands
  const tennisIn = b.tennis.start, baseIn = b.base.start + 0.05, volIn = b.volley.start + 0.05;
  const tPush = b.weigh.start - 0.2, tEnd = b.end.start + 0.1;
  const hBefore = (t) => 330 * (1 - (t / tL) ** 2);                   // cm above the ground, falling faster
  const hb = (t) => (t < tL ? 0 : 15 * Math.exp(-3.2 * (t - tL)) * Math.abs(Math.sin((t - tL) * 9)));
  const hailH = (t) => (t < tL ? hBefore(t) : hb(t));                  // height of the stone's underside
  const land = smooth(tL - 0.15, tL + 0.9, 0 + 0) ; // placeholder to keep names together
  const blend = (t) => smooth(tL - 0.2, tL + 0.9, t);
  const push = (t) => smooth(tPush, tPush + 1.2, t);
  const tilt = (t) => smooth(tEnd, tEnd + 1.6, t);
  const sc = (t) => (1 + 0.003 * t) * lerp(lerp(24, 13, blend(t)), 17, push(t)) * lerp(1, 0.78, tilt(t));
  const camX = (t) => lerp(4, 12.5, push(t)) * (1 - tilt(t));
  const gyOf = (t) => {
    const chase = 800 + (hBefore(Math.min(t, tL)) + R.hail) * sc(t);
    return 6 * Math.sin(t * 0.9) + lerp(lerp(chase, GY, blend(t)), GY - 40, push(t)) + tilt(t) * 1500;
  };
  const sx = (x, t) => 540 + (x - camX(t)) * sc(t);
  const sy = (h, t) => gyOf(t) - h * sc(t);

  // rolling balls: position and spin
  const roll = (t, t0, x0, x1, rad) => { const k = ease.out(inv(t0, t0 + 1.0, t)); const x = lerp(x0, x1, k); return { x, rot: (x - x1) / rad }; };

  function sky(c, t) {
    const g = c.createLinearGradient(0, 0, 0, gyOf(t));
    g.addColorStop(0, '#16242B'); g.addColorStop(0.55, '#35544F'); g.addColorStop(0.9, '#8FA06A'); g.addColorStop(1, '#C5B978');
    c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
    c.save();
    for (const k of clouds) { const x = (k.x + t * k.v) % 1700 - 300; c.globalAlpha = k.a; c.fillStyle = '#0F1C22'; c.beginPath(); c.ellipse(x, k.y + gyOf(t) * 0.02, k.w, k.w * 0.32, 0, 0, 7); c.fill(); c.fillStyle = '#263B3D'; c.beginPath(); c.ellipse(x + 30, k.y - 20 + gyOf(t) * 0.02, k.w * 0.7, k.w * 0.18, 0, 0, 7); c.fill(); }
    c.restore();
  }
  function horizon(c, t) {
    const y = gyOf(t) - 10 * sc(t) * 0.35;
    if (y > H + 50) return;
    const yy = gyOf(t) - 26; // far fields, a barn and a silo: distant, not to scale
    c.fillStyle = '#4C5A34'; c.fillRect(-40, yy, W + 80, 90);
    c.fillStyle = '#1B2620';
    c.fillRect(760, yy - 46, 86, 50); c.beginPath(); c.moveTo(752, yy - 46); c.lineTo(803, yy - 78); c.lineTo(854, yy - 46); c.fill();
    c.fillRect(880, yy - 92, 24, 96); c.beginPath(); c.ellipse(892, yy - 92, 12, 9, 0, Math.PI, 0); c.fill();
    c.strokeStyle = '#1B2620'; c.lineWidth = 3; c.beginPath(); for (let x = 140; x < 700; x += 70) { c.moveTo(x, yy + 2); c.lineTo(x, yy - 16); } c.moveTo(140, yy - 10); c.lineTo(630, yy - 10); c.stroke();
  }
  function ground(c, t) {
    const y = gyOf(t);
    if (y > H + 30) return;
    const g = c.createLinearGradient(0, y, 0, y + 500); g.addColorStop(0, '#59602F'); g.addColorStop(0.03, '#3C4423'); g.addColorStop(1, '#13160C');
    c.fillStyle = g; c.fillRect(-40, y, W + 80, H);
  }
  function blades(c, t, front) {
    const s = sc(t), y0 = gyOf(t);
    if (y0 > H + 30 || s > 16.5 && front === false) {}
    c.save(); c.lineCap = 'round';
    for (const q of grass) {
      if ((q.z > 0.95) !== front) continue;
      const x = sx(q.x, t), sw = Math.sin(t * 1.6 + q.ph) * 0.05 + q.lean;
      c.strokeStyle = front ? '#6C7A34' : '#4D5A26'; c.lineWidth = Math.max(1.5, 0.22 * s);
      c.beginPath(); c.moveTo(x, y0 + 4); c.quadraticCurveTo(x + sw * q.h * s * 0.4, y0 - q.h * s * 0.5, x + sw * q.h * s, y0 - q.h * s); c.stroke();
    }
    c.restore();
  }
  function shadow(c, x, rad, t, a = 0.45) { const s = sc(t); c.save(); c.globalAlpha = a; c.fillStyle = '#05070A'; c.beginPath(); c.ellipse(x, gyOf(t) + 4, rad * s * 1.05, rad * s * 0.16, 0, 0, 7); c.fill(); c.restore(); }

  function hail(c, x, y, rad, rot, t, flash) {
    c.save(); c.translate(x, y);
    const path = new Path2D();
    for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2, k = bumps[Math.floor(i / 4) % 16] * (1 + 0.03 * Math.sin(a * 7 + 1)); i ? path.lineTo(Math.cos(a) * rad * k, Math.sin(a) * rad * k) : path.moveTo(Math.cos(a) * rad * k, Math.sin(a) * rad * k); }
    path.closePath();
    const g = c.createRadialGradient(-rad * 0.35, -rad * 0.4, rad * 0.1, 0, 0, rad * 1.1); g.addColorStop(0, '#F7FCFF'); g.addColorStop(0.55, '#CFE6F5'); g.addColorStop(1, '#7FA6C4');
    c.fillStyle = g; c.fill(path);
    c.save(); c.clip(path); c.rotate(rot); c.lineWidth = Math.max(1.5, rad * 0.025);
    for (const q of rings) { c.strokeStyle = `rgba(90,140,180,${q.a})`; c.beginPath(); c.ellipse(rad * 0.05 * Math.sin(q.ph), rad * 0.04, rad * q.k * 1.05, rad * q.k * 0.95, q.ph, 0, 7); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; c.beginPath(); c.moveTo(Math.cos(a) * rad * 0.45, Math.sin(a) * rad * 0.45); c.lineTo(Math.cos(a) * rad * 1.1, Math.sin(a) * rad * 1.1); c.stroke(); }
    c.restore();
    c.strokeStyle = 'rgba(235,248,255,0.9)'; c.lineWidth = Math.max(2, rad * 0.03); c.stroke(path);
    K.glow(c, -rad * 0.4, -rad * 0.45, rad * 0.35, '#FFFFFF', 0.5 + 0.4 * flash);
    c.restore();
  }
  function ball(c, kind, x, y, rad, rot) {
    c.save(); c.translate(x, y);
    const cols = { tennis: ['#E8F26B', '#B7C62A', '#7E8A14'], base: ['#FFFFFF', '#E6E2DA', '#A9A195'], vol: ['#FFE066', '#E8B92C', '#A67C0E'] }[kind];
    const g = c.createRadialGradient(-rad * 0.35, -rad * 0.4, rad * 0.1, 0, 0, rad * 1.05); g.addColorStop(0, cols[0]); g.addColorStop(0.6, cols[1]); g.addColorStop(1, cols[2]);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rad, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(0, 0, rad, 0, 7); c.clip(); c.rotate(rot); c.lineWidth = Math.max(2, rad * 0.05);
    if (kind === 'tennis') { c.strokeStyle = '#F7F7F0'; c.beginPath(); c.arc(-rad * 1.05, 0, rad * 0.95, -0.95, 0.95); c.stroke(); c.beginPath(); c.arc(rad * 1.05, 0, rad * 0.95, Math.PI - 0.95, Math.PI + 0.95); c.stroke(); }
    if (kind === 'base') { c.strokeStyle = '#C8302E'; c.lineWidth = Math.max(2, rad * 0.04); for (const sgn of [-1, 1]) { c.beginPath(); c.arc(sgn * rad * 1.22, 0, rad * 0.95, sgn < 0 ? -0.9 : Math.PI - 0.9, sgn < 0 ? 0.9 : Math.PI + 0.9); c.stroke(); for (let a = -0.8; a <= 0.8; a += 0.2) { const px = sgn * rad * 1.22 - sgn * Math.cos(a) * rad * 0.95, py = Math.sin(a) * rad * 0.95; c.beginPath(); c.moveTo(px - sgn * rad * 0.06, py - rad * 0.06); c.lineTo(px + sgn * rad * 0.06, py + rad * 0.06); c.stroke(); } } }
    if (kind === 'vol') { const cs = ['#FFD23F', '#2F6FD0', '#F4F0E2']; c.rotate(0.5); for (let i = -3; i <= 3; i++) { c.fillStyle = cs[((i % 3) + 3) % 3]; c.beginPath(); c.moveTo(-rad * 1.2, i * rad * 0.42 - rad * 0.21); c.bezierCurveTo(-rad * 0.4, i * rad * 0.42 - rad * 0.4, rad * 0.4, i * rad * 0.42 - rad * 0.02, rad * 1.2, i * rad * 0.42 - rad * 0.21); c.lineTo(rad * 1.2, i * rad * 0.42 + rad * 0.21); c.bezierCurveTo(rad * 0.4, i * rad * 0.42 + rad * 0.4, -rad * 0.4, i * rad * 0.42 + rad * 0.02, -rad * 1.2, i * rad * 0.42 + rad * 0.21); c.fill(); c.strokeStyle = 'rgba(20,20,40,0.55)'; c.lineWidth = Math.max(2, rad * 0.02); c.stroke(); } const sh = c.createRadialGradient(-rad * 0.35, -rad * 0.4, rad * 0.1, 0, 0, rad * 1.1); sh.addColorStop(0, 'rgba(255,255,255,0.3)'); sh.addColorStop(0.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,20,0.45)'); c.rotate(-0.5); c.fillStyle = sh; c.fillRect(-rad, -rad, rad * 2, rad * 2); }
    c.restore();
    c.restore();
    K.glow(c, x - rad * 0.4, y - rad * 0.45, rad * 0.3, '#FFFFFF', 0.25);
  }

  const flash = (t) => Math.exp(-(t - tL) * 7) * (t >= tL ? 1 : 0);

  function draw(c, t) {
    later = [];
    const s = sc(t), gy = gyOf(t), fl = flash(t);
    sky(c, t); horizon(c, t);
    if (fl > 0.02) { c.save(); c.fillStyle = `rgba(230,245,255,${0.5 * fl})`; c.fillRect(-40, -40, W + 80, H + 80); c.restore(); }
    ground(c, t); blades(c, t, false);

    // streaks of rain and ice: they rush upward while the camera falls with the stone, then drift down
    const fallMode = 1 - blend(t);
    c.save(); c.lineCap = 'round';
    for (const q of streaks) {
      const v = lerp(1, -0.35, 1 - fallMode) * q.v, y = (((q.y - t * 2600 * v * (fallMode > 0.5 ? 1 : 0) + t * 500 * q.v * (1 - fallMode)) % (H + 300)) + H + 300) % (H + 300) - 150;
      if (y > gy - 4 && gy < H) continue;
      c.globalAlpha = q.a * (0.35 + 0.65 * fallMode); c.strokeStyle = '#DDEBF0'; c.lineWidth = q.w;
      c.beginPath(); c.moveTo(q.x, y); c.lineTo(q.x + 10, y + q.l * (0.3 + 0.7 * fallMode)); c.stroke();
    }
    c.restore();

    // tennis ball, baseball, volleyball roll in to rest beside the stone
    const items = [];
    if (t > tennisIn - 0.05) { const o = roll(t, tennisIn, X.tennis - 120, X.tennis, R.tennis); items.push(['tennis', o.x, R.tennis, o.rot]); }
    if (t > baseIn - 0.05) { const o = roll(t, baseIn, X.base - 120, X.base, R.base); items.push(['base', o.x, R.base, o.rot]); }
    if (t > volIn - 0.05) { const o = roll(t, volIn, X.vol + 130, X.vol, R.vol); items.push(['vol', o.x, R.vol, o.rot]); }
    for (const [k, x, rad, rot] of items) { shadow(c, sx(x, t), rad, t, 0.4); ball(c, k, sx(x, t), gy - rad * s, rad * s, rot); }

    // the stone
    const hh = hailH(t), hx = sx(X.hail, t), hy = sy(hh + R.hail, t);
    const hx2 = t < tL ? 540 + Math.sin(t * 5) * 6 : hx;
    if (t < tL) { const a = 1 - 0; } else shadow(c, hx, R.hail * (1 - Math.min(0.5, hb(t) / 40)), t, 0.5);
    hail(c, t < tL ? 540 : hx, t < tL ? 800 : hy, R.hail * s, t * 0.7, t, fl);
    // ice chips thrown off at the landing
    if (t >= tL && t < tL + 1.0) { c.save(); c.fillStyle = '#EAF6FF'; for (let i = 0; i < 16; i++) { const k = t - tL, a = -Math.PI * (0.1 + 0.8 * ((i * 0.37) % 1)), sp = (30 + (i * 13) % 40) * s * 0.35, px = hx + Math.cos(a) * sp * k * 1.6, py = gy + Math.sin(a) * sp * k * 1.6 * 1.2 + 4.5 * s * k * k * 5; if (py < gy) { c.globalAlpha = 1 - k; c.beginPath(); c.arc(px, py, Math.max(2, 0.5 * s * (0.4 + (i % 3) * 0.3)), 0, 7); c.fill(); } } c.restore(); }
    blades(c, t, true);

    // second stone coming down the sky as the shot tilts up, to close the loop
    const e = tilt(t);
    if (e > 0) { const yy = lerp(-200, 760, ease.in(inv(tEnd + 0.2, tEnd + 1.6 + 0.4, t))); if (yy > -150 && t < T) hail(c, 540, yy, R.hail * s, t, t, 0); }

    // ---- labels ----
    const hv = on(t, b.size.start + 0.5, 0.3) * (1 - smooth(tEnd - 0.2, tEnd + 0.4, t));
    if (hv > 0) {
      const top = sy(2 * R.hail, t) , ax = sx(X.hail - R.hail, t), bx = sx(X.hail + R.hail, t), y = top - 30;
      c.save(); c.globalAlpha = hv; c.strokeStyle = C.yellow; c.lineWidth = 6; c.beginPath(); c.moveTo(ax, y); c.lineTo(bx, y); c.moveTo(ax, y - 16); c.lineTo(ax, y + 16); c.moveTo(bx, y - 16); c.lineTo(bx, y + 16); c.stroke(); c.restore();
      label('HAILSTONE · 2010', sx(X.hail, t), y - 100, { font: 'B700', size: 32, fill: C.yellow, alpha: hv, track: 1, stroke: 8 });
      label('20 cm', sx(X.hail, t), y - 36, { font: 'A900', size: 66, alpha: hv, stroke: 13 });
    }
    const lab = (name, val, key, a, col, up = 0) => { if (a <= 0) return; const x = sx(X[key], t), y = sy(2 * R[key], t) - 34 - up; label(name, x, y - 66, { font: 'B700', size: 30, fill: col, alpha: a, track: 1, stroke: 8 }); label(val, x, y - 12, { font: 'A900', size: 54, alpha: a, stroke: 12 }); };
    const fade = (t) => 1 - smooth(tEnd - 0.2, tEnd + 0.4, t);
    lab('TENNIS BALL', '6.7 cm', 'tennis', on(t, tennisIn + 1.0, 0.3) * fade(t) * (1 - push(t)), '#C9F06B', 150);
    lab('BASEBALL', '7.4 cm', 'base', on(t, baseIn + 1.0, 0.3) * fade(t) * (1 - push(t)), '#FFFFFF');
    lab('VOLLEYBALL', '21 cm', 'vol', on(t, volIn + 1.0, 0.3) * fade(t), '#FFC94D');
    K.drawTape(c, { y0: gy, scale: s, dir: 1, unit: 'cm' });
  }

  function overlay(c, t) {
    later.forEach((f) => f(c));
    const w = between(t, b.weigh.start + 0.7, 0.3, b.rec.start - 0.2, 0.3);
    if (w > 0) text(c, 'WEIGHT: 1.94 lb (0.88 kg)', 594, 330, { font: 'A900', size: 56, fill: C.white, alpha: w, stroke: 13 });
    const rc = between(t, b.rec.start + 0.2, 0.3, tEnd, 0.4);
    if (rc > 0) text(c, 'US RECORD · SIZE AND WEIGHT', 594, 330, { font: 'A900', size: 50, fill: C.yellow, alpha: rc, stroke: 12 });
  }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 31, gain: 0.7 }, { t: 0.02, type: 'whoosh', d: tL - 0.3, peak: 0.85, up: true, lo: 200, hi: 3000, gain: 0.7 },
    { t: tL, type: 'impact', size: 1.3, gain: 0.95 }, { t: tL + 0.02, type: 'splash', gain: 0.4 },
    { t: b.size.start + 0.5, type: 'pop', pitch: 1.0, gain: 0.5 }, { t: tennisIn + 0.9, type: 'tick', gain: 0.6 }, { t: baseIn + 0.9, type: 'tick', gain: 0.6 },
    { t: volIn + 0.9, type: 'impact', size: 0.7, gain: 0.7 }, { t: tPush, type: 'whoosh', d: 1.2, peak: 0.6, up: true, lo: 200, hi: 2400, gain: 0.6 },
    { t: b.rec.start + 0.2, type: 'chime', note: 67, chord: [0, 4, 7, 12], gain: 0.5 }, { t: tEnd, type: 'whoosh', d: 1.6, peak: 0.7, up: true, lo: 150, hi: 2800, gain: 0.7 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0, arp: 0.2, drums: 0 }, { t: tL, pad: 0.9, bass: 0.7, arp: 0.5, drums: 0.5 }, { t: tennisIn, pad: 1, bass: 0.7, arp: 0.6, drums: 0.5 },
    { t: b.weigh.start, pad: 1, bass: 0.8, arp: 0.7, drums: 0.7 }, { t: b.end.start, pad: 0.8, bass: 0, arp: 0.2, drums: 0 },
  ];
  return {
    draw, overlay, cues, sections,
    captions: { y: 1476, x: 575, size: 92, max: 830 },
    shutter: (t) => (t < tL + 0.3 ? 4 : 1),
  };
}

// What each thing covers in ONE second, drawn on one lane; the camera zooms out between shots so the distances stay true.
// Figures (checked 31 Dec 2026):
//  - Sprinter: Usain Bolt's 100 m world record, 9.58 s; fastest 10 m split 0.82 s = 12.2 m/s (World Athletics / IAAF biomechanics report, Berlin 2009). Shown: 12 m.
//  - Bugatti Chiron prototype, 490.48 km/h (304.77 mph), Ehra-Lessien, 2 Aug 2019 (Bugatti press release). 490.48/3.6 = 136.2 m/s. Shown: 136 m.
//  - Airliner cruise ~Mach 0.85 = ~900 km/h (Boeing 787 spec) = 250 m/s. Shown: 250 m.
//  - International Space Station: about 28,000 km/h (NASA) = 7.8 km/s. Shown: 7.8 km.
//  - Parker Solar Probe: 430,000 mph (about 690,000 km/h) at closest approach, 24 Dec 2024 (NASA/APL) = 191.7 km/s. Shown: 190 km.
//  - Riyadh (24.71N 46.68E) to Dammam (26.43N 50.10E), great-circle distance 393 km; 393 / 191.7 = 2.05 s.
// The lane is to true scale at all times (metres to pixels); the car, jet, station and probe icons are drawn larger than life (said on screen).
import { Path2D } from '@napi-rs/canvas';
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text, rgba } = K;
const LY = 980, XS = 150, SPAN = 760;
const D = [12, 136, 250, 7800, 190000, 393000]; // metres reached by each flag
const V = [12, 136.2, 250, 7780, 191700];        // metres per second of shots 0..4
const NAMES = ['SPRINTER', 'BUGATTI', 'AIRLINER', 'SPACE STATION', 'PARKER PROBE', 'DAMMAM'];
const LABEL = ['12 m', '136 m', '250 m', '7.8 km', '190 km', '393 km'];
const BG = [0, 1, 2, 3, 4, 4, 0];

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(5);
  const stars = K.makeStars(9, 700);
  const clouds = Array.from({ length: 14 }, () => ({ x: r() * 1500, y: r() * 1, s: 0.5 + r(), v: 0.4 + r() }));
  const motes = Array.from({ length: 90 }, () => ({ x: r() * W, y: r() * H, s: 1 + r() * 3, v: 0.3 + r(), a: 0.2 + r() * 0.5 }));
  const startsOf = [b.sprint, b.car, b.jet, b.iss, b.probe].map((x) => x.end - 1.25); // run start of each shot
  const Rs = startsOf;
  const TR = [0, b.car.start + 0.1, b.jet.start + 0.1, b.iss.start + 0.1, b.probe.start + 0.1, b.city.start + 0.1, b.end.start + 0.25]; // zoom midpoints
  const ZW = 0.45; // half-width of a zoom
  const P = [SPAN / D[0], SPAN / D[1], SPAN / D[2], SPAN / D[3], SPAN / D[4], SPAN / D[5], SPAN / D[0]];
  const pOf = (t) => kfLog(t, P.flatMap((p, i) => (i === 0 ? [[0, p]] : [[TR[i] - ZW, P[i - 1], 'linear'], [TR[i] + ZW, p, 'inOut']])));
  const shotOf = (t) => { let k = 0; for (let i = 1; i < TR.length; i++) if (t >= TR[i]) k = i; return k; };
  const bgAlpha = (t, id) => { // cross-fade of the settings
    let a = 0; const k = shotOf(t);
    for (let i = 0; i < BG.length; i++) {
      if (BG[i] !== id) continue;
      const on = i === 0 ? 1 : smooth(TR[i] - ZW, TR[i] + ZW, t), off = i + 1 < BG.length ? 1 - smooth(TR[i + 1] - ZW, TR[i + 1] + ZW, t) : 1;
      if (BG[i] === (BG[i - 1] ?? -1)) { a = Math.max(a, off * (t >= TR[i] - ZW ? 1 : 0)); continue; }
      a = Math.max(a, on * off);
    }
    return a;
  };
  // world position (m) of the object of shot k
  const posOf = (k, t) => V[k] * Math.max(0, t - Rs[k]);
  const sx = (m, t) => XS + m * pOf(t);
  const timerOf = (t) => { const k = shotOf(t); if (k === 6) return 0; if (k === 5) return clamp(t - Rs[4], 0, 393000 / V[4]); return clamp(t - Rs[k], 0, 1); };
  const flagT = (k) => (k < 5 ? Rs[k] + D[k] / V[k] : Rs[4] + D[5] / V[4]); // moment the object reaches flag k

  // ------------- settings -------------
  const grad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); c.fillStyle = g; };
  function stadium(c, t, a) {
    c.save(); c.globalAlpha = a;
    grad(c, 0, LY + 20, [[0, '#1E1546'], [0.55, '#7B3C7A'], [1, '#F08A55']]); c.fillRect(-40, -40, W + 80, LY + 60);
    // the far stand with lit seats
    c.fillStyle = '#1A1230'; c.beginPath(); c.moveTo(-40, LY - 40); c.lineTo(-40, LY - 330); c.lineTo(W + 40, LY - 250); c.lineTo(W + 40, LY - 40); c.fill();
    const q = K.rng(3); c.fillStyle = 'rgba(255,214,150,0.55)';
    for (let i = 0; i < 260; i++) { const x = ((q() * 1300 - t * 14 * (0.4 + q())) % 1300 + 1300) % 1300 - 100, y = LY - 60 - q() * 230 + (x / W) * 40; c.fillRect(x, y, 5, 4); }
    for (const x of [200, 880]) { // floodlights
      c.fillStyle = '#120C24'; c.fillRect(x - 6, LY - 520, 12, 480); c.fillRect(x - 60, LY - 600, 120, 70);
      K.glow(c, x, LY - 565, 330, '#FFE7B8', 0.55);
      c.fillStyle = '#FFF3D6'; for (let i = 0; i < 6; i++) c.fillRect(x - 54 + (i % 3) * 38, LY - 592 + Math.floor(i / 3) * 30, 28, 22);
    }
    grad(c, LY, LY + 380, [[0, '#B8442C'], [1, '#8A2E22']]); c.fillRect(-40, LY, W + 80, 380);
    c.fillStyle = '#1D3A24'; c.fillRect(-40, LY + 380, W + 80, H);
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 5;
    for (const y of [LY + 80, LY + 180, LY + 280]) { c.beginPath(); c.moveTo(-40, y); c.lineTo(W + 40, y); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,0.6)'; const off = (t * 150) % 240;
    for (let x = -240 + off; x < W + 40; x += 240) c.fillRect(x, LY + 4, 6, 70);
    c.restore();
  }
  function desert(c, t, a) {
    c.save(); c.globalAlpha = a;
    grad(c, 0, LY + 40, [[0, '#1B2750'], [0.5, '#B0577A'], [0.82, '#F5A56A'], [1, '#FFD9A0']]); c.fillRect(-40, -40, W + 80, LY + 80);
    K.glow(c, 760, LY - 90, 520, '#FFE2B0', 0.8); c.fillStyle = '#FFF0CF'; c.beginPath(); c.arc(760, LY - 90, 70, 0, 7); c.fill();
    for (const [amp, col, base, spd, ph] of [[70, '#8A4A63', LY - 40, 6, 0.6], [100, '#6A3558', LY - 10, 14, 2.2]]) {
      c.fillStyle = col; c.beginPath(); c.moveTo(-40, LY + 40);
      for (let x = -40; x <= W + 40; x += 20) c.lineTo(x, base - amp * (0.5 + 0.5 * Math.sin((x + t * spd) * 0.004 + ph) * Math.sin((x + t * spd) * 0.0017 + ph * 2)));
      c.lineTo(W + 40, LY + 40); c.fill();
    }
    grad(c, LY, LY + 360, [[0, '#2D2B38'], [1, '#17161E']]); c.fillRect(-40, LY, W + 80, 360);
    c.fillStyle = '#D79A5E'; c.fillRect(-40, LY + 360, W + 80, 4); grad(c, LY + 360, H, [[0, '#C98A55'], [1, '#7E4B33']]); c.fillRect(-40, LY + 364, W + 80, H);
    c.fillStyle = '#FFE6A8'; const off = (t * 700) % 300; for (let x = -300 + off; x < W + 40; x += 300) c.fillRect(x, LY + 175, 170, 10);
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(-40, LY + 4, W + 80, 5);
    c.restore();
  }
  function sky(c, t, a) {
    c.save(); c.globalAlpha = a;
    grad(c, 0, H, [[0, '#0A4FA6'], [0.45, '#3C95DA'], [0.85, '#A9DBF6']]); c.fillRect(-40, -40, W + 80, H + 80);
    K.glow(c, 880, 330, 520, '#FFFFFF', 0.45);
    for (const k of clouds) { // far wisps and a sea of cloud far below
      const x = ((k.x - t * 90 * k.v + 4000) % 1500) - 200, y = 160 + k.y * 1500;
      c.fillStyle = `rgba(255,255,255,${0.12 + 0.18 * k.v / 1.4})`;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x + i * 70 * k.s, y + Math.sin(i) * 12, 150 * k.s, 30 * k.s, 0, 0, 7); c.fill(); }
    }
    grad(c, LY + 230, H, [[0, 'rgba(240,248,255,0)'], [0.25, 'rgba(240,248,255,0.95)'], [1, '#FFFFFF']]); c.fillRect(-40, LY + 230, W + 80, H);
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 3; // streaks that show the speed
    for (let i = 0; i < 12; i++) { const y = LY - 400 + ((i * 197) % 800), x = ((i * 331 - t * 1600 * (0.5 + (i % 3) * 0.3)) % 1400 + 1400) % 1400 - 160; c.globalAlpha = a * 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 140, y); c.stroke(); }
    c.restore();
  }
  function space(c, t, a) {
    c.save(); c.globalAlpha = a;
    grad(c, 0, H, [[0, '#010208'], [1, '#070C24']]); c.fillRect(-40, -40, W + 80, H + 80);
    c.save(); c.translate(-((t * 60) % W), 0); c.drawImage(stars, 0, 0); c.drawImage(stars, W, 0); c.restore();
    // the Earth's curve, lit from the right, cloud bands sliding by
    const cx = 480, cy = 3480, R = 2330;
    K.glow(c, cx, cy, R + 260, '#4FA3FF', 0.55);
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
    grad(c, 1150, 1700, [[0, '#2C7BD0'], [0.2, '#16508F'], [1, '#0A2A55']]); c.fillRect(0, 1100, W, 800);
    const q = K.rng(4); c.fillStyle = 'rgba(255,255,255,0.42)';
    for (let i = 0; i < 26; i++) { const x = ((q() * 1700 - t * 260 * (0.5 + q())) % 1700 + 1700) % 1700 - 300, y = 1190 + q() * 400, w = 160 + q() * 340; c.beginPath(); c.ellipse(x, y, w, 8 + q() * 20, 0, 0, 7); c.fill(); }
    c.restore();
    c.strokeStyle = 'rgba(150,215,255,0.9)'; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, R + 2, Math.PI * 1.2, Math.PI * 1.8); c.stroke();
    c.restore();
  }
  function sunScene(c, t, a) {
    c.save(); c.globalAlpha = a;
    grad(c, 0, H, [[0, '#0B0306'], [1, '#2A0D08']]); c.fillRect(-40, -40, W + 80, H + 80);
    const cx = 1400, cy = 1700, R = 1000;
    K.glow(c, cx, cy, R * 1.9, '#FF7A28', 0.7); K.glow(c, cx, cy, R * 1.35, '#FFC060', 0.5);
    c.save(); c.globalCompositeOperation = 'lighter'; // streamers of corona
    for (let i = 0; i < 9; i++) { const an = Math.PI * (1.02 + i * 0.065) + Math.sin(t * 0.6 + i) * 0.015, len = 700 + 300 * Math.sin(i * 2.1 + t * 0.7); const g = c.createLinearGradient(cx + Math.cos(an) * R, cy + Math.sin(an) * R, cx + Math.cos(an) * (R + len), cy + Math.sin(an) * (R + len)); g.addColorStop(0, 'rgba(255,190,110,0.5)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.strokeStyle = g; c.lineWidth = 60; c.beginPath(); c.moveTo(cx + Math.cos(an) * R, cy + Math.sin(an) * R); c.lineTo(cx + Math.cos(an) * (R + len), cy + Math.sin(an) * (R + len)); c.stroke(); }
    c.restore();
    const g = c.createRadialGradient(cx - 200, cy - 250, 60, cx, cy, R); g.addColorStop(0, '#FFF4C8'); g.addColorStop(0.55, '#FFC24A'); g.addColorStop(0.9, '#F2751C'); g.addColorStop(1, '#C94512');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip(); c.fillStyle = 'rgba(160,50,0,0.35)'; // granulation drifting
    for (const m of motes) { const x = ((m.x - t * 40 * m.v) % W + W) % W; c.beginPath(); c.arc(x, 900 + m.y * 0.6, 8 + m.s * 7, 0, 7); c.fill(); } c.restore();
    c.save(); c.strokeStyle = 'rgba(255,120,40,0.85)'; c.lineWidth = 14; c.lineCap = 'round'; // a prominence
    const px = 800, py = cy - Math.sqrt(R * R - (px - cx) ** 2); c.beginPath(); c.moveTo(px - 60, py + 20); c.bezierCurveTo(px - 70, py - 150 - 20 * Math.sin(t * 2), px + 150, py - 150, px + 120, py + 10); c.stroke(); c.restore();
    c.fillStyle = 'rgba(255,200,120,0.8)'; for (const m of motes.slice(0, 40)) { const x = ((m.x - t * 700 * m.v) % W + W) % W; c.fillRect(x, 120 + m.y * 0.9 % 1300, 3 + m.v * 4, 2); }
    c.restore();
  }

  // ------------- the things that move -------------
  function sprinter(c, x, y, p, t, a) { // drawn in metres: 1.75 m tall at the lane's true scale
    if (p * 1.75 < 5 || a <= 0) return;
    const ph = t * 2 * Math.PI * 4.3, lean = 0.28, hip = [0, -0.95];
    const limb = (x0, y0, ang, len) => [x0 + Math.sin(ang) * len, y0 + Math.cos(ang) * len];
    c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(p, p); c.lineCap = 'round'; c.lineJoin = 'round';
    c.translate(0, -0.03 * Math.abs(Math.sin(ph)));
    const leg = (s, col) => { const th = Math.sin(ph + s) * 0.95, kn = 0.5 + 0.9 * Math.max(0, Math.sin(ph + s + 1.4)), k = limb(hip[0], hip[1], th, 0.46), f = limb(k[0], k[1], th - kn, 0.46);
      c.strokeStyle = col; c.lineWidth = 0.15; c.beginPath(); c.moveTo(...hip); c.lineTo(...k); c.stroke(); c.lineWidth = 0.1; c.beginPath(); c.moveTo(...k); c.lineTo(...f); c.lineTo(f[0] + 0.14, f[1] + 0.02); c.stroke(); };
    const sh = [hip[0] + Math.sin(lean) * 0.58, hip[1] - Math.cos(lean) * 0.58];
    const arm = (s, col) => { const th = -Math.sin(ph + s) * 1.0, e = limb(sh[0], sh[1], th, 0.3), h = limb(e[0], e[1], th + 1.5, 0.28);
      c.strokeStyle = col; c.lineWidth = 0.09; c.beginPath(); c.moveTo(...sh); c.lineTo(...e); c.lineTo(...h); c.stroke(); };
    leg(Math.PI, '#F7EFFA'); arm(0, '#F7EFFA');
    c.strokeStyle = '#F7EFFA'; c.lineWidth = 0.24; c.beginPath(); c.moveTo(...hip); c.lineTo(...sh); c.stroke();
    c.fillStyle = '#F7EFFA'; c.beginPath(); c.arc(sh[0] + 0.1, sh[1] - 0.15, 0.115, 0, 7); c.fill();
    c.strokeStyle = '#FF6A2B'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(hip[0] + 0.1, hip[1]); c.lineTo(sh[0] + 0.08, sh[1]); c.stroke();
    leg(0, '#B9A9D6'); arm(Math.PI, '#B9A9D6');
    c.restore();
  }
  const carBody = (() => { // side view, 1 unit long, nose right, wheels at y 0
    const p = new Path2D(); p.moveTo(-0.5, -0.1); p.bezierCurveTo(-0.5, -0.17, -0.46, -0.2, -0.4, -0.2); p.bezierCurveTo(-0.3, -0.24, -0.2, -0.33, -0.05, -0.335); p.bezierCurveTo(0.08, -0.34, 0.14, -0.3, 0.2, -0.25);
    p.bezierCurveTo(0.3, -0.2, 0.42, -0.18, 0.49, -0.13); p.lineTo(0.5, -0.07); p.lineTo(0.47, -0.035); p.lineTo(-0.47, -0.035); p.lineTo(-0.5, -0.06); p.closePath(); return p;
  })();
  function car(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(0, 0.012, 0.52, 0.02, 0, 0, 7); c.fill();
    c.fillStyle = '#0D1F5E'; c.fill(carBody);
    c.save(); c.clip(carBody); const gg = c.createLinearGradient(0, -0.34, 0, -0.03); gg.addColorStop(0, 'rgba(120,170,255,0.55)'); gg.addColorStop(0.5, 'rgba(120,170,255,0)'); gg.addColorStop(1, 'rgba(0,0,0,0.5)'); c.fillStyle = gg; c.fillRect(-0.6, -0.4, 1.2, 0.4);
    c.fillStyle = '#05080F'; c.beginPath(); c.moveTo(-0.12, -0.12); c.lineTo(0.06, -0.12); c.bezierCurveTo(0.12, -0.2, 0.16, -0.22, 0.2, -0.24); c.lineTo(0.05, -0.29); c.bezierCurveTo(-0.02, -0.3, -0.1, -0.26, -0.12, -0.12); c.fill(); // glass
    c.strokeStyle = '#05080F'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(-0.46, -0.1); c.lineTo(0.48, -0.1); c.stroke();
    c.restore();
    c.fillStyle = '#FFF2C4'; c.beginPath(); c.moveTo(0.46, -0.115); c.lineTo(0.49, -0.1); c.lineTo(0.44, -0.095); c.fill();
    c.fillStyle = '#FF3B2B'; c.fillRect(-0.5, -0.12, 0.03, 0.02);
    for (const wx of [-0.31, 0.31]) { c.fillStyle = '#07070B'; c.beginPath(); c.arc(wx, -0.085, 0.088, 0, 7); c.fill(); c.fillStyle = '#B7C0D0'; c.beginPath(); c.arc(wx, -0.085, 0.055, 0, 7); c.fill(); c.strokeStyle = '#2B3040'; c.lineWidth = 0.012; for (let i = 0; i < 5; i++) { const an = i * 1.2566 + t * 60; c.beginPath(); c.moveTo(wx, -0.085); c.lineTo(wx + Math.cos(an) * 0.055, -0.085 + Math.sin(an) * 0.055); c.stroke(); } }
    c.restore();
  }
  function probe(c, x, y, s, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    K.glow(c, 0.45, 0, 1.1, '#FFB45A', 0.55);
    c.fillStyle = '#C9CDD6'; c.fillRect(-0.45, -0.1, 0.55, 0.2); // bus
    c.fillStyle = '#8D93A1'; c.fillRect(-0.45, -0.1, 0.55, 0.04);
    c.strokeStyle = '#B7BCC8'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(-0.45, 0); c.lineTo(-0.62, 0); c.stroke(); c.beginPath(); c.arc(-0.66, 0, 0.05, 0, 7); c.stroke(); // antenna
    for (const sgn of [-1, 1]) { c.save(); c.translate(-0.05, sgn * 0.1); c.rotate(sgn * 0.08); c.fillStyle = '#17234A'; c.fillRect(-0.18, sgn > 0 ? 0 : -0.46, 0.2, 0.46); c.fillStyle = 'rgba(120,160,255,0.5)'; c.fillRect(-0.16, sgn > 0 ? 0.02 : -0.44, 0.02, 0.42); c.restore(); }
    const g = c.createLinearGradient(0.1, 0, 0.3, 0); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.6, '#FFD890'); g.addColorStop(1, '#FF9A3C');
    c.fillStyle = g; c.beginPath(); c.moveTo(0.1, -0.1); c.lineTo(0.2, -0.38); c.quadraticCurveTo(0.3, -0.4, 0.3, -0.3); c.lineTo(0.3, 0.3); c.quadraticCurveTo(0.3, 0.4, 0.2, 0.38); c.lineTo(0.1, 0.1); c.fill(); // heat shield facing the Sun
    c.restore();
  }
  function trail(c, x, y, len, col, a) { if (a <= 0 || len < 4) return; const g = c.createLinearGradient(x - len, 0, x, 0); g.addColorStop(0, rgba(col, 0)); g.addColorStop(1, rgba(col, a)); c.fillStyle = g; c.fillRect(x - len, y - 5, len, 10); }

  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  let later = [];
  const lab = (...a) => later.push((c) => text(c, ...a));

  function draw(c, t) {
    later = [];
    const p = pOf(t), k = shotOf(t);
    for (let id = 0; id < 5; id++) { const a = bgAlpha(t, id); if (a > 0.004) [stadium, desert, sky, space, sunScene][id](c, t, a); }
    // start line, always at the same screen place
    c.save(); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 5; c.beginPath(); c.moveTo(XS, LY - 150); c.lineTo(XS, LY + 40); c.stroke(); c.restore();

    // each thing, on the lane
    const obj = (i, fn) => { const m = i === 0 && shotOf(t) === 6 ? 0 : posOf(i, t), x = sx(m, t); const fade = i === 0 ? 1 - smooth(TR[1] - ZW, TR[1] + ZW * 0.5, t) + smooth(TR[6] - ZW, TR[6] + ZW, t) : [0, 1, 2, 3, 4].includes(i) ? on(t, TR[i] - ZW * 0.2, 0.3) * (i === 4 ? 1 : 1 - smooth(TR[i + 1] - ZW, TR[i + 1], t)) : 0; if (fade > 0.01 && x < W + 300) fn(x, fade); };
    obj(0, (x, a) => { c.save(); c.globalAlpha = a; sprinter(c, x, LY + 120, 88, t, 1); c.restore(); }); // true size
    obj(1, (x, a) => { trail(c, x - 120, LY + 140, 260 + 100 * Math.sin(t * 20), '#FFE6A8', 0.5 * a); c.save(); c.globalAlpha = a; car(c, x, LY + 135, 330, t); c.restore(); });
    obj(2, (x, a) => { c.save(); c.globalAlpha = a; trail(c, x - 120, LY - 60, 420, '#FFFFFF', 0.45 * a); S.airliner(c, x, LY - 40, 360); c.restore(); });
    obj(3, (x, a) => { c.save(); c.globalAlpha = a; trail(c, x - 70, LY - 20, 520, '#9FD0FF', 0.55 * a); S.station(c, x, LY - 20, 230); c.restore(); });
    obj(4, (x, a) => { const k5 = shotOf(t) >= 5; c.save(); c.globalAlpha = a; trail(c, x - 70, LY, k5 ? 520 : 680, '#FFC878', 0.8 * a); probe(c, x, LY, 210, t); c.restore(); });
    // sprinter dash dust, car spray
    return later;
  }

  function flags(c, t) {
    const k = shotOf(t), show = k < 6 ? 1 : 0;
    for (let i = 0; i < 6; i++) {
      const tf = flagT(i); if (t < tf - 1.3 && i < 5 && false) continue;
      const cur = i === k || (i === 4 && k === 5) || (i === 5 && k === 5);
      const x = sx(D[i], t), px = D[i] * pOf(t);
      if (k >= 6 || x > 1040) continue;
      if (i <= 4 && !(i <= k && t >= tf - 0.0)) { if (i !== k) continue; }
      const act = i === k || (i === 5 && k === 5);
      if (i === 4 && k === 5) { if (px < 130) continue; }
      const popped = on(t, tf - 0.02, 0.25);
      if (act && i <= 4) {
        // the finish flag of the shot being played: it stands there from the start, the big number lands when the thing arrives
        c.save(); c.strokeStyle = C.yellow; c.lineWidth = 6; c.beginPath(); c.moveTo(x, LY + 60); c.lineTo(x, LY - 250); c.stroke();
        c.fillStyle = C.yellow; c.beginPath(); c.moveTo(x, LY - 250); c.lineTo(x - 62, LY - 224); c.lineTo(x, LY - 198); c.fill(); c.restore();
      } else if (i === 5 && k === 5) {
        c.save(); c.strokeStyle = C.yellow; c.lineWidth = 6; c.beginPath(); c.moveTo(x, LY + 60); c.lineTo(x, LY - 250); c.stroke(); c.fillStyle = C.yellow; c.beginPath(); c.moveTo(x, LY - 250); c.lineTo(x - 62, LY - 224); c.lineTo(x, LY - 198); c.fill(); c.restore();
      } else if (t >= tf && px > 28) {
        c.save(); c.strokeStyle = rgba('#FFD426', 0.85); c.lineWidth = 4; c.beginPath(); c.moveTo(x, LY + 40); c.lineTo(x, LY - 100); c.stroke(); c.restore();
        if (px > 150) lab(NAMES[i], x, LY - 112, { font: 'B700', size: 34, track: 1, stroke: 8, alpha: 0.9, fill: '#FFE9A0' });
      }
      if (act && (i <= 4 || i === 5)) {
        const a = popped, lx = clamp(x, 300, 770), pop = 1 + 0.12 * (1 - ease.out(inv(tf, tf + 0.25, t)));
        later.push((cc) => { cc.save(); cc.translate(lx, LY - 300); cc.scale(pop, pop); text(cc, LABEL[i], 0, 0, { font: 'A900', size: 118, fill: C.yellow, stroke: 22, alpha: a, track: -2 }); cc.restore(); });
        lab(NAMES[i], lx, LY - 210 - 0, { font: 'B800', size: 44, track: 2, stroke: 10, alpha: a * 0.95, fill: C.white });
      }
    }
  }

  function overlay(c, t) {
    flags(c, t);
    later.forEach((f) => f(c)); later = [];
    const k = shotOf(t), tm = timerOf(t);
    // the stopwatch: the one reading that never changes meaning
    const run = k < 5 ? clamp(t - Rs[Math.min(k, 4)], 0, 1) : 1;
    const go = k < 5 && t >= Rs[k] && t < Rs[k] + 1;
    text(c, 'IN ONE SECOND', 540, 196, { font: 'B800', size: 50, track: 6, stroke: 12, fill: '#FFE9A0', alpha: k === 5 ? 0 : 1 });
    text(c, 'IN TWO SECONDS', 540, 196, { font: 'B800', size: 50, track: 6, stroke: 12, fill: '#FFE9A0', alpha: k === 5 ? 1 : 0 });
    text(c, `${tm.toFixed(2)} s`, 540, 330, { font: 'A900', size: 150, fill: go ? C.white : C.yellow, stroke: 24, track: -3 });
    c.save(); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(340, 392); c.lineTo(740, 392); c.stroke();
    c.strokeStyle = C.yellow; c.beginPath(); c.moveTo(340, 392); c.lineTo(340 + 400 * (k === 5 ? tm / (393000 / V[4]) : run), 392); c.stroke(); c.restore();
    if (k <= 4) text(c, 'ICONS DRAWN LARGER THAN LIFE', 540, 1330, { font: 'B700', size: 32, track: 2, stroke: 8, fill: '#D6DBEC', alpha: 0.9 });
    if (k === 5) text(c, 'RIYADH', XS, LY + 100, { font: 'B800', size: 40, track: 2, stroke: 9, fill: C.white, align: 'left' });
    text(c, 'SCALE VERTIGO', 540, 1700, { font: 'A900', size: 34, track: 6, stroke: 8, fill: '#FFFFFF', alpha: 0.5 });
  }

  const cues = [{ t: 0, type: 'drone', d: 8, note: 33, gain: 0.5 }];
  Rs.forEach((s, i) => { cues.push({ t: s - 0.05, type: 'whoosh', d: 1.0, peak: 0.55, up: true, lo: 200, hi: 3200 + i * 900, gain: 0.8 }); cues.push({ t: s + 1.0, type: 'impact', size: 0.7 + i * 0.12, gain: 0.8 }); cues.push({ t: s + 1.02, type: 'chime', note: 69 + i * 2, chord: [0, 7, 12], gain: 0.45 }); });
  [1, 2, 3, 4, 5].forEach((i) => cues.push({ t: TR[i] - ZW, type: 'whoosh', d: 0.9, peak: 0.5, up: false, lo: 120, hi: 1800, gain: 0.6 }));
  cues.push({ t: flagT(5), type: 'impact', size: 1.1, gain: 0.9 }, { t: TR[6] - 0.3, type: 'riser', d: 0.9, note: 45, gain: 0.5 });
  const sections = [{ t: 0, pad: 0.5, bass: 0, arp: 0.3, drums: 0 }, { t: Rs[0] - 0.3, pad: 0.8, bass: 0.7, arp: 0.5, drums: 0.5 }, { t: Rs[3] - 0.5, pad: 1, bass: 0.9, arp: 0.7, drums: 0.8 }, { t: b.city.start, pad: 1, bass: 0.6, arp: 0.6, drums: 0.3 }, { t: b.end.start, pad: 0.7, bass: 0, arp: 0.3, drums: 0 }];
  return { draw, overlay, cues, sections, captions: { y: 1476, x: 540, size: 92, max: 880 },
    shutter: (t) => { const dp = Math.abs(Math.log(pOf(t + 0.01) / pOf(t - 0.01))); return dp > 0.3 ? 4 : 1; } };
}

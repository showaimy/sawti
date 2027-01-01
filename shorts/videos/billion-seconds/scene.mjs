// What a million, a billion and a trillion seconds really are.
// Arithmetic (no estimates): 1e6 s / 86,400 = 11.57 days; 1e9 s / 31,557,600 (Julian year) = 31.69 years; 1e12 s = 31,688 years.
// Counting back from early 2027: 31.7 years before is spring 1995; 31,700 years before is about 29,700 BCE, inside the last Ice Age
// (last glacial period, c. 115,000-11,700 years ago, NOAA/USGS). Woolly mammoths lived until c. 4,000 years ago (Wrangel Island; Vartanyan et al. 1993, Nature 362).
// Farming began c. 12,000 years ago (Neolithic, Fertile Crescent): none existed 31,700 years ago.
// Sizes: woolly mammoth shoulder height about 2.8-3.4 m (drawn 3.0 m), adult person 1.75 m, drawn at one scale in the Ice Age shots.
import { Path2D } from '@napi-rs/canvas';
import * as K from '../../engine/lib/core.mjs';
import { silhouette, person } from '../../engine/lib/shapes.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, text } = K;

export default async function ({ timing, beat }) {
  const b = beat, T = timing.duration;
  const r = K.rng(95);
  const on = (t, a, z = 0.3) => smooth(a, a + z, t);
  const between = (t, a, z, b0, b1 = 0.3) => on(t, a, z) * (1 - smooth(b0, b0 + b1, t));
  const snow = Array.from({ length: 120 }, () => ({ x: r() * W, y: r() * H, v: 0.5 + r() * 1.1, s: 1.5 + r() * 3.5, ph: r() * 6 }));
  const dust = Array.from({ length: 40 }, () => ({ x: r() * W, y: 300 + r() * 900, v: 6 + r() * 10, ph: r() * 6 }));
  const lines = Array.from({ length: 9 }, () => ({ n: 6 + Math.floor(r() * 14), ph: r() * 6 }));
  const peaks = Array.from({ length: 30 }, (_, i) => ({ x: i * 70, h: 70 + r() * 160 }));

  // ---- the shots ----
  const SH = [
    { id: 'pc', a: 0, z: b.mil.start - 0.05 },
    { id: 'cal', a: b.mil.start - 0.05, z: b.bil.start - 0.05 },
    { id: 'grow', a: b.bil.start - 0.05, z: b.tril.start - 0.05 },
    { id: 'ice1', a: b.tril.start - 0.05, z: b.mam.start - 0.05 },
    { id: 'ice2', a: b.mam.start - 0.05, z: b.gap.start - 0.05 },
    { id: 'trio', a: b.gap.start - 0.05, z: b.end.start - 0.05 },
    { id: 'pc', a: b.end.start - 0.05, z: b.end.start + 2.75 },
    { id: 'ice2', a: b.end.start + 2.75, z: T - 0.95 },
    { id: 'pc', a: T - 0.95, z: T + 1 },
  ];
  const FN = {};
  const WIPE = 0.38;

  function mammoth(c, x, y, s, ph, { fill = '#3A2A24', rim = '#8E6E58', dir = 1 } = {}) {
    // metres, facing right, ground at y; s = px per metre
    c.save(); c.translate(x, y); c.scale(s * dir, -s);
    const leg = (lx, a, back) => {
      const sw = Math.sin(ph + a) * 0.4, lift = Math.max(0, Math.cos(ph + a)) * 0.12;
      c.beginPath(); c.moveTo(lx - 0.3, 1.5); c.lineTo(lx + 0.3, 1.5); c.lineTo(lx + 0.27 + sw * 0.6, 0.2 - lift + 0.0); c.lineTo(lx + 0.32 + sw, -lift); c.lineTo(lx - 0.36 + sw, -lift); c.lineTo(lx - 0.27 + sw * 0.6, 0.2 - lift); c.closePath();
      c.fillStyle = back ? '#281C18' : fill; c.fill();
    };
    leg(-1.1, 0, true); leg(1.2, Math.PI, true);
    const body = new Path2D();
    body.moveTo(-2.0, 1.4); body.bezierCurveTo(-2.3, 2.5, -1.4, 3.0, -0.3, 3.05); body.bezierCurveTo(0.6, 3.5, 1.6, 3.3, 2.2, 2.9);
    body.bezierCurveTo(2.9, 2.6, 3.0, 1.9, 2.75, 1.4); body.bezierCurveTo(3.0, 0.9, 3.05, 0.5, 2.85, 0.15);
    body.lineTo(2.55, 0.2); body.bezierCurveTo(2.5, 0.7, 2.4, 1.0, 2.2, 1.2); body.lineTo(1.6, 0.95); body.lineTo(1.3, 1.25); body.lineTo(0.7, 0.85); body.lineTo(0.2, 1.2); body.lineTo(-0.4, 0.8); body.lineTo(-0.9, 1.15); body.lineTo(-1.5, 0.85); body.lineTo(-2.0, 1.1); body.closePath();
    c.fillStyle = rim; c.save(); c.translate(0.06, -0.05); c.fill(body); c.restore();
    c.fillStyle = fill; c.fill(body);
    // tusk
    c.strokeStyle = '#EADFC4'; c.lineWidth = 0.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(2.45, 1.95); c.bezierCurveTo(3.2, 1.2, 3.9, 1.3, 4.0, 2.2); c.stroke();
    // trunk
    c.strokeStyle = fill; c.lineWidth = 0.5; c.beginPath(); c.moveTo(2.75, 2.2); c.bezierCurveTo(3.2, 1.6, 3.1, 0.9, 2.95, 0.55); c.stroke();
    c.fillStyle = '#10090A'; c.beginPath(); c.arc(2.5, 2.6, 0.06, 0, 7); c.fill();
    leg(-1.4, Math.PI, false); leg(0.9, 0, false);
    c.restore();
  }
  const furPerson = (c, x, y, s, a = 1) => { silhouette(c, person, x, y, s, { fill: '#1B1420', rim: '#E9B47C', rimSide: -1, rimPx: 3, alpha: a }); };
  function spear(c, x, y, s) { c.strokeStyle = '#1B1420'; c.lineWidth = Math.max(2, 0.05 * s); c.beginPath(); c.moveTo(x + 0.5 * s, y); c.lineTo(x + 0.2 * s, y - 2.3 * s); c.stroke(); }

  // ---- 1995 ----
  FN.pc = (c, u, len) => {
    const push = 1 + 0.09 * ease.out(inv(0, len + 0.6, u)), sh = Math.sin(u * 0.7) * 5;
    c.save(); c.translate(540, 900); c.scale(push, push); c.translate(-540 + sh, -900);
    let g = c.createLinearGradient(0, 0, 0, 1150); g.addColorStop(0, '#1C4A5C'); g.addColorStop(1, '#2F6E6C'); c.fillStyle = g; c.fillRect(-100, -100, W + 200, 1300);
    // window with a dusk sky and a far skyline
    c.fillStyle = '#EFE6D2'; c.fillRect(60, 500, 280, 400);
    g = c.createLinearGradient(0, 515, 0, 885); g.addColorStop(0, '#3B4C8A'); g.addColorStop(1, '#F0A56B'); c.fillStyle = g; c.fillRect(74, 514, 252, 372);
    c.fillStyle = '#1A1F3C'; for (let i = 0; i < 7; i++) c.fillRect(74 + i * 38, 800 - ((i * 37) % 70), 30, 90);
    c.fillStyle = '#FFD98A'; for (let i = 0; i < 16; i++) c.fillRect(80 + ((i * 53) % 230), 800 + ((i * 29) % 70), 6, 8);
    c.fillStyle = '#EFE6D2'; c.fillRect(196, 514, 8, 372); c.fillRect(74, 696, 252, 8);
    // the desk
    g = c.createLinearGradient(0, 1080, 0, 1300); g.addColorStop(0, '#8A5E3C'); g.addColorStop(1, '#4E3222'); c.fillStyle = g; c.fillRect(-100, 1090, W + 200, 900);
    c.fillStyle = '#C08A5C'; c.fillRect(-100, 1086, W + 200, 10);
    // the computer: a beige tower, a monitor that sticks out the back
    c.fillStyle = '#CFC7B1'; c.fillRect(840, 690, 150, 396); c.fillStyle = '#AFA78F'; c.fillRect(840, 690, 12, 396);
    c.fillStyle = '#7B7463'; c.fillRect(862, 740, 100, 10); c.fillRect(862, 770, 100, 6); c.fillStyle = '#3A362D'; c.fillRect(870, 860, 86, 8);
    c.fillStyle = '#55D27A'; c.beginPath(); c.arc(950, 1040, 5, 0, 7); c.fill();
    c.fillStyle = '#D8D0BC'; c.beginPath(); c.roundRect(250, 540, 560, 470, 26); c.fill();
    c.fillStyle = '#B9B19A'; c.beginPath(); c.roundRect(250, 540, 560, 22, 12); c.fill();
    c.fillStyle = '#B5AD96'; c.beginPath(); c.moveTo(400, 1010); c.lineTo(660, 1010); c.lineTo(700, 1086); c.lineTo(360, 1086); c.closePath(); c.fill();
    c.fillStyle = '#05140C'; c.beginPath(); c.roundRect(300, 590, 460, 350, 36); c.fill();
    const tl = u * 2, flick = 0.94 + 0.06 * Math.sin(u * 37);
    c.save(); c.beginPath(); c.roundRect(300, 590, 460, 350, 36); c.clip();
    c.globalAlpha = 0.55 * flick; c.fillStyle = '#4BE382';
    lines.forEach((l, i) => { const w = l.n * 19 * smooth(0, 1, tl - i * 0.35); c.fillRect(332, 622 + i * 22, Math.min(w, 390), 8); });
    c.globalAlpha = flick; text(c, '1995', 530, 790, { font: 'A900', size: 150, fill: '#6BFF9E', shadow: 26 });
    if (Math.floor(u * 2.2) % 2 === 0) { c.fillStyle = '#6BFF9E'; c.fillRect(640, 880, 54, 14); }
    c.restore();
    K.glow(c, 530, 770, 520, '#3BE37F', 0.22);
    // keyboard and mouse
    c.fillStyle = '#CFC7B1'; c.beginPath(); c.moveTo(290, 1186); c.lineTo(760, 1186); c.lineTo(790, 1110); c.lineTo(320, 1110); c.closePath(); c.fill();
    c.fillStyle = '#8F8873'; for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) c.fillRect(338 + i * 36 - j * 8, 1124 + j * 20, 26, 12);
    c.fillStyle = '#CFC7B1'; c.beginPath(); c.roundRect(830, 1130, 46, 64, 16); c.fill();
    // a kid, seen from behind, leaning in
    const bob = Math.sin(u * 2.4) * 5, lean = ease.out(inv(0.2, 2.5, u)) * 20;
    c.fillStyle = '#17132B';
    c.beginPath(); c.ellipse(170 + lean * 0.6, 1400, 168, 150, 0, Math.PI, 0); c.lineTo(338 + lean * 0.6, 1500); c.lineTo(2, 1500); c.fill();
    c.beginPath(); c.arc(168 + lean, 1220 + bob, 72, 0, 7); c.fill();
    c.fillStyle = '#2A2350'; c.beginPath(); c.arc(168 + lean, 1212 + bob, 66, Math.PI, 0); c.fill();
    c.fillStyle = 'rgba(107,255,158,0.18)'; c.beginPath(); c.ellipse(200 + lean, 1260 + bob, 50, 30, 0.3, 0, 7); c.fill();
    c.restore();
  };

  // ---- 11.6 days ----
  FN.cal = (c, u, len) => {
    const zoom = 1 + 0.05 * ease.out(inv(0, len, u));
    c.save(); c.translate(540, 900); c.scale(zoom, zoom); c.translate(-540, -900);
    let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#E9D9B8'); g.addColorStop(1, '#C8AE85'); c.fillStyle = g; c.fillRect(-100, -100, W + 200, H + 200);
    c.save(); c.shadowColor = 'rgba(60,30,10,0.45)'; c.shadowBlur = 40; c.shadowOffsetY = 18; c.fillStyle = '#FBF5E6'; c.beginPath(); c.roundRect(90, 560, 900, 840, 22); c.fill(); c.restore();
    c.fillStyle = '#C93A2E'; c.beginPath(); c.roundRect(90, 560, 900, 100, [22, 22, 0, 0]); c.fill();
    c.fillStyle = '#2B1A14'; for (const x of [250, 540, 830]) { c.beginPath(); c.arc(x, 560, 17, 0, 7); c.fill(); }
    text(c, 'DAYS', 540, 632, { font: 'A900', size: 56, fill: '#FFF3D6', track: 8 });
    const X0 = 125, CW = 118, Y0 = 690, RH = 128, prog = 11.6 * ease.inOut(inv(0.45, 3.0, u));
    for (let i = 0; i < 35; i++) {
      const col = i % 7, row = Math.floor(i / 7), x = X0 + col * CW, y = Y0 + row * RH;
      c.strokeStyle = 'rgba(90,60,30,0.25)'; c.lineWidth = 2; c.strokeRect(x, y, CW, RH);
      text(c, String(i + 1), x + 10, y + 40, { font: 'B700', size: 34, fill: '#5A3C26', align: 'left', alpha: i < 31 ? 1 : 0.3 });
      const p = clamp(prog - i, 0, 1);
      if (p > 0) {
        c.save(); c.strokeStyle = '#D6352A'; c.lineWidth = 11; c.lineCap = 'round';
        const a = clamp(p * 2, 0, 1), bb = clamp(p * 2 - 1, 0, 1);
        c.beginPath(); c.moveTo(x + 18, y + 18); c.lineTo(lerp(x + 18, x + CW - 18, a), lerp(y + 18, y + RH - 18, a)); c.stroke();
        if (bb > 0) { c.beginPath(); c.moveTo(x + CW - 18, y + 18); c.lineTo(lerp(x + CW - 18, x + 18, bb), lerp(y + 18, y + RH - 18, bb)); c.stroke(); }
        c.restore();
      }
    }
    c.restore();
  };

  // ---- 31.7 years ----
  const GY = 1130;
  FN.grow = (c, u, len) => {
    const sky = c.createLinearGradient(0, 0, 0, GY), k = inv(0, len, u);
    sky.addColorStop(0, K.mix('#7FB7E6', '#3F2B6E', k)); sky.addColorStop(1, K.mix('#FFE7B0', '#F08A5B', k));
    c.fillStyle = sky; c.fillRect(-40, -40, W + 80, GY + 60);
    const sx = lerp(80, 1000, k), sy = GY - 290 - Math.sin(k * Math.PI) * 520;
    K.glow(c, sx, sy, 420, '#FFD98A', 0.6); c.fillStyle = '#FFF3C8'; c.beginPath(); c.arc(sx, sy, 58, 0, 7); c.fill();
    c.fillStyle = K.mix('#8BA86B', '#3B3A5A', k); c.fillRect(-40, GY, W + 80, 900);
    c.fillStyle = K.mix('#7B9A5B', '#2E2D4A', k); c.fillRect(-40, GY, W + 80, 10);
    const S = 290, figs = [{ x: 190, h: 0.62, age: '0', t: 0.3 }, { x: 420, h: 1.3, age: '8', t: 0.85 }, { x: 650, h: 1.7, age: '16', t: 1.4 }, { x: 870, h: 1.78, age: '32', t: 1.95 }];
    for (const f of figs) {
      const e = ease.outBack(inv(f.t, f.t + 0.5, u));
      if (e <= 0) continue;
      const y = GY + 22, shadowA = 0.3;
      c.fillStyle = `rgba(0,0,0,${shadowA})`; c.beginPath(); c.ellipse(f.x, y - 20, 70 * e, 12, 0, 0, 7); c.fill();
      if (f.h < 1) { // a baby on all fours
        c.save(); c.translate(f.x, y - 20); c.scale(e, e); c.fillStyle = '#1B1420';
        c.beginPath(); c.ellipse(0, -70, 100, 54, 0, 0, 7); c.fill(); c.beginPath(); c.arc(92, -112, 44, 0, 7); c.fill();
        c.fillRect(-72, -60, 22, 62); c.fillRect(56, -60, 22, 62); c.restore();
      } else silhouette(c, person, f.x, y - 20, S * (f.h / 1.75) * e, { fill: '#1B1420', rim: '#FFD7A0', rimPx: 3, rimSide: -1 });
      text(c, f.age === '0' ? 'AGE 0' : f.age, f.x, y + 86, { font: 'A900', size: 50, fill: '#FFF3D6', alpha: clamp(e, 0, 1), stroke: 10 });
    }
  };

  // ---- the Ice Age ----
  function iceSky(c, gy, u) {
    let g = c.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, '#8DB6D2'); g.addColorStop(0.7, '#DCEAF1'); g.addColorStop(1, '#FBF2DC'); c.fillStyle = g; c.fillRect(-40, -40, W + 80, gy + 80);
    K.glow(c, 720, gy - 200, 420, '#FFF0C8', 0.55); c.fillStyle = '#FFF8E2'; c.beginPath(); c.arc(720, gy - 200, 46, 0, 7); c.fill();
  }
  function glacier(c, gy, off, hs = 1) {
    c.fillStyle = '#AFCBE0'; c.beginPath(); c.moveTo(-100, gy);
    for (let i = -2; i < 20; i++) { const p = peaks[((i % 30) + 30) % 30], x = i * 70 - (off % 70); c.lineTo(x, gy - p.h * hs); c.lineTo(x + 35, gy - p.h * hs * 0.5); }
    c.lineTo(W + 100, gy); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-40, gy - 24 * hs, W + 80, 26);
  }
  function ground(c, gy, off) {
    const g = c.createLinearGradient(0, gy, 0, H); g.addColorStop(0, '#F6FAFC'); g.addColorStop(0.3, '#DCE9F0'); g.addColorStop(1, '#8FA9BD'); c.fillStyle = g; c.fillRect(-40, gy, W + 80, H);
  }
  function flakes(c, u, k = 1) {
    c.save(); c.fillStyle = '#FFFFFF';
    for (const f of snow) { c.globalAlpha = 0.6; c.beginPath(); c.arc(((f.x - u * 220 * f.v * k) % (W + 60) + W + 60) % (W + 60) - 30, (f.y + u * 70 * f.v) % H, f.s * 0.6, 0, 7); c.fill(); }
    c.restore();
  }
  FN.ice1 = (c, u, len) => {
    const gy = 1290; iceSky(c, gy, u); glacier(c, gy - 40, u * 20, 1.6); ground(c, gy, u);
    const S = 150 - 6 * u, ph = u * 3.4;
    // low camera tracking a mammoth: its long shadow, snow thrown up by the feet
    c.fillStyle = 'rgba(60,90,120,0.35)'; c.beginPath(); c.ellipse(520, gy + 20, 3.2 * S, 0.3 * S, 0, 0, 7); c.fill();
    mammoth(c, 500 + Math.sin(u) * 12, gy + 10, S, ph);
    c.save(); c.fillStyle = '#FFFFFF'; for (let i = 0; i < 14; i++) { const q = ((u * 1.3 + i * 0.13) % 1); c.globalAlpha = (1 - q) * 0.7; c.beginPath(); c.arc(420 + i * 22 - q * 160, gy + 8 - Math.sin(q * 3) * 40, 5 + q * 8, 0, 7); c.fill(); } c.restore();
    flakes(c, u, 1.5);
  };
  FN.ice2 = (c, u, len) => {
    const gy = 1180; iceSky(c, gy, u); glacier(c, gy - 30, u * 12, 1.2); ground(c, gy, u);
    const S = 78; const drift = u * 18;
    // a far herd crossing, and people of the time on a ridge, at one true scale
    const herd = [{ x: -300 + ((u * 55 + 0) % 1700), s: S * 0.55, y: gy + 6, p: 0 }, { x: -450 + ((u * 55 + 210) % 1700), s: S * 0.6, y: gy + 16, p: 1.2 }];
    for (const m of herd) mammoth(c, m.x, m.y, m.s, u * 3 + m.p, { fill: '#45332C' });
    mammoth(c, 330 - drift * 0.4, gy + 120, S * 1.5, u * 3.1 + 0.6, {});
    const pS = 230 * (S / 78) * 0.55;
    for (const [px, ph2] of [[770, 0], [830, 1.3], [930, 2.1]]) { const yy = gy + 120 + Math.sin(u * 1.8 + ph2) * 2; furPerson(c, px, yy, S * 1.5); }
    spear(c, 770, gy + 120, S * 1.5); spear(c, 920, gy + 120, S * 1.5);
    // a small fire
    K.glow(c, 870, gy + 120, 140, '#FF9A3A', 0.55 + 0.15 * Math.sin(u * 12)); c.fillStyle = '#FFB347'; c.beginPath(); c.moveTo(854, gy + 122); c.quadraticCurveTo(864, gy + 80 + Math.sin(u * 14) * 6, 870, gy + 74); c.quadraticCurveTo(878, gy + 94, 886, gy + 122); c.fill();
    flakes(c, u, 0.8);
  };

  // ---- each zero ----
  FN.trio = (c, u, len) => {
    let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#16202E'); g.addColorStop(1, '#0C1119'); c.fillStyle = g; c.fillRect(-40, -40, W + 80, H + 80);
    const rows = [{ n: '1,000,000', d: '11.6 days', y: 470, col: '#F7C66B', ic: 0 }, { n: '1,000,000,000', d: '31.7 years', y: 720, col: '#FF8B5E', ic: 1 }, { n: '1,000,000,000,000', d: '31,700 years', y: 970, col: '#8FD3FF', ic: 2 }];
    rows.forEach((q, i) => {
      const e = ease.outBack(inv(0.15 + i * 0.7, 0.75 + i * 0.7, u)); if (e <= 0) return;
      c.save(); c.translate((1 - clamp(e, 0, 1)) * 900, Math.sin(u * 2.2 + i) * 9 * clamp(e, 0, 1)); c.globalAlpha = clamp(e, 0, 1);
      c.fillStyle = 'rgba(255,255,255,0.07)'; c.beginPath(); c.roundRect(60, q.y - 110, 940, 210, 28); c.fill();
      c.fillStyle = q.col; c.fillRect(60, q.y - 110, 12, 210);
      text(c, q.n + ' s', 120, q.y - 14, { font: 'A900', size: q.n.length > 12 ? 50 : 64, fill: '#FFFFFF', align: 'left' });
      text(c, '= ' + q.d, 120, q.y + 64, { font: 'A900', size: 58, fill: q.col, align: 'left' });
      c.save(); c.translate(860, q.y + 50);
      if (q.ic === 0) { c.fillStyle = '#FBF5E6'; c.fillRect(-60, -110, 120, 130); c.fillStyle = '#C93A2E'; c.fillRect(-60, -110, 120, 26); c.strokeStyle = '#D6352A'; c.lineWidth = 6; c.beginPath(); c.moveTo(-40, -70); c.lineTo(-10, -30); c.moveTo(-10, -70); c.lineTo(-40, -30); c.stroke(); }
      if (q.ic === 1) silhouette(c, person, 0, 20 - Math.abs(Math.sin(u * 5)) * 6, 90, { fill: '#F3E3D0', rim: '#FF8B5E', rimPx: 2 });
      if (q.ic === 2) mammoth(c, -22, 20, 40, u * 3, { fill: '#D9E6F0', rim: '#8FD3FF' });
      c.restore(); c.restore();
    });
    const pulse = between(u, 2.0, 0.3, 99);
    K.glow(c, 540 + Math.sin(u * 2) * 260, 620, 420, '#FFFFFF', 0.05 + 0.03 * Math.sin(u * 5));
    if (pulse > 0) K.glow(c, 540, 970, 520 + 40 * Math.sin(u * 6), '#8FD3FF', 0.10 * pulse);
    for (let i = 0; i < 40; i++) { const d = dust[i % dust.length]; c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc((d.x + u * d.v * 30) % W, 1200 + ((d.y + u * 60) % 260), 2.6, 0, 7); c.fill(); }
  };

  let later = [];
  const label = (...a) => later.push((c) => text(c, ...a));
  function draw(c, t) {
    later = [];
    const i = SH.findIndex((s) => t >= s.a && t < s.z), s = SH[Math.max(0, i)];
    const next = SH[i + 1], toNext = next ? smooth(s.z - WIPE, s.z, t) : 0;
    const fin = (shot, off) => { c.save(); c.beginPath(); c.rect(off, 0, W, H); c.clip(); c.translate(off, 0); FN[shot.id](c, t - shot.a, shot.z - shot.a); c.restore(); };
    const off = -ease.inOut(toNext) * W;
    fin(s, off);
    if (next && toNext > 0) {
      fin(next, off + W);
      // speed streaks on the whip
      c.save(); c.globalAlpha = 0.5 * Math.sin(Math.PI * toNext); c.strokeStyle = '#fff'; c.lineWidth = 3; for (let k = 0; k < 12; k++) { const y = 200 + k * 135; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.restore();
    }
    K.drawVignette(c, 0.35);

    // ---- words on the picture ----
    const tp = b.hook.start, te = b.end.start;
    const w1 = between(t, 0.3, 0.3, SH[0].z - 0.4, 0.4);
    label('1,000,000,000 s AGO', 540, 330, { font: 'A900', size: 76, fill: C.white, alpha: w1, stroke: 16 });
    label('= 1995', 540, 460, { font: 'A900', size: 130, fill: C.yellow, alpha: w1 * on(t, 2.6, 0.3), stroke: 22 });
    const w2 = between(t, SH[1].a + 0.4, 0.3, SH[2].a - 0.35, 0.3);
    label('1,000,000 s', 540, 330, { font: 'A900', size: 110, fill: '#2B1A14', alpha: w2, stroke: 0 });
    label('= 11.6 DAYS', 540, 440, { font: 'A900', size: 96, fill: '#B32A1F', alpha: w2 * on(t, SH[1].a + 1.7, 0.3) });
    const w3 = between(t, SH[2].a + 0.3, 0.3, SH[3].a - 0.35, 0.3);
    label('1,000,000,000 s', 540, 330, { font: 'A900', size: 90, fill: C.white, alpha: w3, stroke: 18 });
    label('= 31.7 YEARS', 540, 450, { font: 'A900', size: 112, fill: C.yellow, alpha: w3 * on(t, SH[2].a + 1.4, 0.3), stroke: 20 });
    const w4 = between(t, SH[3].a + 0.3, 0.3, SH[4].a + 3.4, 0.4);
    label('1,000,000,000,000 s', 540, 330, { font: 'A900', size: 70, fill: '#12304A', alpha: w4 });
    label('= 31,700 YEARS', 540, 450, { font: 'A900', size: 104, fill: '#0E3F7A', alpha: w4 * on(t, SH[3].a + 1.3, 0.3) });
    const w5 = between(t, b.mam.start + 2.2, 0.3, SH[5].a - 0.4, 0.3);
    label('NO FARMS YET', 540, 380, { font: 'A900', size: 100, fill: '#12304A', alpha: w5 });
    const w6 = between(t, b.end.start + 0.5, 0.3, b.end.start + 2.6, 0.3);
    label('1 BILLION s = 1995', 540, 360, { font: 'A900', size: 76, fill: C.yellow, alpha: w6, stroke: 16 });
    const w7 = between(t, b.end.start + 3.1, 0.3, T - 1.0, 0.3);
    label('1 TRILLION s = THE ICE AGE', 540, 360, { font: 'A900', size: 66, fill: '#0E3F7A', alpha: w7 });
  }
  function overlay(c, t) { later.forEach((f) => f(c)); }

  const cues = [
    { t: 0, type: 'drone', d: 8, note: 33, gain: 0.5 }, { t: 0.05, type: 'whoosh', d: 1.2, peak: 0.6, up: true, lo: 200, hi: 2600, gain: 0.4 },
    ...SH.slice(1, 6).map((s) => ({ t: s.a - 0.1, type: 'whoosh', d: 0.5, peak: 0.6, up: true, lo: 200, hi: 3200, gain: 0.55 })),
    ...Array.from({ length: 12 }, (_, i) => ({ t: SH[1].a + 0.45 + i * 0.22, type: 'tick', gain: 0.35 })),
    { t: SH[2].a + 1.4, type: 'chime', note: 64, chord: [0, 4, 7, 12], gain: 0.5 }, { t: SH[3].a + 1.3, type: 'impact', size: 1.0, gain: 0.7 },
    { t: SH[5].a + 0.2, type: 'pop', pitch: 1.0, gain: 0.5 }, { t: SH[5].a + 0.9, type: 'pop', pitch: 1.2, gain: 0.5 }, { t: SH[5].a + 1.6, type: 'impact', size: 1.2, gain: 0.7 },
    { t: b.end.start + 0.5, type: 'pop', pitch: 1.0, gain: 0.5 }, { t: b.end.start + 3.1, type: 'impact', size: 0.9, gain: 0.6 },
  ];
  const sections = [
    { t: 0, pad: 0.6, bass: 0.4, arp: 0.3, drums: 0.3 }, { t: SH[1].a, pad: 0.8, bass: 0.6, arp: 0.5, drums: 0.5 },
    { t: SH[3].a, pad: 1, bass: 0.7, arp: 0.7, drums: 0.6 }, { t: SH[5].a, pad: 1, bass: 0.8, arp: 0.8, drums: 0.7 }, { t: b.end.start + 2.7, pad: 0.8, bass: 0.3, arp: 0.3, drums: 0.2 },
  ];
  return { draw, overlay, cues, sections, captions: { y: 1476, x: 575, size: 92, max: 830 }, shutter: () => 1 };
}

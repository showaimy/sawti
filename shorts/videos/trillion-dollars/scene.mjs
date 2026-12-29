// One unbroken zoom from a person's waist to three and a half Earths, to true scale.
// A $100 bill is 0.0043 in thick, so $1M = 1.092 m, $1B = 1.092 km, $1T = 1,092 km.
import * as K from '../../engine/lib/core.mjs';
import * as S from '../../engine/lib/shapes.mjs';
import { cloudTexture, drawPlanet, textureFrom } from '../../engine/lib/globe.mjs';

const { W, H, C, clamp, lerp, inv, smooth, ease, kf, kfLog, text, num, rgba } = K;
const PER_M = 1.09220; // metres of stack per million dollars
const DEBT = 40.83e12, R_EARTH = 6.371e6;
const BILLION = PER_M * 1e3, TRILLION = PER_M * 1e6, DEBT_H = (DEBT / 1e6) * PER_M;

export default async function ({ timing, beat }) {
  const [day, night, clouds] = await Promise.all([textureFrom(K.earthImage('earth-blue-marble.jpg')), textureFrom(K.earthImage('earth-night.jpg')), cloudTexture()]);
  const stars = K.makeStars(5, 1100), everest = S.mountain(8200, 8849, 11), ridge = S.mountain(6000, 5200, 5), ridge2 = S.mountain(5200, 4300, 23);
  const b = beat, T = timing.duration, grow = b.billion.start + 0.12, go = b.clouds.start - 0.32, up = b.forty.start - 0.1, lay = b.wrap.start + 0.1, back = b.loop.start + 0.12;

  // ---- the camera and the stack, both in log space ----
  const height = (t) => (t > back ? PER_M : kfLog(t, [
    [grow, PER_M], [grow + 1.75, BILLION, 'inOut'],
    [go, BILLION], [b.clouds.end, 13e3, 'inOut'], [b.space.start + 0.1, 24e3, 'linear'], [b.space.end - 0.1, 135e3, 'inOut'], [b.iss.start + 0.2, 250e3, 'linear'], [b.iss.end - 0.75, TRILLION, 'inOut'],
    [up, TRILLION], [b.forty.end - 0.15, DEBT_H, 'inOut'],
  ]));
  const scale = (t) => kfLog(t, [
    [0, 560], [grow + 0.12, 545, 'linear'], [grow + 2.0, 0.8, 'inOut'],
    [go + 0.05, 0.775, 'linear'], [b.clouds.end + 0.08, 0.066, 'inOut'], [b.space.start + 0.15, 0.036, 'linear'], [b.space.end, 6.4e-3, 'inOut'], [b.iss.start + 0.25, 3.4e-3, 'linear'], [b.iss.end - 0.6, 8.0e-4, 'inOut'],
    [b.debt.start, 7.2e-4, 'linear'], [b.debt.end, 1.5e-4, 'inOut'], [b.forty.end, 2.02e-5, 'inOut'],
    [lay + 0.15, 1.98e-5, 'linear'], [lay + 1.7, 5.15e-5, 'inOut'], [back, 5.35e-5, 'linear'], [T, 560, 'inOut5'],
  ]);
  const ground = (t) => kf(t, [[b.debt.start, 1300], [b.debt.end, 1000, 'inOut'], [b.forty.end, 1108, 'inOut'], [lay + 0.15, 1108], [lay + 1.7, 455, 'inOut'], [back, 440, 'linear'], [back + (T - back) * 0.62, 1300, 'inOut']]);
  let CX = 430, later = []; // both are set again for every moment in draw()
  const label = (_c, ...a) => later.push((c) => text(c, ...a)); // drawn on the sharp overlay, never into the blurred pass
  const centre = (t) => kf(t, [[grow + 0.2, 418], [grow + 1.9, 560, 'inOut'], [back + 0.35, 575], [T - 0.12, 418, 'inOut']]);
  const wrapT = [lay + 0.35, b.wrap.end - 0.15];

  const skyAt = (alt) => K.ramp(alt, [[0, '#EE8B60'], [2500, '#A9608C'], [8000, '#4B4790'], [22e3, '#1C2660'], [55e3, '#0A1130'], [100e3, '#04060F'], [200e3, '#020308']]);
  function sky(c, s, gy) {
    const out = smooth(9e-3, 3.4e-3, s), view = Math.log10(gy / s), k = smooth(2.95, 4.1, view), g = c.createLinearGradient(0, 0, 0, gy);
    const low = [[0, '#0C1233'], [0.4, '#2A2C68'], [0.74, '#7C4A87'], [1, '#F2905F']];
    for (let i = 0; i <= 14; i++) {
      const f = i / 14, a = K.ramp(f, low), z = skyAt(((1 - f) * gy) / s);
      const p = a.match(/\d+/g).map(Number), q = z.match(/\d+/g).map(Number);
      g.addColorStop(f, `rgb(${p.map((v, j) => Math.round(lerp(lerp(v, q[j], k), [2, 3, 8][j], out)))})`);
    }
    c.fillStyle = g; c.fillRect(-40, -40, W + 80, Math.max(gy, 0) + 42);
    if (gy < H) { c.fillStyle = K.mix('#05070F', '#020308', out); c.fillRect(-40, gy, W + 80, H - gy + 40); }
    return k;
  }

  // ---- a city that exists in metres, drawn once and scaled ----
  const city = [0, 1].map((layer) => {
    const m = 1.7, k = K.createCanvas(2000 * m, 230 * m), c = k.getContext('2d'), r = K.rng(31 + layer);
    c.scale(m, m); c.translate(1000, 230);
    for (let x = -1000; x < 1000;) {
      const w = 14 + r() * 34, near = Math.exp(-((x / 520) ** 2)), h = (12 + r() * 60 + (r() > 0.75 ? r() * 90 : 0)) * (0.45 + near * (layer ? 0.75 : 1.15));
      c.fillStyle = layer ? '#0B0F22' : '#2B2650'; c.fillRect(x, -h, w + 1, h);
      if (r() > 0.6) c.fillRect(x + w * 0.4, -h - 7, w * 0.2, 7);
      c.fillStyle = layer ? 'rgba(255,214,130,0.85)' : 'rgba(255,196,140,0.38)';
      for (let yy = 5; yy < h - 3; yy += 4.4) for (let xx = 2.5; xx < w - 3; xx += 4.2) if (r() < 0.34) c.fillRect(x + xx, -yy, 1.7, 2);
      x += w + (r() > 0.8 ? r() * 14 : 0);
    }
    return k;
  });
  const seen = (hMetres, s) => smooth(5, 26, hMetres * s) * (1 - smooth(2600, 5200, hMetres * s));

  function landmark(c, path, x, hM, s, gy, name, sub, a, o = {}) {
    const v = seen(hM, s), sx = CX + x * s;
    if (v <= 0 || sx < -300 || sx > W + 300) return;
    S.silhouette(c, path, sx, gy, s, { fill: '#0B0F24', rim: '#FF9E6B', rimSide: o.side ?? 1, rimPx: 2.5, alpha: v, rule: 'evenodd' });
    if (o.win) S.windows(c, path, sx, gy, s, { ...o.win, h: hM * 0.93, alpha: v });
    if (a > 0) {
      const y = gy - hM * s - 22, k = clamp(a);
      label(c, sub, sx + (o.dx ?? 0), y, { font: 'B800', size: 46, fill: C.white, alpha: k * v, stroke: 9 });
      label(c, name, sx + (o.dx ?? 0), y - 44, { font: 'B700', size: 32, fill: '#D6DBEC', alpha: k * v, track: 1, stroke: 8 });
    }
  }

  // ---- the money ----
  function pile(c, s, gy, hM, t) { // close up: a hundred strapped bundles
    const w = 0.156 * s, h = Math.min(hM * s, gy + 200), x = CX - w / 2, band = 0.010922 * s, r = K.rng(3), g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#4E8F63'); g.addColorStop(0.16, '#BFE6C4'); g.addColorStop(0.5, '#E6F6E4'); g.addColorStop(0.84, '#A9D9B2'); g.addColorStop(1, '#35694A');
    K.glow(c, CX, gy - h * 0.5, Math.max(260, h * 0.8), C.green, 0.2);
    c.fillStyle = g; c.fillRect(x, gy - h, w, h);
    if (band > 1.2) for (let i = 0, y = gy; y > gy - h && i < 1400; i++, y -= band) {
      const j = (r() - 0.5) * band * 0.7;
      c.fillStyle = 'rgba(18,58,34,0.62)'; c.fillRect(x + j, y - 1, w, Math.max(1, band * 0.17));
      c.fillStyle = i % 2 ? '#D9A92C' : '#C89418'; c.fillRect(CX - w * 0.1 + j, y - band, w * 0.2, band * 0.83);
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + j + 2, y - band * 0.62, w - 4, Math.max(0.6, band * 0.1));
    }
    const d = 0.034 * s; // the top bill, seen a little from above
    c.save(); c.translate(CX, gy - h);
    c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2 + d * 0.5, -d); c.lineTo(w / 2 + d * 0.5, -d); c.lineTo(w / 2, 0); c.closePath();
    c.fillStyle = '#CFEBD0'; c.fill(); c.strokeStyle = '#3E7D55'; c.lineWidth = Math.max(1, s * 0.004); c.stroke();
    c.fillStyle = '#5FA377'; c.beginPath(); c.ellipse(d * 0.25, -d / 2, w * 0.13, d * 0.36, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(217,169,44,0.9)'; c.fillRect(w * 0.27, -d * 0.82, w * 0.1, d * 0.62);
    c.restore();
  }
  function beam(c, x, y0, y1, w, a) { // far away: the same stack as a line of light (drawn wider than life)
    if (a <= 0) return;
    c.save(); c.globalAlpha *= a; c.globalCompositeOperation = 'lighter';
    const gw = w * 5, halo = c.createLinearGradient(x - gw, 0, x + gw, 0);
    for (let i = 0; i <= 12; i++) { const u = Math.abs(i / 6 - 1); halo.addColorStop(i / 12, rgba('#1FE07A', 0.36 * (1 - u) ** 2.6)); }
    c.fillStyle = halo; c.fillRect(x - gw, y1, gw * 2, y0 - y1);
    const cap = c.createRadialGradient(x, y1, 0, x, y1, gw);
    for (let i = 0; i <= 6; i++) cap.addColorStop(i / 6, rgba('#1FE07A', 0.36 * (1 - i / 6) ** 2.6));
    c.fillStyle = cap; c.fillRect(x - gw, y1 - gw, gw * 2, gw);
    c.globalCompositeOperation = 'source-over';
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, '#22B765'); g.addColorStop(0.5, '#E9FFF1'); g.addColorStop(1, '#22B765');
    c.fillStyle = g; c.fillRect(x - w / 2, y1, w, y0 - y1);
    c.restore();
  }
  function dollars(c, value, x, y, a, size = 118) { // fixed-width digits, so the counter does not wobble
    if (a <= 0) return;
    const s = '$' + num(Math.round(value)), font = 'B800';
    const cell = (ch, z) => (/\d/.test(ch) ? z * 0.47 : ch === ',' ? z * 0.21 : z * 0.5), total = (z) => [...s].reduce((n, ch) => n + cell(ch, z), 0);
    while (total(size) > 800) size -= 2;
    let px = clamp(x - total(size) / 2, K.TAPE + 34, W - 40 - total(size));
    c.save(); c.globalAlpha *= a; c.font = `${size}px ${font}`; c.textAlign = 'center'; c.lineJoin = 'round';
    for (const pass of [0, 1]) { let q = px; for (const ch of s) { const w = cell(ch, size); if (pass) { c.fillStyle = C.green; c.fillText(ch, q + w / 2, y); } else { c.lineWidth = size * 0.16; c.strokeStyle = 'rgba(4,10,12,0.9)'; c.strokeText(ch, q + w / 2, y); } q += w; } }
    c.restore();
  }
  const tall = (m) => (m < 1000 ? `${num(m, m < 10 ? 2 : 0)} m` : `${num(m / 1000, m < 1e4 ? 2 : 0)} km`);
  const feet = (m) => { const f = m / 0.3048; return f < 100 ? `${Math.floor(f)} ft ${Math.round((f % 1) * 12)} in` : f < 5280 ? `${num(f)} ft` : `${num(f / 5280, f < 52800 ? 1 : 0)} miles`; };

  function draw(c, t) {
    CX = centre(t); later = [];
    const s = scale(t), gy = ground(t), hM = height(t), [sx, sy] = K.shake(t, 0, 16), top = gy - hM * s;
    c.translate(sx, sy);
    const far = sky(c, s, gy), space = smooth(4.4, 5.3, Math.log10(gy / s));
    if (space > 0) { c.save(); c.globalAlpha = space; c.drawImage(stars, 0, 0); c.restore(); }

    // Earth as a ball, once the view is wide enough to see the curve
    const ball = smooth(7.5e-3, 3.2e-3, s);
    if (ball > 0) {
      const R = R_EARTH * s;
      drawPlanet(c, { cx: CX, cy: gy + R, R, tex: day, night, clouds, lon: -1.34 + Math.max(0, t - 23) * 0.05, lat: kf(t, [[b.iss.end, -0.86], [b.forty.end, 0.24, 'inOut']]), light: [-0.74, 0.5, 0.45], ambient: 0.03, gain: 1.05, air: '#5DB4FF', airSize: Math.min(0.035, 26 / R + 0.012), alpha: ball, cloudShift: t * 0.002 });
    }
    // flat ground close up
    const flat = 1 - ball;
    if (flat > 0) {
      c.save(); c.globalAlpha = flat;
      const g = c.createLinearGradient(0, gy, 0, H); g.addColorStop(0, '#191734'); g.addColorStop(0.12, '#0F1127'); g.addColorStop(1, '#04050C');
      c.fillStyle = g; c.fillRect(-20, gy, W + 40, H - gy + 20);
      c.restore();
    }

    // mountains, clouds, airliner
    const mv = seen(8849, s) * flat;
    if (mv > 0) {
      for (const [m, x, col, cap] of [[ridge2, 3800, '#453F7C', '#A79CCB'], [ridge, -9800, '#332F63', '#9088BC'], [everest, -4700, '#1D1D42', '#E9E6FF']]) {
        S.silhouette(c, m.body, CX + x * s, gy, s, { fill: col, rim: '#FFA37A', rimSide: 1, rimPx: 2.5, alpha: mv * 0.98 });
        c.save(); c.globalAlpha = mv; c.translate(CX + x * s, gy); c.scale(s, s); c.fillStyle = cap; c.fill(m.cap); c.restore();
      }
      const la = mv * smooth(b.clouds.start + 0.75, b.clouds.start + 1.0, t) * (1 - smooth(b.space.start + 0.5, b.space.start + 0.9, t));
      const ex = Math.max(CX - 4700 * s, 270), ey = gy - 8849 * s - 24;
      label(c, 'EVEREST', ex, ey - 42, { font: 'B700', size: 32, fill: '#D6DBEC', alpha: la, track: 1, stroke: 8 });
      label(c, '8,849 m', ex, ey, { size: 44, alpha: la, stroke: 9 });
    }
    // city, towers
    for (const [i, k] of city.entries()) {
      const v = smooth(9, 40, 160 * s) * (1 - smooth(500, 1500, 160 * s));
      if (v > 0) { c.save(); c.globalAlpha = v; c.imageSmoothingQuality = 'high'; c.drawImage(k, CX - 1000 * s, gy - 230 * s + 1, 2000 * s, 230 * s); c.restore(); }
    }
    const tl = inv(b.tallest.start - 0.45, b.tallest.start - 0.1, t) * (1 - inv(go + 0.15, go + 0.4, t));
    landmark(c, S.empire, -178, 443, s, gy, 'EMPIRE STATE', '443 m', tl * 0.9, { win: { w: 62, seed: 4, dx: 9, dy: 13 }, side: 1 });
    landmark(c, S.eiffel, 470, 330, s, gy, 'EIFFEL', '330 m', tl * 0.9, { side: -1, dx: -14 });
    landmark(c, S.burj, 245, 828, s, gy, 'BURJ KHALIFA', '828 m', tl, { win: { w: 64, seed: 8, dx: 8, dy: 13, density: 0.55 }, side: -1, dx: 40 });
    // street furniture that rushes past during the first pull-back
    if (s > 0.6) {
      const f = '#0B0E1F';
      S.lamp(c, CX + 4.6 * s, gy, s, f, seen(6, s)); S.tree(c, CX - 7.5 * s, gy, s, 9, f, seen(9, s)); S.tree(c, CX + 13 * s, gy, s, 13, f, seen(13, s)); S.lamp(c, CX - 15 * s, gy, s, f, seen(6, s)); S.tree(c, CX + 24 * s, gy, s, 11, f, seen(11, s));
    }

    // reference lines in the sky
    const line = (alt, name, val, a, col = '#BFD2FF') => {
      const y = gy - alt * s;
      if (a <= 0 || y < 60) return;
      c.save(); c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = 3; c.setLineDash([16, 12]);
      c.beginPath(); c.moveTo(K.TAPE + 14, y); c.lineTo(W, y); c.stroke(); c.restore();
      label(c, name, W - 34, y - 16, { font: 'B700', size: 38, fill: col, align: 'right', alpha: a, track: 1, stroke: 8 });
      label(c, val, W - 34, y + 42, { font: 'B600', size: 36, fill: '#FFFFFF', align: 'right', alpha: a, stroke: 8 });
    };
    line(100e3, 'EDGE OF SPACE', '100 km', smooth(b.space.start + 0.55, b.space.start + 0.8, t) * (1 - smooth(b.iss.start + 0.5, b.iss.start + 0.8, t)));
    const plane = inv(go + 0.75, b.space.end - 0.5, t);
    if (plane > 0 && plane < 1) {
      const px = lerp(-120, W + 200, plane), py = gy - 11e3 * s, a = smooth(0, 0.08, plane) * (1 - smooth(0.92, 1, plane));
      const g = c.createLinearGradient(px - 420, 0, px, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,255,${0.75 * a})`);
      if (py < gy - 90) { c.fillStyle = g; c.fillRect(px - 460, py - 3, 420, 6); S.airliner(c, px, py, 96, '#F4F6FF'); }
    }
    // cloud decks
    const cl = seen(2400, s) * flat;
    if (cl > 0) for (const [x, y, w, a] of puffs) cloud(c, CX + x * s, gy - y * s, w * s, a * cl);

    // the stack itself
    const close = smooth(26, 60, s), wrap = inv(wrapT[0], wrapT[1], t);
    if (close < 1 && t < lay && hM * s > 3) beam(c, CX, gy, Math.max(top, -40), clamp(0.156 * s, 13, 90), 1 - close);
    if (close > 0) pile(c, s, gy, hM, t);
    if (t >= lay && t < T) wind(c, t, s, gy, wrap);
    if (t >= back) { const v = smooth(3e-4, 4e-2, s) * (1 - close); beam(c, CX, gy, Math.max(gy - PER_M * s, -40), 13, v * 0.4); }

    // the space station
    const iv = smooth(b.iss.start + 0.75, b.iss.start + 1.15, t) * (1 - smooth(b.debt.start + 0.2, b.debt.start + 0.9, t));
    if (iv > 0) {
      const p = inv(b.iss.start + 0.7, b.debt.start + 0.9, t), R = R_EARTH * s, rr = R + 415e3 * s, x = lerp(-60, 420, ease.out(p)) + p * 120, dx = x - CX, y = gy + R - Math.sqrt(Math.max(0, rr * rr - dx * dx));
      c.save(); c.globalAlpha = iv * 0.7; c.strokeStyle = '#BFD2FF'; c.lineWidth = 2.5; c.setLineDash([10, 12]); c.beginPath(); c.arc(CX, gy + R, rr, -Math.PI / 2 - 0.3, -Math.PI / 2 + 0.3); c.stroke(); c.restore();
      S.station(c, x, y, 170, iv);
      label(c, 'SPACE STATION', W - 34, gy - 415e3 * s - 46, { font: 'B700', size: 38, fill: '#BFD2FF', align: 'right', alpha: iv, track: 1, stroke: 8 });
      label(c, '415 km', W - 34, gy - 415e3 * s + 2, { font: 'B600', size: 36, align: 'right', alpha: iv, stroke: 8 });
    }

    // the person, for scale
    const pv = smooth(40, 90, s);
    if (pv > 0) {
      const px = CX + 0.70 * s;
      S.silhouette(c, S.person, px, gy, s, { fill: '#0A0C1B', rim: '#7CF5B0', rimSide: -1, rimPx: 5, alpha: pv });
      // dust from the landing
      const du = inv(0, 0.8, t);
      if (du < 1) for (const d of dust) {
        const e = ease.out(du), x = CX + d.x * (70 + e * 330), y = gy - 4 - d.y * e * 70, rr = d.r * (2.2 + e * 2.6), g = c.createRadialGradient(x, y, 0, x, y, rr);
        g.addColorStop(0, `rgba(236,214,224,${0.2 * (1 - du) ** 1.5 * d.a})`); g.addColorStop(1, 'rgba(236,214,224,0)');
        c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, Math.min(rr * 2, gy - y + rr));
      }
    }

    if (flat > 0.02) K.reflect(c, gy, 0.42 * flat);
    // waist line on the person
    const wl = inv(b.waist.start + 1.9, b.waist.start + 2.25, t) * (1 - inv(grow - 0.05, grow + 0.15, t));
    if (wl > 0) { c.save(); c.strokeStyle = C.yellow; c.lineWidth = 5; c.setLineDash([14, 10]); c.globalAlpha = wl; c.beginPath(); c.moveTo(CX + 50, top); c.lineTo(lerp(CX + 50, CX + 0.70 * s + 92, ease.out(wl)), top); c.stroke(); c.restore(); }
    // taller than the tallest building: the gap
    const gp = inv(b.tallest.start + 0.55, b.tallest.start + 0.85, t) * (1 - inv(go, go + 0.2, t));
    if (gp > 0) { const y = gy - 828 * s; c.save(); c.globalAlpha = gp; c.strokeStyle = C.yellow; c.lineWidth = 4; c.setLineDash([12, 9]); c.beginPath(); c.moveTo(CX + 14, y); c.lineTo(lerp(CX + 14, CX + 245 * s, ease.out(gp)), y); c.stroke(); c.restore(); }

    K.drawTape(c, { y0: gy, scale: s, slide: 0, alpha: t < lay ? 1 : t > back ? smooth(1e-3, 2, s) : 1 - inv(lay, lay + 0.4, t) });
  }

  function overlay(c, t) {
    CX = centre(t);
    const s = scale(t), gy = ground(t), hM = height(t), top = gy - hM * s;
    later.forEach((f) => f(c));
    // the question that keeps people watching
    const q = t < grow ? 1 - inv(grow - 0.25, grow, t) : inv(T - 0.3, T - 0.08, t);
    if (q > 0) {
      const y = 168 - 60 * (1 - ease.out(q));
      text(c, 'HOW TALL IS', 594, y, { font: 'A800', size: 58, alpha: q, stroke: 14, track: 1 });
      text(c, '$1 TRILLION?', 594, y + 100, { font: 'A900', size: 104, fill: C.yellow, alpha: q, stroke: 20, track: -2 });
    }
    // readings
    const fv = t < back ? 1 : smooth(200, 480, s);
    const value = (hM / PER_M) * 1e6;
    const shown = t < lay ? 1 : t > back ? smooth(250, 520, s) : 1 - inv(lay, lay + 0.25, t);
    dollars(c, t < go && t > grow + 1.75 ? 1e9 : value, CX - 26 * smooth(60, 400, s), clamp(top - 34 - (s > 60 ? 0.03 * s : 0), 178, H), shown, kf(t, [[grow, 117], [grow + 1.5, 128]]) * (1 + 0.05 * Math.sin(inv(0, 0.4, t) * Math.PI)));
    const showFlag = (t < lay ? inv(b.waist.start + 0.1, b.waist.start + 0.35, t) : 0) * fv;
    if (showFlag > 0) {
      K.drawFlag(c, clamp(top, 230, gy), tall(hM), feet(hM), { alpha: showFlag, to: CX - (s > 60 ? 0.078 * s : 7), size: 58, dy: 74 });
    }
  }

  // The stack swings down to the horizon, then winds around the planet like tape on a ball.
  function wind(c, t, s, gy, p) {
    const R = R_EARTH * s, cy = gy + R, L = DEBT_H * s, tip = ease.inOut(inv(0, 0.2, p)), a = (1 - inv(back - 0.02, back + 0.3, t));
    if (a <= 0) return;
    const laps = L / R, turn = ease.inOut(inv(0.12, 1, p)) * laps, rr = (q) => R + 9 + (q > 6.2832 ? 9 : 0) * smooth(6.2832, 6.6, q);
    const pts = [];
    for (let q = 0; q <= turn; q += 0.02) pts.push([CX + Math.sin(q) * rr(q), cy - Math.cos(q) * rr(q)]);
    pts.push([CX + Math.sin(turn) * rr(turn), cy - Math.cos(turn) * rr(turn)]);
    const rest = L - turn * R, dir = turn + (Math.PI / 2) * tip; // from straight up to flat along the surface
    if (rest > 1) { const [x, y] = pts.at(-1); pts.push([x + Math.sin(dir) * rest, y - Math.cos(dir) * rest]); }
    c.save(); c.globalAlpha = a; c.lineJoin = 'round'; c.lineCap = 'round';
    const stroke = () => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
    c.globalCompositeOperation = 'lighter';
    for (const [w, al] of [[104, 0.014], [86, 0.02], [70, 0.026], [56, 0.036], [43, 0.05], [32, 0.07], [22, 0.1]]) { c.lineWidth = w; c.strokeStyle = rgba('#1FE07A', al); stroke(); }
    c.globalCompositeOperation = 'source-over';
    c.lineWidth = 13; c.strokeStyle = '#25C06B'; stroke(); c.lineWidth = 6; c.strokeStyle = '#EFFFF5'; stroke();
    c.restore();
    const done = inv(wrapT[1] - 0.05, wrapT[1] + 0.5, t);
    if (done > 0 && done < 1) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(C.green, 0.7 * (1 - done) * a); c.lineWidth = 26 * (1 - done) + 2; c.beginPath(); c.arc(CX, cy, R + 14 + done * 170, 0, 7); c.stroke(); c.restore(); }
    const la = smooth(wrapT[1] - 0.35, wrapT[1] - 0.05, t) * a;
    text(c, '1.1 LAPS OF EARTH', CX + 20, gy - 74, { size: 74, fill: C.yellow, alpha: la, stroke: 14 });
  }

  const r = K.rng(9), dust = Array.from({ length: 26 }, () => ({ x: r() * 2 - 1, y: r(), r: 8 + r() * 26, a: 0.4 + r() * 0.6 }));
  const puffs = [[-5200, 3600, 6200, 0.85], [3600, 2900, 5200, 0.9], [900, 5200, 3600, 0.6], [6400, 5700, 6000, 0.8], [-1800, 2300, 3300, 0.75], [-7800, 6200, 5200, 0.7], [2300, 7300, 3000, 0.4], [-3300, 7600, 3600, 0.4], [650, 1900, 1500, 0.6]];
  const sprite = (() => {
    const k = K.createCanvas(700, 260), c = k.getContext('2d'), q = K.rng(77);
    c.filter = 'blur(9px)';
    for (let i = 0; i < 46; i++) { const u = q() * 2 - 1, hh = (1 - u * u) * 95 * (0.4 + q() * 0.6), x = 350 + u * 270, y = 190 - hh * q(), rad = 26 + (1 - Math.abs(u)) * 46 * q() + 14; const g = c.createLinearGradient(0, y - rad, 0, y + rad); g.addColorStop(0, 'rgba(255,236,226,0.55)'); g.addColorStop(1, 'rgba(150,112,170,0.4)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); }
    return k;
  })();
  function cloud(c, x, y, w, a) { if (w < 6 || w > 9000) return; c.save(); c.globalAlpha = clamp(a); c.imageSmoothingQuality = 'high'; c.drawImage(sprite, x - w / 2, y - w * 0.27, w, w * 0.37); c.restore(); }

  // ---- sound ----
  const land = grow + 1.9, cues = [
    { t: 0, type: 'impact', size: 1, gain: 0.9 }, { t: b.waist.start + 0.1, type: 'pop', gain: 0.6 }, { t: b.waist.start + 1.95, type: 'pop', pitch: 1.3, gain: 0.6 },
    { t: grow - 0.1, type: 'whoosh', d: 2.1, peak: 0.72, gain: 1 }, { t: grow, type: 'riser', d: 1.85, note: 50, gain: 0.7 }, { t: land, type: 'impact', size: 1.2, gain: 1 },
    ...[0, 1, 2].map((i) => ({ t: b.tallest.start - 0.4 + i * 0.09, type: 'pop', pitch: 0.9 + i * 0.18, pan: [-0.5, 0.2, 0.6][i], gain: 0.4 })), { t: b.tallest.start + 0.6, type: 'tick', gain: 0.8 },
    { t: b.where.start + 0.4, type: 'riser', d: go - b.where.start - 0.35, note: 45, gain: 0.55 }, { t: go, type: 'impact', size: 0.7, gain: 0.6 },
    { t: go, type: 'whoosh', d: 2.2, peak: 0.5, lo: 240, hi: 3000, gain: 0.8 }, { t: b.space.start + 0.3, type: 'whoosh', d: 1.8, peak: 0.6, lo: 400, hi: 5200, gain: 0.7 }, { t: b.space.start + 0.6, type: 'sonar', note: 81, gain: 0.7 },
    { t: b.space.end - 0.2, type: 'drone', d: 7.6, note: 38, gain: 0.9 }, { t: b.iss.start + 0.85, type: 'pop', pitch: 1.5, pan: 0.4, gain: 0.45 }, { t: b.iss.end - 0.7, type: 'impact', size: 1.1, gain: 0.8 }, { t: b.iss.end - 0.68, type: 'chime', note: 74, chord: [0, 7, 12], gain: 0.7 },
    { t: up - 0.1, type: 'riser', d: b.forty.end - up - 0.1, note: 50, gain: 0.75 }, { t: b.forty.end - 0.18, type: 'impact', size: 1.4, gain: 1 },
    ...Array.from({ length: 16 }, (_, i) => ({ t: up + 0.1 + 1.5 * (i / 16) ** 0.8, type: 'tick', pitch: 0.8 + i * 0.035, gain: 0.5 })),
    { t: wrapT[0] - 0.15, type: 'whoosh', d: 1.1, peak: 0.5, gain: 0.8 }, { t: wrapT[0] + 0.8, type: 'whoosh', d: wrapT[1] - wrapT[0] - 0.6, peak: 0.8, lo: 500, hi: 6500, gain: 0.7 },
    { t: wrapT[1], type: 'impact', size: 0.9, gain: 0.8 }, { t: wrapT[1], type: 'chime', note: 74, gain: 1 }, { t: back + 0.05, type: 'whoosh', d: T - back - 0.04, peak: 0.93, up: false, lo: 200, hi: 6000, gain: 1.1 },
  ];
  const sections = [
    { t: 0, pad: 0.7, bass: 0.5, arp: 0.35, drums: 0 }, { t: grow, pad: 0.8, bass: 0, arp: 0.6, drums: 0 }, { t: land, pad: 1, bass: 1, arp: 0.8, drums: 0.8 },
    { t: b.where.start + 0.3, pad: 1, bass: 0, arp: 0.3, drums: 0 }, { t: go, pad: 1, bass: 1, arp: 1, drums: 1 }, { t: b.iss.end - 0.7, pad: 1, bass: 0.7, arp: 0.7, drums: 0.35 },
    { t: up, pad: 1, bass: 0, arp: 1, drums: 0 }, { t: b.forty.end - 0.18, pad: 1.1, bass: 1, arp: 1, drums: 1 }, { t: back, pad: 0.8, bass: 0, arp: 0.4, drums: 0 },
  ];
  return {
    draw, overlay, cues, sections,
    captions: { y: 1476, x: 575, size: 96, max: 830 },
    shutter: (t) => { const v = Math.abs(Math.log(scale(t + 0.008) / scale(t - 0.008))) / 0.016; return v < 2.5 ? 1 : clamp(Math.ceil(v * 1.5), 3, 14); },
  };
}

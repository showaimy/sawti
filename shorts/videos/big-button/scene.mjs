// Funny, no words, glaze look: Inch wants to press a huge shiny button and is too light. He pushes, then jumps, then bounces higher and higher,
// a fluffy pom-pom puffs fluff at him, a bit of fluff lands on his face... ACHOO! His tape shoots out and presses the button for him, and shiny balls rain down.
// The last picture is the first one. It is a silly cartoon: nothing here is a fact. The sounds are made by engine/audio.py.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import { film } from '../../engine/lib/shots.mjs';
import * as L from '../../engine/lib/looks.mjs';
const { W, H, lerp, inv, ease, rng, clamp, smooth } = K;
const C = L.colours('glaze'), T = 20, GY = 1250, BX = 760, RX = 280, RY = 195, INCH = 290, SOFT = '#3A1450';
const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };
const wash = (c, x, y, w, h, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, h); };
const blink = (t) => { const p = (t + 1.1) % 2.9; return p > 2.75 ? Math.sin(((p - 2.75) / 0.15) * Math.PI) : 0; };
const bump = (t, t0, len) => (t > t0 && t < t0 + len ? Math.sin(Math.PI * (t - t0) / len) : 0);

// ---------- Inch's hops: takeoff, landing, height of the arc, and where from and to ----------
const HOPS = [
  { a: 3.55, b: 4.15, h: 230, x0: BX, x1: BX }, { a: 4.4, b: 5.5, h: 520, x0: BX, x1: BX }, { a: 5.76, b: 7.2, h: 780, x0: BX, x1: BX },
  { a: 7.5, b: 8.9, h: 1000, x0: BX, x1: BX }, { a: 9.2, b: 10.1, h: 380, x0: BX, x1: 215 }, { a: 17.3, b: 18.05, h: 300, x0: 215, x1: BX },
];
const DIP = [[4.15, 4.4, 0.5], [5.5, 5.76, 0.75], [7.2, 7.5, 0.9], [8.9, 9.2, 1]]; // the button sinks while Inch lands on it and pushes off
const SNEEZE = 12.5, DING = 12.63;

/** How far the button is pressed, 0 to 1. */
function pressed(t) {
  if (t < 3) return 0.3 * Math.sin(Math.PI * (t % 1));
  for (const [a, b, A] of DIP) if (t >= a && t < b) return A * Math.sin(Math.PI * (t - a) / (b - a) * 0.5 + 0.0) * (1);
  if (t >= DING && t < 13.4) return clamp(inv(DING, DING + 0.05, t)) * (1 - 0.1 * inv(13.0, 13.4, t));
  if (t >= 13.4 && t < 14.3) return 0.9 * (1 - ease.out(inv(13.4, 13.6, t))) - 0.12 * Math.sin(Math.PI * inv(13.5, 14.3, t)) * 0.3;
  if (t >= 18.05) return 0.3 * Math.sin(Math.PI * ((t - 18.05) % 1)) * smooth(18.05, 18.4, t);
  return 0;
}
const domeTop = (p) => GY - RY * (1 - 0.55 * p);

function inchAt(t) {
  const s = { x: BX, y: domeTop(pressed(t)), squash: 1, arms: 'down', mood: 'happy', look: [0, 0], lean: 0, tape: 0, blink: blink(t), air: 0 };
  if (t < 3.3) { // pushes down on the button, again and again
    const q = t % 1; s.squash = 1 - 0.22 * Math.sin(Math.PI * q); s.mood = 'puzzled'; s.arms = [0.5, -0.5 - 0.3 * Math.sin(Math.PI * q)]; s.lean = 0.05 * Math.sin(Math.PI * q); s.look = [0, 0.7]; s.y = domeTop(pressed(t));
    if (t > 2.3) { s.mood = 'proud'; s.arms = 'hips'; s.squash = 1; s.look = [0.2, -0.3]; }
    if (t > 2.9) { s.mood = 'amazed'; s.arms = 'up'; s.squash = 1 + 0.08 * bump(t, 2.9, 0.4); }
    return s;
  }
  const hop = HOPS.findIndex((h, i) => t >= h.a && t < h.b);
  if (hop >= 0) {
    const h = HOPS[hop], u = inv(h.a, h.b, t), e = hop === 4 ? ease.inOut(u) : u;
    s.x = lerp(h.x0, h.x1, e); const top = h.x0 === BX ? domeTop(0) : GY; s.y = lerp(h.x0 === BX ? top : GY, h.x1 === BX ? domeTop(0) : GY, e) - 4 * h.h * u * (1 - u);
    s.air = 4 * u * (1 - u); s.squash = 1 + 0.16 * Math.sin(Math.PI * u) * (1 - u * 0.4); s.mood = 'amazed'; s.arms = 'up'; s.lean = hop === 4 ? 0.15 : 0.04 * Math.sin(u * 12); s.look = [0, 0.4];
    if (u > 0.8 && hop < 4) s.squash = 1 - 0.1 * inv(0.8, 1, u);
    return s;
  }
  for (const [a, b, A] of DIP) if (t >= a && t < b) { s.squash = 0.72 - 0.05 * A; s.y = domeTop(pressed(t)); s.arms = 'down'; s.mood = 'amazed'; return s; }
  if (t >= 3.3 && t < 3.55) { s.squash = 1 - 0.3 * ease.out(inv(3.3, 3.55, t)); s.arms = [0.5, -0.5]; s.mood = 'proud'; s.y = domeTop(0); return s; }
  if (t >= 10.1 && t < SNEEZE) { // dizzy on the floor, then a bit of fluff, then a sneeze building up
    s.x = 215; s.y = GY; s.lean = 0;
    if (t < 10.7) { const k = Math.exp(-(t - 10.1) * 6); s.squash = 1 - 0.26 * k * Math.cos((t - 10.1) * 22); s.mood = 'scared'; s.arms = [0.7, -0.7]; s.lean = 0.12 * Math.sin((t - 10.1) * 7) * (1 - inv(10.1, 10.7, t)); s.look = [Math.sin(t * 9) * 0.8, Math.cos(t * 9) * 0.6]; }
    else if (t < 11.1) { s.mood = 'puzzled'; s.look = [0, 0.1]; s.arms = 'down'; }
    else { const k = inv(11.1, 12.45, t); s.mood = 'amazed'; s.blink = k > 0.7 ? Math.min(1, (k - 0.7) * 4) : s.blink; s.squash = 1 + 0.2 * ease.in(k) + 0.015 * Math.sin(t * 40); s.lean = -0.16 * ease.in(k); s.arms = [0.9 + 0.5 * k, -0.9 - 0.5 * k]; s.look = [0, 0.3]; }
    return s;
  }
  if (t >= SNEEZE && t < 14.6) { // ACHOO
    s.x = 215; s.y = GY; const k = t - SNEEZE;
    s.mood = 'amazed'; s.blink = k < 0.9 ? 1 : 0; s.arms = [0.6, -0.6]; s.squash = 1 - 0.18 * Math.exp(-k * 8); s.lean = 0.2 * Math.exp(-k * 7) - 0.05;
    const reach = 235;
    s.tape = k < 0.12 ? reach * ease.out(inv(0, 0.12, k)) : k < 0.85 ? reach : k < 1.0 ? reach * (1 - ease.in(inv(0.85, 1.0, k))) : 0;
    if (t > 13.3) { s.blink = 0; s.mood = 'amazed'; s.arms = 'up'; s.look = [0.6, -0.6]; s.squash = 1 + 0.05 * bump(t, 13.3, 0.5); }
    if (t > 14.0) { s.mood = 'happy'; }
    return s;
  }
  if (t >= 14.6 && t < 17.3) { // dances to the falling balls
    const q = (t - 14.6) / 0.48, up = Math.abs(Math.sin(Math.PI * q));
    s.x = 215 + 22 * Math.sin(t * 3.3); s.y = GY - 60 * up; s.squash = 1 + 0.1 * up - 0.14 * Math.exp(-((q % 1)) * 6); s.mood = 'happy'; s.arms = [1.3 + 1.2 * (Math.sin(Math.PI * q) > 0), -1.3 - 1.2 * (Math.sin(Math.PI * q) < 0)]; s.lean = 0.12 * Math.sin(Math.PI * q); s.look = [0.5, -0.5];
    if (t > 16.7) { s.mood = 'proud'; s.arms = 'hips'; s.y = GY; s.lean = 0; s.look = [0.9, 0]; s.squash = 1 - 0.1 * bump(t, 16.85, 0.45); }
    return s;
  }
  // back on the button, pushing again: the same picture as the first
  const q = (t - 18.05) % 1; s.squash = 1 - 0.22 * Math.sin(Math.PI * q); s.mood = 'puzzled'; s.arms = [0.5, -0.5 - 0.3 * Math.sin(Math.PI * q)]; s.lean = 0.05 * Math.sin(Math.PI * q); s.look = [0, 0.7];
  s.squash -= 0.3 * Math.exp(-(t - 18.05) * 9) * (t < 18.6 ? 1 : 0); s.y = domeTop(pressed(t));
  return s;
}

// ---------- the balls that rain down ----------
const RAIN = (() => { const r = rng(17), cols = [C.pink, C.egg, C.mint, C.lilac, C.petrol, '#E58A2E', '#F6A9CC'], a = []; for (let i = 0; i < 26; i++) { const x = 40 + r() * 1000; a.push({ t0: 12.72 + i * 0.105 + r() * 0.04, x: i % 5 === 2 ? 120 + r() * 120 : x, r: 26 + r() * 22, col: cols[i % 7], note: [72, 74, 76, 79, 81, 84][Math.floor(r() * 6)] }); } return a; })();
const ground = (x, p = 0) => { const d = (x - BX) / RX; return Math.abs(d) < 0.92 ? GY - RY * (1 - 0.55 * p) * Math.sqrt(1 - d * d) : GY; };
function ballAt(b, t) { // a drop, then bounces that get lower; returns { y, hits: [times of landing] }
  const g = 2700, top = -450, gr = ground(b.x) - b.r; let age = t - b.t0; if (age < 0) return { y: -9999, hits: [] };
  let t1 = Math.sqrt(2 * (gr - top) / g), v = g * t1, at = 0, e = 0.56; const hits = [b.t0 + t1];
  if (age < t1) return { y: top + 0.5 * g * age * age, hits: age >= t1 ? hits : [] };
  age -= t1; at = t1; let y = gr;
  for (let i = 0; i < 6; i++) { v *= e; const d = (2 * v) / g; if (age < d) { const u = age; y = gr - (v * u - 0.5 * g * u * u); return { y, hits }; } age -= d; hits.push(b.t0 + at + d); at += d; }
  return { y: gr, hits };
}
const pop = (b, t) => { const k = smooth(16.7, 17.15, t - (b.t0 - 12.72) * 0.02); return 1 - k; };

// ---------- drawing ----------
const sprites = {};
function build() {
  sprites.wall = L.sprite(1800, 3000, (c) => { // drawn from the world point (-360, -700)
    c.translate(360, 700); c.filter = 'blur(30px)';
    wash(c, -700, -1400, 2500, 2700, '#B79BD6', '#8F6FB4');
    for (const [x, y, r, col] of [[60, 380, 150, C.mint], [330, 720, 90, C.egg], [980, 300, 190, C.petrol], [80, 930, 120, C.pink], [1020, 850, 100, C.mint], [560, 260, 70, '#F6A9CC'], [-200, 120, 200, C.egg], [1260, 600, 150, C.pink], [500, -400, 240, C.mint], [-120, -500, 200, C.petrol], [900, -350, 180, C.pink]]) L.ball(c, null, x, y, r, col);
    c.strokeStyle = '#CDB8E6'; c.lineWidth = 14; for (let i = -3; i < 13; i++) { c.beginPath(); c.moveTo(i * 150, -1200); c.lineTo(i * 150, 1200); c.stroke(); }
  });
  sprites.floor = L.sprite(1800, 1700, (c) => { // from (-360, 1180)
    c.translate(360, -1180);
    wash(c, -400, 1180, 2000, 1800, '#2C7F96', '#12414F');
    c.filter = 'blur(10px)'; c.fillStyle = 'rgba(190,250,240,0.55)'; c.fillRect(-400, 1180, 2000, 12); c.filter = 'none';
    L.wet(c, (q) => q.rect(-400, 1190, 2000, 1800), 540, 1500, 900, { n: 320, shine: 0, speckle: '#0C2A33' });
    c.filter = 'blur(22px)'; for (const [x, y, r, col] of [[-60, 1700, 190, C.pink], [1160, 1560, 150, C.egg], [980, 1900, 220, C.mint], [150, 1980, 160, C.lilac]]) L.ball(c, null, x, y, r, col);
    c.filter = 'blur(28px)'; c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.ellipse(300, 1500, 460, 40, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(900, 1700, 400, 34, 0, 0, 7); c.fill(); c.filter = 'none';
  });
  sprites.pom = L.sprite(460, 420, (c) => { L.fur(c, 230, 215, 170, 150, C.mint, { n: 3000, long: 0.5, seed: 9 }); });
  sprites.puff = L.sprite(80, 80, (c) => { L.fur(c, 40, 40, 30, 28, '#F3FFF9', { n: 160, long: 0.6, seed: 3 }); });
}
const shadow = (c, x, y, w, a) => { c.save(); c.translate(x, y); c.scale(1, 0.2); const g = c.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, `rgba(10,10,40,${0.5 * a})`); g.addColorStop(1, 'rgba(10,10,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, w, 0, 7); c.fill(); c.restore(); };

function button(c, p) {
  const ry = RY * (1 - 0.55 * p), rx = RX + 34 * p;
  shadow(c, BX + 40, GY + 14, 460, 0.9);
  L.ball(c, (d) => d.ellipse(BX, GY - 4, RX + 46, 58, 0, 0, 7), BX - 120, GY - 30, 340, C.mint, { shade: '#0C4A46', dark: 0.5, light: 0.3 });
  const dome = (d) => { d.moveTo(BX - rx, GY - 2); d.ellipse(BX, GY - 2, rx, ry, 0, Math.PI, 2 * Math.PI); d.lineTo(BX - rx, GY - 2); d.closePath(); };
  c.save(); c.beginPath(); dome(c); c.clip(); L.ball(c, null, BX - rx * 0.25, GY - ry * 0.95, rx * 1.5, C.pink, { shade: '#5A0E3C', dark: 0.6, light: 0.34 }); c.restore();
  L.wet(c, dome, BX - 40, GY - ry * 0.6, rx * 0.95, { speckle: '#6E1240', n: 110, seed: 6 });
  oval(c, BX, GY - 2, rx, 14, 'rgba(90,14,60,0.5)');
}

export default async function () {
  build();
  const props = (c, t) => {
    const p = pressed(t);
    c.drawImage(sprites.wall, -360, -700); c.drawImage(sprites.floor, -360, 1180);
    // the pom-pom, left: it jiggles whenever the button is hit and dances for the rain
    const hit = DIP.reduce((m, [a, b]) => Math.max(m, t > b && t < b + 0.7 ? Math.exp(-(t - b) * 6) * Math.cos((t - b) * 22) : 0), 0), dance = t > 13.3 && t < 16.8 ? Math.abs(Math.sin((t - 13.3) * 6.5)) : 0;
    shadow(c, 100, GY + 20, 190, 0.8 - 0.4 * dance);
    c.save(); c.translate(100, GY - 140 * 0.1); c.scale(1 - 0.08 * hit + 0.05 * dance, 1 + 0.12 * hit - 0.06 * dance); c.translate(0, -dance * 90); c.scale(0.72, 0.72); c.drawImage(sprites.pom, -230, -290);
    const o = Math.max(0, 1 - 1.4 * bump(t, 10.6, 0.3) - (t > 13.3 ? 0 : 0));
    for (const s of [-1, 1]) L.glassEye(c, s * 62, -112, 32, '#2E9C8C', { look: [t > 9 && t < 17 ? 0.7 : 0, 0.1], lid: 0, skin: C.mint });
    c.strokeStyle = '#1B3A3A'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(0, -78, 22, 0.3, 2.85); c.stroke(); c.restore();
    button(c, p);
  };
  const puffs = (c, t) => { // fluff that flies out of the pom-pom every time Inch lands on the button
    for (const [i, [a]] of DIP.entries()) for (let k = 0; k < 6; k++) {
      const age = t - (a + 0.1 + k * 0.04); if (age < 0 || age > 2) continue;
      const r = rng(i * 10 + k + 1)(), dir = k % 2 ? 1 : -1, u = age / 2;
      const x = 120 + (r - 0.3) * 220 + age * 90 * dir * (0.5 + r), y = GY - 260 - 200 * Math.sqrt(u) + 60 * Math.sin(age * 3 + k) + 120 * u * u, z = (0.5 + r * 0.7) * (1 - smooth(0.7, 1, u));
      c.save(); c.globalAlpha = 0.95; c.translate(x, y); c.rotate(age * (1 + k)); c.scale(z, z); c.drawImage(sprites.puff, -40, -40); c.restore();
    }
  };
  function draw(c, t) {
    props(c, t); puffs(c, t);
    const s = inchAt(t), sc = INCH, face = [s.x, s.y - sc * 0.58];
    // Inch's soft shadow
    const onBtn = Math.abs(s.x - BX) < RX * 0.9, surf = onBtn ? ground(s.x, pressed(t)) : GY;
    shadow(c, s.x + 10, surf + 8, 90 + 40 * (1 - clamp((surf - s.y) / 700)), 0.9 * (1 - clamp((surf - s.y) / 1100)));
    drawInch(c, { x: s.x, y: s.y, size: sc, t, mood: s.mood, arms: s.arms, look: s.look, lean: s.lean, squash: s.squash, blink: s.blink, tape: s.tape, shadow: false });
    // a bit of fluff finds Inch's face
    if (t > 10.3 && t < 12.5) { const k = ease.inOut(inv(10.3, 11.1, t)); const x = lerp(140, face[0] + 5, k), y = lerp(GY - 260, face[1] + sc * 0.07, k) - 90 * Math.sin(Math.PI * k) + (t > 11.1 ? 3 * Math.sin(t * 30) * inv(11.1, 12.4, t) : 0); c.save(); c.translate(x, y); c.rotate(t * 2); c.scale(0.55, 0.55); c.drawImage(sprites.puff, -40, -40); c.restore(); }
    if (t >= 12.5 && t < 13.2) { const k = t - 12.5; c.save(); c.globalAlpha = 1 - k / 0.7; c.translate(face[0] + 80 + k * 900, face[1] + 20 - k * 160); c.rotate(k * 9); c.scale(0.55, 0.55); c.drawImage(sprites.puff, -40, -40); c.restore(); }
    if (t > DING - 0.05 && t < DING + 0.5) { const k = (t - DING) / 0.5; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.2, d = 60 + 220 * ease.out(k); c.save(); c.globalAlpha = 1 - k; L.ball(c, null, BX - 220 + Math.cos(a) * d * 0.9, GY - 230 + Math.sin(a) * d * 0.7, 20 * (1 - k * 0.5), i % 2 ? C.egg : '#FFFFFF', { shade: C.pink, dark: 0.3 }); c.restore(); } }
    // the rain of shiny balls
    for (const b of RAIN) {
      const { y } = ballAt(b, t); if (y < -600 || y > 1500) continue; const z = pop(b, t); if (z <= 0.02) continue;
      const near = clamp((ground(b.x) - b.r - y) / 500); shadow(c, b.x + 8, ground(b.x) + 4, b.r * 1.3 * z, 0.7 * (1 - near) * z);
      c.save(); c.translate(b.x, y); c.scale(z, z); c.translate(-b.x, -y); L.ball(c, null, b.x, y, b.r, b.col, { shade: '#2A0E3C', dark: 0.55, light: 0.3 }); L.wet(c, null, b.x, y, b.r, { n: 25, shine: 0.9, seed: 2 }); c.restore();
    }
  }
  const cam = (a, b) => [a, b];
  const { draw: film_, shots } = film(T, [
    { t: 0, size: 'medium', cam: cam([1.12, 640, 1020], [1.32, 700, 985]), draw },
    { t: 3.2, size: 'close', cam: cam([2.1, 800, 1120], [1.7, 780, 820]), draw, into: 'cut' },
    { t: 5.8, size: 'wide', cam: cam([0.66, 540, 720], [0.66, 540, 700]), draw },
    { t: 9.8, size: 'close', cam: cam([1.9, 265, 1010], [2.2, 250, 1000]), draw },
    { t: 12.4, size: 'medium', cam: cam([0.95, 500, 1060], [1.12, 590, 1050]), draw },
    { t: 14.6, size: 'wide', cam: cam([0.85, 460, 520], [0.78, 380, 620]), draw },
    { t: 17.4, size: 'medium', cam: cam([2.2, 840, 1130], [1.12, 640, 1020]), draw },
  ]);
  const at = (t, type, o = {}) => ({ t, type, ...o });
  const cues = [];
  for (let i = 0; i < 3; i++) cues.push(at(0.45 + i, 'tick', { pitch: 0.8, gain: 0.5 }), at(0.55 + i, 'pop', { pitch: 0.5, gain: 0.3 }));
  cues.push(at(3.0, 'note', { note: 84, d: 0.2, gain: 0.5 }), at(3.05, 'note', { note: 91, d: 0.3, gain: 0.5 }));
  for (const [i, h] of HOPS.entries()) { cues.push(at(h.a, 'whoosh', { d: 0.5, up: true, peak: 0.4, lo: 300, hi: 2200, gain: 0.3 }), at(h.b, 'pop', { pitch: 0.55 + i * 0.05, gain: 0.55 })); if (i < 4) cues.push(at(h.b + 0.02, 'impact', { size: 0.3, gain: 0.4 }), at(h.b + 0.05, 'note', { note: 60 + i * 2, d: 0.4, gain: 0.35 })); }
  cues.push(at(10.1, 'pop', { pitch: 0.5, gain: 0.5 }), at(11.0, 'riser', { d: 1.4, note: 60, gain: 0.3 }), at(11.3, 'tick', { pitch: 1.4, gain: 0.3 }), at(11.7, 'tick', { pitch: 1.6, gain: 0.35 }), at(12.1, 'tick', { pitch: 1.8, gain: 0.4 }));
  cues.push(at(SNEEZE, 'impact', { size: 0.6, gain: 0.55 }), at(SNEEZE, 'whoosh', { d: 0.3, up: false, peak: 0.5, lo: 600, hi: 3500, gain: 0.5 }), at(DING, 'chime', { note: 88, chord: [0, 7, 12], d: 1.6, gain: 0.55 }), at(DING, 'pop', { pitch: 1.4, gain: 0.5 }), at(13.4, 'pop', { pitch: 0.9, gain: 0.5 }));
  for (const b of RAIN) { const h = ballAt(b, 99).hits; void h; const all = []; for (let tt = b.t0; tt < b.t0 + 3; tt += 0.01) { const a = ballAt(b, tt).y, q = ballAt(b, tt + 0.01).y; if (a < q - 0 && ballAt(b, tt - 0.01).y < a && q < a) all.push(tt); } }
  for (const b of RAIN) { let last = b.t0, n = 0; const t1 = b.t0 + Math.sqrt(2 * (ground(b.x) - b.r + 450) / 2700); let tt = t1; let v = 2700 * (t1 - b.t0); for (let i = 0; i < 3; i++) { cues.push(at(tt, 'note', { note: b.note + (i ? 12 : 0), d: 0.5, gain: 0.42 / (1 + i * 1.6), pan: (b.x - 540) / 900 })); v *= 0.56; tt += (2 * v) / 2700; } }
  cues.push(at(16.6, 'whoosh', { d: 0.6, up: false, peak: 0.4, lo: 500, hi: 3000, gain: 0.25 }), at(17.3, 'whoosh', { d: 0.5, up: true, peak: 0.4, lo: 300, hi: 2000, gain: 0.3 }), at(18.05, 'pop', { pitch: 0.55, gain: 0.5 }), at(18.07, 'impact', { size: 0.3, gain: 0.4 }));
  for (let i = 0; i < 2; i++) cues.push(at(18.55 + i, 'tick', { pitch: 0.8, gain: 0.5 }), at(18.65 + i, 'pop', { pitch: 0.5, gain: 0.3 }));
  const sections = [{ t: 0, pad: 0.4, bass: 0.5, arp: 0.2, drums: 0.2 }, { t: 3.2, pad: 0.5, bass: 0.7, arp: 0.5, drums: 0.5 }, { t: 9.8, pad: 0.4, bass: 0.3, arp: 0.1, drums: 0 }, { t: 12.4, pad: 0.7, bass: 0.8, arp: 0.8, drums: 0.7 }, { t: 17.4, pad: 0.5, bass: 0.5, arp: 0.3, drums: 0.3 }];
  return { draw: film_, shots, cues, sections, vignette: 0.06, grain: 0.02, captions: false, shutter: () => 1 };
}

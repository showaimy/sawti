// Follow the bucket! A hiding game in three rounds, each faster than the last: a starfish under a bucket, a frog under a flowerpot, and Inch under a top hat.
// The containers never lift while they slide, so the answer is always the one you followed. Each round has its own place, containers and speed.
// The game is fair: the hiding container keeps its colour from the drop to the reveal, and the voice names that colour.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import { film } from '../../engine/lib/shots.mjs';
const { W, H, lerp, inv, smooth, ease, text, rng } = K;
const INK = '#3A2410';
const gradient = (c, y0, y1, ...cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; };
const fill = (c, style, x = -2000, y = -2000, w = 6000, h = 6000) => { c.fillStyle = style; c.fillRect(x, y, w, h); };
const shape = (c, style, lw = 9) => { c.fillStyle = style; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } };
const oval = (c, x, y, rx, ry, rot, style, lw) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); shape(c, style, lw); };
const blink = (t) => { const p = (t + 0.6) % 2.7; return p > 2.55 ? Math.sin(((p - 2.55) / 0.15) * Math.PI) : 0; };
const cloud = (c, x, y, s) => { c.fillStyle = 'rgba(255,255,255,0.92)'; c.beginPath(); for (const [a, b, r] of [[0, 0, 60], [70, -25, 80], [145, 0, 58], [70, 20, 70]]) { c.moveTo(x + (a + r) * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, 7); } c.fill(); };
const GROUND = 1270;

// ---------- places ----------
function beach(c, t) {
  fill(c, gradient(c, 0, 760, '#3FBDF2', '#A9E6FA', '#E4F8FB')); K.glow(c, 800, 250, 330, '#FFF3A8', 0.8); oval(c, 800, 250, 88, 88, 0, '#FFF6C0', 0);
  for (const [x, y, s, v] of [[100, 380, 1.1, 9], [620, 230, 0.8, 6], [420, 520, 0.7, 12]]) cloud(c, ((x + t * v + 300) % 1700) - 300, y, s);
  fill(c, gradient(c, 700, 920, '#2AA7D8', '#59CBE8'), -2000, 700, 6000, 230);
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 7; c.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const y = 740 + (i % 3) * 62 + Math.sin(t * 1.3 + i) * 5, x = ((i * 233 + t * 22) % 1300) - 100; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 40, y - 18, x + 80, y); c.stroke(); }
  const bx = 330 + Math.sin(t * 0.5) * 30; c.save(); c.translate(bx, 760); c.rotate(Math.sin(t * 1.2) * 0.04); // a little sailboat far away
  c.beginPath(); c.moveTo(-60, 0); c.lineTo(60, 0); c.lineTo(38, 30); c.lineTo(-38, 30); c.closePath(); shape(c, '#FF6F5A', 7);
  c.beginPath(); c.moveTo(0, -6); c.lineTo(0, -120); c.lineTo(52, -14); c.closePath(); shape(c, '#FFFFFF', 7); c.restore();
  c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.moveTo(-100, 905); for (let x = -100; x <= 1200; x += 60) c.quadraticCurveTo(x + 30, 870 + Math.sin(t * 1.6 + x * 0.02) * 12, x + 60, 905); c.lineTo(1200, 940); c.lineTo(-100, 940); c.fill();
  fill(c, gradient(c, 900, 1900, '#FFE9A8', '#F4CA78', '#E6B45F'), -2000, 905);
  const r = rng(11); c.fillStyle = 'rgba(190,130,50,0.35)'; for (let i = 0; i < 70; i++) { c.beginPath(); c.arc(r() * 1200 - 60, 960 + r() * 950, 3 + r() * 5, 0, 7); c.fill(); }
  for (const [x, y, col] of [[220, 1000, '#FF9EC4'], [900, 1080, '#FFFFFF'], [640, 1010, '#FFB56B']]) { c.beginPath(); c.ellipse(x, y, 34, 24, 0.3, Math.PI, 0); c.lineTo(x + 34, y); c.closePath(); shape(c, col, 5); } // shells
}
function garden(c, t) {
  fill(c, gradient(c, 0, 760, '#6CCBF5', '#C8F0FA')); for (const [x, y, s, v] of [[60, 260, 0.9, 7], [560, 420, 1.2, 5]]) cloud(c, ((x + t * v + 300) % 1700) - 300, y, s);
  fill(c, '#7FD66B', -2000, 700, 6000, 260); // hedge
  const r = rng(5); for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? '#62C055' : '#94E27E'; c.beginPath(); c.arc(r() * 1200 - 60, 700 + r() * 240, 40 + r() * 30, 0, 7); c.fill(); }
  for (let x = -30; x < 1200; x += 120) { c.beginPath(); c.roundRect(x, 880, 90, 260, 14); shape(c, '#FFFFFF', 7); c.beginPath(); c.moveTo(x, 880); c.lineTo(x + 45, 836); c.lineTo(x + 90, 880); c.closePath(); shape(c, '#FFFFFF', 7); } // fence
  fill(c, gradient(c, 1100, 1900, '#8BE06F', '#5FBE52'), -2000, 1120);
  for (let i = 0; i < 9; i++) fill(c, 'rgba(255,255,255,0.09)', -100 + i * 160, 1120, 80, 900);
  for (const [x, y, col, s] of [[90, 1130, '#FF7BAC', 1], [250, 1165, '#FFD23F', 0.8], [980, 1140, '#B58CF0', 1], [860, 1170, '#FF9A3C', 0.85]]) { // flowers that sway
    const sw = Math.sin(t * 1.7 + x) * 10; c.strokeStyle = '#3E9A3A'; c.lineWidth = 9; c.beginPath(); c.moveTo(x, y + 150 * s); c.quadraticCurveTo(x + sw * 0.5, y + 60 * s, x + sw, y); c.stroke();
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283 + t * 0.2; oval(c, x + sw + Math.cos(a) * 34 * s, y + Math.sin(a) * 34 * s, 22 * s, 22 * s, 0, col, 5); } oval(c, x + sw, y, 19 * s, 19 * s, 0, '#FFF3B0', 5);
  }
  for (let i = 0; i < 2; i++) { const bx = 500 + Math.sin(t * 0.9 + i * 3) * 330, by = 560 + Math.cos(t * 1.3 + i) * 70 + i * 130, f = Math.abs(Math.sin(t * 9 + i)); // butterflies
    c.save(); c.translate(bx, by); for (const s of [-1, 1]) { c.save(); c.scale(s * (0.35 + f * 0.65), 1); oval(c, 22, -6, 26, 20, 0.4, i ? '#FF9EC4' : '#8ED0FF', 4); c.restore(); } c.restore(); }
}
function stage(c, t) {
  fill(c, gradient(c, 0, 1200, '#FFE9C8', '#FFD0B0')); for (let i = 0; i < 10; i++) fill(c, 'rgba(255,140,120,0.16)', i * 130 - 60, 0, 60, 1300);
  for (const s of [-1, 1]) { // curtains
    c.save(); c.translate(s < 0 ? 0 : W, 0); c.scale(s, 1); c.beginPath(); c.moveTo(-10, -20); c.lineTo(230, -20); c.quadraticCurveTo(250, 500, 130, 1250); c.lineTo(-10, 1250); c.closePath(); c.fillStyle = '#E0405F'; c.fill();
    c.strokeStyle = 'rgba(120,10,40,0.3)'; c.lineWidth = 12; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(35 + k * 52, -10); c.quadraticCurveTo(50 + k * 50, 600, 30 + k * 34, 1240); c.stroke(); }
    c.lineWidth = 9; c.strokeStyle = INK; c.beginPath(); c.moveTo(230, -20); c.quadraticCurveTo(250, 500, 130, 1250); c.stroke(); c.restore();
  }
  fill(c, '#FFD23F', -10, 0, W + 20, 120); for (let i = 0; i < 9; i++) { oval(c, 60 + i * 120, 70, 26, 26, 0, i % 2 ? '#FFFFFF' : '#FFF3B0', 0); } // a string of lamps
  for (let i = 0; i < 3; i++) { const x = 240 + i * 300 + Math.sin(t * 0.8 + i * 2) * 60; c.save(); c.globalAlpha = 0.16; c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(x - 25, 120); c.lineTo(x + 25, 120); c.lineTo(x + 230 + Math.sin(t + i) * 50, 1280); c.lineTo(x - 230 + Math.sin(t + i) * 50, 1280); c.closePath(); c.fill(); c.restore(); }
  fill(c, gradient(c, 1220, 1900, '#E8A86A', '#C98447'), -2000, 1250); fill(c, '#7A4A22', -2000, 1250, 6000, 16);
  for (let i = 0; i < 7; i++) { c.strokeStyle = 'rgba(90,50,20,0.25)'; c.lineWidth = 5; c.beginPath(); c.moveTo(-100 + i * 200, 1266); c.lineTo(-240 + i * 300, 1900); c.stroke(); }
  for (let i = 0; i < 10; i++) oval(c, 70 + i * 104, 1266 + Math.sin(t * 5 + i) * 1.5, 11, 11, 0, i % 2 ? '#FFF3B0' : '#FFD23F', 0);
}

// ---------- the things that hide ----------
function starfish(c, t, hop = 0) {
  c.save(); c.rotate(Math.sin(t * 6) * 0.08 * (0.4 + hop)); c.translate(0, -88);
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 - 1.5708, d = i % 2 ? 42 : 100; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath();
  c.lineJoin = 'round'; c.lineWidth = 46; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#FF8A3D'; c.fill(); c.lineWidth = 32; c.strokeStyle = '#FF8A3D'; c.stroke();
  c.fillStyle = '#FFC98A'; for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832 - 1.5708; for (const d of [56, 80]) { c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, 5, 0, 7); c.fill(); } }
  for (const s of [-1, 1]) { oval(c, s * 17, -8, 11, 13, 0, '#FFFFFF', 4); oval(c, s * 17 + 1, -6, 5.5, 7, 0, '#2B1B12', 0); }
  c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-13, 14); c.quadraticCurveTo(0, 28, 13, 14); c.stroke(); c.restore();
}
function frog(c, t, hop = 0) {
  c.save(); c.translate(0, -58 - hop * 0); const sq = 1 + Math.sin(t * 7) * 0.03;
  oval(c, 0, 0, 92, 58 * sq, 0, '#5CCB6B'); oval(c, 0, 22, 62, 30, 0, '#C9F0A8', 0);
  for (const s of [-1, 1]) { oval(c, s * 60, 44, 40, 20, s * -0.2, '#4DB85C'); oval(c, s * 46, -52, 30, 30, 0, '#5CCB6B'); oval(c, s * 46, -54, 20, 24, 0, '#FFFFFF', 5); oval(c, s * 46 + 2, -50, 10, 13, 0, '#2B1B12', 0); oval(c, s * 70, 0, 12, 8, 0, 'rgba(255,120,130,0.6)', 0); }
  c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-36, 4); c.quadraticCurveTo(0, 36, 36, 4); c.stroke(); c.restore();
}
function inchThing(c, t, hop = 0, cheer = 0) { drawInch(c, { x: 0, y: 0, size: 300, t, mood: cheer ? 'amazed' : 'happy', arms: cheer ? 'cheer' : 'wave', look: [0, 0.1], blink: blink(t), shadow: false, squash: 1 + 0.08 * Math.sin(t * 5) }); }

// ---------- the things that cover them; each stands on y = 0 ----------
function bucket(c, col, dark) {
  c.beginPath(); c.moveTo(-118, 0); c.lineTo(-94, -236); c.lineTo(94, -236); c.lineTo(118, 0); c.closePath(); shape(c, col);
  c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(-70, -240, 26, 250); c.fillStyle = 'rgba(0,0,0,0.1)'; c.fillRect(60, -240, 70, 250); c.restore();
  c.beginPath(); c.roundRect(-126, -38, 252, 38, 12); shape(c, dark);
  c.strokeStyle = INK; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(98, -196); c.quadraticCurveTo(190, -150, 120, -52); c.stroke(); c.lineWidth = 7; c.strokeStyle = '#FFFFFF'; c.stroke();
  oval(c, 0, -236, 94, 15, 0, 'rgba(255,255,255,0.4)', 7);
  c.save(); c.translate(0, -130); c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 - 1.5708, d = i % 2 ? 17 : 38; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); shape(c, '#FFFFFF', 5); c.restore();
}
function pot(c, col, dark) {
  c.beginPath(); c.moveTo(-104, 0); c.lineTo(-76, -214); c.quadraticCurveTo(-76, -232, -56, -232); c.lineTo(56, -232); c.quadraticCurveTo(76, -232, 76, -214); c.lineTo(104, 0); c.closePath(); shape(c, col);
  c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(-62, -240, 24, 250); c.fillStyle = 'rgba(255,255,255,0.85)'; for (const [x, y] of [[-30, -170], [30, -120], [-50, -90], [50, -180], [0, -70], [0, -195]]) { c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); } c.restore();
  c.beginPath(); c.roundRect(-124, -52, 248, 52, 14); shape(c, dark); oval(c, 0, -232, 42, 9, 0, 'rgba(60,30,20,0.5)', 0);
}
function hat(c, col, dark) {
  oval(c, 0, -12, 160, 28, 0, dark); c.beginPath(); c.roundRect(-126, -420, 252, 408, 26); shape(c, col);
  c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,0.26)'; c.fillRect(-92, -420, 26, 420); c.restore();
  c.beginPath(); c.rect(-126, -110, 252, 62); shape(c, '#FFF3B0'); c.save(); c.translate(0, -79); c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 - 1.5708, d = i % 2 ? 11 : 25; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); shape(c, dark, 4); c.restore();
  oval(c, 0, -418, 126, 22, 0, 'rgba(255,255,255,0.3)', 7);
}

// ---------- the rounds ----------
const SLOTS_LINE = [[470, GROUND, 1], [685, GROUND, 1], [900, GROUND, 1]];
const ROUNDS = [
  { ask: 'a', yes: 'aYes', place: beach, slots: SLOTS_LINE, hidden: 1, cols: [['#FF5A4F', '#D63B33'], ['#35B8E8', '#1E8DBE'], ['#5CCB6B', '#36A047']], cover: bucket, thing: starfish, swaps: [[1, 2], [0, 1], [1, 2]], sd: 0.75, host: true, zoom: [1.18, 640, 1130] },
  { ask: 'b', yes: 'bYes', place: garden, slots: [[470, 1335, 1], [690, 1200, 0.8], [900, 1335, 1]], hidden: 0, cols: [['#FF7BAC', '#D9547F'], ['#FFA23C', '#D97E1A'], ['#35C7B5', '#1F9C8D']], cover: pot, thing: frog, swaps: [[0, 1], [1, 2], [0, 2], [0, 1], [1, 2]], sd: 0.55, host: true, zoom: [1.18, 650, 1150] },
  { ask: 'c', yes: 'cYes', place: stage, slots: [[250, GROUND, 1], [540, GROUND, 1], [830, GROUND, 1]], hidden: 2, cols: [['#8A6BE8', '#5F45BE'], ['#FF9A3C', '#D97A1A'], ['#35C7B5', '#1F9C8D']], cover: hat, thing: inchThing, swaps: [[0, 2], [0, 1], [1, 2], [0, 2], [1, 2], [0, 1]], sd: 0.5, host: false, zoom: [1.1, 540, 1040] },
];
const EACH = 0.65;

export default async function ({ timing, beat }) {
  const rounds = ROUNDS.map((r, i) => {
    const ask = beat[r.ask], yes = beat[r.yes], drop = ask.end + 0.1, shuffle = ask.end + 0.5, shEnd = shuffle + r.swaps.length * r.sd, reveal = yes.start - 0.3, from = reveal - 3 * EACH - 0.05;
    if (shEnd > from - 0.1) throw new Error(`round ${i + 1}: the shuffle ends at ${shEnd.toFixed(2)} but the countdown starts at ${from.toFixed(2)}`);
    const s0 = i ? beat[ROUNDS[i - 1].yes].end + 0.25 : 0, end = ROUNDS[i + 1] ? beat[ROUNDS[i + 1].ask].start - 0.1 : timing.duration;
    return { ...r, ask, yes, drop, shuffle, shEnd, reveal, from, s0, end, i };
  });
  const roundAt = (t) => rounds.findLast((r) => t >= r.s0) ?? rounds[0];

  function state(r, t) { // where every container is at time t
    const occ = [0, 1, 2]; let act = null;
    for (const [a, b] of r.swaps.map((s, k) => [s, r.shuffle + k * r.sd])) {
      const [[i, j], t0] = [a, b];
      if (t >= t0 + r.sd) [occ[i], occ[j]] = [occ[j], occ[i]]; else if (t >= t0) act = { i, j, u: ease.inOut(inv(t0, t0 + r.sd, t)), up: (r.swaps.indexOf(a) % 2 ? 1 : -1) };
    }
    const out = [];
    for (let slot = 0; slot < 3; slot++) {
      const id = occ[slot]; let [x, y, s] = r.slots[slot];
      if (act && (slot === act.i || slot === act.j)) {
        const to = slot === act.i ? act.j : act.i, [x2, y2, s2] = r.slots[to], arc = Math.sin(Math.PI * act.u) * 70 * (slot === act.i ? act.up : -act.up);
        x = lerp(x, x2, act.u); y = lerp(y, y2, act.u) + arc; s = lerp(s, s2, act.u);
      }
      let lift = 0;
      if (t < r.drop) lift = 430 + Math.sin(t * 6) * 8 * (id === r.hidden ? 1 : 0) - (id === r.hidden ? 0 : 430);
      else if (t < r.drop + 0.4) { const q = (t - r.drop) / 0.4; lift = id === r.hidden ? 430 * (1 - ease.in(q)) + (q > 0.9 ? 0 : 0) : 0; }
      if (t >= r.reveal) lift = id === r.hidden ? 330 * ease.outBack(inv(r.reveal, r.reveal + 0.45, t)) : 240 * Math.sin(Math.PI * inv(r.reveal + 0.55, r.reveal + 1.5, t));
      if (t >= r.drop + 0.4 && t < r.reveal && id === r.hidden && t < r.drop + 0.7) lift = 16 * Math.exp(-(t - r.drop - 0.4) * 9) * Math.abs(Math.cos((t - r.drop - 0.4) * 22));
      out.push({ id, slot, x, y, s, lift: Math.max(0, lift) });
    }
    return out;
  }

  function world(c, t, r) {
    r.place(c, t);
    const items = state(r, t).sort((a, b) => a.y - b.y), q = t - r.reveal;
    if (r.host) { // Inch watches from the side, true size beside the containers
      const h = state(r, t).find((o) => o.id === r.hidden), after = t >= r.reveal, cheer = after ? Math.abs(Math.sin(q * 6)) : 0;
      drawInch(c, { x: 175, y: 1310 - cheer * 40, size: 345, t, mood: after ? 'amazed' : t < r.shuffle ? 'happy' : 'puzzled', arms: after ? 'cheer' : t < r.drop ? 'wave' : 'hips', look: [clampLook((h.x - 175) / 500), 0.15], blink: blink(t), lean: after ? 0 : 0.03 * Math.sin(t * 3), squash: after ? 1 + 0.08 * Math.sin(q * 12) : 1, shadow: true });
    }
    for (const o of items) {
      const [col, dark] = r.cols[o.id];
      c.save(); c.translate(o.x, o.y); c.scale(o.s, o.s);
      c.fillStyle = 'rgba(40,30,10,0.22)'; c.beginPath(); c.ellipse(0, 6, r.cover === hat ? 150 : 128, r.cover === hat ? 26 : 22, 0, 0, 7); c.fill();
      if (o.id === r.hidden && (o.lift > 2)) { // the thing, visible before the drop and after the reveal
        const hopy = t >= r.reveal ? Math.abs(Math.sin(q * 7)) * 70 * Math.exp(-q * 0.9) : 0;
        c.save(); c.translate(0, -hopy); c.scale(1 + (hopy ? 0.04 : 0), 1); const pop = t < r.drop ? 1 : 1 + 0.12 * Math.exp(-q * 7) * Math.cos(q * 22); c.scale(1 / Math.sqrt(pop), pop);
        const big = r.thing === inchThing ? 1 : 1.45; c.scale(big, big); r.thing(c, t, t < r.reveal ? 0.3 : 1, t >= r.reveal); c.restore();
      }
      c.translate(0, -o.lift); r.cover(c, col, dark); c.restore();
    }
    if (t >= r.reveal && t < r.reveal + 1.8) { // confetti
      const rr = rng(r.i + 9), hx = items.find((o) => o.id === r.hidden);
      for (let k = 0; k < 36; k++) { const vx = (rr() - 0.5) * 1100, vy = -700 - rr() * 700, x = hx.x + vx * q, y = hx.y - 300 + vy * q + 1500 * q * q; if (y > 1900) continue; c.save(); c.translate(x, y); c.rotate(q * 8 + k); c.fillStyle = ['#FF6F5A', '#FFD23F', '#5CCB6B', '#35B8E8', '#B58CF0'][k % 5]; c.fillRect(-9, -5, 18, 10); c.restore(); }
    }
  }
  const clampLook = (v) => Math.max(-1, Math.min(1, v));

  const list = rounds.flatMap((r, i) => {
    const fin = state(r, r.reveal - 0.01).find((o) => o.id === r.hidden), st = state(r, 0).find((o) => o.id === r.hidden), stage3 = !r.host;
    return [
      { t: r.s0, size: stage3 ? 'close' : 'wide', into: i ? 'push' : 'cut', cam: stage3 ? [[1.7, st.x, 1080], [1.5, st.x - 30, 1060]] : [[1.0, 560, 1000], [0.92, 540, 960]], draw: (c, t) => world(c, t, r) },
      { t: r.shuffle - 0.1, size: stage3 ? 'wide' : 'close', cam: stage3 ? [[1.08, 540, 1030], [1.12, 540, 1030]] : [[1.5, 685, 1180], [1.42, 685, 1170]], draw: (c, t) => world(c, t, r) },
      { t: r.reveal, size: stage3 ? 'close' : 'medium', cam: stage3 ? [[1.7, fin.x, 1000], [1.4, fin.x, 1000]] : [[1.0, 560, 1000], [1.18, fin.x, 1030]], draw: (c, t) => world(c, t, r) },
    ];
  });
  const { draw, shots } = film(timing.duration, list);

  function overlay(c, t) {
    for (const r of rounds) {
      const n = Math.floor((t - r.from) / EACH); if (t < r.from || n > 2) continue;
      const k = (t - r.from) / EACH - n, s = 1 + 0.35 * Math.exp(-k * 9);
      c.save(); c.translate(540, 270); c.scale(s, s); c.beginPath(); c.arc(0, 0, 84, 0, 7); c.fillStyle = '#FFFFFF'; c.fill(); c.lineWidth = 16; c.strokeStyle = 'rgba(58,36,16,0.2)'; c.stroke();
      c.strokeStyle = '#FF5A4F'; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 84, -1.5708, -1.5708 + 6.2832 * (1 - k)); c.stroke();
      text(c, String(3 - n), 0, 40, { font: 'A900', size: 112, fill: INK }); c.restore();
    }
  }
  const at = (t, type, o = {}) => ({ t, type, ...o });
  const cues = rounds.flatMap((r, i) => [
    at(r.s0 + 0.05, 'pop', { pitch: 0.7 + i * 0.1, gain: 0.6 }), at(r.drop + 0.3, 'impact', { size: 0.4, gain: 0.35 }),
    ...r.swaps.map((_, k) => at(r.shuffle + k * r.sd + 0.05, 'whoosh', { d: r.sd * 0.8, peak: 0.5, lo: 500, hi: 2400, gain: 0.22, up: k % 2 === 0 })),
    ...[0, 1, 2].map((n) => at(r.from + n * EACH, 'note', { note: 72 + n * 2, d: 0.5, gain: 0.7 })),
    at(r.reveal, 'whoosh', { d: 0.4, peak: 0.4, up: true, lo: 400, hi: 3000, gain: 0.4 }), at(r.yes.start - 0.02, 'chime', { note: 79 + i, chord: [0, 4, 7, 12], d: 1.8, gain: 0.5 }),
  ]);
  const sections = rounds.flatMap((r) => [{ t: r.s0, pad: 0.5, bass: 0.6, arp: 0.3, drums: 0.2 }, { t: r.shuffle, pad: 0.7, bass: 0.8, arp: 0.7, drums: 0.5 }, { t: r.reveal, pad: 0.9, bass: 0.9, arp: 0.9, drums: 0.6 }]);
  return { draw, shots, overlay, cues, sections, vignette: 0.1, grain: 0.02, captions: { y: 1476, x: 540, size: 96, max: 880 }, shutter: () => 1 };
}

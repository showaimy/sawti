// Inch, a shiny clay toy, juggles glazed balls into four drums that play "Mary Had a Little Lamb" (tune printed 1868, public domain).
// A loop: 32 beats at 0.375 s = 12 s, and everything repeats with it (balls in the air are counted from the round before). The last note is a huge ball.
// The sound is made by engine/audio.py; the picture is in the glaze look: ball(), wet() and glassEye() on a blurred shelf.
import * as K from '../../engine/lib/core.mjs';
import { drawInch } from '../../engine/lib/inch.mjs';
import * as L from '../../engine/lib/looks.mjs';
const { W, H, lerp, inv, smooth, ease, mix, rng } = K;
const C = L.colours('glaze'), B = 0.375, T = 32 * B, FLOOR = 1340, FLIGHT = 0.8;
const oval = (c, x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); };
const wash = (c, x, y, w, h, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, h); };
// tune steps: 1 = C (72), 2 = D, 3 = E, 5 = G; a number after the colon is its length in beats
const TUNE = '3 2 1 2 3 3 3:2 2 2 2:2 3 5 5:2 3 2 1 2 3 3 3 3 2 2 3 2 1:4'.split(' ').map((s) => s.split(':'));
const PAD = { 1: { x: 165, col: C.pink, midi: 72 }, 2: { x: 395, col: C.egg, midi: 74 }, 3: { x: 625, col: C.mint, midi: 76 }, 5: { x: 885, col: C.caramel, midi: 79 } };
const notes = []; { let b = 0; for (const [s, l] of TUNE) { notes.push({ t: b * B, step: +s, beats: +(l ?? 1), last: notes.length === TUNE.length - 1 }); b += +(l ?? 1); } }
const lastEnd = notes.at(-1).t + 4 * B; void lastEnd;

const padSprite = (col) => L.sprite(300, 230, (c) => {
  const body = (d) => d.roundRect(20, 70, 260, 150, 46); L.ball(c, body, 120, 120, 170, mix(col, '#000000', 0.12), { shade: '#1B1040', dark: 0.6, light: 0.15 });
  L.wet(c, body, 150, 150, 150, { speckle: mix(col, '#000000', 0.55), n: 60, shine: 0.6, seed: 3 });
  const top = (d) => d.ellipse(150, 78, 130, 42, 0, 0, 7); L.ball(c, top, 120, 70, 140, mix(col, '#FFFFFF', 0.25), { shade: '#1B1040', dark: 0.25, light: 0.4 });
  oval(c, 150, 82, 92, 20, mix(col, '#000000', 0.3));
});
const ballSprite = (col) => L.sprite(240, 240, (c) => { L.ball(c, null, 120, 120, 110, col, { shade: '#1B1040', dark: 0.6, light: 0.3 }); L.wet(c, null, 120, 120, 108, { speckle: mix(col, '#000000', 0.5), n: 40, seed: 5 }); });

export default async function () {
  const pads = Object.fromEntries(Object.entries(PAD).map(([k, p]) => [k, padSprite(p.col)]));
  const balls = Object.fromEntries(Object.entries(PAD).map(([k, p]) => [k, ballSprite(p.col)]));
  const bg = (hi, lo, dots, sa = '#E9A25A', sb = '#8E4517') => L.sprite(W, H, (c) => {
    c.filter = 'blur(26px)'; wash(c, -60, -60, W + 120, FLOOR + 60, hi, lo);
    const r = rng(dots); for (let i = 0; i < 14; i++) L.ball(c, null, r() * W, 120 + r() * 1000, 60 + r() * 120, [C.mint, C.pink, C.egg, C.lilac, C.petrol][i % 5]);
    c.filter = 'none';
    wash(c, 0, FLOOR, W, 700, sa, sb); c.filter = 'blur(9px)'; c.fillStyle = 'rgba(255,240,215,0.75)'; c.fillRect(-20, FLOOR + 6, W + 40, 13); c.filter = 'none';
    L.wet(c, (q) => q.rect(0, FLOOR + 20, W, 700), 540, 1700, 700, { n: 240, shine: 0 });
  });
  const bgA = bg('#8F6FB4', '#4B2F7A', 3), bgB = bg('#2F8C97', '#1E5F73', 5, '#8FD3C2', '#2E7F86'), bgC = bg('#F08AA8', '#B8386E', 7, '#C9A2E6', '#6E4A9E');
  const halo = L.sprite(500, 500, (c) => { const g = c.createRadialGradient(250, 250, 0, 250, 250, 250); g.addColorStop(0, 'rgba(255,245,200,0.9)'); g.addColorStop(1, 'rgba(255,245,200,0)'); c.fillStyle = g; c.fillRect(0, 0, 500, 500); });
  const BIG = L.sprite(420, 420, (c) => { L.ball(c, null, 210, 210, 200, C.pink, { shade: '#5A0E3C', dark: 0.6, light: 0.3 }); L.wet(c, null, 210, 210, 198, { speckle: '#6E1240', n: 90, seed: 9 }); });
  const star = (c, x, y, r, rot, fill) => { c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); for (let i = 0; i < 8; i++) { const q = (i / 8) * 6.2832, d = i % 2 ? r * 0.35 : r; c.lineTo(Math.cos(q) * d, Math.sin(q) * d); } c.closePath(); c.fillStyle = fill; c.fill(); c.restore(); };
  const wink = (t) => { const p = (t + 1) % 2.7; return p > 2.5 ? Math.sin(((p - 2.5) / 0.2) * Math.PI) : 0; };
  const hands = [[350, 700], [730, 700]];

  const hit = (t) => { // the most recent landing, in any round
    let best = null; for (let r = -1; r <= 1; r++) for (const n of notes) { const q = n.t + r * T; if (q <= t && (!best || q > best.q)) best = { ...n, q }; } return best;
  };
  function draw(c, t) {
    const ph = (t / T) * 6.2832; // the wall goes violet, teal, pink and back to violet
    c.drawImage(bgA, 0, 0); c.save(); c.globalAlpha = Math.min(1, Math.max(0, Math.sin(ph) * 1.6)); c.drawImage(bgB, 0, 0); c.globalAlpha = Math.min(1, Math.max(0, -Math.sin(ph) * 1.6)); c.drawImage(bgC, 0, 0); c.restore();
    const h = hit(t), sinceHit = t - h.q, beat = Math.abs(Math.sin(Math.PI * t / B));
    // the drums
    for (const [s, p] of Object.entries(PAD)) {
      let sq = 0; for (let r = -1; r <= 1; r++) for (const n of notes) if (n.step === +s) { const d = t - (n.t + r * T); if (d >= 0 && d < 1.2) sq = Math.max(sq, Math.exp(-d * 6) * Math.cos(d * 26)); }
      const last = h.step === +s && sinceHit < 0.3 ? 1 : 0; void last;
      c.save(); c.translate(p.x, FLOOR + 16); c.scale(1 + 0.12 * sq, 1 - 0.2 * sq); c.drawImage(pads[s], -150, -226); c.restore();
      if (sq > 0.05) { c.save(); c.globalAlpha = Math.min(1, sq) * 0.7; c.drawImage(halo, p.x - 250, FLOOR - 260, 500, 500); c.restore(); }
    }
    const flying = (behind) => {
    // the balls in the air and bouncing away
    for (let r = -1; r <= 1; r++) for (const n of notes) {
      const land0 = n.t + r * T; if ((t < land0 - 0.3) !== behind) continue;
      const land = n.t + r * T, u = inv(land - FLIGHT, land, t), p = PAD[n.step], hand = hands[n.step <= 2 ? 0 : 1], R = n.last ? 200 : 82, spr = n.last ? BIG : balls[n.step];
      if (t < land - FLIGHT || t > land + 1.5) continue;
      let x, y, s = 1;
      if (t <= land) { x = lerp(hand[0], p.x, ease.inOut(u) * 0.3 + u * 0.7); y = lerp(hand[1], FLOOR - 176 - R, u) - 480 * u * (1 - u) * (n.last ? 1.1 : 1.6); s = lerp(0.6, 1, ease.out(Math.min(1, u * 3))); }
      else { const d = t - land, dir = p.x < 540 ? -1 : 1; x = p.x + dir * 300 * d; y = FLOOR - 176 - R - 330 * Math.abs(Math.sin(d * 5.2)) * Math.exp(-d * 1.7) * (n.last ? 1.2 : 1) + (n.last ? 0 : 0); }
      const sz = R * 2 * s; c.drawImage(spr, x - sz * 0.5 * (240 / 220 * 0.92), y - sz * 0.5 * 1.0, sz * 1.09, sz * 1.09 * (spr.height / spr.width));
    }
    };
    flying(true);
    // Inch, on a little petrol stool, throws with the hand on the side of the next note
    const nxt = (() => { let b = null; for (let r = 0; r <= 1; r++) for (const n of notes) { const q = n.t + r * T; if (q > t + FLIGHT - 0.02 && (!b || q < b.q)) b = { ...n, q }; } return b; })();
    const prevLaunch = (() => { let b = null; for (let r = -1; r <= 1; r++) for (const n of notes) { const q = n.t + r * T - FLIGHT; if (q <= t && (!b || q > b.q)) b = { ...n, q }; } return b; })();
    const since = t - prevLaunch.q, flick = Math.exp(-since * 7) * (since >= 0 ? 1 : 0), side = prevLaunch.step <= 2 ? 0 : 1;
    const sq = 1 - 0.05 * Math.exp(-sinceHit * 9) + 0.02 * Math.sin(t * 6);
    drawInch(c, { x: 540, y: 1040 - 46 * beat, size: 600, t, sing: 0.55 * Math.exp(-sinceHit * 5) + 0.15 * beat, mood: h.last && sinceHit < 0.8 ? 'amazed' : 'happy', look: [side ? 0.5 : -0.5, 0.5], blink: wink(t), squash: sq, lean: 0.03 * Math.sin(Math.PI * t / B * 0.5), arms: side ? [0.5 + 0.2 * beat, -1.6 - 1.1 * flick] : [1.6 + 1.1 * flick, -0.5 - 0.2 * beat] });
    flying(false);
    // sparkles on each landing
    for (let r = -1; r <= 1; r++) for (const n of notes) { const d = t - (n.t + r * T); if (d < 0 || d > 0.9) continue; const p = PAD[n.step]; for (let j = 0; j < 6; j++) { const a = -3.14 + (j / 5) * 3.14, e = ease.out(d / 0.9); star(c, p.x + Math.cos(a) * 170 * e, FLOOR - 190 + Math.sin(a) * 200 * e + 130 * e * e, (n.last ? 34 : 22) * (1 - d / 0.9), d * 6 + j, j % 2 ? '#FFFFFF' : p.col); } }
  }
  const cues = [];
  for (const n of notes) { const p = PAD[n.step]; cues.push({ t: n.t, type: 'note', note: p.midi, d: n.last ? 2.4 : 0.5 + 0.55 * n.beats, pan: (p.x - 540) / 540 * 0.6, gain: 0.95 }); cues.push({ t: n.t - FLIGHT, type: 'whoosh', d: 0.35, peak: 0.5, lo: 900, hi: 3600, gain: 0.07 }); if (n.last) cues.push({ t: n.t, type: 'chime', note: 84, d: 2, gain: 0.35 }); }
  const bass = [48, 48, 43, 48, 48, 48, 43, 48];
  bass.forEach((m, i) => { cues.push({ t: i * 4 * B, type: 'note', note: m, d: 1.3, soft: true, gain: 0.55 }); cues.push({ t: i * 4 * B + 2 * B, type: 'note', note: m + 7, d: 0.8, soft: true, gain: 0.3 }); for (const q of [12, 16, 19]) cues.push({ t: i * 4 * B + 3 * B, type: 'note', note: m + q, d: 0.5, soft: true, gain: 0.12 }); });
  return { draw, duration: T, cues, sections: [{ t: 0, pad: 0, bass: 0, arp: 0, drums: 0 }], vignette: 0.1, grain: 0.02, captions: false, shutter: () => 1 };
}

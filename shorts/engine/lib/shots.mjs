// A video as a list of shots, so the picture really changes: every shot has its own place, distance and camera.
//   film(T, [{ t, size, cam, draw, into }, ...]) -> { draw, shots } for a scene to return as they are.
//   t    : when the shot starts, in seconds (take it from a beat). The first is 0; each lasts until the next one.
//   size : 'wide' | 'medium' | 'close', how near the subject is. Two shots in a row never have the same one.
//   cam  : [[zoom, x, y], [zoom, x, y]], from the start of the shot to its end: the world point shown at the middle of the picture.
//   draw : (c, t, k) => paints the world of this shot; k runs 0..1 through the shot.
//   into : how the shot begins: 'cut' (default), 'fade' or 'push' (slides in from the right).
import { W, H, createCanvas, ease, inv, lerp } from './core.mjs';

const MID = [W / 2, 900], FADE = 0.3, PUSH = 0.45; // the middle sits above the captions
let spare;

export function film(T, list) {
  const shots = list.map((s, i) => ({ into: 'cut', ...s, end: list[i + 1]?.t ?? T }));
  function one(c, s, t) {
    const k = inv(s.t, s.end, t), [a, b = a] = s.cam ?? [[1, ...MID]];
    const [z, x, y] = a.map((v, i) => lerp(v, b[i], k));
    c.save();
    c.translate(...MID); c.scale(z, z); c.translate(-x, -y);
    s.draw(c, t, k);
    c.restore();
  }
  function draw(c, t) {
    let i = shots.findLastIndex((s) => t >= s.t);
    if (i < 0) i = 0;
    const s = shots[i], before = shots[i - 1];
    const p = before && s.into !== 'cut' ? inv(s.t, s.t + (s.into === 'push' ? PUSH : FADE), t) : 1;
    if (p >= 1) return one(c, s, t);
    const e = s.into === 'push' ? ease.inOut(p) : 1;
    c.save(); if (s.into === 'push') c.translate(-W * e, 0);
    one(c, before, t); c.restore();
    // The new shot goes on its own canvas first: a scene may set its own transparency while it draws.
    spare ??= createCanvas(W, H);
    const q = spare.getContext('2d');
    q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W, H); one(q, s, t); q.restore();
    c.save(); if (s.into === 'fade') c.globalAlpha *= p;
    c.drawImage(spare, s.into === 'push' ? W * (1 - e) : 0, 0); c.restore();
  }
  return { draw, shots: shots.map(({ t, size }) => ({ t, size })) };
}

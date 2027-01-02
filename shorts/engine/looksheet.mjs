// Draws Inch in every look, on that look's paper: node engine/looksheet.mjs -> build/look-sheet.png
import { mkdirSync, writeFileSync } from 'node:fs';
import { createCanvas, W, H } from './lib/core.mjs';
import { drawInch } from './lib/inch.mjs';
import { LOOKS, colours, finish } from './lib/looks.mjs';
const names = Object.keys(LOOKS).filter((l) => LOOKS[l].print), sheet = createCanvas(names.length * 540, 960), s = sheet.getContext('2d'), k = createCanvas(W, H), c = k.getContext('2d');
const GROUND = { grainy: ['sky', 'coral'], glaze: ['lilac', 'petrol'], cutaway: ['cream', 'earth'], pastel: ['paper', 'navy'], linocut: ['slate', 'cream'], cubist: ['cobalt', 'cream'] };
names.forEach((skin, i) => {
  const [a, b] = GROUND[skin].map((n) => colours(skin)[n]);
  c.fillStyle = a; c.fillRect(0, 0, W, H); c.fillStyle = b; c.fillRect(0, 900, W, 110); c.fillRect(0, 1800, W, 120);
  ['happy', 'amazed', 'proud', 'puzzled', 'scared', 'sleepy'].forEach((mood, j) => drawInch(c, { skin, mood, x: 190 + (j % 3) * 350, y: j < 3 ? 930 : 1830, size: 330, look: [0.5, -0.2], arms: ['wave', 'up', 'hips', 'point', 'hug', 'down'][j], tape: j === 4 ? 240 : 0 }));
  drawInch(c, { skin, x: 540, y: 470, size: 420, mood: 'happy', arms: 'cheer' });
  finish(c, skin, 1);
  s.drawImage(k, i * 540, 0, 540, 960);
});
mkdirSync('build', { recursive: true });
writeFileSync('build/look-sheet.png', sheet.toBuffer('image/png'));

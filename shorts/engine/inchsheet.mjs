// Draws a sheet of every Inch mood and pose: node engine/inchsheet.mjs -> build/inch-sheet.png
import { mkdirSync, writeFileSync } from 'node:fs';
import { createCanvas } from './lib/core.mjs';
import { drawInch } from './lib/inch.mjs';
const k = createCanvas(2400, 1100), c = k.getContext('2d');
c.fillStyle = '#BFE7FF'; c.fillRect(0, 0, 2400, 1100);
c.fillStyle = '#9BD66B'; c.fillRect(0, 520, 2400, 60); c.fillRect(0, 1040, 2400, 60);
const moods = ['happy', 'amazed', 'puzzled', 'scared', 'proud', 'sleepy'];
moods.forEach((m, i) => drawInch(c, { x: 220 + i * 390, y: 500, size: 300, mood: m, look: [i % 2 ? 0.6 : -0.3, -0.2], arms: ['down', 'up', 'hips', 'hug', 'wave', 'down'][i] }));
const poses = [['point', { tape: 0 }], ['cheer', { mood: 'happy', squash: 0.82 }], ['up', { lean: 0.18, mood: 'amazed', squash: 1.08 }], ['wave', { tape: 240, mood: 'proud' }], ['down', { tape: 300, tapeDir: -0.5, look: [1, 0] }], ['down', { blink: 1 }]];
poses.forEach(([a, o], i) => drawInch(c, { x: 220 + i * 390, y: 1020, size: 300, arms: a, mood: 'happy', ...o }));
mkdirSync('build', { recursive: true });
writeFileSync('build/inch-sheet.png', k.toBuffer('image/png'));

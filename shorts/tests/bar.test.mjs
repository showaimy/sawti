import assert from 'node:assert/strict';
import { test } from 'node:test';
import { difference, labels, plan, script } from '../engine/bar.mjs';
import { createCanvas, text, watchText, W, H } from '../engine/lib/core.mjs';
import { due, KINDS } from '../engine/kinds.mjs';
import { film } from '../engine/lib/shots.mjs';
import { median, outliers, seconds } from '../engine/trends.mjs';

const good = [0, 3, 6, 9, 12].map((t, i) => ({ t, size: ['close', 'wide', 'medium'][i % 3] }));

test('accepts five varied shots and refuses a single long one', () => {
  assert.deepEqual(plan(good, 16), []);
  assert.equal(plan([{ t: 0, size: 'wide' }], 20).length, 2);
  assert.equal(plan(undefined, 20).length, 1);
  assert.match(plan(good.map((s) => ({ ...s, size: 'wide' })), 16)[0], /like the one before/);
});

test('wants a short first line, an early voice and a short title', () => {
  const beat = (n, start) => ({ words: Array.from({ length: n }, () => ({ start })) });
  assert.deepEqual(script({ beats: [beat(6, 0.3), beat(34, 2)] }, 20, 'How Big Is a Whale?'), []);
  assert.equal(script({ beats: [beat(12, 1.2), beat(30, 2)] }, 20, 'x'.repeat(60)).length, 3);
});

test('finds labels that overlap, leave the safe area or cover a face', () => {
  const c = createCanvas(W, H).getContext('2d');
  const boxes = watchText(() => {
    text(c, '9 years', 540, 400, { size: 100 });
    text(c, '3 days', 560, 420, { size: 100 });
    c.save(); c.translate(500, 0); text(c, 'far right', 480, 1200, { size: 90 }); c.restore();
    text(c, 'hidden', 540, 400, { size: 100, alpha: 0.2 });
  });
  const bad = labels([...boxes, { kind: 'face', alpha: 1, x0: 400, y0: 330, x1: 680, y1: 430 }], 1);
  assert.ok(bad.some((b) => b.includes('"9 years" overlaps "3 days"')));
  assert.ok(bad.some((b) => b.includes('"far right" is outside')));
  assert.ok(bad.some((b) => b.includes("covers Inch's face")));
  assert.ok(!bad.some((b) => b.includes('hidden')));
});

test('a film cuts, fades and pushes between its shots', () => {
  const fill = (col) => (c) => { c.fillStyle = col; c.fillRect(-2000, -2000, 6000, 6000); };
  const f = film(6, [{ t: 0, size: 'wide', draw: fill('#ff0000') }, { t: 2, size: 'close', draw: fill('#0000ff') }, { t: 4, size: 'wide', into: 'fade', draw: fill('#00ff00') }]);
  const c = createCanvas(W, H).getContext('2d'), at = (t) => { f.draw(c, t); return [...c.getImageData(540, 900, 1, 1).data.slice(0, 3)]; };
  assert.deepEqual(at(1.99), [255, 0, 0]);
  assert.deepEqual(at(2), [0, 0, 255]);
  const mid = at(4.15);
  assert.ok(mid[1] > 100 && mid[2] > 100);
  assert.deepEqual(at(5), [0, 255, 0]);
  assert.deepEqual(f.shots, [{ t: 0, size: 'wide' }, { t: 2, size: 'close' }, { t: 4, size: 'wide' }]);
  assert.equal(difference([0, 0, 0, 255], [255, 255, 255, 255]), 1);
});

test('ranks videos by how far they beat their own channel', () => {
  assert.equal(seconds('PT1M5S'), 65);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  const rest = [10, 10, 20, 10].map((views, i) => ({ id: `r${i}`, views }));
  const r = outliers([{ id: 'a', channelId: 'x', views: 30 }, { id: 'b', channelId: 'x', views: 100 }, { id: 'c', channelId: 'few', views: 999 }], { x: rest, few: rest.slice(0, 2) });
  assert.deepEqual(r.map((v) => [v.id, v.times]), [['b', 10], ['a', 3]]);
});

test('spreads the kinds over the day and never makes the same one twice running', () => {
  const made = due([], 10), n = (k) => made.filter((x) => x === k).length;
  assert.equal(made.length, 10);
  for (const k of Object.keys(KINDS)) assert.ok(n(k) >= 1, `${k} is missing`);
  assert.ok(n('game') >= 3 && n('wonder') + n('whatif') <= 2);
  assert.ok(made.every((k, i) => k !== made[i + 1]));
  assert.deepEqual(plan(undefined, 24, KINDS.loop), []);
});
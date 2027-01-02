import assert from 'node:assert/strict';
import { test } from 'node:test';
import { difference, dress, empty, inColours, labels, plan, script } from '../engine/bar.mjs';
import { createCanvas, text, watchText, W, H } from '../engine/lib/core.mjs';
import { due, KINDS } from '../engine/kinds.mjs';
import { drawInch } from '../engine/lib/inch.mjs';
import { LOOKS, finish } from '../engine/lib/looks.mjs';
import { film } from '../engine/lib/shots.mjs';
import { score } from '../engine/lib/song.mjs';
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

test('deals out mostly songs, and still every kind', () => {
  const made = due([], 20), n = (k) => made.filter((x) => x === k).length;
  assert.equal(made.length, 20);
  assert.ok(n('song') >= 10 && n('song') <= 13, `${n('song')} songs`);
  for (const k of ['whatif', 'funny', 'loop', 'game']) assert.ok(n(k) >= 1, `${k} is missing`);
  assert.ok(made.every((k, i) => k === 'song' || k !== made[i + 1]));
  assert.deepEqual(plan(undefined, 24, KINDS.loop), []);
});

test('deals out every look, never the one before', () => {
  const made = due(['ink', 'ink', 'ink'], 10, LOOKS);
  for (const k of Object.keys(LOOKS)) if (k !== 'ink') assert.ok(made.includes(k), `${k} is missing`);
  assert.ok(made.every((k, i) => k !== made[i + 1]));
  assert.equal(dress('watercolour', []).length, 1);
  assert.equal(dress('pastel', ['ink', 'pastel']).length, 1);
  assert.deepEqual(dress('pastel', ['ink', 'glaze', 'pastel']), []);
});

test('every look prints its paper, draws Inch its own way and knows its colours', () => {
  const c = createCanvas(W, H).getContext('2d'), names = Object.keys(LOOKS).filter((l) => LOOKS[l].print), small = (x, y, w, h) => c.getImageData(x, y, w, h).data;
  const faces = names.map((look) => {
    const [a, b] = Object.values(LOOKS[look].colours);
    c.fillStyle = a; c.fillRect(0, 0, W, 960); c.fillStyle = b; c.fillRect(0, 960, W, 960);
    const plain = small(100, 300, 60, 60); finish(c, look, 1, 0, 540); // the left half only
    assert.ok(difference(plain, small(100, 300, 60, 60)) > 0.0005, `${look} leaves no mark`);
    assert.equal(difference(plain, small(700, 300, 60, 60)), 0);
    assert.ok(inColours(small(0, 900, 400, 120), look) > 0.9, `${look} leaves its own colours`);
    drawInch(c, { skin: look, x: 540, y: 1300, size: 400 });
    return small(400, 950, 280, 280);
  });
  faces.forEach((f, i) => faces.slice(i + 1).forEach((g, j) => assert.ok(difference(f, g) > 0.01, `${names[i]} and ${names[i + 1 + j]} look the same`)));
  c.clearRect(0, 0, W, 100); finish(c, 'pastel', 1);
  assert.ok(empty(small(0, 0, W, 90)) > 0.99 && empty(small(0, 200, W, 90)) === 0); // a hole in the picture stays a hole, so the gate sees it
  c.fillStyle = '#00FF40'; c.fillRect(0, 0, W, H);
  for (const look of names) assert.ok(inColours(small(0, 0, 50, 50), look) < 0.1);
});

test('knows where the music is', () => {
  const S = score({ song: { start: 1, beat: 0.5, notes: [{ t: 1, d: 0.5, midi: 60, line: 0, word: 0 }, { t: 1.5, d: 1, midi: 67, line: 1, word: 0 }] } });
  assert.equal(S.note(0.5).i, -1); assert.equal(S.open(0.5), 0);
  assert.equal(S.note(1.6).midi, 67); assert.ok(S.open(1.7) > 0.7 && S.open(2.5) < 0.01);
  assert.equal(S.beat(2), 2); assert.deepEqual([S.line(1).t, S.line(1).end], [1.5, 2.5]);
});

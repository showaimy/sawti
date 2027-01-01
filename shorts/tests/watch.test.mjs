import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { drops, watch } from '../engine/watch.mjs';

const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; });

test('finds the steepest falls in seconds and ignores the first second', () => {
  const curve = [[0.01, 1.2], [0.02, 0.8], [0.1, 0.75], [0.5, 0.45], [0.6, 0.5], [1, 0.4]];
  assert.deepEqual(drops(curve, 30), [{ from: 3, to: 15, lost: 30 }, { from: 18, to: 30, lost: 10 }]);
});

test('reads who stayed and where the others left', async () => {
  const replies = [{ rows: [['a', 200, 120, 15, 50, 2]] }, { rows: [[0.1, 0.9], [0.2, 0.6]] }];
  globalThis.fetch = async () => new Response(JSON.stringify(replies.shift()));
  assert.deepEqual(await watch('t'), [{ id: 'a', views: 200, stayedPercent: 60, watchedSeconds: 15, watchedPercent: 50, subscribers: 2, drops: [{ from: 3, to: 6, lost: 30 }] }]);
});

test('does without the numbers when the permission is missing', async () => {
  globalThis.fetch = async () => new Response('{}', { status: 403 });
  assert.equal(await watch('t'), null);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { free, SLOTS } from '../engine/slots.mjs';

const now = new Date('2026-12-29T13:00:00Z');

test('ten different times a day', () => assert.equal(new Set(SLOTS).size, 10));

test('leaves time to render, skips taken times and rolls over to the next day', () => {
  assert.deepEqual(free([], now, 1), ['2026-12-29T17:00:00.000Z']);
  assert.deepEqual(free(['2026-12-29T17:00:00Z'], now, 5),
    ['2026-12-29T18:30:00.000Z', '2026-12-29T20:00:00.000Z', '2026-12-29T21:30:00.000Z', '2026-12-29T23:00:00.000Z', '2026-12-30T00:00:00.000Z']);
});

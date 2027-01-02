import assert from 'node:assert/strict';
import { test } from 'node:test';
import { A_DAY, again, fit, room } from '../engine/waiting.mjs';

const now = new Date('2027-01-02T13:00:00Z'), ago = (h) => new Date(now - h * 3600e3).toISOString();

test('counts only the uploads since midnight in California, and the ones on their way', () => {
  assert.equal(room([], now), A_DAY);
  assert.equal(room([ago(1), ago(4.9), ago(5.1), ago(23)], now), A_DAY - 2);
  assert.equal(room([ago(1)], now, 3), A_DAY - 4);
  assert.equal(room(Array(20).fill(ago(2)), now), 0);
});

test('gives the oldest the first time that suits its look', () => {
  const others = [{ id: 'x', look: 'grainy', at: '2027-01-02T20:00:00Z' }, { id: 'y', look: 'glaze', at: '2027-01-02T21:30:00Z' }];
  const waiting = [{ id: 'a', look: 'grainy' }, { id: 'b', look: 'pastel' }, { id: 'c', look: 'glaze' }];
  const slots = ['2027-01-02T23:00:00Z', '2027-01-03T00:00:00Z', '2027-01-03T02:00:00Z', '2027-01-03T12:00:00Z'];
  assert.deepEqual(fit(waiting, others, slots, 9).map((v) => `${v.id} ${v.at.slice(11, 13)}`), ['b 23', 'a 00', 'c 02']);
  assert.deepEqual(fit(waiting, others, slots, 1).map((v) => v.id), ['b']);
});

test('also keeps away from the look of a video that comes after', () => {
  const others = [{ id: 'x', look: 'linocut', at: '2027-01-03T12:00:00Z' }];
  assert.deepEqual(fit([{ id: 'a', look: 'linocut' }], others, ['2027-01-03T02:00:00Z'], 1), []);
});

test('a second try always changes publish.json, even at the same time', () => {
  const at = '2027-01-02T23:00:00.000Z', first = '{\n  "title": "A",\n  "publishAt": "' + at + '"\n}\n', second = again(first, at);
  assert.deepEqual(JSON.parse(second), { title: 'A', tries: 2, publishAt: at });
  assert.deepEqual(JSON.parse(again(second, at)), { title: 'A', tries: 3, publishAt: at });
});

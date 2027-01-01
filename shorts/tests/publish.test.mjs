import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { alreadyUp, channel, CHANNEL, details, signIn, upload } from '../engine/publish.mjs';

const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; });
const answer = (...replies) => {
  const calls = [];
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init }); return replies.shift(); };
  return calls;
};
const json = (data, init) => new Response(JSON.stringify(data), init);
const mine = (id) => json({ items: [{ id, snippet: { title: 'X' }, contentDetails: { relatedPlaylists: { uploads: 'UU1' } } }] });

test('refuses any channel but ours', async () => {
  answer(mine('UCother'));
  await assert.rejects(channel('t'), /wrong channel/);
  answer(json({}));
  await assert.rejects(channel('t'), /wrong channel/);
  answer(mine(CHANNEL));
  assert.equal((await channel('t')).uploads, 'UU1');
});

test('finds a video that is already up', async () => {
  const reply = () => json({ items: [{ snippet: { title: 'A', resourceId: { videoId: 'v1' } } }] });
  answer(reply());
  assert.equal(await alreadyUp('t', 'UU1', 'A'), 'v1');
  answer(reply());
  assert.equal(await alreadyUp('t', 'UU1', 'B'), undefined);
});

test('publishes now, or schedules a later time', () => {
  const p = { title: 'A', description: 'B', madeForKids: true };
  assert.equal(details(p).status.privacyStatus, 'public');
  assert.equal(details(p).status.selfDeclaredMadeForKids, true);
  assert.equal(details({ ...p, madeForKids: false }).status.selfDeclaredMadeForKids, false);
  assert.throws(() => details({ ...p, madeForKids: undefined }), /madeForKids/);
  assert.equal('publishAt' in details({ ...p, publishAt: '2020-01-01T00:00:00Z' }).status, false);
  const later = details({ ...p, publishAt: '2999-01-01T00:00:00Z' }).status;
  assert.deepEqual([later.privacyStatus, later.publishAt], ['private', '2999-01-01T00:00:00.000Z']);
  assert.throws(() => details({ ...p, title: 'x'.repeat(101) }), /title/);
});

test('sends the file to the address YouTube gives back', async () => {
  const calls = answer(new Response('', { headers: { location: 'https://up.test/1' } }), json({ id: 'v2' }));
  assert.equal((await upload('t', details({ title: 'A', description: 'B', madeForKids: true }), Buffer.from('mp4'))).id, 'v2');
  assert.equal(calls[1].url, 'https://up.test/1');
  assert.equal(calls[0].init.headers['X-Upload-Content-Length'], '3');
});

test('stops when a secret is missing or the sign-in is refused', async () => {
  await assert.rejects(signIn({}), /YT_CLIENT_ID/);
  answer(json({ error: 'invalid_grant' }, { status: 400 }));
  await assert.rejects(signIn({ YT_CLIENT_ID: 'a', YT_CLIENT_SECRET: 'b', YT_REFRESH_TOKEN: 'c' }), /invalid_grant/);
});

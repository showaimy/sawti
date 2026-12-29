import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { snapshot, week } from '../engine/stats.mjs';

const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; });
const v = (published, views) => ({ title: 'x', published, views, likes: 1, comments: 0 });

test('counts new videos and the views gained since a week ago', () => {
  const w = week([
    { at: '2027-01-02T06:00:00Z', subscribers: 5, videos: { a: v('2026-12-29T00:00:00Z', 100) } },
    { at: '2027-01-05T06:00:00Z', subscribers: 6, videos: { a: v('2026-12-29T00:00:00Z', 120) } },
    { at: '2027-01-09T06:01:00Z', subscribers: 9, videos: { a: v('2026-12-29T00:00:00Z', 150), b: v('2027-01-08T00:00:00Z', 40) } },
  ]);
  assert.deepEqual([w.published, w.viewsThisWeek, w.viewsOfNewVideos, w.totalViews, w.newSubscribers, w.fullWeek], [1, 90, 40, 190, 4, true]);
});

test('measures progress to monetization over the last 90 days only', () => {
  const w = week([
    { at: '2027-01-01T06:00:00Z', subscribers: 100, videos: { a: v('2026-12-29T00:00:00Z', 1e6) } },
    { at: '2027-04-15T06:00:00Z', subscribers: 500, videos: { a: v('2026-12-29T00:00:00Z', 3e6) } },
  ]);
  assert.deepEqual([w.monetization.views90Days, w.monetization.viewsPercent, w.monetization.subscribersPercent], [2e6, 10, 50]);
});

test('says when there is no full week to compare with', () => {
  const w = week([{ at: '2026-12-29T12:00:00Z', subscribers: 1, videos: { a: v('2026-12-28T00:00:00Z', 7) } }]);
  assert.deepEqual([w.fullWeek, w.viewsThisWeek, w.totalViews], [false, 0, 7]);
});

test('reads every page and leaves out scheduled videos', async () => {
  const item = (id, privacyStatus) => ({ id, snippet: { title: id, publishedAt: '2027-01-01T00:00:00Z' }, statistics: { viewCount: '3' }, status: { privacyStatus } });
  const replies = [
    { items: [{ contentDetails: { videoId: 'a' } }], nextPageToken: 'p2' }, { items: [{ contentDetails: { videoId: 'b' } }] },
    { items: [item('a', 'public'), item('b', 'private')] }, { items: [{ statistics: { subscriberCount: '2' } }] },
  ];
  globalThis.fetch = async () => new Response(JSON.stringify(replies.shift()));
  const s = await snapshot('t', 'UU1');
  assert.deepEqual([Object.keys(s.videos), s.videos.a.views, s.subscribers], [['a'], 3, 2]);
});

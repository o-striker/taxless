// Year end promotion strip: end time, open places parsing and wording, and /api/promotion-places.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isPromotionRunning, parsePlacesOpen, placesLine, PROMOTION_END, PLACE_LIMIT } from '../lib/promotion-strip.js';
import { fetchPlacesOpen } from '../api/promotion-places.js';

test('promotion runs through the whole 11:59 p.m. ET minute on December 14, 2026', () => {
  assert.equal(PROMOTION_END, '2026-12-15T05:00:00Z');
  assert.equal(isPromotionRunning(new Date('2026-12-07T05:00:00Z')), true);
  assert.equal(isPromotionRunning(new Date('2026-12-15T04:59:59Z')), true);
  assert.equal(isPromotionRunning(new Date('2026-12-15T05:00:00Z')), false);
  assert.equal(isPromotionRunning(new Date('2027-01-01T00:00:00Z')), false);
});

test('open places must be a whole number from 0 to the place limit', () => {
  assert.equal(PLACE_LIMIT, 10);
  assert.equal(parsePlacesOpen(7), 7);
  assert.equal(parsePlacesOpen(0), 0);
  assert.equal(parsePlacesOpen(10), 10);
  for (const bad of [null, undefined, '7', -1, 11, 7.5, NaN, {}, []]) assert.equal(parsePlacesOpen(bad), null, String(bad));
});

test('places line wording', () => {
  assert.equal(placesLine(7), '7 of 10 places open');
  assert.equal(placesLine(1), '1 of 10 places open');
  assert.equal(placesLine(0), 'Every place is taken, join the waitlist');
  assert.equal(placesLine(null), 'Limited places');
});

function fakeFetch(respond) {
  const calls = [];
  const implementation = async (url, options) => { calls.push({ url, options }); return respond(); };
  return { calls, implementation };
}

test('fetchPlacesOpen calls the anonymous RPC and returns the count', async () => {
  const fake = fakeFetch(() => ({ ok: true, json: async () => 7 }));
  assert.deepEqual(await fetchPlacesOpen(fake.implementation), { kind: 'open', placesOpen: 7 });
  assert.ok(fake.calls[0].url.endsWith('/rest/v1/rpc/promotion_places_open'));
  assert.equal(fake.calls[0].options.method, 'POST');
  assert.ok(fake.calls[0].options.headers.apikey.startsWith('sb_publishable_'));
});

test('fetchPlacesOpen reports an error for a bad body, a failed status, or a thrown fetch', async () => {
  assert.deepEqual(await fetchPlacesOpen(fakeFetch(() => ({ ok: true, json: async () => null })).implementation), { kind: 'error' });
  assert.deepEqual(await fetchPlacesOpen(fakeFetch(() => ({ ok: false, json: async () => 7 })).implementation), { kind: 'error' });
  assert.deepEqual(await fetchPlacesOpen(async () => { throw new Error('down'); }), { kind: 'error' });
});

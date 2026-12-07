import { parsePlacesOpen } from '../lib/promotion-strip.js';

// GET /api/promotion-places: how many year end promotion places are open, for the landing page strip.
//   200 { places_open } when Supabase answers with a valid count
//   204 otherwise (the strip keeps "Limited places")
// Postgres decides the count (promotion_places_open, which is 0 while payments are off). Cached at
// the edge for one minute so visitors do not each reach Supabase; errors are never cached.

const SUPABASE_URL = 'https://lbfyeqmxgnlomssaznbu.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_QvZCCQbci4DeNJRzWzNA6g_oIwdrcED'; // browser-safe
const EDGE_CACHE = 'public, s-maxage=60, stale-while-revalidate=30';

export async function fetchPlacesOpen(fetchImplementation, timeoutMilliseconds = 3000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMilliseconds);
  try {
    const response = await fetchImplementation(`${SUPABASE_URL}/rest/v1/rpc/promotion_places_open`, {
      method: 'POST',
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
      body: '{}',
      signal: controller.signal,
    });
    if (!response.ok) return { kind: 'error' };
    const placesOpen = parsePlacesOpen(await response.json());
    if (placesOpen === null) return { kind: 'error' };
    return { kind: 'open', placesOpen };
  } catch (_error) {
    return { kind: 'error' };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(request, response) {
  const result = await fetchPlacesOpen(globalThis.fetch);
  if (result.kind === 'open') {
    return response.setHeader('Cache-Control', EDGE_CACHE).status(200).json({ places_open: result.placesOpen });
  }
  return response.setHeader('Cache-Control', 'no-store').status(204).end();
}

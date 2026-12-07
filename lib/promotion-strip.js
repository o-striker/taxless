// Year end promotion strip: pure logic shared by the landing page and /api/promotion-places.
// The promotion runs December 7, 2026 12:00 a.m. ET through December 14, 2026 11:59 p.m. ET
// (see /promotion-terms). Eastern Standard Time is UTC minus 5, so the strip shows until the
// end of the 11:59 p.m. minute: 2026-12-15T05:00:00Z, exclusive.

export const PROMOTION_END = '2026-12-15T05:00:00Z';
export const PLACE_LIMIT = 10;

export function isPromotionRunning(now) {
  return now.getTime() < Date.parse(PROMOTION_END);
}

// The promotion_places_open RPC returns one integer. Anything else means "unknown" (null).
export function parsePlacesOpen(value) {
  if (typeof value !== 'number' || !Number.isInteger(value)) return null;
  if (value < 0 || value > PLACE_LIMIT) return null;
  return value;
}

export function placesLine(open) {
  if (open === null) return 'Limited places';
  if (open === 0) return 'Every place is taken, join the waitlist';
  return `${open} of ${PLACE_LIMIT} places open`;
}

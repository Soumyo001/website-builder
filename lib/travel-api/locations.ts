import type { LocationSuggestion } from "@/lib/types/location";
import { lookupLocation } from "./client";
import type { TravelApiConfig } from "./config";
import { createPromiseCache } from "./promise-cache";

/** How long a location lookup is reused. "Not found" answers are cached too; failures are not. */
export const LOCATION_CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHED_KEYWORDS = 500;

const cache = createPromiseCache<LocationSuggestion[]>({
  ttlMs: LOCATION_CACHE_TTL_MS,
  maxEntries: MAX_CACHED_KEYWORDS,
});

/** For tests. */
export function clearLocationsCache(): void {
  cache.clear();
}

function cacheKey(keyword: string): string {
  return keyword.trim().replace(/\s+/g, " ").toLowerCase();
}

async function loadSuggestions(keyword: string, config: TravelApiConfig): Promise<LocationSuggestion[]> {
  const match = await lookupLocation(keyword, config);
  return match ? [{ name: match.name, label: match.label, hasListings: match.slug !== null }] : [];
}

/**
 * Suggestions for what the user has typed so far. The TravelAPI returns one best match per
 * keyword, so this is a list of zero or one; an unknown or partial word gives none.
 */
export function getLocationSuggestions(
  keyword: string,
  config: TravelApiConfig,
  now = Date.now(),
): Promise<LocationSuggestion[]> {
  const key = cacheKey(keyword);
  return cache.get(key, () => loadSuggestions(key, config), now);
}
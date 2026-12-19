import type { PropertiesResponse, Property, PropertySort } from "@/lib/types/property";
import { fetchCategory, findLocationSlug, TravelApiError } from "./client";
import type { TravelApiConfig } from "./config";
import { NO_LISTINGS, toPlaceListings, type PlaceListings } from "./map";
import { createPromiseCache } from "./promise-cache";

/** How long a place's properties are reused before asking the TravelAPI again. */
export const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHED_PLACES = 100;

/**
 * Keyed by place (not by sort or limit), so changing a section's sort, view or Total Tiles is
 * instant. Several sections asking for the same place at the same moment share one lookup.
 */
const cache = createPromiseCache<PlaceListings>({ ttlMs: CACHE_TTL_MS, maxEntries: MAX_CACHED_PLACES });

/** For tests. */
export function clearListingsCache(): void {
  cache.clear();
}

function cacheKey(location: string): string {
  return location.trim().replace(/\s+/g, " ").toLowerCase();
}

async function loadPlaceListings(keyword: string, config: TravelApiConfig): Promise<PlaceListings> {
  const slug = await findLocationSlug(keyword, config);
  if (!slug) return NO_LISTINGS;

  const body = await fetchCategory(slug, config);
  if (body === null) return NO_LISTINGS;

  const listings = toPlaceListings(body, config.images);
  if (!listings) throw new TravelApiError("The TravelAPI returned an unexpected category response.", "invalid-response");
  return listings;
}

/** A place's properties: from the cache when fresh, otherwise location lookup → category. */
export function getPlaceListings(location: string, config: TravelApiConfig, now = Date.now()): Promise<PlaceListings> {
  const key = cacheKey(location);
  return cache.get(key, () => loadPlaceListings(key, config), now);
}

/** Sorts a copy. Properties without a rating go last when sorting by rating; ties keep the service's order. */
export function sortProperties(properties: readonly Property[], sort: PropertySort | null): Property[] {
  const sorted = [...properties];
  switch (sort) {
    case "price-asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price-desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "rating-desc":
      return sorted.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    case null:
      return sorted;
  }
}

/** Applies the section's sort and Total Tiles to a place's properties. */
export function selectListings(
  { place, properties }: PlaceListings,
  sort: PropertySort | null,
  limit: number,
): PropertiesResponse {
  return { place, items: sortProperties(properties, sort).slice(0, limit), total: properties.length };
}
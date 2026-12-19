import { selectListings } from "@/lib/travel-api/listings";
import { NO_LISTINGS, toPlaceListings, type PlaceListings } from "@/lib/travel-api/map";
import type { LocationSuggestion, LocationSuggestionsResponse } from "@/lib/types/location";
import { propertySortSchema, type PropertiesResponse } from "@/lib/types/property";
import destin from "./travel-api/category-destin.json";
import dhaka from "./travel-api/category-dhaka.json";

/** Stand-in image hosts for tests (the real ones live in .env.local). */
export const TEST_IMAGE_BASES = { file: "https://images.test/640x417", token: "https://images.test/jpg/640x417" };

/** Real TravelAPI responses (trimmed), converted by the same code the server uses. */
export const TEST_PLACES: Record<string, PlaceListings> = {
  destin: toPlaceListings(destin, TEST_IMAGE_BASES)!,
  dhaka: toPlaceListings(dhaka, TEST_IMAGE_BASES)!,
};

/**
 * What /api/properties would answer for these query parameters, from the fixtures:
 * "destin" and "dhaka" are known places; anything else is "not found".
 * Shared by the Vitest fetch mock and the Playwright test, so both see the same data.
 */
export function fakePropertiesResponse(params: URLSearchParams): PropertiesResponse {
  const place = (params.get("location") ?? "").trim().toLowerCase();
  const sort = propertySortSchema.safeParse(params.get("sort"));
  return selectListings(TEST_PLACES[place] ?? NO_LISTINGS, sort.success ? sort.data : null, Number(params.get("limit") ?? 12));
}

/** Real TravelAPI location answers, as /api/locations returns them. */
const TEST_LOCATIONS: Record<string, LocationSuggestion> = {
  destin: { name: "Destin", label: "Destin, Florida, United States", hasListings: true },
  dhaka: { name: "Dhaka", label: "Dhaka, Dhaka Division, Bangladesh", hasListings: true },
  paris: { name: "Paris", label: "Paris, Île-de-France, France", hasListings: false },
};

/**
 * What /api/locations would answer for "q", from the answers above:
 * "destin" and "dhaka" have stays, "paris" is known but has none, anything else is unknown.
 */
export function fakeLocationSuggestions(params: URLSearchParams): LocationSuggestionsResponse {
  const place = TEST_LOCATIONS[(params.get("q") ?? "").trim().toLowerCase()];
  return { suggestions: place ? [place] : [] };
}
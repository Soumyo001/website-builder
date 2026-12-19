import type { LocationSuggestion } from "@/lib/types/location";

/** How many suggestions the list shows at most. */
export const MAX_SUGGESTIONS = 6;

/**
 * Places known to have stays in the TravelAPI. The TravelAPI only answers complete place names
 * ("dest" finds nothing), so these give suggestions from the very first letters.
 */
export const POPULAR_DESTINATIONS: readonly LocationSuggestion[] = [
  { name: "Destin", label: "Destin, Florida, United States", hasListings: true },
  { name: "Miami", label: "Miami, Florida, United States", hasListings: true },
  { name: "New York", label: "New York, United States", hasListings: true },
  { name: "Bali", label: "Bali, Indonesia", hasListings: true },
  { name: "Dhaka", label: "Dhaka, Dhaka Division, Bangladesh", hasListings: true },
  { name: "Bangladesh", label: "Bangladesh", hasListings: true },
];

/** "Cox's  Bazar" → "coxs bazar": lowercase, no accents or punctuation, single spaces. */
export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Popular destinations where a word starts with what was typed: "flo" finds Destin and Miami
 * (Florida), "new y" finds New York. Empty text returns them all.
 */
export function matchPopularDestinations(text: string): LocationSuggestion[] {
  const query = normalizeSearchText(text);
  if (!query) return [...POPULAR_DESTINATIONS];
  return POPULAR_DESTINATIONS.filter((place) => ` ${normalizeSearchText(place.label)}`.includes(` ${query}`));
}

/** The TravelAPI's match first, then popular destinations, without the same place twice. */
export function combineSuggestions(
  live: readonly LocationSuggestion[],
  popular: readonly LocationSuggestion[],
): LocationSuggestion[] {
  const seen = new Set(live.map((place) => normalizeSearchText(place.name)));
  const rest = popular.filter((place) => !seen.has(normalizeSearchText(place.name)));
  return [...live, ...rest].slice(0, MAX_SUGGESTIONS);
}
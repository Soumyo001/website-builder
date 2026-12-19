import { locationSuggestionsResponseSchema, type LocationSuggestion } from "@/lib/types/location";

export const LOCATIONS_ENDPOINT = "/api/locations";

/** Same text, same key: "  New  York" and "new york" share one cached answer. */
export function normalizeLocationQuery(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

export function locationSuggestionsQueryKey(query: string) {
  return ["location-suggestions", normalizeLocationQuery(query)] as const;
}

/** Asks our own /api/locations for the TravelAPI's best match. Throws on any failure. */
export async function fetchLocationSuggestions(
  query: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<LocationSuggestion[]> {
  const params = new URLSearchParams({ q: normalizeLocationQuery(query) });
  const response = await fetch(`${LOCATIONS_ENDPOINT}?${params.toString()}`, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`Location suggestions failed with status ${response.status}`);

  const parsed = locationSuggestionsResponseSchema.safeParse(await response.json());
  if (!parsed.success) throw new Error("The location service returned an unexpected response.");
  return parsed.data.suggestions;
}
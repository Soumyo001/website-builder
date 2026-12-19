"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchLocationSuggestions,
  locationSuggestionsQueryKey,
  normalizeLocationQuery,
} from "@/lib/api/locations-client";
import { combineSuggestions, matchPopularDestinations } from "@/lib/location-suggestions";
import { LOCATION_QUERY_RANGE, type LocationSuggestion } from "@/lib/types/location";
import { useDebouncedValue } from "@/lib/use-debounced-value";

/** Wait this long after the last keystroke before asking the TravelAPI. */
export const LOCATION_LOOKUP_DELAY_MS = 300;

export interface LocationSuggestionsState {
  suggestions: LocationSuggestion[];
  /** Waiting for typing to pause, or for the TravelAPI's answer. */
  isLookingUp: boolean;
  /** The TravelAPI lookup failed; popular destinations still show. */
  lookupFailed: boolean;
}

/**
 * Suggestions for the text typed so far: popular destinations right away, plus the TravelAPI's
 * best match once typing pauses. `active` is false while the list is closed, so nothing is fetched.
 */
export function useLocationSuggestions(text: string, active: boolean): LocationSuggestionsState {
  const query = normalizeLocationQuery(text);
  const settledQuery = useDebouncedValue(query, LOCATION_LOOKUP_DELAY_MS);
  const canLookUp = active && settledQuery.length >= LOCATION_QUERY_RANGE.min;

  const lookup = useQuery({
    queryKey: locationSuggestionsQueryKey(settledQuery),
    queryFn: ({ signal }) => fetchLocationSuggestions(settledQuery, { signal }),
    enabled: canLookUp,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  // While typing continues, the last answer belongs to older text: don't show it.
  const isCurrent = settledQuery === query;
  const live = isCurrent && canLookUp ? (lookup.data ?? []) : [];
  const wantsLookup = active && query.length >= LOCATION_QUERY_RANGE.min;

  return {
    suggestions: combineSuggestions(live, matchPopularDestinations(text)),
    isLookingUp: wantsLookup && (!isCurrent || lookup.isFetching),
    lookupFailed: wantsLookup && isCurrent && lookup.isError,
  };
}
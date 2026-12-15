"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchProperties, propertiesQueryKey } from "@/lib/api/properties-client";
import type { PropertyQuery } from "@/lib/types/property";

/** Add `?mockError` to the page URL to make the mock backend fail and see the error state. */
export const MOCK_ERROR_PARAM = "mockError";

function shouldSimulateError(): boolean {
  return typeof window !== "undefined" && new URLSearchParams(window.location.search).has(MOCK_ERROR_PARAM);
}

/**
 * Loads the properties for one Property Tiles section.
 * Cached by settings: sections with identical settings share one request,
 * and changing a setting fetches again automatically.
 */
export function useProperties(query: PropertyQuery) {
  return useQuery({
    queryKey: propertiesQueryKey(query),
    queryFn: ({ signal }) =>
      fetchProperties(query, { signal, ...(shouldSimulateError() ? { simulate: "error" as const } : {}) }),
  });
}
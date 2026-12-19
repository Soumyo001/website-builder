import { z } from "zod";

/** Typed text shorter than this isn't sent to the TravelAPI (popular destinations still match). */
export const LOCATION_QUERY_RANGE = { min: 2, max: 100 } as const;

export const locationSuggestionSchema = z.object({
  /** What goes into the Location field when picked, e.g. "Dhaka". */
  name: z.string().min(1),
  /** Full name shown in the list, e.g. "Dhaka, Dhaka Division, Bangladesh". */
  label: z.string().min(1),
  /** false: the place is known, but no stays are listed there. */
  hasListings: z.boolean(),
});

export type LocationSuggestion = z.infer<typeof locationSuggestionSchema>;

/** GET /api/locations?q= */
export const locationSuggestionsResponseSchema = z.object({
  suggestions: z.array(locationSuggestionSchema),
});

export type LocationSuggestionsResponse = z.infer<typeof locationSuggestionsResponseSchema>;
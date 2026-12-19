import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { TravelApiError } from "@/lib/travel-api/client";
import { readTravelApiConfig, TravelApiConfigError, type TravelApiConfig } from "@/lib/travel-api/config";
import { getLocationSuggestions } from "@/lib/travel-api/locations";
import { LOCATION_QUERY_RANGE, type LocationSuggestionsResponse } from "@/lib/types/location";

const querySchema = z.object({
  q: z.string().trim().max(LOCATION_QUERY_RANGE.max).default(""),
});

const NO_STORE = { "Cache-Control": "no-store" };
const NO_SUGGESTIONS: LocationSuggestionsResponse = { suggestions: [] };

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: NO_STORE });
}

/**
 * GET /api/locations?q=
 * Location suggestions for the Property Listing Preferences form, from the TravelAPI's location
 * lookup (server-side, like /api/properties). Responds with { suggestions }: the best match, or
 * none when the text is too short or the place is unknown.
 */
export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({ q: request.nextUrl.searchParams.get("q") ?? undefined });
  if (!parsed.success) return errorResponse("Invalid query: q is too long.", 400);

  const { q } = parsed.data;
  if (q.length < LOCATION_QUERY_RANGE.min) return NextResponse.json(NO_SUGGESTIONS, { headers: NO_STORE });

  let config: TravelApiConfig;
  try {
    config = readTravelApiConfig();
  } catch (error) {
    if (!(error instanceof TravelApiConfigError)) throw error;
    console.error(`[api/locations] ${error.message}`);
    return errorResponse("The location service is not configured on the server.", 500);
  }

  try {
    const suggestions = await getLocationSuggestions(q, config);
    return NextResponse.json({ suggestions } satisfies LocationSuggestionsResponse, { headers: NO_STORE });
  } catch (error) {
    if (!(error instanceof TravelApiError)) throw error;
    // Details stay in the server log; the browser gets a friendly message without any URLs.
    console.error(`[api/locations] "${q}": ${error.message}`);
    return error.kind === "timeout"
      ? errorResponse("The location service took too long to respond.", 504)
      : errorResponse("The location service is unavailable right now.", 502);
  }
}
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { TravelApiError } from "@/lib/travel-api/client";
import { readTravelApiConfig, TravelApiConfigError, type TravelApiConfig } from "@/lib/travel-api/config";
import { getPlaceListings, selectListings } from "@/lib/travel-api/listings";
import { PROPERTY_LIMIT_RANGE, propertySortSchema, type PropertiesResponse } from "@/lib/types/property";

const querySchema = z.object({
  location: z.string().trim().max(100).default(""),
  sort: propertySortSchema.optional(),
  limit: z.coerce.number().int().min(PROPERTY_LIMIT_RANGE.min).max(PROPERTY_LIMIT_RANGE.max).default(12),
  /** Testing aid: force an error response to see the UI's error state (?mockError on the page). */
  simulate: z.enum(["error"]).optional(),
});

const NO_STORE = { "Cache-Control": "no-store" };
const EMPTY: PropertiesResponse = { place: null, items: [], total: 0 };

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: NO_STORE });
}

/**
 * GET /api/properties?location=&sort=&limit=
 * Looks the place up in the company TravelAPI (server-side, so the required Origin header can be
 * sent and the API's address stays private), converts the results to our Property shape, then
 * applies sort (price-asc | price-desc | rating-desc) and limit (1–24, default 12).
 * Responds with { place, items, total }. An unknown place is an empty result, not an error.
 */
export async function GET(request: NextRequest) {
  // Empty parameters (e.g. "sort=") count as "not provided".
  const params = Object.fromEntries(
    [...request.nextUrl.searchParams.entries()].filter(([, value]) => value.trim() !== ""),
  );
  const parsed = querySchema.safeParse(params);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    return errorResponse(`Invalid query — ${message}`, 400);
  }

  const { location, sort, limit, simulate } = parsed.data;
  if (simulate === "error") return errorResponse("The property service is unavailable (simulated).", 500);
  if (!location) return NextResponse.json(EMPTY, { headers: NO_STORE });

  let config: TravelApiConfig;
  try {
    config = readTravelApiConfig();
  } catch (error) {
    if (!(error instanceof TravelApiConfigError)) throw error;
    console.error(`[api/properties] ${error.message}`);
    return errorResponse("The property service is not configured on the server.", 500);
  }

  try {
    const listings = await getPlaceListings(location, config);
    return NextResponse.json(selectListings(listings, sort ?? null, limit), { headers: NO_STORE });
  } catch (error) {
    if (!(error instanceof TravelApiError)) throw error;
    // Details stay in the server log; the browser gets a friendly message without any URLs.
    console.error(`[api/properties] "${location}": ${error.message}`);
    return error.kind === "timeout"
      ? errorResponse("The property service took too long to respond. Please try again.", 504)
      : errorResponse("The property service is unavailable right now. Please try again.", 502);
  }
}
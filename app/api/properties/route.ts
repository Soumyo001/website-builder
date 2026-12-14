import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { queryProperties } from "@/lib/mock/property-repository";
import { PROPERTY_LIMIT_RANGE, propertySortSchema, type PropertiesResponse } from "@/lib/types/property";

/** Simulated network latency so loading states are visible in the UI. Override with ?delay=ms. */
const DEFAULT_DELAY_MS = 600;

const querySchema = z.object({
  location: z.string().trim().max(100).default(""),
  sort: propertySortSchema.optional(),
  limit: z.coerce.number().int().min(PROPERTY_LIMIT_RANGE.min).max(PROPERTY_LIMIT_RANGE.max).default(12),
  /** Testing aid: force an error response to exercise the UI's error state. */
  simulate: z.enum(["error"]).optional(),
  delay: z.coerce.number().int().min(0).max(5000).default(DEFAULT_DELAY_MS),
});

const NO_STORE = { "Cache-Control": "no-store" };

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Mock backend: GET /api/properties?location=&sort=&limit=
 * - location: case-insensitive partial match on city or country (empty = all)
 * - sort: price-asc | price-desc | rating-desc (omit for default order)
 * - limit: 1–24 (default 12)
 * Responds with { items, total } where total counts matches before the limit.
 */
export async function GET(request: NextRequest) {
  // Empty parameters (e.g. "sort=") count as "not provided".
  const params = Object.fromEntries(
    [...request.nextUrl.searchParams.entries()].filter(([, value]) => value.trim() !== ""),
  );
  const parsed = querySchema.safeParse(params);

  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    return NextResponse.json({ error: `Invalid query — ${message}` }, { status: 400, headers: NO_STORE });
  }

  const { location, sort, limit, simulate, delay } = parsed.data;
  if (delay > 0) await wait(delay);

  if (simulate === "error") {
    return NextResponse.json({ error: "The property service is unavailable (simulated)." }, { status: 500, headers: NO_STORE });
  }

  const body: PropertiesResponse = queryProperties({ location, sort: sort ?? null, limit });
  return NextResponse.json(body, { headers: NO_STORE });
}
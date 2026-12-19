import { z } from "zod";
import type { TravelApiConfig } from "./config";

/** Give up on a TravelAPI call after this long. */
export const REQUEST_TIMEOUT_MS = 10_000;

export type TravelApiErrorKind = "timeout" | "upstream" | "invalid-response";

/** A TravelAPI call failed. "Not found" is not an error: those calls return null instead. */
export class TravelApiError extends Error {
  readonly kind: TravelApiErrorKind;
  readonly status: number | null;

  constructor(message: string, kind: TravelApiErrorKind, status: number | null = null) {
    super(message);
    this.name = "TravelApiError";
    this.kind = kind;
    this.status = status;
  }
}

const NOT_FOUND = Symbol("not found");

function isTimeout(error: unknown): boolean {
  return error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError");
}

/** GET a JSON document. 404 → NOT_FOUND; other failures throw TravelApiError. */
async function getJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Accept: "application/json", ...headers },
      // Our own 5-minute cache sits above this (see listings.ts).
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (isTimeout(error)) throw new TravelApiError("The TravelAPI did not respond in time.", "timeout");
    throw new TravelApiError("Could not reach the TravelAPI.", "upstream");
  }

  if (response.status === 404) return NOT_FOUND;
  if (!response.ok) {
    throw new TravelApiError(`The TravelAPI responded with HTTP ${response.status}.`, "upstream", response.status);
  }

  try {
    return await response.json();
  } catch (error) {
    if (isTimeout(error)) throw new TravelApiError("The TravelAPI did not respond in time.", "timeout");
    throw new TravelApiError("The TravelAPI returned invalid JSON.", "invalid-response", response.status);
  }
}

/** Keeps ":" and "=" readable in a path segment, as the TravelAPI's own URLs do. */
function encodeSegment(value: string): string {
  return encodeURIComponent(value).replace(/%3A/gi, ":").replace(/%3D/gi, "=");
}

/** "usa/florida/destin" → "usa:florida:destin" (the category endpoint's format). */
export function toCategorySlug(locationSlug: string): string {
  return locationSlug.split("/").filter(Boolean).join(":");
}

const optionalText = z.string().trim().optional().catch(undefined);

const locationResponseSchema = z.object({
  GeoInfo: z
    .object({
      LocationSlug: optionalText,
      Slug: optionalText,
      Place: optionalText,
      City: optionalText,
      State: optionalText,
      Country: optionalText,
    })
    .optional(),
});

/** The TravelAPI's best match for what the user typed. */
export interface LocationMatch {
  /** Short name to search with, e.g. "Dhaka". */
  name: string;
  /** Full name for display, e.g. "Dhaka, Dhaka Division, Bangladesh". */
  label: string;
  /** null when the service knows the place but has no listings for it (e.g. Paris, Lisbon). */
  slug: string | null;
}

/** ["Bali", "Bali", "Indonesia"] → "Bali, Indonesia": drops empty parts and repeats. */
function joinPlaceParts(parts: (string | undefined)[]): string {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of parts) {
    const key = part?.toLowerCase();
    if (!part || !key || seen.has(key)) continue;
    seen.add(key);
    unique.push(part);
  }
  return unique.join(", ");
}

/**
 * Step 1: asks the TravelAPI which place the user means. It returns one best match, not a list.
 * Returns null when the place is unknown (404).
 */
export async function lookupLocation(keyword: string, config: TravelApiConfig): Promise<LocationMatch | null> {
  const body = await getJson(`${config.baseUrl}/location?keyword=${encodeURIComponent(keyword)}`);
  if (body === NOT_FOUND) return null;

  const parsed = locationResponseSchema.safeParse(body);
  if (!parsed.success) throw new TravelApiError("The TravelAPI returned an unexpected location response.", "invalid-response");

  const geo = parsed.data.GeoInfo ?? {};
  const name = geo.Place || geo.City || geo.State || geo.Country || keyword.trim();
  return {
    name,
    label: joinPlaceParts([name, geo.State, geo.Country]),
    slug: geo.LocationSlug || geo.Slug || null,
  };
}

/** The location slug for what the user typed, or null when the place is unknown or has no slug. */
export async function findLocationSlug(keyword: string, config: TravelApiConfig): Promise<string | null> {
  return (await lookupLocation(keyword, config))?.slug ?? null;
}

/**
 * Step 2: fetches the place's details and its properties ("items=1" means "include the items").
 * Returns the raw JSON (see map.ts), or null when the category doesn't exist.
 */
export async function fetchCategory(locationSlug: string, config: TravelApiConfig): Promise<unknown> {
  const path = toCategorySlug(locationSlug).split(":").map(encodeSegment).join(":");
  const body = await getJson(`${config.baseUrl}/category/details/${path}?items=1`, { Origin: config.origin });
  return body === NOT_FOUND ? null : body;
}
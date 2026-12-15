import { vi } from "vitest";
import { selectListings } from "@/lib/travel-api/listings";
import { NO_LISTINGS, toPlaceListings, type PlaceListings } from "@/lib/travel-api/map";
import { propertySortSchema } from "@/lib/types/property";
import destin from "./fixtures/travel-api/category-destin.json";
import dhaka from "./fixtures/travel-api/category-dhaka.json";

/** Stand-in image hosts for tests (the real ones live in .env.local). */
export const TEST_IMAGE_BASES = { file: "https://images.test/640x417", token: "https://images.test/jpg/640x417" };

/** Real TravelAPI responses (trimmed), converted by the same code the server uses. */
export const TEST_PLACES: Record<string, PlaceListings> = {
  destin: toPlaceListings(destin, TEST_IMAGE_BASES)!,
  dhaka: toPlaceListings(dhaka, TEST_IMAGE_BASES)!,
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/**
 * Replaces fetch so /api/properties answers instantly from the fixtures: "destin" and "dhaka"
 * are known places; anything else is "not found".
 * `failures` = how many requests fail (with a 500) before requests start succeeding.
 */
export function mockPropertiesApi({ failures = 0 }: { failures?: number } = {}) {
  let remainingFailures = failures;
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input), "http://localhost");
    if (remainingFailures > 0) {
      remainingFailures -= 1;
      return json({ error: "The property service is unavailable (simulated)." }, 500);
    }
    const place = (url.searchParams.get("location") ?? "").trim().toLowerCase();
    const sort = propertySortSchema.safeParse(url.searchParams.get("sort"));
    return json(
      selectListings(TEST_PLACES[place] ?? NO_LISTINGS, sort.success ? sort.data : null, Number(url.searchParams.get("limit") ?? 12)),
    );
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
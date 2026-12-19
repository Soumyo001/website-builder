// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TravelApiConfig } from "./config";
import { clearLocationsCache, getLocationSuggestions, LOCATION_CACHE_TTL_MS } from "./locations";

const config: TravelApiConfig = {
  baseUrl: "https://travel.test/v1",
  origin: "example.com",
  images: { file: "https://img.test/a", token: "https://img.test/b" },
};

/** Fake TravelAPI location lookup: "destin" has a slug, "paris" has none, anything else is unknown. */
function stubTravelApi() {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith("keyword=destin")) {
      return new Response(
        JSON.stringify({ GeoInfo: { Place: "Destin", State: "Florida", Country: "United States", LocationSlug: "usa/florida/destin" } }),
      );
    }
    if (url.endsWith("keyword=paris")) {
      return new Response(JSON.stringify({ GeoInfo: { Place: "Paris", State: "Île-de-France", Country: "France" } }));
    }
    return new Response(JSON.stringify({ Message: "keyword data not found" }), { status: 404 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => clearLocationsCache());
afterEach(() => vi.unstubAllGlobals());

describe("getLocationSuggestions", () => {
  it("turns the TravelAPI's match into one suggestion", async () => {
    stubTravelApi();
    await expect(getLocationSuggestions("  Destin ", config)).resolves.toEqual([
      { name: "Destin", label: "Destin, Florida, United States", hasListings: true },
    ]);
  });

  it("marks a known place without listings", async () => {
    stubTravelApi();
    await expect(getLocationSuggestions("paris", config)).resolves.toEqual([
      { name: "Paris", label: "Paris, Île-de-France, France", hasListings: false },
    ]);
  });

  it("has no suggestions for an unknown or partial word", async () => {
    stubTravelApi();
    await expect(getLocationSuggestions("dest", config)).resolves.toEqual([]);
  });

  it("asks the TravelAPI once per keyword for 5 minutes, including 'not found' answers", async () => {
    const fetchMock = stubTravelApi();
    const start = 1_000_000;

    await getLocationSuggestions("Destin", config, start);
    await getLocationSuggestions("destin", config, start + 1);
    await getLocationSuggestions("dest", config, start);
    await getLocationSuggestions("dest", config, start + 1);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await getLocationSuggestions("destin", config, start + LOCATION_CACHE_TTL_MS);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
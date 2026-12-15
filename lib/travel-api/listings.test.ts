// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import destin from "@/test/fixtures/travel-api/category-destin.json";
import { TEST_PLACES } from "@/test/mock-properties-api";
import type { TravelApiConfig } from "./config";
import { CACHE_TTL_MS, clearListingsCache, getPlaceListings, selectListings, sortProperties } from "./listings";

const config: TravelApiConfig = {
  baseUrl: "https://travel.test/v1",
  origin: "example.com",
  images: { file: "https://img.test/a", token: "https://img.test/b" },
};

/** Fake TravelAPI: "destin" exists, everything else is unknown. */
function stubTravelApi() {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/location?keyword=destin")) {
      return new Response(JSON.stringify({ GeoInfo: { LocationSlug: "usa/florida/destin" } }));
    }
    if (url.includes("/category/details/usa:florida:destin")) return new Response(JSON.stringify(destin));
    return new Response(JSON.stringify({ Message: "keyword data not found" }), { status: 404 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => clearListingsCache());
afterEach(() => vi.unstubAllGlobals());

describe("getPlaceListings", () => {
  it("looks the place up, then loads its properties", async () => {
    const fetchMock = stubTravelApi();
    const listings = await getPlaceListings("  Destin ", config);

    expect(listings.place).toBe("Destin");
    expect(listings.properties).toHaveLength(12);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("returns no properties for an unknown place", async () => {
    stubTravelApi();
    await expect(getPlaceListings("atlantis", config)).resolves.toEqual({ place: null, properties: [] });
  });

  it("reuses a place's properties for 5 minutes, then asks again", async () => {
    const fetchMock = stubTravelApi();
    const start = 1_000_000;

    await getPlaceListings("destin", config, start);
    await getPlaceListings("DESTIN", config, start + CACHE_TTL_MS - 1);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await getPlaceListings("destin", config, start + CACHE_TTL_MS + 1);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("shares one lookup between sections asking at the same time", async () => {
    const fetchMock = stubTravelApi();
    await Promise.all([getPlaceListings("destin", config), getPlaceListings("destin", config)]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not keep failures, so the next request tries again", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 503 })));
    await expect(getPlaceListings("destin", config)).rejects.toThrow("HTTP 503");

    const fetchMock = stubTravelApi();
    await expect(getPlaceListings("destin", config)).resolves.toMatchObject({ place: "Destin" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("sorting and Total Tiles", () => {
  const { properties } = TEST_PLACES.destin!;

  it("sorts by price both ways", () => {
    const ascending = sortProperties(properties, "price-asc").map((p) => p.price);
    expect(ascending).toEqual([...ascending].sort((a, b) => a - b));
    expect(sortProperties(properties, "price-desc").map((p) => p.price)).toEqual([...ascending].reverse());
  });

  it("sorts by rating with unrated properties last", () => {
    const ratings = sortProperties(properties, "rating-desc").map((p) => p.rating);
    const rated = ratings.filter((r) => r !== null);
    expect(rated).toEqual([...rated].sort((a, b) => b - a));
    expect(ratings.slice(rated.length).every((r) => r === null)).toBe(true);
  });

  it("keeps the service's order when no sort is chosen, without changing the input", () => {
    const before = properties.map((p) => p.id);
    expect(sortProperties(properties, null).map((p) => p.id)).toEqual(before);
    sortProperties(properties, "price-asc");
    expect(properties.map((p) => p.id)).toEqual(before);
  });

  it("applies Total Tiles and reports how many were available", () => {
    const response = selectListings(TEST_PLACES.destin!, "price-asc", 4);
    expect(response.place).toBe("Destin");
    expect(response.items).toHaveLength(4);
    expect(response.total).toBe(12);
  });
});
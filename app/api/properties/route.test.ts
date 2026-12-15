// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearListingsCache } from "@/lib/travel-api/listings";
import { propertiesResponseSchema } from "@/lib/types/property";
import destin from "@/test/fixtures/travel-api/category-destin.json";
import { GET } from "./route";

const ENV = {
  TRAVEL_API_BASE_URL: "https://travel.test/v1",
  TRAVEL_API_ORIGIN: "example.com",
  PROPERTY_IMAGE_BASE_URL: "https://img.test/640x417",
  PROPERTY_IMAGE_TOKEN_BASE_URL: "https://img.test/jpg/640x417",
};

function request(query: string) {
  return new NextRequest(`http://localhost/api/properties?${query}`);
}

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

beforeEach(() => {
  clearListingsCache();
  for (const [name, value] of Object.entries(ENV)) vi.stubEnv(name, value);
  vi.spyOn(console, "error").mockImplementation(() => {}); // expected failures log on purpose
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/properties", () => {
  it("returns the place's properties, sorted and limited", async () => {
    stubTravelApi();
    const response = await GET(request("location=destin&sort=price-asc&limit=3"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");

    const body = propertiesResponseSchema.parse(await response.json());
    expect(body.place).toBe("Destin");
    expect(body.total).toBe(12);
    expect(body.items.map((p) => p.price)).toEqual([128, 207.2, 245.22]);
  });

  it("answers repeat requests for a place from its cache", async () => {
    const fetchMock = stubTravelApi();
    await GET(request("location=destin&limit=3"));
    await GET(request("location=Destin&sort=rating-desc&limit=8"));
    expect(fetchMock).toHaveBeenCalledTimes(2); // one location lookup + one category, not four
  });

  it("returns an empty result for an unknown place, or no place at all", async () => {
    const fetchMock = stubTravelApi();
    expect(await (await GET(request("location=atlantis"))).json()).toEqual({ place: null, items: [], total: 0 });
    expect(await (await GET(request("location=&sort="))).json()).toEqual({ place: null, items: [], total: 0 });
    expect(fetchMock).toHaveBeenCalledTimes(1); // the empty location never calls the TravelAPI
  });

  it.each(["limit=0", "limit=25", "limit=abc", "sort=cheapest"])("rejects an invalid query (%s) with 400", async (query) => {
    const response = await GET(request(`location=destin&${query}`));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/Invalid query/);
  });

  it("turns a TravelAPI failure into a friendly 502, without leaking its address", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 500 })));
    const response = await GET(request("location=destin"));
    expect(response.status).toBe(502);
    const { error } = await response.json();
    expect(error).toBe("The property service is unavailable right now. Please try again.");
    expect(error).not.toContain("travel.test");
  });

  it("reports a TravelAPI timeout as 504", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("timed out", "TimeoutError")));
    const response = await GET(request("location=destin"));
    expect(response.status).toBe(504);
    expect((await response.json()).error).toMatch(/took too long/);
  });

  it("reports missing configuration as 500", async () => {
    vi.stubEnv("TRAVEL_API_BASE_URL", "");
    const response = await GET(request("location=destin"));
    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe("The property service is not configured on the server.");
  });

  it("can simulate a server error", async () => {
    const response = await GET(request("location=destin&simulate=error"));
    expect(response.status).toBe(500);
    expect((await response.json()).error).toMatch(/unavailable/);
  });
});
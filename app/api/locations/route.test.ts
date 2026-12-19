// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearLocationsCache } from "@/lib/travel-api/locations";
import { locationSuggestionsResponseSchema } from "@/lib/types/location";
import { GET } from "./route";

const ENV = {
  TRAVEL_API_BASE_URL: "https://travel.test/v1",
  TRAVEL_API_ORIGIN: "example.com",
  PROPERTY_IMAGE_BASE_URL: "https://img.test/640x417",
  PROPERTY_IMAGE_TOKEN_BASE_URL: "https://img.test/jpg/640x417",
};

function request(query: string) {
  return new NextRequest(`http://localhost/api/locations?${query}`);
}

/** Fake TravelAPI: "dhaka" exists, everything else is unknown. */
function stubTravelApi() {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    if (String(input).endsWith("keyword=dhaka")) {
      return new Response(
        JSON.stringify({
          GeoInfo: { Place: "Dhaka", State: "Dhaka Division", Country: "Bangladesh", LocationSlug: "bangladesh/dhaka-division/dhaka/973" },
        }),
      );
    }
    return new Response(JSON.stringify({ Message: "keyword data not found" }), { status: 404 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  clearLocationsCache();
  for (const [name, value] of Object.entries(ENV)) vi.stubEnv(name, value);
  vi.spyOn(console, "error").mockImplementation(() => {}); // expected failures log on purpose
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/locations", () => {
  it("returns the TravelAPI's best match", async () => {
    stubTravelApi();
    const response = await GET(request("q=Dhaka"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(locationSuggestionsResponseSchema.parse(await response.json())).toEqual({
      suggestions: [{ name: "Dhaka", label: "Dhaka, Dhaka Division, Bangladesh", hasListings: true }],
    });
  });

  it("returns no suggestions for an unknown place", async () => {
    stubTravelApi();
    const response = await GET(request("q=atlantis"));
    expect(await response.json()).toEqual({ suggestions: [] });
  });

  it("doesn't call the TravelAPI for text shorter than 2 characters", async () => {
    const fetchMock = stubTravelApi();
    for (const query of ["", "q=", "q=d", "q=%20d%20"]) {
      const response = await GET(request(query));
      expect(await response.json()).toEqual({ suggestions: [] });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects text longer than 100 characters", async () => {
    stubTravelApi();
    const response = await GET(request(`q=${"a".repeat(101)}`));
    expect(response.status).toBe(400);
  });

  it("returns 502 when the TravelAPI fails, without exposing its address", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("boom", { status: 500 })));
    const response = await GET(request("q=dhaka"));
    expect(response.status).toBe(502);
    const body = await response.text();
    expect(body).toContain("The location service is unavailable right now.");
    expect(body).not.toContain("travel.test");
  });

  it("returns 504 when the TravelAPI times out", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("timed out", "TimeoutError")));
    const response = await GET(request("q=dhaka"));
    expect(response.status).toBe(504);
  });

  it("returns 500 when the server isn't configured", async () => {
    vi.stubEnv("TRAVEL_API_BASE_URL", "");
    const response = await GET(request("q=dhaka"));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "The location service is not configured on the server." });
  });
});
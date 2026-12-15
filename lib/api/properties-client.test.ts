import { afterEach, describe, expect, it, vi } from "vitest";
import { TEST_PLACES } from "@/test/mock-properties-api"
import {
  PropertiesRequestError,
  buildPropertiesUrl,
  fetchProperties,
  propertiesQueryKey,
} from "./properties-client";

const query = { location: "  Dhaka ", sort: "price-asc", limit: 4 } as const;

function mockFetch(body: unknown, init: ResponseInit = { status: 200 }) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { ...init, headers: { "Content-Type": "application/json" } }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("buildPropertiesUrl", () => {
  it("encodes location, sort and limit, and skips empty values", () => {
    expect(buildPropertiesUrl(query)).toBe("/api/properties?location=Dhaka&sort=price-asc&limit=4");
    expect(buildPropertiesUrl({ location: "Cox's Bazar", sort: null, limit: 12 })).toBe(
      "/api/properties?location=Cox%27s+Bazar&limit=12",
    );
    expect(buildPropertiesUrl(query, "error")).toContain("simulate=error");
  });
});

describe("propertiesQueryKey", () => {
  it("is the same for equivalent settings and differs when any setting changes", () => {
    expect(propertiesQueryKey(query)).toEqual(propertiesQueryKey({ ...query, location: "dhaka" }));
    expect(propertiesQueryKey(query)).not.toEqual(propertiesQueryKey({ ...query, limit: 5 }));
    expect(propertiesQueryKey(query)).not.toEqual(propertiesQueryKey({ ...query, sort: "rating-desc" }));
  });
});

describe("fetchProperties", () => {
  it("returns validated data", async () => {
    const body = { place: "Dhaka", items: TEST_PLACES.dhaka!.properties.slice(0, 2), total: 8 };
    const fetchMock = mockFetch(body);

    await expect(fetchProperties(query)).resolves.toEqual(body);
    expect(fetchMock).toHaveBeenCalledWith("/api/properties?location=Dhaka&sort=price-asc&limit=4", expect.any(Object));
  });

  it("throws the server's error message on a failed response", async () => {
    mockFetch({ error: "The property service is unavailable (simulated)." }, { status: 500 });
    const error = await fetchProperties(query).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(PropertiesRequestError);
    expect(error).toMatchObject({ status: 500, message: "The property service is unavailable (simulated)." });
  });

  it("rejects a malformed payload", async () => {
    mockFetch({ items: [{ id: "x" }], total: 1 });
    await expect(fetchProperties(query)).rejects.toThrow("unexpected response");
  });

  it("reports network failures clearly", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(fetchProperties(query)).rejects.toThrow("Could not reach the property service");
  });
});
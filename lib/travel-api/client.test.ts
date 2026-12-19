// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchCategory, findLocationSlug, lookupLocation, toCategorySlug, TravelApiError } from "./client";
import type { TravelApiConfig } from "./config";

const config: TravelApiConfig = {
  baseUrl: "https://travel.test/v1",
  origin: "example.com",
  images: { file: "https://img.test/a", token: "https://img.test/b" },
};

function respond(body: unknown, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(typeof body === "string" ? body : JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function failure(promise: Promise<unknown>): Promise<TravelApiError> {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(TravelApiError);
  return error as TravelApiError;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("toCategorySlug", () => {
  it("replaces every / with :", () => {
    expect(toCategorySlug("usa/florida/destin")).toBe("usa:florida:destin");
    expect(toCategorySlug("bangladesh/dhaka-division/dhaka/973")).toBe("bangladesh:dhaka-division:dhaka:973");
  });
});

describe("lookupLocation", () => {
  it("returns a short name, a full label and the slug (real Dhaka response)", async () => {
    respond({
      Keyword: "dhaka",
      GeoInfo: {
        City: "Dhaka",
        Place: "Dhaka",
        State: "Dhaka Division",
        Country: "Bangladesh",
        LocationSlug: "bangladesh/dhaka-division/dhaka/973",
        Neighborhood: {},
      },
    });
    await expect(lookupLocation("dhaka", config)).resolves.toEqual({
      name: "Dhaka",
      label: "Dhaka, Dhaka Division, Bangladesh",
      slug: "bangladesh/dhaka-division/dhaka/973",
    });
  });

  it("drops repeated parts of the label", async () => {
    respond({ GeoInfo: { City: "Bali", Place: "Bali", State: "Bali", Country: "Indonesia", Slug: "indonesia/bali" } });
    await expect(lookupLocation("bali", config)).resolves.toMatchObject({ name: "Bali", label: "Bali, Indonesia" });
  });

  it("names a country by itself (real Bangladesh response)", async () => {
    respond({ GeoInfo: { Country: "Bangladesh", LocationSlug: "bangladesh", LocationType: "country" } });
    await expect(lookupLocation("Bangladesh", config)).resolves.toEqual({
      name: "Bangladesh",
      label: "Bangladesh",
      slug: "bangladesh",
    });
  });

  it("keeps a known place without a slug, with slug null", async () => {
    respond({ GeoInfo: { City: "Paris", Place: "Paris", State: "Île-de-France", Country: "France" } });
    await expect(lookupLocation("paris", config)).resolves.toEqual({
      name: "Paris",
      label: "Paris, Île-de-France, France",
      slug: null,
    });
  });

  it("returns null for an unknown or partial place name (404)", async () => {
    respond({ Message: "keyword data not found" }, 404);
    await expect(lookupLocation("dest", config)).resolves.toBeNull();
  });
});

describe("findLocationSlug", () => {
  it("asks for the keyword and returns the slug", async () => {
    const fetchMock = respond({ GeoInfo: { City: "New York", LocationSlug: "usa/new-york/new-york" } });
    await expect(findLocationSlug("new york", config)).resolves.toBe("usa/new-york/new-york");
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://travel.test/v1/location?keyword=new%20york");
  });

  it("falls back to Slug when LocationSlug is missing", async () => {
    respond({ GeoInfo: { Slug: "indonesia/bali" } });
    await expect(findLocationSlug("bali", config)).resolves.toBe("indonesia/bali");
  });

  it("returns null for an unknown place (404) and for a place without a slug", async () => {
    respond({ Message: "keyword data not found" }, 404);
    await expect(findLocationSlug("xyzqwe", config)).resolves.toBeNull();

    respond({ GeoInfo: { City: "Paris", Country: "France" } });
    await expect(findLocationSlug("paris", config)).resolves.toBeNull();
  });

  it("reports server errors, invalid JSON, timeouts and network failures", async () => {
    respond({ Message: "boom" }, 500);
    expect(await failure(findLocationSlug("x", config))).toMatchObject({ kind: "upstream", status: 500 });

    respond("<html>not json</html>");
    expect((await failure(findLocationSlug("x", config))).kind).toBe("invalid-response");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("timed out", "TimeoutError")));
    expect((await failure(findLocationSlug("x", config))).kind).toBe("timeout");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    expect((await failure(findLocationSlug("x", config))).kind).toBe("upstream");
  });
});

describe("fetchCategory", () => {
  it("calls the category endpoint with the converted slug, items=1 and the Origin header", async () => {
    const fetchMock = respond({ Result: { Items: [] } });
    await expect(fetchCategory("bangladesh/dhaka-division/dhaka/973", config)).resolves.toEqual({ Result: { Items: [] } });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://travel.test/v1/category/details/bangladesh:dhaka-division:dhaka:973?items=1");
    expect(init.headers).toMatchObject({ Origin: "example.com" });
  });

  it("returns null for an unknown category and reports a refused request", async () => {
    respond({ Message: "This category is not found" }, 404);
    await expect(fetchCategory("usa/nowhere/xyz", config)).resolves.toBeNull();

    respond({ Message: "Unauthorized request." }, 401);
    expect(await failure(fetchCategory("usa/florida/destin", config))).toMatchObject({ kind: "upstream", status: 401 });
  });
});